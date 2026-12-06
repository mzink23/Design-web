precision mediump float;
uniform float psr;

void main() {
    vec2 p = abs(mod(gl_FragCoord.xy / psr, 24.0) - 12.0);
    vec2 edge = 1.0 - smoothstep(vec2(0.15), vec2(0.85), p);
    float horizontal = edge.y * (1.0 - smoothstep(4.5, 5.5, p.x));
    float vertical = edge.x * (1.0 - smoothstep(4.5, 5.5, p.y));
    gl_FragColor = vec4(0.573, 0.573, 0.584, 0.3 * max(horizontal, vertical));
}
