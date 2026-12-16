export class SoundManager {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.bgmTimer = null;
    this.noteIndex = 0;

    // Giai điệu Giáng Sinh nhẹ nhàng (Jingle Bells)
    this.melody = [
      { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.5 },
      { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.5 },
      { f: 659.25, d: 0.25 }, { f: 783.99, d: 0.25 }, { f: 523.25, d: 0.35 }, { f: 587.33, d: 0.15 },
      { f: 659.25, d: 0.75 },
      { f: 698.46, d: 0.25 }, { f: 698.46, d: 0.25 }, { f: 698.46, d: 0.35 }, { f: 698.46, d: 0.15 },
      { f: 698.46, d: 0.25 }, { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.25 }, { f: 659.25, d: 0.25 },
      { f: 587.33, d: 0.25 }, { f: 587.33, d: 0.25 }, { f: 659.25, d: 0.25 }, { f: 587.33, d: 0.25 },
      { f: 783.99, d: 0.75 }
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
    return this.isMuted;
  }

  playTone(freq, duration = 0.2, type = 'sine', volume = 0.08) {
    if (this.isMuted) return;
    this.ensureContext();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  startBGM() {
    if (this.isMuted || this.bgmTimer) return;
    this.ensureContext();
    const step = () => {
      if (this.isMuted) return;
      const item = this.melody[this.noteIndex % this.melody.length];
      this.playTone(item.f, item.d * 0.9, 'triangle', 0.045);
      this.noteIndex++;
      this.bgmTimer = setTimeout(step, item.d * 1000);
    };
    step();
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playJump() {
    this.playTone(260, 0.14, 'sine', 0.09);
    setTimeout(() => this.playTone(420, 0.16, 'sine', 0.09), 60);
  }

  playRoll() {
    this.playTone(190, 0.18, 'sawtooth', 0.07);
    setTimeout(() => this.playTone(310, 0.22, 'sine', 0.08), 80);
  }

  playPickup() {
    this.playTone(587.33, 0.12, 'sine', 0.1);
    setTimeout(() => this.playTone(880, 0.18, 'sine', 0.1), 90);
  }

  playQuestComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, 'triangle', 0.11), idx * 110);
    });
  }

  playHurt() {
    this.playTone(150, 0.25, 'sawtooth', 0.12);
    setTimeout(() => this.playTone(105, 0.3, 'square', 0.1), 100);
  }

  playUnlock() {
    const notes = [659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, 'sine', 0.12), idx * 130);
    });
  }
}