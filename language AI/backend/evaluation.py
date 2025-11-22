from typing import List, Dict
from database import Message, Session

class EvaluationService:
    def __init__(self, ai_service):
        self.ai_service = ai_service
    
    def calculate_session_score(self, session: Session) -> float:
        """Calculate average score from all messages in session."""
        if not session.messages:
            return 0.0
        
        user_messages = [msg for msg in session.messages if msg.role == 'user']
        if not user_messages:
            return 0.0
        
        total_score = sum(msg.score for msg in user_messages if msg.score)
        return total_score / len(user_messages)
    
    def get_mistakes_summary(self, session: Session) -> List[Dict]:
        """Get all mistakes from session messages."""
        mistakes = []
        for message in session.messages:
            if message.role == 'user' and message.mistakes:
                import json
                try:
                    mistake_list = json.loads(message.mistakes) if isinstance(message.mistakes, str) else message.mistakes
                    for mistake in mistake_list:
                        mistakes.append({
                            'message': message.content,
                            'mistake': mistake.get('original', ''),
                            'correction': mistake.get('corrected', ''),
                            'explanation': mistake.get('explanation', '')
                        })
                except:
                    pass
        return mistakes
    
    def generate_progress_metrics(self, session: Session) -> Dict:
        """Generate progress metrics from session."""
        user_messages = [msg for msg in session.messages if msg.role == 'user']
        
        total_mistakes = sum(1 for msg in user_messages if msg.mistakes)
        total_corrections = sum(1 for msg in user_messages if msg.corrected_content)
        
        return {
            'total_messages': len(user_messages),
            'mistakes_found': total_mistakes,
            'corrections_made': total_corrections,
            'improvement_rate': (total_corrections / len(user_messages) * 100) if user_messages else 0
        }

