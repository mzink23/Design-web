import { drawPoseC, poseCFingerGaps } from './dotHandsPoseC';
import { createPoseTimeline, duration, type HandPair, type Pose } from './dotHandsTimeline';

type SourceRect = readonly [number, number, number, number];
type TilePair = HandPair<HTMLCanvasElement>;
type CopyFit = { rise: number; scale: number };

const source = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85';
const sourceRects = [
  [0, .06, .47, .40], [.53, .06, .47, .40],
  [0, .55, .47, .40], [.53, .55, .47, .40],
] as const;
const poseCSource = '';
const poseCRects: HandPair<SourceRect> = [[0, 0, .5, 1], [.5, 0, .5, 1]];
const aspect = (.40 * 1520) / (.47 * 2688);

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function smooth(a: number, b: number, x: number) {
  const value = clamp((x - a) / (b - a), 0, 1);
  return value * value * (3 - 2 * value);
}

function makeTile(image: HTMLImageElement, [x, y, width, height]: SourceRect) {
  const tile = document.createElement('canvas');
  tile.width = 420;
  tile.height = Math.round(tile.width * height * image.naturalHeight / (width * image.naturalWidth));
  const context = tile.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, x * image.naturalWidth, y * image.naturalHeight,
    width * image.naturalWidth, height * image.naturalHeight, 0, 0, tile.width, tile.height);
  return tile;
}

function makeField() {
  const field = document.createElement('canvas');
  return field.getContext('2d', { willReadFrequently: true })!;
}

function makeGrid(width: number, height: number, dpr: number) {
  const portrait = height > width;
  const step = Math.max(5, width / 205);
  const rowStep = step * 2.05;
  const cols = Math.ceil(width / step);
  const rows = Math.ceil(height / rowStep);
  const seeds = new Float32Array(cols * rows);
  const fades = new Float32Array(cols * rows);
  const poseCMask = Uint8Array.from({ length: cols }, (_, i) =>
    Number(Math.abs((i + .5) / cols - .5) >= .025));
  for (let j = 0; j < rows; j++) {
    const rowBias = .45 * hash(j * 3.1, 7.7);
    const y = ((j + .5) * rowStep / height - (portrait ? .33 : .385)) / .085;
    for (let i = 0; i < cols; i++) {
      const index = j * cols + i;
      const center = Math.abs((i + .5) / cols - .5);
      seeds[index] = .55 * hash(i, j) + rowBias;
      fades[index] = smooth(.035, .11, center) * smooth(.85, 1.25, Math.hypot(center / (portrait ? .44 : .2), y));
    }
  }
  return { width, height, dpr, portrait, step, rowStep, cols, rows, seeds, fades, poseCMask };
}

type Grid = ReturnType<typeof makeGrid>;

function handTransform({ width, height, portrait }: Grid, angle: number, left: boolean) {
  const phase = left ? 0 : Math.PI;
  const w = width * (portrait ? .66 : .53);
  const y = height * (portrait ? .66 : .54);
  const reach = (.035 * Math.sin(angle + phase) + .012 * Math.sin(2 * angle + 1.3 + phase)) * width;
  return {
    w, h: w * aspect, y,
    x: left ? reach - width * .045 : width - w + width * .045 - reach,
    pivot: left ? 0 : width,
    scale: 1 + .07 * Math.sin(angle + .9 + phase),
    roll: (left ? 1 : -1) * .045 * Math.sin(angle + 2.1 + phase),
  };
}

function poseCWeight({ from, to, mix }: { from: Pose; to: Pose; mix: number }) {
  return lerp(Number(from === 'C'), Number(to === 'C'), mix);
}

function handPlacement(grid: Grid, angle: number, left: boolean, cWeight: number) {
  const normal = handTransform(grid, angle, left);
  if (cWeight === 0) return normal;
  const x = grid.width * (left ? .28 : .53);
  const w = grid.width * .19;
  const target = {
    x, w, h: grid.height * .44,
    y: grid.height * (left ? .66 : .60),
    pivot: x + w / 2,
    scale: 1,
    roll: 0,
  };
  if (cWeight === 1) return target;
  return {
    x: lerp(normal.x, target.x, cWeight),
    w: lerp(normal.w, target.w, cWeight),
    h: lerp(normal.h, target.h, cWeight),
    y: lerp(normal.y, target.y, cWeight),
    pivot: lerp(normal.pivot, target.pivot, cWeight),
    scale: lerp(normal.scale, target.scale, cWeight),
    roll: lerp(normal.roll, target.roll, cWeight),
  };
}

function fitCopy(copy: HTMLElement, nav: HTMLElement, artworkTop: number): CopyFit {
  const top = copy.offsetTop;
  const lowestBottom = artworkTop - 15;
  const height = copy.offsetHeight;
  const nextTop = Math.min(top, Math.max(nav.offsetTop + nav.offsetHeight + 12, lowestBottom - height));
  return { rise: top - nextTop, scale: clamp((lowestBottom - nextTop) / height, .58, 1) };
}

function samplePose(ctx: CanvasRenderingContext2D, grid: Grid, tiles: TilePair,
  hands: HandPair<ReturnType<typeof handTransform>>, poses: HandPair<Pose>, builtInC: boolean) {
  const { width, height, cols, rows } = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cols, rows);
  ctx.setTransform(cols / width, 0, 0, rows / height, 0, 0);
  if (poses.includes('C')) ctx.globalCompositeOperation = 'darken';
  for (const [index, hand] of hands.entries()) {
    ctx.save();
    ctx.translate(hand.pivot, hand.y);
    ctx.rotate(hand.roll);
    ctx.scale(hand.scale, hand.scale);
    ctx.translate(-hand.pivot, -hand.y);
    const top = hand.y - hand.h / 2;
    if (builtInC && poses[index] === 'C' && hand.roll === 0 && hand.scale === 1) {
      const gap = poseCFingerGaps[index];
      const pitch = width / cols;
      const column = Math.floor((hand.x + gap.x * hand.w) / pitch);
      // Preserve a white sample through the physical seven-pixel gap after downsampling.
      ctx.beginPath();
      ctx.rect(hand.x, top, hand.w, hand.h);
      ctx.rect(column * pitch, top + gap.start * hand.h, pitch, (gap.end - gap.start) * hand.h);
      ctx.clip('evenodd');
    }
    ctx.drawImage(tiles[index], hand.x, top, hand.w, hand.h);
    ctx.restore();
  }
  return ctx.getImageData(0, 0, cols, rows).data;
}

const recorder = window as Window & { __render?: (seconds: number) => void };

export function mountDotHands(canvas: HTMLCanvasElement, reduced: MediaQueryList,
  cSource: string = poseCSource, cRects: HandPair<SourceRect> = poseCRects) {
  const drawingContext = canvas.getContext('2d');
  if (!drawingContext) return;
  const context = drawingContext;
  const [fieldFrom, fieldTo] = [makeField(), makeField()];
  const timeline = createPoseTimeline(hash, smooth);
  const home = canvas.closest('.hands-home');
  const copy = home?.querySelector<HTMLElement>('.hands-copy');
  const nav = home?.querySelector<HTMLElement>('.hands-nav');
  let copyFits: HandPair<CopyFit> | undefined;
  let grid: Grid | undefined;
  let tiles: Record<Pose, TilePair> | undefined;
  let startedAt = 0;
  let lastTime = 0;
  let manual = false;
  let builtInC = !cSource;

  function moveCopy(leftWeight: number, rightWeight: number) {
    if (!copy || !copyFits) return;
    if (leftWeight === 0 && rightWeight === 0) {
      copy.style.removeProperty('transform');
      return;
    }
    const [left, right] = copyFits;
    const rise = Math.max(left.rise * leftWeight, right.rise * rightWeight);
    const scale = Math.min(lerp(1, left.scale, leftWeight), lerp(1, right.scale, rightWeight));
    copy.style.transform = `translate(-50%, ${-rise}px) scale(${scale})`;
  }

  function render(seconds: number) {
    if (!grid || !tiles) return;
    lastTime = Math.max(0, seconds);
    const t = ((lastTime % duration) + duration) % duration;
    const { width, height, step, rowStep, cols, rows, seeds, fades, poseCMask } = grid;
    const angle = 2 * Math.PI * t / duration;
    const [left, right] = timeline(lastTime);
    const leftCWeight = poseCWeight(left);
    const rightCWeight = poseCWeight(right);
    moveCopy(leftCWeight, rightCWeight);
    const hands = [handPlacement(grid, angle, true, leftCWeight),
      handPlacement(grid, angle, false, rightCWeight)] as const;
    const from = samplePose(fieldFrom, grid, [tiles[left.from][0], tiles[right.from][1]], hands,
      [left.from, right.from], builtInC);
    const to = samplePose(fieldTo, grid, [tiles[left.to][0], tiles[right.to][1]], hands,
      [left.to, right.to], builtInC);
    const mixLeft = left.mix;
    const mixRight = right.mix;
    const tick = Math.floor(t * 7);
    const baseRadius = step * .46;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (let j = 0; j < rows; j++) {
      const shift = hash(j, tick) > .965 ? Math.round((hash(tick, j) - .5) * 8) : 0;
      const y = (j + .5) * rowStep;
      for (let i = 0; i < cols; i++) {
        const index = j * cols + i;
        const onLeft = i < cols / 2;
        const cWeight = onLeft ? leftCWeight : rightCWeight;
        const coverage = lerp(fades[index], poseCMask[i], cWeight);
        if (!coverage) continue;
        const mix = onLeft ? mixLeft : mixRight;
        const seed = seeds[index];
        const image = seed < mix ? to : from;
        const sample = (j * cols + clamp(i - shift, 0, cols - 1)) * 4;
        let value = clamp((1 - image[sample] / 255 - .16) / .42, 0, 1);
        if (value < .13) continue;
        if (mix > .001 && mix < .999) {
          const edge = Math.abs(seed - mix);
          if (edge < .12) {
            value *= edge / .12;
            if (hash(i + tick, j) <= .4) value *= .3;
          }
        }
        value *= coverage * (.86 + .14 * Math.sin(t * 3.2 + seed * 40));
        const level = value >= .87 ? 1 : value >= .65 ? .78 : value >= .39 ? .52 : value >= .13 ? .38 : 0;
        if (!level) continue;
        const radius = baseRadius * level;
        const x = (i + .5) * step;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
    context.fill();
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    if (copy && nav) copyFits = [fitCopy(copy, nav, height * .458), fitCopy(copy, nav, height * .397)];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (grid && grid.width === width && grid.height === height && grid.dpr === dpr) {
      render(lastTime);
      return;
    }
    grid = makeGrid(width, height, dpr);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.fillStyle = '#0d0d0d';
    for (const field of [fieldFrom, fieldTo]) {
      field.canvas.width = grid.cols;
      field.canvas.height = grid.rows;
      field.imageSmoothingQuality = 'high';
    }
    render(lastTime);
  }

  const renderAt = (seconds: number) => {
    if (!Number.isFinite(seconds)) return;
    manual = true;
    lastTime = seconds;
    render(seconds);
  };
  const updateMotion = () => {
    if (manual) return;
    startedAt = performance.now();
    render(0);
  };

  recorder.__render = renderAt;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (copy) observer.observe(copy);
  window.addEventListener('resize', resize, { passive: true });
  reduced.addEventListener('change', updateMotion);
  resize();

  const sheet = new Image();
  const cSheet = cSource ? new Image() : undefined;
  let original: Pick<Record<Pose, TilePair>, 'A' | 'B'> | undefined;
  let poseC = cSheet ? undefined : drawPoseC();

  function startWhenReady() {
    if (!original || !poseC) return;
    tiles = { ...original, C: poseC };
    startedAt = performance.now();
    render(lastTime);
  }

  if (cSheet) {
    cSheet.crossOrigin = 'anonymous';
    cSheet.onload = () => {
      poseC = [makeTile(cSheet, cRects[0]), makeTile(cSheet, cRects[1])];
      startWhenReady();
    };
    cSheet.onerror = () => {
      builtInC = true;
      poseC = drawPoseC();
      startWhenReady();
    };
    cSheet.src = cSource;
  }
  sheet.crossOrigin = 'anonymous';
  sheet.onload = () => {
    original = {
      A: [makeTile(sheet, sourceRects[0]), makeTile(sheet, sourceRects[1])],
      B: [makeTile(sheet, sourceRects[2]), makeTile(sheet, sourceRects[3])],
    };
    startWhenReady();
  };
  sheet.src = source;

  return {
    update() {
      if (tiles && !manual && !reduced.matches) render((performance.now() - startedAt) / 1000);
    },
    dispose() {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', updateMotion);
      sheet.onload = null;
      if (cSheet) cSheet.onload = cSheet.onerror = null;
      copy?.style.removeProperty('transform');
      if (recorder.__render === renderAt) delete recorder.__render;
    },
  };
}
