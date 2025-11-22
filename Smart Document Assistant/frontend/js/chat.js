// Chat Functionality

document.addEventListener('DOMContentLoaded', () => {
    setupChat();
});

function setupChat() {
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const directQuotesCheckbox = document.getElementById('direct-quotes-only');

    // Send on Enter (Shift+Enter for new line)
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    sendBtn.addEventListener('click', sendMessage);
}

async function sendMessage() {
    const chatInput = document.getElementById('chat-input');
    const query = chatInput.value.trim();
    
    if (!query) return;
    
    if (!currentDocumentId) {
        showNotification('Please upload and select a document first', 'error');
        return;
    }

    const useDirectQuotes = document.getElementById('direct-quotes-only').checked;

    // Clear input
    chatInput.value = '';

    // Add user message
    addMessage('user', query);

    // Show loading
    const loadingId = addMessage('assistant', 'Thinking...', true);

    try {
        // Get response from API
        const response = await window.api.chat(
            query,
            selectedDocuments,
            useDirectQuotes
        );

        // Remove loading message
        removeMessage(loadingId);

        // Add assistant response
        addMessage('assistant', response.answer, false, {
            sources: response.sources,
            confidence: response.confidence,
            intent: response.intent
        });

        // Update confidence display
        updateConfidence(response.confidence);

        // Update sources
        updateSources(response.sources);

        // Show intent badge
        showIntentBadge(response.intent);

    } catch (error) {
        console.error('Chat error:', error);
        removeMessage(loadingId);
        addMessage('assistant', `Error: ${error.message}`, false);
    }
}

function addMessage(role, content, isLoading = false, metadata = {}) {
    const chatMessages = document.getElementById('chat-messages');
    
    // Remove welcome message if present
    const welcomeMsg = chatMessages.querySelector('.welcome-message');
    if (welcomeMsg) {
        welcomeMsg.remove();
    }

    const messageId = `msg-${Date.now()}-${Math.random()}`;
    const timestamp = new Date().toLocaleTimeString();

    const messageDiv = document.createElement('div');
    messageDiv.id = messageId;
    messageDiv.className = `message ${role}`;

    let sourcesHtml = '';
    if (metadata.sources && metadata.sources.length > 0) {
        sourcesHtml = `
            <div class="sources">
                <strong>Sources:</strong>
                ${metadata.sources.map((source, idx) => `
                    <div class="source-item">${idx + 1}. ${source.filename || 'Document'} (chunk ${source.chunk_index || 'N/A'})</div>
                `).join('')}
            </div>
        `;
    }

    messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-role">${role === 'user' ? 'You' : 'Assistant'}</span>
            <span class="message-time">${timestamp}</span>
        </div>
        <div class="message-content">
            ${isLoading ? '<span class="loading"></span>' : formatMessage(content)}
            ${sourcesHtml}
        </div>
    `;

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageId;
}

function removeMessage(messageId) {
    const message = document.getElementById(messageId);
    if (message) {
        message.remove();
    }
}

function formatMessage(content) {
    // Simple markdown-like formatting
    return content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

function updateConfidence(confidence) {
    const confidenceFill = document.getElementById('confidence-fill');
    const confidenceText = document.getElementById('confidence-text');
    
    if (confidenceFill && confidenceText) {
        const percentage = Math.round(confidence * 100);
        confidenceFill.style.width = `${percentage}%`;
        confidenceText.textContent = `${percentage}%`;
    }
}

function updateSources(sources) {
    const sourcesList = document.getElementById('sources-list');
    
    if (!sources || sources.length === 0) {
        sourcesList.innerHTML = '<p class="empty-state">No sources yet</p>';
        return;
    }

    sourcesList.innerHTML = sources.map((source, idx) => `
        <div class="source-item">
            <strong>${idx + 1}.</strong> ${source.filename || 'Document'}
            <br><small>Chunk ${source.chunk_index || 'N/A'}</small>
        </div>
    `).join('');
}

function showIntentBadge(intent) {
    const intentBadges = document.getElementById('intent-badges');
    
    const badge = document.createElement('span');
    badge.className = 'intent-badge';
    badge.textContent = `Intent: ${intent}`;
    
    intentBadges.innerHTML = '';
    intentBadges.appendChild(badge);
}

