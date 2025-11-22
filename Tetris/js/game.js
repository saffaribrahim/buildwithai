// Tetromino shapes
const TETROMINOES = {
    I: {
        shape: [
            [0, 0, 0, 0],
            [1, 1, 1, 1],
            [0, 0, 0, 0],
            [0, 0, 0, 0]
        ],
        type: 0
    },
    O: {
        shape: [
            [1, 1],
            [1, 1]
        ],
        type: 1
    },
    T: {
        shape: [
            [0, 1, 0],
            [1, 1, 1],
            [0, 0, 0]
        ],
        type: 2
    },
    S: {
        shape: [
            [0, 1, 1],
            [1, 1, 0],
            [0, 0, 0]
        ],
        type: 3
    },
    Z: {
        shape: [
            [1, 1, 0],
            [0, 1, 1],
            [0, 0, 0]
        ],
        type: 4
    },
    J: {
        shape: [
            [1, 0, 0],
            [1, 1, 1],
            [0, 0, 0]
        ],
        type: 5
    },
    L: {
        shape: [
            [0, 0, 1],
            [1, 1, 1],
            [0, 0, 0]
        ],
        type: 6
    }
};

class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('next-canvas');
        
        this.BOARD_WIDTH = 10;
        this.BOARD_HEIGHT = 20;
        this.BLOCK_SIZE = 30;
        
        this.board = [];
        this.currentPiece = null;
        this.nextPieces = [];
        this.score = 0;
        this.lines = 0;
        this.comboCount = 0;
        this.lastClearWasTetris = false;
        this.lastClearTime = 0;
        
        this.gameRunning = false;
        this.gamePaused = false;
        this.gameLoop = null;
        this.dropTimer = null;
        this.lastDropTime = 0;
        
        this.difficultyManager = new DifficultyManager();
        this.audioManager = new AudioManager();
        this.themeManager = new ThemeManager();
        this.uiManager = new UIManager();
        
        this.init();
    }

    init() {
        this.initBoard();
        this.setupEventListeners();
        this.setupAudioControls();
        this.setupThemeSelector();
        this.updateButtonStates();
    }

    initBoard() {
        this.board = Array(this.BOARD_HEIGHT).fill(null).map(() => 
            Array(this.BOARD_WIDTH).fill(0)
        );
    }

    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('restart-btn').addEventListener('click', () => this.startGame());
        
        // Level control buttons
        document.getElementById('level-increase').addEventListener('click', () => this.increaseLevel());
        document.getElementById('level-decrease').addEventListener('click', () => this.decreaseLevel());
        
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }

    setupAudioControls() {
        const musicVolume = document.getElementById('music-volume');
        const sfxVolume = document.getElementById('sfx-volume');
        const musicVolumeValue = document.getElementById('music-volume-value');
        const sfxVolumeValue = document.getElementById('sfx-volume-value');
        const muteBtn = document.getElementById('mute-btn');

        musicVolume.addEventListener('input', (e) => {
            const value = e.target.value;
            musicVolumeValue.textContent = value + '%';
            this.audioManager.setMusicVolume(value);
        });

        sfxVolume.addEventListener('input', (e) => {
            const value = e.target.value;
            sfxVolumeValue.textContent = value + '%';
            this.audioManager.setSfxVolume(value);
        });

        muteBtn.addEventListener('click', () => {
            const muted = this.audioManager.toggleMute();
            muteBtn.textContent = muted ? 'Unmute' : 'Mute';
        });
    }

    setupThemeSelector() {
        const themeSelect = document.getElementById('theme-select');
        themeSelect.addEventListener('change', (e) => {
            this.themeManager.setTheme(e.target.value);
            this.draw();
        });
        this.themeManager.setTheme(themeSelect.value);
    }

    handleKeyPress(e) {
        if (!this.gameRunning || this.gamePaused) {
            if (e.key === 'p' || e.key === 'P') {
                this.togglePause();
            }
            return;
        }

        switch(e.key) {
            case 'ArrowLeft':
                this.movePiece(-1, 0);
                break;
            case 'ArrowRight':
                this.movePiece(1, 0);
                break;
            case 'ArrowDown':
                this.movePiece(0, 1);
                break;
            case 'ArrowUp':
                this.rotatePiece();
                break;
            case ' ':
                this.hardDrop();
                break;
            case 'p':
            case 'P':
                this.togglePause();
                break;
        }
        e.preventDefault();
    }

    startGame() {
        this.initBoard();
        this.score = 0;
        this.lines = 0;
        this.comboCount = 0;
        this.lastClearWasTetris = false;
        this.lastClearTime = 0;
        
        this.difficultyManager.reset();
        this.uiManager.hideGameOver();
        this.uiManager.updateScore(0);
        this.uiManager.updateLevel(1);
        this.uiManager.updateLines(0);
        
        document.getElementById('start-btn').classList.add('hidden');
        document.getElementById('pause-btn').classList.remove('hidden');
        
        this.generateNextPieces();
        this.spawnPiece();
        
        this.gameRunning = true;
        this.gamePaused = false;
        this.lastDropTime = performance.now();
        
        this.updateButtonStates();
        this.audioManager.playMusic(this.difficultyManager.getDifficultyCategory());
        this.gameLoop = requestAnimationFrame(() => this.update());
    }

    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        document.getElementById('pause-btn').textContent = this.gamePaused ? 'Resume' : 'Pause';
        
        if (this.gamePaused) {
            this.audioManager.stopMusic();
        } else {
            this.audioManager.playMusic(this.difficultyManager.getDifficultyCategory());
            this.lastDropTime = performance.now();
            this.gameLoop = requestAnimationFrame(() => this.update());
        }
    }

    increaseLevel() {
        if (!this.gameRunning && !this.gamePaused) return;
        
        const currentLevel = this.difficultyManager.getLevel();
        const newLevel = this.difficultyManager.setLevel(currentLevel + 1);
        
        if (newLevel !== currentLevel) {
            this.uiManager.updateLevel(newLevel);
            this.audioManager.playMusic(this.difficultyManager.getDifficultyCategory());
            this.uiManager.showFeedback(`Level ${newLevel} (x${newLevel})`, 'info');
            this.updateButtonStates();
        }
    }

    decreaseLevel() {
        if (!this.gameRunning && !this.gamePaused) return;
        
        const currentLevel = this.difficultyManager.getLevel();
        const newLevel = this.difficultyManager.setLevel(currentLevel - 1);
        
        if (newLevel !== currentLevel) {
            this.uiManager.updateLevel(newLevel);
            this.audioManager.playMusic(this.difficultyManager.getDifficultyCategory());
            this.uiManager.showFeedback(`Level ${newLevel} (x${newLevel})`, 'info');
            this.updateButtonStates();
        }
    }

    updateButtonStates() {
        const level = this.difficultyManager.getLevel();
        const maxLevel = this.difficultyManager.MAX_LEVEL;
        
        const increaseBtn = document.getElementById('level-increase');
        const decreaseBtn = document.getElementById('level-decrease');
        
        increaseBtn.disabled = level >= maxLevel || (!this.gameRunning && !this.gamePaused);
        decreaseBtn.disabled = level <= 1 || (!this.gameRunning && !this.gamePaused);
    }

    generateNextPieces() {
        const types = Object.keys(TETROMINOES);
        this.nextPieces = [];
        for (let i = 0; i < 5; i++) {
            const type = types[Math.floor(Math.random() * types.length)];
            this.nextPieces.push(this.createPiece(type));
        }
        this.uiManager.updateNextPieces(this.nextCanvas, this.nextPieces);
    }

    createPiece(type) {
        const tetromino = TETROMINOES[type];
        return {
            shape: tetromino.shape.map(row => [...row]),
            x: Math.floor(this.BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2),
            y: 0,
            type: tetromino.type
        };
    }

    spawnPiece() {
        if (this.nextPieces.length === 0) {
            this.generateNextPieces();
        }
        
        this.currentPiece = this.nextPieces.shift();
        this.generateNextPieces();
        this.uiManager.updateNextPieces(this.nextCanvas, this.nextPieces);
        
        if (this.checkCollision(this.currentPiece.x, this.currentPiece.y, this.currentPiece.shape)) {
            this.gameOver();
        }
    }

    movePiece(dx, dy) {
        if (!this.currentPiece) return;
        
        const newX = this.currentPiece.x + dx;
        const newY = this.currentPiece.y + dy;
        
        if (!this.checkCollision(newX, newY, this.currentPiece.shape)) {
            this.currentPiece.x = newX;
            this.currentPiece.y = newY;
            this.draw();
            
            if (dy > 0) {
                this.audioManager.playSound('place');
            }
            return true;
        }
        return false;
    }

    rotatePiece() {
        if (!this.currentPiece) return;
        
        const rotated = this.rotateMatrix(this.currentPiece.shape);
        if (!this.checkCollision(this.currentPiece.x, this.currentPiece.y, rotated)) {
            this.currentPiece.shape = rotated;
            this.draw();
        }
    }

    rotateMatrix(matrix) {
        const N = matrix.length;
        const rotated = Array(N).fill(null).map(() => Array(N).fill(0));
        
        for (let i = 0; i < N; i++) {
            for (let j = 0; j < N; j++) {
                rotated[j][N - 1 - i] = matrix[i][j];
            }
        }
        
        return rotated;
    }

    hardDrop() {
        if (!this.currentPiece) return;
        
        while (this.movePiece(0, 1)) {
            this.score += 2;
        }
        this.lockPiece();
    }

    checkCollision(x, y, shape) {
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    const newX = x + col;
                    const newY = y + row;
                    
                    if (newX < 0 || newX >= this.BOARD_WIDTH || 
                        newY >= this.BOARD_HEIGHT ||
                        (newY >= 0 && this.board[newY][newX])) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    lockPiece() {
        if (!this.currentPiece) return;
        
        this.currentPiece.shape.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell) {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.currentPiece.type + 1;
                    }
                }
            });
        });
        
        this.difficultyManager.recordPiecePlacement();
        this.audioManager.playSound('place');
        
        const linesCleared = this.clearLines();
        if (linesCleared > 0) {
            this.handleLineClear(linesCleared);
        }
        
        this.spawnPiece();
        this.draw();
    }

    clearLines() {
        let linesCleared = 0;
        
        for (let y = this.BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(this.BOARD_WIDTH).fill(0));
                linesCleared++;
                y++; // Check the same line again
            }
        }
        
        return linesCleared;
    }

    handleLineClear(linesCleared) {
        this.lines += linesCleared;
        this.lastClearTime = performance.now();
        this.difficultyManager.recordLineClear(linesCleared);
        
        const level = this.difficultyManager.calculateLevel(this.lines);
        this.uiManager.updateLevel(level);
        this.uiManager.updateLines(this.lines);
        
        // Calculate score
        const baseScores = { 1: 100, 2: 300, 3: 500, 4: 800 };
        let points = baseScores[linesCleared] || 0;
        points *= level;
        
        // Combo bonus
        if (this.comboCount > 0) {
            points = Math.floor(points * (1 + this.comboCount * 0.1));
            this.comboCount++;
            if (this.comboCount > 1) {
                this.uiManager.showFeedback(`Combo x${this.comboCount}!`, 'info');
            }
        } else {
            this.comboCount = 1;
        }
        
        // Back-to-back Tetris bonus
        if (linesCleared === 4) {
            if (this.lastClearWasTetris) {
                points = Math.floor(points * 1.5);
                this.uiManager.showFeedback('Back-to-Back Tetris!', 'success');
            }
            this.lastClearWasTetris = true;
        } else {
            this.lastClearWasTetris = false;
        }
        
        this.score += points;
        this.uiManager.updateScore(this.score);
        
        // Play sound effects
        if (linesCleared === 4) {
            this.audioManager.playSound('tetris');
            this.uiManager.showFeedback('TETRIS!', 'success');
        } else if (linesCleared === 3) {
            this.audioManager.playSound('triple');
            this.uiManager.showFeedback('Triple!', 'info');
        } else if (linesCleared === 2) {
            this.audioManager.playSound('double');
            this.uiManager.showFeedback('Double!', 'info');
        } else {
            this.audioManager.playSound('line-clear');
        }
        
        // Check for level up
        const newLevel = this.difficultyManager.getLevel();
        if (newLevel > level) {
            this.audioManager.playSound('level-up');
            this.uiManager.showFeedback('Level Up!', 'success');
            
            // Update music based on new difficulty
            const difficultyCategory = this.difficultyManager.getDifficultyCategory();
            this.audioManager.playMusic(difficultyCategory);
        }
        
        // Reset combo if no clear for a while (handled in update)
    }

    update() {
        if (!this.gameRunning || this.gamePaused) return;
        
        const now = performance.now();
        const fallSpeed = this.difficultyManager.calculateFallSpeed();
        
        if (now - this.lastDropTime >= fallSpeed) {
            if (!this.movePiece(0, 1)) {
                this.lockPiece();
            }
            this.lastDropTime = now;
        }
        
        // Reset combo if too much time passes since last clear
        if (this.comboCount > 0 && this.lastClearTime > 0 && now - this.lastClearTime > fallSpeed * 5) {
            this.comboCount = 0;
        }
        
        this.draw();
        this.gameLoop = requestAnimationFrame(() => this.update());
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw board
        this.drawBoard();
        
        // Draw current piece
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece);
        }
    }

    drawBoard() {
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    const px = x * this.BLOCK_SIZE;
                    const py = y * this.BLOCK_SIZE;
                    this.themeManager.renderBlock(
                        this.ctx, 
                        px, 
                        py, 
                        this.BLOCK_SIZE, 
                        this.board[y][x] - 1
                    );
                }
            }
        }
    }

    drawPiece(piece) {
        piece.shape.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell) {
                    const px = (piece.x + x) * this.BLOCK_SIZE;
                    const py = (piece.y + y) * this.BLOCK_SIZE;
                    this.themeManager.renderBlock(
                        this.ctx, 
                        px, 
                        py, 
                        this.BLOCK_SIZE, 
                        piece.type
                    );
                }
            });
        });
    }

    gameOver() {
        this.gameRunning = false;
        this.audioManager.stopMusic();
        this.audioManager.playSound('game-over');
        this.uiManager.showGameOver(this.score);
        document.getElementById('start-btn').classList.remove('hidden');
        document.getElementById('pause-btn').classList.add('hidden');
        
        this.updateButtonStates();
        
        if (this.gameLoop) {
            cancelAnimationFrame(this.gameLoop);
        }
    }
}

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    window.game = new TetrisGame();
    window.themeManager = window.game.themeManager;
});

