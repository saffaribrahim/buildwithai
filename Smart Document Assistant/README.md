# Smart Document Assistant

An advanced AI-powered Document Assistant with RAG (Retrieval Augmented Generation) capabilities, multi-document intelligence, and professional-grade features.

## Features

### Core Features
- Document upload (.txt, .pdf, .docx, .png with OCR)
- Chat interface for document queries
- RAG pipeline with vector database
- Source citations and confidence scores

### Advanced Features
- Auto Table of Contents generation
- Multi-document support
- Document comparison and contradiction detection
- Smart search with highlighting
- Semantic concept mapping

### Learning & Study Tools
- Summary generator (short, medium, long)
- Flashcard generator
- Quiz generator
- FAQ generator
- Glossary builder
- Key concept extraction

### Visualization Tools
- Mindmap generator
- Timeline generator
- Flowchart generator

### Professional Tools
- API access
- Document transformation (academic, marketing, blog, etc.)
- Readability analysis
- Style improvement suggestions
- Version comparison

### Security & Compliance
- PII detection and redaction
- GDPR-friendly data handling
- Encrypted storage option
- Confidence scoring
- Source verification

## Project Structure

```
Smart Document Assistant/
├── frontend/
│   ├── index.html
│   ├── css/
│   └── js/
├── backend/
│   ├── app.py
│   ├── services/
│   ├── models/
│   └── utils/
└── README.md
```

## Setup

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Configure Environment

Create a `.env` file in the `backend/` directory:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4-turbo-preview
VECTOR_DB_PATH=./vector_db
UPLOAD_FOLDER=./uploads
MAX_FILE_SIZE=10485760
ENCRYPT_STORAGE=false
```

### 3. Start Backend

**Option 1: Using Python directly**
```bash
cd backend
python app.py
```

**Option 2: Using start script (Windows)**
```bash
cd backend
start.bat
```

**Option 3: Using start script (Linux/Mac)**
```bash
cd backend
chmod +x start.sh
./start.sh
```

The backend will start on `http://localhost:5000`

### 4. Open Frontend

Open `frontend/index.html` in a web browser or serve with a local server:

```bash
# Using Python
cd frontend
python -m http.server 8000

# Using Node.js (if you have http-server installed)
npx http-server frontend -p 8000
```

Then open `http://localhost:8000` in your browser.

## Troubleshooting

### Backend won't start

1. **Check Python version**: Requires Python 3.8+
   ```bash
   python --version
   ```

2. **Install dependencies**:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Check OpenAI API key**: Make sure `.env` file exists with valid API key

4. **Check port**: Make sure port 5000 is not already in use

### Import errors

If you get import errors, make sure you're running from the correct directory:
- From `backend/` directory: `python app.py` ✅
- From root directory: `python backend/app.py` ✅
- From `backend/` directory: `python backend/app.py` ❌ (wrong!)

## Technologies

- **Backend**: Python, Flask
- **AI**: OpenAI API, LangChain
- **Vector DB**: ChromaDB
- **Frontend**: HTML5, CSS3, JavaScript
- **Document Processing**: PyPDF2, python-docx, Pillow, Tesseract OCR

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/documents/upload` - Upload document
- `GET /api/documents` - List documents
- `DELETE /api/documents/<id>` - Delete document
- `POST /api/chat` - Chat with documents
- `GET /api/documents/<id>/summary` - Generate summary
- `GET /api/documents/<id>/flashcards` - Generate flashcards
- `POST /api/documents/<id>/quiz` - Generate quiz
- And many more...

## License

This project is open source and available for educational purposes.
