/**
 * The supplied artwork, rebuilt as a layered 3D set:
 *   • Backdrop  — the image with the figure removed, set deep at artworkZ,
 *                 breathing with a slight heat-shimmer distortion
 *   • Ring      — an interactive ellipse traced exactly over the artwork's
 *                 ring: draws in on arrival, brightens toward hovered projects
 *   • Figure    — the cut-out figure standing in front (z = 0) with a halo
 *                 rim light; it materialises from the feet up
 *   • Sparks    — motes shed from the silhouette
 * Backdrop and figure sit at different depths, so camera movement gives real
 * parallax between the figure and its own energy field.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { COMET, NOISE } from '../../scene/glsl'
import { sceneTime } from '../../scene/time'
import { damp } from '../../lib/motion'
import { asset } from '../../lib/asset'
import { SCENE, auraGeometry as G, cameraDistance, universeSignals } from './universe'

const PLATE_SRC = asset('/assets/aura-plate.webp')
const FIGURE_SRC = asset('/assets/aura-figure.webp')

function loadTexture(src: string) {
  return new Promise<THREE.Texture>((resolve, reject) => {
    new THREE.TextureLoader().load(
      src,
      (t) => {
        t.colorSpace = THREE.NoColorSpace
        t.minFilter = THREE.LinearMipmapLinearFilter
        t.magFilter = THREE.LinearFilter
        t.anisotropy = 4
        resolve(t)
      },
      undefined,
      reject,
    )
  })
}

/** World-space layout of every layer for the current camera distance. */
function useLayout() {
  const size = useThree((s) => s.size)
  return useMemo(() => {
    const D = cameraDistance(size.width / size.height)
    // ring at artworkZ must project like the nominal ring at ringZ
    const ringRy = (SCENE.ringRadius * (D - SCENE.artworkZ)) / (D - SCENE.ringZ)
    const plateH = (G.image.h * ringRy) / G.ring.ry
    const plateW = (plateH * G.image.w) / G.image.h
    const toLocal = (px: number, py: number) => [(px / G.image.w - 0.5) * plateW, (0.5 - py / G.image.h) * plateH] as const
    const [rcx, rcy] = toLocal(G.ring.cx, G.ring.cy)
    const platePos: [number, number, number] = [-rcx, -rcy, SCENE.artworkZ]
    // figure at z = 0 projects identically when scaled by D / (D - artworkZ)
    const s = D / (D - SCENE.artworkZ)
    const [fcx, fcy] = toLocal((G.crop.x0 + G.crop.x1) / 2, (G.crop.y0 + G.crop.y1) / 2)
    const figW = ((G.crop.x1 - G.crop.x0) / G.image.w) * plateW * s
    const figH = ((G.crop.y1 - G.crop.y0) / G.image.h) * plateH * s
    const figPos: [number, number, number] = [(fcx - rcx) * s, (fcy - rcy) * s, 0]
    return {
      plateW,
      plateH,
      platePos,
      ring: { rx: (G.ring.rx / G.ring.ry) * ringRy, ry: ringRy },
      figW,
      figH,
      figPos,
    }
  }, [size.width, size.height])
}

const planeVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

/* ───────────── backdrop ───────────── */
const plateFrag = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uIntro;
uniform float uEnter;
uniform vec2 uRingUv;     // ring centre in uv
uniform vec2 uRingR;      // ring radii in uv
varying vec2 vUv;
${NOISE}
void main() {
  vec2 uv = vUv;
  // heat shimmer: the energy field never sits perfectly still
  vec2 warp = vec2(vnoise(uv * 9.0 + uTime * 0.12), vnoise(uv * 9.0 - uTime * 0.1 + 7.3)) - 0.5;
  uv += warp * 0.0035;
  vec3 col = texture2D(uMap, uv).rgb;

  // slow pulse that travels around the ring
  vec2 e = (vUv - uRingUv) / uRingR;
  float er = length(e);
  float ang = atan(e.y, e.x);
  float near = exp(-pow((er - 1.0) * 14.0, 2.0));
  col += col * near * 0.35 * (0.5 + 0.5 * sin(ang * 2.0 - uTime * 0.9));

  // dissolve the rectangular frame into the void
  float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
             * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
  float radial = smoothstep(2.05, 1.15, er);
  float a = edge * mix(radial, 1.0, 0.35) * uIntro;

  col *= 0.92 + uEnter * 0.35;
  gl_FragColor = vec4(col, a);
}
`

/* ───────────── interactive ring ───────────── */
const ringFrag = /* glsl */ `
uniform float uTime;
uniform vec2 uR;        // ellipse radii (world)
uniform vec2 uHalf;     // plane half-size (world)
uniform float uFocusA;
uniform float uFocusS;
uniform float uIntro;
uniform float uEnter;
varying vec2 vUv;
${COMET}
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * uHalf;
  vec2 q = p / uR;
  float er = length(q);
  float ang = atan(q.y, q.x);
  float px = max(fwidth(er), 1e-5);
  float d = abs(er - 1.0);

  float a01 = fract((ang - 1.5707963) / 6.2831853 + 1.0);
  float sweep = min(a01, 1.0 - a01) * 2.0;
  float reveal = smoothstep(uIntro * 1.1, uIntro * 1.1 - 0.15, sweep);

  float core = exp(-pow(d / (px * 1.4), 2.0));

  float da = abs(mod(ang - uFocusA + 3.1415926, 6.2831853) - 3.1415926);
  float focus = exp(-da * da * 5.0) * uFocusS;

  // light circling the ring — soft at both ends, and it only brightens the
  // ring's own line and near glow (not the wide bloom), so nothing reads as
  // a seam sweeping across the artwork
  float k = comet(fract(ang / 6.2831853 + 1.0), fract(uTime * 0.045), 0.07, 0.015);
  float nearGlow = exp(-d / (px * 9.0)) * 0.6;
  float wideGlow = exp(-d / (px * 40.0)) * 0.25;

  float I = (core * 0.55 * (0.3 + k * 1.3 + focus * 2.6)
          + nearGlow * 0.4 * (0.3 + k * 0.6 + focus * 2.6)
          + wideGlow * 0.4 * (0.3 + focus * 2.6)) * reveal;
  vec3 col = mix(vec3(1.0, 0.55, 0.16), vec3(1.0, 0.92, 0.75), clamp(core * (0.4 + focus), 0.0, 1.0)) * I;
  col *= 1.0 + uEnter * 1.2;
  gl_FragColor = vec4(col, 1.0);
}
`

/* ───────────── figure ───────────── */
const figureFrag = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uTime;
uniform float uIntro;
uniform float uEnter;
varying vec2 vUv;
${NOISE}
void main() {
  vec4 c = texture2D(uMap, vUv);
  float a = c.a;
  if (a < 0.003) discard;
  float n = 0.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    n += texture2D(uMap, vUv + vec2(cos(ang), sin(ang)) * uTexel * 3.5).a;
  }
  n /= 8.0;
  float edge = clamp((a - n) * 2.4, 0.0, 1.0);
  vec3 col = c.rgb * (1.0 + uEnter * 0.2);
  col += vec3(1.0, 0.7, 0.36) * edge * (0.55 + 0.45 * smoothstep(0.0, 0.9, vUv.y));

  float g = vnoise(vUv * vec2(46.0, 72.0) + uTime * 0.05) * 0.22;
  float front = uIntro * 1.3 - 0.12;
  float h = vUv.y * 0.85 + g;
  float vis = smoothstep(front, front - 0.06, h);
  float seam = smoothstep(0.07, 0.0, abs(h - front + 0.02)) * (1.0 - step(0.999, uIntro));
  col += vec3(1.0, 0.75, 0.4) * seam * 2.2;
  float outA = a * max(vis, seam * 0.8);
  if (outA < 0.02) discard;
  gl_FragColor = vec4(col, outA);
}
`

/* ───────────── sparks ───────────── */
const sparkVert = /* glsl */ `
uniform float uTime;
uniform float uScale;
uniform float uIntro;
attribute float aSeed;
varying float vA;
void main() {
  vec3 p = position;
  float cyc = fract(uTime * (0.05 + aSeed * 0.07) + aSeed * 5.3);
  vec2 dir = normalize(vec2(p.x, p.y + 0.4) + 0.0001);
  p.xy += dir * cyc * (0.25 + aSeed * 0.6);
  p.y += cyc * (0.4 + aSeed * 0.5);
  p.z += (fract(aSeed * 9.1) - 0.5) * cyc * 0.8;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (0.012 + aSeed * 0.02) * uScale / -mv.z;
  vA = sin(cyc * 3.14159) * uIntro;
}
`
const sparkFrag = /* glsl */ `
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * a * vA, a * vA);
}
`

function sampleEdges(img: HTMLImageElement, count: number, w: number, h: number, cx: number, cy: number) {
  const cols = 160
  const rows = Math.round((cols * img.naturalHeight) / img.naturalWidth)
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, cols, rows)
  const d = ctx.getImageData(0, 0, cols, rows).data
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : d[(y * cols + x) * 4 + 3])
  const edges: [number, number][] = []
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (at(x, y) < 128) continue
      if (Math.min(at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)) < 128) edges.push([x, y])
    }
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const [x, y] = edges[Math.floor(Math.random() * edges.length)] ?? [cols / 2, rows / 2]
    pos[i * 3] = ((x + Math.random()) / cols - 0.5) * w + cx
    pos[i * 3 + 1] = (0.5 - (y + Math.random()) / rows) * h + cy
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.2
    seed[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  return g
}

function Sparks({ img, layout, count }: { img: HTMLImageElement; layout: ReturnType<typeof useLayout>; count: number }) {
  const size = useThree((s) => s.size)
  const material = useRef<THREE.ShaderMaterial>(null)
  const geometry = useMemo(
    () => sampleEdges(img, count, layout.figW, layout.figH, layout.figPos[0], layout.figPos[1]),
    [img, count, layout],
  )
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
    <points geometry={geometry} frustumCulled={false} renderOrder={7}>
      <shaderMaterial
        ref={material}
        vertexShader={sparkVert}
        fragmentShader={sparkFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export function AuraArtwork({ sparks }: { sparks: number }) {
  const layout = useLayout()
  const [tex, setTex] = useState<{ plate: THREE.Texture; figure: THREE.Texture } | null>(null)
  const plate = useRef<THREE.ShaderMaterial>(null)
  const ring = useRef<THREE.ShaderMaterial>(null)
  const figure = useRef<THREE.ShaderMaterial>(null)
  const figureGroup = useRef<THREE.Group>(null)
  const focus = useRef({ a: 0, s: 0 })

  useEffect(() => {
    let alive = true
    Promise.all([loadTexture(PLATE_SRC), loadTexture(FIGURE_SRC)]).then(([p, f]) => {
      if (alive) setTex({ plate: p, figure: f })
      else {
        p.dispose()
        f.dispose()
      }
    })
    return () => {
      alive = false
    }
  }, [])
  useEffect(
    () => () => {
      tex?.plate.dispose()
      tex?.figure.dispose()
    },
    [tex],
  )

  const ringHalf = useMemo(() => new THREE.Vector2(layout.ring.rx * 1.35, layout.ring.ry * 1.35), [layout])

  const uniforms = useMemo(
    () => ({
      plate: {
        uMap: { value: null as THREE.Texture | null },
        uTime: { value: 0 },
        uIntro: { value: 0 },
        uEnter: { value: 0 },
        uRingUv: { value: new THREE.Vector2(G.ring.cx / G.image.w, 1 - G.ring.cy / G.image.h) },
        uRingR: { value: new THREE.Vector2(G.ring.rx / G.image.w, G.ring.ry / G.image.h) },
      },
      ring: {
        uTime: { value: 0 },
        uR: { value: new THREE.Vector2(1, 1) },
        uHalf: { value: new THREE.Vector2(1, 1) },
        uFocusA: { value: 0 },
        uFocusS: { value: 0 },
        uIntro: { value: 0 },
        uEnter: { value: 0 },
      },
      figure: {
        uMap: { value: null as THREE.Texture | null },
        uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
        uTime: { value: 0 },
        uIntro: { value: 0 },
        uEnter: { value: 0 },
      },
    }),
    [],
  )

  useFrame((state, dt) => {
    const t = sceneTime(state.clock.elapsedTime)
    const intro = universeSignals.intro
    const enter = universeSignals.enter

    const p = plate.current?.uniforms
    if (p && tex) {
      p.uMap.value = tex.plate
      p.uTime.value = t
      p.uIntro.value = Math.min(1, intro * 1.4)
      p.uEnter.value = enter
    }

    const target = -universeSignals.focusAngle
    let delta = target - focus.current.a
    delta = Math.atan2(Math.sin(delta), Math.cos(delta))
    focus.current.a += delta * (1 - Math.exp(-8 * dt))
    focus.current.s = damp(focus.current.s, universeSignals.focusStrength, 6, dt)
    const r = ring.current?.uniforms
    if (r) {
      r.uTime.value = t
      r.uR.value.set(layout.ring.rx, layout.ring.ry)
      r.uHalf.value.copy(ringHalf)
      r.uFocusA.value = focus.current.a
      r.uFocusS.value = focus.current.s
      r.uIntro.value = intro
      r.uEnter.value = enter
    }

    const f = figure.current?.uniforms
    const img = tex?.figure.image as HTMLImageElement | undefined
    if (f && tex && img) {
      f.uMap.value = tex.figure
      f.uTexel.value.set(1 / img.naturalWidth, 1 / img.naturalHeight)
      f.uTime.value = t
      f.uIntro.value = Math.min(1, intro * 1.15)
      f.uEnter.value = enter
    }
    if (figureGroup.current) {
      figureGroup.current.position.y = Math.sin(t * 0.6) * 0.05
    }
  })

  if (!tex) return null
  const figImg = tex.figure.image as HTMLImageElement

  return (
    <group>
      <mesh position={layout.platePos} renderOrder={0}>
        <planeGeometry args={[layout.plateW, layout.plateH]} />
        <shaderMaterial ref={plate} vertexShader={planeVert} fragmentShader={plateFrag} uniforms={uniforms.plate} transparent depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, SCENE.artworkZ + 0.01]} renderOrder={1}>
        <planeGeometry args={[ringHalf.x * 2, ringHalf.y * 2]} />
        <shaderMaterial
          ref={ring}
          vertexShader={planeVert}
          fragmentShader={ringFrag}
          uniforms={uniforms.ring}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <group ref={figureGroup}>
        <mesh position={layout.figPos} renderOrder={5}>
          <planeGeometry args={[layout.figW, layout.figH]} />
          <shaderMaterial ref={figure} vertexShader={planeVert} fragmentShader={figureFrag} uniforms={uniforms.figure} transparent depthWrite />
        </mesh>
        <Sparks img={figImg} layout={layout} count={sparks} />
      </group>
    </group>
  )
}
