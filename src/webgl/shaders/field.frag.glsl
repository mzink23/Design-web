varying float vTone;
varying float vLight;

void main() {
  float light = clamp(vLight * 0.76 + 0.14 * sin(vTone * 34.0), 0.0, 1.0);
  vec3 color = mix(vec3(0.08, 0.14, 0.027), vec3(0.69, 0.95, 0.095), light);
  gl_FragColor = vec4(color, 0.34 + light * 0.47);
}
