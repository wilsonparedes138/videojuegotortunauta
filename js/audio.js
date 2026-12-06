// 8-bit Retro Chiptune & SFX Synthesizer (Web Audio API)
(function (global) {
  'use strict';

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.musicPlaying = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmTrack = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      if (!this.enabled) {
        this.stopMusic();
      } else {
        this.init();
      }
      return this.enabled;
    }

    playTone({ type = 'square', freq = 440, endFreq = null, duration = 0.12, gain = 0.12, delay = 0 }) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(vol);
      vol.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    playNoise({ duration = 0.18, gain = 0.14, delay = 0, filterFreq = 900 }) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);

      const vol = this.ctx.createGain();
      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(vol);
      vol.connect(this.ctx.destination);

      src.start(now);
      src.stop(now + duration + 0.01);
    }

    jump() {
      this.playTone({ type: 'square', freq: 240, endFreq: 660, duration: 0.14, gain: 0.1 });
    }

    bounce() {
      this.playTone({ type: 'triangle', freq: 280, endFreq: 920, duration: 0.2, gain: 0.14 });
    }

    laser(upgraded = false) {
      if (upgraded) {
        this.playTone({ type: 'sawtooth', freq: 980, endFreq: 240, duration: 0.09, gain: 0.09 });
        this.playTone({ type: 'square', freq: 1320, endFreq: 380, duration: 0.07, gain: 0.06, delay: 0.02 });
      } else {
        this.playTone({ type: 'square', freq: 880, endFreq: 220, duration: 0.09, gain: 0.09 });
      }
    }

    star() {
      this.playTone({ type: 'square', freq: 987.77, duration: 0.07, gain: 0.09 });
      this.playTone({ type: 'square', freq: 1318.51, duration: 0.14, gain: 0.09, delay: 0.07 });
    }

    powerup() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, idx) => {
        this.playTone({ type: 'square', freq: f, duration: 0.08, gain: 0.09, delay: idx * 0.06 });
      });
    }

    stomp() {
      this.playTone({ type: 'triangle', freq: 420, endFreq: 130, duration: 0.12, gain: 0.15 });
    }

    hitEnemy() {
      this.playTone({ type: 'sawtooth', freq: 310, endFreq: 95, duration: 0.1, gain: 0.1 });
      this.playNoise({ duration: 0.09, gain: 0.09, filterFreq: 1400 });
    }

    explosion() {
      this.playNoise({ duration: 0.24, gain: 0.18, filterFreq: 650 });
      this.playTone({ type: 'sawtooth', freq: 160, endFreq: 42, duration: 0.22, gain: 0.12 });
    }

    bark() {
      this.playTone({ type: 'sawtooth', freq: 520, endFreq: 760, duration: 0.05, gain: 0.08 });
      this.playTone({ type: 'sawtooth', freq: 620, endFreq: 410, duration: 0.07, gain: 0.08, delay: 0.06 });
    }

    hurt() {
      this.playTone({ type: 'sawtooth', freq: 320, endFreq: 90, duration: 0.24, gain: 0.14 });
      this.playNoise({ duration: 0.16, gain: 0.12, filterFreq: 800 });
    }

    blockBump() {
      this.playTone({ type: 'square', freq: 210, endFreq: 120, duration: 0.08, gain: 0.09 });
    }

    planetClear() {
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const durs = [0.1, 0.1, 0.1, 0.16, 0.1, 0.28];
      let offset = 0;
      melody.forEach((freq, i) => {
        this.playTone({ type: 'square', freq, duration: durs[i], gain: 0.11, delay: offset });
        offset += durs[i] + 0.02;
      });
    }

    victory() {
      const fanfare = [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      fanfare.forEach((freq, i) => {
        this.playTone({ type: 'square', freq, duration: i === fanfare.length - 1 ? 0.35 : 0.11, gain: 0.11, delay: i * 0.1 });
      });
    }

    startMusic(planetIndex = 0) {
      this.bgmTrack = planetIndex;
      if (!this.enabled) return;
      this.init();
      this.stopMusic();
      this.musicPlaying = true;
      this.bgmStep = 0;

      // Distinct 16-step 8-bit space-platformer loops per planet
      const melodies = [
        // Planet 1: Upbeat Moon Adventure
        [659, 0, 659, 0, 784, 0, 659, 0, 523, 587, 659, 0, 784, 880, 784, 659],
        // Planet 2: Mars Action Groove
        [440, 523, 659, 0, 587, 523, 494, 0, 440, 523, 659, 784, 659, 587, 523, 494],
        // Planet 3: Nebula Boss Rush
        [330, 392, 494, 659, 587, 494, 440, 392, 330, 440, 523, 659, 784, 659, 587, 494]
      ];
      const basses = [
        [131, 131, 196, 196, 165, 165, 196, 196, 131, 131, 165, 165, 196, 196, 165, 196],
        [110, 110, 165, 165, 147, 147, 131, 131, 110, 110, 165, 165, 196, 196, 165, 147],
        [82, 165, 82, 165, 98, 196, 98, 196, 110, 220, 110, 220, 123, 247, 110, 196]
      ];

      const stepMs = planetIndex === 2 ? 150 : 175;
      this.bgmTimer = setInterval(() => {
        if (!this.enabled || !this.musicPlaying) return;
        const idx = this.bgmStep % 16;
        const track = this.bgmTrack % melodies.length;
        const leadFreq = melodies[track][idx];
        const bassFreq = basses[track][idx];

        if (leadFreq > 0) {
          this.playTone({ type: 'square', freq: leadFreq, duration: 0.11, gain: 0.032 });
        }
        if (bassFreq > 0) {
          this.playTone({ type: 'triangle', freq: bassFreq, duration: 0.13, gain: 0.045 });
        }
        this.bgmStep++;
      }, stepMs);
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  global.RetroAudio = new RetroAudio();
})(window);
