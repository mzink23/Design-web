#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float pr, gs, psr;
uniform vec2 rs;
uniform vec3 col;
uniform bool entry;

float hash(vec2 p) {
    p = fract(p * vec2(233.34, 851.73));
    p += dot(p, p + 23.45);
    return fract(p.x * p.y);
}

void main() {
    float pixelSize = gs * psr;
    float bandY = floor(gl_FragCoord.y / pixelSize);
    float segmentX = floor(gl_FragCoord.x / (pixelSize * 6.0));
    float cellY = fract(gl_FragCoord.y / pixelSize);
    float threshold = abs(cellY - 0.5) * 2.0;
    threshold = threshold * 0.85 + 0.08;
    float yNorm = bandY * pixelSize / rs.y;
    float stagger = hash(vec2(bandY, segmentX)) * 0.25;
    float curve = yNorm * yNorm;
    float luminance = clamp(pr * 2.8 - curve * 1.2 - stagger, 0.0, 1.0);
    if (entry) {
        // Move the front upwards while the edges meet the adjacent solid backgrounds.
        float y = gl_FragCoord.y / rs.y;
        float front = mix(0.71, 1.20, pr);
        luminance = clamp((front - y * 1.25 - stagger * 0.60) * 1.7, 0.0, 1.0);
    }
    float visible = step(luminance, threshold);
    gl_FragColor = vec4(col, visible);
}
