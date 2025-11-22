"""
Document Service - Handles document upload, processing, and storage
"""

import os
import uuid
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class DocumentService:
    def __init__(self, upload_folder):
        self.upload_folder = upload_folder
        self.documents = {}  # In-memory storage (replace with DB in production)
    
    def process_document(self, file):
        """Process uploaded document and extract text"""
        try:
            # Generate unique document ID
            document_id = str(uuid.uuid4())
            
            # Save file
            filename = f"{document_id}_{file.filename}"
            filepath = os.path.join(self.upload_folder, filename)
            file.save(filepath)
            
            # Extract text based on file type
            text = self._extract_text(filepath, file.filename)
            
            # Get metadata
            metadata = {
                'filename': file.filename,
                'filepath': filepath,
                'upload_date': datetime.now().isoformat(),
                'file_size': os.path.getsize(filepath),
                'file_type': self._get_file_type(file.filename),
                'word_count': len(text.split()),
                'char_count': len(text)
            }
            
            # Store document info
            self.documents[document_id] = {
                'id': document_id,
                'text': text,
                'metadata': metadata
            }
            
            return {
                'success': True,
                'document_id': document_id,
                'text': text,
                'metadata': metadata
            }
            
        except Exception as e:
            logger.error(f"Error processing document: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def _extract_text(self, filepath, filename):
        """Extract text from different file types"""
        file_ext = os.path.splitext(filename)[1].lower()
        
        if file_ext == '.txt':
            with open(filepath, 'r', encoding='utf-8') as f:
                return f.read()
        
        elif file_ext == '.pdf':
            try:
                from PyPDF2 import PdfReader
                reader = PdfReader(filepath)
                text = ""
                for page in reader.pages:
                    text += page.extract_text() + "\n"
                return text
            except Exception as e:
                logger.error(f"Error reading PDF: {str(e)}")
                return ""
        
        elif file_ext in ['.docx', '.doc']:
            try:
                from docx import Document
                doc = Document(filepath)
                text = "\n".join([para.text for para in doc.paragraphs])
                return text
            except Exception as e:
                logger.error(f"Error reading DOCX: {str(e)}")
                return ""
        
        elif file_ext in ['.png', '.jpg', '.jpeg']:
            try:
                import pytesseract
                from PIL import Image
                image = Image.open(filepath)
                text = pytesseract.image_to_string(image)
                return text
            except Exception as e:
                logger.error(f"Error reading image with OCR: {str(e)}")
                return ""
        
        else:
            raise ValueError(f"Unsupported file type: {file_ext}")
    
    def _get_file_type(self, filename):
        """Get file type from extension"""
        ext = os.path.splitext(filename)[1].lower()
        type_map = {
            '.txt': 'text',
            '.pdf': 'pdf',
            '.docx': 'word',
            '.doc': 'word',
            '.png': 'image',
            '.jpg': 'image',
            '.jpeg': 'image'
        }
        return type_map.get(ext, 'unknown')
    
    def get_document(self, document_id):
        """Get document by ID"""
        return self.documents.get(document_id)
    
    def list_documents(self):
        """List all documents"""
        return [
            {
                'id': doc_id,
                'metadata': doc['metadata']
            }
            for doc_id, doc in self.documents.items()
        ]
    
    def delete_document(self, document_id):
        """Delete a document"""
        try:
            if document_id in self.documents:
                doc = self.documents[document_id]
                # Delete file
                if os.path.exists(doc['metadata']['filepath']):
                    os.remove(doc['metadata']['filepath'])
                # Remove from memory
                del self.documents[document_id]
                return {'success': True}
            else:
                return {'success': False, 'error': 'Document not found'}
        except Exception as e:
            logger.error(f"Error deleting document: {str(e)}")
            return {'success': False, 'error': str(e)}

