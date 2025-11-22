from flask import Flask, request, jsonify
from flask_cors import CORS
from database import get_db, User, Session, Message, Progress
from ai_service import AIService
from evaluation import EvaluationService
from gamification import GamificationService
import os
from dotenv import load_dotenv

load_dotenv()
import json
from datetime import datetime

app = Flask(__name__)
CORS(app, resources={
    r"/api/*": {"origins": "*"},
    r"/health": {"origins": "*"}
})

ai_service = AIService()
evaluation_service = EvaluationService(ai_service)
gamification_service = GamificationService()

@app.route('/api/chat/start', methods=['POST'])
def start_conversation():
    """Initialize a new conversation session."""
    data = request.json
    target_language = data.get('target_language', 'en')
    goal = data.get('goal', 'casual conversation')
    scenario = data.get('scenario', 'casual')
    mode = data.get('mode', 'casual')
    username = data.get('username', 'guest')
    
    db = next(get_db())
    
    user = db.query(User).filter_by(username=username).first()
    if not user:
        user = User(username=username)
        db.add(user)
        db.commit()
        db.refresh(user)
        
        progress = Progress(user_id=user.id)
        db.add(progress)
        db.commit()
    
    session = Session(
        user_id=user.id,
        target_language=target_language,
        goal=goal,
        scenario=scenario,
        mode=mode
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    
    system_prompt = ai_service.generate_conversation_start(
        target_language, goal, scenario, mode
    )
    
    initial_response = ai_service.generate_response(
        [{"role": "user", "content": "Start the conversation"}],
        system_prompt,
        mode
    )
    
    ai_message = Message(
        session_id=session.id,
        role='assistant',
        content=initial_response['content']
    )
    db.add(ai_message)
    db.commit()
    
    return jsonify({
        'session_id': session.id,
        'user_id': user.id,
        'initial_message': {
            'content': initial_response['content'],
            'translation': initial_response.get('translation'),
            'role': 'assistant'
        },
        'system_prompt': system_prompt
    })

@app.route('/api/chat/message', methods=['POST'])
def send_message():
    """Send user message and get AI response with corrections."""
    data = request.json
    session_id = data.get('session_id')
    user_message = data.get('message', '')
    mode = data.get('mode', 'casual')
    
    db = next(get_db())
    session = db.query(Session).filter_by(id=session_id).first()
    
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    
    analysis = ai_service.analyze_message(user_message, session.target_language)
    
    user_msg = Message(
        session_id=session_id,
        role='user',
        content=user_message,
        corrected_content=analysis.get('corrected_message'),
        mistakes=json.dumps(analysis.get('mistakes', [])),
        score=analysis.get('score', 100)
    )
    db.add(user_msg)
    db.commit()
    
    conversation_history = []
    for msg in session.messages:
        conversation_history.append({
            'role': msg.role,
            'content': msg.content
        })
    conversation_history.append({
        'role': 'user',
        'content': user_message
    })
    
    system_prompt = ai_service.generate_conversation_start(
        session.target_language,
        session.goal,
        session.scenario,
        mode
    )
    
    ai_response = ai_service.generate_response(
        conversation_history,
        system_prompt,
        mode
    )
    
    ai_message = Message(
        session_id=session_id,
        role='assistant',
        content=ai_response['content']
    )
    db.add(ai_message)
    db.commit()
    
    return jsonify({
        'user_message': {
            'content': user_message,
            'corrected': analysis.get('corrected_message'),
            'mistakes': analysis.get('mistakes', []),
            'score': analysis.get('score', 100),
            'tips': analysis.get('tips', [])
        },
        'ai_response': {
            'content': ai_response['content'],
            'translation': ai_response.get('translation'),
            'role': 'assistant'
        }
    })

@app.route('/api/chat/evaluate', methods=['POST'])
def evaluate_conversation():
    """Evaluate entire conversation and generate report."""
    data = request.json
    session_id = data.get('session_id')
    
    db = next(get_db())
    session = db.query(Session).filter_by(id=session_id).first()
    
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    
    conversation_history = []
    for msg in session.messages:
        conversation_history.append({
            'role': msg.role,
            'content': msg.content
        })
    
    evaluation = ai_service.evaluate_conversation(
        conversation_history,
        session.target_language,
        session.goal
    )
    
    session.score = evaluation.get('overall_score', 0)
    session.ended_at = datetime.utcnow()
    db.commit()
    
    progress_metrics = evaluation_service.generate_progress_metrics(session)
    gamification_service.update_progress(session.user_id, session.score)
    gamification_service.update_streak(session.user_id)
    
    return jsonify({
        'evaluation': evaluation,
        'progress_metrics': progress_metrics,
        'session_score': session.score
    })

@app.route('/api/progress/dashboard', methods=['GET'])
def get_dashboard():
    """Get user progress dashboard data."""
    user_id = request.args.get('user_id', type=int)
    
    if not user_id:
        return jsonify({'error': 'user_id required'}), 400
    
    db = next(get_db())
    progress = db.query(Progress).filter_by(user_id=user_id).first()
    
    if not progress:
        return jsonify({
            'words_mastered': 0,
            'grammar_rules_improved': 0,
            'streak_days': 0,
            'total_sessions': 0,
            'average_score': 0.0,
            'badges': [],
            'daily_goal': gamification_service.get_daily_goal_progress(user_id)
        })
    
    badges = gamification_service.get_user_badges(user_id)
    daily_goal = gamification_service.get_daily_goal_progress(user_id)
    
    recent_sessions = db.query(Session).filter_by(user_id=user_id).order_by(
        Session.started_at.desc()
    ).limit(5).all()
    
    session_history = [
        {
            'id': s.id,
            'target_language': s.target_language,
            'goal': s.goal,
            'scenario': s.scenario,
            'score': s.score,
            'started_at': s.started_at.isoformat()
        }
        for s in recent_sessions
    ]
    
    return jsonify({
        'words_mastered': progress.words_mastered,
        'grammar_rules_improved': progress.grammar_rules_improved,
        'streak_days': progress.streak_days,
        'total_sessions': progress.total_sessions,
        'average_score': progress.average_score,
        'badges': badges,
        'daily_goal': daily_goal,
        'session_history': session_history
    })

@app.route('/api/gamification/stats', methods=['GET'])
def get_gamification_stats():
    """Get gamification statistics including leaderboard."""
    user_id = request.args.get('user_id', type=int)
    
    leaderboard = gamification_service.get_leaderboard(10)
    
    user_badges = []
    daily_goal = {}
    if user_id:
        user_badges = gamification_service.get_user_badges(user_id)
        daily_goal = gamification_service.get_daily_goal_progress(user_id)
    
    return jsonify({
        'leaderboard': leaderboard,
        'user_badges': user_badges,
        'daily_goal': daily_goal
    })

@app.route('/api/explain', methods=['POST'])
def explain_message():
    """Explain a message in the user's native language."""
    data = request.json
    message = data.get('message', '')
    target_language = data.get('target_language', 'en')
    
    try:
        if not ai_service.client:
            return jsonify({'explanation': 'AI service not configured'}), 500
        
        prompt = f"""Explain this {target_language} message in simple English. 
Provide a clear explanation of what the message means, any grammar points, and vocabulary used.

Message: "{message}"

Provide a friendly, educational explanation."""
        
        response = ai_service.client.chat.completions.create(
            model=ai_service.model,
            messages=[
                {"role": "system", "content": "You are a helpful language teacher. Explain messages clearly and simply."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.5,
            max_tokens=200
        )
        
        explanation = response.choices[0].message.content
        return jsonify({'explanation': explanation})
        
    except Exception as e:
        return jsonify({'explanation': f'Error: {str(e)}'}), 500

@app.route('/api/search', methods=['POST'])
def search():
    """AI-powered search to help students with questions."""
    data = request.json
    query = data.get('query', '')
    mode = data.get('mode', 'search')
    target_language = data.get('target_language', 'en')
    goal = data.get('goal', 'general')
    
    if not query:
        return jsonify({'error': 'Query is required'}), 400
    
    try:
        if not ai_service.client:
            return jsonify({
                'answer': 'AI service not configured. Please set OPENAI_API_KEY.',
                'suggestions': [],
                'examples': []
            })
        
        language_names = {
            'en': 'English',
            'fr': 'French',
            'es': 'Spanish',
            'de': 'German',
            'it': 'Italian',
            'pt': 'Portuguese',
            'ja': 'Japanese',
            'zh': 'Chinese'
        }
        
        lang_name = language_names.get(target_language, target_language.upper())
        
        prompt = f"""You are an expert {lang_name} language teacher. A student learning {lang_name} has asked: "{query}"

Their learning goal is: {goal}

Provide a clear, educational, and encouraging answer. Be specific and practical:
- If about grammar: Explain the rule clearly with multiple examples in {lang_name}
- If about vocabulary: Provide word definitions, usage contexts, and example sentences
- If about pronunciation: Give phonetic guidance and pronunciation tips
- If about verbs/conjugation: Show conjugation patterns with examples
- If about phrases/idioms: Explain meaning, usage, and cultural context
- Always include practical examples in {lang_name}

Format your answer with clear sections if needed. Keep it educational but not overwhelming (2-4 paragraphs max)."""
        
        response = ai_service.client.chat.completions.create(
            model=ai_service.model,
            messages=[
                {"role": "system", "content": f"You are an expert {lang_name} language teacher. Provide clear, educational answers with practical examples."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=400
        )
        
        answer = response.choices[0].message.content
        
        suggestions_prompt = f"""A student learning {lang_name} asked: "{query}". 
Suggest 3-4 related questions they might want to ask next about {lang_name} learning. 
Make them specific and helpful. Return only the questions, one per line, without numbering."""
        
        suggestions_response = ai_service.client.chat.completions.create(
            model=ai_service.model,
            messages=[
                {"role": "system", "content": f"You are a {lang_name} language learning assistant. Suggest related learning questions."},
                {"role": "user", "content": suggestions_prompt}
            ],
            temperature=0.8,
            max_tokens=150
        )
        
        suggestions_text = suggestions_response.choices[0].message.content
        suggestions = [s.strip().lstrip('- ').lstrip('• ').lstrip('* ') for s in suggestions_text.split('\n') if s.strip() and len(s.strip()) > 10][:4]
        
        examples_prompt = f"""Based on the question "{query}" about {lang_name}, provide 2-3 practical example sentences in {lang_name} that demonstrate the concept. Return only the examples, one per line."""
        
        try:
            examples_response = ai_service.client.chat.completions.create(
                model=ai_service.model,
                messages=[
                    {"role": "system", "content": f"You are a {lang_name} language teacher. Provide example sentences."},
                    {"role": "user", "content": examples_prompt}
                ],
                temperature=0.7,
                max_tokens=100
            )
            examples_text = examples_response.choices[0].message.content
            examples = [e.strip().lstrip('- ').lstrip('• ') for e in examples_text.split('\n') if e.strip() and len(e.strip()) > 5][:3]
        except:
            examples = []
        
        return jsonify({
            'answer': answer,
            'suggestions': suggestions,
            'examples': examples
        })
        
    except Exception as e:
        return jsonify({
            'answer': f'Sorry, I encountered an error: {str(e)}',
            'suggestions': [],
            'examples': []
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for Docker."""
    return jsonify({'status': 'healthy'}), 200

if __name__ == '__main__':
    debug_mode = os.getenv('FLASK_ENV') != 'production'
    app.run(debug=debug_mode, host='0.0.0.0', port=5000)

