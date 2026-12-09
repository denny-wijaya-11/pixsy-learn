'use client';

export type AmbientTrack = 'off' | 'rain' | 'lofi' | 'cafe';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: ReturnType<typeof setInterval>[] = [];
  private currentTrack: AmbientTrack = 'off';
  private volume = 0.65;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stopTrack() {
    this.timers.forEach((t) => clearInterval(t));
    this.timers = [];

    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore cleanup errors
      }
    });
    this.activeNodes = [];
    this.currentTrack = 'off';
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getTrack(): AmbientTrack {
    return this.currentTrack;
  }

  public playTrack(track: AmbientTrack) {
    this.stopTrack();
    if (track === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentTrack = track;

    if (track === 'rain') {
      this.startRain(ctx, this.masterGain);
    } else if (track === 'cafe') {
      this.startCafeNoise(ctx, this.masterGain);
    } else if (track === 'lofi') {
      this.startLofiBeat(ctx, this.masterGain);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
        data[i] *= 3.8;
      }
    } else {
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private startRain(ctx: AudioContext, dest: GainNode) {
    // Main rainfall shower (audible & soothing)
    const pink = ctx.createBufferSource();
    pink.buffer = this.createNoiseBuffer(ctx, 'pink');
    pink.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.5;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.75;

    // Deep thunder/window rumble bed
    const brown = ctx.createBufferSource();
    brown.buffer = this.createNoiseBuffer(ctx, 'brown');
    brown.loop = true;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 340;

    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.45;

    pink.connect(filter).connect(rainGain).connect(dest);
    brown.connect(lowFilter).connect(lowGain).connect(dest);

    pink.start();
    brown.start();

    this.activeNodes.push(pink, filter, rainGain, brown, lowFilter, lowGain);
  }

  private startCafeNoise(ctx: AudioContext, dest: GainNode) {
    // Warm cozy room murmur (brown + filtered pink)
    const brown = ctx.createBufferSource();
    brown.buffer = this.createNoiseBuffer(ctx, 'brown');
    brown.loop = true;

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 520;

    const gain = ctx.createGain();
    gain.gain.value = 0.65;

    const pink = ctx.createBufferSource();
    pink.buffer = this.createNoiseBuffer(ctx, 'pink');
    pink.loop = true;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'bandpass';
    midFilter.frequency.value = 650;
    midFilter.Q.value = 1.2;

    const midGain = ctx.createGain();
    midGain.gain.value = 0.25;

    brown.connect(warmFilter).connect(gain).connect(dest);
    pink.connect(midFilter).connect(midGain).connect(dest);

    brown.start();
    pink.start();

    this.activeNodes.push(brown, warmFilter, gain, pink, midFilter, midGain);
  }

  private startLofiBeat(ctx: AudioContext, dest: GainNode) {
    // Cozy warm vinyl noise bed
    const bed = ctx.createBufferSource();
    bed.buffer = this.createNoiseBuffer(ctx, 'brown');
    bed.loop = true;

    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = 300;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.22;

    bed.connect(bedFilter).connect(bedGain).connect(dest);
    bed.start();
    this.activeNodes.push(bed, bedFilter, bedGain);

    // Warm electric piano lo-fi chords (clearly audible & chill)
    const chords = [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 293.66, 392.0, 493.88], // G6/9
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
    ];
    let chordIdx = 0;

    const playChord = () => {
      if (!this.ctx || this.currentTrack !== 'lofi') return;
      const now = this.ctx.currentTime;
      const notes = chords[chordIdx % chords.length];
      chordIdx++;

      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const noteGain = this.ctx!.createGain();
        const lp = this.ctx!.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.value = freq;
        lp.type = 'lowpass';
        lp.frequency.value = 1100;

        const start = now + idx * 0.035;
        noteGain.gain.setValueAtTime(0.0001, start);
        noteGain.gain.exponentialRampToValueAtTime(0.14, start + 0.18);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 3.0);

        osc.connect(lp).connect(noteGain).connect(dest);
        osc.start(start);
        osc.stop(start + 3.1);
      });
    };

    // Subtle soft lo-fi pulse kick & rimshot (75 BPM = 400ms eighth-note grid)
    let beatStep = 0;
    const playPercussion = () => {
      if (!this.ctx || this.currentTrack !== 'lofi') return;
      const now = this.ctx.currentTime;
      const step = beatStep % 8;
      beatStep++;

      // Soft muted kick on steps 0 & 5
      if (step === 0 || step === 5) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g).connect(dest);
        osc.start(now);
        osc.stop(now + 0.2);
      }

      // Soft rim/brush tap on steps 2 & 6
      if (step === 2 || step === 6) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g).connect(dest);
        osc.start(now);
        osc.stop(now + 0.07);
      }
    };

    playChord();
    playPercussion();
    this.timers.push(setInterval(playChord, 3200));
    this.timers.push(setInterval(playPercussion, 400));
  }

  public playSfx(type: 'sit' | 'emote' | 'achievement' | 'levelup') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      wave: OscillatorType = 'square',
      gainVal = 0.09
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(gainVal, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (type === 'sit') {
      playTone(330, 0, 0.08, 'triangle', 0.11);
      playTone(440, 0.06, 0.11, 'triangle', 0.11);
    } else if (type === 'emote') {
      playTone(587.33, 0, 0.08, 'sine', 0.1);
      playTone(880, 0.07, 0.12, 'sine', 0.1);
    } else if (type === 'achievement') {
      playTone(523.25, 0, 0.1, 'square', 0.06);
      playTone(659.25, 0.1, 0.1, 'square', 0.06);
      playTone(783.99, 0.2, 0.12, 'square', 0.06);
      playTone(1046.5, 0.32, 0.25, 'square', 0.07);
    } else if (type === 'levelup') {
      [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(f, i * 0.08, 0.16, 'triangle', 0.11);
      });
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
