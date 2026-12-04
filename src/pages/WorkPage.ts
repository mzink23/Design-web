import gsap from 'gsap';
import { projectCard, projects } from './projects';

export function WorkPage() {
  return `<section class="inner-head shell"><p class="meta">2025–2026</p>
    <h1 class="inner-title" data-split>Work index.</h1>
    <p class="lead">Experiments in digital space, image-making and motion.</p>
  </section>
  <section class="work-body shell" aria-label="Projects">
    <div class="work-controls">
      <span class="meta muted" data-track-count aria-live="polite"></span>
      <div><button type="button" data-track-prev aria-label="Previous project">←</button>
        <button type="button" data-track-next aria-label="Next project">→</button></div>
    </div>
    <div class="work-track" tabindex="0" aria-label="Scrollable project list">${projects.map(projectCard).join('')}</div>
  </section>`;
}

export function mountWorkTrack(root: HTMLElement, reduced: MediaQueryList) {
  const track = root.querySelector<HTMLElement>('.work-track');
  if (!track) return () => {};
  const cards = Array.from(track.querySelectorAll<HTMLElement>('.project-card'));
  const prev = root.querySelector<HTMLButtonElement>('[data-track-prev]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-track-next]')!;
  const count = root.querySelector<HTMLElement>('[data-track-count]')!;
  const limit = () => track.scrollWidth - track.clientWidth;
  const stops = () => {
    const left = track.getBoundingClientRect().left;
    return cards.map((card) => Math.max(0, Math.min(limit(), track.scrollLeft + card.getBoundingClientRect().left - left - 5)));
  };
  const nearest = (position: number) => {
    const targets = stops();
    return targets.reduce((best, value, index) =>
      Math.abs(value - position) < Math.abs(targets[best] - position) ? index : best, 0);
  };
  let tween: gsap.core.Tween | undefined;
  let destination: number | undefined;
  let drag: { id: number; x: number; start: number; last: number; time: number; speed: number } | undefined;
  let moved = false;
  let suppressClick = false;
  let clickTimer: number | undefined;

  const refresh = () => {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= limit() - 2;
    const index = nearest(track.scrollLeft);
    const text = `${String(index + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    if (count.textContent !== text) count.textContent = text;
  };

  const stop = () => {
    tween?.kill();
    tween = undefined;
    destination = undefined;
    track.style.removeProperty('scroll-snap-type');
  };

  const go = (index: number) => {
    stop();
    destination = Math.max(0, Math.min(cards.length - 1, index));
    const left = stops()[destination];
    if (reduced.matches) {
      track.scrollLeft = left;
      destination = undefined;
      return;
    }
    track.style.scrollSnapType = 'none';
    tween = gsap.to(track, { scrollLeft: left, duration: 0.56, ease: 'power3.out', onComplete: stop });
  };

  const begin = (event: PointerEvent) => {
    if (event.button !== 0 || event.pointerType !== 'mouse') return;
    stop();
    moved = false;
    drag = { id: event.pointerId, x: event.clientX, start: track.scrollLeft, last: event.clientX, time: event.timeStamp, speed: 0 };
  };
  const move = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!moved && Math.abs(dx) < 10) return;
    if (!moved) {
      moved = true;
      track.classList.add('dragging');
      track.setPointerCapture(drag.id);
    }
    event.preventDefault();
    drag.speed = (event.clientX - drag.last) / Math.max(8, event.timeStamp - drag.time);
    drag.last = event.clientX;
    drag.time = event.timeStamp;
    track.scrollLeft = drag.start - dx;
  };
  const end = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const speed = event.type === 'pointerup' && event.timeStamp - drag.time < 80 ? drag.speed : 0;
    drag = undefined;
    if (!moved) return;
    track.classList.remove('dragging');
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    suppressClick = true;
    clickTimer = window.setTimeout(() => { suppressClick = false; }, 0);
    go(nearest(track.scrollLeft - Math.max(-2.5, Math.min(2.5, speed)) * 180));
  };

  const observer = new ResizeObserver(refresh);
  observer.observe(track);
  track.addEventListener('scroll', refresh, { passive: true });
  track.addEventListener('pointerdown', begin);
  track.addEventListener('dragstart', (event) => event.preventDefault());
  track.addEventListener('click', (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  prev.addEventListener('click', () => go((destination ?? nearest(track.scrollLeft)) - 1));
  next.addEventListener('click', () => go((destination ?? nearest(track.scrollLeft)) + 1));
  refresh();

  return () => {
    stop();
    observer.disconnect();
    clearTimeout(clickTimer);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
  };
}
