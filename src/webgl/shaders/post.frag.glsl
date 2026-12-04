uniform sampler2D uScene;
uniform float uVelocity;
uniform float uTime;
varying vec2 vUv;

float noise(vec2 point) {
  return fract(52.9829189 * fract(dot(point, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec4 center = texture2D(uScene, vUv);
  if (center.a < 0.001) discard;
  vec2 offset = vec2(uVelocity * 0.0037, 0.0);
  vec4 redSample = texture2D(uScene, vUv + offset);
  vec4 blueSample = texture2D(uScene, vUv - offset);
  vec3 color = center.rgb / center.a;
  color.r = mix(color.r, redSample.r / max(redSample.a, 0.001), min(redSample.a, center.a));
  color.b = mix(color.b, blueSample.b / max(blueSample.a, 0.001), min(blueSample.a, center.a));
  color += (noise(gl_FragCoord.xy + floor(uTime * 15.0)) - 0.5) * 0.017 * center.a;
  gl_FragColor = vec4(max(color, 0.0), center.a);
  #include <colorspace_fragment>
}
