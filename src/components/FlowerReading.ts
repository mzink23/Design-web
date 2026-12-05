import { mountKnightPrint } from './KnightPrint';

const topExit = 180;
const bloomThreshold = .68;
const symbols = '*+~:;.o@/\\v';
const tau = 2 * Math.PI;

const palettes = [
  { petal: '#fff1bd', edge: '#dfaa43', shine: '#fff8dc', center: '#9a6e28', count: 10, spread: .27 },
  { petal: '#f49578', edge: '#bf5548', shine: '#ffbaa2', center: '#6c4140', count: 6, spread: .48 },
  { petal: '#edadc0', edge: '#c47792', shine: '#ffd2d3', center: '#a46548', count: 8, spread: .36 },
  { petal: '#fff8e6', edge: '#d0ba99', shine: '#ffffff', center: '#b4863a', count: 11, spread: .26 },
];

type Plant = {
  ground: number;
  root: number;
  lean: number;
  height: number;
  size: number;
  turn: number;
  phase: number;
  leafSide: number;
  leafSize: number;
  palette: (typeof palettes)[number];
};
type SymbolPoint = { x: number; y: number; seed: number };
type Cluster = { y: number; offset: number; plants: Plant[]; marks: SymbolPoint[] };
type Layout = {
  width: number;
  height: number;
  maxScroll: number;
  growthSpan: number;
  head: number;
  x: number;
  scale: number;
  clusters: Cluster[];
};

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function smooth(a: number, b: number, value: number) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function random(seed: number) {
  let value = Math.imul(seed ^ seed >>> 16, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}

function getCurveOffsetX(progress: number) {
  return Math.sin(progress * Math.PI * 5) * 22 + Math.sin(progress * Math.PI * 11) * 8;
}

function getFlowerStage(distanceToHead: number, screenY: number, growthSpan: number, exitSpan: number) {
  const growth = clamp(distanceToHead / growthSpan);
  const exit = clamp(screenY / exitSpan);
  return { stage: Math.min(growth, exit), coverage: smooth(0, .13, growth) * smooth(4, 58, screenY), exit };
}

function makeCluster(index: number, y: number, first: number, track: number): Cluster {
  const plants: Plant[] = [];
  const marks: SymbolPoint[] = [];
  const rand = (value: number) => random((index + 1) * 997 + value * 73);
  const spread = mix(.76, 1.16, rand(7));
  for (let i = 0; i < 5; i++) {
    const seed = i * 17;
    const main = i === 2;
    const lean = (i - 2 + mix(-.55, .55, rand(seed + 1))) * 19 * spread;
    const ground = mix(22, 35, rand(seed + 2));
    const height = main ? ground : mix(28, 70, rand(seed + 3));
    const size = main ? mix(9, 13, rand(seed + 4)) : mix(5, 10, rand(seed + 4));
    const root = (i - 2) * 4 + mix(-7, 7, rand(seed + 5));
    const phase = rand(seed + 6) * tau;
    const plant = {
      ground, root, lean, height, size, phase,
      turn: rand(seed + 8) * tau,
      leafSide: rand(seed + 9) < .5 ? -1 : 1,
      leafSize: mix(10, 19, rand(seed + 10)),
      palette: palettes[Math.floor(rand(seed + 11) * palettes.length)],
    };
    plants.push(plant);

    const marksOnStem = main ? 5 : 3;
    for (let j = 0; j < marksOnStem; j++) {
      const t = (j + 1) / (marksOnStem + 1);
      marks.push({ x: root + lean * t * t, y: ground - height * t, seed: rand(seed + 12 + j) });
    }
    const crown = main ? 7 : 4;
    for (let j = 0; j < crown; j++) {
      const a = phase + j * tau / crown;
      marks.push({
        x: root + lean + Math.cos(a) * size,
        y: ground - height + Math.sin(a) * size * .84,
        seed: rand(seed + 30 + j),
      });
    }
  }
  return { y, offset: getCurveOffsetX((y - first) / track), plants, marks };
}

function drawSymbols(ctx: CanvasRenderingContext2D, cluster: Cluster, stage: number, exit: number,
  coverage: number, time: number, ambient: boolean) {
  const dissolve = 1 - smooth(.33, .59, stage);
  if (!dissolve) return;
  const gather = mix(1.22, .72, smooth(.12, .58, stage));
  const lift = (1 - exit) * 18;
  ctx.font = '500 8px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const point of cluster.marks) {
    const beat = ambient ? Math.floor(time / 145 + point.seed * 4) : 0;
    const glyph = Math.floor(point.seed * 167 + stage * 31 + beat) % symbols.length;
    const sway = ambient ? Math.sin(time / 310 + point.seed * tau) : 0;
    ctx.globalAlpha = coverage * dissolve * (.69 + point.seed * .23 + sway * .07);
    ctx.fillStyle = point.seed < .44 ? '#596661' : '#647953';
    ctx.fillText(symbols[glyph], point.x * gather + sway * 2.3, point.y * gather - lift + sway * 1.8);
  }
}

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, length: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.rotate(-.54);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * .31, -length * .45, length * .78, -length * .29, length, -length * .12);
  ctx.bezierCurveTo(length * .72, length * .19, length * .34, length * .29, 0, 0);
  ctx.fillStyle = side > 0 ? '#83946a' : '#657b55';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * .49, -length * .06, length * .88, -length * .12);
  ctx.strokeStyle = '#b3bf91';
  ctx.lineWidth = .55;
  ctx.stroke();
  ctx.restore();
}

function drawBud(ctx: CanvasRenderingContext2D, plant: Plant, size: number) {
  const { palette } = plant;
  const tint = ctx.createLinearGradient(-size * .45, size * .22, size * .38, -size);
  tint.addColorStop(0, palette.edge);
  tint.addColorStop(.65, palette.petal);
  tint.addColorStop(1, palette.shine);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.moveTo(0, size * .32);
  ctx.bezierCurveTo(-size * .7, -size * .03, -size * .5, -size * .85, size * .06, -size);
  ctx.bezierCurveTo(size * .59, -size * .72, size * .58, -size * .05, 0, size * .32);
  ctx.fill();
  ctx.fillStyle = '#6f8659';
  ctx.beginPath();
  ctx.moveTo(0, size * .37);
  ctx.quadraticCurveTo(-size * .52, size * .17, -size * .51, -size * .37);
  ctx.quadraticCurveTo(-size * .25, -size * .22, 0, size * .05);
  ctx.quadraticCurveTo(size * .26, -size * .31, size * .5, -size * .41);
  ctx.quadraticCurveTo(size * .46, size * .13, 0, size * .37);
  ctx.fill();
}

function drawBloom(ctx: CanvasRenderingContext2D, plant: Plant, open: number, size: number) {
  const { count, spread, petal, edge, shine, center } = plant.palette;
  for (let i = 0; i < count; i++) {
    const delay = (i % 4) * .065;
    const unfolding = smooth(delay, 1, open);
    if (!unfolding) continue;
    const length = size * mix(.27, 1.21, unfolding);
    const breadth = size * spread * mix(.42, 1, unfolding);
    ctx.save();
    ctx.rotate(plant.turn + i * tau / count - (1 - unfolding) * .32);
    ctx.beginPath();
    ctx.moveTo(-size * .08, 0);
    ctx.bezierCurveTo(length * .32, -breadth * .83, length * .81, -breadth * 1.08, length, -breadth * .2);
    ctx.bezierCurveTo(length * 1.16, breadth * .65, length * .69, breadth * 1.03, size * .05, breadth * .09);
    ctx.closePath();
    ctx.fillStyle = i % 3 === 0 ? edge : petal;
    ctx.fill();
    if (unfolding > .35) {
      ctx.beginPath();
      ctx.moveTo(size * .17, 0);
      ctx.quadraticCurveTo(length * .76, -breadth * .43, length * .92, -breadth * .16);
      ctx.strokeStyle = shine;
      ctx.lineWidth = .62;
      ctx.stroke();
    }
    ctx.restore();
  }
  const disk = size * mix(.12, .24, open);
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.ellipse(0, 0, disk, disk * .87, plant.turn / 2, 0, tau);
  ctx.fill();
  ctx.fillStyle = '#fbe2a1';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * tau / 4 + plant.turn;
    const x = Math.cos(a) * disk * .53;
    const y = Math.sin(a) * disk * .53;
    ctx.moveTo(x + .5, y);
    ctx.arc(x, y, .5, 0, tau);
  }
  ctx.fill();
}

function drawPlant(ctx: CanvasRenderingContext2D, plant: Plant, stage: number, time: number,
  coverage: number, ambient: boolean) {
  const budding = smooth(.33, .63, stage);
  if (!budding) return;
  const opening = clamp((stage - .66) / .34);
  const open = 1 - (1 - opening) ** 3;
  const spring = ambient ? Math.sin(budding * Math.PI * 2) * (1 - budding) * .11 : 0;
  const stretch = clamp(budding + spring);
  const wind = ambient ? Math.sin(time / 620 + plant.phase) * mix(.8, 4.7, open) : 0;
  const endX = plant.lean * stretch + wind * budding;
  const stemHeight = plant.height * mix(.13, 1, stretch);
  const size = plant.size * mix(.33, 1, budding) * (1 + spring);
  ctx.save();
  ctx.globalAlpha = coverage * smooth(.33, .53, stage);
  ctx.translate(plant.root, plant.ground);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(endX * .06, -stemHeight * .58, endX, -stemHeight);
  ctx.strokeStyle = '#607a4e';
  ctx.lineCap = 'round';
  ctx.lineWidth = mix(.62, 1.35, budding);
  ctx.stroke();

  for (const [t, direction] of [[.38, plant.leafSide], [.64, -plant.leafSide]]) {
    const u = 1 - t;
    const alongX = 2 * u * t * endX * .06 + t * t * endX;
    const alongY = -2 * u * t * stemHeight * .58 - t * t * stemHeight;
    drawLeaf(ctx, alongX, alongY, direction, plant.leafSize * budding * (t > .5 ? .68 : 1));
  }

  ctx.translate(endX, -stemHeight);
  ctx.rotate(endX / Math.max(32, stemHeight) * .29);
  if (open < .8) {
    ctx.save();
    ctx.globalAlpha *= 1 - smooth(.22, .8, open);
    drawBud(ctx, plant, size);
    ctx.restore();
  }
  if (open > 0) {
    ctx.globalAlpha *= smooth(0, .37, open);
    drawBloom(ctx, plant, open, size);
  }
  ctx.restore();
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
    const maxScroll = Math.max(0, scene.clientHeight - height);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const mobile = width <= 700;
    const scale = mobile ? clamp(width / 525, .5, .82) : 1;
    const head = height * .58;
    const growthSpan = clamp(height * .19, 94, 174);
    const spacing = mobile ? 37 : 48;
    const clusters: Cluster[] = [];
    const end = Math.min(head + maxScroll - 9, scene.clientHeight - Math.max(height * .43, 112));
    if (maxScroll > 0) {
      for (let index = 0, y = head; y <= end; index++, y += spacing) {
        clusters.push(makeCluster(index, y, head, maxScroll));
      }
    }
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    layout = { width, height, maxScroll, growthSpan, head, x: width * (mobile ? .23 : .36), scale, clusters };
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
    const { width, height, maxScroll, growthSpan, head, x, scale, clusters } = layout;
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

    // This position is the interpolated stage=.68 contour through adjacent clusters.
    const bloom = front - bloomThreshold * growthSpan;
    const screenY = bloom - scroll + stageTop;
    const inBand = visible && clusters.length && bloom >= clusters[0].y &&
      bloom <= clusters[clusters.length - 1].y && screenY >= exitSpan * bloomThreshold && screenY < height;
    setSpotlight(inBand ? screenY : undefined);
    ctx.clearRect(0, 0, width, height);
    if (!visible || !scroll) return;

    const ambient = !reduced.matches;
    let painted = false;
    for (const cluster of clusters) {
      if (cluster.y >= front) break;
      const localY = cluster.y - scroll;
      const screenY = localY + stageTop;
      if (screenY <= 0 || localY < -45 || localY > height + 45) continue;
      const { stage: growth, coverage, exit } = getFlowerStage(front - cluster.y, screenY, growthSpan, exitSpan);
      if (!coverage) continue;
      ctx.save();
      ctx.translate(x + cluster.offset * scale, localY);
      ctx.scale(scale, scale);
      drawSymbols(ctx, cluster, growth, exit, coverage, time, ambient);
      for (const plant of cluster.plants) drawPlant(ctx, plant, growth, time, coverage, ambient);
      ctx.restore();
      painted = true;
    }
    if (ambient && painted) requestFrame();
  }

  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestFrame();
  });
  sight.observe(stage);
  const size = new ResizeObserver(resize);
  size.observe(scene);
  size.observe(stage);
  const { signal } = life;
  window.addEventListener('scroll', requestFrame, { passive: true, signal });
  window.addEventListener('resize', resize, { passive: true, signal });
  reduced.addEventListener('change', requestFrame, { signal });
  resize();

  return () => {
    life.abort();
    sight.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    stopKnight?.();
  };
}
