# AI Language Teacher

An AI-powered language learning platform that provides personalized, scenario-based conversation practice with real-time corrections, gamification, and progress tracking.

## Features

### Core Features
- **Language Selection**: Practice multiple languages (English, French, Spanish, German, Italian, Portuguese, Japanese, Chinese)
- **Goal-Based Learning**: Choose from Travel, Exam Prep, Business, Creative Writing, or Casual Conversation
- **Scenario-Based Practice**: Real-world scenarios like airports, restaurants, hotels, business meetings
- **Real-Time Corrections**: Instant grammar and vocabulary feedback with explanations
- **Multiple Learning Modes**: Casual, Bilingual, Immersion, and Exam modes

### Advanced Features
- **Evaluation Reports**: Comprehensive analysis of conversation performance
- **Progress Dashboard**: Track words mastered, grammar improvements, streaks, and scores
- **Gamification**: Badges, daily goals, leaderboards, and achievement tracking
- **Accessibility**: Font size adjustment, color themes, native language explanations
- **Personalization**: Adaptive learning paths and personalized recommendations

## Tech Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Python with Flask
- **AI Integration**: OpenAI API (GPT-3.5-turbo / GPT-4)
- **Database**: SQLite (development), PostgreSQL (production-ready)
- **Deployment**: Docker

## Setup Instructions

### Prerequisites
- Python 3.11+
- Docker and Docker Compose (optional)
- OpenAI API key

### Local Development

1. **Clone and navigate to the project:**
   ```bash
   cd "language AI"
   ```

2. **Set up backend:**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Configure environment:**
   Create a `.env` file in the `backend` directory:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-3.5-turbo
   ```

4. **Initialize database:**
   ```bash
   python -c "from database import Base, engine; Base.metadata.create_all(engine)"
   ```

5. **Start backend server:**
   ```bash
   python app.py
   ```
   The backend will run on `http://localhost:5000`

6. **Open frontend:**
   - Open `frontend/index.html` in a web browser
   - Or use a local server:
     ```bash
     cd frontend
     python -m http.server 8000
     ```
     Then visit `http://localhost:8000`

### Docker Deployment

1. **Create `.env` file** in the project root:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-3.5-turbo
   ```

2. **Build and run:**
   ```bash
   docker-compose up --build
   ```

3. **Access the application:**
   - Backend: `http://localhost:5000`
   - Frontend: Serve `frontend/` directory with any web server

## Usage

1. **Start a Session:**
   - Select your target language
   - Choose a learning goal (Travel, Exam Prep, etc.)
   - Pick a scenario
   - Select learning mode
   - Click "Start Learning"

2. **Practice:**
   - Type messages in your target language
   - Receive real-time corrections and tips
   - View translations in bilingual mode
   - Switch modes anytime

3. **Get Evaluated:**
   - Click "Request Evaluation" or type `/evaluate`
   - Review comprehensive performance report
   - See mistakes, strengths, and recommendations

4. **Track Progress:**
   - Visit the Dashboard to see statistics
   - View badges and achievements
   - Check daily goals and streaks
   - See leaderboard rankings

## API Endpoints

- `POST /api/chat/start` - Initialize conversation session
- `POST /api/chat/message` - Send message and get AI response
- `POST /api/chat/evaluate` - Request conversation evaluation
- `GET /api/progress/dashboard` - Get user progress data
- `GET /api/gamification/stats` - Get badges, streaks, leaderboard
- `POST /api/explain` - Get explanation in native language

## Project Structure

```
language AI/
├── backend/
│   ├── app.py              # Main Flask application
│   ├── ai_service.py       # OpenAI integration
│   ├── database.py         # Database models
│   ├── evaluation.py       # Evaluation logic
│   ├── gamification.py    # Badges, streaks, leaderboard
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Welcome screen
│   ├── chat.html           # Chat interface
│   ├── dashboard.html      # Progress dashboard
│   ├── css/                # Stylesheets
│   └── js/                 # JavaScript modules
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker Compose setup
└── README.md              # This file
```

## Configuration

### Environment Variables
- `OPENAI_API_KEY`: Your OpenAI API key (required)
- `OPENAI_MODEL`: Model to use (default: gpt-3.5-turbo)

### Learning Modes
- **Casual**: Relaxed conversation with gentle corrections
- **Bilingual**: Messages shown in both target language and English
- **Immersion**: No translations, full immersion experience
- **Exam**: Strict scoring with detailed error highlighting

## Troubleshooting

### Backend not starting
- Check that Python dependencies are installed
- Verify `.env` file exists with valid API key
- Ensure port 5000 is not in use

### Frontend can't connect to backend
- Verify backend is running on `http://localhost:5000`
- Check CORS settings if accessing from different origin
- Update `API_BASE_URL` in JavaScript files if needed

### AI responses not working
- Verify OpenAI API key is valid
- Check API quota/credits
- Review error messages in browser console

## Future Enhancements

- Audio conversation support (Speech-to-Text, Text-to-Speech)
- More language options
- Advanced grammar analysis
- Social features (practice with friends)
- Mobile app version

## License

This project is part of the BuildwithAI event.

## Contributors

Built with AI assistance for the BuildwithAI event.

