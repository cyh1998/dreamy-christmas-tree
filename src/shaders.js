export const particleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uHeight;
  uniform float uRadius;
  uniform float uPixelRatio;
  uniform float uSnow;
  uniform float uCameraAngle;
  uniform float uRotation;
  uniform float uGarlandSpeed;
  uniform vec3 uFormation;
  attribute vec3 aOrigin;
  attribute vec4 aSeed;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aKind;
  varying vec3 vColor;
  varying float vOpacity;
  varying float vGlint;

  const float TAU = 6.28318530718;
  mat2 rotate(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

  void main() {
    float seed = aSeed.x;
    float p = smoothstep(0.0, 1.0, clamp((uTime - uFormation.x - seed * uFormation.y) / uFormation.z, 0.0, 1.0));
    vec3 target = position;
    float opacity = 1.0;
    float size = aSize;
    float shimmer = 0.76 + 0.24 * sin(uTime * (0.5 + seed * 0.6) + aSeed.y * TAU);

    if (aKind < 0.5) {
      // Small independent drift keeps the silhouette legible after formation.
      target += vec3(sin(uTime * 0.3 + seed * 40.0), sin(uTime * 0.24 + seed * 30.0),
        cos(uTime * 0.26 + aSeed.y * 35.0)) * 0.026;
      opacity = 0.38 + aSeed.z * 0.48;
    } else if (aKind < 1.5) {
      float t = fract(aSeed.z + max(uTime - 8.0, 0.0) * uGarlandSpeed);
      float angle = t * TAU * 4.15 + 0.25;
      float r = uRadius * (1.0 - t) * 1.045;
      float spread = (aSeed.y - 0.5) * 0.065;
      target = vec3(cos(angle) * (r + spread), t * uHeight + spread, sin(angle) * (r + spread));
      opacity = 0.65 * smoothstep(0.0, 0.025, t) * (1.0 - smoothstep(0.96, 1.0, t));
    } else if (aKind < 2.5) {
      opacity = 0.82;
      shimmer *= 1.25;
    } else if (aKind < 3.5) {
      target.xz = rotate(uCameraAngle) * target.xz;
      p = smoothstep(6.8, 11.7, uTime);
      shimmer = 0.88 + 0.12 * sin(uTime * 0.8);
      opacity = 0.55;
    } else if (aKind < 4.5) {
      float life = fract(uTime * 0.055 + aSeed.z);
      float r = length(position.xz) + life * (0.8 + seed * 1.8);
      float a = atan(position.z, position.x) + life * 0.25;
      target = vec3(cos(a) * r, position.y + life * 0.7, sin(a) * r);
      opacity = sin(life * 3.14159265) * 0.48 * smoothstep(7.0, 13.0, uTime);
    } else if (aKind < 5.5) {
      target.xz = rotate(uTime * 0.025) * target.xz;
      target.y += sin(uTime * 0.35 + seed * 20.0) * 0.025;
      opacity = 0.33;
      p = smoothstep(1.5, 10.0, uTime);
    }

    vec3 pos;
    if (aKind < 5.5) {
      if (aKind < 2.5 || (aKind > 3.5 && aKind < 4.5)) target.xz = rotate(uTime * uRotation) * target.xz;
      vec3 scattered = aOrigin;
      scattered.xz = rotate((1.0 - p) * (uTime * (0.09 + seed * 0.1) + p * 3.6)) * scattered.xz;
      scattered.y += sin(uTime * 0.2 + seed * TAU) * 0.45;
      pos = mix(scattered, target, p);
      pos.y += sin(p * 3.14159265) * (0.7 + seed * 0.6);
      float reveal = smoothstep(aSeed.w * 0.8, 2.2 + seed * 1.8, uTime);
      opacity *= reveal * (0.13 + 0.87 * p);
    } else if (aKind < 6.5) {
      pos = position;
      float fall = uTime * (0.18 + seed * 0.33);
      pos.y = mod(position.y + 5.0 - fall, 22.0) - 5.0;
      pos.x += sin(uTime * 0.15 + seed * 30.0) * 0.65;
      pos.z += cos(uTime * 0.11 + aSeed.y * 20.0) * 0.35;
      opacity = (0.12 + aSeed.w * 0.22) * uSnow;
    } else {
      pos = position;
      opacity = 0.24 * shimmer;
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(size * uPixelRatio * 58.0 / max(-mv.z, 0.1), 1.0, 24.0 * uPixelRatio);
    // A few nearby snowflakes soften naturally into tiny out-of-focus flecks.
    if (aKind > 5.5 && aKind < 6.5) gl_PointSize = min(gl_PointSize * (1.0 + (1.0 - smoothstep(3.0, 10.0, -mv.z)) * 0.5), 8.0 * uPixelRatio);
    vOpacity = opacity * smoothstep(1.2, 3.5, -mv.z);
    vColor = aColor * shimmer;
    vGlint = aKind < 5.5 && aSeed.w > 0.975 ? 1.0 : 0.0;
  }
`;

export const particleFragment = /* glsl */ `
  uniform float uGlow;
  varying vec3 vColor;
  varying float vOpacity;
  varying float vGlint;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = dot(p, p);
    if (d > 0.25) discard;
    float core = exp(-d * 35.0);
    float halo = exp(-d * 9.0) * 0.15;
    float rays = (exp(-abs(p.x) * 65.0) + exp(-abs(p.y) * 65.0)) * exp(-d * 13.0) * 0.14 * vGlint;
    float alpha = (core + halo + rays) * vOpacity;
    gl_FragColor = vec4(vColor * (0.92 + uGlow * 0.4), alpha);
  }
`;

export const haloVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const haloFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float glow = exp(-r * r * 8.0) * 0.22;
    float ring = exp(-pow((r - 0.48) * 30.0, 2.0)) * 0.036;
    float rays = pow(0.5 + 0.5 * sin(atan(p.y, p.x) * 24.0 + uTime * 0.05), 10.0) * exp(-r * 6.0) * 0.018;
    float fade = smoothstep(1.0, 9.0, uTime);
    gl_FragColor = vec4(0.82, 0.57, 0.28, (glow + ring + rays) * fade);
  }
`;

export const starGlowFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float glow = exp(-r * r * 7.0) * 0.028;
    float flare = (exp(-abs(p.x) * 100.0) + exp(-abs(p.y) * 100.0)) * exp(-r * 6.0) * 0.1;
    float fade = smoothstep(7.0, 12.0, uTime) * (0.85 + 0.15 * sin(uTime * 0.8));
    gl_FragColor = vec4(1.0, 0.8, 0.43, (glow + flare) * fade);
  }
`;
