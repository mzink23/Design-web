export class StudioAudio {
  active = false;
  private context?: AudioContext;

  async toggle() {
    if (this.active) {
      this.active = false;
      return;
    }
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      this.active = this.context.state === 'running';
      this.tap(580);
    } catch {
      this.active = false;
    }
  }

  tap(frequency = 385) {
    const context = this.context;
    if (!this.active || context?.state !== 'running') return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.68, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }
}
