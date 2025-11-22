// Document Management

// Document functions are handled in app.js
// This file can be extended for additional document operations

async function deleteDocument(documentId) {
    // Import showNotification from app.js context
    if (typeof showNotification === 'undefined') {
        console.error('showNotification not available');
        return;
    }
    if (!confirm('Are you sure you want to delete this document?')) {
        return;
    }

    try {
        await window.api.deleteDocument(documentId);
        showNotification('Document deleted successfully', 'success');
        
        // Reload documents
        if (typeof loadDocuments === 'function') {
            await loadDocuments();
        }
        
        // Clear selection if deleted document was selected
        if (currentDocumentId === documentId) {
            currentDocumentId = null;
            selectedDocuments = [];
            document.getElementById('document-info').innerHTML = '<p class="empty-state">Select a document</p>';
        }
    } catch (error) {
        console.error('Delete error:', error);
        showNotification(`Delete failed: ${error.message}`, 'error');
    }
}

