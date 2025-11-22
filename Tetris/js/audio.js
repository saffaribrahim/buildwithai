class AudioManager {
    constructor() {
        this.musicVolume = 0.7;
        this.sfxVolume = 0.8;
        this.muted = false;
        this.currentMusic = null;
        this.currentTrack = null;
        this.audioContext = null;
        this.musicGainNode = null;
        this.sfxGainNode = null;
        
        // Sound effect pool
        this.sfxPool = {};
        
        // Music tracks (will use placeholder - in production, these would be actual audio files)
        this.musicTracks = {
            easy: null,
            medium: null,
            hard: null,
            extreme: null
        };
        
        this.initializeAudio();
    }

    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.musicGainNode = this.audioContext.createGain();
            this.sfxGainNode = this.audioContext.createGain();
            
            this.musicGainNode.connect(this.audioContext.destination);
            this.sfxGainNode.connect(this.audioContext.destination);
            
            this.updateVolumes();
        } catch (e) {
            console.warn('Audio context not supported:', e);
        }
    }

    // Create a simple tone generator for music (fallback if no audio files)
    createTone(frequency, duration, type = 'sine') {
        if (!this.audioContext) return null;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.musicGainNode);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
        
        return oscillator;
    }

    // Generate procedural music based on difficulty
    playMusic(difficultyCategory) {
        if (this.muted || !this.audioContext) return;
        
        // Stop current music
        this.stopMusic();
        
        // Generate music based on difficulty
        const frequencies = {
            easy: [261.63, 293.66, 329.63, 349.23], // C major scale
            medium: [329.63, 369.99, 392.00, 440.00], // Higher notes
            hard: [440.00, 493.88, 523.25, 587.33], // Even higher
            extreme: [523.25, 587.33, 659.25, 783.99] // Very high
        };
        
        const tempos = {
            easy: 800,
            medium: 600,
            hard: 400,
            extreme: 250
        };
        
        const freqSet = frequencies[difficultyCategory] || frequencies.medium;
        const tempo = tempos[difficultyCategory] || tempos.medium;
        
        // Create a simple looping melody
        this.playMusicLoop(freqSet, tempo);
    }

    playMusicLoop(frequencies, tempo) {
        if (this.muted || !this.audioContext) return;
        
        let noteIndex = 0;
        
        const playNote = () => {
            if (this.muted) return;
            
            const freq = frequencies[noteIndex % frequencies.length];
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.type = 'sine';
            oscillator.frequency.value = freq;
            
            gainNode.gain.setValueAtTime(0.15 * this.musicVolume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + tempo / 1000);
            
            oscillator.connect(gainNode);
            gainNode.connect(this.musicGainNode);
            
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + tempo / 1000);
            
            noteIndex++;
            
            if (!this.muted) {
                this.musicTimeout = setTimeout(playNote, tempo);
            }
        };
        
        playNote();
    }

    stopMusic() {
        if (this.musicTimeout) {
            clearTimeout(this.musicTimeout);
            this.musicTimeout = null;
        }
    }

    playSound(type) {
        if (this.muted || !this.audioContext) return;
        
        const frequencies = {
            'place': 200,
            'line-clear': 300,
            'double': 400,
            'triple': 500,
            'tetris': 600,
            'level-up': 800,
            'game-over': 150,
            'combo': 700
        };
        
        const freq = frequencies[type] || 400;
        const duration = type === 'game-over' ? 0.5 : 0.1;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.type = type === 'game-over' ? 'sawtooth' : 'square';
        oscillator.frequency.value = freq;
        
        gainNode.gain.setValueAtTime(0.3 * this.sfxVolume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(this.sfxGainNode);
        
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    setMusicVolume(volume) {
        this.musicVolume = volume / 100;
        this.updateVolumes();
    }

    setSfxVolume(volume) {
        this.sfxVolume = volume / 100;
        this.updateVolumes();
    }

    updateVolumes() {
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.muted ? 0 : this.musicVolume;
        }
        if (this.sfxGainNode) {
            this.sfxGainNode.gain.value = this.muted ? 0 : this.sfxVolume;
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        this.updateVolumes();
        if (this.muted) {
            this.stopMusic();
        }
        return this.muted;
    }

    isMuted() {
        return this.muted;
    }
}

