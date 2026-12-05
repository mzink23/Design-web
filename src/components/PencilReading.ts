import { mountKnightPrint } from './KnightPrint';

type Point = { x: number; y: number };
type InkPoint = Point & { width: number };
type InputPoint = Point & { type: string; pressure: number; time: number };
type Viewport = { width: number; height: number; maxScroll: number; anchorX: number; anchorY: number };
type Stroke = {
  id: number;
  points: InkPoint[];
  width: number;
  travel: number;
  sampleTime: number;
  painted: number;
  motion?: Point & { speed: number; time: number };
};

export function mountPencilReading(root: HTMLElement, reduced: MediaQueryList) {
  const knight = root.querySelector<HTMLElement>('[data-knight-print]');
  const stopKnight = knight ? mountKnightPrint(knight, reduced) : undefined;
  const canvas = root.querySelector<HTMLCanvasElement>('#ink')!;
  const stage = root.querySelector<HTMLElement>('.pencil-ink-stage')!;
  const ctx = canvas.getContext('2d')!;
  const pencil = root.querySelector<HTMLElement>('#pencil')!;
  const pencilMount = root.querySelector<HTMLElement>('#pencil-mount')!;
  const lines = [...root.querySelectorAll('.line-item')];
  const status = root.querySelector<HTMLElement>('#status span')!;
  const back = root.querySelector<HTMLElement>('#back')!;
  const progressLabel = root.querySelector<HTMLElement>('#progress-label')!;
  const progressFill = root.querySelector<HTMLElement>('#progress-fill')!;
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const coarse = matchMedia('(pointer: coarse)');
  const ink = getComputedStyle(root).getPropertyValue('--ink').trim();
  const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
  const follow = (value: number, target: number, dt: number, timeConstant: number) => target + (value - target) * Math.exp(-dt / timeConstant);
  const minWidth = 1.1, maxWidth = 5, baseWidth = 2.6, startWidth = 1.4;
  const inkBuffer = document.createElement('canvas');
  const inkCtx = inkBuffer.getContext('2d')!;
  const strokes: InkPoint[][] = [];
  let viewport: Viewport;
  let activeLine: Element | undefined;
  let pointer: InputPoint | undefined;
  let activeStroke: Stroke | undefined;
  let tip = { x: 0, y: 0 }, distance = 0, angle = 0, penScale = 1;
  let lastScroll = 0, frameTime = 0, frameId = 0, shownProgress = -1;
  let mode = 'scroll', returning = false;

  function prepareContext(context: CanvasRenderingContext2D, layer: HTMLCanvasElement) {
    context.setTransform(layer.width / viewport.width, 0, 0, layer.height / viewport.height, 0, 0);
    context.strokeStyle = ink;
    context.fillStyle = ink;
    context.lineWidth = 2.5;
    context.lineCap = context.lineJoin = 'round';
  }

  function getCurveOffsetX(progress: number) {
    return (Math.sin(progress * Math.PI * 5) * 22 + Math.sin(progress * Math.PI * 11) * 8) *
      (viewport.width <= 700 ? .56 : 1);
  }

  function curvePoint(paperDistance: number, scroll: number) {
    const progress = viewport.maxScroll ? paperDistance / viewport.maxScroll : 0;
    return {
      x: viewport.anchorX + getCurveOffsetX(progress),
      y: viewport.anchorY + paperDistance - scroll,
    };
  }

  function readScroll() {
    return clamp(-root.getBoundingClientRect().top, 0, viewport.maxScroll);
  }

  function resize() {
    endStroke();
    const previous = viewport;
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    viewport = {
      width, height, maxScroll: Math.max(0, root.clientHeight - height),
      anchorX: width * (width <= 700 ? .23 : .36), anchorY: height * .48,
    };
    canvas.width = Math.round(width * devicePixelRatio);
    canvas.height = Math.round(height * devicePixelRatio);
    prepareContext(ctx, canvas);
    inkBuffer.width = canvas.width;
    inkBuffer.height = canvas.height;
    prepareContext(inkCtx, inkBuffer);
    if (previous) {
      for (const points of strokes) {
        for (const point of points) {
          point.x *= width / previous.width;
          point.y *= height / previous.height;
        }
        drawStrokeBody(inkCtx, points, 0);
        drawStrokeTail(inkCtx, points);
      }
    }
    if (mode === 'scroll' && !returning) {
      distance = readScroll();
      tip = curvePoint(distance, distance);
    }
    requestFrame();
  }

  function syncMode(scroll: number) {
    const atEnd = viewport.maxScroll > 0 && Math.ceil(scroll) >= viewport.maxScroll - 2;
    const next = atEnd ? 'free' : 'scroll';
    if (next === mode) return;
    mode = next;
    root.dataset.mode = mode;
    if (mode === 'free') {
      distance = viewport.maxScroll;
      tip = curvePoint(distance, scroll);
      returning = false;
      status.textContent = coarse.matches ? '已到达底部 · 按住屏幕自由书写' : '已到达底部 · 按住鼠标左键自由书写';
    } else {
      endStroke({ discard: true });
      strokes.length = 0;
      inkCtx.clearRect(0, 0, viewport.width, viewport.height);
      if (pointer?.type === 'touch') pointer = undefined;
      returning = !reduced.matches;
      status.textContent = '向下滚动，让笔尖带路';
    }
  }

  function midpoint(a: InkPoint, b: InkPoint) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, width: (a.width + b.width) / 2 };
  }

  function stampCurve(context: CanvasRenderingContext2D, start: InkPoint, control: InkPoint, end: InkPoint) {
    const half = Math.max(Math.hypot(control.x - start.x, control.y - start.y),
      Math.hypot(end.x - control.x, end.y - control.y));
    // Bound the step by the curve's maximum speed. Use denser dabs at the thinnest tip.
    const step = Math.min(start.width, control.width, end.width) < .8 ? .22 : .55;
    const count = Math.max(1, Math.ceil(2 * half / step));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const u = 1 - t;
      const a = u * u, b = 2 * u * t, c = t * t;
      const x = a * start.x + b * control.x + c * end.x;
      const y = a * start.y + b * control.y + c * end.y;
      const radius = (a * start.width + b * control.width + c * end.width) / 2;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, 2 * Math.PI);
    }
  }

  // Cache the settled midpoint curves. Only the tail is provisional as samples arrive.
  function drawStrokeBody(context: CanvasRenderingContext2D, points: InkPoint[], from: number) {
    const end = points.length - 1;
    if (from >= end) return;
    context.beginPath();
    for (let i = from; i < end; i++) {
      const point = points[i];
      stampCurve(context, i === 0 ? point : midpoint(points[i - 1], point),
        point, midpoint(point, points[i + 1]));
    }
    context.fill();
  }

  function drawStrokeTail(context: CanvasRenderingContext2D, points: InkPoint[]) {
    const end = points.at(-1)!;
    context.beginPath();
    stampCurve(context, midpoint(points.at(-2)!, end), end, end);
    context.fill();
  }

  function targetWidth(velocity: number, pressure = 0) {
    const slow = 1 - clamp(velocity / 1.65, 0, 1);
    const speedWidth = minWidth + (maxWidth - minWidth) * slow * slow;
    if (pressure > 0 && pressure !== .5) {
      const pressureWidth = minWidth + (maxWidth - minWidth) * pressure;
      return speedWidth * .68 + pressureWidth * .32;
    }
    return speedWidth;
  }

  function sampleStroke(stroke: Stroke, point: InputPoint) {
    const previous = stroke.points.at(-1)!;
    const dx = point.x - previous.x, dy = point.y - previous.y;
    const length = Math.hypot(dx, dy);
    if (length < .15) return;
    const speed = length / Math.max(1, point.time - stroke.sampleTime);
    stroke.travel += length;
    stroke.sampleTime = point.time;
    stroke.motion = { x: dx / length, y: dy / length, speed, time: point.time };
    stroke.width += (targetWidth(speed, point.pressure) - stroke.width) * .25;
    const entry = clamp(stroke.travel / 9, 0, 1);
    stroke.points.push({ x: point.x, y: point.y, width: startWidth + (stroke.width - startWidth) * entry });
  }

  function poolInk(stroke: Stroke, time: number) {
    if (!stroke.motion || time - stroke.motion.time < 45) return false;
    const goal = targetWidth(0, pointer?.pressure);
    if (time - stroke.sampleTime < 16) return Math.abs(goal - stroke.width) > .025;
    if (Math.abs(goal - stroke.width) <= .025) return false;
    stroke.width += (goal - stroke.width) * .25;
    stroke.sampleTime = time;
    const { x, y } = stroke.points.at(-1)!;
    stroke.points.push({ x, y, width: stroke.width });
    return true;
  }

  function flushStroke(stroke: Stroke) {
    drawStrokeBody(inkCtx, stroke.points, stroke.painted);
    stroke.painted = stroke.points.length - 1;
  }

  function endStroke({ discard = false, releaseTime }: { discard?: boolean; releaseTime?: number } = {}) {
    const stroke = activeStroke;
    if (!stroke) return;
    activeStroke = undefined;
    if (root.hasPointerCapture(stroke.id)) root.releasePointerCapture(stroke.id);
    if (!discard && stroke.points.length > 1) {
      const { motion, points } = stroke;
      if (releaseTime !== undefined && motion && releaseTime - motion.time < 80) {
        const last = points.at(-1)!;
        const length = motion.speed >= .65 ? clamp(6 + (motion.speed - .65) * 2.8, 6, 12) : 2;
        points.push(
          { x: last.x + motion.x * length * .5, y: last.y + motion.y * length * .5, width: (last.width + .4) / 2 },
          { x: last.x + motion.x * length, y: last.y + motion.y * length, width: .4 },
        );
      }
      flushStroke(stroke);
      drawStrokeTail(inkCtx, points);
      strokes.push(points);
    }
    requestFrame();
  }

  function paint(scroll: number) {
    ctx.clearRect(0, 0, viewport.width, viewport.height);
    if (distance > 0) {
      const nearest = Math.max(0, scroll - viewport.anchorY - 8);
      const start = Math.floor(nearest / 6) * 6;
      if (start < distance) {
        const head = curvePoint(start, scroll);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        for (let offset = start + 6; offset < distance; offset += 6) {
          const point = curvePoint(offset, scroll);
          ctx.lineTo(point.x, point.y);
        }
        const end = curvePoint(distance, scroll);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }
    const liveStroke = activeStroke && activeStroke.points.length > 1 ? activeStroke : undefined;
    if (strokes.length || liveStroke) ctx.drawImage(inkBuffer, 0, 0, viewport.width, viewport.height);
    if (liveStroke) drawStrokeTail(ctx, liveStroke.points);
  }

  function spotlight() {
    const y = tip.y + stage.getBoundingClientRect().top;
    const current = lines.find(line => {
      const bounds = line.getBoundingClientRect();
      return y >= bounds.top && y < bounds.bottom;
    });
    if (current === activeLine) return;
    activeLine?.classList.remove('is-current');
    current?.classList.add('is-current');
    activeLine = current;
  }

  function requestFrame() {
    if (!frameId) frameId = requestAnimationFrame(render);
  }

  function render(time: number) {
    frameId = 0;
    const dt = frameTime ? clamp(time - frameTime, 1, 40) : 16.7;
    frameTime = time;
    const scroll = readScroll();
    const delta = scroll - lastScroll;
    syncMode(scroll);
    let moving = false;
    let targetAngle = 0;
    let targetScale = 1;

    if (mode === 'scroll') {
      if (reduced.matches || scroll === 0) {
        distance = scroll;
      } else {
        const next = follow(distance, scroll, dt, 68);
        const inDirection = delta < 0 ? Math.min(next, distance) : delta > 0 ? Math.max(next, distance) : next;
        distance = clamp(inDirection, Math.max(0, scroll - 25), Math.min(viewport.maxScroll, scroll + 25));
        if (Math.abs(distance - scroll) < .15) distance = scroll;
      }
      const target = curvePoint(distance, scroll);
      targetAngle = clamp((scroll - distance) * .08, -2, 2);
      if (returning) {
        tip = { x: follow(tip.x, target.x, dt, 70), y: follow(tip.y, target.y, dt, 70) };
        returning = Math.hypot(target.x - tip.x, target.y - tip.y) > .35;
      }
      // During the return the pencil is lifted. The original curve keeps rewinding beneath it.
      if (!returning) tip = target;
      moving = returning || distance !== scroll;
    } else if (activeStroke) {
      tip = activeStroke.points.at(-1)!;
      moving = poolInk(activeStroke, time);
      // Keep sampling while the nib pauses and the ink spreads.
      if (activeStroke.motion && time - activeStroke.motion.time < 45) moving = true;
      flushStroke(activeStroke);
      if (!reduced.matches) targetScale = 1 - .05 * clamp((activeStroke.width - minWidth) / (maxWidth - minWidth), 0, 1);
    } else if (pointer) {
      const next = reduced.matches ? pointer : {
        x: follow(tip.x, pointer.x, dt, 52), y: follow(tip.y, pointer.y, dt, 52),
      };
      moving = Math.hypot(pointer.x - next.x, pointer.y - next.y) > .35;
      tip = moving ? next : pointer;
    }

    angle = reduced.matches ? 0 : follow(angle, targetAngle, dt, 84);
    if (Math.abs(targetAngle - angle) < .03) angle = targetAngle;
    penScale = reduced.matches ? 1 : follow(penScale, targetScale, dt, 55);
    if (Math.abs(penScale - targetScale) < .0005) penScale = targetScale;
    spotlight();
    paint(scroll);
    pencil.style.transform = `translate3d(${tip.x}px, ${tip.y}px, 0)`;
    pencilMount.style.transform = `rotate(${angle}deg) scale(${penScale})`;
    const progress = viewport.maxScroll ? scroll / viewport.maxScroll : 0;
    progressFill.style.transform = `scaleX(${progress})`;
    const percent = Math.round(progress * 100);
    if (percent !== shownProgress) {
      progressLabel.textContent = `${percent}%`;
      shownProgress = percent;
    }
    lastScroll = scroll;
    if (moving || angle !== targetAngle || penScale !== targetScale) requestFrame();
    else frameTime = 0;
  }

  function pointFrom(event: PointerEvent): InputPoint {
    const bounds = stage.getBoundingClientRect();
    return {
      x: event.clientX - bounds.left, y: event.clientY - bounds.top,
      type: event.pointerType, pressure: event.pressure, time: event.timeStamp,
    };
  }

  window.addEventListener('scroll', () => {
    syncMode(readScroll());
    requestFrame();
  }, { passive: true, signal });
  window.addEventListener('resize', resize, { passive: true, signal });
  reduced.addEventListener('change', requestFrame, { signal });
  window.addEventListener('pointermove', event => {
    if (activeStroke && event.pointerId !== activeStroke.id) return;
    if (event.pointerType === 'touch' && !activeStroke) return;
    pointer = pointFrom(event);
    if (mode === 'free' && activeStroke) {
      if (event.pointerType === 'mouse' && !(event.buttons & 1)) {
        endStroke();
      } else {
        for (const sample of event.getCoalescedEvents?.() ?? []) sampleStroke(activeStroke, pointFrom(sample));
        sampleStroke(activeStroke, pointer);
      }
    }
    if (mode === 'free') requestFrame();
  }, { passive: true, signal });
  window.addEventListener('pointerout', event => {
    if (event.relatedTarget || event.pointerType === 'touch' || activeStroke) return;
    pointer = undefined;
  }, { signal });
  root.addEventListener('pointerdown', event => {
    syncMode(readScroll());
    if (mode !== 'free' || event.button !== 0 || !event.isPrimary || activeStroke || (event.target instanceof Element && event.target.closest('button'))) return;
    event.preventDefault();
    root.setPointerCapture(event.pointerId);
    pointer = pointFrom(event);
    tip = pointer;
    activeStroke = {
      id: event.pointerId, points: [{ x: tip.x, y: tip.y, width: startWidth }],
      width: baseWidth, travel: 0, sampleTime: pointer.time, painted: 0,
    };
    requestFrame();
  }, { signal });
  window.addEventListener('pointerup', event => {
    if (!activeStroke || event.pointerId !== activeStroke.id) return;
    pointer = pointFrom(event);
    sampleStroke(activeStroke, pointer);
    endStroke({ releaseTime: pointer.time });
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture'] as const) {
    window.addEventListener(type, event => {
      if (event.pointerId === activeStroke?.id) endStroke();
    }, { signal });
  }
  window.addEventListener('blur', () => {
    endStroke();
    pointer = undefined;
  }, { signal });
  back.addEventListener('click', () => window.scrollBy(0, -Math.round(viewport.height * .2)), { signal });
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  observer.observe(stage);
  resize();

  return () => {
    stopKnight?.();
    lifecycle.abort();
    observer.disconnect();
    endStroke({ discard: true });
    cancelAnimationFrame(frameId);
  };
}
