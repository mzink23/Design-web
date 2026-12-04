import {
  BufferGeometry, Float32BufferAttribute, LineSegments, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import { MediaPlane, type Pointer } from './MediaPlane';
import { PostProcess } from './PostProcess';
import { fieldPoint, fieldRings, fieldSteps } from './fieldGeometry';
import fieldVertex from './shaders/field.vert.glsl?raw';
import fieldFragment from './shaders/field.frag.glsl?raw';

export class Stage {
  private readonly renderer: WebGLRenderer;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  private readonly scene = new Scene();
  private readonly post: PostProcess;
  private readonly mediaGeometry = new PlaneGeometry(1, 1, 24, 16);
  private readonly heroField: LineSegments;
  private readonly fieldUniforms = { uTime: { value: 0 }, uPointer: { value: new Vector2(-5, -5) } };
  private planes: MediaPlane[] = [];
  private hero?: HTMLElement;
  private width = 0;
  private height = 0;
  private lost = false;
  private shown = false;

  constructor(private readonly root: HTMLElement) {
    this.renderer = new WebGLRenderer({
      alpha: true, premultipliedAlpha: false, antialias: false, powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0, 0);
    this.post = new PostProcess(this.renderer);
    this.camera.position.z = 2;
    this.heroField = this.makeField();
    this.scene.add(this.heroField);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.lost = true;
      this.disable();
    });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });
    root.append(canvas);
  }

  attach(page: HTMLElement) {
    this.hero?.classList.remove('live');
    this.hero = page.querySelector<HTMLElement>('.hero-visual') ?? undefined;
    this.planes.forEach((plane) => plane.dispose());
    this.planes = Array.from(page.querySelectorAll<HTMLElement>('[data-webgl-media]'), (element) => {
      const plane = new MediaPlane(element, this.mediaGeometry);
      this.scene.add(plane.mesh);
      return plane;
    });
  }

  disable() {
    if (!this.shown) return;
    this.root.hidden = true;
    this.hero?.classList.remove('live');
    this.planes.forEach((plane) => plane.showCanvas(false));
    this.shown = false;
  }

  update(dt: number, time: number, velocity: number, pointer: Pointer) {
    if (this.lost) return;
    if (innerWidth !== this.width || innerHeight !== this.height) this.resize();
    const heroRect = this.hero?.getBoundingClientRect();
    const measurements = this.planes.map((plane) => plane.measure());
    const heroVisible = Boolean(heroRect && heroRect.bottom > 0 && heroRect.top < this.height);
    const speed = Math.max(-1, Math.min(1, velocity / 1900));
    this.heroField.visible = heroVisible;
    if (heroRect && heroVisible) {
      const scale = Math.min(heroRect.width / 2.12, heroRect.height / 1.72);
      const x = heroRect.left + heroRect.width / 2;
      const y = heroRect.top + heroRect.height / 2;
      this.fieldUniforms.uPointer.value.set((pointer.x - x) / scale, (y - pointer.y) / scale);
      this.fieldUniforms.uTime.value = time;
      this.heroField.position.set(x - this.width / 2, this.height / 2 - y, -0.2);
      this.heroField.scale.setScalar(scale);
    }
    const visible = this.planes.map((plane, index) =>
      plane.update(measurements[index], this.width, this.height, pointer, dt, time, speed));
    if (!heroVisible && !visible.some(Boolean)) {
      this.disable();
      return;
    }
    this.post.draw(this.scene, this.camera, time, speed);
    this.root.hidden = false;
    this.shown = true;
    this.hero?.classList.toggle('live', heroVisible);
    visible.forEach((show, index) => this.planes[index].showCanvas(show));
  }

  private resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    const ratio = Math.min(devicePixelRatio, 1.25);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.post.resize(Math.floor(this.width * ratio), Math.floor(this.height * ratio));
    this.camera.left = -this.width / 2;
    this.camera.right = this.width / 2;
    this.camera.top = this.height / 2;
    this.camera.bottom = -this.height / 2;
    this.camera.updateProjectionMatrix();
  }

  private makeField() {
    const vertices: number[] = [];
    const tones: number[] = [];
    for (let ring = 0; ring < fieldRings; ring++) {
      for (let step = 0; step < fieldSteps; step++) {
        const [x1, y1] = fieldPoint(ring, step);
        const [x2, y2] = fieldPoint(ring, step + 1);
        vertices.push(x1, y1, 0, x2, y2, 0);
        tones.push(ring / fieldRings, ring / fieldRings);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('aTone', new Float32BufferAttribute(tones, 1));
    const material = new ShaderMaterial({
      vertexShader: fieldVertex, fragmentShader: fieldFragment, uniforms: this.fieldUniforms,
      transparent: true, depthTest: false, depthWrite: false,
    });
    return new LineSegments(geometry, material);
  }
}
