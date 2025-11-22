let fontSize = 16;
let colorTheme = 'default';

document.addEventListener('DOMContentLoaded', () => {
    loadPreferences();
    setupAccessibility();
    initThemeToggle();
});

function loadPreferences() {
    const savedFontSize = localStorage.getItem('fontSize');
    const savedTheme = localStorage.getItem('colorTheme');
    const savedMode = localStorage.getItem('themeMode') || 'dark';
    
    if (savedFontSize) {
        fontSize = parseInt(savedFontSize);
        applyFontSize();
    }
    
    if (savedTheme) {
        colorTheme = savedTheme;
        applyTheme();
    }
    
    // Apply light/dark mode
    if (savedMode === 'light') {
        document.body.classList.add('light-mode');
    } else {
        document.body.classList.remove('light-mode');
    }
}

function initThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;
    
    // Set initial state
    const currentMode = localStorage.getItem('themeMode') || 'dark';
    if (currentMode === 'light') {
        document.body.classList.add('light-mode');
    }
    
    themeToggle.addEventListener('click', () => {
        const isLightMode = document.body.classList.contains('light-mode');
        
        if (isLightMode) {
            document.body.classList.remove('light-mode');
            localStorage.setItem('themeMode', 'dark');
            if (window.utils) {
                window.utils.showToast('Switched to dark mode', 'info', 2000);
            }
        } else {
            document.body.classList.add('light-mode');
            localStorage.setItem('themeMode', 'light');
            if (window.utils) {
                window.utils.showToast('Switched to light mode', 'info', 2000);
            }
        }
    });
}

function setupAccessibility() {
    if (document.getElementById('accessibility-menu')) {
        return;
    }
    
    const accessibilityMenu = document.createElement('div');
    accessibilityMenu.id = 'accessibility-menu';
    accessibilityMenu.className = 'accessibility-menu';
    accessibilityMenu.innerHTML = `
        <button class="accessibility-toggle" onclick="toggleAccessibilityMenu()" title="Settings">⚙️</button>
        <div class="accessibility-options hidden" id="accessibility-options">
            <div class="option-group">
                <label>Font Size:</label>
                <input type="range" id="font-size-slider" min="12" max="24" value="${fontSize}" step="1" oninput="updateFontSizeFromSlider(this.value)">
                <input type="text" id="font-size-display" value="${fontSize}px" readonly style="width: 50px; text-align: center;">
            </div>
            <div class="option-group">
                <label>Color Theme:</label>
                <select id="theme-select" onchange="changeTheme(this.value)">
                    <option value="default">Default</option>
                    <option value="high-contrast">High Contrast</option>
                    <option value="dark">Dark</option>
                </select>
            </div>
        </div>
    `;
    document.body.appendChild(accessibilityMenu);
    
    if (document.getElementById('theme-select')) {
        document.getElementById('theme-select').value = colorTheme;
    }
}

function toggleAccessibilityMenu() {
    const options = document.getElementById('accessibility-options');
    options.classList.toggle('hidden');
}

function updateFontSizeFromSlider(value) {
    fontSize = parseInt(value);
    applyFontSize();
    localStorage.setItem('fontSize', fontSize);
    if (document.getElementById('font-size-display')) {
        document.getElementById('font-size-display').value = `${fontSize}px`;
    }
}

function increaseFontSize() {
    fontSize = Math.min(fontSize + 2, 24);
    applyFontSize();
    localStorage.setItem('fontSize', fontSize);
    if (document.getElementById('font-size-slider')) {
        document.getElementById('font-size-slider').value = fontSize;
    }
    if (document.getElementById('font-size-display')) {
        document.getElementById('font-size-display').value = `${fontSize}px`;
    }
}

function decreaseFontSize() {
    fontSize = Math.max(fontSize - 2, 12);
    applyFontSize();
    localStorage.setItem('fontSize', fontSize);
    if (document.getElementById('font-size-slider')) {
        document.getElementById('font-size-slider').value = fontSize;
    }
    if (document.getElementById('font-size-display')) {
        document.getElementById('font-size-display').value = `${fontSize}px`;
    }
}

function applyFontSize() {
    document.documentElement.style.fontSize = `${fontSize}px`;
    if (document.getElementById('font-size-display')) {
        const display = document.getElementById('font-size-display');
        if (display.tagName === 'INPUT') {
            display.value = `${fontSize}px`;
        } else {
            display.textContent = `${fontSize}px`;
        }
    }
    if (document.getElementById('font-size-slider')) {
        document.getElementById('font-size-slider').value = fontSize;
    }
}

function changeTheme(theme) {
    colorTheme = theme;
    applyTheme();
    localStorage.setItem('colorTheme', theme);
}

function applyTheme() {
    document.body.classList.remove('theme-default', 'theme-high-contrast', 'theme-dark', 'theme-sepia');
    if (colorTheme !== 'sepia') {
        document.body.classList.add(`theme-${colorTheme}`);
    } else {
        document.body.classList.add('theme-default');
        colorTheme = 'default';
        localStorage.setItem('colorTheme', 'default');
    }
}

function explainInNativeLanguage() {
    const lastMessage = document.querySelector('.message.assistant:last-child');
    if (!lastMessage) {
        showNotification('No message to explain', 'error');
        return;
    }
    
    const messageContent = lastMessage.querySelector('.message-content')?.textContent;
    if (!messageContent) {
        showNotification('No message content found', 'error');
        return;
    }
    
    const targetLanguage = sessionStorage.getItem('targetLanguage') || 'en';
    
    // Use centralized API if available, otherwise fallback
    const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';
    
    const fetchExplanation = window.api
        ? window.api.explainMessage(messageContent, targetLanguage)
        : fetch(`${API_BASE_URL}/explain`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: messageContent,
                target_language: targetLanguage
            })
        }).then(response => {
            if (!response.ok) {
                throw new Error('Failed to get explanation');
            }
            return response.json();
        });
    
    fetchExplanation
    .then(data => {
        if (data.explanation) {
            let explanationDiv = lastMessage.querySelector('.native-explanation');
            if (!explanationDiv) {
                explanationDiv = document.createElement('div');
                explanationDiv.className = 'native-explanation';
                lastMessage.appendChild(explanationDiv);
            }
            explanationDiv.innerHTML = `
                <strong>Explanation:</strong> ${escapeHtml(data.explanation)}
            `;
        }
    })
    .catch(error => {
        console.error('Error getting explanation:', error);
        showNotification('Unable to get explanation. Please make sure the backend server is running.', 'error');
    });
}

function showNotification(message, type = 'info') {
    // Use utils toast if available, otherwise fallback
    if (window.utils && window.utils.showToast) {
        return window.utils.showToast(message, type);
    }
    
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#161b22' : '#161b22'};
        border: 1px solid ${type === 'error' ? '#f85149' : '#58a6ff'};
        color: ${type === 'error' ? '#f85149' : '#58a6ff'};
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

window.toggleAccessibilityMenu = toggleAccessibilityMenu;
window.updateFontSizeFromSlider = updateFontSizeFromSlider;
window.increaseFontSize = increaseFontSize;
window.decreaseFontSize = decreaseFontSize;
window.changeTheme = changeTheme;

