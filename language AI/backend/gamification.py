from datetime import datetime, timedelta
from typing import Dict, List
from database import User, Session, Badge, Progress, SessionLocal

class GamificationService:
    def __init__(self):
        self.db = SessionLocal()
    
    def update_streak(self, user_id: int) -> int:
        """Update and return user's practice streak."""
        progress = self.db.query(Progress).filter_by(user_id=user_id).first()
        if not progress:
            progress = Progress(user_id=user_id)
            self.db.add(progress)
        
        today = datetime.utcnow().date()
        last_practice = progress.last_practice_date.date() if progress.last_practice_date else None
        
        if last_practice == today:
            return progress.streak_days
        
        if last_practice and last_practice == (today - timedelta(days=1)):
            progress.streak_days += 1
        elif last_practice and last_practice < (today - timedelta(days=1)):
            progress.streak_days = 1
        else:
            progress.streak_days = 1
        
        progress.last_practice_date = datetime.utcnow()
        self.db.commit()
        
        self.check_streak_badges(user_id, progress.streak_days)
        return progress.streak_days
    
    def check_streak_badges(self, user_id: int, streak: int):
        """Award badges based on streak milestones."""
        badges = {
            3: "3 Day Streak",
            7: "Week Warrior",
            14: "Two Week Champion",
            30: "Monthly Master"
        }
        
        for milestone, badge_name in badges.items():
            if streak == milestone:
                existing = self.db.query(Badge).filter_by(
                    user_id=user_id,
                    badge_name=badge_name
                ).first()
                
                if not existing:
                    badge = Badge(user_id=user_id, badge_name=badge_name)
                    self.db.add(badge)
                    self.db.commit()
    
    def check_word_mastery_badge(self, user_id: int, words_mastered: int):
        """Award badges for word mastery milestones."""
        badges = {
            10: "Word Explorer",
            50: "Vocabulary Builder",
            100: "Word Master",
            500: "Lexicon Legend"
        }
        
        for milestone, badge_name in badges.items():
            if words_mastered >= milestone:
                existing = self.db.query(Badge).filter_by(
                    user_id=user_id,
                    badge_name=badge_name
                ).first()
                
                if not existing:
                    badge = Badge(user_id=user_id, badge_name=badge_name)
                    self.db.add(badge)
                    self.db.commit()
    
    def check_grammar_badge(self, user_id: int, grammar_rules: int):
        """Award badges for grammar improvement."""
        badges = {
            5: "Grammar Beginner",
            10: "Grammar Student",
            25: "Grammar Guru"
        }
        
        for milestone, badge_name in badges.items():
            if grammar_rules >= milestone:
                existing = self.db.query(Badge).filter_by(
                    user_id=user_id,
                    badge_name=badge_name
                ).first()
                
                if not existing:
                    badge = Badge(user_id=user_id, badge_name=badge_name)
                    self.db.add(badge)
                    self.db.commit()
    
    def get_user_badges(self, user_id: int) -> List[Dict]:
        """Get all badges earned by user."""
        badges = self.db.query(Badge).filter_by(user_id=user_id).all()
        return [
            {
                'name': badge.badge_name,
                'earned_at': badge.earned_at.isoformat()
            }
            for badge in badges
        ]
    
    def update_progress(self, user_id: int, session_score: float, words_used: int = 0):
        """Update user progress metrics."""
        progress = self.db.query(Progress).filter_by(user_id=user_id).first()
        if not progress:
            progress = Progress(user_id=user_id)
            self.db.add(progress)
        
        progress.total_sessions += 1
        total_score = (progress.average_score * (progress.total_sessions - 1) + session_score) / progress.total_sessions
        progress.average_score = total_score
        
        if words_used > 0:
            progress.words_mastered += words_used
            self.check_word_mastery_badge(user_id, progress.words_mastered)
        
        self.db.commit()
        return progress
    
    def get_leaderboard(self, limit: int = 10) -> List[Dict]:
        """Get top users by various metrics."""
        top_users = self.db.query(Progress).order_by(
            Progress.average_score.desc()
        ).limit(limit).all()
        
        return [
            {
                'user_id': p.user_id,
                'average_score': p.average_score,
                'total_sessions': p.total_sessions,
                'streak_days': p.streak_days
            }
            for p in top_users
        ]
    
    def get_daily_goal_progress(self, user_id: int, goal_words: int = 5) -> Dict:
        """Track progress toward daily word goal."""
        today = datetime.utcnow().date()
        sessions_today = self.db.query(Session).filter(
            Session.user_id == user_id,
            Session.started_at >= datetime.combine(today, datetime.min.time())
        ).all()
        
        words_used = 0
        for session in sessions_today:
            for msg in session.messages:
                if msg.role == 'user':
                    words_used += len(msg.content.split())
        
        return {
            'goal': goal_words,
            'current': words_used,
            'progress_percent': min(100, (words_used / goal_words * 100) if goal_words > 0 else 0),
            'completed': words_used >= goal_words
        }

