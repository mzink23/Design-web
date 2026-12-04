import {
  Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget,
  type Camera, type WebGLRenderer,
} from 'three';
import vertexShader from './shaders/post.vert.glsl?raw';
import fragmentShader from './shaders/post.frag.glsl?raw';

export class PostProcess {
  private readonly target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly scene = new Scene();
  private readonly uniforms = {
    uScene: { value: this.target.texture },
    uTime: { value: 0 },
    uVelocity: { value: 0 },
  };

  constructor(private readonly renderer: WebGLRenderer) {
    const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      vertexShader, fragmentShader, uniforms: this.uniforms, blending: NoBlending,
      depthWrite: false, depthTest: false,
    }));
    quad.frustumCulled = false;
    this.scene.add(quad);
  }

  resize(width: number, height: number) {
    this.target.setSize(width, height);
  }

  draw(scene: Scene, camera: Camera, time: number, speed: number) {
    this.uniforms.uTime.value = time;
    this.uniforms.uVelocity.value = speed;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }
}
