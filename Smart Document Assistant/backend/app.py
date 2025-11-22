"""
Smart Document Assistant - Main Flask Application
Advanced RAG-based document assistant with multi-document support
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
from dotenv import load_dotenv
import logging

from services.document_service import DocumentService
from services.rag_service import RAGService
from services.analysis_service import AnalysisService
from services.visualization_service import VisualizationService
from services.study_service import StudyService
from services.security_service import SecurityService

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Configuration
app.config['UPLOAD_FOLDER'] = os.getenv('UPLOAD_FOLDER', './uploads')
app.config['MAX_CONTENT_LENGTH'] = int(os.getenv('MAX_FILE_SIZE', 10485760))  # 10MB
app.config['VECTOR_DB_PATH'] = os.getenv('VECTOR_DB_PATH', './vector_db')

# Create upload directory if it doesn't exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['VECTOR_DB_PATH'], exist_ok=True)

# Initialize services
document_service = DocumentService(app.config['UPLOAD_FOLDER'])
rag_service = RAGService(app.config['VECTOR_DB_PATH'])
analysis_service = AnalysisService()
visualization_service = VisualizationService()
study_service = StudyService()
security_service = SecurityService()

# ==================== Health Check ====================
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'Smart Document Assistant API is running'
    }), 200

# ==================== Document Management ====================
@app.route('/api/documents/upload', methods=['POST'])
def upload_document():
    """Upload and process a document"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Process document
        result = document_service.process_document(file)
        
        if result['success']:
            # Index document in vector database
            doc_id = rag_service.index_document(
                document_id=result['document_id'],
                text=result['text'],
                metadata=result['metadata']
            )
            
            return jsonify({
                'success': True,
                'document_id': result['document_id'],
                'message': 'Document uploaded and indexed successfully',
                'metadata': result['metadata']
            }), 200
        else:
            return jsonify({'error': result.get('error', 'Failed to process document')}), 500
            
    except Exception as e:
        logger.error(f"Error uploading document: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List all uploaded documents"""
    try:
        documents = document_service.list_documents()
        return jsonify({'documents': documents}), 200
    except Exception as e:
        logger.error(f"Error listing documents: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>', methods=['DELETE'])
def delete_document(document_id):
    """Delete a document"""
    try:
        # Remove from vector database
        rag_service.delete_document(document_id)
        
        # Remove from file system
        result = document_service.delete_document(document_id)
        
        if result['success']:
            return jsonify({'message': 'Document deleted successfully'}), 200
        else:
            return jsonify({'error': result.get('error', 'Failed to delete document')}), 500
    except Exception as e:
        logger.error(f"Error deleting document: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== RAG Chat ====================
@app.route('/api/chat', methods=['POST'])
def chat():
    """Chat with document(s) using RAG"""
    try:
        data = request.json
        query = data.get('query')
        document_ids = data.get('document_ids', [])
        use_direct_quotes = data.get('use_direct_quotes', False)
        
        if not query:
            return jsonify({'error': 'Query is required'}), 400
        
        # Detect intent
        intent = analysis_service.detect_intent(query)
        
        # Retrieve relevant chunks
        chunks = rag_service.retrieve_chunks(
            query=query,
            document_ids=document_ids,
            top_k=5
        )
        
        # Generate answer with RAG
        response = rag_service.generate_answer(
            query=query,
            chunks=chunks,
            intent=intent,
            use_direct_quotes=use_direct_quotes
        )
        
        return jsonify({
            'answer': response['answer'],
            'sources': response['sources'],
            'confidence': response['confidence'],
            'intent': intent,
            'chunks_used': len(chunks)
        }), 200
        
    except Exception as e:
        logger.error(f"Error in chat: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Document Analysis ====================
@app.route('/api/documents/<document_id>/toc', methods=['GET'])
def generate_toc(document_id):
    """Generate table of contents for a document"""
    try:
        toc = analysis_service.generate_table_of_contents(document_id)
        return jsonify({'toc': toc}), 200
    except Exception as e:
        logger.error(f"Error generating TOC: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/suggestions', methods=['GET'])
def get_suggestions(document_id):
    """Get auto-suggested prompts based on document content"""
    try:
        suggestions = analysis_service.generate_suggestions(document_id)
        return jsonify({'suggestions': suggestions}), 200
    except Exception as e:
        logger.error(f"Error generating suggestions: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/search', methods=['POST'])
def search_document(document_id):
    """Smart search with highlighting"""
    try:
        data = request.json
        keyword = data.get('keyword')
        
        if not keyword:
            return jsonify({'error': 'Keyword is required'}), 400
        
        results = analysis_service.search_and_highlight(document_id, keyword)
        return jsonify({'results': results}), 200
    except Exception as e:
        logger.error(f"Error searching document: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/semantic-map', methods=['GET'])
def get_semantic_map(document_id):
    """Get semantic map of document concepts"""
    try:
        semantic_map = analysis_service.generate_semantic_map(document_id)
        return jsonify({'semantic_map': semantic_map}), 200
    except Exception as e:
        logger.error(f"Error generating semantic map: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Multi-Document Features ====================
@app.route('/api/documents/compare', methods=['POST'])
def compare_documents():
    """Compare multiple documents"""
    try:
        data = request.json
        document_ids = data.get('document_ids', [])
        
        if len(document_ids) < 2:
            return jsonify({'error': 'At least 2 documents required for comparison'}), 400
        
        comparison = analysis_service.compare_documents(document_ids)
        return jsonify({'comparison': comparison}), 200
    except Exception as e:
        logger.error(f"Error comparing documents: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/contradictions', methods=['POST'])
def detect_contradictions():
    """Detect contradictions across documents"""
    try:
        data = request.json
        document_ids = data.get('document_ids', [])
        
        contradictions = analysis_service.detect_contradictions(document_ids)
        return jsonify({'contradictions': contradictions}), 200
    except Exception as e:
        logger.error(f"Error detecting contradictions: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Summaries ====================
@app.route('/api/documents/<document_id>/summary', methods=['POST'])
def generate_summary(document_id):
    """Generate summary (short, medium, long)"""
    try:
        data = request.json
        length = data.get('length', 'medium')  # short, medium, long
        scope = data.get('scope', 'document')  # document, chapter, section
        
        summary = analysis_service.generate_summary(document_id, length, scope)
        return jsonify({'summary': summary}), 200
    except Exception as e:
        logger.error(f"Error generating summary: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Study Tools ====================
@app.route('/api/documents/<document_id>/flashcards', methods=['GET'])
def generate_flashcards(document_id):
    """Generate flashcards from document"""
    try:
        flashcards = study_service.generate_flashcards(document_id)
        return jsonify({'flashcards': flashcards}), 200
    except Exception as e:
        logger.error(f"Error generating flashcards: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/quiz', methods=['POST'])
def generate_quiz(document_id):
    """Generate quiz from document"""
    try:
        data = request.json
        quiz_type = data.get('type', 'multiple_choice')  # multiple_choice, true_false, short_answer
        num_questions = data.get('num_questions', 10)
        
        quiz = study_service.generate_quiz(document_id, quiz_type, num_questions)
        return jsonify({'quiz': quiz}), 200
    except Exception as e:
        logger.error(f"Error generating quiz: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/faq', methods=['GET'])
def generate_faq(document_id):
    """Generate FAQ from document"""
    try:
        faq = study_service.generate_faq(document_id)
        return jsonify({'faq': faq}), 200
    except Exception as e:
        logger.error(f"Error generating FAQ: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/glossary', methods=['GET'])
def generate_glossary(document_id):
    """Generate glossary from document"""
    try:
        glossary = study_service.generate_glossary(document_id)
        return jsonify({'glossary': glossary}), 200
    except Exception as e:
        logger.error(f"Error generating glossary: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Visualization ====================
@app.route('/api/documents/<document_id>/mindmap', methods=['GET'])
def generate_mindmap(document_id):
    """Generate mindmap of document concepts"""
    try:
        mindmap = visualization_service.generate_mindmap(document_id)
        return jsonify({'mindmap': mindmap}), 200
    except Exception as e:
        logger.error(f"Error generating mindmap: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/timeline', methods=['GET'])
def generate_timeline(document_id):
    """Generate timeline from document"""
    try:
        timeline = visualization_service.generate_timeline(document_id)
        return jsonify({'timeline': timeline}), 200
    except Exception as e:
        logger.error(f"Error generating timeline: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/flowchart', methods=['GET'])
def generate_flowchart(document_id):
    """Generate flowchart from document"""
    try:
        flowchart = visualization_service.generate_flowchart(document_id)
        return jsonify({'flowchart': flowchart}), 200
    except Exception as e:
        logger.error(f"Error generating flowchart: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Text Analysis ====================
@app.route('/api/documents/<document_id>/readability', methods=['GET'])
def analyze_readability(document_id):
    """Analyze document readability"""
    try:
        readability = analysis_service.analyze_readability(document_id)
        return jsonify({'readability': readability}), 200
    except Exception as e:
        logger.error(f"Error analyzing readability: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/extract-entities', methods=['GET'])
def extract_entities(document_id):
    """Extract key entities (names, dates, places, formulas)"""
    try:
        entities = analysis_service.extract_entities(document_id)
        return jsonify({'entities': entities}), 200
    except Exception as e:
        logger.error(f"Error extracting entities: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Document Transformation ====================
@app.route('/api/documents/<document_id>/transform', methods=['POST'])
def transform_document(document_id):
    """Transform document to different formats"""
    try:
        data = request.json
        format_type = data.get('format')  # academic, marketing, blog, notes, slides
        
        transformed = analysis_service.transform_document(document_id, format_type)
        return jsonify({'transformed': transformed}), 200
    except Exception as e:
        logger.error(f"Error transforming document: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ==================== Security ====================
@app.route('/api/documents/<document_id>/pii-scan', methods=['GET'])
def scan_pii(document_id):
    """Scan document for PII and redact if needed"""
    try:
        pii_data = security_service.scan_pii(document_id)
        return jsonify({'pii_detected': pii_data}), 200
    except Exception as e:
        logger.error(f"Error scanning PII: {str(e)}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)

