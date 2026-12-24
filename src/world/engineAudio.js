/**
 * Lightweight Web Audio API synthesizer for a subtle parallel-twin sport bike engine sound.
 * Starts muted by default; only creates AudioContext upon explicit user opt-in.
 */
export class BikeEngineAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.oscMain = null;
    this.oscHarmonic = null;
    this.filter = null;
    this.enabled = false;
  }

  toggle() {
    if (!this.enabled) {
      this.start();
    } else {
      this.stop();
    }
    return this.enabled;
  }

  start() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 260;
      this.filter.Q.value = 2.4;

      this.oscMain = this.ctx.createOscillator();
      this.oscMain.type = 'sawtooth';
      this.oscMain.frequency.value = 54;

      this.oscHarmonic = this.ctx.createOscillator();
      this.oscHarmonic.type = 'triangle';
      this.oscHarmonic.frequency.value = 108;

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.55;

      this.oscMain.connect(this.filter);
      this.oscHarmonic.connect(subGain);
      subGain.connect(this.filter);
      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.oscMain.start();
      this.oscHarmonic.start();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = true;
    this.masterGain.gain.setTargetAtTime(0.055, this.ctx.currentTime, 0.08);
  }

  stop() {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
    }
  }

  update(speedNorm, isBoosting) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.3, speedNorm));

    // Simulated 6-speed gear shifts for realistic rev rise & drop
    const gear = Math.min(5, Math.floor(clamped * 5.2));
    const gearLocal = (clamped * 5.2) - gear;
    const rpmFactor = 0.25 + gearLocal * 0.75 + (isBoosting ? 0.25 : 0);

    const baseFreq = 52 + rpmFactor * 108 + gear * 10;
    this.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.oscHarmonic.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.05);
    this.filter.frequency.setTargetAtTime(220 + rpmFactor * 680, now, 0.06);
    this.masterGain.gain.setTargetAtTime(0.04 + clamped * 0.035 + (isBoosting ? 0.02 : 0), now, 0.08);
  }

  dispose() {
    if (this.ctx) {
      try {
        this.oscMain?.stop();
        this.oscHarmonic?.stop();
        this.ctx.close();
      } catch {
        // Ignore cleanup errors
      }
      this.ctx = null;
    }
    this.enabled = false;
  }
}
