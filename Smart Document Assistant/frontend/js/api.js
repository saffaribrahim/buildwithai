// API Configuration and Utilities

const API_BASE_URL = 'http://localhost:5000/api';

class API {
    constructor() {
        this.baseURL = API_BASE_URL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    async uploadDocument(file) {
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch(`${this.baseURL}/documents/upload`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Upload failed');
            }
            
            return data;
        } catch (error) {
            console.error('Upload Error:', error);
            throw error;
        }
    }

    async listDocuments() {
        return this.request('/documents');
    }

    async deleteDocument(documentId) {
        return this.request(`/documents/${documentId}`, {
            method: 'DELETE'
        });
    }

    async chat(query, documentIds = [], useDirectQuotes = false) {
        return this.request('/chat', {
            method: 'POST',
            body: JSON.stringify({
                query,
                document_ids: documentIds,
                use_direct_quotes: useDirectQuotes
            })
        });
    }

    async generateSummary(documentId, length = 'medium', scope = 'document') {
        return this.request(`/documents/${documentId}/summary`, {
            method: 'POST',
            body: JSON.stringify({ length, scope })
        });
    }

    async generateFlashcards(documentId) {
        return this.request(`/documents/${documentId}/flashcards`);
    }

    async generateQuiz(documentId, type = 'multiple_choice', numQuestions = 10) {
        return this.request(`/documents/${documentId}/quiz`, {
            method: 'POST',
            body: JSON.stringify({ type, num_questions: numQuestions })
        });
    }

    async generateFAQ(documentId) {
        return this.request(`/documents/${documentId}/faq`);
    }

    async generateGlossary(documentId) {
        return this.request(`/documents/${documentId}/glossary`);
    }

    async generateMindmap(documentId) {
        return this.request(`/documents/${documentId}/mindmap`);
    }

    async generateTimeline(documentId) {
        return this.request(`/documents/${documentId}/timeline`);
    }

    async getSuggestions(documentId) {
        return this.request(`/documents/${documentId}/suggestions`);
    }

    async analyzeReadability(documentId) {
        return this.request(`/documents/${documentId}/readability`);
    }

    async healthCheck() {
        return this.request('/health');
    }
}

// Export API instance
window.api = new API();

