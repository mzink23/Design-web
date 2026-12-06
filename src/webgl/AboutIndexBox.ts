import {
  AmbientLight, BoxGeometry, CanvasTexture, DirectionalLight, EdgesGeometry, Group, LineBasicMaterial,
  LineSegments, Mesh, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene,
  SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function makePrint() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e9e8e5';
  ctx.fillRect(0, 0, 1024, 768);
  ctx.strokeStyle = '#3a393b';
  ctx.strokeRect(38, 38, 948, 692);
  ctx.fillStyle = '#232228';
  ctx.font = '30px monospace';
  ctx.fillText('MZ_INK / PAPER OBJECT', 65, 90);
  ctx.font = '156px monospace';
  ctx.fillText('08.24', 55, 330);
  ctx.font = '24px monospace';
  ctx.fillText('FOLDED PAPER STUDY / REV. A', 66, 410);
  ctx.fillRect(525, 465, 425, 180);
  ctx.fillStyle = '#e9e8e5';
  ctx.font = '25px monospace';
  ctx.fillText('MZ / 0824 — R2', 553, 616);
  let x = 552;
  for (let i = 0; i < 46; i++) {
    const width = 2 + (i * 13 % 7);
    ctx.fillRect(x, 492, width, 91);
    x += width + 3;
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function mountAboutBox(host: HTMLElement, reduced: MediaQueryList, readProgress: () => number) {
  const canvas = host.querySelector('canvas')!;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return () => {};
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  } catch {
    return () => {};
  }
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(3.55, 3.4, 5.7);
  camera.lookAt(0, 0, 0);
  const direction = new DirectionalLight(0xffffff, 2);
  direction.position.set(5, 5, 5);
  scene.add(direction, new AmbientLight(0xffffff, 0.65));

  const environment = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const environmentMap = generator.fromScene(environment, 0.04);
  environment.dispose();
  generator.dispose();
  scene.environment = environmentMap.texture;
  scene.environmentIntensity = 0.44;

  const map = makePrint();
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const face = new MeshStandardMaterial({ map, roughness: 0.82 });
  const paper = new MeshStandardMaterial({ color: 0xd8d7d5, roughness: 0.84 });
  const edge = new LineBasicMaterial({ color: 0x76747a, transparent: true, opacity: 0.4 });
  const geometry = new BoxGeometry(2.35, 0.6, 1.76);
  const outline = new EdgesGeometry(geometry);
  const group = new Group();
  group.scale.setScalar(1.22);
  group.rotation.y = 0.38;
  group.add(new Mesh(geometry, [paper, paper, face, paper, paper, paper]), new LineSegments(outline, edge));
  scene.add(group);

  let visible = false;
  let contextReady = true;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  function tick(time: number) {
    if (!visible || !contextReady || reduced.matches) return;
    const delta = lastTime ? Math.min(time - lastTime, 32) : 0;
    lastTime = time;
    elapsed += delta;
    const progress = readProgress();
    group.rotation.y += delta * 0.00012;
    group.rotation.x = progress * 1.0;
    group.rotation.z = progress * -0.6;
    group.position.y = Math.sin(elapsed * 0.0025) * 0.4;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  const sync = () => {
    cancelAnimationFrame(frame);
    lastTime = 0;
    if (!contextReady) return;
    if (reduced.matches) {
      group.rotation.set(0, 0.38, 0);
      group.position.y = 0;
    }
    renderer.render(scene, camera);
    host.setAttribute('data-rendered', '');
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
  };
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    sync();
  };
  const loseContext = () => {
    contextReady = false;
    host.removeAttribute('data-rendered');
    cancelAnimationFrame(frame);
  };
  const restoreContext = () => {
    contextReady = true;
    resize();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { rootMargin: '80px' });
  observer.observe(host);
  const layout = new ResizeObserver(resize);
  layout.observe(host);
  reduced.addEventListener('change', sync);
  canvas.addEventListener('webglcontextlost', loseContext);
  canvas.addEventListener('webglcontextrestored', restoreContext);
  resize();

  return () => {
    observer.disconnect();
    layout.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', sync);
    canvas.removeEventListener('webglcontextlost', loseContext);
    canvas.removeEventListener('webglcontextrestored', restoreContext);
    host.removeAttribute('data-rendered');
    for (const item of [geometry, outline, face, paper, edge, map, environmentMap]) item.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
