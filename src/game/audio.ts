import type { EraTheme } from './types';

export type MusicMode = 'normal' | 'boss' | 'special';

interface EraScore {
  stepMs: number;
  // 8-note scale (Hz)
  scale: number[];
  // 32-step melody indices (-1 = rest)
  melody: number[];
  // 32-step PSG arpeggio / counter-melody indices (-1 = rest)
  psg: number[];
  // 32-step bass indices (-1 = rest)
  bass: number[];
  // 4-bar chord progressions (indices into scale)
  chords: [number, number, number][];
}

const ERA_SCORES: Record<EraTheme, EraScore> = {
  'movie-aftermath': {
    // Upbeat bright Green Hill / Movie 3 hero rock in C Major / A Minor
    stepMs: 122,
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    melody: [
      4, -1, 6, 7, 8, -1, 7, 6,
      4, -1, 3, 4, 6, -1, -1, -1,
      5, -1, 7, 8, 9, -1, 8, 7,
      6, 4, 3, 2, 4, -1, -1, -1,
    ],
    psg: [
      0, 2, 4, 6, 4, 2, 0, 4,
      1, 3, 5, 7, 5, 3, 1, 5,
      2, 4, 6, 8, 6, 4, 2, 6,
      3, 5, 7, 9, 7, 5, 3, 2,
    ],
    bass: [
      0, 0, -1, 0, 4, -1, 0, -1,
      1, 1, -1, 1, 5, -1, 1, -1,
      2, 2, -1, 2, 6, -1, 2, -1,
      3, 3, 4, 5, 6, -1, 3, -1,
    ],
    chords: [
      [0, 2, 3], // C / G
      [1, 3, 5], // Dm7 / G
      [2, 4, 6], // Em / Am
      [3, 5, 7], // G / D
    ],
  },
  'frontiers-starfall': {
    // Lush cyber-rock Starfall Islands groove in D Dorian / Major lift
    stepMs: 126,
    scale: [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    melody: [
      7, -1, 6, 4, 3, -1, 4, 6,
      7, -1, 8, 7, 4, -1, -1, -1,
      6, -1, 7, 8, 9, -1, 8, 6,
      7, 6, 4, 3, 4, -1, -1, -1,
    ],
    psg: [
      0, 4, 7, 4, 0, 4, 7, 8,
      2, 4, 6, 4, 2, 4, 6, 7,
      1, 3, 6, 3, 1, 3, 6, 8,
      3, 5, 7, 9, 7, 5, 3, 4,
    ],
    bass: [
      0, -1, 0, 4, 0, -1, 0, 3,
      2, -1, 2, 6, 2, -1, 2, 4,
      1, -1, 1, 5, 1, -1, 1, 3,
      3, -1, 3, 4, 5, -1, 3, -1,
    ],
    chords: [
      [0, 2, 4],
      [2, 4, 6],
      [1, 3, 6],
      [3, 5, 7],
    ],
  },
  'shadow-ark': {
    // Driving Shadow / ARK industrial synth-rock in A Minor
    stepMs: 114,
    scale: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
    melody: [
      7, -1, 6, 4, 5, -1, 4, 2,
      0, -1, 2, 4, 6, -1, 4, -1,
      7, 7, 8, 9, 7, -1, 6, 4,
      5, 4, 2, 1, 0, -1, -1, -1,
    ],
    psg: [
      0, 2, 4, 7, 4, 2, 0, 4,
      0, 2, 5, 7, 5, 2, 0, 5,
      1, 3, 6, 8, 6, 3, 1, 6,
      0, 4, 7, 9, 7, 4, 2, 1,
    ],
    bass: [
      0, 0, 0, -1, 0, 0, 4, -1,
      5, 5, 5, -1, 6, 6, 6, -1,
      3, 3, 3, -1, 4, 4, 4, -1,
      5, 5, 6, 6, 7, -1, 4, -1,
    ],
    chords: [
      [0, 2, 4],
      [5, 7, 9],
      [3, 5, 7],
      [4, 6, 8],
    ],
  },
  'chronos-2026': {
    // High-energy 2026 Finale cosmic synthwave anthem in E Minor / G Major
    stepMs: 112,
    scale: [246.94, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
    melody: [
      6, -1, 7, 8, 9, -1, 8, 7,
      6, -1, 4, 5, 6, -1, -1, -1,
      8, 8, 9, 8, 7, -1, 6, 4,
      5, 6, 7, 8, 9, -1, -1, -1,
    ],
    psg: [
      2, 4, 6, 8, 6, 4, 2, 6,
      1, 4, 7, 9, 7, 4, 1, 7,
      0, 3, 6, 8, 6, 3, 0, 6,
      2, 5, 7, 9, 8, 7, 5, 4,
    ],
    bass: [
      2, 2, -1, 2, 6, -1, 2, -1,
      1, 1, -1, 1, 5, -1, 1, -1,
      0, 0, -1, 0, 4, -1, 0, -1,
      4, 4, 5, 5, 6, -1, 7, -1,
    ],
    chords: [
      [2, 4, 6],
      [1, 4, 7],
      [0, 3, 6],
      [4, 6, 8],
    ],
  },
};

const BOSS_SCORE: EraScore = {
  stepMs: 102,
  scale: [220.0, 233.08, 261.63, 293.66, 329.63, 349.23, 415.3, 440.0, 523.25, 659.25],
  melody: [
    7, 7, 6, 7, 8, -1, 6, 4,
    5, 4, 3, 2, 1, -1, 4, -1,
    7, 8, 9, 8, 7, 6, 5, 4,
    6, -1, 7, -1, 8, -1, 9, -1,
  ],
  psg: [
    0, 4, 7, 4, 0, 4, 7, 8,
    1, 5, 7, 5, 1, 5, 7, 8,
    0, 3, 6, 9, 6, 3, 0, 6,
    2, 4, 7, 9, 8, 7, 6, 4,
  ],
  bass: [
    0, 0, 0, 0, 0, 0, 4, 4,
    1, 1, 1, 1, 5, 5, 4, 4,
    0, 0, 2, 2, 3, 3, 4, 4,
    5, 5, 6, 6, 7, 7, 4, -1,
  ],
  chords: [
    [0, 2, 4],
    [1, 3, 5],
    [0, 4, 6],
    [2, 5, 7],
  ],
};

const SPECIAL_SCORE: EraScore = {
  stepMs: 108,
  scale: [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
  melody: [
    4, 6, 8, -1, 7, 6, 4, 6,
    8, 9, 8, 7, 6, -1, -1, -1,
    5, 7, 9, -1, 8, 7, 5, 7,
    9, 8, 7, 6, 8, -1, -1, -1,
  ],
  psg: [
    0, 2, 4, 6, 8, 6, 4, 2,
    1, 3, 5, 7, 9, 7, 5, 3,
    2, 4, 6, 8, 9, 8, 6, 4,
    3, 5, 7, 9, 8, 7, 5, 3,
  ],
  bass: [
    0, 4, 0, 4, 0, 4, 6, 4,
    1, 5, 1, 5, 1, 5, 7, 5,
    2, 6, 2, 6, 2, 6, 8, 6,
    3, 7, 3, 7, 4, 8, 3, 7,
  ],
  chords: [
    [0, 2, 4],
    [1, 3, 5],
    [2, 4, 6],
    [3, 5, 7],
  ],
};

class DreamAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeEra: EraTheme = 'movie-aftermath';
  private activeMode: MusicMode = 'normal';
  private musicPlaying = false;
  private lastGrindTickMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.62;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.92;

      this.musicBus.connect(comp);
      this.sfxBus.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for snare, hi-hats, air-dash, and explosions
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startMusic(era: EraTheme, mode: MusicMode = 'normal'): void {
    this.activeEra = era;
    this.activeMode = mode;
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;
    const score = this.getActiveScore();
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.musicBus) return;
      this.playMusicStep();
    }, score.stepMs);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public switchEraMusic(era: EraTheme, mode?: MusicMode): void {
    const nextMode = mode ?? this.activeMode;
    if (this.activeEra === era && this.activeMode === nextMode && this.musicPlaying) {
      return;
    }
    this.activeEra = era;
    this.activeMode = nextMode;
    if (this.musicPlaying) {
      this.stopMusic();
      this.startMusic(era, nextMode);
    }
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.activeMode === mode) return;
    this.activeMode = mode;
    if (this.musicPlaying) {
      this.stopMusic();
      this.startMusic(this.activeEra, mode);
    }
  }

  private getActiveScore(): EraScore {
    if (this.activeMode === 'boss') return BOSS_SCORE;
    if (this.activeMode === 'special') return SPECIAL_SCORE;
    return ERA_SCORES[this.activeEra];
  }

  private playMusicStep(): void {
    const ctx = this.ctx;
    const out = this.musicBus;
    if (!ctx || !out) return;

    const now = ctx.currentTime;
    const score = this.getActiveScore();
    const step = this.musicStep % 32;
    const stepDur = score.stepMs / 1000;
    this.musicStep++;

    // 1. CHORD PAD / SYNTH BRASS STAB (on bar starts & rhythmic syncopation)
    if (step % 8 === 0 || step % 8 === 6) {
      const chordIdx = Math.floor(step / 8) % score.chords.length;
      const chordNotes = score.chords[chordIdx];
      const dur = step % 8 === 0 ? stepDur * 5.2 : stepDur * 1.8;
      const vol = step % 8 === 0 ? 0.045 : 0.032;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + dur);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.001, now);
      padGain.gain.linearRampToValueAtTime(vol, now + 0.015);
      padGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      filter.connect(padGain);
      padGain.connect(out);

      for (const noteIdx of chordNotes) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(score.scale[noteIdx % score.scale.length] * 0.5, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    }

    // 2. FM SLAP BASS (driving octave Sonic bassline)
    const bassIdx = score.bass[step];
    if (bassIdx >= 0) {
      const bassFreq = score.scale[bassIdx % score.scale.length] * 0.25;
      const octaveBoost = step % 4 === 2 ? 2 : 1;
      const freq = bassFreq * octaveBoost;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 3.2;
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + stepDur * 0.9);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.95);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + stepDur);
      osc2.stop(now + stepDur);
    }

    // 3. PSG CHANNEL (Crisp Genesis SN76489-style square arpeggio / counter-melody)
    const psgIdx = score.psg[step];
    if (psgIdx >= 0) {
      const psgFreq = score.scale[psgIdx % score.scale.length] * (step % 2 === 0 ? 1 : 2);
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(psgFreq, now);

      const psgFilter = ctx.createBiquadFilter();
      psgFilter.type = 'bandpass';
      psgFilter.frequency.setValueAtTime(Math.min(4200, psgFreq * 2.2), now);
      psgFilter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.036, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.72);

      osc.connect(psgFilter);
      psgFilter.connect(gain);
      gain.connect(out);

      osc.start(now);
      osc.stop(now + stepDur * 0.75);
    }

    // 4. LEAD MELODY (Detuned dual-oscillator Sonic synth lead with sustain)
    const melIdx = score.melody[step];
    if (melIdx >= 0) {
      // Hold longer if next step is a rest
      let holdSteps = 1;
      for (let k = 1; k <= 3; k++) {
        if (score.melody[(step + k) % 32] === -1) holdSteps++;
        else break;
      }
      const melDur = stepDur * holdSteps * 0.92;
      const melFreq = score.scale[melIdx % score.scale.length];

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(melFreq, now);
      oscB.frequency.setValueAtTime(melFreq * 1.004, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 2.0;
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + melDur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + melDur);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + melDur + 0.02);
      oscB.stop(now + melDur + 0.02);
    }

    // 5. DRUMS & PERCUSSION KIT (Kick, Snare, Hi-Hat, Turnaround Fills)
    const isKick = step % 8 === 0 || step % 8 === 3 || (step >= 28 && step % 2 === 0);
    const isSnare = step % 8 === 4 || (step === 30 || step === 31);

    if (isKick) {
      const kickOsc = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(155, now);
      kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.095);
      kickGain.gain.setValueAtTime(0.24, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      kickOsc.connect(kickGain);
      kickGain.connect(out);
      kickOsc.start(now);
      kickOsc.stop(now + 0.12);
    }

    if (isSnare && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850;
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.1);

      // Snare body tone
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, now);
      body.frequency.exponentialRampToValueAtTime(125, now + 0.06);
      bodyGain.gain.setValueAtTime(0.1, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      body.connect(bodyGain);
      bodyGain.connect(out);
      body.start(now);
      body.stop(now + 0.07);
    }

    // Hi-Hat (16th ticks with open-hat on off-beats)
    if (this.noiseBuffer) {
      const openHat = step % 8 === 2 || step % 8 === 6;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = openHat ? 6200 : 8200;
      const gain = ctx.createGain();
      const dur = openHat ? 0.085 : 0.03;
      gain.gain.setValueAtTime(openHat ? 0.055 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + dur + 0.01);
    }

    // Crash accent at bar 1
    if (step === 0 && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 5000;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.4);
    }
  }

  private getSfxTarget(): { ctx: AudioContext; out: GainNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.muted) return null;
    return { ctx, out: this.sfxBus };
  }

  public playRing(combo = 0): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo * 30, 320);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(987.77 + pitchBoost, now);
    osc1.frequency.setValueAtTime(1318.51 + pitchBoost, now + 0.052);
    osc2.frequency.setValueAtTime(1975.53 + pitchBoost, now + 0.052);

    gain.gain.setValueAtTime(0.19, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(out);
    osc1.start(now);
    osc2.start(now + 0.052);
    osc1.stop(now + 0.26);
    osc2.stop(now + 0.26);
  }

  public playDreamOrb(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      gain.gain.setValueAtTime(0.17, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.29);
    });
  }

  public playPinkOrb(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [659.25, 830.61, 987.77, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.21, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.36);
    });
  }

  public playKissChime(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.18, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.42);
    });
  }

  public playBarrierBreak(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 1046.5, 1396.91];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      gain.gain.setValueAtTime(0.11, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.25);
    });
  }

  public playBigRingWarp(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      gain.gain.setValueAtTime(0.2, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.35);
    });
  }

  public playEmeraldFanfare(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.22, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.46);
    });
  }

  public playSuperTransform(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.42);
    osc2.frequency.setValueAtTime(330, now);
    osc2.frequency.exponentialRampToValueAtTime(1760, now + 0.42);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.49);
    osc2.stop(now + 0.49);
  }

  public playJump(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.13);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playAirDash(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(3600, now + 0.16);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.16, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      src.start(now);
      src.stop(now + 0.19);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLockOn(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.setValueAtTime(1560, now + 0.032);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playHomingDash(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playBoost(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.18);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playRailGrindTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastGrindTickMs < 130) return;
    this.lastGrindTickMs = nowMs;

    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 4200 + Math.random() * 1400;
      filter.Q.value = 3.5;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + 0.06);
    }
  }

  public playSkid(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1350, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playSpring(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.18);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playEnemyPop(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playBossHit(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.24);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.27);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.2, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      src.start(now);
      src.stop(now + 0.19);
    }
  }

  public playBossDefeat(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [0, 0.12, 0.25].forEach((delay) => {
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 950;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.24, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.28);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        src.start(now + delay);
        src.stop(now + delay + 0.3);
      }
    });

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + 0.28 + idx * 0.065);
      gain.gain.setValueAtTime(0.11, now + 0.28 + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + idx * 0.065 + 0.3);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + 0.28 + idx * 0.065);
      osc.stop(now + 0.28 + idx * 0.065 + 0.32);
    });
  }

  public playComboMilestone(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [783.99, 987.77, 1318.51];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      gain.gain.setValueAtTime(0.14, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.18);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.19);
    });
  }

  public playHazardBump(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(75, now + 0.18);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playRingLoss(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1450 - i * 115, now + i * 0.032);
      gain.gain.setValueAtTime(0.13, now + i * 0.032);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.032 + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + i * 0.032);
      osc.stop(now + i * 0.032 + 0.17);
    }
  }

  public playStageClear(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.56];
    fanfare.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      gain.gain.setValueAtTime(0.2, now + times[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, now + times[i] + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.36);
    });
  }

  public playUiSelect(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playUiConfirm(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(659.25, now);
    osc.frequency.setValueAtTime(987.77, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCutsceneBlip(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.setValueAtTime(980, now + 0.03);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playItemBoxBreak(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [440, 587.33, 880, 1174.66];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + idx * 0.035);
      gain.gain.setValueAtTime(0.09, now + idx * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.17);
    });
  }

  public playShieldBlock(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.22);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playAchievement(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.18, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.35);
    });
  }

  public playCheatToggle(): void {
    const audio = this.getSfxTarget();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(1046.5, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const dreamAudio = new DreamAudioEngine();
