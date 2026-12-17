import css from '../styles/selection.css?inline';

// Keep the browser selection intact. Briefly invert only the changed strips.
function install(doc: Document) {
  const win = doc.defaultView ?? window;
  if (doc.querySelector('style[data-selection-theme]')) return;
  const style = doc.createElement('style');
  style.dataset.selectionTheme = '';
  style.textContent = css;
  doc.head.append(style);
  if (doc !== document) doc.documentElement.dataset.embeddedSelection = '';

  const motion = win.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  let previous: DOMRect[] = [];
  let frame = 0;
  const active = new Set<HTMLElement>();
  function reset() {
    previous = [];
    active.forEach(el => el.remove());
    active.clear();
  }

  function scan(rect: DOMRect, left: number, right: number) {
    if (right <= left) return;
    const strip = doc.createElement('div');
    strip.className = 'mz-selection-scan';
    strip.ariaHidden = 'true';
    Object.assign(strip.style, {
      left: left + 'px', top: rect.top + 'px',
      width: right - left + 'px', height: rect.height + 'px',
    });
    doc.body.append(strip);
    active.add(strip);
    win.setTimeout(() => { strip.remove(); active.delete(strip); }, 165);
  }

  function update() {
    frame = 0;
    const selection = doc.getSelection();
    if (!motion.matches || !selection || !selection.rangeCount) return reset();
    const next = selection.isCollapsed ? [] : Array.from(selection.getRangeAt(0).getClientRects())
      .filter(r => r.width && r.height && r.bottom > 0 && r.top < win.innerHeight);
    // Range also returns enclosing boxes for fully selected nested elements.
    if (next.length > 200) return reset();
    const lines = next.filter((r, i) => !next.some((s, j) =>
      i !== j && s.left >= r.left && s.right <= r.right && s.top >= r.top && s.bottom <= r.bottom &&
      (s.width < r.width || s.height < r.height || j < i)));
    if (selection.isCollapsed) resetAndExit();
    else for (const rect of lines) {
      let x = rect.left;
      for (const old of previous) {
        if (old.top !== rect.top || old.bottom !== rect.bottom || old.right <= x || old.left >= rect.right) continue;
        scan(rect, x, old.left);
        x = old.right;
      }
      scan(rect, x, rect.right);
    }
    previous = lines.sort((a,b) => a.left - b.left);
  }

  function resetAndExit() {
    const last = previous;
    reset();
    for (const rect of last) scan(rect, rect.left, rect.right);
  }

  doc.addEventListener('selectionchange', () => {
    if (!frame) frame = win.requestAnimationFrame(update);
  });
  doc.addEventListener('scroll', reset, true);
  win.addEventListener('resize', reset);
  win.addEventListener('pagehide', reset);
  motion.addEventListener('change', reset);
}

install(document);
// Embedded pages own their styles and selection events, including after navigation.
document.addEventListener('load', event => {
  const frame = event.target;
  if (frame instanceof HTMLIFrameElement &&
      frame.matches('.a24-showcase-frame,.expectations-frame,.record-wall-frame') &&
      frame.contentDocument) install(frame.contentDocument);
}, true);
