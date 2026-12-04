export class SmoothScroll {
  y = window.scrollY;
  velocity = 0;
  private target = this.y;
  private position = this.y;
  private written = this.y;
  private active = false;
  private readonly fine = matchMedia('(pointer: fine)');

  constructor(private readonly reduced: MediaQueryList) {
    window.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keyup', () => this.cancel());
    window.addEventListener('pointerdown', () => this.cancel());
    reduced.addEventListener('change', () => this.reset());
  }

  reset(y = window.scrollY) {
    this.cancel();
    this.y = y;
    this.velocity = 0;
  }

  to(y: number) {
    if (this.reduced.matches) {
      window.scrollTo(0, y);
      this.reset();
      return;
    }
    this.target = Math.min(this.limit, Math.max(0, y));
    this.position = window.scrollY;
    this.written = this.position;
    this.active = true;
  }

  update(dt: number) {
    if (this.active && Math.abs(window.scrollY - this.written) > 2) this.cancel();
    if (this.active) {
      this.target = Math.min(this.target, this.limit);
      this.position += (this.target - this.position) * (1 - Math.exp(-dt / 0.105));
      if (Math.abs(this.position - this.target) < 0.6) {
        this.position = this.target;
        this.active = false;
      }
      window.scrollTo(0, this.position);
      this.written = window.scrollY;
    }
    const current = window.scrollY;
    this.velocity += ((current - this.y) / dt - this.velocity) * (1 - Math.exp(-dt / 0.09));
    this.y = current;
  }

  private get limit() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  private cancel() {
    this.active = false;
    this.target = this.position = this.written = window.scrollY;
  }

  private readonly onWheel = (event: WheelEvent) => {
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
        this.reduced.matches || !this.fine.matches || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (!this.active) this.cancel();
    const multiplier = [1, 16, innerHeight][event.deltaMode] ?? 1;
    this.target = Math.max(0, Math.min(this.limit, this.target + event.deltaY * multiplier));
    this.active = true;
  };
}
