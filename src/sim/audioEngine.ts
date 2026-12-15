/**
 * 100% Procedural Web Audio API synthesizer for smooth commercial turbofan
 * turbine hum, airflow rush, and sky-ring chimes.
 */
export class FlightAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private turbineOsc1: OscillatorNode | null = null;
  private turbineOsc2: OscillatorNode | null = null;
  private turbineFilter: BiquadFilterNode | null = null;
  private turbineGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private enabled = false;

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureInit();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.26, this.ctx.currentTime, 0.14);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
  }

  private ensureInit(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Smooth commercial turbofan low-bypass core + fan whine
    const turbineFilter = ctx.createBiquadFilter();
    turbineFilter.type = 'lowpass';
    turbineFilter.frequency.value = 320;
    this.turbineFilter = turbineFilter;

    const turbineGain = ctx.createGain();
    turbineGain.gain.value = 0.2;
    this.turbineGain = turbineGain;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 72;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 215;

    osc1.connect(turbineFilter);
    osc2.connect(turbineFilter);
    turbineFilter.connect(turbineGain);
    turbineGain.connect(master);

    osc1.start();
    osc2.start();
    this.turbineOsc1 = osc1;
    this.turbineOsc2 = osc2;

    // Filtered broadband noise for jet thrust & high-altitude airflow rush
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 480;
    this.windFilter = windFilter;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    this.windGain = windGain;

    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    noiseSrc.start();
  }

  public update(n1: number, speedMps: number, reverseThrust = false): void {
    if (
      !this.enabled ||
      !this.ctx ||
      !this.turbineOsc1 ||
      !this.turbineOsc2 ||
      !this.turbineFilter ||
      !this.turbineGain ||
      !this.windGain ||
      !this.windFilter
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const revBoost = reverseThrust ? 0.22 : 0;
    const coreFreq = 64 + (n1 + revBoost * 0.4) * 54;
    const fanFreq = 180 + (n1 + revBoost * 0.5) * 210;
    this.turbineOsc1.frequency.setTargetAtTime(coreFreq, now, 0.1);
    this.turbineOsc2.frequency.setTargetAtTime(fanFreq, now, 0.1);
    this.turbineFilter.frequency.setTargetAtTime(220 + (n1 + revBoost) * 380, now, 0.1);
    this.turbineGain.gain.setTargetAtTime(0.11 + (n1 + revBoost * 0.6) * 0.16, now, 0.1);

    const speedRatio = Math.min(speedMps / 160, 1);
    this.windFilter.frequency.setTargetAtTime(
      300 + n1 * 340 + speedRatio * 480 + (reverseThrust ? 420 : 0),
      now,
      0.12
    );
    this.windGain.gain.setTargetAtTime(
      0.03 + n1 * 0.08 + speedRatio * 0.08 + (reverseThrust ? 0.11 : 0),
      now,
      0.12
    );
  }

  public playRingChime(completedAll: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = completedAll ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);

      gain.gain.setValueAtTime(0.001, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.24, now + i * 0.075 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.45);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.48);
    });
  }

  public playAutopilotTone(engaged: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freqs = engaged ? [660, 880] : [520, 390];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.07 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.18);
    });
  }

  public playTouchdown(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playFlareCue(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.08 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.22);
    });
  }

  public playGearSound(down: boolean): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(down ? 110 : 145, now);
    osc.frequency.exponentialRampToValueAtTime(down ? 62 : 95, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playFlapStep(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playRotateCue(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.2);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
