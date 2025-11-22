class DifficultyManager {
    constructor() {
        this.baseSpeed = 1000; // milliseconds
        this.speedIncrement = 50;
        this.level = 1;
        this.linesCleared = 0;
        this.MAX_LEVEL = 6;
        
        // Performance tracking
        this.recentLineClears = [];
        this.recentClearTimes = [];
        this.piecePlacementCount = 0;
        this.lastClearTime = Date.now();
        
        // Adaptive difficulty
        this.adaptiveMultiplier = 1.0;
        this.strugglingThreshold = 0.3; // If clear rate is below this, player is struggling
        this.excellingThreshold = 0.7; // If clear rate is above this, player is excelling
    }

    calculateLevel(lines) {
        // Level increases every 10 lines
        this.level = Math.min(Math.floor(lines / 10) + 1, this.MAX_LEVEL);
        this.linesCleared = lines;
        return this.level;
    }
    
    setLevel(level) {
        // Manually set level, clamped between 1 and MAX_LEVEL
        this.level = Math.max(1, Math.min(level, this.MAX_LEVEL));
        return this.level;
    }
    
    getMultiplier() {
        // Returns the scoring multiplier (Level 1 = x1, Level 2 = x2, etc.)
        return this.level;
    }

    calculateFallSpeed() {
        // Base formula: fallSpeed = baseSpeed - (level * speedIncrement)
        let speed = this.baseSpeed - (this.level * this.speedIncrement);
        
        // Minimum speed cap
        speed = Math.max(50, speed);
        
        // Apply adaptive multiplier
        speed = speed * this.adaptiveMultiplier;
        
        return Math.max(50, speed);
    }

    recordLineClear(lines) {
        const now = Date.now();
        const timeSinceLastClear = now - this.lastClearTime;
        
        this.recentLineClears.push(lines);
        this.recentClearTimes.push(timeSinceLastClear);
        this.lastClearTime = now;
        
        // Keep only last 10 clears
        if (this.recentLineClears.length > 10) {
            this.recentLineClears.shift();
            this.recentClearTimes.shift();
        }
        
        this.updateAdaptiveDifficulty();
    }

    recordPiecePlacement() {
        this.piecePlacementCount++;
    }

    updateAdaptiveDifficulty() {
        if (this.recentLineClears.length < 3) {
            return; // Not enough data
        }

        // Calculate average lines per clear
        const avgLinesPerClear = this.recentLineClears.reduce((a, b) => a + b, 0) / this.recentLineClears.length;
        
        // Calculate average time between clears
        const avgTimeBetweenClears = this.recentClearTimes.reduce((a, b) => a + b, 0) / this.recentClearTimes.length;
        
        // Calculate clear rate (lines per minute)
        const clearRate = (avgLinesPerClear * 60000) / avgTimeBetweenClears;
        
        // Normalize clear rate (assuming 0-2 lines per second is normal range)
        const normalizedRate = Math.min(1.0, clearRate / 120);
        
        // Adjust difficulty
        if (normalizedRate < this.strugglingThreshold) {
            // Player is struggling - make it easier
            this.adaptiveMultiplier = Math.min(1.2, this.adaptiveMultiplier + 0.05);
        } else if (normalizedRate > this.excellingThreshold) {
            // Player is excelling - make it harder
            this.adaptiveMultiplier = Math.max(0.7, this.adaptiveMultiplier - 0.03);
        } else {
            // Player is doing well - gradually return to normal
            if (this.adaptiveMultiplier > 1.0) {
                this.adaptiveMultiplier = Math.max(1.0, this.adaptiveMultiplier - 0.01);
            } else if (this.adaptiveMultiplier < 1.0) {
                this.adaptiveMultiplier = Math.min(1.0, this.adaptiveMultiplier + 0.01);
            }
        }
    }

    reset() {
        this.level = 1;
        this.linesCleared = 0;
        this.recentLineClears = [];
        this.recentClearTimes = [];
        this.piecePlacementCount = 0;
        this.lastClearTime = Date.now();
        this.adaptiveMultiplier = 1.0;
    }

    getLevel() {
        return this.level;
    }

    getDifficultyCategory() {
        if (this.level <= 3) return 'easy';
        if (this.level <= 7) return 'medium';
        if (this.level <= 12) return 'hard';
        return 'extreme';
    }
}

