// Centralized API configuration and connection management

const API_BASE_URL = 'http://localhost:5000/api';

// Connection status
let isBackendConnected = false;

// Check backend connection with timeout
async function checkBackendConnection() {
    try {
        // Try health endpoint first
        const healthUrl = API_BASE_URL.replace('/api', '') + '/health';
        
        // Create timeout controller for browser compatibility
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const response = await fetch(healthUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            },
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
            isBackendConnected = true;
            return true;
        }
    } catch (error) {
        // If health check fails, try a simple API endpoint as fallback
        if (error.name !== 'AbortError') {
            try {
                const controller2 = new AbortController();
                const timeoutId2 = setTimeout(() => controller2.abort(), 2000);
                
                const testResponse = await fetch(`${API_BASE_URL}/progress/dashboard?user_id=1`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    signal: controller2.signal
                });
                
                clearTimeout(timeoutId2);
                
                // Even if it returns an error, if we get a response, backend is up
                if (testResponse.status !== 0) {
                    isBackendConnected = true;
                    return true;
                }
            } catch (fallbackError) {
                // Backend is definitely not available
                console.warn('Backend connection check failed:', error);
            }
        }
        isBackendConnected = false;
    }
    return false;
}

// Enhanced fetch with error handling and retry
async function apiFetch(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }
    };
    
    const fetchOptions = { ...defaultOptions, ...options };
    
    try {
        // Check connection first (but don't block if we haven't checked yet)
        if (!isBackendConnected) {
            const connected = await checkBackendConnection();
            if (!connected) {
                // Don't throw immediately - try the request first
                // The fetch will fail naturally if backend is down
            }
        }
        
        const response = await fetch(url, fetchOptions);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        // Retry once if it's a network error
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError') || error.name === 'TypeError') {
            isBackendConnected = false;
            const connected = await checkBackendConnection();
            if (connected) {
                // Retry the request
                try {
                    const retryResponse = await fetch(url, fetchOptions);
                    if (!retryResponse.ok) {
                        const errorData = await retryResponse.json().catch(() => ({ error: 'Unknown error' }));
                        throw new Error(errorData.error || `HTTP ${retryResponse.status}: ${retryResponse.statusText}`);
                    }
                    isBackendConnected = true;
                    return await retryResponse.json();
                } catch (retryError) {
                    throw new Error('Backend connection failed. Please check if the server is running on http://localhost:5000');
                }
            } else {
                throw new Error('Backend server is not available. Please make sure it is running on http://localhost:5000');
            }
        }
        throw error;
    }
}

// API Methods
const api = {
    // Chat endpoints
    startConversation: async (data) => {
        return await apiFetch('/chat/start', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    sendMessage: async (data) => {
        return await apiFetch('/chat/message', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    evaluateConversation: async (sessionId) => {
        return await apiFetch('/chat/evaluate', {
            method: 'POST',
            body: JSON.stringify({ session_id: sessionId })
        });
    },
    
    // Progress endpoints
    getDashboard: async (userId) => {
        return await apiFetch(`/progress/dashboard?user_id=${userId}`, {
            method: 'GET'
        });
    },
    
    getGamificationStats: async (userId) => {
        return await apiFetch(`/gamification/stats?user_id=${userId}`, {
            method: 'GET'
        });
    },
    
    // Search and explain endpoints
    search: async (query, mode = 'search', targetLanguage = 'en', goal = 'general') => {
        return await apiFetch('/search', {
            method: 'POST',
            body: JSON.stringify({
                query,
                mode,
                target_language: targetLanguage,
                goal
            })
        });
    },
    
    explainMessage: async (message, targetLanguage = 'en') => {
        return await apiFetch('/explain', {
            method: 'POST',
            body: JSON.stringify({
                message,
                target_language: targetLanguage
            })
        });
    },
    
    // Health check
    healthCheck: checkBackendConnection
};

// Initialize connection check on load (with delay to allow page to load)
if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        // Wait a bit before checking to avoid false negatives during page load
        setTimeout(() => {
            checkBackendConnection().then(connected => {
                if (!connected) {
                    // Only show warning if we're on a page that needs backend
                    const path = window.location.pathname;
                    const needsBackend = path.includes('chat.html') || 
                                        path.includes('dashboard.html') ||
                                        path.includes('index.html') ||
                                        path.endsWith('/') || path.endsWith('index.html');
                    
                    if (needsBackend && window.utils) {
                        // Show a less intrusive notification with retry option
                        const notification = window.utils.showToast(
                            'Backend server not detected. Some features may not work.',
                            'warning',
                            6000
                        );
                        
                        // Add retry button to notification
                        if (notification) {
                            setTimeout(() => {
                                const toastMessage = notification.querySelector('.toast-message');
                                if (toastMessage) {
                                    const retryBtn = document.createElement('button');
                                    retryBtn.textContent = 'Retry';
                                    retryBtn.style.cssText = `
                                        margin-left: 10px;
                                        padding: 4px 8px;
                                        background: #238636;
                                        color: white;
                                        border: none;
                                        border-radius: 4px;
                                        cursor: pointer;
                                        font-size: 0.85em;
                                        transition: all 0.2s;
                                    `;
                                    retryBtn.onmouseover = () => {
                                        retryBtn.style.background = '#2ea043';
                                    };
                                    retryBtn.onmouseout = () => {
                                        retryBtn.style.background = '#238636';
                                    };
                                    retryBtn.onclick = async (e) => {
                                        e.stopPropagation();
                                        retryBtn.textContent = 'Checking...';
                                        retryBtn.disabled = true;
                                        const connected = await checkBackendConnection();
                                        if (connected) {
                                            window.utils.showToast('Backend server connected!', 'success', 2000);
                                            notification.classList.remove('show');
                                            setTimeout(() => notification.remove(), 300);
                                        } else {
                                            retryBtn.textContent = 'Retry';
                                            retryBtn.disabled = false;
                                            window.utils.showToast('Still cannot connect. Please check if the server is running on http://localhost:5000', 'error', 4000);
                                        }
                                    };
                                    toastMessage.appendChild(retryBtn);
                                }
                            }, 100);
                        }
                    }
                } else {
                    // Backend is connected - update status silently
                    isBackendConnected = true;
                }
            });
        }, 1500);
    });
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.api = api;
    window.API_BASE_URL = API_BASE_URL;
    window.checkBackendConnection = checkBackendConnection;
}

// For Node.js environments (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { api, API_BASE_URL, checkBackendConnection };
}

