import '../styles/knight-print.css';

const source = `${import.meta.env.BASE_URL}assets/knight-in-flowers.png?v=watercolor`;
const rasterWidth = 1440;
const whiteThreshold = 245; // Pixels above this value in all three RGB channels become transparent.
const cellSize = 6;
const radius = 78;
const revealDuration = 240;
const cellFade = 44;
const exitDuration = 160;
const swapInterval = 120;
const glyphBands = ['@&M', '#W8', '%$B', '*xX', '+x=', '=~+', '-_~', ':;¨', '.,·'];

type Point = { x: number; y: number };
type PixelRect = Point & { width: number; height: number };
type Glyph = { color: string; opacity: number; band: number; seed: number };
type PrintLayers = {
  illustration: HTMLCanvasElement;
  aspectRatio: number;
  gridWidth: number;
  gridHeight: number;
  columns: number;
  rows: number;
  glyphs: (Glyph | undefined)[];
};
type CellMotion = { start: number; slot: number; variant: number };

const clampUnit = (value: number) => Math.min(1, Math.max(0, value));
function ease(value: number) {
  const t = clampUnit(value);
  return t * t * (3 - 2 * t);
}

function randomUnit(seed: number) {
  const value = Math.imul(seed ^ seed >>> 16, 0x45d9f3b);
  return ((Math.imul(value ^ value >>> 16, 0x45d9f3b) >>> 0) / 4294967296);
}

let preparedPrint: Promise<PrintLayers> | undefined;

function createLayer(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function preparePrint(displayWidth: number): Promise<PrintLayers> {
  const image = new Image();
  image.src = source;
  await image.decode();

  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const aspectRatio = width / height;
  const cutout = createLayer(width, height);
  const cutoutContext = cutout.getContext('2d', { willReadFrequently: true })!;
  cutoutContext.drawImage(image, 0, 0);
  const pixels = cutoutContext.getImageData(0, 0, width, height);
  const { data } = pixels;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > whiteThreshold && data[i + 1] > whiteThreshold && data[i + 2] > whiteThreshold) {
      data[i + 3] = 0;
    }
  }
  cutoutContext.putImageData(pixels, 0, 0);

  const ratio = Math.max(1, Math.min(2, displayWidth / rasterWidth * (window.devicePixelRatio || 1)));
  const rasterHeight = rasterWidth / aspectRatio;
  const illustration = createLayer(Math.round(rasterWidth * ratio), Math.round(rasterHeight * ratio));
  const illustrationContext = illustration.getContext('2d')!;
  illustrationContext.imageSmoothingQuality = 'high';
  illustrationContext.drawImage(cutout, 0, 0, illustration.width, illustration.height);

  const gridWidth = displayWidth;
  const gridHeight = gridWidth / aspectRatio;
  const columns = Math.ceil(gridWidth / cellSize);
  const rows = Math.ceil(gridHeight / cellSize);
  const glyphs = new Array<Glyph | undefined>(columns * rows);
  for (let row = 0; row < rows; row++) {
    const y = Math.min(height - 1, Math.floor((row + .5) * cellSize / gridHeight * height));
    for (let column = 0; column < columns; column++) {
      const x = Math.min(width - 1, Math.floor((column + .5) * cellSize / gridWidth * width));
      const pixel = (y * width + x) * 4;
      const opacity = data[pixel + 3] / 255;
      if (!opacity) continue;
      const red = data[pixel];
      const green = data[pixel + 1];
      const blue = data[pixel + 2];
      const luminance = .2126 * red + .7152 * green + .0722 * blue;
      const index = row * columns + column;
      glyphs[index] = {
        color: `rgb(${red}, ${green}, ${blue})`,
        opacity,
        band: Math.floor(luminance / 256 * glyphBands.length),
        seed: randomUnit(index + 1),
      };
    }
  }

  return { illustration, aspectRatio, gridWidth, gridHeight, columns, rows, glyphs };
}

export function mountKnightPrint(surface: HTMLElement, reduced: MediaQueryList) {
  const illustration = surface.querySelector<HTMLCanvasElement>('.knight-print__image')!;
  const ascii = surface.querySelector<HTMLCanvasElement>('.knight-print__ascii')!;
  const imageContext = illustration.getContext('2d')!;
  const asciiContext = ascii.getContext('2d')!;
  const lines = surface.closest('.pencil-reading')?.querySelectorAll('.line-item');
  const life = new AbortController();
  const { signal } = life;
  let point: Point | undefined;
  let center: Point | undefined;
  let print: PrintLayers | undefined;
  let dirty: PixelRect | undefined;
  let cells = new Map<number, CellMotion>();
  let nearViewport = false;
  let loading = false;
  let frame = 0;
  let lastTime: number | undefined;
  let lastHoverTime = 0;
  let strength = 0;

  function restorePrint() {
    if (!dirty || !print) return;
    const { x, y, width, height } = dirty;
    imageContext.clearRect(x, y, width, height);
    imageContext.drawImage(print.illustration, x, y, width, height, x, y, width, height);
    asciiContext.clearRect(x, y, width, height);
    dirty = undefined;
  }

  function resetPrint() {
    restorePrint();
    cells.clear();
    center = undefined;
    strength = 0;
    lastTime = undefined;
    surface.removeAttribute('data-ascii-hover');
  }

  function paintAperture(layers: PrintLayers, bounds: DOMRect, origin: Point) {
    const { columns, rows, glyphs, gridWidth, gridHeight } = layers;
    const sx = ascii.width / bounds.width;
    const sy = ascii.height / bounds.height;
    const cellWidth = cellSize * bounds.width / gridWidth;
    const cellHeight = cellSize * bounds.height / gridHeight;
    const columnStart = Math.max(0, Math.floor((origin.x - radius) / cellWidth));
    const columnEnd = Math.min(columns, Math.ceil((origin.x + radius) / cellWidth));
    const rowStart = Math.max(0, Math.floor((origin.y - radius) / cellHeight));
    const rowEnd = Math.min(rows, Math.ceil((origin.y + radius) / cellHeight));
    const left = Math.max(0, Math.floor((origin.x - radius) * sx) - 1);
    const top = Math.max(0, Math.floor((origin.y - radius) * sy) - 1);
    const right = Math.min(ascii.width, Math.ceil((origin.x + radius) * sx) + 1);
    const bottom = Math.min(ascii.height, Math.ceil((origin.y + radius) * sy) + 1);
    dirty = { x: left, y: top, width: right - left, height: bottom - top };

    imageContext.save();
    imageContext.beginPath();
    imageContext.ellipse(origin.x * sx, origin.y * sy, radius * sx, radius * sy, 0, 0, Math.PI * 2);
    imageContext.clip();
    imageContext.globalCompositeOperation = 'destination-out';
    imageContext.fillStyle = '#000';
    asciiContext.save();
    asciiContext.setTransform(sx, 0, 0, sy, 0, 0);
    asciiContext.beginPath();
    asciiContext.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
    asciiContext.clip();
    asciiContext.font = `600 ${cellHeight + 2}px monospace`;
    asciiContext.textAlign = 'center';
    asciiContext.textBaseline = 'middle';

    const nextCells = new Map<number, CellMotion>();
    const motionTime = lastHoverTime;
    const amount = ease(strength);
    const still = reduced.matches;
    const cellDiagonal = Math.hypot(cellWidth, cellHeight) / 2;
    for (let row = rowStart; row < rowEnd; row++) {
      const y0 = row * cellHeight;
      const y1 = Math.min(bounds.height, y0 + cellHeight);
      const y = (y0 + y1) / 2;
      for (let column = columnStart; column < columnEnd; column++) {
        const x0 = column * cellWidth;
        const x1 = Math.min(bounds.width, x0 + cellWidth);
        const x = (x0 + x1) / 2;
        const distance = Math.hypot(x - origin.x, y - origin.y);
        if (distance > radius + cellDiagonal) continue;
        const index = row * columns + column;
        const glyph = glyphs[index];
        const slot = Math.floor(motionTime / swapInterval + (glyph?.seed ?? 0));
        const cell = cells.get(index) ?? {
          start: motionTime + clampUnit(distance / radius) * (revealDuration - cellFade),
          slot,
          variant: 0,
        };
        nextCells.set(index, cell);
        const alpha = amount * (still ? 1 : ease((motionTime - cell.start) / cellFade));
        if (!alpha) continue;

        // Round shared tile edges to the same physical pixels so no image seams remain.
        const px = Math.round(x0 * sx);
        const py = Math.round(y0 * sy);
        imageContext.globalAlpha = alpha;
        imageContext.fillRect(px, py, Math.round(x1 * sx) - px, Math.round(y1 * sy) - py);
        if (!glyph) continue;

        const band = glyphBands[glyph.band];
        if (!still && cell.slot !== slot) {
          cell.slot = slot;
          const random = randomUnit(index + Math.imul(slot + 1, 0x9e3779b1));
          if (random < .12) cell.variant = (cell.variant + 1 + Math.floor(random / .12 * (band.length - 1))) % band.length;
        }
        const phase = glyph.seed * Math.PI * 2;
        const dx = still ? 0 : Math.sin(motionTime / 410 + phase) * .8;
        const dy = still ? 0 : Math.sin(motionTime / (290 + glyph.seed * 110) + phase) * (1 + glyph.seed * 1.5);
        asciiContext.fillStyle = glyph.color;
        asciiContext.globalAlpha = alpha * glyph.opacity;
        asciiContext.fillText(band[still ? 0 : cell.variant], x + dx, y + dy);
      }
    }
    cells = nextCells;
    imageContext.restore();
    asciiContext.restore();
  }

  function updateMask(time: number) {
    frame = 0;
    if (!print || !nearViewport) return;
    const delta = lastTime === undefined ? 16.7 : time - lastTime;
    lastTime = time;
    const bounds = surface.getBoundingClientRect();
    const local = point && { x: point.x - bounds.left, y: point.y - bounds.top };
    if (local && local.x >= 0 && local.y >= 0 && local.x < bounds.width && local.y < bounds.height) {
      if (!center) surface.setAttribute('data-ascii-hover', '');
      center = local;
      strength = reduced.matches ? 1 : clampUnit(strength + delta / 80);
      lastHoverTime = time;
      restorePrint();
      paintAperture(print, bounds, center);
      if (!reduced.matches) requestMask();
      return;
    }

    strength = clampUnit(strength - delta / exitDuration);
    if (!center || !strength) {
      resetPrint();
      return;
    }
    restorePrint();
    paintAperture(print, bounds, center);
    requestMask();
  }

  function requestMask() {
    if (print && nearViewport && !frame) frame = requestAnimationFrame(updateMask);
  }

  function markOverlappingLines() {
    if (!print) return;
    const art = surface.getBoundingClientRect();
    for (const line of lines ?? []) {
      const bounds = line.getBoundingClientRect();
      line.toggleAttribute('data-knight-overlap',
        bounds.right > art.left && bounds.left < art.right && bounds.bottom > art.top && bounds.top < art.bottom);
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    nearViewport = entry.isIntersecting;
    if (!nearViewport) {
      resetPrint();
      return;
    }
    if (!loading) {
      loading = true;
      preparedPrint ??= preparePrint(surface.clientWidth).catch(error => {
        preparedPrint = undefined;
        throw error;
      });
      void preparedPrint.then(layers => {
        if (signal.aborted) return;
        print = layers;
        surface.style.aspectRatio = String(layers.aspectRatio);
        illustration.width = ascii.width = layers.illustration.width;
        illustration.height = ascii.height = layers.illustration.height;
        imageContext.drawImage(layers.illustration, 0, 0);
        markOverlappingLines();
        requestMask();
      }).catch(() => {
        // A missing decoration should not affect the reading or drawing area.
      });
    }
    requestMask();
  }, { rootMargin: '220px 0px' });
  observer.observe(surface);

  // Pointer movement is still dispatched when the writing section captures a drag.
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    point = { x: event.clientX, y: event.clientY };
    requestMask();
  }, { passive: true, signal });

  function clearPointer() {
    point = undefined;
    requestMask();
  }
  window.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && !event.relatedTarget) clearPointer();
  }, { passive: true, signal });
  window.addEventListener('blur', clearPointer, { signal });
  reduced.addEventListener('change', requestMask, { signal });
  window.addEventListener('scroll', requestMask, { passive: true, signal });
  window.addEventListener('resize', () => {
    markOverlappingLines();
    requestMask();
  }, { passive: true, signal });

  return () => {
    life.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
