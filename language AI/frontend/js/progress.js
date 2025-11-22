// API will be loaded from api.js
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

let userId = null;

document.addEventListener('DOMContentLoaded', () => {
    userId = sessionStorage.getItem('userId') || localStorage.getItem('userId');
    
    if (!userId) {
        userId = 1;
        localStorage.setItem('userId', userId);
        sessionStorage.setItem('userId', userId);
    }
    
    loadDashboard();
    loadGamificationStats();
});

async function loadDashboard() {
    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api
            ? await window.api.getDashboard(userId)
            : await fetch(`${API_BASE_URL}/progress/dashboard?user_id=${userId}`).then(res => {
                if (!res.ok) throw new Error('Failed to load dashboard');
                return res.json();
            });
        
        document.getElementById('words-mastered').textContent = data.words_mastered || 0;
        document.getElementById('grammar-rules').textContent = data.grammar_rules_improved || 0;
        document.getElementById('streak-days').textContent = data.streak_days || 0;
        document.getElementById('average-score').textContent = Math.round(data.average_score || 0);
        
        if (data.daily_goal) {
            const goalProgress = data.daily_goal;
            document.getElementById('daily-goal-progress').textContent = 
                `${goalProgress.current} / ${goalProgress.goal} words`;
            
            const progressFill = document.getElementById('progress-fill');
            progressFill.style.width = `${goalProgress.progress_percent}%`;
            
            const goalStatus = document.getElementById('goal-status');
            if (goalProgress.completed) {
                goalStatus.textContent = '🎉 Goal completed! Great job!';
                goalStatus.style.color = '#4caf50';
            } else {
                goalStatus.textContent = `Keep practicing! ${goalProgress.goal - goalProgress.current} more words to go.`;
                goalStatus.style.color = '#666';
            }
        }
        
        if (data.badges && data.badges.length > 0) {
            const badgesContainer = document.getElementById('badges-container');
            badgesContainer.innerHTML = '';
            data.badges.forEach(badge => {
                const badgeDiv = document.createElement('div');
                badgeDiv.className = 'badge-item';
                badgeDiv.innerHTML = `
                    <span class="badge-icon">🏆</span>
                    <span>${escapeHtml(badge.name)}</span>
                `;
                badgesContainer.appendChild(badgeDiv);
            });
        }
        
        if (data.session_history && data.session_history.length > 0) {
            const sessionsList = document.getElementById('sessions-list');
            sessionsList.innerHTML = '';
            data.session_history.forEach(session => {
                const sessionDiv = document.createElement('div');
                sessionDiv.className = 'session-item';
                sessionDiv.innerHTML = `
                    <div class="session-header">
                        <span class="session-language">${escapeHtml(session.target_language.toUpperCase())} - ${escapeHtml(session.goal)}</span>
                        ${session.score ? `<span class="session-score">Score: ${Math.round(session.score)}</span>` : ''}
                    </div>
                    <div class="session-details">
                        <span>Scenario: ${escapeHtml(session.scenario)}</span>
                        <span>${formatDate(session.started_at)}</span>
                    </div>
                `;
                sessionsList.appendChild(sessionDiv);
            });
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadGamificationStats() {
    try {
        // Use centralized API if available, otherwise fallback
        const data = window.api
            ? await window.api.getGamificationStats(userId)
            : await fetch(`${API_BASE_URL}/gamification/stats?user_id=${userId}`).then(res => {
                if (!res.ok) throw new Error('Failed to load gamification stats');
                return res.json();
            });
        
        if (data.leaderboard && data.leaderboard.length > 0) {
            const leaderboard = document.getElementById('leaderboard');
            leaderboard.innerHTML = '';
            data.leaderboard.forEach((entry, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                item.innerHTML = `
                    <div class="leaderboard-rank">#${index + 1}</div>
                    <div class="leaderboard-info">
                        <div>User ${entry.user_id}</div>
                        <div style="font-size: 0.85em; color: #666;">${entry.total_sessions} sessions</div>
                    </div>
                    <div class="leaderboard-score">${Math.round(entry.average_score)}</div>
                `;
                leaderboard.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading gamification stats:', error);
        document.getElementById('leaderboard').innerHTML = '<p style="color: #999;">Unable to load leaderboard</p>';
    }
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

