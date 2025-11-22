class UIManager {
    constructor() {
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.multiplierElement = document.getElementById('multiplier');
        this.linesElement = document.getElementById('lines');
        this.highScoreElement = document.getElementById('high-score');
        this.feedbackElement = document.getElementById('feedback');
        this.gameOverElement = document.getElementById('game-over');
        this.finalScoreElement = document.getElementById('final-score');
        
        this.loadHighScore();
    }

    updateScore(score) {
        this.scoreElement.textContent = score.toLocaleString();
        this.animateValue(this.scoreElement);
    }

    updateLevel(level) {
        this.levelElement.textContent = level;
        this.updateMultiplier(level);
        this.animateValue(this.levelElement);
    }
    
    updateMultiplier(level) {
        if (this.multiplierElement) {
            this.multiplierElement.textContent = `x${level}`;
            this.animateValue(this.multiplierElement);
        }
    }

    updateLines(lines) {
        this.linesElement.textContent = lines;
    }

    showFeedback(message, type = 'info') {
        this.feedbackElement.textContent = message;
        this.feedbackElement.className = `feedback show ${type}`;
        
        setTimeout(() => {
            this.feedbackElement.classList.remove('show');
        }, 2000);
    }

    showGameOver(finalScore) {
        this.finalScoreElement.textContent = finalScore.toLocaleString();
        this.gameOverElement.classList.remove('hidden');
        this.saveHighScore(finalScore);
    }

    hideGameOver() {
        this.gameOverElement.classList.add('hidden');
    }

    animateValue(element) {
        element.style.transform = 'scale(1.2)';
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }

    loadHighScore() {
        const highScore = localStorage.getItem('tetrisHighScore') || 0;
        this.highScoreElement.textContent = parseInt(highScore).toLocaleString();
        return parseInt(highScore);
    }

    saveHighScore(score) {
        const currentHighScore = this.loadHighScore();
        if (score > currentHighScore) {
            localStorage.setItem('tetrisHighScore', score.toString());
            this.highScoreElement.textContent = score.toLocaleString();
            this.showFeedback('New High Score!', 'success');
        }
    }

    updateNextPieces(canvas, pieces) {
        const ctx = canvas.getContext('2d');
        const blockSize = 20;
        const spacing = 30;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        pieces.slice(0, 3).forEach((piece, index) => {
            const yOffset = index * spacing * 2;
            this.drawPiecePreview(ctx, piece, blockSize, 10, 10 + yOffset);
        });
    }

    drawPiecePreview(ctx, piece, blockSize, startX, startY) {
        const themeManager = window.themeManager;
        if (!themeManager) return;
        
        piece.shape.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell) {
                    const px = startX + x * blockSize;
                    const py = startY + y * blockSize;
                    themeManager.renderBlock(ctx, px, py, blockSize, piece.type);
                }
            });
        });
    }
}

