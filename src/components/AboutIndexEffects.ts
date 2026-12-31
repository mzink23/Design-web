import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import scanShader from '../webgl/shaders/about-scan.frag.glsl?raw';

gsap.registerPlugin(ScrollTrigger);

function setupScan(canvas: HTMLCanvasElement, entry: boolean) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) return;

  const vertex = gl.createShader(gl.VERTEX_SHADER)!;
  const pixel = gl.createShader(gl.FRAGMENT_SHADER)!;
  const program = gl.createProgram()!;
  gl.shaderSource(vertex, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }');
  gl.shaderSource(pixel, scanShader);
  gl.compileShader(vertex);
  gl.compileShader(pixel);
  gl.attachShader(program, vertex);
  gl.attachShader(program, pixel);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(pixel);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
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
  const progress = gl.getUniformLocation(program, 'pr');
  const ratio = gl.getUniformLocation(program, 'psr');
  const resolution = gl.getUniformLocation(program, 'rs');
  gl.uniform1f(gl.getUniformLocation(program, 'gs'), 12);
  gl.uniform1i(gl.getUniformLocation(program, 'entry'), Number(entry));
  // Paint both tones so the scan does not depend on canvas transparency.
  const styles = getComputedStyle(canvas);
  const setColor = (uniform: string, token: string) => {
    const rgb = Number.parseInt(styles.getPropertyValue(token).trim().slice(1), 16);
    gl.uniform3f(gl.getUniformLocation(program, uniform), (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
  };
  setColor('col', entry ? '--light-paper' : '--index-dark');
  setColor('reveal', entry ? '--index-dark' : '--index-paper');

  return {
    resize() {
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(ratio, dpr);
      gl.uniform2f(resolution, canvas.width, canvas.height);
    },
    draw(value: number) {
      gl.uniform1f(progress, value);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}

function mountScan(scanner: HTMLElement, reduced: MediaQueryList) {
  const canvas = scanner.querySelector('canvas')!;
  const entry = scanner.classList.contains('about-scan--entry');
  let nearby = false;
  let surface: ReturnType<typeof setupScan>;
  let trigger: ScrollTrigger | undefined;
  const resize = new ResizeObserver(() => {
    surface?.resize();
    surface?.draw(trigger?.progress ?? 0);
  });
  const stop = () => {
    trigger?.kill();
    trigger = undefined;
    resize.disconnect();
    surface?.dispose();
    surface = undefined;
    scanner.removeAttribute('data-webgl');
    scanner.removeAttribute('data-nav-revealed');
    canvas.hidden = true;
  };
  const update = () => {
    stop();
    if (!nearby || reduced.matches) return;
    surface = setupScan(canvas, entry);
    if (!surface) return;
    const paint = ({ progress }: ScrollTrigger) => {
      surface?.draw(progress);
      // The footer shader clears its last dark band at 0.85.
      if (!entry) scanner.toggleAttribute('data-nav-revealed', progress >= 0.85);
    };
    canvas.hidden = false;
    scanner.setAttribute('data-webgl', '');
    surface.resize();
    trigger = ScrollTrigger.create({
      trigger: scanner,
      start: 'top 94%',
      end: entry ? 'top 5%' : 'clamp(bottom 53%)',
      onUpdate: paint,
      onRefresh: paint,
    });
    paint(trigger);
    resize.observe(scanner);
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
  };
  const proximity = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    proximity.disconnect();
    nearby = true;
    update();
  }, { rootMargin: '320px 0px' });
  proximity.observe(scanner);
  reduced.addEventListener('change', update);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', update);
  update();
  return () => {
    reduced.removeEventListener('change', update);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', update);
    proximity.disconnect();
    stop();
  };
}

export function mountAboutIndex(root: HTMLElement, reduced: MediaQueryList) {
  const stopScans = Array.from(root.querySelectorAll<HTMLElement>('.about-scan'), scanner => mountScan(scanner, reduced));
  const button = root.querySelector<HTMLButtonElement>('[data-index-email]')!;
  const email = button.dataset.indexEmail!;
  const status = root.querySelector<HTMLElement>('.about-copy-status')!;
  const listeners = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request = 0;
  button.addEventListener('click', async () => {
    const attempt = ++request;
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      if (attempt === request && root.isConnected) status.textContent = '可选中邮箱地址手动复制。';
      return;
    }
    if (attempt !== request || !root.isConnected) return;
    clearTimeout(timer);
    button.toggleAttribute('data-copied', true);
    button.textContent = 'copied [ ^ - ^ / ]';
    status.textContent = '邮箱已复制。';
    timer = setTimeout(() => {
      button.removeAttribute('data-copied');
      button.textContent = email;
      status.textContent = '';
    }, 1500);
  }, { signal: listeners.signal });

  root.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
        event.metaKey || event.altKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!link || !target || !root.contains(target)) return;
    event.preventDefault();
    const heading = target.querySelector<HTMLElement>('h2, h3');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
    history.replaceState(history.state, '', link.hash);
  }, { signal: listeners.signal });

  return () => {
    listeners.abort();
    clearTimeout(timer);
    stopScans.forEach(stop => stop());
  };
}
