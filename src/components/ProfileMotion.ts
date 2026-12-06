import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const rowCount = 36;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const noise = (seed: number) => {
  const bits = Math.imul(seed ^ 9173, 0x5bd1e995);
  return ((bits ^ (bits >>> 19)) >>> 0) / 4294967296;
};

const bands = Array.from({ length: rowCount }, (_, row) => {
  const count = 6 + Math.floor(noise(31 + row * 17) * 7);
  const points = [0, ...Array.from({ length: count - 1 }, (_, i) =>
    (i + .62 + .72 * noise(row * 97 + i * 17 + 9)) / count), 1];
  return points.slice(0, -1).map((start, i) => ({
    start, end: points[i + 1], delay: noise(row * 109 + i * 73) * .19,
    reverse: noise(row * 31 + i * 193 + 19) > .53,
  }));
});

function drawScanner(frame: HTMLElement, reduced: MediaQueryList, signal: AbortSignal) {
  const canvas = frame.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let progress = 0;
  let trigger: ScrollTrigger | undefined;
  const paint = () => {
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#e8e8f2';
    if (progress >= 1) {
      ctx.fillRect(0, 0, width, height);
      return;
    }
    if (progress <= 0) return;

    const pitch = height / rowCount;
    for (const [row, pieces] of bands.entries()) {
      const phase = clamp((progress - (1 - row / (rowCount - 1)) * .52) / .48);
      if (phase === 0) continue;
      const y = Math.floor(row * pitch);
      const lineHeight = Math.ceil(pitch * (.4 + .6 * clamp((phase - .38) / .62)));
      for (const piece of pieces) {
        const amount = clamp((phase - piece.delay) / (1 - piece.delay));
        if (amount === 0) continue;
        const length = amount * (piece.end - piece.start);
        const start = piece.reverse ? piece.end - length : piece.start;
        ctx.fillRect(Math.floor(start * width), y, Math.ceil(length * width), lineHeight);
      }
    }
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(frame.clientWidth * dpr);
    canvas.height = Math.ceil(frame.clientHeight * dpr);
    paint();
  };
  const observer = new ResizeObserver(size);
  observer.observe(frame);
  gsap.registerPlugin(ScrollTrigger);
  const updateMotion = () => {
    trigger?.kill();
    frame.toggleAttribute('data-active', !reduced.matches);
    if (reduced.matches) return;
    size();
    const update = (state: ScrollTrigger) => {
      progress = state.progress;
      paint();
    };
    trigger = ScrollTrigger.create({
      trigger: frame, start: 'top 94%', end: 'clamp(bottom 60%)', onUpdate: update, onRefresh: update,
    });
    update(trigger);
  };
  reduced.addEventListener('change', updateMotion, { signal });
  updateMotion();
  return () => {
    observer.disconnect();
    trigger?.kill();
  };
}

export function mountProfileMotion(profile: HTMLElement, reduced: MediaQueryList) {
  const controller = new AbortController();
  const { signal } = controller;
  const stopScanner = drawScanner(profile.querySelector<HTMLElement>('[data-profile-scan]')!, reduced, signal);
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const cursor = profile.querySelector<HTMLElement>('.profile-cursor')!;
  const scrambleAlphabet = '+#_<>/01';
  for (const link of profile.querySelectorAll<HTMLElement>('[data-profile-scramble]')) {
    const visual = link.lastElementChild as HTMLElement;
    const original = visual.textContent ?? '';
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      visual.textContent = original;
    };
    link.setAttribute('aria-label', original);
    link.addEventListener('pointerenter', () => {
      if (reduced.matches || !pointer.matches) return;
      stop();
      const start = performance.now();
      const render = (now: number) => {
        const phase = clamp((now - start) / 220);
        if (phase === 1) return stop();
        visual.textContent = [...original].map((char, i) => char === ' ' || i < phase * original.length
          ? char : scrambleAlphabet[(i * 5 + Math.floor(phase * 13)) % scrambleAlphabet.length]).join('');
        frame = requestAnimationFrame(render);
      };
      frame = requestAnimationFrame(render);
    }, { signal });
    link.addEventListener('pointerleave', stop, { signal });
    reduced.addEventListener('change', stop, { signal });
    signal.addEventListener('abort', stop, { once: true });
  }
  let cursorX = -1;
  let cursorY = -1;
  const updateCursor = (target: Element | null) => {
    const image = target?.closest('[data-profile-hover]');
    const visible = !!image && pointer.matches && !reduced.matches;
    cursor.toggleAttribute('data-visible', visible);
    if (!visible) return;
    const x = Math.min(cursorX + 18, innerWidth - cursor.offsetWidth - 8);
    const y = Math.min(cursorY + 14, innerHeight - cursor.offsetHeight - 8);
    cursor.style.transform = `translate(${x}px,${y}px)`;
  };
  profile.addEventListener('pointermove', event => {
    cursorX = event.clientX;
    cursorY = event.clientY;
    updateCursor(event.target as Element);
  }, { passive: true, signal });
  const hideCursor = () => cursor.removeAttribute('data-visible');
  profile.addEventListener('pointerleave', () => {
    cursorX = cursorY = -1;
    hideCursor();
  }, { signal });
  reduced.addEventListener('change', hideCursor, { signal });
  window.addEventListener('scroll', () => {
    if (cursorX >= 0) updateCursor(document.elementFromPoint(cursorX, cursorY));
  }, { passive: true, signal });

  const copy = profile.querySelector<HTMLButtonElement>('[data-profile-email]')!;
  const status = profile.querySelector<HTMLOutputElement>('[data-profile-copy]')!;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.profileEmail!);
      status.value = '邮箱已复制';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(copy);
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.value = '地址已选中，可手动复制';
    }
  }, { signal });
  return () => {
    controller.abort();
    stopScanner();
  };
}
