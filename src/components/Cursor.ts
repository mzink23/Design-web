export class Cursor {
  pointer = { x: -1000, y: -1000 };
  private position = { x: -1000, y: -1000 };
  private visible = false;
  private readonly label: HTMLElement;

  constructor(private readonly root: HTMLElement) {
    this.label = root.querySelector('.cursor-ring')!;
    window.addEventListener('pointermove', this.move);
    document.documentElement.addEventListener('pointerleave', this.hide);
    window.addEventListener('blur', this.hide);
  }

  update(dt: number) {
    if (!this.visible) return;
    const amount = 1 - Math.exp(-dt / 0.09);
    this.position.x += (this.pointer.x - this.position.x) * amount;
    this.position.y += (this.pointer.y - this.position.y) * amount;
    this.root.style.transform = `translate3d(${this.position.x}px, ${this.position.y}px, 0)`;
  }

  private readonly hide = () => {
    this.visible = false;
    this.pointer.x = this.pointer.y = -1000;
    this.root.style.opacity = '0';
  };

  private readonly move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
    if (!this.visible) {
      Object.assign(this.position, this.pointer);
      this.root.style.opacity = '1';
      this.visible = true;
    }
    const element = event.target as Element;
    const drag = element.closest('.work-track.dragging');
    const mode = drag ? 'drag' : element.closest('.project-card, .next-case') ? 'view'
      : element.closest('a,button') ? 'link' : element.closest('.work-track') ? 'drag' : '';
    if (mode !== this.root.dataset.mode) {
      this.root.dataset.mode = mode;
      this.label.textContent = mode === 'view' ? 'View' : mode === 'drag' ? 'Drag' : '';
    }
  };
}
