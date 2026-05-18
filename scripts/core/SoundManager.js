// Global Game namespace
window.Game = window.Game || {};

/**
 * SoundManager - Procedural Audio Synthesizer using Web Audio API
 * Provides high-fidelity retro arcade sounds with absolutely ZERO external asset files.
 */
Game.SoundManager = {
    audioCtx: null,
    isMuted: false,

    /**
     * Initializes the Web Audio API context.
     * Must be triggered by a user interaction (like clicking "Jugar" or clicking the sound button).
     */
    init: function() {
        if (!this.audioCtx) {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (AudioCtxClass) {
                this.audioCtx = new AudioCtxClass();
            }
        }
        // Resume context if suspended (browser security policies)
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    },

    /**
     * Toggles the mute state.
     */
    toggleMute: function() {
        this.isMuted = !this.isMuted;
        if (this.isMuted && this.audioCtx) {
            this.audioCtx.suspend();
        } else if (!this.isMuted && this.audioCtx) {
            this.init();
        }
        return this.isMuted;
    },

    /**
     * Internal helper to create a gain node and connect to destination.
     */
    createChain: function(duration) {
        this.init();
        if (!this.audioCtx || this.isMuted) return null;

        const gainNode = this.audioCtx.createGain();
        gainNode.connect(this.audioCtx.destination);
        
        const now = this.audioCtx.currentTime;
        gainNode.gain.setValueAtTime(0, now);
        
        return { gainNode, now };
    },

    // ----------------------------------------------------------------------
    // PROCEDURAL SOUNDS
    // ----------------------------------------------------------------------

    /**
     * 1. Bell Ring (🛎️) - Play two bright harmonized sinusoidal decay notes.
     * Triggered when a new customer enters the lobby.
     */
    playBell: function() {
        const chain = this.createChain();
        if (!chain) return;
        
        const { gainNode, now } = chain;
        
        // Root Note (A5 - 880Hz)
        const osc1 = this.audioCtx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(880, now);
        
        // Fifth Harmonic (E6 - 1318.5Hz)
        const osc2 = this.audioCtx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1318.5, now);
        
        // Volume envelope
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.2, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
        
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        
        osc1.start(now);
        osc2.start(now);
        
        osc1.stop(now + 1.2);
        osc2.stop(now + 1.2);
    },

    /**
     * 2. Batter Pour / Sizzle (🍳) - Low-frequency soft white noise with LFO.
     */
    playPour: function() {
        const chain = this.createChain();
        if (!chain) return;
        
        const { gainNode, now } = chain;

        // White Noise Generation
        const bufferSize = this.audioCtx.sampleRate * 0.4; // 0.4 seconds
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = buffer;

        // Lowpass filter to make it sound "wet" like batter hitting the grill
        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(200, now + 0.4);

        // Volume envelope
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.25, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        noise.connect(filter);
        filter.connect(gainNode);
        
        noise.start(now);
        noise.stop(now + 0.4);
    },

    /**
     * 3. Spatula Flip (🔄) - Quick frequency sweep with white noise mix.
     */
    playFlip: function() {
        const chain = this.createChain();
        if (!chain) return;
        
        const { gainNode, now } = chain;

        const osc = this.audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(450, now + 0.15);

        // Filtered short sizzle for frictional scratch sound
        const bufferSize = this.audioCtx.sampleRate * 0.15;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2000, now);

        // Volume envelope
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.3, now + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        osc.connect(gainNode);
        noise.connect(filter);
        filter.connect(gainNode);

        osc.start(now);
        noise.start(now);
        
        osc.stop(now + 0.18);
        noise.stop(now + 0.18);
    },

    /**
     * 4. Topping Drop (🍓) - Low-frequency soft woodblock/bubble tone.
     */
    playToppingDrop: function() {
        const chain = this.createChain();
        if (!chain) return;
        
        const { gainNode, now } = chain;

        const osc = this.audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.35, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

        osc.connect(gainNode);
        osc.start(now);
        osc.stop(now + 0.1);
    },

    /**
     * 5. Cash Register (💰) - Metal tinkle ring followed by money jingle.
     */
    playCashRegister: function() {
        const chain = this.createChain();
        if (!chain) return;
        
        const { gainNode, now } = chain;

        // High pitch bells
        const osc1 = this.audioCtx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1950, now);

        const osc2 = this.audioCtx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(2800, now);

        // Metallic white noise burst
        const bufferSize = this.audioCtx.sampleRate * 0.35;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(4500, now);

        // Envelopes
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.25, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        noise.connect(filter);
        filter.connect(gainNode);

        osc1.start(now);
        osc2.start(now);
        noise.start(now);

        osc1.stop(now + 0.45);
        osc2.stop(now + 0.45);
        noise.stop(now + 0.45);
    },

    /**
     * 6. Victory Fanfare (🏆) - Cheerful, bright major scale arpeggio.
     */
    playVictory: function() {
        const notes = [
            { freq: 261.63, start: 0, dur: 0.15 }, // C4
            { freq: 329.63, start: 0.12, dur: 0.15 }, // E4
            { freq: 392.00, start: 0.24, dur: 0.15 }, // G4
            { freq: 523.25, start: 0.36, dur: 0.45 }  // C5
        ];

        this.init();
        if (!this.audioCtx || this.isMuted) return;

        const now = this.audioCtx.currentTime;

        notes.forEach(note => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note.freq, now + note.start);
            
            gain.gain.setValueAtTime(0, now + note.start);
            gain.gain.linearRampToValueAtTime(0.2, now + note.start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
            
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            
            osc.start(now + note.start);
            osc.stop(now + note.start + note.dur);
        });
    }
};
