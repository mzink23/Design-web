import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import crosshairShader from '../webgl/shaders/about-crosshair.frag.glsl?raw';
import scanShader from '../webgl/shaders/about-scan.frag.glsl?raw';

gsap.registerPlugin(ScrollTrigger);

function mountShader(canvas: HTMLCanvasElement, fragment: string, paint: (
  gl: WebGLRenderingContext, program: WebGLProgram, ratio: number,
) => void) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) return;
  const vertex = gl.createShader(gl.VERTEX_SHADER)!;
  const pixel = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(vertex, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }');
  gl.shaderSource(pixel, fragment);
  gl.compileShader(vertex);
  gl.compileShader(pixel);
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, pixel);
  gl.linkProgram(program);
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
  gl.deleteShader(vertex);
  gl.deleteShader(pixel);
  if (!linked) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  let ratio = 1;
  const draw = () => {
    paint(gl, program, ratio);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const resize = () => {
    ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    draw,
    dispose() {
      observer.disconnect();
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const wideGlyphs = Array.from('アキソツネメヨラワャミ');
const narrowGlyphs = Array.from('01+□◇/<>#');

function scramble(el: HTMLElement, label: string) {
  const letters = Array.from(label);
  const state = { progress: 0 };
  return gsap.to(state, {
    progress: 1,
    duration: 0.32,
    ease: 'none',
    onUpdate: () => {
      const locked = Math.floor(state.progress * letters.length);
      const tick = Math.floor(state.progress * 8);
      el.textContent = letters.map((letter, i) => {
        if (i < locked || letter === ' ') return letter;
        const glyphs = letter.codePointAt(0)! < 128 ? narrowGlyphs : wideGlyphs;
        return glyphs[(i * 7 + tick * 11) % glyphs.length];
      }).join('');
    },
    onComplete: () => { el.textContent = label; },
  });
}

function mountPixelReveal(cards: HTMLButtonElement[]) {
  let disposed = false;
  const active = new Set<() => void>();
  const pixelate = async (card: HTMLButtonElement) => {
    const artwork = card.querySelector('svg')!;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(artwork)], { type: 'image/svg+xml' }));
    const image = new Image();
    const revoke = () => URL.revokeObjectURL(url);
    active.add(revoke);
    try {
      image.src = url;
      await image.decode();
    } catch {
      return;
    } finally {
      revoke();
      active.delete(revoke);
    }
    if (disposed || !card.isConnected) return;
    const overlay = document.createElement('canvas');
    const samples = document.createElement('canvas');
    const low = samples.getContext('2d')!;
    const draw = overlay.getContext('2d')!;
    const dpr = Math.min(devicePixelRatio, 2);
    overlay.width = Math.max(1, Math.round(card.clientWidth * dpr));
    overlay.height = Math.max(1, Math.round(card.clientHeight * dpr));
    overlay.setAttribute('aria-hidden', 'true');
    draw.imageSmoothingEnabled = false;
    card.append(overlay);

    const started = performance.now();
    let frame = 0;
    let lastStep = -1;
    const finish = () => {
      cancelAnimationFrame(frame);
      overlay.remove();
      card.removeAttribute('data-pixelating');
      active.delete(finish);
    };
    function render(time: number) {
      const step = Math.floor((time - started) / 66);
      if (step >= 12) return finish();
      if (step !== lastStep) {
        const base = Math.min(48, overlay.width);
        samples.width = Math.round(base + (overlay.width - base) * (step / 12) ** 2);
        samples.height = Math.max(1, Math.round(samples.width * overlay.height / overlay.width));
        low.drawImage(image, 0, 0, samples.width, samples.height);
        draw.clearRect(0, 0, overlay.width, overlay.height);
        draw.drawImage(samples, 0, 0, overlay.width, overlay.height);
        lastStep = step;
      }
      frame = requestAnimationFrame(render);
    }
    active.add(finish);
    render(started);
    card.setAttribute('data-pixelating', '');
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      void pixelate(target as HTMLButtonElement);
    }
  }, { threshold: 0.18 });
  cards.forEach(card => observer.observe(card));
  return () => {
    disposed = true;
    observer.disconnect();
    active.forEach(cancel => cancel());
  };
}

function mountGallery(root: HTMLElement, cards: HTMLButtonElement[]) {
  const dialog = root.querySelector<HTMLDialogElement>('.about-gallery')!;
  const content = dialog.querySelector('.about-gallery-art')!;
  const title = dialog.querySelector('#about-gallery-title')!;
  const listeners = new AbortController();
  for (const card of cards) {
    card.addEventListener('click', () => {
      const svg = card.querySelector('svg')!;
      const copy = svg.cloneNode(true) as SVGSVGElement;
      for (const element of copy.querySelectorAll('[id]')) {
        const original = element.id;
        element.id = `gallery-${original}`;
        copy.querySelectorAll('*').forEach(node => {
          for (const attribute of Array.from(node.attributes)) {
            if (attribute.value === `url(#${original})`) node.setAttribute(attribute.name, `url(#${element.id})`);
          }
        });
      }
      title.textContent = card.closest('figure')!.querySelector('figcaption > span')!.textContent;
      content.replaceChildren(copy);
      dialog.showModal();
    }, { signal: listeners.signal });
  }
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  }, { signal: listeners.signal });
  dialog.addEventListener('close', () => content.replaceChildren(), { signal: listeners.signal });
  return () => {
    listeners.abort();
    if (dialog.open) dialog.close();
  };
}

function mountHover(root: HTMLElement, cards: HTMLButtonElement[], header: HTMLElement) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const badge = root.querySelector<HTMLElement>('.about-cursor')!;
  gsap.set(badge, { xPercent: 10, yPercent: -85 });
  const x = gsap.quickTo(badge, 'x', { duration: 0.18, ease: 'power2.out' });
  const y = gsap.quickTo(badge, 'y', { duration: 0.18, ease: 'power2.out' });
  let badgeText: gsap.core.Tween | undefined;
  let badgeActive = false;
  const move = (event: PointerEvent, instant = false) => {
    const nextX = Math.min(event.clientX, innerWidth - badge.offsetWidth - 10);
    const nextY = Math.max(event.clientY, badge.offsetHeight);
    x(nextX, instant ? nextX : undefined);
    y(nextY, instant ? nextY : undefined);
  };
  for (const card of cards) {
    card.addEventListener('pointerenter', event => {
      if (!fine.matches || event.pointerType === 'touch') return;
      badgeActive = true;
      badgeText?.kill();
      badgeText = scramble(badge, card.dataset.cursor!);
      move(event, true);
      gsap.to(badge, { autoAlpha: 1, duration: 0.16, overwrite: 'auto' });
    }, options);
    card.addEventListener('pointermove', event => { if (badgeActive) move(event); }, options);
    const hide = () => {
      badgeActive = false;
      gsap.to(badge, { autoAlpha: 0, duration: 0.14, overwrite: 'auto' });
    };
    card.addEventListener('pointerleave', hide, options);
    card.addEventListener('click', hide, options);
  }

  const restore: (() => void)[] = [];
  for (const element of [
    ...header.querySelectorAll<HTMLElement>('.home-nav-links .home-nav-link'),
    ...root.querySelectorAll<HTMLElement>('[data-scramble]'),
  ]) {
    const owner = element.closest<HTMLAnchorElement>('a')!;
    const original = element.textContent!;
    const originalLabel = owner.getAttribute('aria-label');
    owner.setAttribute('aria-label', originalLabel ?? original);
    let running: gsap.core.Tween | undefined;
    const reset = () => {
      running?.kill();
      element.textContent = original;
    };
    owner.addEventListener('pointerenter', () => {
      if (!fine.matches) return;
      reset();
      running = scramble(element, original);
    }, options);
    owner.addEventListener('pointerleave', reset, options);
    restore.push(() => {
      reset();
      if (originalLabel === null) owner.removeAttribute('aria-label');
      else owner.setAttribute('aria-label', originalLabel);
    });
  }
  const mark = header.querySelector<SVGSVGElement>('.home-nav-brand svg')!;
  mark.closest('a')!.addEventListener('pointerenter', () => {
    if (fine.matches) gsap.fromTo(mark, { opacity: 0.42 }, { opacity: 1, duration: 0.24, ease: 'steps(4)', overwrite: true });
  }, options);
  return () => {
    controller.abort();
    restore.forEach(reset => reset());
    badgeText?.kill();
    gsap.killTweensOf([badge, mark]);
    gsap.set([badge, mark], { clearProps: 'all' });
  };
}

export function mountAboutIndex(root: HTMLElement, reduced: MediaQueryList) {
  const cards = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-study]'));
  const header = document.querySelector<HTMLElement>('.home-nav_component')!;
  const footer = root.querySelector<HTMLElement>('.about-contact')!;
  const scanner = root.querySelector<HTMLElement>('.about-scan')!;
  const crosshair = root.querySelector<HTMLCanvasElement>('.about-crosshair')!;
  const box = root.querySelector<HTMLElement>('[data-box]')!;
  const scanCanvas = scanner.querySelector('canvas')!;
  const unmountGallery = mountGallery(root, cards);

  let disposed = false;
  let unmountBox = () => {};
  let boxProgress = 0;
  const boxTrigger = ScrollTrigger.create({
    trigger: box,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: ({ progress }) => { boxProgress = progress; },
  });
  void import('../webgl/AboutIndexBox').then(({ mountAboutBox }) => {
    if (!disposed) unmountBox = mountAboutBox(box, reduced, () => boxProgress);
  }).catch(console.error);

  const grid = mountShader(crosshair, crosshairShader, (gl, program, ratio) => {
    gl.uniform1f(gl.getUniformLocation(program, 'psr'), ratio);
  });

  let scanProgress = 0;
  const scan = mountShader(scanCanvas, scanShader, (gl, program, ratio) => {
    gl.uniform1f(gl.getUniformLocation(program, 'pr'), scanProgress);
    gl.uniform1f(gl.getUniformLocation(program, 'gs'), 12);
    gl.uniform1f(gl.getUniformLocation(program, 'psr'), ratio);
    gl.uniform2f(gl.getUniformLocation(program, 'rs'), scanCanvas.width, scanCanvas.height);
    gl.uniform3f(gl.getUniformLocation(program, 'col'), 8 / 255, 8 / 255, 9 / 255);
  });
  const updateScan = ({ progress }: ScrollTrigger) => {
    scanProgress = progress;
    scan?.draw();
  };
  const scanTrigger = ScrollTrigger.create({
    trigger: scanner,
    start: 'top 94%',
    end: 'clamp(bottom 53%)',
    onUpdate: updateScan,
    onRefresh: updateScan,
  });

  const updateShaderVisibility = () => {
    scanner.toggleAttribute('data-webgl', Boolean(scan) && !reduced.matches);
    scanCanvas.hidden = reduced.matches;
    crosshair.hidden = reduced.matches || !grid;
  };
  const scanLost = () => scanner.removeAttribute('data-webgl');
  scanCanvas.addEventListener('webglcontextlost', scanLost);

  let stopMotion = () => {};
  const configureMotion = () => {
    stopMotion();
    stopMotion = () => {};
    updateShaderVisibility();
    if (reduced.matches) return;
    const stopPixel = mountPixelReveal(cards);
    const stopHover = mountHover(root, cards, header);
    const moveHeader = (away: boolean) => {
      gsap.to(header, {
        yPercent: away ? -105 : 0,
        duration: 0.5,
        ease: 'power2.inOut',
        overwrite: true,
      });
      if (!header.contains(document.activeElement)) header.inert = away;
    };
    const navTrigger = ScrollTrigger.create({
      trigger: footer,
      start: 'clamp(top 66%)',
      end: 'max',
      onEnter: () => moveHeader(true),
      onLeaveBack: () => moveHeader(false),
      onRefresh: self => moveHeader(self.scroll() > self.start),
    });
    stopMotion = () => {
      stopPixel();
      stopHover();
      navTrigger.kill();
      gsap.killTweensOf(header);
      gsap.set(header, { clearProps: 'transform' });
      header.inert = false;
    };
  };
  configureMotion();
  reduced.addEventListener('change', configureMotion);
  ScrollTrigger.refresh();
  return () => {
    disposed = true;
    reduced.removeEventListener('change', configureMotion);
    scanCanvas.removeEventListener('webglcontextlost', scanLost);
    stopMotion();
    unmountGallery();
    boxTrigger.kill();
    scanTrigger.kill();
    unmountBox();
    grid?.dispose();
    scan?.dispose();
  };
}
