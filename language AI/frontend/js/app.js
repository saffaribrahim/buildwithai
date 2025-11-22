// API will be loaded from api.js
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

const scenarios = {
    travel: ['airport', 'restaurant', 'hotel', 'taxi', 'shopping'],
    exam: ['formal_conversation', 'essay_discussion', 'presentation', 'interview'],
    business: ['meeting', 'negotiation', 'presentation', 'networking'],
    creative: ['storytelling', 'poetry', 'dialogue', 'character_creation'],
    casual: ['daily_conversation', 'hobbies', 'weather', 'family']
};

let selectedLanguage = 'en';
let selectedGoal = null;
let selectedScenario = null;
let selectedMode = 'casual';
let username = 'guest';

document.addEventListener('DOMContentLoaded', () => {
    const languageSelect = document.getElementById('language-select');
    const goalCards = document.querySelectorAll('.goal-card');
    const scenarioSelection = document.getElementById('scenario-selection');
    const scenarioCards = document.getElementById('scenario-cards');
    const modeSelection = document.getElementById('mode-selection');
    const usernameInput = document.getElementById('username-input');
    const startButton = document.getElementById('start-button');
    const usernameField = document.getElementById('username');

    languageSelect.addEventListener('change', (e) => {
        selectedLanguage = e.target.value;
    });

    goalCards.forEach(card => {
        card.addEventListener('click', () => {
            goalCards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            selectedGoal = card.dataset.goal;
            
            showScenarioSelection();
        });
    });

    function showScenarioSelection() {
        if (!selectedGoal) return;
        
        const goalScenarios = scenarios[selectedGoal] || scenarios.casual;
        scenarioCards.innerHTML = '';
        
        goalScenarios.forEach(scenario => {
            const card = document.createElement('div');
            card.className = 'scenario-card';
            card.textContent = scenario.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
            card.dataset.scenario = scenario;
            card.addEventListener('click', () => {
                document.querySelectorAll('.scenario-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                selectedScenario = scenario;
                showModeSelection();
            });
            scenarioCards.appendChild(card);
        });
        
        scenarioSelection.classList.remove('hidden');
    }

    function showModeSelection() {
        if (!selectedScenario) return;
        modeSelection.classList.remove('hidden');
        usernameInput.classList.remove('hidden');
        startButton.classList.remove('hidden');
    }

    document.querySelectorAll('input[name="mode"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            selectedMode = e.target.value;
        });
    });

    if (usernameField) {
        usernameField.addEventListener('input', (e) => {
            username = e.target.value || 'guest';
        });
        
        // Add form validation
        usernameField.addEventListener('blur', () => {
            if (window.utils) {
                window.utils.validateField(usernameField);
            }
        });
    }

    startButton.addEventListener('click', () => {
        if (!selectedGoal || !selectedScenario) {
            if (window.utils) {
                window.utils.showToast('Please select a goal and scenario', 'warning');
            } else {
                showError('Please select a goal and scenario');
            }
            return;
        }
        
        startButton.disabled = true;
        startButton.textContent = 'Starting...';
        const loader = window.utils?.showLoading(startButton);
        startConversation().finally(() => {
            if (loader) window.utils.hideLoading(loader);
        });
    });
    
    // Add smooth scrolling to navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target && window.utils) {
                window.utils.smoothScrollTo(target, 100);
            }
        });
    });
});

async function startConversation() {
    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api 
            ? await window.api.startConversation({
                target_language: selectedLanguage,
                goal: selectedGoal,
                scenario: selectedScenario,
                mode: selectedMode,
                username: username
            })
            : await fetch(`${API_BASE_URL}/chat/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target_language: selectedLanguage,
                    goal: selectedGoal,
                    scenario: selectedScenario,
                    mode: selectedMode,
                    username: username
                })
            }).then(res => {
                if (!res.ok) throw new Error('Failed to start conversation');
                return res.json();
            });
        
        sessionStorage.setItem('sessionId', data.session_id);
        sessionStorage.setItem('userId', data.user_id);
        sessionStorage.setItem('targetLanguage', selectedLanguage);
        sessionStorage.setItem('goal', selectedGoal);
        sessionStorage.setItem('scenario', selectedScenario);
        sessionStorage.setItem('mode', selectedMode);
        sessionStorage.setItem('systemPrompt', data.system_prompt);
        
        if (typeof updateLanguageContext === 'function') {
            updateLanguageContext();
        }
        
        window.location.href = 'chat.html';
    } catch (error) {
        console.error('Error starting conversation:', error);
        const startButton = document.getElementById('start-button');
        startButton.disabled = false;
        startButton.textContent = 'Start Learning';
        showError('Failed to start conversation. Please make sure the backend server is running on http://localhost:5000');
    }
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #161b22;
        border: 1px solid #f85149;
        color: #f85149;
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        z-index: 2000;
        max-width: 90%;
        text-align: center;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

