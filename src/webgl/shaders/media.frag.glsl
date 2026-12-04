uniform sampler2D uMap;
uniform vec2 uCover;
uniform vec2 uMouse;
uniform vec2 uViewport;
uniform vec4 uClip;
uniform float uTime;
uniform float uHover;
uniform float uVelocity;
varying vec2 vUv;
varying vec2 vWorld;

void main() {
  vec2 screen = vec2(vWorld.x, -vWorld.y) + uViewport * 0.5;
  if (screen.x < uClip.x || screen.y < uClip.y || screen.x > uClip.z || screen.y > uClip.w) discard;
  vec2 delta = vUv - uMouse;
  float d = length(delta);
  float ripple = sin(34.0 * d - 5.0 * uTime) * exp(-8.0 * d) * uHover;
  vec2 coord = (vUv - 0.5) * uCover + 0.5;
  coord += delta / max(d, 0.01) * ripple * 0.025;
  coord.x += sin(vUv.y * 5.0) * uVelocity * 0.022;
  gl_FragColor = vec4(texture2D(uMap, coord).rgb, 1.0);
}
