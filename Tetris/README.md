# Tetris - Enhanced Edition

A modern, feature-rich Tetris game with thematic block designs, dynamic difficulty adjustment, and adaptive music system.

## Features

### 🎨 Thematic Block Designs
- **Origami Theme**: Folded paper effect with crease lines and pastel colors
- **Nature Theme**: Organic shapes inspired by leaves and flowers with natural textures
- **Futuristic Tech**: Circuit board patterns with neon outlines and holographic effects
- **Pixel Art Style**: 8-bit style blocks with pixelated patterns
- **Architectural/Concrete**: Industrial grid patterns with concrete textures

### 🎮 Dynamic Difficulty Adjustment
- Base speed calculation: `fallSpeed = baseSpeed - (level * speedIncrement)`
- Performance monitoring tracks recent line clears and piece placement efficiency
- Adaptive adjustments:
  - Reduces speed if player is struggling
  - Increases challenge if player is excelling
- Smooth transitions between difficulty levels

### 🎵 Adaptive Music System
- Background music that changes based on difficulty level
- Multiple music tracks for different difficulty ranges (easy, medium, hard, extreme)
- Sound effects for:
  - Line clears (single, double, triple, Tetris)
  - Piece placement
  - Level up
  - Game over
  - Combo chains
- Volume controls for music and sound effects
- Mute/unmute functionality

### ⭐ Enhanced Gameplay Features
- **Advanced Scoring System**:
  - Base scoring for line clears (100, 300, 500, 800 points)
  - Level multipliers
  - Combo chain bonuses
  - Back-to-back Tetris bonuses (1.5x multiplier)
  
- **UI Enhancements**:
  - Next piece preview (shows up to 3 pieces ahead)
  - Performance feedback messages
  - Level indicator with visual effects
  - Score display with animations
  - High score tracking (localStorage)
  - Game over screen with restart option

- **Visual Effects**:
  - Smooth piece rotation animations
  - Theme-based block rendering
  - Dynamic background colors based on theme
  - Feedback message animations

## Controls

- **← →**: Move piece left/right
- **↑**: Rotate piece
- **↓**: Soft drop (move down faster)
- **Space**: Hard drop (instant drop)
- **P**: Pause/Resume

## How to Play

1. Click "Start Game" to begin
2. Use arrow keys to move and rotate pieces
3. Clear lines by filling complete rows
4. Level up every 10 lines cleared
5. Try to achieve Tetrises (4 lines at once) for maximum points
6. Build combos by clearing lines consecutively

## Technical Details

### File Structure
```
Tetris/
├── index.html          # Main HTML structure
├── styles.css          # Styling and themes
├── js/
│   ├── game.js         # Core game logic
│   ├── themes.js       # Theme system
│   ├── audio.js        # Music and sound effects
│   ├── difficulty.js   # Dynamic difficulty
│   └── ui.js           # UI management
└── README.md
```

### Technologies Used
- HTML5 Canvas for rendering
- JavaScript (ES6+) for game logic
- CSS3 for styling and animations
- Web Audio API for sound generation
- LocalStorage for high score persistence

## Browser Compatibility

Works in all modern browsers that support:
- HTML5 Canvas
- ES6 JavaScript
- Web Audio API (with fallback for older browsers)

## Future Enhancements

Potential additions:
- Multiplayer mode
- Achievement system
- More themes
- Customizable controls
- Touch controls for mobile devices
- Particle effects on line clears
- Save/load game state

## License

This project is open source and available for educational purposes.

