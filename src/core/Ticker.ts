export class Ticker {
  private frame = 0;
  private previous = 0;
  private elapsed = 0;

  constructor(private readonly update: (dt: number, time: number) => void) {
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(this.frame);
      this.previous = 0;
      if (!document.hidden) this.frame = requestAnimationFrame(this.tick);
    });
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (time: number) => {
    const dt = this.previous ? Math.min((time - this.previous) / 1000, 0.05) : 1 / 60;
    this.previous = time;
    this.elapsed += dt;
    this.update(dt, this.elapsed);
    this.frame = requestAnimationFrame(this.tick);
  };
}
