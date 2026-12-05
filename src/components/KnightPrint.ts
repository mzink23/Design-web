import '../styles/knight-print.css';

const source = `${import.meta.env.BASE_URL}assets/knight-in-flowers.png?v=watercolor`;
const rasterWidth = 1440;
const whiteThreshold = 245; // Pixels above this value in all three RGB channels become transparent.
const cellSize = 6; // Grid spacing in pixels at the raster's reference width.
const glyphs = '@#%*+=-:.';
const glyphColor = '#2c3e50';

type PrintLayers = { illustration: HTMLCanvasElement; ascii: HTMLCanvasElement; aspectRatio: number };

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

  const ascii = createLayer(illustration.width, illustration.height);
  const asciiContext = ascii.getContext('2d')!;
  asciiContext.scale(ascii.width / rasterWidth, ascii.height / rasterHeight);
  asciiContext.fillStyle = glyphColor;
  asciiContext.font = `600 ${cellSize + 2}px monospace`;
  asciiContext.textAlign = 'center';
  asciiContext.textBaseline = 'middle';

  for (let y = cellSize / 2; y < rasterHeight; y += cellSize) {
    const row = Math.floor(y / rasterHeight * height) * width;
    for (let x = cellSize / 2; x < rasterWidth; x += cellSize) {
      const pixel = (row + Math.floor(x / rasterWidth * width)) * 4;
      const alpha = data[pixel + 3];
      if (!alpha) continue;
      const luminance = .2126 * data[pixel] + .7152 * data[pixel + 1] + .0722 * data[pixel + 2];
      const glyph = glyphs[Math.min(glyphs.length - 1, Math.floor(luminance / 256 * glyphs.length))];
      asciiContext.globalAlpha = alpha / 255;
      asciiContext.fillText(glyph, x, y);
    }
  }

  return { illustration, ascii, aspectRatio };
}

function copyLayer(target: HTMLCanvasElement, raster: HTMLCanvasElement) {
  target.width = raster.width;
  target.height = raster.height;
  target.getContext('2d')!.drawImage(raster, 0, 0);
}

export function mountKnightPrint(surface: HTMLElement) {
  const illustration = surface.querySelector<HTMLCanvasElement>('.knight-print__image')!;
  const ascii = surface.querySelector<HTMLCanvasElement>('.knight-print__ascii')!;
  const lines = surface.closest('.pencil-reading')?.querySelectorAll('.line-item');
  const life = new AbortController();
  const { signal } = life;
  let point: { x: number; y: number } | undefined;
  let nearViewport = false;
  let ready = false;
  let loading = false;
  let frame = 0;

  function updateMask() {
    frame = 0;
    if (!point || !nearViewport) {
      surface.removeAttribute('data-ascii-hover');
      return;
    }
    const bounds = surface.getBoundingClientRect();
    const x = point.x - bounds.left;
    const y = point.y - bounds.top;
    const inside = x >= 0 && y >= 0 && x < bounds.width && y < bounds.height;
    if (inside) {
      surface.style.setProperty('--ascii-x', `${x}px`);
      surface.style.setProperty('--ascii-y', `${y}px`);
    }
    surface.toggleAttribute('data-ascii-hover', inside);
  }

  function requestMask() {
    if (ready && nearViewport && !frame) frame = requestAnimationFrame(updateMask);
  }

  function markOverlappingLines() {
    if (!ready) return;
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
      surface.removeAttribute('data-ascii-hover');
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
        surface.style.aspectRatio = String(layers.aspectRatio);
        copyLayer(illustration, layers.illustration);
        copyLayer(ascii, layers.ascii);
        ready = true;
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
    surface.removeAttribute('data-ascii-hover');
  }
  window.addEventListener('pointerout', event => {
    if (event.pointerType === 'mouse' && !event.relatedTarget) clearPointer();
  }, { passive: true, signal });
  window.addEventListener('blur', clearPointer, { signal });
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
