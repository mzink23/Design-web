uniform float uVelocity;
varying vec2 vUv;
varying vec2 vWorld;

void main() {
  vec3 point = position;
  float interior = sin(3.14159265 * uv.x) * sin(3.14159265 * uv.y);
  point.y += interior * (uv.y - 0.5) * uVelocity * 0.15;
  vec4 world = modelMatrix * vec4(point, 1.0);
  vUv = uv;
  vWorld = world.xy;
  gl_Position = projectionMatrix * viewMatrix * world;
}
