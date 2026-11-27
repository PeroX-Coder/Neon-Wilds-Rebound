import { GameSettings, WorldId } from '../types';

/**
 * Procedural Web Audio synthesizer with voice pooling and per-world musical moods.
 * Zero external audio asset URLs (zero 404s).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private currentWorld: WorldId = 'cloudbreak';
  private musicStep = 0;
  private activeSfxVoices = 0;
  private readonly maxSfxVoices = 10;
  private settings: GameSettings;
  private isPlayingMusic = false;

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.32, now, 0.05);
  }

  unlockAndStartMusic(worldId: WorldId): void {
    this.currentWorld = worldId;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.isPlayingMusic) {
      this.isPlayingMusic = true;
      this.scheduleNextMusicNote();
    }
  }

  setWorld(worldId: WorldId): void {
    this.currentWorld = worldId;
  }

  pauseMusic(paused: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const target = paused ? 0.04 : this.settings.musicVolume * 0.32;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  private scheduleNextMusicNote(): void {
    if (!this.isPlayingMusic) return;
    const scales: Record<WorldId, number[]> = {
      cloudbreak: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25], // Warm C major pentatonic
      prism: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46], // Lush D Dorian/minor pentatonic
      chromatic: [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // Synthwave B minor
      abyss: [220.0, 261.63, 311.13, 329.63, 392.0, 466.16, 523.25], // Ethereal crystal harmonic
    };
    const tempos: Record<WorldId, number> = {
      cloudbreak: 560,
      prism: 500,
      chromatic: 340,
      abyss: 680,
    };

    if (this.ctx && this.musicGain && !this.settings.muted && this.ctx.state === 'running') {
      const scale = scales[this.currentWorld];
      const note = scale[(this.musicStep * 3 + (this.musicStep % 2)) % scale.length];
      const padBase = scale[0] * 0.5;
      const now = this.ctx.currentTime;

      // Soft melodic chime
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.currentWorld === 'chromatic' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.9);

      // Warm bass/pad every 4 steps
      if (this.musicStep % 4 === 0) {
        const pad = this.ctx.createOscillator();
        const padGain = this.ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(padBase, now);
        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(0.18, now + 0.35);
        padGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        pad.connect(padGain);
        padGain.connect(this.musicGain);
        pad.start(now);
        pad.stop(now + 2.2);
      }
      this.musicStep += 1;
    }

    this.ambientTimer = window.setTimeout(() => {
      this.scheduleNextMusicNote();
    }, tempos[this.currentWorld]);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0,
  ): void {
    if (this.settings.muted || this.activeSfxVoices >= this.maxSfxVoices) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    this.activeSfxVoices += 1;
    const now = ctx.currentTime + delay;
    const pitchJitter = 0.94 + Math.random() * 0.12;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart * pitchJitter), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * pitchJitter), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
    osc.onended = () => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
  }

  playJump(doubleJump = false): void {
    if (doubleJump) {
      this.playTone(420, 780, 0.18, 'triangle', 0.22);
      this.playTone(620, 980, 0.16, 'sine', 0.16, 0.04);
    } else {
      this.playTone(240, 490, 0.15, 'triangle', 0.22);
    }
  }

  playLand(heavy = false): void {
    this.playTone(heavy ? 150 : 190, 65, heavy ? 0.18 : 0.1, 'sine', heavy ? 0.28 : 0.15);
  }

  playBounce(): void {
    this.playTone(220, 880, 0.28, 'sine', 0.28);
  }

  playCollectShard(): void {
    this.playTone(660, 990, 0.14, 'sine', 0.24);
    this.playTone(990, 1320, 0.18, 'triangle', 0.18, 0.05);
  }

  playCollectPrism(): void {
    this.playTone(523.25, 1046.5, 0.24, 'triangle', 0.26);
    this.playTone(783.99, 1567.98, 0.28, 'sine', 0.22, 0.07);
  }

  playCheckpoint(): void {
    this.playTone(440, 554.37, 0.22, 'triangle', 0.22);
    this.playTone(554.37, 659.25, 0.26, 'sine', 0.22, 0.08);
    this.playTone(659.25, 880, 0.35, 'sine', 0.24, 0.16);
  }

  playAbility(ability: 'pulse' | 'gravity' | 'dash' | 'timeBubble' | 'bridge'): void {
    switch (ability) {
      case 'pulse':
        this.playTone(520, 180, 0.32, 'sawtooth', 0.16);
        this.playTone(760, 1140, 0.25, 'sine', 0.2, 0.05);
        break;
      case 'gravity':
        this.playTone(260, 620, 0.35, 'sine', 0.24);
        this.playTone(520, 260, 0.35, 'triangle', 0.16, 0.08);
        break;
      case 'dash':
        this.playTone(780, 320, 0.2, 'sawtooth', 0.18);
        break;
      case 'timeBubble':
        this.playTone(640, 210, 0.45, 'sine', 0.22);
        break;
      case 'bridge':
        this.playTone(340, 680, 0.24, 'triangle', 0.22);
        break;
    }
  }

  playHoverboardToggle(mounted: boolean): void {
    if (mounted) {
      this.playTone(180, 440, 0.22, 'triangle', 0.22);
    } else {
      this.playTone(380, 160, 0.18, 'triangle', 0.18);
    }
  }

  playTrickLand(): void {
    this.playTone(523.25, 783.99, 0.16, 'triangle', 0.24);
    this.playTone(783.99, 1046.5, 0.24, 'sine', 0.24, 0.07);
  }

  playMissionComplete(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, f * 1.02, 0.28, 'triangle', 0.24, idx * 0.08);
    });
  }

  dispose(): void {
    this.isPlayingMusic = false;
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
