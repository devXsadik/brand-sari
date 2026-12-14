'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, type MutableRefObject } from 'react';
import * as THREE from 'three';

const vertex = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform float uSide;   // -1 left, +1 right
uniform float uW;      // plane width (world units)
varying vec2 vUv;
varying float vFold;
varying vec2 vWorld;

void main() {
  vUv = uv;
  vec3 p = position;

  float inner = uSide < 0.0 ? uv.x : 1.0 - uv.x;   // 1 at the centre edge
  float fromTop = 1.0 - uv.y;                         // bottom lags behind the rail

  float prog = clamp(uOpen * 1.45 - fromTop * 0.32 - (1.0 - inner) * 0.14, 0.0, 1.0);
  prog = prog * prog * (3.0 - 2.0 * prog);

  // gather the cloth toward the outer edge, then pull it off-stage
  p.x = mix(p.x, uSide * uW * 0.5, prog * 0.86);
  p.x += uSide * uW * 0.32 * smoothstep(0.72, 1.0, uOpen);

  // vertical velvet folds; tighter and deeper as the cloth bunches
  float wob = sin(uv.y * 2.6 + uTime * 0.7 + uSide) * 0.6;
  float fold = sin(uv.x * 46.0 + uSide * 1.7 + wob) + 0.35 * sin(uv.x * 113.0 + uv.y * 1.5);
  float amp = uW * (0.012 + prog * 0.032);
  p.z = fold * amp;

  // ripple travelling down while the curtain is moving
  float moving = prog * (1.0 - prog) * 4.0;
  p.z += sin(uv.y * 9.0 - uTime * 5.0 + uv.x * 6.0) * uW * 0.02 * moving;
  p.x += sin(uv.y * 7.0 - uTime * 4.0) * uW * 0.012 * moving * fromTop;

  // idle sway
  p.x += sin(uTime * 0.9 + uv.x * 3.0) * uW * 0.004 * fromTop;

  vFold = fold / 1.35;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xy;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uSide;
uniform vec2 uView;
varying vec2 vUv;
varying float vFold;
varying vec2 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  float f = vFold;
  float light = smoothstep(-1.0, 1.0, f);

  vec3 col = uColor * (0.2 + 0.95 * light);
  col += vec3(0.45, 0.10, 0.12) * pow(max(f, 0.0), 5.0) * 0.55;   // velvet crest sheen
  col *= mix(0.5, 1.0, smoothstep(-1.0, -0.2, f));                 // deep troughs

  // warm spotlight from above centre stage
  vec2 c = vec2(0.0, uView.y * 0.2);
  float d = length((vWorld - c) / vec2(uView.x * 0.55, uView.y * 0.8));
  float spot = 1.0 - smoothstep(0.0, 1.0, d);
  col *= 0.42 + 0.9 * spot;
  col += vec3(0.16, 0.07, 0.01) * spot * light;

  col *= mix(0.55, 1.0, smoothstep(0.0, 0.35, vUv.y));   // floor shadow
  col *= mix(0.55, 1.0, smoothstep(1.0, 0.88, vUv.y));   // under the pelmet

  // gold trim on the leading edge
  float inner = uSide < 0.0 ? vUv.x : 1.0 - vUv.x;
  float trim = smoothstep(0.984, 0.99, inner);
  col = mix(col, vec3(0.91, 0.72, 0.29) * (0.55 + 0.7 * light) * (0.5 + 0.7 * spot), trim);

  col += (hash(vUv * vec2(900.0, 1700.0) + fract(uTime)) - 0.5) * 0.035;   // pile grain
  gl_FragColor = vec4(col, 1.0);
}
`;

function Curtain({ side, open }: { side: -1 | 1; open: MutableRefObject<number> }) {
  const { viewport } = useThree();
  const w = viewport.width / 2 + viewport.width * 0.045;
  const h = viewport.height * 1.08;

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uOpen: { value: 0 },
          uSide: { value: side },
          uW: { value: w },
          uView: { value: new THREE.Vector2(viewport.width, viewport.height) },
          uColor: { value: new THREE.Vector3(0.66, 0.07, 0.13) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [side],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uOpen.value = open.current;
    u.uW.value = w;
    (u.uView.value as THREE.Vector2).set(viewport.width, viewport.height);
  });

  return (
    <mesh position={[(side * viewport.width) / 4 + side * viewport.width * 0.0, 0, 0]} material={material}>
      <planeGeometry key={`${w}-${h}`} args={[w, h, 140, 48]} />
    </mesh>
  );
}

export default function CurtainScene({ open, onReady }: { open: MutableRefObject<number>; onReady?: () => void }) {
  return (
    <Canvas
      flat
      linear
      dpr={[1, 1.75]}
      camera={{ fov: 35, position: [0, 0, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={() => onReady?.()}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Curtain side={-1} open={open} />
      <Curtain side={1} open={open} />
    </Canvas>
  );
}
