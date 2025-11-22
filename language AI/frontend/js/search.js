// API will be loaded from api.js
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

let currentSearchMode = 'search';
let currentLanguage = null;
let currentGoal = null;

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('ai-search-input');
    const searchModes = document.querySelectorAll('.search-mode-btn');
    const searchResults = document.getElementById('search-results');
    
    if (!searchInput) return;
    
    updateLanguageContext();
    
    setInterval(() => {
        const newLang = sessionStorage.getItem('targetLanguage') || 'en';
        const newGoal = sessionStorage.getItem('goal') || 'general';
        if (newLang !== currentLanguage || newGoal !== currentGoal) {
            updateLanguageContext();
        }
    }, 1000);
    
    searchModes.forEach(btn => {
        btn.addEventListener('click', () => {
            searchModes.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSearchMode = btn.dataset.mode;
            
            if (currentSearchMode === 'random') {
                generateRandomQuestion();
            } else if (currentSearchMode === 'suggestions') {
                showLanguageSuggestions();
            }
        });
    });
    
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    
    // Debounced input handler for better performance
    const debouncedInputHandler = window.utils?.debounce((value) => {
        if (value.startsWith('@')) {
            showMentions();
        } else if (value.startsWith('/')) {
            showShortcuts();
        } else if (value.length === 0) {
            searchResults.classList.add('hidden');
        } else if (value.length > 2) {
            // Show auto-complete suggestions (but don't auto-search)
            showAutoComplete(value);
        }
    }, 300) || ((value) => {
        if (value.startsWith('@')) {
            showMentions();
        } else if (value.startsWith('/')) {
            showShortcuts();
        } else if (value.length === 0) {
            searchResults.classList.add('hidden');
        }
    });
    
    searchInput.addEventListener('input', (e) => {
        const value = e.target.value;
        debouncedInputHandler(value);
    });
    
    searchInput.addEventListener('focus', () => {
        const value = searchInput.value;
        if (value.startsWith('@')) {
            showMentions();
        } else if (value.startsWith('/')) {
            showShortcuts();
        }
    });
    
    document.getElementById('web-search-btn')?.addEventListener('click', () => {
        currentSearchMode = 'web';
        if (searchInput.value.trim()) {
            performSearch();
        }
    });
    
    document.getElementById('ai-assistant-btn')?.addEventListener('click', () => {
        currentSearchMode = 'ai';
        if (searchInput.value.trim()) {
            performSearch();
        } else {
            showLanguageTips();
        }
    });
    
    document.getElementById('search-submit-btn')?.addEventListener('click', () => {
        performSearch();
    });
    
    document.getElementById('clear-btn')?.addEventListener('click', () => {
        clearSearch();
    });
    
    document.getElementById('generate-btn')?.addEventListener('click', () => {
        if (searchInput.value.trim()) {
            performSearch();
        } else {
            showLanguageTips();
        }
    });
    
    document.getElementById('voice-btn')?.addEventListener('click', () => {
        startVoiceInput();
    });
    
    document.getElementById('audio-btn')?.addEventListener('click', () => {
        toggleAudioInput();
    });
    
    searchInput.addEventListener('input', (e) => {
        const value = e.target.value;
        const clearBtn = document.getElementById('clear-btn');
        if (clearBtn) {
            if (value.length > 0) {
                clearBtn.style.opacity = '1';
                clearBtn.style.pointerEvents = 'auto';
            } else {
                clearBtn.style.opacity = '0.5';
                clearBtn.style.pointerEvents = 'none';
            }
        }
        
        // Show smart suggestions when input is cleared
        if (value.length === 0) {
            const searchResults = document.getElementById('search-results');
            if (searchResults && !searchResults.classList.contains('hidden')) {
                showSmartSuggestions();
            }
        }
    });
    
    // Show smart suggestions on focus if input is empty
    searchInput.addEventListener('focus', () => {
        if (searchInput.value.trim().length === 0) {
            showSmartSuggestions();
        }
    });
    
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-bar-wrapper') && !e.target.closest('.search-results')) {
            searchResults.classList.add('hidden');
        }
    });
});

async function performSearch() {
    const searchInput = document.getElementById('ai-search-input');
    const query = searchInput.value.trim();
    const searchResults = document.getElementById('search-results');
    
    if (!query) {
        // Show smart suggestions when empty
        showSmartSuggestions();
        return;
    }
    
    if (query.startsWith('@')) {
        return;
    }
    
    if (query.startsWith('/')) {
        handleShortcut(query);
        return;
    }
    
    searchResults.classList.remove('hidden');
    searchResults.innerHTML = '<div class="search-loading"><div class="spinner"></div><p>AI is thinking...</p></div>';
    
    // Show typing indicator
    const loadingText = searchResults.querySelector('p');
    const loadingDots = ['.', '..', '...'];
    let dotIndex = 0;
    const loadingInterval = setInterval(() => {
        if (loadingText) {
            loadingText.textContent = `AI is thinking${loadingDots[dotIndex % loadingDots.length]}`;
            dotIndex++;
        }
    }, 500);
    
    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api
            ? await window.api.search(query, currentSearchMode, currentLanguage, currentGoal)
            : await fetch(`${API_BASE_URL}/search`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    query: query,
                    mode: currentSearchMode,
                    target_language: currentLanguage,
                    goal: currentGoal
                })
            }).then(res => {
                if (!res.ok) throw new Error('Search failed');
                return res.json();
            });
        
        clearInterval(loadingInterval);
        displaySearchResults(data);
        
        // Save search history
        saveSearchHistory(query);
        
        // Show related searches
        if (data.suggestions && data.suggestions.length > 0) {
            showRelatedSearches(data.suggestions);
        }
    } catch (error) {
        clearInterval(loadingInterval);
        console.error('Search error:', error);
        searchResults.innerHTML = `
            <div class="search-error">
                <p>Unable to perform search. Please make sure the backend server is running.</p>
                <button class="retry-search-btn" onclick="performSearch()">Retry</button>
            </div>
        `;
        
        if (window.utils) {
            window.utils.showToast('Search failed. Please check your connection.', 'error');
        }
    }
}

function displaySearchResults(data) {
    const searchResults = document.getElementById('search-results');
    
    let html = '<div class="search-result-content">';
    
    if (data.answer) {
        // Format answer with markdown-like formatting
        const formattedAnswer = formatAIAnswer(data.answer);
        html += `
            <div class="search-answer">
                <div class="answer-header">
                    <h3>AI Answer</h3>
                    <button class="copy-answer-btn" onclick="copyAnswer('${escapeHtml(data.answer).replace(/'/g, "\\'")}')" title="Copy answer">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25v-7.5Z"/>
                            <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25v-7.5Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25h-7.5Z"/>
                        </svg>
                    </button>
                </div>
                <div class="answer-content">${formattedAnswer}</div>
            </div>
        `;
    }
    
    if (data.examples && data.examples.length > 0) {
        html += '<div class="search-examples"><h3>Examples</h3>';
        data.examples.forEach((example, index) => {
            html += `
                <div class="example-item">
                    <span class="example-number">${index + 1}.</span>
                    <span class="example-text">${escapeHtml(example)}</span>
                    <button class="copy-example-btn" onclick="copyText('${escapeHtml(example).replace(/'/g, "\\'")}')" title="Copy example">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25v-7.5Z"/>
                            <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25v-7.5Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25h-7.5Z"/>
                        </svg>
                    </button>
                </div>
            `;
        });
        html += '</div>';
    }
    
    if (data.suggestions && data.suggestions.length > 0) {
        html += '<div class="search-suggestions"><h3>Related Questions</h3><ul>';
        data.suggestions.forEach(suggestion => {
            html += `<li><a href="#" onclick="searchSuggestion('${escapeHtml(suggestion).replace(/'/g, "\\'")}'); return false;">${escapeHtml(suggestion)}</a></li>`;
        });
        html += '</ul></div>';
    }
    
    html += '</div>';
    searchResults.innerHTML = html;
    
    // Add smooth fade-in animation
    searchResults.style.opacity = '0';
    setTimeout(() => {
        searchResults.style.transition = 'opacity 0.3s';
        searchResults.style.opacity = '1';
    }, 10);
}

function formatAIAnswer(text) {
    // Format markdown-like syntax in AI answers
    let formatted = escapeHtml(text);
    
    // Bold text **text**
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    
    // Italic text *text*
    formatted = formatted.replace(/\*(.+?)\*/g, '<em>$1</em>');
    
    // Code blocks `code`
    formatted = formatted.replace(/`(.+?)`/g, '<code>$1</code>');
    
    // Line breaks
    formatted = formatted.replace(/\n\n/g, '</p><p>');
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Wrap in paragraphs
    if (!formatted.startsWith('<p>')) {
        formatted = '<p>' + formatted + '</p>';
    }
    
    return formatted;
}

function showSmartSuggestions() {
    const searchResults = document.getElementById('search-results');
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    searchResults.classList.remove('hidden');
    
    const smartSuggestions = [
        `How do I greet someone in ${langName}?`,
        `What are common ${langName} phrases for beginners?`,
        `Explain ${langName} grammar basics`,
        `Show me ${langName} verb conjugations`,
        `What are useful ${langName} vocabulary words?`
    ];
    
    let html = '<div class="search-suggestions"><h3>Try asking:</h3><ul>';
    smartSuggestions.forEach(suggestion => {
        html += `<li><a href="#" onclick="searchSuggestion('${escapeHtml(suggestion).replace(/'/g, "\\'")}'); return false;">${escapeHtml(suggestion)}</a></li>`;
    });
    html += '</ul><p class="suggestion-hint">Or type @ for mentions, / for shortcuts</p></div>';
    searchResults.innerHTML = html;
}

function showRelatedSearches(suggestions) {
    // This can be enhanced to show related searches in a sidebar or below results
    console.log('Related searches:', suggestions);
}

function saveSearchHistory(query) {
    try {
        let history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        history.unshift(query);
        history = history.slice(0, 10); // Keep last 10 searches
        localStorage.setItem('searchHistory', JSON.stringify(history));
    } catch (e) {
        console.warn('Could not save search history:', e);
    }
}

function copyAnswer(text) {
    if (window.utils) {
        window.utils.copyToClipboard(text);
    } else {
        copyText(text);
    }
}

function copyText(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            if (window.utils) {
                window.utils.showToast('Copied to clipboard!', 'success', 2000);
            }
        });
    } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        if (window.utils) {
            window.utils.showToast('Copied to clipboard!', 'success', 2000);
        }
    }
}

function showAutoComplete(query) {
    // Show search history suggestions
    try {
        const history = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        const matches = history.filter(item => 
            item.toLowerCase().includes(query.toLowerCase()) && item !== query
        ).slice(0, 3);
        
        if (matches.length > 0) {
            const searchResults = document.getElementById('search-results');
            if (searchResults) {
                let html = '<div class="search-autocomplete"><h4>Recent searches</h4><ul>';
                matches.forEach(match => {
                    html += `<li><a href="#" onclick="searchSuggestion('${escapeHtml(match).replace(/'/g, "\\'")}'); return false;">${escapeHtml(match)}</a></li>`;
                });
                html += '</ul></div>';
                searchResults.classList.remove('hidden');
                searchResults.innerHTML = html;
            }
        }
    } catch (e) {
        // Ignore errors
    }
}

function showMentions() {
    const searchResults = document.getElementById('search-results');
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    searchResults.classList.remove('hidden');
    searchResults.innerHTML = `
        <div class="search-mentions">
            <h3>Mentions for ${langName}</h3>
            <ul>
                <li><a href="#" onclick="mentionUser('teacher')">@teacher</a> - Ask your ${langName} teacher</li>
                <li><a href="#" onclick="mentionUser('grammar')">@grammar</a> - ${langName} grammar help</li>
                <li><a href="#" onclick="mentionUser('vocabulary')">@vocabulary</a> - ${langName} vocabulary help</li>
                <li><a href="#" onclick="mentionUser('pronunciation')">@pronunciation</a> - ${langName} pronunciation help</li>
                <li><a href="#" onclick="mentionUser('conjugation')">@conjugation</a> - Verb conjugation help</li>
                <li><a href="#" onclick="mentionUser('idioms')">@idioms</a> - Common ${langName} idioms</li>
                <li><a href="#" onclick="mentionUser('culture')">@culture</a> - Cultural context</li>
            </ul>
        </div>
    `;
}

function showShortcuts() {
    const searchResults = document.getElementById('search-results');
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    searchResults.classList.remove('hidden');
    searchResults.innerHTML = `
        <div class="search-shortcuts">
            <h3>Shortcuts for ${langName}</h3>
            <ul>
                <li><a href="#" onclick="useShortcut('/grammar')">/grammar</a> - ${langName} grammar rules</li>
                <li><a href="#" onclick="useShortcut('/vocab')">/vocab</a> - ${langName} vocabulary list</li>
                <li><a href="#" onclick="useShortcut('/practice')">/practice</a> - Practice exercises</li>
                <li><a href="#" onclick="useShortcut('/explain')">/explain</a> - Explain concept</li>
                <li><a href="#" onclick="useShortcut('/verbs')">/verbs</a> - Common verbs</li>
                <li><a href="#" onclick="useShortcut('/phrases')">/phrases</a> - Useful phrases</li>
                <li><a href="#" onclick="useShortcut('/tenses')">/tenses</a> - Verb tenses</li>
                <li><a href="#" onclick="useShortcut('/examples')">/examples</a> - Example sentences</li>
            </ul>
        </div>
    `;
}

function handleShortcut(shortcut) {
    const searchInput = document.getElementById('ai-search-input');
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    const queries = {
        '/grammar': `Explain ${langName} grammar rules with examples`,
        '/vocab': `Show me a list of essential ${langName} vocabulary words`,
        '/practice': `Give me ${langName} practice exercises`,
        '/explain': `Explain this ${langName} concept`,
        '/verbs': `Show me common ${langName} verbs and their conjugations`,
        '/phrases': `Show me useful ${langName} phrases for daily conversation`,
        '/tenses': `Explain ${langName} verb tenses`,
        '/examples': `Give me example sentences in ${langName}`
    };
    
    if (queries[shortcut]) {
        searchInput.value = queries[shortcut];
        performSearch();
    }
}

function mentionUser(user) {
    const searchInput = document.getElementById('ai-search-input');
    const searchResults = document.getElementById('search-results');
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    const queries = {
        'teacher': `Help me with ${langName}`,
        'grammar': `Explain ${langName} grammar`,
        'vocabulary': `Teach me ${langName} vocabulary`,
        'pronunciation': `Help me with ${langName} pronunciation`,
        'conjugation': `Show me ${langName} verb conjugations`,
        'idioms': `Teach me ${langName} idioms`,
        'culture': `Tell me about ${langName} culture`
    };
    
    if (queries[user]) {
        searchInput.value = queries[user];
        searchResults.classList.add('hidden');
        performSearch();
    } else {
        searchInput.value = `@${user} `;
        searchInput.focus();
        searchResults.classList.add('hidden');
    }
    return false;
}

function useShortcut(shortcut) {
    const searchInput = document.getElementById('ai-search-input');
    const searchResults = document.getElementById('search-results');
    searchInput.value = shortcut;
    searchInput.focus();
    searchResults.classList.add('hidden');
    return false;
}

function searchSuggestion(suggestion) {
    const searchInput = document.getElementById('ai-search-input');
    searchInput.value = suggestion;
    performSearch();
    return false;
}

function startVoiceInput() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        
        const langCodes = {
            'en': 'en-US',
            'fr': 'fr-FR',
            'es': 'es-ES',
            'de': 'de-DE',
            'it': 'it-IT',
            'pt': 'pt-PT',
            'ja': 'ja-JP',
            'zh': 'zh-CN'
        };
        
        recognition.lang = langCodes[currentLanguage] || 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;
        
        recognition.onstart = () => {
            showNotification('Listening... Speak your question', 'info');
        };
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const searchInput = document.getElementById('ai-search-input');
            searchInput.value = transcript;
            performSearch();
        };
        
        recognition.onerror = (event) => {
            showNotification('Voice recognition error. Please try again.', 'error');
        };
        
        recognition.onend = () => {
            // Recognition ended
        };
        
        recognition.start();
    } else {
        showNotification('Voice input is not supported in your browser', 'error');
    }
}

function clearSearch() {
    const searchInput = document.getElementById('ai-search-input');
    const searchResults = document.getElementById('search-results');
    
    if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
    }
    
    if (searchResults) {
        searchResults.classList.add('hidden');
    }
}

function toggleAudioInput() {
    const audioBtn = document.getElementById('audio-btn');
    audioBtn.classList.toggle('active');
}

function generateRandomQuestion() {
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    const questions = [
        `What are the basic ${langName} greetings?`,
        `How do I introduce myself in ${langName}?`,
        `What are common ${langName} phrases for beginners?`,
        `Explain ${langName} verb conjugation`,
        `What are the most important ${langName} grammar rules?`,
        `How do I ask questions in ${langName}?`,
        `What are common ${langName} mistakes to avoid?`,
        `How do I count in ${langName}?`
    ];
    
    const randomQuestion = questions[Math.floor(Math.random() * questions.length)];
    const searchInput = document.getElementById('ai-search-input');
    searchInput.value = randomQuestion;
    performSearch();
}

function showLanguageSuggestions() {
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    const goal = currentGoal || 'general';
    
    const suggestions = [
        `Learn basic ${langName} greetings`,
        `${langName} grammar for beginners`,
        `Common ${langName} vocabulary`,
        `${langName} pronunciation guide`,
        `${langName} verb conjugations`,
        `Useful ${langName} phrases`,
        `${langName} conversation practice`
    ];
    
    const searchResults = document.getElementById('search-results');
    searchResults.classList.remove('hidden');
    
    let html = `<div class="search-suggestions"><h3>Suggested Topics for ${langName}</h3><ul>`;
    suggestions.forEach(suggestion => {
        html += `<li><a href="#" onclick="searchSuggestion('${escapeHtml(suggestion)}')">${escapeHtml(suggestion)}</a></li>`;
    });
    html += '</ul></div>';
    searchResults.innerHTML = html;
}

function showLanguageTips() {
    const lang = currentLanguage || 'en';
    const langName = getLanguageName(lang);
    
    const searchResults = document.getElementById('search-results');
    searchResults.classList.remove('hidden');
    searchResults.innerHTML = `
        <div class="search-answer">
            <h3>Language AI Assistant</h3>
            <p>I'm here to help you learn ${langName}! You can ask me about:</p>
            <ul style="margin-top: 10px; padding-left: 20px;">
                <li>Grammar rules and explanations</li>
                <li>Vocabulary and word meanings</li>
                <li>Pronunciation tips</li>
                <li>Verb conjugations</li>
                <li>Common phrases and idioms</li>
                <li>Cultural context</li>
                <li>Practice exercises</li>
            </ul>
            <p style="margin-top: 15px;">Try asking: "How do I say hello in ${langName}?" or use shortcuts like /grammar or /vocab</p>
        </div>
    `;
}

function updateLanguageContext() {
    currentLanguage = sessionStorage.getItem('targetLanguage') || 'en';
    currentGoal = sessionStorage.getItem('goal') || 'general';
    
    const searchInput = document.getElementById('ai-search-input');
    if (searchInput && currentLanguage !== 'en') {
        const langName = getLanguageName(currentLanguage);
        searchInput.placeholder = `Ask a question about ${langName}. Type @ for mentions and / for shortcuts.`;
    }
}

function getLanguageName(code) {
    const languages = {
        'en': 'English',
        'fr': 'French',
        'es': 'Spanish',
        'de': 'German',
        'it': 'Italian',
        'pt': 'Portuguese',
        'ja': 'Japanese',
        'zh': 'Chinese'
    };
    return languages[code] || 'the language';
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #161b22;
        border: 1px solid ${type === 'error' ? '#f85149' : type === 'success' ? '#3fb950' : '#58a6ff'};
        color: ${type === 'error' ? '#f85149' : type === 'success' ? '#3fb950' : '#58a6ff'};
        padding: 15px 20px;
        border-radius: 6px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        z-index: 3000;
        max-width: 300px;
        animation: slideInRight 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

window.mentionUser = mentionUser;
window.useShortcut = useShortcut;
window.searchSuggestion = searchSuggestion;
window.copyAnswer = copyAnswer;
window.copyText = copyText;

