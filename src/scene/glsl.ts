/** Shared GLSL chunks. */

export const NOISE = /* glsl */ `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p, int octaves) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= octaves) break;
    v += a * vnoise(p);
    p = r * p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}
`

/**
 * Light travelling around a loop. `x` and `head` are positions in turns
 * (0..1). Returns 1 at the head, an exponential tail behind it, and a soft
 * Gaussian leading edge — never a hard cut, so no visible seam sweeps by.
 */
export const COMET = /* glsl */ `
float comet(float x, float head, float tailLen, float leadLen) {
  float d = fract(x - head + 0.5) - 0.5;
  return d < 0.0 ? exp(d / tailLen) : exp(-(d * d) / (leadLen * leadLen));
}
`

/** Fullscreen triangle-free quad: positions are already in clip space. */
export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

/** Soft round sprite for gl_POINTS. */
export const POINT_SPRITE = /* glsl */ `
float sprite(vec2 c) {
  float d = length(c - 0.5);
  return smoothstep(0.5, 0.0, d);
}
`
