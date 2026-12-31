import { createPoseTimeline, duration, poseBlendDuration, type HandPair, type Pose, type PoseFrame } from './dotHandsTimeline';
import { createHandTitle } from './HandTitle';

type SourceRect = readonly [number, number, number, number];
type TilePair = HandPair<HTMLCanvasElement>;
type HandTransform = ReturnType<typeof handTransform>;
type PhotoColumn = { x: number; top: number; bottom: number };
type TitleBounds = { left: number; right: number; top: number; bottom: number };
type PoseOverride = {
  from: HandPair<PoseFrame>;
  start: number;
  settled: number;
  release: number;
  resumeTime: number;
  titleFrom: number;
};

const titleRise = .44;
const titleReturn = .48;
const poseCHold = 10;
const cFrame = { from: 'C', to: 'C', mix: 0 } as const;
const cPair = [cFrame, cFrame] as const;

const source = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261030_025250_100df7b8-31fd-4614-aa4a-c1b7d5b6b273.png&w=1600&q=85';
const sourceRects = [
  [0, .06, .47, .40], [.53, .06, .47, .40],
  [0, .55, .47, .40], [.53, .55, .47, .40],
] as const;
// Replace this URL with a different public path or a static asset import if the sheet moves.
const poseCSource = `${import.meta.env.BASE_URL}pose-c.jpg`;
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

function dissolveOpacity(seed: number, mix: number, column: number, row: number, tick: number) {
  const edge = Math.abs(seed - mix);
  if (mix <= .001 || mix >= .999 || edge >= .12) return 1;
  return (edge / .12) * (hash(column + tick, row) <= .4 ? .3 : 1);
}

function titleSpring(progress: number) {
  // Normalize the damped travel so the last frame still moves as the last glyph resolves.
  const response = 4 * progress;
  return (1 - (1 + response) * Math.exp(-response)) / (1 - 5 * Math.exp(-4));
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
  for (let j = 0; j < rows; j++) {
    const rowBias = .45 * hash(j * 3.1, 7.7);
    for (let i = 0; i < cols; i++) {
      seeds[j * cols + i] = .55 * hash(i, j) + rowBias;
    }
  }
  return { width, height, dpr, portrait, step, rowStep, cols, rows, seeds };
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

function fitNormalHand({ width, height, step }: Grid, hand: HandTransform, titleBottom: number) {
  // Reserve room for both A/B silhouettes, including their idle scale and roll.
  // Use the resting title bounds so neither hand jumps when the text folds.
  const padding = 2 * step;
  const top = titleBottom + padding;
  const halfSpan = .54;
  const h = Math.min(hand.h, (height - top - padding) / (2 * halfSpan));
  const w = h / aspect;
  const y = Math.max(hand.y, top + halfSpan * h);
  // On portrait screens put the extra width at the wrist, keeping the fingers apart.
  const left = hand.pivot === 0;
  const offset = left ? hand.x : width - hand.w - hand.x;
  const reach = Math.min(w, width * .53) + offset;
  return { ...hand, w, h, y, x: left ? reach - w : width - reach };
}

function poseCWeight({ from, to, mix }: { from: Pose; to: Pose; mix: number }) {
  return lerp(Number(from === 'C'), Number(to === 'C'), mix);
}

function handPlacement(grid: Grid, normal: HandTransform, left: boolean, cWeight: number, aspectC: number) {
  if (cWeight === 0) return normal;
  const { width, height, portrait } = grid;
  const nominalWidth = width * (portrait ? .54 : .495);
  const w = Math.min(nominalWidth, height * 1.09 / aspectC);
  const h = w * aspectC;
  const reach = left ? normal.x + width * .045 : width - normal.w + width * .045 - normal.x;
  const bleed = Math.max(0, width * (portrait ? .055 : .01) - reach * .4);
  const x = left ? nominalWidth - w - bleed : width - nominalWidth + bleed;
  const nominalY = height * (portrait ? .68 : left ? .62 : .60);
  // Keep the left fingertips and the right arm's outer edge in frame at wider aspect ratios.
  const y = left ? Math.min(nominalY, height * .99 - h * .465)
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

function sampleHand(ctx: CanvasRenderingContext2D, grid: Grid, tile: HTMLCanvasElement, hand: HandTransform) {
  const { width, height, cols, rows } = grid;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cols, rows);
  ctx.setTransform(cols / width, 0, 0, rows / height, 0, 0);
  ctx.translate(hand.pivot, hand.y);
  ctx.rotate(hand.roll);
  ctx.scale(hand.scale, hand.scale);
  ctx.translate(-hand.pivot, -hand.y);
  ctx.drawImage(tile, hand.x, hand.y - hand.h / 2, hand.w, hand.h);
  return ctx.getImageData(0, 0, cols, rows).data;
}

function photoProfile(tile: HTMLCanvasElement) {
  const { width, height } = tile;
  const pixels = tile.getContext('2d')!.getImageData(0, 0, width, height).data;
  const columns: PhotoColumn[] = [];
  for (let x = 0; x < width; x++) {
    let top = height;
    let bottom = -1;
    for (let y = 0; y < height; y++) {
      if (pixels[(y * width + x) * 4] > 200) continue;
      top = Math.min(top, y);
      bottom = y;
    }
    if (bottom >= 0) columns.push({ x: (x + .5) / width, top: top / height, bottom: (bottom + 1) / height });
  }
  return columns;
}

function photoSpan(hand: HandTransform, columns: PhotoColumn[], left: number, right: number) {
  let top = Infinity;
  let bottom = -Infinity;
  const sin = Math.sin(hand.roll) * hand.scale;
  const cos = Math.cos(hand.roll) * hand.scale;
  for (const column of columns) {
    const x = hand.x + column.x * hand.w - hand.pivot;
    const y0 = (column.top - .5) * hand.h;
    const y1 = (column.bottom - .5) * hand.h;
    const x0 = hand.pivot + x * cos - y0 * sin;
    const x1 = hand.pivot + x * cos - y1 * sin;
    if (Math.max(x0, x1) < left || Math.min(x0, x1) > right) continue;
    top = Math.min(top, hand.y + x * sin + y0 * cos);
    bottom = Math.max(bottom, hand.y + x * sin + y1 * cos);
  }
  return { top, bottom };
}

function titleClearance(hand: HandTransform, profile: PhotoColumn[], lines: TitleBounds[],
  lift: number, padding: number) {
  let clearance = 0;
  for (const line of lines) {
    const { top, bottom } = photoSpan(hand, profile, line.left - padding, line.right + padding);
    const lineBottom = line.bottom - lift + padding;
    if (top < lineBottom && bottom > line.top - lift - padding) {
      clearance = Math.max(clearance, lineBottom - top);
    }
  }
  return clearance;
}

const recorder = window as Window & { __render?: (seconds: number) => void };

export function mountDotHands(canvas: HTMLCanvasElement, reduced: MediaQueryList,
  cSource: string = poseCSource, cRects: HandPair<SourceRect> = poseCRects) {
  const drawingContext = canvas.getContext('2d');
  if (!drawingContext) return;
  const context = drawingContext;
  const field = makeField();
  const timeline = createPoseTimeline(hash, smooth);
  // A hash above the trigger threshold keeps the same four windows in A/B-only mode.
  const fallbackTimeline = createPoseTimeline(() => 1, smooth);
  const home = canvas.closest('.hands-home');
  const copy = home?.querySelector<HTMLElement>('.hands-copy');
  const heading = copy?.querySelector('h1');
  const headline = heading && createHandTitle(heading);
  const nav = home?.querySelector<HTMLElement>('.hands-nav');
  const poseTrigger = home?.querySelector<HTMLButtonElement>('.hands-pose-trigger');
  let title: TitleBounds[] = [];
  let titleBottom = 0;
  let titleLift = 0;
  let appliedLift = 0;
  let grid: Grid | undefined;
  let abTiles: Record<'A' | 'B', TilePair> | undefined;
  let cTiles: TilePair | undefined;
  let cProfiles: HandPair<PhotoColumn[]> | undefined;
  let startedAt: number | undefined;
  let lastTime = 0;
  let lastFrames = timeline(0);
  let manual = false;
  let timelineOffset = 0;
  let poseOverride: PoseOverride | undefined;
  let releaseTimer: number | undefined;
  let titleReleasedAt: number | undefined;

  function measureTitle(box: DOMRect, layout: Grid) {
    title = [];
    titleBottom = 0;
    titleLift = 0;
    if (!copy || !headline) return;

    for (const rect of headline.measure()) {
      title.push({
        left: rect.left - box.left, right: rect.right - box.left,
        top: rect.top - box.top + appliedLift, bottom: rect.bottom - box.top + appliedLift,
      });
    }
    if (!title.length) return;
    titleBottom = Math.max(...title.map(line => line.bottom));
    if (!cTiles || !cProfiles) return;
    const navBottom = nav ? nav.getBoundingClientRect().bottom - box.top : 0;
    const liftLimit = Math.max(0, Math.min(...title.map(line => line.top)) - navBottom - 12);

    // Reserve the largest clearance across the hand's idle motion for one steady title position.
    for (const [index, tile] of cTiles.entries()) {
      const left = index === 0;
      for (let sample = 0; sample < 8; sample++) {
        const normal = handTransform(layout, sample * Math.PI / 4, left);
        for (const weight of [.5, 1]) {
          const hand = handPlacement(layout, normal, left, weight, tile.height / tile.width);
          titleLift = Math.max(titleLift, titleClearance(hand, cProfiles[index], title, 0, layout.step * 2));
        }
      }
    }
    // Even on portrait screens where the hands need no clearance, lift by half a line.
    titleLift = Math.min(liftLimit, Math.max(titleLift, copy.offsetHeight / 4));
  }

  function updateTitle(seconds: number) {
    if (!copy || !headline || !cProfiles) return;
    const episode = poseOverride ? undefined : timeline.episodeAt(seconds);
    let progress = 0;
    if (poseOverride) {
      progress = reduced.matches ? 1 : poseOverride.titleFrom + (lastTime - poseOverride.start) / titleRise;
    } else if (episode) {
      progress = reduced.matches ? Number(seconds < episode.end)
        : Math.min((seconds - episode.start) / titleRise, 1 - (seconds - episode.end) / titleReturn);
    }
    if (!reduced.matches && titleReleasedAt !== undefined) {
      progress = Math.max(progress, 1 - (lastTime - titleReleasedAt) / titleReturn);
    }
    // Use one clock for the translation, fold and glyph changes, including reversals.
    progress = clamp(Math.round(progress * 1e6) / 1e6, 0, 1);
    const lift = titleLift * titleSpring(progress);
    headline.paint(progress);
    if (lift !== appliedLift) {
      copy.style.translate = lift ? `0 ${-lift}px` : '';
      appliedLift = lift;
    }
  }

  function render(seconds: number) {
    if (!grid || !abTiles) return;
    lastTime = Math.max(0, seconds);
    const t = ((lastTime % duration) + duration) % duration;
    const { width, height, step, rowStep, cols, rows, seeds } = grid;
    const angle = 2 * Math.PI * t / duration;
    const poseTime = lastTime + (manual ? 0 : timelineOffset);
    let entryMix = 0;
    if (!poseOverride) {
      lastFrames = (cTiles ? timeline : fallbackTimeline)(poseTime);
    } else if (!reduced.matches && lastTime < poseOverride.settled) {
      lastFrames = poseOverride.from;
      entryMix = smooth(poseOverride.start, poseOverride.settled, lastTime);
    } else if (lastTime < poseOverride.release) {
      lastFrames = cPair;
    } else {
      const { release, resumeTime } = poseOverride;
      const frame: PoseFrame = {
        from: 'C', to: timeline(resumeTime)[0].to, mix: smooth(release, release + poseBlendDuration, lastTime),
      };
      lastFrames = [frame, frame];
    }
    const [left, right] = lastFrames;
    updateTitle(poseTime);
    const tiles = { ...abTiles, C: cTiles ?? abTiles.A };
    const motion = [handTransform(grid, angle, true), handTransform(grid, angle, false)] as const;
    const normal = [
      fitNormalHand(grid, motion[0], titleBottom),
      fitNormalHand(grid, motion[1], titleBottom),
    ] as const;
    const weights = [lerp(poseCWeight(left), 1, entryMix), lerp(poseCWeight(right), 1, entryMix)] as const;
    const upright = [
      handPlacement(grid, motion[0], true, weights[0], tiles.C[0].height / tiles.C[0].width),
      handPlacement(grid, motion[1], false, weights[1], tiles.C[1].height / tiles.C[1].width),
    ] as const;
    if (title.length && cProfiles) {
      for (const [index, weight] of weights.entries()) {
        if (weight === 0) continue;
        // On wide screens the header limits the title lift, so clear any remaining overlap below it.
        upright[index].y += titleClearance(upright[index], cProfiles[index], title, appliedLift, step * 2);
      }
    }
    const tick = Math.floor(t * 7);
    // A fingertip can cross the viewport midpoint. Dissolve each hand on its own
    // timeline before combining the dots, so white margins cannot erase its partner.
    const layout = grid;
    const [leftInk, rightInk] = lastFrames.map(({ from, to, mix }, side) => {
      const read = (pose: Pose) => sampleHand(field, layout, tiles[pose][side],
        pose === 'C' ? upright[side] : normal[side]);
      const start = read(from);
      const end = from === to ? start : read(to);
      // A manual trigger may interrupt an existing transition.
      const entry = entryMix > 0 ? (from === 'C' ? start : to === 'C' ? end : read('C')) : undefined;
      return (sample: number, seed: number, i: number, j: number) => {
        const useTo = seed < mix;
        const entering = entry && seed < entryMix;
        const image = entering ? entry : useTo ? end : start;
        let value = clamp((1 - image[sample] / 255 - .16) / .42, 0, 1);
        if (value < .13) return 0;
        if (!entering) value *= lerp(dissolveOpacity(seed, mix, i, j, tick), 1, entryMix);
        if (entry && (useTo ? to : from) !== 'C') value *= dissolveOpacity(seed, entryMix, i, j, tick);
        return value;
      };
    });
    const baseRadius = step * .46;
    context.clearRect(0, 0, width, height);
    context.beginPath();
    for (let j = 0; j < rows; j++) {
      const shift = hash(j, tick) > .965 ? Math.round((hash(tick, j) - .5) * 8) : 0;
      const y = (j + .5) * rowStep;
      for (let i = 0; i < cols; i++) {
        const seed = seeds[j * cols + i];
        const sample = (j * cols + clamp(i - shift, 0, cols - 1)) * 4;
        let value = Math.max(leftInk(sample, seed, i, j), rightInk(sample, seed, i, j));
        if (value < .13) continue;
        value *= .86 + .14 * Math.sin(t * 3.2 + seed * 40);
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
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (grid && grid.width === width && grid.height === height && grid.dpr === dpr) {
      measureTitle(box, grid);
      render(lastTime);
      return;
    }
    grid = makeGrid(width, height, dpr);
    measureTitle(box, grid);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.fillStyle = '#0d0d0d';
    field.canvas.width = grid.cols;
    field.canvas.height = grid.rows;
    field.imageSmoothingQuality = 'high';
    render(lastTime);
  }

  function clearForcedPose() {
    window.clearTimeout(releaseTimer);
    poseOverride = undefined;
  }

  function releaseDeadline(start: number, release: number) {
    return start + (release + (reduced.matches ? 0 : poseBlendDuration)) * 1000;
  }

  function renderLive(now: number) {
    if (startedAt === undefined || manual) return;
    const seconds = (now - startedAt) / 1000;
    if (poseOverride && now >= releaseDeadline(startedAt, poseOverride.release)) {
      // Rejoin at a settled A/B pair so neither hand jumps after leaving C together.
      timelineOffset = poseOverride.resumeTime - seconds;
      titleReleasedAt = seconds;
      clearForcedPose();
    }
    render(seconds);
  }

  function scheduleRelease(now: number) {
    if (!poseOverride || startedAt === undefined) return;
    const deadline = releaseDeadline(startedAt, poseOverride.release);
    window.clearTimeout(releaseTimer);
    releaseTimer = window.setTimeout(() => renderLive(Math.max(deadline, performance.now())), Math.max(0, deadline - now));
  }

  const triggerPoseC = () => {
    if (!abTiles || !cTiles || startedAt === undefined) return;
    const now = performance.now();
    if (manual) {
      startedAt = now - lastTime * 1000;
      timelineOffset = 0;
      manual = false;
    }
    const seconds = (now - startedAt) / 1000;
    titleReleasedAt = undefined;
    if (!poseOverride || seconds >= poseOverride.release) {
      const settledInC = lastFrames.every(frame => frame.from === 'C' && frame.to === 'C');
      const settled = seconds + (reduced.matches || settledInC ? 0 : poseBlendDuration);
      poseOverride = {
        from: lastFrames, start: seconds, settled, release: 0, resumeTime: 0,
        titleFrom: headline?.progress ?? 0,
      };
    }
    poseOverride.release = Math.max(seconds, poseOverride.settled) + poseCHold;
    poseOverride.resumeTime = timeline.nextSharedNormalTime(poseOverride.release + poseBlendDuration + timelineOffset);
    scheduleRelease(now);
    renderLive(now);
  };

  const renderAt = (seconds: number) => {
    if (!Number.isFinite(seconds)) return;
    clearForcedPose();
    titleReleasedAt = undefined;
    manual = true;
    lastTime = seconds;
    render(seconds);
  };
  const updateMotion = () => {
    if (manual) return;
    if (poseOverride) {
      const now = performance.now();
      renderLive(now);
      scheduleRelease(now);
      return;
    }
    timelineOffset = 0;
    titleReleasedAt = undefined;
    if (startedAt !== undefined) startedAt = performance.now();
    render(0);
  };

  recorder.__render = renderAt;
  poseTrigger?.addEventListener('click', triggerPoseC);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (copy) observer.observe(copy);
  if (nav) observer.observe(nav);
  document.fonts.addEventListener('loadingdone', resize);
  window.addEventListener('resize', resize, { passive: true });
  reduced.addEventListener('change', updateMotion);
  resize();

  const sheet = new Image();
  const sheetC = cSource ? new Image() : undefined;
  let cSettled = !sheetC;
  let cTimeout: number | undefined;
  let finishArtwork!: () => void;
  const artworkReady = new Promise<void>(resolve => { finishArtwork = resolve; });
  let finishReady!: () => void;
  const ready = new Promise<void>(resolve => { finishReady = resolve; });

  function startWhenReady() {
    if (!abTiles) return;
    if (cSettled && startedAt === undefined) startedAt = performance.now();
    if (poseTrigger) poseTrigger.disabled = !cTiles;
    render(lastTime);
    if (cSettled) finishReady();
  }

  function finishPoseC(result?: TilePair) {
    if (cSettled) return;
    cSettled = true;
    cTiles = result;
    if (result) {
      cProfiles = [photoProfile(result[0]), photoProfile(result[1])];
      resize();
    }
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
    finishArtwork();
  };
  sheet.onerror = () => {
    finishArtwork();
    finishReady();
  };
  sheet.src = source;

  return {
    artworkReady,
    ready,
    update() {
      if (!reduced.matches) renderLive(performance.now());
    },
    dispose() {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', resize);
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', updateMotion);
      poseTrigger?.removeEventListener('click', triggerPoseC);
      clearForcedPose();
      copy?.style.removeProperty('translate');
      sheet.onload = null;
      sheet.onerror = null;
      finishArtwork();
      finishReady();
      window.clearTimeout(cTimeout);
      if (sheetC) sheetC.onload = sheetC.onerror = null;
      if (recorder.__render === renderAt) delete recorder.__render;
    },
  };
}
