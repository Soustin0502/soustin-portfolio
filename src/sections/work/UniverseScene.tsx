/**
 * Project universe environment:
 *   Atmosphere  — fullscreen fog and warm core light (shader)
 *   OrbitRings  — tilted concentric orbits carrying comet-like energy trails
 *   Dust        — instanced motes at many depths, slowly circling
 *   AuraArtwork — the supplied artwork split into backdrop, ring and figure layers
 *   CameraRig   — pointer parallax and the push-in when a project opens
 */
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { motionScale, sceneTime } from '../../scene/time'
import { COMET, FULLSCREEN_VERT, NOISE } from '../../scene/glsl'
import { pointer } from '../../lib/pointer'
import { damp } from '../../lib/motion'
import type { QualitySettings } from '../../lib/quality'
import { AuraArtwork } from './AuraArtwork'
import { SCENE, cameraDistance, universeSignals } from './universe'

/* ───────────────────────────── Atmosphere ───────────────────────────── */
const atmosphereFrag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform float uDpr;
uniform vec2 uMouse;
uniform float uIntro;
uniform float uRingPx;
uniform int uOctaves;
${NOISE}
void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 c = uRes * 0.5 - uMouse * vec2(14.0, 8.0);
  vec2 d = frag - c;
  float r = length(d);
  float minDim = min(uRes.x, uRes.y);
  vec2 uv = frag / minDim;
  float t = uTime;

  vec3 col = vec3(0.043, 0.039, 0.035);
  float core = exp(-r / (uRingPx * 1.15));
  col += vec3(0.55, 0.27, 0.08) * core * 0.26 * uIntro;

  vec2 q = uv * 1.3 + vec2(t * 0.01, t * 0.006) + uMouse * 0.03;
  float n = fbm(q + fbm(q * 1.4 - t * 0.015, uOctaves) * 1.6, uOctaves);
  float band = exp(-pow((r - uRingPx * 1.1) / (uRingPx * 0.9), 2.0));
  float fog = smoothstep(0.45, 0.95, n) * (0.35 + band * 0.65);
  col += mix(vec3(0.12, 0.07, 0.04), vec3(0.75, 0.38, 0.12), band * 0.8) * fog * 0.32 * uIntro;

  vec2 vv = frag / uRes - 0.5;
  col *= 1.0 - dot(vv, vv) * 1.1;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`

function Atmosphere({ octaves }: { octaves: number }) {
  const size = useThree((s) => s.size)
  const material = useRef<THREE.ShaderMaterial>(null)
  const mouse = useRef({ x: 0, y: 0 })
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uDpr: { value: 1 },
      uMouse: { value: new THREE.Vector2() },
      uIntro: { value: 0 },
      uRingPx: { value: 300 },
      uOctaves: { value: octaves },
    }),
    [octaves],
  )
  useFrame((state, dt) => {
    const u = material.current?.uniforms as typeof uniforms | undefined
    if (!u) return
    mouse.current.x = damp(mouse.current.x, pointer.x, 2, dt)
    mouse.current.y = damp(mouse.current.y, pointer.y, 2, dt)
    u.uTime.value = sceneTime(state.clock.elapsedTime)
    u.uRes.value.set(size.width, size.height)
    u.uDpr.value = state.gl.getPixelRatio()
    u.uMouse.value.set(mouse.current.x, mouse.current.y)
    u.uIntro.value = universeSignals.intro
    const dist = cameraDistance(size.width / size.height) - SCENE.ringZ
    u.uRingPx.value = (SCENE.ringRadius / (2 * dist * Math.tan((SCENE.fov * Math.PI) / 360))) * size.height
  })
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        vertexShader={FULLSCREEN_VERT}
        fragmentShader={atmosphereFrag}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}

/* ───────────────────────────── shared vertex ───────────────────────────── */
const ringVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
/* ───────────────────────────── Orbit rings ───────────────────────────── */
const orbitFrag = /* glsl */ `
uniform float uTime;
uniform float uSpeed;
uniform float uOffset;
uniform float uBase;
uniform float uIntro;
uniform vec3 uColor;
varying vec2 vUv;
${COMET}
void main() {
  // mirror the loop for counter-rotating orbits so the tail always trails
  bool fwd = uSpeed >= 0.0;
  float x = fwd ? vUv.x : 1.0 - vUv.x;
  float s = abs(uSpeed);
  float tail = comet(x, fract(uTime * s + uOffset), 0.07, 0.006);
  float tail2 = comet(x, fract(uTime * s * 0.63 + uOffset + 0.5), 0.045, 0.006) * 0.6;
  float I = (uBase + tail * 1.6 + tail2) * uIntro;
  gl_FragColor = vec4(uColor * I, I);
}
`

interface OrbitSpec {
  radius: number
  rotation: [number, number, number]
  speed: number
  offset: number
  base: number
  color: string
  spin: number
}

const ORBITS: OrbitSpec[] = [
  { radius: 2.95, rotation: [1.26, 0.12, 0.05], speed: 0.045, offset: 0.0, base: 0.14, color: '#FFB347', spin: 0.02 },
  { radius: 3.55, rotation: [1.36, -0.28, 0.3], speed: -0.03, offset: 0.4, base: 0.1, color: '#FFD58A', spin: -0.012 },
  { radius: 2.6, rotation: [-1.22, 0.32, -0.22], speed: 0.06, offset: 0.7, base: 0.07, color: '#FF9A3C', spin: 0.016 },
]
/** Orbits sit around the chest so their front arcs never cross the face. */
const ORBIT_Y = -0.55

function OrbitRing({ spec }: { spec: OrbitSpec }) {
  const mesh = useRef<THREE.Mesh>(null)
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: spec.speed },
      uOffset: { value: spec.offset },
      uBase: { value: spec.base },
      uIntro: { value: 0 },
      uColor: { value: new THREE.Color(spec.color) },
    }),
    [spec],
  )
  useFrame((state, dt) => {
    const u = material.current?.uniforms as typeof uniforms | undefined
    if (u) {
      u.uTime.value = sceneTime(state.clock.elapsedTime)
      u.uIntro.value = universeSignals.intro
    }
    if (mesh.current) mesh.current.rotation.z += spec.spin * dt * motionScale()
  })
  return (
    <group rotation={spec.rotation} position={[0, ORBIT_Y, 0]}>
      {/* drawn before the figure so arcs passing behind the head are covered */}
      <mesh ref={mesh} renderOrder={1.5}>
        <torusGeometry args={[spec.radius, 0.0065, 6, 420]} />
        <shaderMaterial
          ref={material}
          vertexShader={ringVert}
          fragmentShader={orbitFrag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

/* ───────────────────────────── Dust ───────────────────────────── */
const dustVert = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform float uIntro;
attribute float aSeed;
attribute float aSize;
varying float vA;
varying float vWarm;
void main() {
  vec3 p = position;
  float a = uTime * (0.01 + aSeed * 0.02);
  float c = cos(a), s = sin(a);
  p.xz = mat2(c, -s, s, c) * p.xz;
  p.y += sin(uTime * 0.3 + aSeed * 30.0) * 0.08;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
  float tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 50.0));
  vA = tw * uIntro * smoothstep(0.5, 3.0, -mv.z);
  vWarm = fract(aSeed * 13.7);
}
`
const dustFrag = /* glsl */ `
varying float vA;
varying float vWarm;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  vec3 c = mix(vec3(1.0, 0.6, 0.22), vec3(1.0, 0.92, 0.75), vWarm);
  gl_FragColor = vec4(c * a * vA, a * vA);
}
`

function Dust({ count }: { count: number }) {
  const size = useThree((s) => s.size)
  const material = useRef<THREE.ShaderMaterial>(null)
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const sz = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      // flattened shell around the ring, a few motes close to camera
      const near = Math.random() < 0.08
      const r = near ? 3 + Math.random() * 4 : 2.2 + Math.pow(Math.random(), 0.7) * 7
      const th = Math.random() * Math.PI * 2
      const ph = Math.acos(2 * Math.random() - 1)
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th)
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.6
      pos[i * 3 + 2] = near ? 2 + Math.random() * 5 : r * Math.sin(ph) * Math.sin(th) - 1
      seed[i] = Math.random()
      sz[i] = 0.01 + Math.pow(Math.random(), 4) * 0.05
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    return g
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 1 }, uIntro: { value: 0 } }), [])
  useFrame((state) => {
    const u = material.current?.uniforms as typeof uniforms | undefined
    if (!u) return
    u.uTime.value = sceneTime(state.clock.elapsedTime)
    u.uScale.value = (size.height * state.gl.getPixelRatio()) / (2 * Math.tan((SCENE.fov * Math.PI) / 360))
    u.uIntro.value = universeSignals.intro
  })
  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={4}>
      <shaderMaterial
        ref={material}
        vertexShader={dustVert}
        fragmentShader={dustFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/* ───────────────────────────── Camera ───────────────────────────── */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const s = useRef({ x: 0, y: 0 })
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    s.current.x = damp(s.current.x, pointer.x, 2.2, dt)
    s.current.y = damp(s.current.y, pointer.y, 2.2, dt)
    const base = cameraDistance(size.width / size.height)
    const e = universeSignals.enter
    const ang = universeSignals.enterAngle
    // travel toward the chosen project's side of the orbit
    const ex = Math.cos(ang) * 1.9 * e
    const ey = -Math.sin(ang) * 1.3 * e
    camera.position.set(s.current.x * 0.7 + ex, s.current.y * 0.4 + ey, base - e * (base * 0.45))
    look.set(ex * 0.6, ey * 0.6, 0)
    camera.lookAt(look)
  })
  return null
}

export default function UniverseScene({ active, quality }: { active: boolean; quality: QualitySettings }) {
  return (
    <Canvas
      dpr={quality.dpr}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [0, 0, SCENE.baseDistance], fov: SCENE.fov, near: 0.1, far: 60 }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <Atmosphere octaves={Math.max(3, quality.smokeOctaves - 1)} />
      <AuraArtwork sparks={Math.round(quality.dust * 0.3)} />
      {ORBITS.map((o, i) => (
        <OrbitRing key={i} spec={o} />
      ))}
      <Dust count={quality.dust} />
      <CameraRig />
    </Canvas>
  )
}
