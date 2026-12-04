import { OrthographicCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import { MediaPlane, type Pointer } from './MediaPlane';
import { PostProcess } from './PostProcess';

export class Stage {
  private readonly renderer: WebGLRenderer;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  private readonly scene = new Scene();
  private readonly post: PostProcess;
  private readonly mediaGeometry = new PlaneGeometry(1, 1, 24, 16);
  private planes: MediaPlane[] = [];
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
    this.planes.forEach((plane) => plane.dispose());
    this.planes = Array.from(page.querySelectorAll<HTMLElement>('[data-webgl-media]'), (element) => {
      const plane = new MediaPlane(element, this.mediaGeometry);
      this.scene.add(plane.mesh);
      return plane;
    });
    if (!this.planes.length) this.disable();
  }

  disable() {
    if (!this.shown) return;
    this.root.hidden = true;
    this.planes.forEach((plane) => plane.showCanvas(false));
    this.shown = false;
  }

  update(dt: number, time: number, velocity: number, pointer: Pointer) {
    if (this.lost) return;
    if (innerWidth !== this.width || innerHeight !== this.height) this.resize();
    const measurements = this.planes.map((plane) => plane.measure());
    const speed = Math.max(-1, Math.min(1, velocity / 1900));
    const visible = this.planes.map((plane, index) =>
      plane.update(measurements[index], this.width, this.height, pointer, dt, time, speed));
    if (!visible.some(Boolean)) {
      this.disable();
      return;
    }
    this.post.draw(this.scene, this.camera, time, speed);
    this.root.hidden = false;
    this.shown = true;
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
}
