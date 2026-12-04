import gsap from 'gsap';

type Route = { path: string; key: string; push: boolean };

export class Router {
  private current = this.location(false);
  private pending?: Route;
  private tween?: gsap.core.Tween;
  private phase: 'idle' | 'cover' | 'reveal' = 'idle';
  private readonly positions = new Map<string, number>();

  constructor(
    private readonly curtain: HTMLElement,
    private readonly reduced: MediaQueryList,
    private readonly render: (path: string, y: number, focus: boolean) => void,
  ) {
    history.scrollRestoration = 'manual';
    history.replaceState({ key: this.current.key }, '');
    window.addEventListener('scroll', () => this.save(), { passive: true });
    window.addEventListener('popstate', () => this.enqueue(this.location(false)));
    document.addEventListener('click', this.onClick);
    reduced.addEventListener('change', () => {
      if (!reduced.matches || this.phase === 'idle') return;
      this.tween?.kill();
      this.finish();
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
    this.enqueue(this.location(true, url.pathname));
  };

  private save() {
    this.positions.set(this.current.key, window.scrollY);
  }

  private enqueue(route: Route) {
    if (route.push && route.path === this.current.path && this.phase === 'idle') return;
    this.save();
    this.pending = route;
    if (this.reduced.matches) {
      this.finish();
      return;
    }
    if (this.phase === 'cover') return;
    this.tween?.kill();
    this.phase = 'cover';
    this.tween = gsap.to(this.curtain, {
      yPercent: -101,
      duration: 0.32,
      ease: 'power3.inOut',
      onComplete: () => {
        this.commit();
        this.phase = 'reveal';
        this.tween = gsap.to(this.curtain, {
          yPercent: -202,
          duration: 0.42,
          ease: 'power3.inOut',
          onComplete: () => this.finish(),
        });
      },
    });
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
    this.commit();
    gsap.set(this.curtain, { yPercent: 0, y: '101%' });
    this.phase = 'idle';
  }
}
