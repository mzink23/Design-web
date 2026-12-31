#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float pr, gs, psr;
uniform vec2 rs;
uniform vec3 col, reveal;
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
    // Stretch the same shutter curve at the entrance to keep both seams solid.
    float curve = yNorm * yNorm * 1.2;
    float sweep = pr * 2.8;
    if (entry) {
        curve *= 2.3;
        sweep = mix(1.2, 2.35, pr);
    }
    float luminance = clamp(sweep - curve - stagger, 0.0, 1.0);
    float visible = step(luminance, threshold);
    gl_FragColor = vec4(mix(reveal, col, visible), 1.0);
}
