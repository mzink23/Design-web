attribute float aTone;
uniform vec2 uPointer;
uniform float uTime;
varying float vTone;
varying float vLight;

void main() {
  vec2 point = position.xy;
  vec2 offset = point - uPointer;
  float distanceToCursor = length(offset);
  float wave = sin(8.0 * distanceToCursor - uTime * 1.25) * exp(-3.9 * distanceToCursor);
  point += offset * wave * 0.16;
  point.y += sin(point.x * 3.4 + uTime * 0.45 + aTone * 6.28) * 0.018;
  vTone = aTone;
  vLight = clamp(0.52 + 0.28 * point.x + 0.27 * point.y, 0.15, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 0.0, 1.0);
}
