import { mountKnightPrint } from './KnightPrint';
import { clamp, drawFlowers, drawFoliage, drawSymbols, makeCluster, smooth, type FlowerCluster } from './FlowerBotany';

const topExit = 180;
const bloomThreshold = .68;

type Layout = {
  width: number;
  height: number;
  maxScroll: number;
  growthSpan: number;
  head: number;
  x: number;
  scale: number;
  docStartY: number;
  docEndY: number;
  lastY: number;
  clusters: FlowerCluster[];
};

function getFlowerStage(distanceToHead: number, screenY: number, growthSpan: number, exitSpan: number) {
  const growth = clamp(distanceToHead / growthSpan, 0, 1);
  const exit = clamp(screenY / exitSpan, 0, 1);
  return { stage: Math.min(growth, exit), coverage: smooth(0, .13, growth) * smooth(4, 58, screenY), exit };
}

export function mountFlowerReading(root: HTMLElement, reduced: MediaQueryList) {
  const scene = root.querySelector<HTMLElement>('.flower-reading__scene')!;
  const stage = root.querySelector<HTMLElement>('.flower-reading__stage')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.flower-reading__canvas')!;
  const ctx = canvas.getContext('2d')!;
  const lines = [...root.querySelectorAll<HTMLElement>('.line-item')];
  const label = root.querySelector<HTMLElement>('#progress-label')!;
  const fill = root.querySelector<HTMLElement>('#progress-fill')!;
  const knight = root.querySelector<HTMLElement>('[data-knight-print]');
  const stopKnight = knight ? mountKnightPrint(knight, reduced) : undefined;
  const life = new AbortController();
  let layout: Layout | undefined;
  let activeLine: HTMLElement | undefined;
  let frame = 0;
  let visible = false;
  let displayedPercent = -1;

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const sceneTop = scene.getBoundingClientRect().top;
    const first = lines[0].getBoundingClientRect();
    const last = lines[lines.length - 1].getBoundingClientRect();
    const docStartY = first.top - sceneTop;
    const docEndY = last.bottom - sceneTop;
    const firstY = docStartY + first.height / 2;
    const lastY = docEndY - last.height / 2;
    const maxScroll = Math.max(0, scene.clientHeight - height);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const mobile = width <= 700;
    const scale = mobile ? clamp(width / 525, .5, .82) : 1;
    const head = height * .58;
    const growthSpan = clamp(height * .19, 94, 174);
    const track = Math.max(0, lastY - firstY);
    const intervals = Math.max(1, Math.ceil(track / (30 * scale)));
    const clusters = Array.from({ length: intervals + 1 }, (_, index) =>
      makeCluster(index, firstY + track * index / intervals, firstY, track));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    layout = {
      width, height, maxScroll, growthSpan, head, scale, clusters,
      x: width * (mobile ? .23 : .36), docStartY, docEndY, lastY,
    };
    requestFrame();
  }

  function setSpotlight(screenY: number | undefined) {
    const current = screenY === undefined ? undefined : lines.find(line => {
      const bounds = line.getBoundingClientRect();
      return screenY >= bounds.top && screenY < bounds.bottom;
    });
    if (current === activeLine) return;
    activeLine?.classList.remove('is-current');
    current?.classList.add('is-current');
    activeLine = current;
  }

  function render(time: number) {
    frame = 0;
    if (!layout) return;
    const { width, height, maxScroll, growthSpan, head, x, scale, clusters, docStartY, docEndY, lastY } = layout;
    const scroll = clamp(-scene.getBoundingClientRect().top, 0, maxScroll);
    const stageTop = stage.getBoundingClientRect().top;
    const front = head + scroll;
    const progress = maxScroll ? scroll / maxScroll : 0;
    const exitSpan = Math.min(topExit, height * .42);
    const percent = Math.round(progress * 100);
    if (percent !== displayedPercent) {
      displayedPercent = percent;
      fill.style.transform = `scaleX(${progress})`;
      label.textContent = `${percent}%`;
    }

    // The bloom contour can settle on the last cluster as the remaining buds open.
    const bloom = Math.min(front - bloomThreshold * growthSpan, lastY);
    const screenY = bloom - scroll + stageTop;
    const inBand = visible && bloom >= docStartY && screenY >= exitSpan * bloomThreshold && screenY < height;
    setSpotlight(inBand ? screenY : undefined);
    ctx.clearRect(0, 0, width, height);
    if (!visible || !scroll) return;

    // Leave room for the first cluster's petals and leaves above its text anchor.
    // Glyphs still start at the first line and all paint ends at the last line.
    const pixelScale = canvas.height / height;
    const symbolTop = Math.max(0, Math.ceil((docStartY - scroll) * pixelScale) / pixelScale);
    const clipBottom = Math.min(height, Math.floor((docEndY - scroll) * pixelScale) / pixelScale);
    if (clipBottom <= 0) return;

    const ambient = !reduced.matches;
    const visibleClusters = [];
    for (const cluster of clusters) {
      if (cluster.y >= front) break;
      const localY = cluster.y - scroll;
      const screenY = localY + stageTop;
      if (screenY <= 0 || localY > height + 86 * scale) continue;
      const state = getFlowerStage(front - cluster.y, screenY, growthSpan, exitSpan);
      if (state.coverage) visibleClusters.push({ cluster, localY, ...state });
    }
    if (!visibleClusters.length) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, clipBottom);
    ctx.clip();
    for (const draw of [drawFoliage, drawFlowers]) {
      for (const { cluster, localY, stage: growth, coverage } of visibleClusters) {
        ctx.save();
        ctx.translate(x + cluster.offset * scale, localY);
        ctx.scale(scale, scale);
        draw(ctx, cluster, growth, coverage, time, ambient);
        ctx.restore();
      }
    }
    if (symbolTop < clipBottom) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, symbolTop, width, clipBottom - symbolTop);
      ctx.clip();
      for (const { cluster, localY, stage: growth, coverage, exit } of visibleClusters) {
        ctx.save();
        ctx.translate(x + cluster.offset * scale, localY);
        ctx.scale(scale, scale);
        drawSymbols(ctx, cluster, growth, exit, coverage, time, ambient);
        ctx.restore();
      }
      ctx.restore();
    }

    // Let the stems taper into the paper on the inside edge of the last line.
    if (docEndY - scroll <= height) {
      const fadeStart = Math.max(0, clipBottom - 10 * scale);
      const finish = ctx.createLinearGradient(0, fadeStart, 0, clipBottom);
      finish.addColorStop(0, 'transparent');
      finish.addColorStop(1, '#000');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = finish;
      ctx.fillRect(0, fadeStart, width, clipBottom - fadeStart);
    }
    ctx.restore();
    if (ambient) requestFrame();
  }

  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestFrame();
  });
  sight.observe(stage);
  const size = new ResizeObserver(resize);
  size.observe(scene);
  size.observe(stage);
  size.observe(lines[0]);
  size.observe(lines[lines.length - 1]);
  const { signal } = life;
  window.addEventListener('scroll', requestFrame, { passive: true, signal });
  window.addEventListener('resize', resize, { passive: true, signal });
  reduced.addEventListener('change', requestFrame, { signal });
  document.fonts.addEventListener('loadingdone', resize, { signal });
  resize();

  return () => {
    life.abort();
    sight.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    stopKnight?.();
  };
}
