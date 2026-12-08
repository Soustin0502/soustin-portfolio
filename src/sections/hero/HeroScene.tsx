/**
 * Hero environment — rendered behind the portrait.
 *  • HaloBackdrop: one fullscreen shader for the dark set, volumetric warmth,
 *    drifting smoke, the golden halo, its energy trails and corona wisps.
 *  • Motes: instanced points — a slow orbiting cloud around the halo plus
 *    ambient dust rising through the frame at different depths.
 * Lazy-loaded; renders only while the hero is visible.
 */
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sceneTime } from '../../scene/time'
import { FULLSCREEN_VERT, NOISE } from '../../scene/glsl'
import { heroSignals } from './heroSignals'
import { pointer } from '../../lib/pointer'
import { damp } from '../../lib/motion'
import type { QualitySettings } from '../../lib/quality'

const FOV = 35
const CAM_Z = 10

const haloFrag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uReveal;
uniform float uGlow;
uniform float uDpr;
uniform vec2 uRes;
uniform vec3 uHalo;      // x, y (css px, top-left origin), radius px
uniform vec2 uMouse;
uniform int uOctaves;
varying vec2 vUv;
${NOISE}

void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  // uHalo already includes the portrait's parallax offset (see useHeroMotion)
  vec2 c = vec2(uHalo.x, uRes.y - uHalo.y);
  float R = max(uHalo.z, 1.0);
  vec2 d = frag - c;
  float r = length(d);
  float ang = atan(d.y, d.x);
  float minDim = min(uRes.x, uRes.y);
  vec2 uv = frag / minDim;
  float t = uTime;

  // ── smoke: domain-warped fbm, lit by the halo ──
  vec2 q = uv * 1.7 + vec2(t * 0.012, -t * 0.008) + uMouse * 0.04;
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.025), uOctaves), fbm(q + vec2(5.2, 1.3) - t * 0.018, uOctaves));
  float smoke = fbm(q * 1.3 + w * 1.9, uOctaves);
  float ringBand = exp(-pow((r - R) / (R * 0.6), 2.0));
  float xN = frag.x / uRes.x;
  float yN = frag.y / uRes.y;
  float rightLow = smoothstep(0.45, 1.0, xN) * smoothstep(0.85, 0.15, yN);
  float leftLow = smoothstep(0.5, 0.0, xN) * smoothstep(0.55, 0.0, yN);
  float region = clamp(ringBand * 0.55 + rightLow * 0.95 + leftLow * 0.45, 0.0, 1.0);
  float smokeA = smoothstep(0.5, 0.95, smoke) * region;

  vec3 col = vec3(0.043, 0.039, 0.035);

  // volumetric warmth behind the subject
  float vol = exp(-r / (R * 1.05));
  col += vec3(0.62, 0.30, 0.08) * vol * 0.24 * uGlow;
  // eclipse: the disc inside the halo reads slightly deeper than the corona
  col *= mix(1.0, 0.82, smoothstep(R * 0.98, R * 0.4, r) * uGlow);

  vec3 smokeLit = mix(vec3(0.16, 0.09, 0.05), vec3(0.95, 0.52, 0.18), clamp(ringBand * 0.9 + rightLow * 0.25, 0.0, 1.0));
  col += smokeLit * smokeA * 0.42 * uGlow;

  // ── halo ring ──
  float wob = (vnoise(vec2(ang * 3.0, t * 0.35)) - 0.5) * 3.0;
  float dr = abs(r - R - wob);
  float a01 = fract((ang - 1.5707963) / 6.2831853 + 1.0);   // 0 at top
  float sweep = min(a01, 1.0 - a01) * 2.0;                    // 0 top → 1 bottom
  float reveal = smoothstep(uReveal * 1.08, uReveal * 1.08 - 0.12, sweep);
  float bias = 0.5 + 0.5 * pow(max(0.0, cos(ang - 0.85)), 1.5);
  float flicker = 0.86 + 0.14 * vnoise(vec2(ang * 9.0, t * 1.3));
  float core = exp(-dr * dr / 1.6);
  float inner = exp(-dr / 5.0) * 0.6;
  float bloom = exp(-dr / 34.0) * 0.26;
  float ringI = (core * 1.35 + inner + bloom) * bias * flicker * reveal;
  vec3 ringCol = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.88, 0.66), clamp(core * 1.1, 0.0, 1.0));
  col += ringCol * ringI * uGlow;

  // ── energy trails travelling along the ring ──
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float dir = i == 0 ? 1.0 : -1.0;
    float head = t * (0.22 + fi * 0.07) * dir + fi * 2.4;
    float da = mod(ang - head + 3.1415926, 6.2831853) - 3.1415926;
    // soft leading edge (no hard cut at the head)
    float trail = dir > 0.0 ? smoothstep(-1.4, 0.0, da) * smoothstep(0.16, 0.0, da)
                            : smoothstep(1.4, 0.0, da) * smoothstep(-0.16, 0.0, da);
    float off = 5.0 * sin(ang * 11.0 + t * 1.7 + fi);
    float wisp = exp(-pow((r - R - off) / (1.6 + 9.0 * (1.0 - trail)), 2.0));
    col += vec3(1.0, 0.82, 0.55) * pow(trail, 3.0) * wisp * 0.9 * reveal * uGlow;
  }

  // ── corona wisps streaming off the ring ──
  float rad = (r - R) / R;
  float wisps = fbm(vec2(ang * 5.0 + t * 0.03, rad * 5.0 - t * 0.12), uOctaves);
  float corona = exp(-abs(rad) * 6.5) * smoothstep(0.48, 0.82, wisps) * bias;
  col += vec3(0.95, 0.48, 0.14) * corona * 0.5 * reveal * uGlow;

  // vignette
  vec2 vv = frag / uRes - vec2(0.55, 0.5);
  col *= 1.0 - dot(vv, vv) * 0.85;
  col = max(col, vec3(0.0));
  gl_FragColor = vec4(col, 1.0);
}
`

function HaloBackdrop({ octaves }: { octaves: number }) {
  const size = useThree((s) => s.size)
  const mouse = useRef({ x: 0, y: 0 })
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uGlow: { value: 0 },
      uDpr: { value: 1 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uHalo: { value: new THREE.Vector3(0, 0, 0) },
      uMouse: { value: new THREE.Vector2() },
      uOctaves: { value: octaves },
    }),
    [octaves],
  )

  // R3F copies the uniforms object onto the material, so always write
  // through the live material instance.
  const material = useRef<THREE.ShaderMaterial>(null)

  useFrame((state, dt) => {
    const u = material.current?.uniforms as typeof uniforms | undefined
    if (!u) return
    u.uTime.value = sceneTime(state.clock.elapsedTime)
    u.uReveal.value = heroSignals.reveal
    u.uGlow.value = heroSignals.glow
    u.uDpr.value = state.gl.getPixelRatio()
    u.uRes.value.set(size.width, size.height)
    u.uHalo.value.set(
      heroSignals.halo.x + heroSignals.offset.x,
      heroSignals.halo.y + heroSignals.offset.y,
      heroSignals.halo.r,
    )
    mouse.current.x = damp(mouse.current.x, pointer.x, 2.5, dt)
    mouse.current.y = damp(mouse.current.y, pointer.y, 2.5, dt)
    u.uMouse.value.set(mouse.current.x, mouse.current.y)
  })

  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        vertexShader={FULLSCREEN_VERT}
        fragmentShader={haloFrag}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  )
}

const motesVert = /* glsl */ `
uniform float uTime;
uniform float uReveal;
uniform float uScale;
uniform vec3 uHaloC;
uniform float uHaloR;
uniform vec2 uBounds;
attribute float aSeed;
attribute float aHalo;
attribute float aSize;
varying float vA;
varying float vWarm;
void main() {
  vec3 p = position;
  if (aHalo > 0.5) {
    float dir = aSeed > 0.5 ? 1.0 : -1.0;
    float ang = p.x + uTime * (0.015 + aSeed * 0.035) * dir;
    float rad = p.y + sin(uTime * 0.4 + aSeed * 30.0) * 0.025;
    p = uHaloC + vec3(cos(ang) * rad * uHaloR, sin(ang) * rad * uHaloR, p.z);
  } else {
    p.y = mod(p.y + uTime * (0.04 + aSeed * 0.1) + uBounds.y, uBounds.y * 2.0) - uBounds.y;
    p.x += sin(uTime * 0.22 + aSeed * 40.0) * 0.18;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
  float tw = 0.45 + 0.55 * sin(uTime * (0.7 + aSeed * 2.2) + aSeed * 60.0);
  vA = max(tw, 0.0) * uReveal * (aHalo > 0.5 ? 1.0 : 0.65);
  vWarm = fract(aSeed * 7.31);
}
`

const motesFrag = /* glsl */ `
varying float vA;
varying float vWarm;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  vec3 c = mix(vec3(1.0, 0.58, 0.2), vec3(1.0, 0.9, 0.7), vWarm);
  gl_FragColor = vec4(c * a * vA, a * vA);
}
`

function Motes({ count }: { count: number }) {
  const size = useThree((s) => s.size)
  const camera = useThree((s) => s.camera)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const halo = new Float32Array(count)
    const sz = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const isHalo = i < count * 0.45
      seed[i] = Math.random()
      halo[i] = isHalo ? 1 : 0
      if (isHalo) {
        // angle, radius factor, depth
        pos[i * 3] = Math.random() * Math.PI * 2
        pos[i * 3 + 1] = 0.82 + Math.pow(Math.random(), 1.6) * 0.65 * (Math.random() > 0.5 ? 1 : -0.35)
        pos[i * 3 + 2] = (Math.random() - 0.5) * 0.8
        sz[i] = 0.012 + Math.random() * 0.026
      } else {
        pos[i * 3] = (Math.random() - 0.5) * 16
        pos[i * 3 + 1] = (Math.random() - 0.5) * 8
        pos[i * 3 + 2] = -4 + Math.random() * 6.5
        sz[i] = 0.01 + Math.pow(Math.random(), 3) * 0.05
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aHalo', new THREE.BufferAttribute(halo, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    return g
  }, [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uScale: { value: 1 },
      uHaloC: { value: new THREE.Vector3() },
      uHaloR: { value: 1 },
      uBounds: { value: new THREE.Vector2(8, 4) },
    }),
    [],
  )

  const cam = useRef({ x: 0, y: 0 })
  const material = useRef<THREE.ShaderMaterial>(null)
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state, dt) => {
    const u = material.current?.uniforms as typeof uniforms | undefined
    if (!u) return
    const visH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const pxToWorld = visH / size.height
    u.uTime.value = sceneTime(state.clock.elapsedTime)
    u.uReveal.value = heroSignals.glow
    u.uScale.value = (size.height * state.gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    u.uHaloC.value.set(
      (heroSignals.halo.x + heroSignals.offset.x - size.width / 2) * pxToWorld,
      -(heroSignals.halo.y + heroSignals.offset.y - size.height / 2) * pxToWorld,
      0,
    )
    u.uHaloR.value = heroSignals.halo.r * pxToWorld
    u.uBounds.value.set((visH * size.width) / size.height / 2 + 1, visH / 2 + 0.5)

    cam.current.x = damp(cam.current.x, pointer.x * 0.35, 2, dt)
    cam.current.y = damp(cam.current.y, pointer.y * 0.2, 2, dt)
    camera.position.set(cam.current.x, cam.current.y, CAM_Z)
    camera.lookAt(0, 0, 0)
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={motesVert}
        fragmentShader={motesFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export default function HeroScene({ active, quality }: { active: boolean; quality: QualitySettings }) {
  return (
    <Canvas
      dpr={quality.dpr}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 0.1, far: 50 }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <HaloBackdrop octaves={quality.smokeOctaves} />
      <Motes count={quality.heroParticles} />
    </Canvas>
  )
}
