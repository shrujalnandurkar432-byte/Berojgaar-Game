import {
  getBrowserMoodAdjustment,
  getLocaleSpeechLanguage,
  VOICE_PROFILES,
  type AnySpeakerId,
  type VoiceContext,
} from './characterIdentity';
import type { AudioSettings, Locale, LocationId, Mood, Weather } from './types';

export interface SpeechStatus {
  speaking: boolean;
  loading: boolean;
  speaker: AnySpeakerId | null;
  profileId?: string;
  provider: 'gemini' | 'browser' | 'idle' | 'error';
  voiceName?: string;
  error?: string;
}

type SpeechListener = (status: SpeechStatus) => void;

export type SfxKind =
  | 'click'
  | 'step'
  | 'door'
  | 'reward'
  | 'bat'
  | 'miss'
  | 'serve'
  | 'pickup'
  | 'place'
  | 'water_pour'
  | 'milk_pour'
  | 'jar_open'
  | 'spoon_scoop'
  | 'spoon_stir'
  | 'stove_click'
  | 'boil_tick'
  | 'strain_pour'
  | 'cup_clink'
  | 'wire_snap'
  | 'usb_plug'
  | 'compile_ok'
  | 'compile_err'
  | 'led_beep'
  | 'sweep'
  | 'eat_bite'
  | 'coin_pay'
  | 'ticket_punch';

// Real hybrid audio engine:
// - Server-side Gemini 3.8 Flash Lite TTS (WAV) for distinct voiced dialogue in all 4 locales
// - Honest browser Web Speech fallback with per-character tuning if server key/network unavailable
// - Procedural Web Audio music, Mumbai ambience, train clatter, harmonium bhajan & tactile foley SFX
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private duckGain: GainNode | null = null;

  private started = false;
  private currentLocation: LocationId = 'home';
  private currentWeather: Weather = 'sunny';
  private bhajanActive = false;
  private settings: AudioSettings = {
    music: 0.36,
    ambience: 0.55,
    dialogue: 0.9,
    sfx: 0.72,
    muted: false,
    ttsEnabled: true,
  };

  private ambTimer: number | null = null;
  private musicTimer: number | null = null;
  private bhajanTimer: number | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private droneNodes: { osc: OscillatorNode; gain: GainNode }[] = [];
  private droneMaster: GainNode | null = null;
  private stepIdx = 0;
  private bhajanIdx = 0;
  private bhajanBeatCount = 0;

  // Voice playback state
  private activeAudio: HTMLAudioElement | null = null;
  private activeAbort: AbortController | null = null;
  private audioUrlCache = new Map<string, string>();
  private speechListeners = new Set<SpeechListener>();
  private speechSeq = 0;
  private speechStatus: SpeechStatus = {
    speaking: false,
    loading: false,
    speaker: null,
    provider: 'idle',
  };
  private serverTtsConfigured: boolean | null = null;

  public subscribeSpeech(listener: SpeechListener): () => void {
    this.speechListeners.add(listener);
    listener(this.speechStatus);
    return () => this.speechListeners.delete(listener);
  }

  public getSpeechStatus(): SpeechStatus {
    return this.speechStatus;
  }

  private setSpeechStatus(next: SpeechStatus): void {
    this.speechStatus = next;
    this.speechListeners.forEach((fn) => fn(next));
  }

  public async checkServerTts(): Promise<{ configured: boolean; model?: string }> {
    try {
      const res = await fetch('/api/tts/status');
      if (!res.ok) {
        this.serverTtsConfigured = false;
        return { configured: false };
      }
      const data = (await res.json()) as { configured: boolean; model?: string };
      this.serverTtsConfigured = Boolean(data.configured);
      return data;
    } catch {
      this.serverTtsConfigured = false;
      return { configured: false };
    }
  }

  public isServerTtsConfigured(): boolean | null {
    return this.serverTtsConfigured;
  }

  public unlock(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.duckGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.duckGain);
      this.ambGain.connect(this.duckGain);
      this.duckGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applySettings(this.settings);
      this.startNoiseBed();
      this.startTanpuraDrone();
      this.startSchedulers();
      this.started = true;
    } catch {
      // Gracefully ignore in restricted environments
    }
  }

  public applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (this.activeAudio) {
      this.activeAudio.volume = settings.muted ? 0 : Math.max(0, Math.min(1, settings.dialogue));
    }
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.muted ? 0 : 1, now, 0.06);
    this.musicGain.gain.setTargetAtTime(settings.music * 0.42, now, 0.08);
    this.ambGain.gain.setTargetAtTime(settings.ambience * 0.5, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(settings.sfx * 0.78, now, 0.05);
  }

  public setDucking(ducked: boolean): void {
    if (!this.ctx || !this.duckGain) return;
    this.duckGain.gain.setTargetAtTime(ducked ? 0.25 : 1.0, this.ctx.currentTime, 0.14);
  }

  public setContext(location: LocationId, weather: Weather, bhajanActive: boolean): void {
    this.currentLocation = location;
    this.currentWeather = weather;
    this.bhajanActive = bhajanActive;
    this.tuneNoiseBed();
    this.updateTanpuraDrone();
  }

  public getDebugAudioState(): {
    started: boolean;
    ctxState: string;
    location: LocationId;
    bhajanActive: boolean;
    bhajanBeatCount: number;
    tanpuraActive: boolean;
  } {
    return {
      started: this.started,
      ctxState: this.ctx?.state ?? 'none',
      location: this.currentLocation,
      bhajanActive: this.bhajanActive,
      bhajanBeatCount: this.bhajanBeatCount,
      tanpuraActive: Boolean(this.currentLocation === 'train' && this.bhajanActive && this.droneMaster),
    };
  }

  private startNoiseBed(): void {
    if (!this.ctx || !this.ambGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.2;
    }

    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = buffer;
    this.noiseNode.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'lowpass';
    this.noiseFilter.frequency.value = 380;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.08;

    this.noiseNode.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.ambGain);
    this.noiseNode.start();
    this.tuneNoiseBed();
  }

  private tuneNoiseBed(): void {
    if (!this.ctx || !this.noiseFilter || !this.noiseGain) return;
    const now = this.ctx.currentTime;
    let freq = 380;
    let level = 0.06;

    if (this.currentWeather === 'rain') {
      freq = 1650;
      level = 0.2;
    } else if (this.currentLocation === 'train') {
      freq = 660;
      level = 0.22;
    } else if (this.currentLocation === 'marine') {
      freq = 500;
      level = 0.16;
    } else if (this.currentLocation === 'station') {
      freq = 820;
      level = 0.14;
    } else if (this.currentLocation === 'street') {
      freq = 760;
      level = 0.12;
    } else {
      freq = 240;
      level = 0.07;
    }
    this.noiseFilter.frequency.setTargetAtTime(freq, now, 0.25);
    this.noiseGain.gain.setTargetAtTime(level, now, 0.25);
  }

  private startTanpuraDrone(): void {
    if (!this.ctx || !this.ambGain || this.droneMaster) return;
    const master = this.ctx.createGain();
    master.gain.value = 0.0001;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    master.connect(lp);
    lp.connect(this.ambGain);
    this.droneMaster = master;

    // Warm Sa-Pa-Sa drone in D (D3, A3, D4 with slight organic chorus detune)
    const freqs = [146.83, 147.2, 220.0, 293.66];
    const gains = [0.055, 0.04, 0.038, 0.022];
    this.droneNodes = freqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      g.gain.value = gains[idx];
      osc.connect(g);
      g.connect(master);
      osc.start();
      return { osc, gain: g };
    });
    this.updateTanpuraDrone();
  }

  private updateTanpuraDrone(): void {
    if (!this.ctx || !this.droneMaster) return;
    const active = this.currentLocation === 'train' && this.bhajanActive && !this.settings.muted;
    this.droneMaster.gain.setTargetAtTime(active ? 0.85 : 0.0001, this.ctx.currentTime, 0.35);
  }

  private startSchedulers(): void {
    this.ambTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted) return;
      if (this.currentLocation === 'train') {
        this.playTrainClack();
      } else if (this.currentLocation === 'home' && Math.random() < 0.07) {
        this.playCookerWhistle();
      } else if (this.currentLocation === 'street' && Math.random() < 0.14) {
        this.playSoftHorn();
      } else if (this.currentLocation === 'station' && Math.random() < 0.08) {
        this.playStationChime();
      }
    }, 620);

    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted || !this.musicGain) return;
      if (this.bhajanActive && this.currentLocation === 'train') return;
      const pattern = [0, 2, 3, 4, 2, 1, 3, 0];
      const freq = scale[pattern[this.stepIdx % pattern.length]];
      this.stepIdx++;
      this.playSoftPluck(freq, 1.35, 0.08, this.musicGain);
      if (this.stepIdx % 4 === 1) {
        this.playSoftPluck(freq * 0.5, 2.2, 0.06, this.musicGain);
      }
    }, 1500);

    // Original devotional raga bhajan progression (Yaman-inspired in D)
    const bhajanPhrase = [
      293.66, 329.63, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63,
      369.99, 392.0, 440.0, 587.33, 493.88, 440.0, 369.99, 293.66,
    ];
    this.bhajanTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted || !this.ambGain) return;
      if (!(this.currentLocation === 'train' && this.bhajanActive)) return;
      const step = this.bhajanIdx % bhajanPhrase.length;
      const beatInBar = step % 4;
      const f = bhajanPhrase[step];
      this.bhajanIdx++;
      this.bhajanBeatCount++;

      // Harmonium reed chord on phrase notes
      this.playHarmoniumChord(f, beatInBar === 0 ? 0.92 : 0.62);
      // Devotional vocal-formant hum on phrase swells
      if (beatInBar === 0 || beatInBar === 2) {
        this.playDevotionalHum(f, beatInBar === 0 ? 1.05 : 0.72);
      }
      // Soft tabla pulse (low bayan 'Dha' + crisp dayan 'Na'/'Tin')
      this.playTablaStroke(beatInBar === 0 || beatInBar === 2 ? 'low' : 'high');
      // Brass manjira cymbal shimmer on off-beats & downbeats
      if (beatInBar === 0 || beatInBar === 2 || beatInBar === 3) {
        this.playManjira(beatInBar === 0 ? 0.036 : 0.022);
      }
    }, 560);
  }

  private playTrainClack(): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 92 : 76, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.07);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.18, now + offset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(g);
      g.connect(this.ambGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  private playCookerWhistle(): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.linearRampToValueAtTime(1620, now + 0.35);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(g);
    g.connect(this.ambGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  private playSoftHorn(): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(390, now);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ambGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playStationChime(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((n, idx) => {
      this.playSoftPluck(n, 0.5, 0.14, this.sfxGain!, now + idx * 0.16);
    });
  }

  public playTrainHorn(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [311.13, 369.99].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 920;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.14);
      g.gain.setValueAtTime(0.085, now + 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  public playDoorChime(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playSoftPluck(880, 0.24, 0.12, this.sfxGain, now, 'sine');
    this.playSoftPluck(659.25, 0.34, 0.11, this.sfxGain, now + 0.22, 'sine');
  }

  public playStationAnnouncement(text: string, locale: Locale): void {
    this.playStationChime();
    if (
      this.settings.muted ||
      !this.settings.ttsEnabled ||
      this.speechStatus.speaking ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = getLocaleSpeechLanguage(locale).code;
      utter.rate = 0.94;
      utter.pitch = 1.02;
      utter.volume = Math.max(0.08, Math.min(0.45, this.settings.ambience * 0.6));
      window.setTimeout(() => {
        if (!this.speechStatus.speaking && !this.settings.muted) {
          window.speechSynthesis.speak(utter);
        }
      }, 460);
    } catch {
      // ignore if speech blocked in headless/restricted context
    }
  }

  private playHarmoniumChord(freq: number, dur: number): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    // Two detuned reed oscillators per voice (root + major third/fifth warmth)
    [freq, freq * 1.003, freq * 1.25].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      filter.type = 'lowpass';
      filter.frequency.value = 780;
      const peak = i === 0 ? 0.08 : i === 1 ? 0.045 : 0.042;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.085);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ambGain!);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  private playDevotionalHum(freq: number, dur: number): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const f1 = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.5, now);
    // Warm 'oo'/'aa' vocal formant band
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(480, now);
    f1.frequency.linearRampToValueAtTime(640, now + dur * 0.45);
    f1.Q.value = 2.6;
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.095, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(f1);
    f1.connect(g);
    g.connect(this.ambGain);
    osc.start(now);
    osc.stop(now + dur + 0.06);
  }

  private playTablaStroke(kind: 'low' | 'high'): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'low') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(84, now + 0.18);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    }
    osc.connect(g);
    g.connect(this.ambGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playManjira(peak = 0.03): void {
    if (!this.ctx || !this.ambGain) return;
    const now = this.ctx.currentTime;
    [3120, 4180].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? peak : peak * 0.55, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.22);
      osc.connect(g);
      g.connect(this.ambGain!);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  private playFilteredNoiseBurst(
    duration: number,
    startFreq: number,
    endFreq: number,
    peak: number,
    type: BiquadFilterType = 'bandpass',
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const bufferSize = Math.max(256, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.linearRampToValueAtTime(endFreq, now + duration);
    filter.Q.value = type === 'bandpass' ? 2.4 : 1.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playSoftPluck(
    freq: number,
    dur: number,
    peak: number,
    dest: AudioNode,
    startTime?: number,
    wave: OscillatorType = 'triangle',
  ): void {
    if (!this.ctx) return;
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  public playSfx(kind: SfxKind): void {
    if (!this.started) this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'click':
        this.playSoftPluck(540, 0.08, 0.1, this.sfxGain, now);
        break;
      case 'step':
        this.playSoftPluck(110 + Math.random() * 25, 0.05, 0.05, this.sfxGain, now);
        break;
      case 'door':
        this.playSoftPluck(190, 0.14, 0.14, this.sfxGain, now);
        this.playSoftPluck(260, 0.14, 0.1, this.sfxGain, now + 0.08);
        break;
      case 'reward':
      case 'serve':
        this.playSoftPluck(523, 0.18, 0.12, this.sfxGain, now);
        this.playSoftPluck(659, 0.2, 0.12, this.sfxGain, now + 0.08);
        this.playSoftPluck(784, 0.26, 0.12, this.sfxGain, now + 0.16);
        break;
      case 'bat':
        this.playSoftPluck(240, 0.09, 0.22, this.sfxGain, now);
        this.playSoftPluck(480, 0.07, 0.14, this.sfxGain, now + 0.02);
        break;
      case 'miss':
        this.playSoftPluck(165, 0.22, 0.14, this.sfxGain, now);
        break;
      case 'pickup':
        this.playSoftPluck(380, 0.07, 0.11, this.sfxGain, now, 'sine');
        this.playSoftPluck(520, 0.06, 0.08, this.sfxGain, now + 0.03, 'sine');
        break;
      case 'place':
        // Steel utensil / ceramic thud on counter
        this.playSoftPluck(175, 0.09, 0.18, this.sfxGain, now, 'triangle');
        this.playSoftPluck(920, 0.07, 0.06, this.sfxGain, now + 0.01, 'sine');
        break;
      case 'water_pour':
        this.playFilteredNoiseBurst(0.65, 850, 1450, 0.22, 'bandpass');
        break;
      case 'milk_pour':
        this.playFilteredNoiseBurst(0.55, 520, 820, 0.2, 'lowpass');
        break;
      case 'strain_pour':
        this.playFilteredNoiseBurst(0.6, 1100, 1700, 0.18, 'bandpass');
        this.playSoftPluck(1420, 0.08, 0.05, this.sfxGain, now + 0.22, 'sine');
        break;
      case 'jar_open':
        this.playFilteredNoiseBurst(0.18, 1200, 2200, 0.14, 'highpass');
        this.playSoftPluck(680, 0.09, 0.1, this.sfxGain, now + 0.08, 'sine');
        break;
      case 'spoon_scoop':
        this.playSoftPluck(1760, 0.09, 0.07, this.sfxGain, now, 'sine');
        this.playFilteredNoiseBurst(0.16, 1800, 2400, 0.09, 'highpass');
        break;
      case 'spoon_stir':
        this.playSoftPluck(1520 + Math.random() * 180, 0.08, 0.06, this.sfxGain, now, 'sine');
        this.playFilteredNoiseBurst(0.15, 700, 950, 0.08, 'bandpass');
        break;
      case 'stove_click':
        this.playSoftPluck(1900, 0.04, 0.18, this.sfxGain, now, 'square');
        this.playFilteredNoiseBurst(0.24, 480, 960, 0.22, 'lowpass');
        break;
      case 'boil_tick':
        this.playFilteredNoiseBurst(0.28, 1050, 1650, 0.12, 'bandpass');
        this.playSoftPluck(260 + Math.random() * 90, 0.05, 0.04, this.sfxGain, now + 0.05, 'sine');
        break;
      case 'cup_clink':
        this.playSoftPluck(2320, 0.18, 0.09, this.sfxGain, now, 'sine');
        this.playSoftPluck(2960, 0.14, 0.06, this.sfxGain, now + 0.025, 'sine');
        break;
      case 'wire_snap':
        this.playSoftPluck(980, 0.05, 0.14, this.sfxGain, now, 'square');
        this.playSoftPluck(1320, 0.04, 0.08, this.sfxGain, now + 0.02, 'triangle');
        break;
      case 'usb_plug':
        this.playSoftPluck(280, 0.06, 0.16, this.sfxGain, now, 'square');
        this.playSoftPluck(520, 0.08, 0.1, this.sfxGain, now + 0.07, 'sine');
        this.playSoftPluck(698, 0.12, 0.1, this.sfxGain, now + 0.13, 'sine');
        break;
      case 'compile_ok':
        this.playSoftPluck(587.3, 0.14, 0.12, this.sfxGain, now, 'sine');
        this.playSoftPluck(880, 0.22, 0.14, this.sfxGain, now + 0.09, 'sine');
        break;
      case 'compile_err':
        this.playSoftPluck(220, 0.16, 0.15, this.sfxGain, now, 'sawtooth');
        this.playSoftPluck(165, 0.22, 0.15, this.sfxGain, now + 0.12, 'sawtooth');
        break;
      case 'led_beep':
        this.playSoftPluck(1046, 0.1, 0.09, this.sfxGain, now, 'sine');
        break;
      case 'sweep':
        this.playFilteredNoiseBurst(0.28, 900, 2100, 0.16, 'bandpass');
        break;
      case 'eat_bite':
        this.playFilteredNoiseBurst(0.14, 650, 1200, 0.16, 'bandpass');
        this.playSoftPluck(280, 0.07, 0.07, this.sfxGain, now + 0.02, 'triangle');
        break;
      case 'coin_pay':
        this.playSoftPluck(1975, 0.18, 0.11, this.sfxGain, now, 'sine');
        this.playSoftPluck(2637, 0.22, 0.09, this.sfxGain, now + 0.06, 'sine');
        break;
      case 'ticket_punch':
        this.playSoftPluck(1400, 0.04, 0.16, this.sfxGain, now, 'square');
        this.playFilteredNoiseBurst(0.08, 1200, 2400, 0.12, 'highpass');
        break;
    }
  }

  public getAvailableVoiceLangs(): string[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices();
    const langs = new Set<string>();
    voices.forEach((v) => {
      if (v.lang.startsWith('en')) langs.add('English');
      if (v.lang.startsWith('hi')) langs.add('हिन्दी');
      if (v.lang.startsWith('mr')) langs.add('मराठी');
    });
    return Array.from(langs);
  }

  /**
   * Real audible character speech:
   * 1) Calls server-side Gemini 3.8 Flash Lite TTS (/api/tts) for distinct WAV voices across English/Hindi/Marathi/Hinglish.
   * 2) Caches generated WAV object URLs per (speaker, locale, mood, text).
   * 3) If server TTS fails or lacks a key, falls back transparently to browser Web Speech TTS (never faking!).
   */
  public async speak(
    text: string,
    locale: Locale,
    speaker: AnySpeakerId = 'shru',
    mood: Mood = 'calm',
    forcePlay = false,
    context: VoiceContext = 'normal',
  ): Promise<void> {
    if (!text.trim()) return;
    if (this.settings.muted || (!this.settings.ttsEnabled && !forcePlay)) return;

    this.unlock();
    this.stopSpeech();

    const profile = VOICE_PROFILES[speaker] ?? VOICE_PROFILES.shru;
    const mySeq = ++this.speechSeq;
    const key = `${profile.profileId}|${locale}|${mood}|${context}|${text.trim()}`;

    // Instant cached WAV replay
    const cachedUrl = this.audioUrlCache.get(key);
    if (cachedUrl) {
      await this.playWavUrl(cachedUrl, speaker, mySeq, 'gemini', profile.geminiVoice, profile.profileId);
      return;
    }

    if (this.serverTtsConfigured === false) {
      this.speakBrowserFallback(text, locale, speaker, mood, context, mySeq, 'Server TTS key not configured.');
      return;
    }

    this.setSpeechStatus({
      speaking: false,
      loading: true,
      speaker,
      profileId: profile.profileId,
      voiceName: profile.geminiVoice,
      provider: 'gemini',
    });

    const controller = new AbortController();
    this.activeAbort = controller;

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim(), speaker, locale, mood, context }),
        signal: controller.signal,
      });

      if (mySeq !== this.speechSeq) return;

      if (!res.ok) {
        let errMsg = `TTS HTTP ${res.status}`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data?.error) errMsg = data.error;
        } catch {
          // ignore
        }
        this.serverTtsConfigured = res.status !== 503 ? this.serverTtsConfigured : false;
        this.speakBrowserFallback(text, locale, speaker, mood, context, mySeq, errMsg);
        return;
      }

      const payload = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        voice?: string;
        profileId?: string;
      };
      if (!payload.audioBase64) {
        this.speakBrowserFallback(text, locale, speaker, mood, context, mySeq, 'No audio returned by server.');
        return;
      }

      this.serverTtsConfigured = true;
      const binary = atob(payload.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: payload.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);

      if (this.audioUrlCache.size > 100) {
        const oldestKey = this.audioUrlCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = this.audioUrlCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          this.audioUrlCache.delete(oldestKey);
        }
      }
      this.audioUrlCache.set(key, url);

      await this.playWavUrl(
        url,
        speaker,
        mySeq,
        'gemini',
        payload.voice || profile.geminiVoice,
        payload.profileId || profile.profileId,
      );
    } catch (err: unknown) {
      if (mySeq !== this.speechSeq) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'TTS request failed';
      this.speakBrowserFallback(text, locale, speaker, mood, context, mySeq, msg);
    }
  }

  private async playWavUrl(
    url: string,
    speaker: AnySpeakerId,
    seq: number,
    provider: 'gemini',
    voiceName?: string,
    profileId?: string,
  ): Promise<void> {
    if (seq !== this.speechSeq) return;
    const audio = new Audio(url);
    audio.volume = this.settings.muted ? 0 : Math.max(0.05, Math.min(1, this.settings.dialogue));
    this.activeAudio = audio;
    this.setDucking(true);
    this.setSpeechStatus({ speaking: true, loading: false, speaker, profileId, provider, voiceName });

    audio.onended = () => {
      if (seq !== this.speechSeq) return;
      this.activeAudio = null;
      this.setDucking(false);
      this.setSpeechStatus({ speaking: false, loading: false, speaker: null, provider: 'idle' });
    };
    audio.onerror = () => {
      if (seq !== this.speechSeq) return;
      this.activeAudio = null;
      this.setDucking(false);
      this.setSpeechStatus({
        speaking: false,
        loading: false,
        speaker: null,
        provider: 'error',
        error: 'Audio playback blocked or failed.',
      });
    };

    try {
      await audio.play();
    } catch {
      if (seq !== this.speechSeq) return;
      this.activeAudio = null;
      this.setDucking(false);
      this.setSpeechStatus({
        speaking: false,
        loading: false,
        speaker: null,
        provider: 'error',
        error: 'Click Speak to allow browser audio playback.',
      });
    }
  }

  private speakBrowserFallback(
    text: string,
    locale: Locale,
    speaker: AnySpeakerId,
    mood: Mood,
    context: VoiceContext,
    seq: number,
    reason?: string,
  ): void {
    const profile = VOICE_PROFILES[speaker] ?? VOICE_PROFILES.shru;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeechStatus({
        speaking: false,
        loading: false,
        speaker: null,
        profileId: profile.profileId,
        provider: 'error',
        error: reason || 'Speech playback is not supported on this browser.',
      });
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const targetLang = getLocaleSpeechLanguage(locale).code;
      utter.lang = targetLang;
      const tuning = profile.browserFallback;
      const adj = getBrowserMoodAdjustment(mood, context);
      utter.pitch = Math.max(0.55, Math.min(1.6, tuning.pitch + adj.pitchDelta));
      utter.rate = Math.max(0.72, Math.min(1.35, tuning.rate * adj.rateMul));
      utter.volume = Math.max(0.1, Math.min(1, this.settings.dialogue));

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLang.slice(0, 2);
      const matchingLang = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const pool = matchingLang.length > 0 ? matchingLang : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const missingLocaleVoice = locale !== 'en' && locale !== 'hinglish' && matchingLang.length === 0;
      if (pool.length > 0) {
        const femalePool = pool.filter((v) =>
          /female|zira|samantha|veena|lekha|heera|kalpana|priya|aditi|neerja|ananya|swara/i.test(v.name),
        );
        const malePool = pool.filter((v) =>
          /male|david|rishi|daniel|ravi|mark|alex|prabhat|madhur|aarav|manohar/i.test(v.name),
        );
        const preferred = tuning.preferFemale ? femalePool : malePool;
        const chooseFrom = preferred.length > 0 ? preferred : pool;
        utter.voice = chooseFrom[tuning.voiceSlot % chooseFrom.length];
      }

      const honestNote = missingLocaleVoice
        ? `No ${targetLang} OS voice installed — using fallback. ${reason ?? ''}`.trim()
        : reason;

      this.setDucking(true);
      this.setSpeechStatus({
        speaking: true,
        loading: false,
        speaker,
        profileId: profile.profileId,
        provider: 'browser',
        voiceName: utter.voice ? `${utter.voice.name} (${profile.profileId})` : `${targetLang} (${profile.profileId})`,
        error: honestNote,
      });

      utter.onend = () => {
        if (seq !== this.speechSeq) return;
        this.setDucking(false);
        this.setSpeechStatus({ speaking: false, loading: false, speaker: null, provider: 'idle' });
      };
      utter.onerror = () => {
        if (seq !== this.speechSeq) return;
        this.setDucking(false);
        this.setSpeechStatus({
          speaking: false,
          loading: false,
          speaker: null,
          provider: 'error',
          error: honestNote || 'Browser voice synthesis failed.',
        });
      };

      window.speechSynthesis.speak(utter);
    } catch {
      this.setDucking(false);
      this.setSpeechStatus({
        speaking: false,
        loading: false,
        speaker: null,
        provider: 'error',
        error: reason || 'Could not start speech synthesis.',
      });
    }
  }

  public stopSpeech(): void {
    this.speechSeq++;
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.setDucking(false);
    this.setSpeechStatus({ speaking: false, loading: false, speaker: null, provider: 'idle' });
  }

  public dispose(): void {
    if (this.ambTimer) clearInterval(this.ambTimer);
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.bhajanTimer) clearInterval(this.bhajanTimer);
    this.droneNodes.forEach(({ osc }) => {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    });
    this.droneNodes = [];
    this.droneMaster = null;
    this.stopSpeech();
    this.audioUrlCache.forEach((url) => URL.revokeObjectURL(url));
    this.audioUrlCache.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
    this.started = false;
  }
}

export const audioEngine = new AudioEngine();
