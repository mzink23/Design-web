type Route = { path: string; key: string; push: boolean };
const easeOut = 'cubic-bezier(.22, 1, .36, 1)';

export class Router {
  private current = this.location(false);
  private pending?: Route;
  private motion: Animation[] = [];
  private phase: 'idle' | 'leaving' | 'entering' = 'idle';
  private readonly positions = new Map<string, number>();
  private readonly root = document.documentElement;
  private readonly mobile = matchMedia('(max-width: 720px), (pointer: coarse)');
  private readonly layers: HTMLElement[];

  constructor(
    private readonly page: HTMLElement,
    auxiliaryLayers: HTMLElement[],
    private readonly reduced: MediaQueryList,
    private readonly readSurface: () => string,
    private readonly render: (path: string, y: number, focus: boolean) => void,
  ) {
    this.layers = [page, ...auxiliaryLayers];
    history.scrollRestoration = 'manual';
    history.replaceState({ key: this.current.key }, '');
    window.addEventListener('scroll', () => this.save(), { passive: true });
    window.addEventListener('popstate', () => this.enqueue(this.location(false), true));
    document.addEventListener('click', this.onClick);
    reduced.addEventListener('change', () => {
      if (reduced.matches && this.phase !== 'idle') this.finish();
    });
    this.render(this.current.path, window.scrollY, false);
  }

  private location(push: boolean, path = window.location.pathname): Route {
    const key = !push && history.state?.key;
    return { path, key: typeof key === 'string' ? key : crypto.randomUUID(), push };
  }

  private readonly onClick = (event: MouseEvent) => {
    const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[data-route]');
    if (!anchor || event.button !== 0 || event.defaultPrevented || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin) return;
    event.preventDefault();
    this.enqueue(this.location(true, url.pathname), event.detail === 0);
  };

  private save() {
    this.positions.set(this.current.key, window.scrollY);
  }

  private enqueue(route: Route, instant: boolean) {
    if (route.push && route.path === this.current.path) {
      if (this.phase !== 'leaving') return;
      this.pending = undefined;
      if (instant || this.reduced.matches) this.finish();
      else this.reveal(Number(getComputedStyle(this.page).opacity));
      return;
    }

    this.save();
    this.pending = route;
    if (instant || this.reduced.matches) {
      this.finish();
      return;
    }
    if (this.phase === 'leaving') return;

    const style = getComputedStyle(this.page);
    const opacity = Number(style.opacity);
    const position = style.transform;
    const surface = this.phase === 'idle' ? this.readSurface() : getComputedStyle(this.root).backgroundColor;
    this.cancelMotion();
    this.root.style.backgroundColor = surface;
    this.page.style.transform = position === 'none' ? '' : position;
    this.phase = 'leaving';
    const options = { duration: Math.max(12, 70 * opacity), easing: easeOut, fill: 'both' } as const;
    const outgoing = this.layers.map(layer => layer.animate({ opacity: [opacity, 0] }, options));
    this.follow(outgoing, () => this.reveal(0));
  }

  private reveal(opacity: number) {
    let position = this.page.style.transform;
    if (this.pending) position = this.mobile.matches ? '' : 'translateY(4px)';
    this.cancelMotion();
    this.page.style.removeProperty('transform');
    this.commit();

    this.phase = 'entering';
    const options = { duration: 150, easing: easeOut, fill: 'both' } as const;
    const incoming = this.layers.map(layer => {
      const keyframes: PropertyIndexedKeyframes = { opacity: [opacity, 1] };
      if (layer === this.page && position) keyframes.transform = [position, 'translateY(0)'];
      return layer.animate(keyframes, options);
    });
    const surface = this.root.animate(
      { backgroundColor: [this.root.style.backgroundColor, this.readSurface()] },
      { duration: 160, fill: 'both' },
    );
    this.follow([...incoming, surface], () => this.finish());
  }

  private follow(motion: Animation[], done: () => void) {
    this.motion = motion;
    const startTime = document.timeline.currentTime;
    if (startTime !== null) motion.forEach(animation => { animation.startTime = startTime; });
    void Promise.all(motion.map(animation => animation.finished)).then(() => {
      if (this.motion === motion) done();
    }, () => {});
  }

  private cancelMotion() {
    this.motion.forEach(animation => animation.cancel());
    this.motion = [];
  }

  private commit() {
    const route = this.pending;
    this.pending = undefined;
    if (!route) return;
    if (route.push) history.pushState({ key: route.key }, '', route.path);
    else if (history.state?.key !== route.key) history.replaceState({ key: route.key }, '');
    this.current = route;
    this.render(route.path, this.positions.get(route.key) ?? 0, true);
  }

  private finish() {
    this.cancelMotion();
    this.commit();
    this.page.style.removeProperty('transform');
    this.root.style.removeProperty('background-color');
    this.phase = 'idle';
  }
}
