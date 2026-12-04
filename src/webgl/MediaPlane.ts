import {
  Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector4,
} from 'three';
import vertexShader from './shaders/media.vert.glsl?raw';
import fragmentShader from './shaders/media.frag.glsl?raw';

export type Pointer = { x: number; y: number };

export class MediaPlane {
  private readonly image: HTMLImageElement;
  private readonly clip: HTMLElement | null;
  private texture?: Texture;
  private readonly uniforms = {
    uMap: { value: null as Texture | null },
    uCover: { value: new Vector2(1, 1) },
    uMouse: { value: new Vector2() },
    uViewport: { value: new Vector2() },
    uClip: { value: new Vector4() },
    uTime: { value: 0 },
    uHover: { value: 0 },
    uVelocity: { value: 0 },
  };
  private readonly material = new ShaderMaterial({
    vertexShader, fragmentShader, uniforms: this.uniforms, depthTest: false, depthWrite: false,
  });
  readonly mesh: Mesh;

  constructor(private readonly element: HTMLElement, geometry: PlaneGeometry) {
    this.image = element.querySelector('img')!;
    this.clip = element.closest('.work-track');
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
  }

  measure() {
    return { rect: this.element.getBoundingClientRect(), clip: this.clip?.getBoundingClientRect() };
  }

  update(
    { rect, clip }: ReturnType<MediaPlane['measure']>,
    width: number, height: number, pointer: Pointer, dt: number, time: number, speed: number,
  ) {
    const left = Math.max(rect.left, clip?.left ?? 0, 0);
    const right = Math.min(rect.right, clip?.right ?? width, width);
    const top = Math.max(rect.top, clip?.top ?? 0, 0);
    const bottom = Math.min(rect.bottom, clip?.bottom ?? height, height);
    this.mesh.visible = right > left && bottom > top && this.image.complete && this.image.naturalWidth > 0;
    if (!this.mesh.visible) return false;
    if (!this.texture) {
      this.texture = new Texture(this.image);
      this.texture.colorSpace = SRGBColorSpace;
      this.texture.needsUpdate = true;
      this.uniforms.uMap.value = this.texture;
    }
    const { uViewport, uCover, uMouse, uTime, uHover, uVelocity, uClip } = this.uniforms;
    const ratio = (rect.width / rect.height) / (this.image.naturalWidth / this.image.naturalHeight);
    const x = (pointer.x - rect.left) / rect.width;
    const y = (pointer.y - rect.top) / rect.height;
    const over = pointer.x >= left && pointer.x <= right && pointer.y >= top && pointer.y <= bottom;
    if (over) uMouse.value.set(x, 1 - y);
    uHover.value += (Number(over) - uHover.value) * (1 - Math.exp(-dt / 0.1));
    uCover.value.set(Math.min(ratio, 1), Math.min(1 / ratio, 1));
    uViewport.value.set(width, height);
    uClip.value.set(left, top, right, bottom);
    uTime.value = time;
    uVelocity.value = speed;
    this.mesh.position.set(rect.left + (rect.width - width) / 2, (height - rect.height) / 2 - rect.top, 0);
    this.mesh.scale.set(rect.width, rect.height, 1);
    return true;
  }

  showCanvas(visible: boolean) {
    this.element.classList.toggle('live', visible);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.showCanvas(false);
    this.texture?.dispose();
    this.material.dispose();
  }
}
