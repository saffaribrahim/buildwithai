"""
RAG Service - Handles vector database, embeddings, and RAG pipeline
"""

import os
import chromadb
from chromadb.config import Settings
import openai
from dotenv import load_dotenv
import logging
from typing import List, Dict

load_dotenv()

logger = logging.getLogger(__name__)

class RAGService:
    def __init__(self, vector_db_path):
        self.vector_db_path = vector_db_path
        self.openai_client = openai.OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
        self.model = os.getenv('OPENAI_MODEL', 'gpt-4-turbo-preview')
        
        # Initialize ChromaDB
        self.client = chromadb.PersistentClient(
            path=vector_db_path,
            settings=Settings(anonymized_telemetry=False)
        )
        self.collection = self.client.get_or_create_collection(
            name="documents",
            metadata={"hnsw:space": "cosine"}
        )
    
    def index_document(self, document_id: str, text: str, metadata: Dict):
        """Chunk and index document in vector database"""
        try:
            # Chunk the document
            chunks = self._chunk_text(text, chunk_size=1000, overlap=200)
            
            # Generate embeddings and store
            for i, chunk in enumerate(chunks):
                chunk_id = f"{document_id}_chunk_{i}"
                
                # Generate embedding
                embedding = self._get_embedding(chunk)
                
                # Store in vector DB
                self.collection.add(
                    ids=[chunk_id],
                    embeddings=[embedding],
                    documents=[chunk],
                    metadatas=[{
                        'document_id': document_id,
                        'chunk_index': i,
                        'filename': metadata.get('filename', ''),
                        'file_type': metadata.get('file_type', '')
                    }]
                )
            
            logger.info(f"Indexed document {document_id} with {len(chunks)} chunks")
            return document_id
            
        except Exception as e:
            logger.error(f"Error indexing document: {str(e)}")
            raise
    
    def retrieve_chunks(self, query: str, document_ids: List[str] = None, top_k: int = 5) -> List[Dict]:
        """Retrieve relevant chunks for a query"""
        try:
            # Generate query embedding
            query_embedding = self._get_embedding(query)
            
            # Build filter if document_ids specified
            where = None
            if document_ids:
                where = {"document_id": {"$in": document_ids}}
            
            # Search vector database
            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                where=where
            )
            
            # Format results
            chunks = []
            if results['documents'] and len(results['documents'][0]) > 0:
                for i, doc in enumerate(results['documents'][0]):
                    chunks.append({
                        'text': doc,
                        'metadata': results['metadatas'][0][i] if results['metadatas'] else {},
                        'distance': results['distances'][0][i] if results['distances'] else 0
                    })
            
            return chunks
            
        except Exception as e:
            logger.error(f"Error retrieving chunks: {str(e)}")
            return []
    
    def generate_answer(self, query: str, chunks: List[Dict], intent: str = None, use_direct_quotes: bool = False) -> Dict:
        """Generate answer using RAG"""
        try:
            # Build context from chunks
            context = "\n\n".join([chunk['text'] for chunk in chunks])
            
            # Build prompt based on intent
            system_prompt = self._build_system_prompt(intent, use_direct_quotes)
            
            user_prompt = f"""Context from documents:
{context}

Question: {query}

Please provide a comprehensive answer based on the context above. {"Only use direct quotes from the context." if use_direct_quotes else "You can paraphrase and explain."}
"""
            
            # Generate response
            response = self.openai_client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7,
                max_tokens=1000
            )
            
            answer = response.choices[0].message.content
            
            # Calculate confidence (based on chunk distances)
            avg_distance = sum([chunk.get('distance', 1.0) for chunk in chunks]) / len(chunks) if chunks else 1.0
            confidence = max(0, min(1, 1 - avg_distance))  # Convert distance to confidence
            
            # Extract sources
            sources = [chunk['metadata'] for chunk in chunks]
            
            return {
                'answer': answer,
                'sources': sources,
                'confidence': confidence,
                'chunks_used': len(chunks)
            }
            
        except Exception as e:
            logger.error(f"Error generating answer: {str(e)}")
            raise
    
    def delete_document(self, document_id: str):
        """Delete all chunks for a document"""
        try:
            # Get all chunks for this document
            results = self.collection.get(
                where={"document_id": document_id}
            )
            
            if results['ids']:
                self.collection.delete(ids=results['ids'])
            
            logger.info(f"Deleted {len(results['ids'])} chunks for document {document_id}")
            
        except Exception as e:
            logger.error(f"Error deleting document chunks: {str(e)}")
            raise
    
    def _chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks"""
        words = text.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            chunks.append(chunk)
        
        return chunks
    
    def _get_embedding(self, text: str) -> List[float]:
        """Get embedding for text using OpenAI"""
        try:
            response = self.openai_client.embeddings.create(
                model="text-embedding-3-small",
                input=text
            )
            return response.data[0].embedding
        except Exception as e:
            logger.error(f"Error getting embedding: {str(e)}")
            raise
    
    def _build_system_prompt(self, intent: str = None, use_direct_quotes: bool = False) -> str:
        """Build system prompt based on intent"""
        base_prompt = "You are a helpful document assistant. Answer questions based on the provided context."
        
        if use_direct_quotes:
            base_prompt += " Only use direct quotes from the context. Do not paraphrase."
        
        intent_prompts = {
            'summary': "Provide a concise summary based on the context.",
            'explanation': "Explain the concepts clearly and in simple terms.",
            'definition': "Provide a clear definition based on the context.",
            'translation': "Translate the content accurately.",
            'comparison': "Compare and contrast the information provided.",
            'question': "Answer the question directly based on the context."
        }
        
        if intent and intent in intent_prompts:
            base_prompt += " " + intent_prompts[intent]
        
        return base_prompt

