import { createPoseTimeline, duration, type HandPair, type Pose } from './dotHandsTimeline';

type SourceRect = readonly [number, number, number, number];
type TilePair = HandPair<HTMLCanvasElement>;
type HandTransform = ReturnType<typeof handTransform>;

const source = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85';
const sourceRects = [
  [0, .06, .47, .40], [.53, .06, .47, .40],
  [0, .55, .47, .40], [.53, .55, .47, .40],
] as const;
// Replace this URL with a different public path or a static asset import if the sheet moves.
const poseCSource = '/pose-c.jpg';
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
  const poseCMask = Float32Array.from({ length: cols }, (_, i) =>
    smooth(.006, .015, Math.abs((i + .5) / cols - .5)));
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

function handPlacement(grid: Grid, normal: HandTransform, left: boolean, cWeight: number,
  aspectC: number, fingerBottom: number) {
  if (cWeight === 0) return normal;
  const { width, height, portrait } = grid;
  const w = width * (portrait ? .54 : .495);
  const h = w * aspectC;
  const reach = left ? normal.x + width * .045 : width - normal.w + width * .045 - normal.x;
  const bleed = Math.max(0, width * (portrait ? .055 : .01) - reach * .4);
  const x = left ? -bleed : width - w + bleed;
  const nominalY = height * (portrait ? .68 : left ? .62 : .60);
  // Keep the left fingertips and the right arm's outer edge in frame at wider aspect ratios.
  const y = left ? Math.min(nominalY, fingerBottom - h * .465)
    : Math.min(Math.max(nominalY, height * .01 + h * .47), height * .975 - h * .456);
  const target = {
    x, w, h, y,
    pivot: left ? 0 : width,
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

function samplePose(ctx: CanvasRenderingContext2D, grid: Grid, tiles: TilePair,
  normal: HandPair<HandTransform>, upright: HandPair<HandTransform>,
  poses: HandPair<Pose>) {
  const { width, height, cols, rows } = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cols, rows);
  ctx.setTransform(cols / width, 0, 0, rows / height, 0, 0);
  if (poses.includes('C')) ctx.globalCompositeOperation = 'darken';
  for (const [index, pose] of poses.entries()) {
    const hand = pose === 'C' ? upright[index] : normal[index];
    ctx.save();
    ctx.translate(hand.pivot, hand.y);
    ctx.rotate(hand.roll);
    ctx.scale(hand.scale, hand.scale);
    ctx.translate(-hand.pivot, -hand.y);
    ctx.drawImage(tiles[index], hand.x, hand.y - hand.h / 2, hand.w, hand.h);
    ctx.restore();
  }
  return ctx.getImageData(0, 0, cols, rows).data;
}

function makeTextMask(grid: Grid, canvasBox: DOMRect, elements: NodeListOf<HTMLElement>) {
  const range = document.createRange();
  const boxes = [...elements].flatMap((element) => {
    if (element.matches('a, li')) return [element.getBoundingClientRect()];
    range.selectNodeContents(element);
    return [...range.getClientRects()];
  });
  const { cols, rows, step, rowStep } = grid;
  const mask = new Float32Array(cols * rows).fill(1);
  const padding = step * .46 + 4;
  for (const box of boxes) {
    const left = box.left - canvasBox.left - padding;
    const right = box.right - canvasBox.left + padding;
    const top = box.top - canvasBox.top - padding;
    const bottom = box.bottom - canvasBox.top + padding;
    for (let j = Math.max(0, Math.floor((top - 10) / rowStep)); j < rows && j * rowStep < bottom + 10; j++) {
      const y = (j + .5) * rowStep;
      for (let i = Math.max(0, Math.floor((left - 10) / step)); i < cols && i * step < right + 10; i++) {
        const x = (i + .5) * step;
        const distance = Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0));
        const index = j * cols + i;
        mask[index] = Math.min(mask[index], smooth(0, 10, distance));
      }
    }
  }
  return mask;
}

const recorder = window as Window & { __render?: (seconds: number) => void };

export function mountDotHands(canvas: HTMLCanvasElement, reduced: MediaQueryList,
  cSource: string = poseCSource, cRects: HandPair<SourceRect> = poseCRects) {
  const drawingContext = canvas.getContext('2d');
  if (!drawingContext) return;
  const context = drawingContext;
  const [fieldFrom, fieldTo] = [makeField(), makeField()];
  const timeline = createPoseTimeline(hash, smooth);
  // A hash above the trigger threshold keeps the same four windows in A/B-only mode.
  const fallbackTimeline = createPoseTimeline(() => 1, smooth);
  const home = canvas.closest('.hands-home');
  const copy = home?.querySelector<HTMLElement>('.hands-copy');
  const logos = home?.querySelector<HTMLElement>('.hands-logos');
  const protectedCopy = home?.querySelectorAll<HTMLElement>('.hands-copy h1 span, .hands-copy p, .hands-cta a, .hands-logos li');
  let textMask: Float32Array | undefined;
  let fingerBottom = 0;
  let grid: Grid | undefined;
  let abTiles: Record<'A' | 'B', TilePair> | undefined;
  let cTiles: TilePair | undefined;
  let startedAt: number | undefined;
  let lastTime = 0;
  let manual = false;

  function render(seconds: number) {
    if (!grid || !abTiles) return;
    lastTime = Math.max(0, seconds);
    const t = ((lastTime % duration) + duration) % duration;
    const { width, height, step, rowStep, cols, rows, seeds, fades, poseCMask } = grid;
    const angle = 2 * Math.PI * t / duration;
    const [left, right] = (cTiles ? timeline : fallbackTimeline)(lastTime);
    const leftCWeight = poseCWeight(left);
    const rightCWeight = poseCWeight(right);
    const tiles = { ...abTiles, C: cTiles ?? abTiles.A };
    const normal = [handTransform(grid, angle, true), handTransform(grid, angle, false)] as const;
    const upright = [handPlacement(grid, normal[0], true, leftCWeight, tiles.C[0].height / tiles.C[0].width, fingerBottom),
      handPlacement(grid, normal[1], false, rightCWeight, tiles.C[1].height / tiles.C[1].width, fingerBottom)] as const;
    const from = samplePose(fieldFrom, grid, [tiles[left.from][0], tiles[right.from][1]], normal, upright,
      [left.from, right.from]);
    const to = samplePose(fieldTo, grid, [tiles[left.to][0], tiles[right.to][1]], normal, upright,
      [left.to, right.to]);
    const tick = Math.floor(t * 7);
    const baseRadius = step * .46;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (let j = 0; j < rows; j++) {
      const shift = hash(j, tick) > .965 ? Math.round((hash(tick, j) - .5) * 8) : 0;
      const y = (j + .5) * rowStep;
      const releaseSeam = y >= height * .54;
      for (let i = 0; i < cols; i++) {
        const index = j * cols + i;
        const onLeft = i < cols / 2;
        const hand = onLeft ? left : right;
        const mix = hand.mix;
        const seed = seeds[index];
        const useTo = seed < mix;
        const isC = (useTo ? hand.to : hand.from) === 'C';
        const cWeight = onLeft ? leftCWeight : rightCWeight;
        const fade = isC && releaseSeam ? lerp(fades[index], poseCMask[i], cWeight) : fades[index];
        const coverage = isC ? fade * (textMask?.[index] ?? 1) : fade;
        if (!coverage) continue;
        const image = useTo ? to : from;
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
    const box = canvas.getBoundingClientRect();
    const { width, height } = box;
    if (!width || !height) return;
    const logoTop = logos ? logos.getBoundingClientRect().top - box.top - 7 : height;
    fingerBottom = Math.min(logoTop, height * .99);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (grid && grid.width === width && grid.height === height && grid.dpr === dpr) {
      if (protectedCopy) textMask = makeTextMask(grid, box, protectedCopy);
      render(lastTime);
      return;
    }
    grid = makeGrid(width, height, dpr);
    if (protectedCopy) textMask = makeTextMask(grid, box, protectedCopy);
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
    if (startedAt !== undefined) startedAt = performance.now();
    render(0);
  };

  recorder.__render = renderAt;
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (copy) observer.observe(copy);
  if (logos) observer.observe(logos);
  document.fonts.addEventListener('loadingdone', resize);
  window.addEventListener('resize', resize, { passive: true });
  reduced.addEventListener('change', updateMotion);
  resize();

  const sheet = new Image();
  const sheetC = cSource ? new Image() : undefined;
  let cSettled = !sheetC;
  let cTimeout: number | undefined;

  function startWhenReady() {
    if (!abTiles) return;
    if (cSettled && startedAt === undefined) startedAt = performance.now();
    render(lastTime);
  }

  function finishPoseC(result?: TilePair) {
    if (cSettled) return;
    cSettled = true;
    cTiles = result;
    window.clearTimeout(cTimeout);
    if (sheetC) sheetC.onload = sheetC.onerror = null;
    startWhenReady();
  }

  if (sheetC) {
    sheetC.crossOrigin = 'anonymous';
    sheetC.onload = () => finishPoseC([makeTile(sheetC, cRects[0]), makeTile(sheetC, cRects[1])]);
    sheetC.onerror = () => finishPoseC();
    // Show A/B as soon as it is ready. A slow optional image cannot hold autoplay indefinitely.
    cTimeout = window.setTimeout(() => finishPoseC(), 2000);
    sheetC.src = cSource;
  }
  sheet.crossOrigin = 'anonymous';
  sheet.onload = () => {
    abTiles = {
      A: [makeTile(sheet, sourceRects[0]), makeTile(sheet, sourceRects[1])],
      B: [makeTile(sheet, sourceRects[2]), makeTile(sheet, sourceRects[3])],
    };
    startWhenReady();
  };
  sheet.src = source;

  return {
    update() {
      if (startedAt !== undefined && !manual && !reduced.matches) render((performance.now() - startedAt) / 1000);
    },
    dispose() {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', resize);
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', updateMotion);
      sheet.onload = null;
      window.clearTimeout(cTimeout);
      if (sheetC) sheetC.onload = sheetC.onerror = null;
      if (recorder.__render === renderAt) delete recorder.__render;
    },
  };
}
