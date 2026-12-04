import type { HandPair } from './dotHandsTimeline';

const width = 300;
const height = 560;
const artScale = 1.15;
const artOffsets = [-16, -43] as const;

export const poseCFingerGaps = [
  { x: (188.5 * artScale + artOffsets[0]) / width, start: 278 / height, end: 548 / height },
  { x: (104.5 * artScale + artOffsets[1]) / width, start: 22 / height, end: 282 / height },
] as const;

const dorsalBody = new Path2D(`M72 47
  C84 25 113 19 145 23 C180 23 209 43 224 67
  C239 86 240 110 255 138 C271 169 276 194 270 222
  C267 244 255 267 246 284 C237 301 222 312 206 308
  C195 306 187 291 184 278 C180 296 170 307 153 310
  C139 320 132 324 118 321 C103 318 99 302 98 281
  C93 295 85 308 72 305 C55 301 52 280 55 264
  C38 261 30 249 31 232 C32 213 48 194 54 182
  C52 156 55 133 60 111 C63 88 65 64 72 47 Z`);
const middleDown = new Path2D(`M128 239 C142 224 167 225 179 243
  C183 253 185 268 185 284 L185 516
  C185 536 175 548 158 548 C140 548 129 535 129 515
  L125 306 C125 280 116 253 128 239 Z`);
const indexDown = new Path2D(`M199 241 C211 225 236 228 246 247
  C253 260 251 281 250 298 L247 505
  C247 523 237 535 220 535 C204 535 192 524 192 506
  L192 281 C192 263 193 252 199 241 Z`);

const palmBody = new Path2D(`M40 270
  C42 247 53 229 74 222 C100 212 124 227 148 235
  C176 239 198 233 219 242 C248 253 273 274 276 306
  C279 334 264 370 245 405 C230 434 227 456 236 481
  L248 513 C255 533 240 543 222 547 C196 553 161 550 139 535
  C114 519 112 497 109 480 C106 455 101 434 87 412
  C65 383 49 360 44 333 C39 311 37 293 40 270 Z`);
const middleUp = new Path2D(`M45 283 L45 61 C45 41 54 31 72 30
  C90 29 100 42 100 59 L100 282
  C100 303 86 317 69 315 C53 314 45 302 45 283 Z`);
const indexUp = new Path2D(`M107 282 L107 49 C107 31 117 22 134 22
  C151 22 161 35 161 49 L161 281
  C161 302 149 313 131 313 C116 312 107 301 107 282 Z`);
const curledRing = new Path2D(`M155 284 C156 259 159 243 173 231
  C185 221 207 219 219 230 C232 242 234 265 228 282
  C223 298 210 307 198 304 C184 302 178 292 178 279
  C171 287 162 290 155 284 Z`);
const curledLittle = new Path2D(`M219 286 C221 269 236 258 249 258
  C268 257 281 267 284 281 C288 299 279 316 271 329
  C262 341 247 345 236 337 C224 330 227 317 232 307
  C221 310 215 299 219 286 Z`);
const curledThumb = new Path2D(`M56 343 C59 325 73 316 87 301
  C100 287 107 272 122 267 C137 261 152 271 154 283
  C156 297 144 306 132 317 C123 325 120 336 120 352
  C119 370 107 384 91 383 C71 381 53 363 56 343 Z`);

type Stop = readonly [number, string];

function gradientShape(ctx: CanvasRenderingContext2D, shape: Path2D,
  [x0, y0, x1, y1]: readonly [number, number, number, number], stops: readonly Stop[]) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, ink] of stops) gradient.addColorStop(offset, ink);
  ctx.fillStyle = gradient;
  ctx.fill(shape);
}

function shade(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const tone = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  tone.addColorStop(0, ink);
  tone.addColorStop(1, 'transparent');
  ctx.fillStyle = tone;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function stroke(ctx: CanvasRenderingContext2D, path: string, lineWidth: number, ink: string) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(path));
}

const fingerTones: readonly Stop[] = [
  [0, '#626262'], [.20, '#9f9f9f'], [.47, '#c9c9c9'], [.76, '#a5a5a5'], [1, '#666'],
];

function finger(ctx: CanvasRenderingContext2D, shape: Path2D, left: number, right: number,
  tip: number, root: number) {
  gradientShape(ctx, shape, [left, 0, right, 0], fingerTones);
  ctx.save();
  ctx.clip(shape);
  const center = (left + right) / 2;
  const direction = Math.sign(root - tip);
  shade(ctx, center, root, 31, 64, '#414141a0');
  shade(ctx, center - 5, tip + direction * 24, 25, 52, '#dfdfdf76');
  for (const joint of [.34, .66]) {
    const y = tip + (root - tip) * joint;
    stroke(ctx, `M${left + 12} ${y + 2} Q${center} ${y - 5} ${right - 12} ${y + 1}`, 2.4, '#50505053');
  }
  ctx.restore();
}

function drawDorsal(ctx: CanvasRenderingContext2D) {
  finger(ctx, middleDown, 125, 185, 548, 271);
  finger(ctx, indexDown, 192, 251, 535, 270);
  gradientShape(ctx, dorsalBody, [37, 150, 274, 214], [
    [0, '#636363'], [.24, '#a0a0a0'], [.52, '#c4c4c4'], [.77, '#a6a6a6'], [1, '#6a6a6a'],
  ]);
  ctx.save();
  ctx.clip(dorsalBody);
  shade(ctx, 142, 145, 78, 97, '#f1f1f166');
  shade(ctx, 228, 211, 32, 87, '#54545464');
  shade(ctx, 60, 248, 39, 56, '#4242429c');
  shade(ctx, 106, 285, 26, 46, '#4b4b4b78');
  shade(ctx, 154, 270, 33, 42, '#e1e1e158');
  stroke(ctx, 'M114 158 C121 185 124 213 114 248 M149 154 C152 182 159 211 151 241', 4, '#ededed67');
  stroke(ctx, 'M64 236 Q75 251 74 270 M101 254 Q110 273 105 292 M233 237 Q225 253 226 273', 4, '#52525268');
  ctx.restore();
}

function drawPalm(ctx: CanvasRenderingContext2D) {
  finger(ctx, middleUp, 45, 100, 30, 282);
  finger(ctx, indexUp, 107, 161, 22, 282);
  gradientShape(ctx, palmBody, [40, 315, 270, 426], [
    [0, '#777'], [.23, '#bebebe'], [.43, '#a4a4a4'], [.67, '#888'], [1, '#717171'],
  ]);
  ctx.save();
  ctx.clip(palmBody);
  shade(ctx, 147, 342, 84, 66, '#333333a8');
  shade(ctx, 82, 351, 41, 61, '#dedede76');
  shade(ctx, 191, 434, 66, 77, '#e5e5e57a');
  stroke(ctx, 'M72 377 C112 400 163 381 189 357 M101 412 C127 424 155 425 179 414', 3.4, '#33333365');
  stroke(ctx, 'M114 458 Q164 484 215 466', 2.7, '#56565678');
  ctx.restore();

  gradientShape(ctx, curledRing, [173, 227, 210, 302], [
    [0, '#bdbdbd'], [.30, '#a8a8a8'], [.61, '#888'], [1, '#333'],
  ]);
  gradientShape(ctx, curledLittle, [242, 256, 266, 339], [
    [0, '#c9c9c9'], [.32, '#a4a4a4'], [.65, '#888'], [1, '#333'],
  ]);
  gradientShape(ctx, curledThumb, [83, 298, 122, 358], [
    [0, '#d0d0d0'], [.31, '#bcbcbc'], [.7, '#888'], [1, '#595959'],
  ]);
  stroke(ctx, 'M174 265 C184 275 196 271 202 259 M233 299 Q246 306 256 293', 6, '#3333339c');
  stroke(ctx, 'M111 289 Q126 284 140 291 M73 343 Q91 333 100 319', 3.2, '#e1e1e178');
}

function drawTile(draw: (ctx: CanvasRenderingContext2D) => void, left: boolean) {
  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = height;
  const ctx = tile.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  const side = left ? 0 : 1;
  ctx.save();
  ctx.transform(artScale, 0, 0, 1, artOffsets[side], 0);
  draw(ctx);
  ctx.restore();

  const gap = poseCFingerGaps[side];
  ctx.fillStyle = '#fff';
  ctx.fillRect(gap.x * width - 3.5, gap.start * height, 7, (gap.end - gap.start) * height);

  const fade = left ? ctx.createLinearGradient(0, 22, 0, 99) : ctx.createLinearGradient(0, 549, 0, 480);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(1, '#ffffff00');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  return tile;
}

export function drawPoseC(): HandPair<HTMLCanvasElement> {
  return [drawTile(drawDorsal, true), drawTile(drawPalm, false)];
}
