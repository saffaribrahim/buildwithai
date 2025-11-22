// Theme toggle functionality for Tetris

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
});

function initThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;
    
    // Load saved theme preference
    const savedMode = localStorage.getItem('tetrisThemeMode') || 'dark';
    if (savedMode === 'light') {
        document.body.classList.add('light-mode');
    }
    
    themeToggle.addEventListener('click', () => {
        const isLightMode = document.body.classList.contains('light-mode');
        
        if (isLightMode) {
            document.body.classList.remove('light-mode');
            localStorage.setItem('tetrisThemeMode', 'dark');
            showThemeNotification('Switched to dark mode');
        } else {
            document.body.classList.add('light-mode');
            localStorage.setItem('tetrisThemeMode', 'light');
            showThemeNotification('Switched to light mode');
        }
    });
}

function showThemeNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #161b22;
        border: 1px solid #30363d;
        color: #c9d1d9;
        padding: 12px 20px;
        border-radius: 6px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        z-index: 10000;
        font-size: 0.9em;
        opacity: 0;
        transform: translateY(20px);
        transition: all 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 10);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(20px)';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

