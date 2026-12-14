'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { gsap } from '@/lib/gsap';
import { scrollVelocity } from '@/lib/scroll-velocity';

/* -------------------------------------------------------------------------- shaders */

const vertex = /* glsl */ `
uniform float uTime;
uniform float uPhase;
uniform float uAmp;
uniform float uW;
uniform float uH;
uniform vec2 uMouse;     // world xy
uniform float uPush;     // 0..1 mouse influence
varying vec2 vUv;
varying vec3 vNormal;
varying float vFold;

vec3 displace(vec3 p) {
  float x = p.x / uW;                 // -0.5 .. 0.5 along the ribbon
  float t = uTime;
  float k = 6.28318;

  // layered travelling waves (silk in a breeze)
  float w = sin(x * k * 1.15 + t * 0.85 + uPhase) * 0.55
          + sin(x * k * 2.4 - t * 1.25 + uPhase * 1.7 + p.y * 1.4) * 0.22
          + sin(x * k * 0.45 + t * 0.35) * 0.4;

  vec3 q = p;
  q.z += w * uAmp * 0.55;
  q.y += sin(x * k * 0.8 + t * 0.6 + uPhase) * uH * 0.32 * uAmp;

  // twist across the width
  float tw = sin(x * k * 0.9 + t * 0.5 + uPhase * 0.6) * 0.75 * uAmp;
  q.z += p.y * tw;

  // mouse: a gentle push away from the viewer
  vec4 world = modelMatrix * vec4(q, 1.0);
  vec2 d = world.xy - uMouse;
  q.z -= exp(-dot(d, d) * 1.8) * 0.55 * uPush;

  return q;
}

void main() {
  vUv = uv;
  vec3 p = displace(position);
  // normal from finite differences of the displaced surface
  float e = 0.02;
  vec3 px = displace(position + vec3(e, 0.0, 0.0));
  vec3 py = displace(position + vec3(0.0, e, 0.0));
  vNormal = normalize(normalMatrix * normalize(cross(px - p, py - p)));
  vFold = p.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const fragment = /* glsl */ `
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uRepeat;
uniform float uAspect;
varying vec2 vUv;
varying vec3 vNormal;
varying float vFold;

void main() {
  vec2 uv = vec2(vUv.x * uRepeat, vUv.y * uRepeat / uAspect);
  vec3 a = texture2D(uTexA, uv).rgb;
  vec3 b = texture2D(uTexB, uv).rgb;
  // cross-fade sweeps along the ribbon like a new thread being woven in
  float m = smoothstep(0.0, 1.0, uMix * 1.6 - vUv.x * 0.6);
  vec3 base = mix(a, b, m);

  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 L = normalize(vec3(-0.35, 0.55, 0.85));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  float diff = max(dot(n, L), 0.0) * 0.6 + 0.48;
  float spec = pow(max(dot(n, H), 0.0), 36.0) * 0.55;          // silk highlight
  float sheen = pow(1.0 - abs(dot(n, V)), 2.0) * 0.35;          // grazing sheen

  vec3 col = base * diff + vec3(1.0, 0.95, 0.85) * spec + base * sheen;
  // selvedge: darker, slightly golden edges
  float edge = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
  col = mix(col * 0.7 + vec3(0.12, 0.08, 0.0), col, edge);
  gl_FragColor = vec4(col, 1.0);
}
`;

/* -------------------------------------------------------------------------- textures */

const loader = new THREE.TextureLoader();
const cache = new Map<string, Promise<THREE.Texture>>();

function loadTexture(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    cache.set(url, p);
  }
  return p;
}

/* -------------------------------------------------------------------------- ribbon */

// empty slot texture lives in lib/constants (EMPTY_SILK) so the page bundle never imports three

/** Pointer in normalised device coords (-1..1), written by the DOM wrapper. */
export type PointerRef = MutableRefObject<{ x: number; y: number; inside: boolean }>;

function Ribbon({
  url,
  index,
  segments,
  reduce,
  pointer,
}: {
  url: string;
  index: number;
  segments: [number, number];
  reduce: boolean;
  pointer: PointerRef;
}) {
  const { viewport, invalidate } = useThree();
  const tmp = useMemo(() => new THREE.Vector2(), []);
  const W = viewport.width * 1.3;
  const H = Math.min(viewport.height * 0.24, viewport.width * 0.14);
  const current = useRef<string | null>(null);
  const mouse = useRef(new THREE.Vector2(99, 99));

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 1.5 },
          uPhase: { value: index * 2.1 },
          uAmp: { value: 1 },
          uW: { value: W },
          uH: { value: H },
          uMouse: { value: new THREE.Vector2(99, 99) },
          uPush: { value: 0 },
          uTexA: { value: null },
          uTexB: { value: null },
          uMix: { value: 0 },
          uRepeat: { value: 7 },
          uAspect: { value: W / H },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index],
  );

  // texture swap → cross-fade A → B
  useEffect(() => {
    let cancelled = false;
    loadTexture(url).then((tex) => {
      if (cancelled) return;
      const u = material.uniforms;
      if (!current.current) {
        u.uTexA.value = tex;
        u.uTexB.value = tex;
      } else {
        gsap.killTweensOf(u.uMix);
        u.uTexB.value = tex;
        u.uMix.value = 0;
        gsap.to(u.uMix, {
          value: 1,
          duration: reduce ? 0 : 1.1,
          ease: 'power2.inOut',
          onUpdate: invalidate, // keeps 'demand' frameloops rendering the fade
          onComplete: () => {
            u.uTexA.value = tex;
            u.uMix.value = 0;
            invalidate();
          },
        });
      }
      current.current = url;
      invalidate();
    });
    return () => {
      cancelled = true;
    };
  }, [url, material, reduce, invalidate]);

  useFrame((_, dt) => {
    const u = material.uniforms;
    u.uW.value = W;
    u.uH.value = H;
    u.uAspect.value = W / H;
    if (reduce) return; // static ribbons
    const step = Math.min(dt, 1 / 20);
    // scroll stirs the fabric
    const sv = Math.min(1.2, Math.abs(scrollVelocity()) * 0.04);
    u.uAmp.value += (1 + sv - u.uAmp.value) * 0.05;
    u.uTime.value += step * (1 + sv * 0.8);

    // pointer → world, eased
    const p = pointer.current;
    if (p.inside) {
      tmp.set((p.x * viewport.width) / 2, (p.y * viewport.height) / 2);
      if (mouse.current.x > 50) mouse.current.copy(tmp); // first entry: no long glide in
      mouse.current.lerp(tmp, 0.08);
    }
    (u.uMouse.value as THREE.Vector2).copy(mouse.current);
    u.uPush.value += ((p.inside ? 1 : 0) - u.uPush.value) * 0.05;
  });

  const y = (1 - index) * H * 0.78;
  return (
    <mesh material={material} position={[0, y, index * 0.06]} rotation={[0, 0, [-0.07, 0.035, -0.02][index] ?? 0]}>
      <planeGeometry key={`${W.toFixed(2)}-${H.toFixed(2)}`} args={[W, H, segments[0], segments[1]]} />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- canvas */

export default function WeaveCanvas({
  urls,
  active,
  reduce,
  mobile,
  pointer,
  onReady,
}: {
  urls: string[];
  active: boolean;
  reduce: boolean;
  mobile: boolean;
  pointer: PointerRef;
  onReady?: () => void;
}) {
  return (
    <Canvas
      flat
      linear
      onCreated={() => onReady?.()}
      // render only while on screen; reduced motion renders on demand (static ribbons)
      frameloop={active && !reduce ? 'always' : 'demand'}
      dpr={mobile ? [1, 1.5] : [1, 2]}
      camera={{ fov: 35, position: [0, 0, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {urls.map((url, i) => (
        <Ribbon key={i} index={i} url={url} reduce={reduce} pointer={pointer} segments={mobile ? [100, 20] : [200, 40]} />
      ))}
    </Canvas>
  );
}
