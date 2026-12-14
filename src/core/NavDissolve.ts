import '../styles/nav-dissolve.css';

export type NavOrigin = { x: number; y: number };

const duration = 420;
const ns = 'http://www.w3.org/2000/svg';
const smooth = (t: number) => t * t * (3 - 2 * t);

// One subpath per circle, not one DOM element per dot.
function circle(x: number, y: number, r: number) {
  return `M${x} ${y - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
}

function createWave(origin: NavOrigin) {
  const width = innerWidth, height = innerHeight;
  const header = document.documentElement.hasAttribute('data-shared-nav') ? '.home-nav_component' : '.site-header';
  const top = document.querySelector(header)?.getBoundingClientRect().bottom ?? 0;
  const step = width < 720 ? 10 : Math.max(14, Math.round(width / 140));
  const band = step * 5;
  const distance = Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y));
  const cells: { x: number; y: number; at: number; size: number }[] = [];
  for (let y = top + step / 2; y < height + step; y += step) {
    for (let x = step / 2; x < width + step; x += step) {
      const travel = Math.hypot(x - origin.x, y - origin.y);
      const delay = (Math.random() - .5) * step * 7;
      cells.push({ x, y, at: travel + delay, size: step * (.1 + Math.random() * .27) });
    }
  }

  const layer = document.createElementNS(ns, 'svg');
  layer.classList.add('nav-dissolve');
  layer.setAttribute('aria-hidden', 'true');
  const mask = document.createElementNS(ns, 'mask');
  mask.id = 'nav-dissolve-reveal';
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  const cover = document.createElementNS(ns, 'rect');
  cover.setAttribute('width', String(width));
  cover.setAttribute('height', String(Math.max(0, height - top)));
  cover.setAttribute('y', String(top));
  cover.setAttribute('fill', 'white');
  const holes = document.createElementNS(ns, 'path');
  holes.setAttribute('fill', 'black');
  const ink = document.createElementNS(ns, 'path');
  mask.append(cover, holes);
  layer.append(mask, ink);
  if (!document.startViewTransition) {
    // Without snapshot support the same mask dissolves a sheet of paper.
    const paper = cover.cloneNode() as SVGRectElement;
    paper.setAttribute('fill', 'var(--light-paper)');
    paper.setAttribute('mask', 'url(#nav-dissolve-reveal)');
    ink.before(paper);
  }

  function draw(t: number) {
    const radius = (distance + 4 * band) * smooth(t) - 2 * band;
    // The header is already visible. Only the narrow advancing edge needs individual dots.
    let reveal = '';
    if (radius > 2 * band) reveal += circle(origin.x, origin.y, Math.round(radius - 2 * band));
    let dots = '';
    for (const cell of cells) {
      const d = radius - cell.at;
      if (d <= -band || d >= 3 * band) continue;
      const amount = smooth(Math.min(1, (d + band) / (2 * band)));
      // A radius of 0.75 grid steps overlaps even the diagonal neighbours.
      const r = Math.round(amount * step * 3) / 4;
      if (r) reveal += circle(cell.x, cell.y, r);
      const dot = Math.round(Math.sin(Math.PI * amount) * cell.size * 4) / 4;
      if (dot) dots += circle(cell.x, cell.y, dot);
    }
    holes.setAttribute('d', reveal);
    ink.setAttribute('d', dots);
  }
  return { layer, draw };
}

export function dissolveNavigation(origin: NavOrigin, commit: (revealed: Promise<void>) => void, done: () => void) {
  const root = document.documentElement;
  const wave = createWave(origin);
  // Both the snapshot and the live SVG path release the incoming page at cleanup.
  let finishReveal: () => void;
  const revealed = new Promise<void>(resolve => { finishReveal = resolve; });
  let transition: ViewTransition | undefined;
  let frame = 0;
  let stopped = false;

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    transition?.skipTransition();
    wave.layer.remove();
    delete root.dataset.navDissolve;
    root.style.removeProperty('--nav-dissolve-time');
    window.removeEventListener('resize', stop);
    done();
    finishReveal();
  }

  function swap() {
    if (stopped) return;
    // Only capture the outgoing root. The new page and its navigation remain interactive.
    root.dataset.navDissolve = transition ? 'snapshot' : 'live';
    root.style.setProperty('--nav-dissolve-time', `${duration}ms`);
    commit(revealed);
    document.body.append(wave.layer);
    window.addEventListener('resize', stop);
  }

  function play() {
    if (stopped) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1) return stop();
      wave.draw(t);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  if (document.startViewTransition) {
    transition = document.startViewTransition(swap);
    void transition.ready.then(play, () => {});
    void transition.finished.then(stop, stop);
  } else {
    swap();
    play();
  }
  return stop;
}
