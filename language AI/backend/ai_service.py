import os
from openai import OpenAI
from typing import Dict, List, Optional

class AIService:
    def __init__(self):
        self.api_key = os.getenv('OPENAI_API_KEY')
        self.model = os.getenv('OPENAI_MODEL', 'gpt-3.5-turbo')
        self.client = OpenAI(api_key=self.api_key) if self.api_key else None
    
    def generate_conversation_start(self, target_language: str, goal: str, scenario: str, mode: str) -> str:
        """Generate the initial conversation prompt based on scenario and goal."""
        
        scenario_prompts = {
            'airport': f"You are a helpful ticket agent at an airport. The traveler wants to know about their flight. Start by greeting them and asking how you can help.",
            'restaurant': f"You are a friendly waiter at a restaurant. The customer has just been seated. Greet them and offer them a menu.",
            'hotel': f"You are a hotel receptionist. A guest is checking in. Greet them warmly and ask for their reservation details.",
            'business': f"You are a professional colleague in a business meeting. Greet the person and start a professional conversation.",
            'casual': f"You are a friendly conversation partner. Start a casual conversation about everyday topics."
        }
        
        role_prompt = scenario_prompts.get(scenario.lower(), scenario_prompts['casual'])
        
        system_prompt = f"""You are a language teacher helping a student practice {target_language}. 
The student's goal is: {goal}
Scenario: {scenario}
Mode: {mode}

{role_prompt}

Rules:
- Respond ONLY in {target_language}
- Keep responses natural and conversational
- If mode is 'bilingual', provide both {target_language} and English translations
- If mode is 'exam', be more formal and correct
- If mode is 'immersion', never provide translations
- Encourage the student and provide gentle corrections when needed
- Keep responses concise (2-3 sentences max)"""
        
        return system_prompt
    
    def generate_response(self, messages: List[Dict], system_prompt: str, mode: str) -> Dict:
        """Generate AI response to user message."""
        
        try:
            conversation = [{"role": "system", "content": system_prompt}]
            conversation.extend(messages)
            
            if not self.client:
                return {
                    'content': "OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.",
                    'translation': None,
                    'error': 'API key missing'
                }
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=conversation,
                temperature=0.7,
                max_tokens=200
            )
            
            ai_message = response.choices[0].message.content
            
            result = {
                'content': ai_message,
                'translation': None
            }
            
            if mode == 'bilingual' and self.client:
                translation_response = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": "Translate the following message to English. Only provide the translation, nothing else."},
                        {"role": "user", "content": ai_message}
                    ],
                    temperature=0.3,
                    max_tokens=100
                )
                result['translation'] = translation_response.choices[0].message.content
            
            return result
            
        except Exception as e:
            return {
                'content': f"I apologize, but I'm having trouble responding right now. Please try again. ({str(e)})",
                'translation': None,
                'error': str(e)
            }
    
    def analyze_message(self, user_message: str, target_language: str) -> Dict:
        """Analyze user message for mistakes and provide corrections."""
        
        try:
            prompt = f"""Analyze this {target_language} message from a language learner. 
Identify any grammar mistakes, awkward phrasings, or vocabulary issues.

User message: "{user_message}"

Respond in JSON format:
{{
    "corrected_message": "the corrected version",
    "mistakes": [
        {{
            "original": "mistake text",
            "corrected": "correction",
            "explanation": "brief explanation"
        }}
    ],
    "score": 85,
    "tips": ["helpful tip 1", "helpful tip 2"]
}}"""
            
            if not self.client:
                return {
                    'corrected_message': user_message,
                    'mistakes': [],
                    'score': 100,
                    'tips': [],
                    'error': 'API key missing'
                }
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a language teacher. Provide corrections in JSON format only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=300
            )
            
            import json
            result_text = response.choices[0].message.content
            result = json.loads(result_text)
            return result
            
        except Exception as e:
            return {
                'corrected_message': user_message,
                'mistakes': [],
                'score': 100,
                'tips': [],
                'error': str(e)
            }
    
    def evaluate_conversation(self, conversation_history: List[Dict], target_language: str, goal: str) -> Dict:
        """Evaluate entire conversation and generate comprehensive report."""
        
        try:
            conversation_text = "\n".join([
                f"{msg['role']}: {msg['content']}" 
                for msg in conversation_history
            ])
            
            prompt = f"""Evaluate this {target_language} conversation from a language learning session.

Goal: {goal}
Conversation:
{conversation_text}

Provide a comprehensive evaluation in JSON format:
{{
    "overall_score": 82,
    "summary": "Overall performance summary",
    "mistakes": [
        {{
            "message": "original message with mistake",
            "mistake": "what was wrong",
            "correction": "corrected version",
            "explanation": "why it's wrong"
        }}
    ],
    "strengths": ["strength 1", "strength 2"],
    "improvements": ["area 1 to improve", "area 2 to improve"],
    "recommendations": ["recommendation 1", "recommendation 2"]
}}"""
            
            if not self.client:
                return {
                    'overall_score': 0,
                    'summary': "OpenAI API key not configured.",
                    'mistakes': [],
                    'strengths': [],
                    'improvements': [],
                    'recommendations': []
                }
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are an expert language teacher. Provide detailed evaluations in JSON format only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=500
            )
            
            import json
            result_text = response.choices[0].message.content
            result = json.loads(result_text)
            return result
            
        except Exception as e:
            return {
                'overall_score': 0,
                'summary': f"Evaluation error: {str(e)}",
                'mistakes': [],
                'strengths': [],
                'improvements': [],
                'recommendations': []
            }

