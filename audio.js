// Procedural Web Audio Chiptune & SFX Engine for DANYGLOCK (100% original)

class ChiptuneAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.musicPlaying = false;
    this.schedulerId = null;
    this.nextNoteTime = 0;
    this.currentStep = 0;

    // 132 BPM -> 16th note duration
    this.stepDuration = 60 / 132 / 4;

    // Original upbeat 64-step (4-bar) arcade melody (MIDI note numbers, 0 = rest)
    this.leadPattern = [
      76, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 74, 76, 0, 0,
      79, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0,
      74, 0, 76, 0, 79, 0, 79, 0, 81, 0, 84, 0, 81, 79, 0, 0,
      76, 0, 74, 0, 72, 0, 74, 0, 76, 0, 72, 0, 67, 0, 0, 0
    ];

    // Driving bassline (MIDI note numbers)
    this.bassPattern = [
      48, 0, 48, 0, 48, 0, 55, 0, 48, 0, 48, 0, 55, 0, 52, 0,
      45, 0, 45, 0, 45, 0, 52, 0, 45, 0, 45, 0, 52, 0, 48, 0,
      41, 0, 41, 0, 41, 0, 48, 0, 43, 0, 43, 0, 43, 0, 50, 0,
      48, 0, 55, 0, 48, 0, 52, 0, 48, 0, 43, 0, 48, 0, 55, 0
    ];

    // Subtle arpeggio / chord pulse
    this.arpPattern = [
      60, 64, 67, 64, 60, 64, 67, 64, 60, 64, 67, 64, 60, 64, 67, 64,
      57, 60, 64, 60, 57, 60, 64, 60, 57, 60, 64, 60, 57, 60, 64, 60,
      53, 57, 60, 57, 53, 57, 60, 57, 55, 59, 62, 59, 55, 59, 62, 59,
      60, 64, 67, 64, 60, 64, 67, 64, 60, 64, 67, 72, 67, 64, 60, 0
    ];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.musicGain.gain.value = 0.28;
      this.sfxGain.gain.value = 0.75;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.015);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  startMusic() {
    if (!this.init() || this.musicPlaying) return;
    this.musicPlaying = true;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    this.schedulerId = window.setInterval(() => {
      if (!this.musicPlaying || !this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
        this._scheduleStep(this.currentStep, this.nextNoteTime);
        this.nextNoteTime += this.stepDuration;
        this.currentStep = (this.currentStep + 1) % this.leadPattern.length;
      }
    }, 40);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  _scheduleStep(step, time) {
    const leadNote = this.leadPattern[step];
    if (leadNote > 0) {
      this._playTone(this._midiToFreq(leadNote), time, 0.11, 'square', 0.22, this.musicGain);
    }

    const bassNote = this.bassPattern[step];
    if (bassNote > 0) {
      this._playTone(this._midiToFreq(bassNote), time, 0.14, 'triangle', 0.35, this.musicGain);
    }

    const arpNote = this.arpPattern[step];
    if (arpNote > 0 && step % 2 === 0) {
      this._playTone(this._midiToFreq(arpNote), time, 0.07, 'square', 0.09, this.musicGain);
    }

    // Light chiptune drum pulse
    if (step % 4 === 0) {
      this._playNoiseHit(time, 0.03, 900, 0.06, this.musicGain);
    } else if (step % 8 === 4) {
      this._playNoiseHit(time, 0.06, 2200, 0.1, this.musicGain);
    }
  }

  _playTone(freq, startTime, duration, type, volume, targetGain) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(targetGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  _playNoiseHit(startTime, duration, filterFreq, volume, targetGain) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(targetGain);

    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  playJump() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.14);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playStomp() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;

    // Punchy low drop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.14);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);

    // Pop overtone
    this._playTone(580, t + 0.03, 0.08, 'square', 0.16, this.sfxGain);
  }

  playCoin() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    this._playTone(987.77, t, 0.07, 'square', 0.16, this.sfxGain);
    this._playTone(1318.51, t + 0.07, 0.18, 'square', 0.18, this.sfxGain);
  }

  playCheckpoint() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    this._playTone(523.25, t, 0.08, 'square', 0.15, this.sfxGain);
    this._playTone(659.25, t + 0.08, 0.08, 'square', 0.15, this.sfxGain);
    this._playTone(783.99, t + 0.16, 0.18, 'square', 0.18, this.sfxGain);
  }

  playHurt() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.linearRampToValueAtTime(85, t + 0.22);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);

    this._playNoiseHit(t, 0.15, 700, 0.22, this.sfxGain);
  }

  playVictory() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    const notes = [
      { f: 523.25, d: 0.10, off: 0.00 },
      { f: 659.25, d: 0.10, off: 0.11 },
      { f: 783.99, d: 0.10, off: 0.22 },
      { f: 1046.50, d: 0.20, off: 0.33 },
      { f: 783.99, d: 0.10, off: 0.55 },
      { f: 1046.50, d: 0.45, off: 0.67 }
    ];
    for (const n of notes) {
      this._playTone(n.f, t + n.off, n.d, 'square', 0.22, this.sfxGain);
    }
  }

  playGameOver() {
    if (!this.init()) return;
    const t = this.ctx.currentTime;
    const notes = [
      { f: 392.00, d: 0.16, off: 0.00 },
      { f: 369.99, d: 0.16, off: 0.18 },
      { f: 349.23, d: 0.16, off: 0.36 },
      { f: 329.63, d: 0.45, off: 0.54 }
    ];
    for (const n of notes) {
      this._playTone(n.f, t + n.off, n.d, 'sawtooth', 0.2, this.sfxGain);
    }
  }
}

window.DanyAudio = new ChiptuneAudio();
