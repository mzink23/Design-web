import { createPoseTimeline, duration, type HandPair, type Pose } from './dotHandsTimeline';

type SourceRect = readonly [number, number, number, number];
type TilePair = HandPair<HTMLCanvasElement>;
type HandTransform = ReturnType<typeof handTransform>;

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
  const poseCMask = Float32Array.from({ length: cols }, (_, i) =>
    smooth(.005, .012, Math.abs((i + .5) / cols - .5)));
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
  clearTop: number, clearBottom: number) {
  if (cWeight === 0) return normal;
  const x = grid.width * (left ? .365 : .506);
  const w = grid.width * .129;
  const bottom = Math.min(clearBottom, grid.height * (left ? .90 : .895));
  const top = Math.min(bottom, clearTop + (left ? grid.height * .005 : 0));
  const target = {
    x, w, h: bottom - top,
    y: (top + bottom) / 2,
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

function samplePose(ctx: CanvasRenderingContext2D, grid: Grid, tiles: TilePair,
  normal: HandPair<HandTransform>, upright: HandPair<HandTransform>,
  poses: HandPair<Pose>, clearTop: number, builtInC: boolean) {
  const { width, height, cols, rows } = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cols, rows);
  ctx.setTransform(cols / width, 0, 0, rows / height, 0, 0);
  if (poses.includes('C')) ctx.globalCompositeOperation = 'darken';
  for (const [index, pose] of poses.entries()) {
    const hand = pose === 'C' ? upright[index] : normal[index];
    if (hand.h <= 0) continue;
    ctx.save();
    if (pose === 'C') {
      ctx.beginPath();
      ctx.rect(0, clearTop, width, height - clearTop);
      ctx.clip();
    }
    ctx.translate(hand.pivot, hand.y);
    ctx.rotate(hand.roll);
    ctx.scale(hand.scale, hand.scale);
    ctx.translate(-hand.pivot, -hand.y);
    const top = hand.y - hand.h / 2;
    if (builtInC && pose === 'C' && hand.roll === 0 && hand.scale === 1) {
      const gap = poseCFingerGaps[index];
      const pitch = width / cols;
      const column = Math.floor((hand.x + gap.x * hand.w) / pitch);
      // Reserve one grid column for the gap when the five-pixel source slit is subpixel.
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

const poseCTileWidth = 320;
const poseCTileHeight = 560;
const fingerSlit = 5;
const poseCFingerGaps = [
  { x: 224.5 / poseCTileWidth, start: 151 / poseCTileHeight, end: 551 / poseCTileHeight },
  { x: 84.5 / poseCTileWidth, start: 12 / poseCTileHeight, end: 403 / poseCTileHeight },
] as const;

type Curve = readonly [number, number, number, number, number, number];
type ColorStop = readonly [number, string];

function silhouette(x: number, y: number, ...curves: Curve[]) {
  const path = new Path2D();
  path.moveTo(x, y);
  for (const curve of curves) path.bezierCurveTo(...curve);
  path.closePath();
  return path;
}

function paintShape(ctx: CanvasRenderingContext2D, path: Path2D,
  [x0, y0, x1, y1]: readonly [number, number, number, number], stops: readonly ColorStop[]) {
  const tone = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [position, gray] of stops) tone.addColorStop(position, gray);
  ctx.fillStyle = tone;
  ctx.fill(path);
}

function shadeShape(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, gray: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const tone = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  tone.addColorStop(0, gray);
  tone.addColorStop(1, 'transparent');
  ctx.fillStyle = tone;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function crease(ctx: CanvasRenderingContext2D, path: string, width: number, gray: string) {
  ctx.strokeStyle = gray;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(path));
}

function paintFinger(ctx: CanvasRenderingContext2D, path: Path2D,
  near: number, far: number, tip: number, root: number) {
  paintShape(ctx, path, [near, 0, far, 0], [
    [0, '#303030'], [.15, '#555'], [.35, '#888'], [.58, '#999'], [.81, '#858585'], [1, '#505050'],
  ]);
  const middle = (near + far) / 2;
  const side = Math.sign(root - tip);
  ctx.save();
  ctx.clip(path);
  shadeShape(ctx, middle, root, 44, 90, '#222222b5');
  shadeShape(ctx, middle - 2, tip + side * 32, 30, 57, '#b5b5b56a');
  for (const span of [.35, .65]) {
    const y = tip + (root - tip) * span;
    crease(ctx, `M${middle - 17} ${y + 2} Q${middle} ${y - 7} ${middle + 14} ${y}`, 3.1, '#34343466');
    crease(ctx, `M${middle - 12} ${y + 7} Q${middle} ${y + 2} ${middle + 12} ${y + 5}`, 1.8, '#bcbcbc65');
  }
  ctx.restore();
}

function paintDorsal(ctx: CanvasRenderingContext2D) {
  const middle = silhouette(151, 182,
    [151, 158, 167, 147, 192, 151], [210, 151, 222, 166, 222, 192],
    [222, 267, 221, 359, 222, 430], [222, 468, 222, 496, 220, 523],
    [219, 539, 207, 550, 191, 550], [171, 550, 160, 537, 159, 520],
    [157, 472, 154, 395, 153, 344], [152, 293, 151, 238, 151, 182]);
  const index = silhouette(227, 175,
    [231, 155, 249, 152, 274, 160], [295, 166, 306, 186, 306, 217],
    [307, 273, 311, 341, 312, 402], [313, 442, 314, 479, 311, 506],
    [309, 523, 296, 533, 279, 532], [259, 531, 248, 517, 246, 502],
    [241, 460, 234, 394, 231, 341], [228, 286, 227, 233, 227, 175]);
  paintFinger(ctx, middle, 150, 222, 550, 176);
  paintFinger(ctx, index, 227, 314, 532, 181);

  const back = silhouette(9, 125,
    [3, 88, 20, 52, 54, 29], [86, 7, 134, 11, 173, 24],
    [216, 38, 248, 58, 272, 87], [290, 110, 306, 134, 309, 159],
    [312, 186, 305, 210, 290, 233], [278, 251, 253, 256, 235, 245],
    [224, 234, 221, 207, 217, 198], [207, 221, 202, 249, 188, 265],
    [175, 280, 158, 284, 147, 274], [142, 296, 136, 314, 118, 316],
    [103, 318, 91, 306, 88, 289], [81, 300, 66, 305, 55, 299],
    [40, 291, 36, 270, 39, 252], [27, 263, 13, 253, 12, 236],
    [10, 218, 17, 198, 22, 184], [27, 170, 13, 151, 9, 125]);
  paintShape(ctx, back, [24, 274, 249, 85], [
    [0, '#393939'], [.27, '#686868'], [.55, '#858585'], [.76, '#999'], [1, '#7f7f7f'],
  ]);
  ctx.save();
  ctx.clip(back);
  shadeShape(ctx, 135, 91, 124, 93, '#b4b4b45e');
  shadeShape(ctx, 239, 163, 87, 83, '#b4b4b439');
  shadeShape(ctx, 102, 270, 65, 51, '#222222a1');
  shadeShape(ctx, 43, 213, 43, 68, '#272727a3');
  shadeShape(ctx, 178, 246, 22, 47, '#28282870');
  shadeShape(ctx, 250, 218, 41, 51, '#3d3d3d66');
  crease(ctx, 'M37 163 C52 181 53 212 46 237 M76 211 C83 232 81 260 74 278 M117 212 C125 226 126 261 119 283', 5, '#454545b8');
  crease(ctx, 'M86 152 C107 177 117 199 117 227 M125 131 C149 155 159 186 156 216 M174 122 C194 147 201 179 201 204', 4, '#acacac91');
  crease(ctx, 'M45 255 Q57 276 65 272 M98 272 Q110 291 121 285 M143 242 Q157 261 166 256', 3.4, '#999999ac');
  ctx.restore();
}

function paintPalm(ctx: CanvasRenderingContext2D) {
  const index = silhouette(9, 393,
    [10, 312, 11, 241, 13, 189], [15, 119, 16, 85, 17, 49],
    [18, 32, 35, 26, 50, 31], [64, 33, 73, 46, 74, 65],
    [78, 131, 81, 223, 82, 281], [82, 328, 82, 361, 82, 390],
    [81, 411, 63, 421, 45, 418], [24, 416, 8, 409, 9, 393]);
  const middle = silhouette(87, 392,
    [88, 322, 88, 252, 88, 187], [88, 121, 87, 76, 90, 38],
    [91, 20, 107, 10, 124, 12], [144, 14, 153, 29, 156, 45],
    [164, 95, 165, 148, 166, 211], [167, 277, 172, 354, 167, 392],
    [165, 412, 151, 422, 130, 422], [105, 421, 87, 411, 87, 392]);
  paintFinger(ctx, index, 82, 8, 31, 388);
  paintFinger(ctx, middle, 87, 170, 12, 389);

  const palm = silhouette(11, 362,
    [11, 324, 29, 298, 52, 283], [82, 268, 113, 260, 150, 261],
    [190, 258, 230, 271, 269, 294], [294, 308, 305, 331, 301, 361],
    [298, 407, 281, 436, 268, 471], [262, 490, 266, 507, 282, 526],
    [298, 549, 270, 557, 243, 556], [205, 557, 163, 549, 132, 527],
    [103, 508, 96, 482, 81, 457], [60, 425, 23, 418, 11, 362]);
  paintShape(ctx, palm, [8, 368, 286, 429], [
    [0, '#626262'], [.26, '#8d8d8d'], [.50, '#999'], [.69, '#737373'], [1, '#565656'],
  ]);
  ctx.save();
  ctx.clip(palm);
  shadeShape(ctx, 197, 348, 110, 75, '#252525cb');
  shadeShape(ctx, 96, 398, 74, 76, '#acacac8a');
  shadeShape(ctx, 174, 448, 75, 70, '#a3a3a35f');
  crease(ctx, 'M40 391 C91 421 143 418 191 391 M88 437 C117 442 140 461 157 480', 4, '#3838388c');
  crease(ctx, 'M115 504 Q163 511 204 491', 3.1, '#44444476');
  ctx.restore();

  const ring = silhouette(158, 292,
    [161, 265, 176, 238, 203, 237], [226, 235, 242, 253, 244, 277],
    [246, 305, 237, 329, 222, 345], [209, 359, 190, 351, 184, 333],
    [179, 319, 190, 307, 191, 293], [182, 301, 168, 310, 158, 292]);
  const little = silhouette(220, 314,
    [227, 285, 242, 263, 265, 265], [288, 266, 303, 284, 302, 307],
    [302, 329, 290, 351, 280, 366], [266, 385, 243, 384, 239, 363],
    [235, 347, 250, 334, 251, 319], [243, 327, 229, 330, 220, 314]);
  const curled: readonly ColorStop[] = [
    [0, '#999'], [.31, '#787878'], [.54, '#686868'], [.79, '#444'], [1, '#252525'],
  ];
  paintShape(ctx, ring, [192, 238, 214, 352], curled);
  paintShape(ctx, little, [250, 267, 275, 381], curled);
  crease(ctx, 'M183 289 C193 305 209 305 220 292 M239 316 C250 332 265 335 276 317', 5.2, '#252525db');
  crease(ctx, 'M179 276 Q194 264 204 274 M238 305 Q251 293 263 304', 3.4, '#a9a9a973');

  const thumb = silhouette(68, 389,
    [68, 369, 84, 353, 102, 339], [119, 325, 139, 310, 153, 300],
    [168, 289, 190, 289, 202, 301], [214, 312, 211, 325, 199, 332],
    [185, 343, 171, 354, 162, 369], [151, 387, 137, 403, 117, 408],
    [96, 416, 72, 411, 68, 389]);
  paintShape(ctx, thumb, [114, 326, 145, 393], [
    [0, '#a4a4a4'], [.35, '#929292'], [.68, '#777'], [1, '#4c4c4c'],
  ]);
  crease(ctx, 'M82 396 C123 408 146 384 161 363 C172 348 189 338 200 332', 5, '#333333de');
  crease(ctx, 'M158 311 Q173 302 186 310 M86 377 Q111 354 137 339', 3.1, '#a2a2a2a9');
}

function drawPoseC(): TilePair {
  const drawTile = (left: boolean) => {
    const tile = document.createElement('canvas');
    tile.width = poseCTileWidth;
    tile.height = poseCTileHeight;
    const ctx = tile.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, tile.width, tile.height);
    if (left) paintDorsal(ctx);
    else paintPalm(ctx);

    const gap = poseCFingerGaps[left ? 0 : 1];
    ctx.fillStyle = '#fff';
    ctx.fillRect(gap.x * tile.width - fingerSlit / 2, gap.start * tile.height,
      fingerSlit, (gap.end - gap.start) * tile.height);

    const fade = left ? ctx.createLinearGradient(22, 18, 88, 131) : ctx.createLinearGradient(264, 552, 220, 474);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(1, '#ffffff00');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, tile.width, tile.height);
    return tile;
  };
  return [drawTile(true), drawTile(false)];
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
  const cta = home?.querySelector<HTMLElement>('.hands-cta');
  const logos = home?.querySelector<HTMLElement>('.hands-logos');
  let clearTop = 0;
  let clearBottom = 0;
  let grid: Grid | undefined;
  let tiles: Record<Pose, TilePair> | undefined;
  let startedAt = 0;
  let lastTime = 0;
  let manual = false;
  let builtInC = !cSource;

  function render(seconds: number) {
    if (!grid || !tiles) return;
    lastTime = Math.max(0, seconds);
    const t = ((lastTime % duration) + duration) % duration;
    const { width, height, step, rowStep, cols, rows, seeds, fades, poseCMask } = grid;
    const angle = 2 * Math.PI * t / duration;
    const [left, right] = timeline(lastTime);
    const leftCWeight = poseCWeight(left);
    const rightCWeight = poseCWeight(right);
    const normal = [handTransform(grid, angle, true), handTransform(grid, angle, false)] as const;
    const upright = [handPlacement(grid, normal[0], true, leftCWeight, clearTop, clearBottom),
      handPlacement(grid, normal[1], false, rightCWeight, clearTop, clearBottom)] as const;
    const from = samplePose(fieldFrom, grid, [tiles[left.from][0], tiles[right.from][1]], normal, upright,
      [left.from, right.from], clearTop, builtInC);
    const to = samplePose(fieldTo, grid, [tiles[left.to][0], tiles[right.to][1]], normal, upright,
      [left.to, right.to], clearTop, builtInC);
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
        const hand = onLeft ? left : right;
        const mix = hand.mix;
        const seed = seeds[index];
        const useTo = seed < mix;
        const isC = (useTo ? hand.to : hand.from) === 'C';
        if (isC && (y < clearTop + baseRadius || y > clearBottom - baseRadius)) continue;
        const cWeight = onLeft ? leftCWeight : rightCWeight;
        const coverage = isC ? lerp(fades[index], poseCMask[i], cWeight) : fades[index];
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
        // Recover the space lost when the narrow center mask falls between grid columns.
        const x = (i + .5) * step + (isC ? (onLeft ? 1 : -1) * step * .5 * cWeight : 0);
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
    context.fill();
  }

  function resize() {
    const { width, height, top } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const buttonClearance = cta ? cta.getBoundingClientRect().bottom - top + 12 : 0;
    clearTop = clamp(buttonClearance, height * .555, height);
    const logosClearance = logos ? logos.getBoundingClientRect().top - top - 8 : height;
    clearBottom = clamp(logosClearance, clearTop, height * .905);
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
  if (cta) observer.observe(cta);
  if (logos) observer.observe(logos);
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
      if (recorder.__render === renderAt) delete recorder.__render;
    },
  };
}
