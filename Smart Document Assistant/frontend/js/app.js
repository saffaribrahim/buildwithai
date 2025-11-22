// Main Application Logic

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

let selectedDocuments = [];
let currentDocumentId = null;

async function initializeApp() {
    // Check backend connection
    try {
        await window.api.healthCheck();
        console.log('Backend connected');
    } catch (error) {
        console.error('Backend not available:', error);
        showNotification('Backend server not available. Please start the backend server.', 'error');
    }

    // Load documents
    loadDocuments();

    // Setup event listeners
    setupEventListeners();
}

function setupEventListeners() {
    // File upload
    const uploadBtn = document.getElementById('upload-btn');
    const fileInput = document.getElementById('file-input');

    uploadBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            await uploadDocument(file);
        }
    });

    // Document selection
    document.addEventListener('click', (e) => {
        if (e.target.closest('.document-item')) {
            const docItem = e.target.closest('.document-item');
            const docId = docItem.dataset.docId;
            selectDocument(docId);
        }
    });

    // Clear chat
    const clearChatBtn = document.getElementById('clear-chat-btn');
    clearChatBtn.addEventListener('click', clearChat);
}

async function loadDocuments() {
    try {
        const response = await window.api.listDocuments();
        const documents = response.documents || [];
        
        const documentList = document.getElementById('document-list');
        
        if (documents.length === 0) {
            documentList.innerHTML = '<p class="empty-state">No documents uploaded</p>';
            return;
        }

        documentList.innerHTML = documents.map(doc => `
            <div class="document-item" data-doc-id="${doc.id}">
                <h4>${doc.metadata.filename}</h4>
                <p>${doc.metadata.file_type} • ${formatFileSize(doc.metadata.file_size)}</p>
            </div>
        `).join('');

        // Load suggestions for first document if available
        if (documents.length > 0 && !currentDocumentId) {
            selectDocument(documents[0].id);
        }
    } catch (error) {
        console.error('Error loading documents:', error);
        showNotification('Failed to load documents', 'error');
    }
}

async function uploadDocument(file) {
    try {
        showNotification('Uploading document...', 'info');
        
        const response = await window.api.uploadDocument(file);
        
        showNotification('Document uploaded successfully!', 'success');
        
        // Reload documents
        await loadDocuments();
        
        // Select the new document
        if (response.document_id) {
            selectDocument(response.document_id);
        }
    } catch (error) {
        console.error('Upload error:', error);
        showNotification(`Upload failed: ${error.message}`, 'error');
    }
}

function selectDocument(docId) {
    currentDocumentId = docId;
    selectedDocuments = [docId];

    // Update UI
    document.querySelectorAll('.document-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.docId === docId) {
            item.classList.add('active');
        }
    });

    // Load document info
    loadDocumentInfo(docId);
    
    // Load suggestions
    loadSuggestions(docId);
}

async function loadDocumentInfo(docId) {
    try {
        const response = await window.api.listDocuments();
        const doc = response.documents.find(d => d.id === docId);
        
        if (doc) {
            const docInfo = document.getElementById('document-info');
            docInfo.innerHTML = `
                <p><strong>File:</strong> ${doc.metadata.filename}</p>
                <p><strong>Type:</strong> ${doc.metadata.file_type}</p>
                <p><strong>Size:</strong> ${formatFileSize(doc.metadata.file_size)}</p>
                <p><strong>Words:</strong> ${doc.metadata.word_count || 'N/A'}</p>
                <p><strong>Uploaded:</strong> ${formatDate(doc.metadata.upload_date)}</p>
            `;
        }
    } catch (error) {
        console.error('Error loading document info:', error);
    }
}

async function loadSuggestions(docId) {
    try {
        const response = await window.api.getSuggestions(docId);
        const suggestions = response.suggestions || [];
        
        const suggestionsContainer = document.getElementById('suggestions');
        if (suggestions.length > 0) {
            suggestionsContainer.innerHTML = suggestions.map(suggestion => `
                <button class="suggestion-btn" onclick="sendSuggestion('${suggestion}')">${suggestion}</button>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading suggestions:', error);
    }
}

function clearChat() {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML = `
        <div class="welcome-message">
            <h3>Welcome to Smart Document Assistant</h3>
            <p>Upload a document and start asking questions!</p>
            <div class="suggestions" id="suggestions"></div>
        </div>
    `;
    
    if (currentDocumentId) {
        loadSuggestions(currentDocumentId);
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

function showNotification(message, type = 'info') {
    // Simple notification - can be enhanced with toast library
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        color: var(--text-primary);
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Export functions
window.sendSuggestion = function(suggestion) {
    document.getElementById('chat-input').value = suggestion;
    document.getElementById('send-btn').click();
};

// Make functions available globally
window.loadDocuments = loadDocuments;
window.selectDocument = selectDocument;
window.showNotification = showNotification;

