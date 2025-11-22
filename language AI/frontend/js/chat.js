// API will be loaded from api.js
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

let sessionId = null;
let userId = null;
let targetLanguage = null;
let goal = null;
let scenario = null;
let mode = null;
let conversationHistory = [];

document.addEventListener('DOMContentLoaded', () => {
    sessionId = sessionStorage.getItem('sessionId');
    userId = sessionStorage.getItem('userId');
    targetLanguage = sessionStorage.getItem('targetLanguage');
    goal = sessionStorage.getItem('goal');
    scenario = sessionStorage.getItem('scenario');
    mode = sessionStorage.getItem('mode');

    if (!sessionId) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('language-display').textContent = `Language: ${targetLanguage.toUpperCase()}`;
    document.getElementById('scenario-display').textContent = `Scenario: ${scenario}`;
    document.getElementById('mode-display').textContent = `Mode: ${mode}`;

    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const evaluateButton = document.getElementById('evaluate-button');
    const modeToggle = document.getElementById('mode-toggle');
    const closeEvaluation = document.getElementById('close-evaluation');

    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    sendButton.addEventListener('click', sendMessage);
    evaluateButton.addEventListener('click', requestEvaluation);
    modeToggle.addEventListener('click', toggleMode);
    closeEvaluation.addEventListener('click', () => {
        document.getElementById('evaluation-modal').classList.add('hidden');
    });

    loadInitialMessage();
});

async function loadInitialMessage() {
    const systemPrompt = sessionStorage.getItem('systemPrompt');
    if (systemPrompt) {
        addMessage('assistant', 'Hello! Let\'s start practicing. I\'ll help you improve your language skills. Begin by greeting me!', null);
    }
}

async function sendMessage() {
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const message = messageInput.value.trim();

    if (!message) return;

    if (message === '/evaluate') {
        requestEvaluation();
        messageInput.value = '';
        return;
    }

    addMessage('user', message, null);
    messageInput.value = '';
    messageInput.disabled = true;
    sendButton.disabled = true;
    showTypingIndicator();

    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api
            ? await window.api.sendMessage({
                session_id: sessionId,
                message: message,
                mode: mode
            })
            : await fetch(`${API_BASE_URL}/chat/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    message: message,
                    mode: mode
                })
            }).then(res => {
                if (!res.ok) throw new Error('Failed to send message');
                return res.json();
            });
        hideTypingIndicator();

        if (data.user_message) {
            updateLastUserMessage(data.user_message);
        }

        if (data.ai_response) {
            addMessage(
                'assistant',
                data.ai_response.content,
                data.ai_response.translation
            );
        }
    } catch (error) {
        console.error('Error sending message:', error);
        hideTypingIndicator();
        addMessage('assistant', 'Sorry, I encountered an error. Please make sure the backend server is running and try again.', null);
        if (window.utils) {
            window.utils.showToast('Failed to send message. Please check your connection and try again.', 'error');
        } else {
            showError('Failed to send message. Please check your connection and try again.');
        }
    } finally {
        messageInput.disabled = false;
        sendButton.disabled = false;
        messageInput.focus();
    }
}

function addMessage(role, content, translation = null, corrections = null, mistakes = null, tips = null, score = null) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    let html = `<div class="message-bubble">`;
    html += `<div class="message-content">${escapeHtml(content)}</div>`;

    if (translation && mode === 'bilingual') {
        html += `<div class="message-translation">${escapeHtml(translation)}</div>`;
    }

    if (corrections && corrections !== content) {
        html += `<div class="message-corrected">Corrected: ${escapeHtml(corrections)}</div>`;
    }

    if (mistakes && mistakes.length > 0) {
        html += `<div class="message-mistakes ${mode === 'exam' ? 'exam-mode' : ''}">`;
        mistakes.forEach(mistake => {
            html += `<div class="mistake-item ${mode === 'exam' ? 'exam-mode' : ''}">`;
            html += `<strong>${escapeHtml(mistake.original)}</strong> → ${escapeHtml(mistake.corrected)}`;
            if (mistake.explanation) {
                html += ` (${escapeHtml(mistake.explanation)})`;
            }
            html += `</div>`;
        });
        html += `</div>`;
    }

    if (tips && tips.length > 0) {
        html += `<div class="message-tips">`;
        tips.forEach(tip => {
            html += `<div class="tip-item">💡 ${escapeHtml(tip)}</div>`;
        });
        html += `</div>`;
    }

    if (score !== null && role === 'user') {
        html += `<div class="message-score">Score: ${score}/100</div>`;
    }

    html += `</div>`;
    messageDiv.innerHTML = html;

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    conversationHistory.push({ role, content });
}

function updateLastUserMessage(userMessageData) {
    const messagesContainer = document.getElementById('chat-messages');
    const lastMessage = messagesContainer.lastElementChild;
    
    if (!lastMessage || !lastMessage.classList.contains('user')) {
        return;
    }

    const correctionDisplay = document.getElementById('correction-display');
    const correctedText = document.getElementById('corrected-text');
    const mistakesList = document.getElementById('mistakes-list');
    const tipsList = document.getElementById('tips-list');
    const scoreDisplay = document.getElementById('score-display');

    if (userMessageData.corrected && userMessageData.corrected !== userMessageData.content) {
        correctedText.textContent = userMessageData.corrected;
        correctionDisplay.classList.remove('hidden');
    } else {
        correctionDisplay.classList.add('hidden');
    }

    mistakesList.innerHTML = '';
    if (userMessageData.mistakes && userMessageData.mistakes.length > 0) {
        userMessageData.mistakes.forEach(mistake => {
            const mistakeDiv = document.createElement('div');
            mistakeDiv.className = 'mistake-display';
            mistakeDiv.innerHTML = `
                <strong>${escapeHtml(mistake.original)}</strong> → ${escapeHtml(mistake.corrected)}
                ${mistake.explanation ? `<br><small>${escapeHtml(mistake.explanation)}</small>` : ''}
            `;
            mistakesList.appendChild(mistakeDiv);
        });
    }

    tipsList.innerHTML = '';
    if (userMessageData.tips && userMessageData.tips.length > 0) {
        userMessageData.tips.forEach(tip => {
            const tipDiv = document.createElement('div');
            tipDiv.className = 'tip-display';
            tipDiv.textContent = `💡 ${tip}`;
            tipsList.appendChild(tipDiv);
        });
    }

    if (userMessageData.score !== null) {
        scoreDisplay.textContent = `Score: ${userMessageData.score}/100`;
    }

    const messageBubble = lastMessage.querySelector('.message-bubble');
    if (userMessageData.mistakes && userMessageData.mistakes.length > 0 && mode === 'exam') {
        messageBubble.style.border = '2px solid #dc3545';
    }
}

async function requestEvaluation() {
    const evaluateButton = document.getElementById('evaluate-button');
    evaluateButton.disabled = true;
    evaluateButton.textContent = 'Evaluating...';

    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api
            ? await window.api.evaluateConversation(sessionId)
            : await fetch(`${API_BASE_URL}/chat/evaluate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    session_id: sessionId
                })
            }).then(res => {
                if (!res.ok) throw new Error('Failed to evaluate');
                return res.json();
            });
        
        displayEvaluation(data.evaluation, data.progress_metrics, data.session_score);
    } catch (error) {
        console.error('Error evaluating:', error);
        if (window.utils) {
            window.utils.showToast('Failed to generate evaluation. Please try again.', 'error');
        } else {
            alert('Failed to generate evaluation. Please try again.');
        }
    } finally {
        evaluateButton.disabled = false;
        evaluateButton.textContent = 'Request Evaluation';
    }
}

function displayEvaluation(evaluation, progressMetrics, sessionScore) {
    const modal = document.getElementById('evaluation-modal');
    const content = document.getElementById('evaluation-content');

    let html = `
        <div class="score-section">
            <div class="score-circle">${Math.round(evaluation.overall_score || sessionScore || 0)}</div>
            <p style="font-size: 1.1em; color: #8b949e;">Overall Score</p>
        </div>

        <div class="summary-section">
            <div class="section-title">Summary</div>
            <p>${escapeHtml(evaluation.summary || 'No summary available')}</p>
        </div>
    `;

    if (evaluation.mistakes && evaluation.mistakes.length > 0) {
        html += `
            <div class="mistakes-section">
                <div class="section-title">Mistakes Found</div>
        `;
        evaluation.mistakes.forEach(mistake => {
            html += `
                <div class="mistake-item-eval">
                    <strong>Original:</strong> ${escapeHtml(mistake.message || '')}<br>
                    <strong>Mistake:</strong> ${escapeHtml(mistake.mistake || '')}<br>
                    <strong>Correction:</strong> ${escapeHtml(mistake.correction || '')}<br>
                    ${mistake.explanation ? `<strong>Explanation:</strong> ${escapeHtml(mistake.explanation)}` : ''}
                </div>
            `;
        });
        html += `</div>`;
    }

    if (evaluation.strengths && evaluation.strengths.length > 0) {
        html += `
            <div class="strengths-section">
                <div class="section-title">Strengths</div>
        `;
        evaluation.strengths.forEach(strength => {
            html += `<div class="strength-item">✓ ${escapeHtml(strength)}</div>`;
        });
        html += `</div>`;
    }

    if (evaluation.improvements && evaluation.improvements.length > 0) {
        html += `
            <div class="improvements-section">
                <div class="section-title">Areas for Improvement</div>
        `;
        evaluation.improvements.forEach(improvement => {
            html += `<div class="improvement-item">→ ${escapeHtml(improvement)}</div>`;
        });
        html += `</div>`;
    }

    if (evaluation.recommendations && evaluation.recommendations.length > 0) {
        html += `
            <div class="recommendations-section">
                <div class="section-title">Recommendations</div>
        `;
        evaluation.recommendations.forEach(rec => {
            html += `<div class="improvement-item">💡 ${escapeHtml(rec)}</div>`;
        });
        html += `</div>`;
    }

    content.innerHTML = html;
    modal.classList.remove('hidden');
}

function toggleMode() {
    const modes = ['casual', 'bilingual', 'immersion', 'exam'];
    const currentIndex = modes.indexOf(mode);
    mode = modes[(currentIndex + 1) % modes.length];
    sessionStorage.setItem('mode', mode);
    document.getElementById('mode-display').textContent = `Mode: ${mode}`;
}

function showTypingIndicator() {
    document.getElementById('typing-indicator').classList.remove('hidden');
}

function hideTypingIndicator() {
    document.getElementById('typing-indicator').classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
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
        animation: slideDown 0.3s ease-out;
        max-width: 90%;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.style.animation = 'slideUp 0.3s ease-out';
        setTimeout(() => errorDiv.remove(), 300);
    }, 3000);
}

function showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #161b22;
        border: 1px solid #3fb950;
        color: #3fb950;
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        z-index: 2000;
        animation: slideDown 0.3s ease-out;
        max-width: 90%;
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.style.animation = 'slideUp 0.3s ease-out';
        setTimeout(() => successDiv.remove(), 300);
    }, 2000);
}

