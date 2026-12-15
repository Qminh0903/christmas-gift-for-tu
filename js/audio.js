// js/audio.js
// Hệ thống âm thanh Giáng Sinh & hiệu ứng tương tác bằng Web Audio API

class ChristmasAudio {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.isPlayingBgm = false;
    this.bgmTimer = null;
    this.noteIndex = 0;

    // Giai điệu hộp nhạc Giáng Sinh nhẹ nhàng
    this.melody = [
      { f: 261.63, d: 0.45 }, // C4
      { f: 349.23, d: 0.45 }, // F4
      { f: 349.23, d: 0.22 }, // F4
      { f: 392.00, d: 0.22 }, // G4
      { f: 349.23, d: 0.22 }, // F4
      { f: 329.63, d: 0.22 }, // E4
      { f: 293.66, d: 0.45 }, // D4
      { f: 293.66, d: 0.45 }, // D4

      { f: 293.66, d: 0.45 }, // D4
      { f: 392.00, d: 0.45 }, // G4
      { f: 392.00, d: 0.22 }, // G4
      { f: 440.00, d: 0.22 }, // A4
      { f: 392.00, d: 0.22 }, // G4
      { f: 349.23, d: 0.22 }, // F4
      { f: 329.63, d: 0.45 }, // E4
      { f: 261.63, d: 0.45 }, // C4

      { f: 261.63, d: 0.45 }, // C4
      { f: 440.00, d: 0.45 }, // A4
      { f: 440.00, d: 0.22 }, // A4
      { f: 466.16, d: 0.22 }, // Bb4
      { f: 440.00, d: 0.22 }, // A4
      { f: 392.00, d: 0.22 }, // G4
      { f: 349.23, d: 0.45 }, // F4
      { f: 293.66, d: 0.45 }, // D4

      { f: 261.63, d: 0.22 }, // C4
      { f: 261.63, d: 0.22 }, // C4
      { f: 293.66, d: 0.45 }, // D4
      { f: 392.00, d: 0.45 }, // G4
      { f: 329.63, d: 0.45 }, // E4
      { f: 349.23, d: 0.90 }, // F4
      { f: 0, d: 0.45 }
    ];
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startBgm() {
    this.init();
    if (this.isPlayingBgm) return;
    this.isPlayingBgm = true;
    this.scheduleNextNote();
  }

  stopBgm() {
    this.isPlayingBgm = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return !this.isMuted;
  }

  scheduleNextNote() {
    if (!this.isPlayingBgm) return;

    const note = this.melody[this.noteIndex];
    if (!this.isMuted && note.f > 0) {
      this.playMusicBoxTone(note.f, note.d * 1.35, 0.055);
    }

    this.noteIndex = (this.noteIndex + 1) % this.melody.length;
    this.bgmTimer = setTimeout(() => {
      this.scheduleNextNote();
    }, note.d * 1000);
  }

  playMusicBoxTone(freq, duration, volume = 0.06) {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(volume * 0.25, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.05);
    harmonic.stop(now + duration + 0.05);
  }

  playJump() {
    this.init();
    if (this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.18);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playQuestAccept() {
    this.init();
    if (this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playMusicBoxTone(f, 0.4, 0.09), idx * 90);
    });
  }

  playGiftCollect() {
    this.init();
    if (this.isMuted) return;
    const notes = [659.25, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playMusicBoxTone(f, 0.35, 0.09), idx * 75);
    });
  }

  playVictoryKey() {
    this.init();
    if (this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playMusicBoxTone(f, 0.55, 0.11), idx * 110);
    });
  }

  playChestUnlock() {
    this.init();
    if (this.isMuted) return;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playMusicBoxTone(f, 0.9, 0.1), idx * 105);
    });
  }
}

export const soundFX = new ChristmasAudio();