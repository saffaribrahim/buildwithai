class ThemeManager {
    constructor() {
        this.currentTheme = 'origami';
        this.themes = {
            origami: {
                name: 'Origami',
                colors: ['#ff6b9d', '#c44569', '#f8b500', '#ffa502', '#ff6348'],
                renderBlock: this.renderOrigamiBlock.bind(this)
            },
            nature: {
                name: 'Nature',
                colors: ['#55efc4', '#00b894', '#00cec9', '#6c5ce7', '#a29bfe'],
                renderBlock: this.renderNatureBlock.bind(this)
            },
            futuristic: {
                name: 'Futuristic Tech',
                colors: ['#00d2ff', '#3a7bd5', '#00f2fe', '#4facfe', '#00f2fe'],
                renderBlock: this.renderFuturisticBlock.bind(this)
            },
            pixel: {
                name: 'Pixel Art',
                colors: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b'],
                renderBlock: this.renderPixelBlock.bind(this)
            },
            architectural: {
                name: 'Architectural',
                colors: ['#636e72', '#2d3436', '#b2bec3', '#dfe6e9', '#74b9ff'],
                renderBlock: this.renderArchitecturalBlock.bind(this)
            }
        };
        
        // Pre-generate deterministic patterns for architectural theme
        this.architecturalPatterns = this.generateArchitecturalPatterns();
    }
    
    generateArchitecturalPatterns() {
        // Generate deterministic patterns for each piece type
        const patterns = {};
        for (let type = 0; type < 7; type++) {
            // Use seeded random based on piece type for consistency
            let seed = (type * 73856093) ^ 19349663;
            const random = () => {
                seed = (seed * 1103515245 + 12345) & 0x7fffffff;
                return seed / 0x7fffffff;
            };
            
            patterns[type] = Array(8).fill(0).map(() => ({
                x: random(),
                y: random()
            }));
        }
        return patterns;
    }
    
    saveContext(ctx) {
        return {
            fillStyle: ctx.fillStyle,
            strokeStyle: ctx.strokeStyle,
            lineWidth: ctx.lineWidth,
            shadowBlur: ctx.shadowBlur,
            shadowColor: ctx.shadowColor
        };
    }
    
    restoreContext(ctx, saved) {
        ctx.fillStyle = saved.fillStyle;
        ctx.strokeStyle = saved.strokeStyle;
        ctx.lineWidth = saved.lineWidth;
        ctx.shadowBlur = saved.shadowBlur;
        ctx.shadowColor = saved.shadowColor;
    }

    setTheme(themeName) {
        if (this.themes[themeName]) {
            this.currentTheme = themeName;
            document.body.className = `theme-${themeName}`;
        }
    }

    getTheme() {
        return this.themes[this.currentTheme];
    }

    getColor(index) {
        const theme = this.getTheme();
        return theme.colors[index % theme.colors.length];
    }

    renderBlock(ctx, x, y, size, pieceType) {
        const theme = this.getTheme();
        theme.renderBlock(ctx, x, y, size, pieceType);
    }

    renderOrigamiBlock(ctx, x, y, size, pieceType) {
        const saved = this.saveContext(ctx);
        try {
            const color = this.getColor(pieceType);
            
            // Base block with gradient
            const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, this.darkenColor(color, 0.3));
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, size, size);
            
            // Origami crease lines
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1;
            
            // Diagonal crease
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + size, y + size);
            ctx.stroke();
            
            // Horizontal crease
            ctx.beginPath();
            ctx.moveTo(x, y + size / 2);
            ctx.lineTo(x + size, y + size / 2);
            ctx.stroke();
            
            // Vertical crease
            ctx.beginPath();
            ctx.moveTo(x + size / 2, y);
            ctx.lineTo(x + size / 2, y + size);
            ctx.stroke();
            
            // Highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.fillRect(x, y, size / 2, size / 2);
        } finally {
            this.restoreContext(ctx, saved);
        }
    }

    renderNatureBlock(ctx, x, y, size, pieceType) {
        const saved = this.saveContext(ctx);
        try {
            const color = this.getColor(pieceType);
            
            // Organic shape with rounded corners
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 5);
            ctx.fill();
            
            // Natural texture - leaf veins
            ctx.strokeStyle = this.darkenColor(color, 0.4);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + size / 2, y + 2);
            ctx.lineTo(x + size / 2, y + size - 2);
            ctx.stroke();
            
            // Side veins
            for (let i = 0; i < 3; i++) {
                const offset = (i + 1) * (size / 4);
                ctx.beginPath();
                ctx.moveTo(x + size / 2, y + offset);
                ctx.lineTo(x + 2, y + offset);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x + size / 2, y + offset);
                ctx.lineTo(x + size - 2, y + offset);
                ctx.stroke();
            }
            
            // Highlight
            const highlightGradient = ctx.createRadialGradient(
                x + size / 3, y + size / 3, 0,
                x + size / 3, y + size / 3, size / 2
            );
            highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
            highlightGradient.addColorStop(1, 'transparent');
            ctx.fillStyle = highlightGradient;
            ctx.fillRect(x, y, size, size);
        } finally {
            this.restoreContext(ctx, saved);
        }
    }

    renderFuturisticBlock(ctx, x, y, size, pieceType) {
        const saved = this.saveContext(ctx);
        try {
            const color = this.getColor(pieceType);
            
            // Neon glow effect
            ctx.shadowBlur = 10;
            ctx.shadowColor = color;
            
            // Base block
            ctx.fillStyle = color;
            ctx.fillRect(x, y, size, size);
            
            // Circuit board pattern
            ctx.strokeStyle = this.lightenColor(color, 0.5);
            ctx.lineWidth = 1;
            ctx.shadowBlur = 5;
            
            // Horizontal lines
            for (let i = 1; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(x, y + (size / 3) * i);
                ctx.lineTo(x + size, y + (size / 3) * i);
                ctx.stroke();
            }
            
            // Vertical lines
            for (let i = 1; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(x + (size / 3) * i, y);
                ctx.lineTo(x + (size / 3) * i, y + size);
                ctx.stroke();
            }
            
            // Corner nodes
            ctx.fillStyle = this.lightenColor(color, 0.8);
            const nodeSize = 3;
            ctx.fillRect(x + 2, y + 2, nodeSize, nodeSize);
            ctx.fillRect(x + size - 5, y + 2, nodeSize, nodeSize);
            ctx.fillRect(x + 2, y + size - 5, nodeSize, nodeSize);
            ctx.fillRect(x + size - 5, y + size - 5, nodeSize, nodeSize);
        } finally {
            this.restoreContext(ctx, saved);
        }
    }

    renderPixelBlock(ctx, x, y, size, pieceType) {
        const saved = this.saveContext(ctx);
        try {
            const color = this.getColor(pieceType);
            const pixelSize = size / 4;
            
            // Pixel art style - draw as 4x4 grid
            ctx.fillStyle = color;
            
            // Create pixel pattern
            const patterns = [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // Full
                [1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1], // Checker
                [1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1], // Diagonal
            ];
            
            const pattern = patterns[pieceType % patterns.length];
            
            for (let i = 0; i < 16; i++) {
                if (pattern[i]) {
                    const px = (i % 4) * pixelSize;
                    const py = Math.floor(i / 4) * pixelSize;
                    ctx.fillRect(x + px, y + py, pixelSize, pixelSize);
                }
            }
            
            // Pixel outline
            ctx.strokeStyle = this.darkenColor(color, 0.5);
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, size, size);
            
            // Inner grid
            for (let i = 1; i < 4; i++) {
                ctx.beginPath();
                ctx.moveTo(x + i * pixelSize, y);
                ctx.lineTo(x + i * pixelSize, y + size);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x, y + i * pixelSize);
                ctx.lineTo(x + size, y + i * pixelSize);
                ctx.stroke();
            }
        } finally {
            this.restoreContext(ctx, saved);
        }
    }

    renderArchitecturalBlock(ctx, x, y, size, pieceType) {
        const saved = this.saveContext(ctx);
        try {
            const color = this.getColor(pieceType);
            
            // Concrete texture
            const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
            gradient.addColorStop(0, this.lightenColor(color, 0.2));
            gradient.addColorStop(0.5, color);
            gradient.addColorStop(1, this.darkenColor(color, 0.3));
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, size, size);
            
            // Grid pattern
            ctx.strokeStyle = this.darkenColor(color, 0.5);
            ctx.lineWidth = 1;
            
            // Horizontal lines
            for (let i = 1; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(x, y + (size / 3) * i);
                ctx.lineTo(x + size, y + (size / 3) * i);
                ctx.stroke();
            }
            
            // Vertical lines
            for (let i = 1; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(x + (size / 3) * i, y);
                ctx.lineTo(x + (size / 3) * i, y + size);
                ctx.stroke();
            }
            
            // Concrete texture dots - use pre-generated deterministic pattern
            ctx.fillStyle = this.darkenColor(color, 0.2);
            const pattern = this.architecturalPatterns[pieceType % 7];
            pattern.forEach(dot => {
                const dotX = x + dot.x * size;
                const dotY = y + dot.y * size;
                ctx.beginPath();
                ctx.arc(dotX, dotY, 1, 0, Math.PI * 2);
                ctx.fill();
            });
            
            // Highlight edge
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, size, size);
        } finally {
            this.restoreContext(ctx, saved);
        }
    }

    parseColor(color) {
        // Handle hex format (#RRGGBB or #RGB)
        if (color.startsWith('#')) {
            const hex = color.slice(1);
            if (hex.length === 6) {
                return {
                    r: parseInt(hex.slice(0, 2), 16),
                    g: parseInt(hex.slice(2, 4), 16),
                    b: parseInt(hex.slice(4, 6), 16)
                };
            } else if (hex.length === 3) {
                // Handle shorthand hex (#RGB)
                return {
                    r: parseInt(hex[0] + hex[0], 16),
                    g: parseInt(hex[1] + hex[1], 16),
                    b: parseInt(hex[2] + hex[2], 16)
                };
            }
        }
        
        // Handle rgb/rgba format (rgb(255, 0, 0) or rgba(255, 0, 0, 0.5))
        const match = color.match(/\d+/g);
        if (match && match.length >= 3) {
            return {
                r: parseInt(match[0], 10),
                g: parseInt(match[1], 10),
                b: parseInt(match[2], 10)
            };
        }
        
        // Fallback to gray if parsing fails
        return { r: 128, g: 128, b: 128 };
    }

    darkenColor(color, amount) {
        const { r, g, b } = this.parseColor(color);
        return `rgb(${Math.max(0, Math.floor(r * (1 - amount)))}, ${Math.max(0, Math.floor(g * (1 - amount)))}, ${Math.max(0, Math.floor(b * (1 - amount)))})`;
    }

    lightenColor(color, amount) {
        const { r, g, b } = this.parseColor(color);
        return `rgb(${Math.min(255, Math.floor(r + (255 - r) * amount))}, ${Math.min(255, Math.floor(g + (255 - g) * amount))}, ${Math.min(255, Math.floor(b + (255 - b) * amount))})`;
    }
}

// Add roundRect polyfill for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
        this.beginPath();
        this.moveTo(x + radius, y);
        this.lineTo(x + width - radius, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.lineTo(x + width, y + height - radius);
        this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.lineTo(x + radius, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        this.closePath();
    };
}

