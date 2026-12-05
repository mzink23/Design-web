const tau = Math.PI * 2;
const symbols = '*+~:;o@/\\';
const greens = ['#3d4f35', '#556b47', '#7a916c', '#9bb07c'] as const;
const leafKinds = ['grass', 'dentate', 'sage', 'fern'] as const;
type LeafKind = (typeof leafKinds)[number];

const species = [
  { kind: 'daisy', petal: '#fff6df', wash: '#dfc7a0', light: '#fffdf1', disk: '#967039', count: 11, width: .24, layers: 1 },
  { kind: 'lily', petal: '#f9efcf', wash: '#d5bb83', light: '#fff9dc', disk: '#b2863c', count: 6, width: .33, layers: 1 },
  { kind: 'poppy', petal: '#d95b43', wash: '#e57a54', light: '#f7ae82', disk: '#523b33', count: 5, width: .66, layers: 2 },
  { kind: 'rose', petal: '#e28f9e', wash: '#c57586', light: '#f9b8bf', disk: '#8f6448', count: 5, width: .57, layers: 2 },
  { kind: 'cosmos', petal: '#f0b6c1', wash: '#d78fa5', light: '#ffe0da', disk: '#ac7a36', count: 8, width: .40, layers: 1 },
  { kind: 'buttercup', petal: '#e8b948', wash: '#d49732', light: '#ffe187', disk: '#a37635', count: 5, width: .54, layers: 1 },
] as const;
type Species = (typeof species)[number];

type Leaf = { kind: LeafKind; x: number; y: number; angle: number; tint: number; phase: number; form: Path2D; vein: Path2D };
type Flower = {
  root: number; lean: number; y: number; height: number; size: number; turn: number;
  phase: number; budOnly: boolean; species: Species;
};
type Mark = { x: number; y: number; seed: number };
type Wash = { path: Path2D; x: number; y: number; width: number; height: number; fill: string };
export type FlowerCluster = {
  y: number; offset: number; leaves: Leaf[]; flowers: Flower[]; marks: Mark[]; washes: Wash[];
};

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function smooth(a: number, b: number, value: number) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function random(seed: number) {
  let value = Math.imul(seed ^ seed >>> 16, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return ((value ^ value >>> 16) >>> 0) / 4294967296;
}

export function getCurveOffsetX(progress: number) {
  return Math.sin(progress * Math.PI * 5) * 22 + Math.sin(progress * Math.PI * 11) * 8;
}

function makeWash(seed: number): Path2D {
  const outline = new Path2D();
  const points = Array.from({ length: 14 }, (_, i) => {
    const a = i * tau / 14;
    const edge = mix(.76, 1.12, random(seed * 71 + i));
    return { x: Math.cos(a) * edge, y: Math.sin(a) * edge };
  });
  const last = points.at(-1)!;
  outline.moveTo((last.x + points[0].x) / 2, (last.y + points[0].y) / 2);
  for (const [i, point] of points.entries()) {
    const next = points[(i + 1) % points.length];
    outline.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  }
  outline.closePath();
  return outline;
}

function makeLeafShape(kind: LeafKind) {
  const form = new Path2D();
  const vein = new Path2D();
  vein.moveTo(0, 0);
  vein.quadraticCurveTo(.48, -.07, .95, -.13);
  if (kind === 'grass') {
    form.moveTo(0, 0);
    form.quadraticCurveTo(.46, -.43, 1, -.47);
    form.quadraticCurveTo(.39, .37, 0, .04);
    return { form, vein };
  }
  if (kind === 'dentate') {
    form.moveTo(0, 0);
    for (let tooth = 1; tooth < 8; tooth++) {
      const t = tooth / 8;
      const lobe = Math.sin(t * Math.PI);
      form.lineTo(t - .055, -lobe * .27);
      form.lineTo(t + .042, -lobe * mix(.64, .36, t) - .08);
    }
    form.lineTo(1, -.16);
    for (let tooth = 7; tooth > 0; tooth--) {
      const t = tooth / 8;
      const lobe = Math.sin(t * Math.PI);
      form.lineTo(t + .035, lobe * .22);
      form.lineTo(t - .05, lobe * mix(.56, .38, t));
    }
  } else if (kind === 'fern') {
    const stem = new Path2D();
    stem.moveTo(0, 0);
    stem.quadraticCurveTo(.52, -.09, 1, -.13);
    for (let i = 1; i < 7; i++) {
      const x = i / 7;
      const startY = -x * .12;
      const spread = (.35 * Math.sin(x * Math.PI) + .07) * (1 - x * .34);
      for (const side of [-1, 1]) {
        form.moveTo(x, startY);
        form.quadraticCurveTo(x + .05, startY + side * spread, x + .21 * (1 - x), startY + side * spread * .98);
        form.quadraticCurveTo(x + .14, startY + side * spread * .36, x + .034, startY + side * .015);
        form.closePath();
      }
    }
    return { form, vein: stem };
  } else {
    form.moveTo(0, 0);
    form.bezierCurveTo(.23, -.65, .67, -.69, 1, -.13);
    form.bezierCurveTo(.7, .37, .3, .57, 0, 0);
  }
  form.closePath();
  for (const t of [.28, .46, .63, .77]) {
    const d = Math.sin(t * Math.PI);
    vein.moveTo(t, -.1 * t);
    vein.quadraticCurveTo(t + .07, -.30 * d, t + .13, -.43 * d);
    vein.moveTo(t, -.1 * t);
    vein.quadraticCurveTo(t + .07, .24 * d, t + .1, .30 * d);
  }
  return { form, vein };
}

const leafShapes = {
  grass: makeLeafShape('grass'), dentate: makeLeafShape('dentate'),
  sage: makeLeafShape('sage'), fern: makeLeafShape('fern'),
};

export function makeCluster(index: number, y: number, first: number, track: number): FlowerCluster {
  const rand = (channel: number) => random((index + 1) * 997 + channel * 73);
  const leaves: Leaf[] = [];
  const flowers: Flower[] = [];
  const marks: Mark[] = [];
  const washes: Wash[] = [];
  const spread = mix(.94, 1.07, rand(2));
  for (let i = 0; i < 4; i++) {
    washes.push({
      path: makeWash(index * 5 + i + 1),
      x: mix(-22, 22, rand(i + 4)), y: mix(-17, 14, rand(i + 10)),
      width: mix(28, 40, rand(i + 16)) * spread,
      height: mix(21, 29, rand(i + 22)), fill: greens[i],
    });
  }

  for (let i = 0; i < 16; i++) {
    const seed = 30 + i * 9;
    const side = i % 2 ? 1 : -1;
    const kind = leafKinds[(i + index) % leafKinds.length];
    const angle = -Math.PI / 2 + side * mix(.34, 1.76, rand(seed));
    const length = mix(18, kind === 'grass' ? 46 : 39, rand(seed + 1));
    const x = side * mix(5, 23, rand(seed + 2)) * spread;
    const y = mix(4, 24, rand(seed + 3));
    const width = kind === 'grass' ? mix(4, 9, rand(seed + 4)) : mix(9, 17, rand(seed + 4));
    const transform = new DOMMatrix().scale(length, width);
    const form = new Path2D();
    const vein = new Path2D();
    form.addPath(leafShapes[kind].form, transform);
    vein.addPath(leafShapes[kind].vein, transform);
    leaves.push({ kind, x, y, angle, tint: i % 4, phase: rand(seed + 5) * tau, form, vein });
    for (const t of [.36, .64, .89]) {
      marks.push({
        x: x + Math.cos(angle) * length * t,
        y: y + Math.sin(angle) * length * t,
        seed: rand(seed + 6 + Math.round(t * 3)),
      });
    }
  }

  for (let i = 0; i < 7; i++) {
    const seed = 190 + i * 11;
    const main = i === 2;
    const type = species[(index * 3 + i + Math.floor(rand(seed) * species.length)) % species.length];
    const root = mix(-17, 17, rand(seed + 1));
    const lean = main ? mix(-13, 13, rand(seed + 2)) : (i - 3) * 12 * spread + mix(-9, 9, rand(seed + 2));
    const ground = mix(17, 34, rand(seed + 3));
    const height = main ? ground : mix(21, 62, rand(seed + 4));
    const size = (main ? mix(10, 14, rand(seed + 5)) : mix(5.5, 10.5, rand(seed + 5))) *
      (type.kind === 'buttercup' ? .77 : 1);
    flowers.push({
      root, lean, y: ground, height, size, species: type, budOnly: i === 6,
      turn: rand(seed + 6) * tau, phase: rand(seed + 7) * tau,
    });
    for (let j = 0; j < 5; j++) {
      const a = j * tau / 5;
      marks.push({
        x: root + lean + Math.cos(a) * size,
        y: ground - height + Math.sin(a) * size,
        seed: rand(seed + 8 + j),
      });
    }
  }
  return { y, offset: getCurveOffsetX((y - first) / Math.max(track, 1)), leaves, flowers, marks, washes };
}

export function drawFoliage(ctx: CanvasRenderingContext2D, cluster: FlowerCluster, stage: number,
  coverage: number, time: number, ambient: boolean) {
  const shoot = smooth(.31, .67, stage);
  if (!shoot) return;
  const growth = mix(.53, 1, shoot) + (ambient ? Math.sin(shoot * Math.PI * 2) * (1 - shoot) * .055 : 0);
  const opacity = coverage * smooth(.31, .73, stage);
  for (const wash of cluster.washes) {
    ctx.save();
    ctx.translate(wash.x * growth, wash.y);
    ctx.scale(wash.width * growth, wash.height * growth);
    ctx.globalAlpha = opacity * .4;
    ctx.fillStyle = wash.fill;
    ctx.fill(wash.path);
    ctx.restore();
  }
  for (const leaf of cluster.leaves) {
    const sway = ambient ? Math.sin(time / 680 + leaf.phase) * .044 * shoot : 0;
    ctx.save();
    ctx.translate(leaf.x * growth, leaf.y * growth);
    ctx.rotate(leaf.angle + sway);
    ctx.scale(growth, growth);
    ctx.fillStyle = greens[leaf.tint];
    ctx.globalAlpha = opacity * .81;
    ctx.fill(leaf.form);
    ctx.globalAlpha = opacity * .65;
    ctx.lineWidth = (leaf.kind === 'grass' ? .61 : .74) / growth;
    ctx.strokeStyle = '#35462f';
    ctx.stroke(leaf.form);
    ctx.globalAlpha = opacity * .56;
    ctx.strokeStyle = leaf.tint < 2 ? '#c1cba0' : '#4d6440';
    ctx.stroke(leaf.vein);
    ctx.restore();
  }
}

function drawBud(ctx: CanvasRenderingContext2D, flower: Flower, size: number) {
  const color = flower.budOnly ? '#e4a0a9' : flower.species.petal;
  const tint = ctx.createLinearGradient(-size * .46, size * .3, size * .39, -size);
  tint.addColorStop(0, '#6d8054');
  tint.addColorStop(.39, color);
  tint.addColorStop(1, flower.species.light);
  ctx.fillStyle = tint;
  ctx.strokeStyle = '#5d6641';
  ctx.lineWidth = .68;
  ctx.beginPath();
  ctx.moveTo(0, size * .28);
  ctx.bezierCurveTo(-size * .63, size * .02, -size * .52, -size * .79, size * .06, -size);
  ctx.bezierCurveTo(size * .6, -size * .73, size * .52, -size * .03, 0, size * .28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#788f5c';
  ctx.beginPath();
  ctx.moveTo(0, size * .35);
  ctx.quadraticCurveTo(-size * .47, size * .17, -size * .5, -size * .34);
  ctx.quadraticCurveTo(-size * .2, -size * .22, 0, size * .07);
  ctx.quadraticCurveTo(size * .24, -size * .31, size * .44, -size * .38);
  ctx.quadraticCurveTo(size * .47, size * .12, 0, size * .35);
  ctx.fill();
  ctx.stroke();
}

function drawPetal(ctx: CanvasRenderingContext2D, kind: Species['kind'], length: number, breadth: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * .25, -breadth * .67, length * .74, -breadth * 1.19,
    length * (kind === 'poppy' ? .91 : 1), -breadth * (kind === 'lily' ? .04 : .32));
  if (kind === 'poppy' || kind === 'cosmos') {
    ctx.quadraticCurveTo(length * 1.12, -breadth * .31, length * 1.04, breadth * .12);
    ctx.quadraticCurveTo(length * 1.13, breadth * .49, length * .92, breadth * .64);
  } else {
    ctx.quadraticCurveTo(length * (kind === 'lily' ? .87 : 1.15), breadth * .44,
      length * .89, breadth * (kind === 'lily' ? .45 : .72));
  }
  ctx.bezierCurveTo(length * .69, breadth * 1.17, length * .27, breadth * .43, 0, 0);
  ctx.closePath();
}

function drawBloom(ctx: CanvasRenderingContext2D, type: Species, turn: number, open: number, size: number) {
  const { count, layers, width, petal, wash, light, disk } = type;
  const opacity = ctx.globalAlpha;
  for (let ring = 0; ring < layers; ring++) {
    for (let i = 0; i < count; i++) {
      const unfurl = smooth((i % 4) * .066 + ring * .19, 1, open);
      if (!unfurl) continue;
      const length = size * mix(.22, 1.04 - ring * .39, unfurl) * mix(.9, 1.12, random(i + 9));
      const breadth = size * width * mix(.35, 1 - ring * .31, unfurl);
      ctx.save();
      ctx.rotate(turn + (i + ring * .49) * tau / count - (1 - unfurl) * .38);
      const color = ctx.createLinearGradient(0, 0, length, -breadth * .18);
      color.addColorStop(0, wash);
      color.addColorStop(.55, i % 3 ? petal : light);
      color.addColorStop(1, i % 2 ? light : petal);
      drawPetal(ctx, type.kind, length, breadth);
      ctx.strokeStyle = '#655345';
      ctx.lineWidth = .63;
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity * .88;
      ctx.fill();
      ctx.globalAlpha = opacity * .64;
      ctx.stroke();
      if (unfurl > .4) {
        ctx.beginPath();
        ctx.moveTo(length * .19, 0);
        ctx.quadraticCurveTo(length * .56, -breadth * .5, length * .88, -breadth * .26);
        ctx.strokeStyle = i % 2 ? light : wash;
        ctx.lineWidth = .62;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  const core = size * mix(.12, .27, open);
  ctx.fillStyle = disk;
  ctx.beginPath();
  ctx.ellipse(0, 0, core, core * .83, turn, 0, tau);
  ctx.fill();
  ctx.fillStyle = '#f5d47e';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8 + turn;
    const t = random(i + 17);
    const x = Math.cos(a) * core * mix(.35, .93, t);
    const y = Math.sin(a) * core * mix(.27, .75, t);
    const radius = mix(.38, .77, t);
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, tau);
  }
  ctx.fill();
}

const openBlooms = new Map<Species, HTMLCanvasElement>();

function fullBloom(type: Species) {
  const cached = openBlooms.get(type);
  if (cached) return cached;
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 96;
  const ctx = stamp.getContext('2d')!;
  ctx.setTransform(2, 0, 0, 2, 48, 48);
  drawBloom(ctx, type, 0, 1, 13);
  openBlooms.set(type, stamp);
  return stamp;
}

export function drawFlowers(ctx: CanvasRenderingContext2D, cluster: FlowerCluster, stage: number,
  coverage: number, time: number, ambient: boolean) {
  const shoot = smooth(.33, .65, stage);
  if (!shoot) return;
  const opening = 1 - (1 - clamp((stage - .66) / .34)) ** 3;
  const spring = ambient ? Math.sin(shoot * tau) * (1 - shoot) * .073 : 0;
  for (const flower of cluster.flowers) {
    const wind = ambient ? Math.sin(time / 640 + flower.phase) * (1 + opening * 2.6) : 0;
    const lean = flower.lean * shoot + wind * shoot;
    const height = flower.height * mix(.24, 1, clamp(shoot + spring));
    const size = flower.size * mix(.3, 1, shoot) * (1 + spring);
    const open = flower.budOnly ? 0 : opening;
    ctx.save();
    ctx.globalAlpha = coverage * smooth(.33, .54, stage);
    ctx.translate(flower.root, flower.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * .08, -height * .62, lean, -height);
    ctx.lineWidth = .89;
    ctx.strokeStyle = '#455b3b';
    ctx.stroke();
    ctx.translate(lean, -height);
    ctx.rotate(lean / Math.max(35, height) * .27);
    if (open < .75) {
      ctx.save();
      ctx.globalAlpha *= 1 - smooth(.21, .75, open);
      drawBud(ctx, flower, size);
      ctx.restore();
    }
    if (open) {
      ctx.globalAlpha *= smooth(0, .36, open);
      if (open === 1) {
        const radius = 24 * size / 13;
        ctx.rotate(flower.turn);
        ctx.drawImage(fullBloom(flower.species), -radius, -radius, radius * 2, radius * 2);
      } else {
        drawBloom(ctx, flower.species, flower.turn, open, size);
      }
    }
    ctx.restore();
  }
}

export function drawSymbols(ctx: CanvasRenderingContext2D, cluster: FlowerCluster, stage: number, exit: number,
  coverage: number, time: number, ambient: boolean) {
  const dissolve = 1 - smooth(.33, .61, stage);
  if (!dissolve) return;
  const gather = mix(1.17, .68, smooth(.11, .6, stage));
  ctx.font = '500 8px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const point of cluster.marks) {
    const beat = ambient ? Math.floor(time / 145 + point.seed * 3.3) : 0;
    const glyph = Math.floor(point.seed * 167 + stage * 29 + beat) % symbols.length;
    const drift = ambient ? Math.sin(time / 310 + point.seed * tau) : 0;
    ctx.globalAlpha = coverage * dissolve * (.56 + point.seed * .29 + drift * .07);
    ctx.fillStyle = point.seed < .48 ? '#56625c' : '#647953';
    ctx.fillText(symbols[glyph], point.x * gather + drift * 2.2, point.y * gather - (1 - exit) * 17 + drift * 1.8);
  }
}
