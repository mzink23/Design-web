import type { HandPair } from './dotHandsTimeline';

const width = 420;
const height = 202;

const dorsal = new Path2D(`M-10 38
  C46 31 96 32 150 40 C185 45 219 44 248 38
  C280 30 303 32 321 43 C337 52 345 69 347 90
  C349 104 347 118 349 134 L350 177
  C351 186 348 191 342 191 C335 191 334 184 334 177
  L333 132 C333 128 331 126 330 132 L329 185
  C329 195 325 199 318 198 C311 197 310 191 310 184
  L311 135 C311 129 308 127 306 132 L304 151
  C303 159 299 162 292 162 C284 162 280 155 280 146
  L280 131 C275 136 270 134 264 130 C255 124 253 110 253 98
  C247 93 239 92 225 96 C183 103 135 105 90 101
  C50 99 17 96 -10 91 Z`);

const palm = new Path2D(`M430 175
  C377 174 328 166 284 155 C243 146 213 140 186 142
  C160 144 147 149 126 148 C108 147 96 138 89 126
  C81 113 78 102 77 88 C75 74 76 61 74 45
  L71 28 C70 21 73 17 79 16 C85 15 90 20 91 26
  L96 61 C97 68 99 70 101 65 L98 21
  C97 12 100 7 106 6 C113 5 118 11 119 19
  L125 76 C126 79 127 81 129 78 C130 69 134 64 140 63
  C148 62 153 66 156 73 L159 83 C163 77 168 76 175 79
  C182 83 184 91 185 102 C193 96 199 97 203 103
  C208 111 204 122 200 128 C213 131 226 129 251 125
  C310 118 374 117 430 114 Z`);

function wash(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: string) {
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

function drawDorsal(ctx: CanvasRenderingContext2D) {
  const light = ctx.createLinearGradient(0, 28, 0, 195);
  light.addColorStop(0, '#bdbdbd');
  light.addColorStop(.23, '#cccccc');
  light.addColorStop(.46, '#8c8c8c');
  light.addColorStop(.68, '#9d9d9d');
  light.addColorStop(1, '#787878');
  ctx.fillStyle = light;
  ctx.fill(dorsal);
  ctx.clip(dorsal);
  wash(ctx, 116, 45, 196, 41, '#f7f7f7b0');
  wash(ctx, 170, 92, 153, 24, '#3f3f3f6b');
  wash(ctx, 269, 51, 56, 27, '#f5f5f5cf');
  wash(ctx, 322, 79, 24, 41, '#efefef8c');
  wash(ctx, 308, 123, 37, 31, '#50505078');
  wash(ctx, 280, 132, 17, 22, '#44444498');
  wash(ctx, 313, 156, 9, 40, '#4d4d4d80');
  wash(ctx, 343, 159, 9, 36, '#efefef8c');
  wash(ctx, 326, 182, 9, 21, '#dcdcdc83');
  stroke(ctx, 'M247 74 C267 63 288 58 306 61 C318 66 325 83 326 103', 2, '#76767652');
  stroke(ctx, 'M279 74 C287 78 292 90 293 109', 2.2, '#ededed64');
  stroke(ctx, 'M310 101 C317 108 319 123 319 137', 1.4, '#46464666');
  stroke(ctx, 'M314 181 Q319 176 324 180 M337 177 Q343 173 347 178', 2.1, '#eeeeee80');
}

function drawPalm(ctx: CanvasRenderingContext2D) {
  const light = ctx.createLinearGradient(76, 16, 195, 165);
  light.addColorStop(0, '#8d8d8d');
  light.addColorStop(.28, '#bebebe');
  light.addColorStop(.56, '#a6a6a6');
  light.addColorStop(.8, '#7a7a7a');
  light.addColorStop(1, '#b0b0b0');
  ctx.fillStyle = light;
  ctx.fill(palm);
  ctx.clip(palm);
  wash(ctx, 81, 52, 5.5, 36, '#eeeeee80');
  wash(ctx, 112, 46, 11, 42, '#f7f7f7a0');
  wash(ctx, 96, 69, 8, 25, '#4c4c4cb8');
  wash(ctx, 119, 101, 24, 30, '#e6e6e697');
  wash(ctx, 139, 82, 13, 22, '#5a5a5aa8');
  wash(ctx, 173, 105, 29, 27, '#5858589c');
  wash(ctx, 149, 125, 27, 22, '#ededed63');
  wash(ctx, 285, 126, 146, 15, '#eeeeeed4');
  wash(ctx, 331, 158, 145, 25, '#4242428c');
  stroke(ctx, 'M102 106 C115 89 134 93 158 110 C171 120 184 123 194 121', 1.8, '#4d4d4d80');
  stroke(ctx, 'M113 119 C119 109 134 107 146 112 C155 119 157 127 164 134', 1.6, '#4d4d4d70');
  stroke(ctx, 'M128 81 C135 88 142 90 149 88 M160 92 Q170 101 179 99', 2, '#4d4d4d78');
  stroke(ctx, 'M78 45l8 -1 M105 36l9 -1 M81 57l8 -1 M108 49l9 -1', 1.3, '#59595955');
}

export function drawPoseC(): HandPair<HTMLCanvasElement> {
  const drawTile = (draw: (ctx: CanvasRenderingContext2D) => void, offset: number) => {
    const tile = document.createElement('canvas');
    tile.width = width;
    tile.height = height;
    const ctx = tile.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(offset, 0);
    draw(ctx);
    // Keep the narrow fingers readable when the portrait grid downsamples the tile.
    ctx.fillStyle = '#00000024';
    ctx.fillRect(-width, 0, width * 3, height);
    return tile;
  };
  return [drawTile(drawDorsal, -24), drawTile(drawPalm, 24)];
}
