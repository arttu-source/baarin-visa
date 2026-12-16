import { useMemo, type RefObject } from "react";
import * as THREE from "three";
import { Flat } from "./parts";
import { WINDOW } from "./Room";

// The view through the window behind the bartender: a snowy Finnish winter night.
// Everything out here is lit by emissive colour only, so the interior lamps and the
// fog do not wash it out.

const WALL_Z = -1.9;
export const SNOW_FLAKES = 260;
const GROUND_Y = 0.9;

function Cold(props: { color: string; emissive: string; glow?: number; opacity?: number }) {
  const { color, emissive, glow = 0.8, opacity } = props;
  return (
    <meshStandardMaterial
      flatShading
      fog={false}
      roughness={1}
      color={color}
      emissive={emissive}
      emissiveIntensity={glow}
      {...(opacity !== undefined ? { transparent: true, opacity, depthWrite: false } : {})}
    />
  );
}

function makeSkyTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#050b1f");
    grad.addColorStop(0.55, "#102446");
    grad.addColorStop(0.85, "#2a4a6e");
    grad.addColorStop(1, "#4a6f8c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 8, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Vertical curtains of light; the stripes are periodic so the texture can scroll. */
function makeAuroraTexture(seed: number) {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    // White: the material colour tints each curtain by how rare the answer was.
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.7)");
    grad.addColorStop(0.75, "rgba(255,255,255,0.3)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const strength =
        0.5 +
        0.22 * Math.sin(t * 3 + seed) +
        0.18 * Math.sin(t * 7 + seed * 2) +
        0.1 * Math.sin(t * 13 + seed * 3);
      ctx.globalAlpha = Math.max(0.05, Math.min(1, strength));
      ctx.fillRect(x, 0, 1, h);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

const AURORA = [
  { z: -16.4, y: 5.7, w: 26, h: 5 },
  { z: -15.9, y: 5.5, w: 22, h: 4 },
  { z: -15.4, y: 5.3, w: 18, h: 3.4 },
];

function Reindeer({ x, nose }: { x: number; nose?: boolean }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[0.55, 0.26, 0.2]} />
        <Cold color="#7a4f2e" emissive="#4a2c14" glow={0.9} />
      </mesh>
      {[-0.2, 0.2].flatMap((lx) =>
        [-0.07, 0.07].map((lz) => (
          <mesh key={`${lx}${lz}`} position={[lx, 0.2, lz]}>
            <boxGeometry args={[0.05, 0.3, 0.05]} />
            <Cold color="#5a3a22" emissive="#33200f" glow={0.9} />
          </mesh>
        )),
      )}
      <mesh position={[0.34, 0.55, 0]}>
        <boxGeometry args={[0.2, 0.18, 0.15]} />
        <Cold color="#8a5a34" emissive="#4a2c14" glow={0.9} />
      </mesh>
      {[-0.05, 0.05].map((lz) => (
        <mesh key={lz} position={[0.34, 0.72, lz]} rotation={[0, 0, -0.3]}>
          <cylinderGeometry args={[0.012, 0.012, 0.22, 4]} />
          <Cold color="#d6c49a" emissive="#8a7a50" glow={0.9} />
        </mesh>
      ))}
      {nose ? (
        <mesh position={[0.46, 0.55, 0]}>
          <sphereGeometry args={[0.045, 6, 5]} />
          <meshBasicMaterial color="#ff2a2a" fog={false} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
}

/** Santa's sleigh and four reindeer, flying left to right; the stepper moves it. */
function Sleigh() {
  return (
    <group>
      {[2.7, 2.0, 1.3, 0.6].map((x, i) => (
        <Reindeer key={x} x={x} nose={i === 0} />
      ))}
      <mesh position={[1.5, 0.45, 0]}>
        <boxGeometry args={[2.4, 0.015, 0.015]} />
        <Cold color="#d6b85a" emissive="#8a7a30" glow={1} />
      </mesh>
      <group position={[-0.3, 0, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.9, 0.3, 0.45]} />
          <Cold color="#b3262a" emissive="#5a0f12" glow={0.9} />
        </mesh>
        <mesh position={[-0.5, 0.5, 0]}>
          <boxGeometry args={[0.1, 0.35, 0.45]} />
          <Cold color="#b3262a" emissive="#5a0f12" glow={0.9} />
        </mesh>
        {[-0.2, 0.2].map((z) => (
          <mesh key={z} position={[0.05, 0.12, z]}>
            <boxGeometry args={[1.1, 0.04, 0.04]} />
            <Cold color="#d6b85a" emissive="#8a7a30" glow={1} />
          </mesh>
        ))}
        <mesh position={[-0.1, 0.72, 0]}>
          <boxGeometry args={[0.3, 0.38, 0.28]} />
          <Cold color="#d02a2e" emissive="#6a1216" glow={1} />
        </mesh>
        <mesh position={[-0.1, 0.99, 0]}>
          <boxGeometry args={[0.2, 0.18, 0.2]} />
          <Cold color="#f0c9a0" emissive="#8a6a50" glow={0.9} />
        </mesh>
        <mesh position={[-0.02, 0.93, 0]}>
          <boxGeometry args={[0.08, 0.12, 0.22]} />
          <Cold color="#ffffff" emissive="#bbbbbb" glow={1} />
        </mesh>
        <mesh position={[-0.1, 1.15, 0]}>
          <coneGeometry args={[0.13, 0.22, 5]} />
          <Cold color="#d02a2e" emissive="#6a1216" glow={1} />
        </mesh>
        <mesh position={[-0.55, 0.78, 0]}>
          <sphereGeometry args={[0.28, 7, 5]} />
          <Cold color="#7a5430" emissive="#3a2610" glow={0.9} />
        </mesh>
      </group>
    </group>
  );
}

function Pine({ x, z, s }: { x: number; z: number; s: number }) {
  return (
    <group position={[x, GROUND_Y, z]} scale={s}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.5, 5]} />
        <Cold color="#3a2418" emissive="#241208" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.7 + i * 0.55, 0]}>
          <mesh>
            <coneGeometry args={[0.62 - i * 0.14, 0.9, 7]} />
            <Cold color="#143826" emissive="#0a2418" glow={0.7} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <coneGeometry args={[0.5 - i * 0.12, 0.62, 7]} />
            <Cold color="#e8f1ff" emissive="#9fb8d8" glow={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const PINES: [number, number, number][] = [
  [1.3, -6.2, 1.1],
  [-2.3, -7.6, 1.4],
  [2.9, -8.8, 1.7],
  [-0.9, -10.4, 1.5],
  [0.7, -12.6, 1.9],
  [-3.6, -12, 1.8],
  [4.2, -5.5, 1.2],
  [-4.8, -6.5, 1.3],
  [-1.6, -5.4, 0.9],
  [3.6, -11, 1.6],
];

const STARS = 60;

/** Window frame, the snowy night behind it and a cold glow that spills into the pub. */
export function Winter(props: {
  snowRef: RefObject<THREE.Points | null>;
  flakes: Float32Array;
  /** Children are the aurora curtains; the stepper fades and scrolls them. */
  auroraRef: RefObject<THREE.Group | null>;
  /** The sleigh group; the stepper flies it across the window. */
  santaRef: RefObject<THREE.Group | null>;
}) {
  const auroraMaps = useMemo(() => AURORA.map((_, i) => makeAuroraTexture(i * 1.7)), []);
  const sky = useMemo(makeSkyTexture, []);
  const stars = useMemo(() => {
    const a = new Float32Array(STARS * 3);
    for (let i = 0; i < STARS; i++) {
      a[i * 3] = -7 + (((i * 53) % 100) / 100) * 14;
      a[i * 3 + 1] = 2.6 + (((i * 31) % 100) / 100) * 4.4;
      a[i * 3 + 2] = -17.8;
    }
    return a;
  }, []);
  const w = WINDOW.halfW;
  const mid = (WINDOW.bottom + WINDOW.top) / 2;
  const h = WINDOW.top - WINDOW.bottom;
  return (
    <group>
      {/* outside */}
      <mesh position={[0, 4, -18]}>
        <planeGeometry args={[44, 16]} />
        <meshBasicMaterial map={sky} fog={false} toneMapped={false} />
      </mesh>
      <points position={[0, 0, 0]} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.09} color="#dfeaff" fog={false} toneMapped={false} />
      </points>
      <mesh position={[1.9, 4.5, -17.5]}>
        <sphereGeometry args={[0.55, 10, 8]} />
        <meshBasicMaterial color="#f4f1e0" fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[1.9, 4.5, -17.6]}>
        <circleGeometry args={[1.5, 16]} />
        <meshBasicMaterial
          color="#8fb0d8"
          transparent
          opacity={0.22}
          fog={false}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, GROUND_Y - 0.5, -11.1]}>
        <boxGeometry args={[40, 1, 18]} />
        <Cold color="#d7e4f5" emissive="#7f9cc4" glow={0.7} />
      </mesh>
      {[
        [-5, -14, 4.5, 1.3],
        [4.5, -15, 5, 1.6],
        [0.5, -16.5, 6, 1.5],
      ].map(([x, z, r, hgt]) => (
        <mesh
          key={`${x}${z}`}
          position={[x ?? 0, GROUND_Y - 0.1, z ?? 0]}
          scale={[r ?? 1, hgt ?? 1, 2.2]}
        >
          <sphereGeometry args={[1, 9, 5]} />
          <Cold color="#e3edf9" emissive="#86a2c8" glow={0.65} />
        </mesh>
      ))}
      <group ref={props.auroraRef}>
        {AURORA.map((a, i) => (
          <mesh key={i} position={[0, a.y, a.z]} visible={false}>
            <planeGeometry args={[a.w, a.h]} />
            <meshBasicMaterial
              map={auroraMaps[i] ?? null}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
      <group ref={props.santaRef} visible={false} position={[-8, 3, -8]}>
        <Sleigh />
      </group>
      {PINES.map(([x, z, s]) => (
        <Pine key={`${x}${z}`} x={x} z={z} s={s} />
      ))}

      {/* a lone cottage with a lit window */}
      <group position={[-1.8, GROUND_Y, -9.2]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.6, 0.9, 1.1]} />
          <Cold color="#7a2f26" emissive="#3a120e" glow={0.7} />
        </mesh>
        <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.74]}>
          <coneGeometry args={[1.25, 0.6, 4]} />
          <Cold color="#f1f6ff" emissive="#a9c0e0" glow={0.7} />
        </mesh>
        <mesh position={[-0.3, 0.5, 0.56]}>
          <boxGeometry args={[0.3, 0.3, 0.02]} />
          <meshBasicMaterial color="#ffc15f" fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0.35, 0.5, 0.56]}>
          <boxGeometry args={[0.3, 0.3, 0.02]} />
          <meshBasicMaterial color="#ffc15f" fog={false} toneMapped={false} />
        </mesh>
      </group>

      {/* street lamp */}
      <group position={[-0.7, GROUND_Y, -4.6]}>
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 2.2, 5]} />
          <Cold color="#2a2f38" emissive="#14181f" />
        </mesh>
        <mesh position={[0.2, 2.2, 0]}>
          <boxGeometry args={[0.45, 0.04, 0.06]} />
          <Cold color="#2a2f38" emissive="#14181f" />
        </mesh>
        <mesh position={[0.4, 2.1, 0]}>
          <sphereGeometry args={[0.1, 7, 5]} />
          <meshBasicMaterial color="#ffd9a0" fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0.4, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.5, 14]} />
          <meshBasicMaterial
            color="#ffd9a0"
            transparent
            opacity={0.18}
            fog={false}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          color="#ffd0a0"
          intensity={3}
          distance={5}
          decay={1.5}
          position={[0.4, 2, 0.4]}
        />
      </group>

      <points ref={props.snowRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[props.flakes, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.07}
          sizeAttenuation
          color="#ffffff"
          fog={false}
          toneMapped={false}
        />
      </points>

      {/* frame around the opening */}
      <group position={[0, 0, WALL_Z + 0.04]}>
        {[-1, 1].map((d) => (
          <mesh key={d} position={[d * (w + 0.05), mid, 0]}>
            <boxGeometry args={[0.1, h + 0.2, 0.18]} />
            <Flat color="#2c1a12" />
          </mesh>
        ))}
        <mesh position={[0, WINDOW.top + 0.05, 0]}>
          <boxGeometry args={[w * 2 + 0.2, 0.1, 0.18]} />
          <Flat color="#2c1a12" />
        </mesh>
        <mesh position={[0, WINDOW.bottom - 0.04, 0.04]}>
          <boxGeometry args={[w * 2 + 0.3, 0.07, 0.3]} />
          <Flat color="#5a3a24" />
        </mesh>
        <mesh position={[0, mid, 0]}>
          <boxGeometry args={[0.05, h, 0.06]} />
          <Flat color="#2c1a12" />
        </mesh>
        <mesh position={[0, mid, 0]}>
          <boxGeometry args={[w * 2, 0.05, 0.06]} />
          <Flat color="#2c1a12" />
        </mesh>
        {/* snow on the outer sill and frost in the corners */}
        <mesh position={[0, WINDOW.bottom - 0.005, -0.18]}>
          <boxGeometry args={[w * 2 + 0.2, 0.06, 0.22]} />
          <Cold color="#f1f6ff" emissive="#a9c0e0" glow={0.6} />
        </mesh>
        {[-1, 1].map((d) => (
          <mesh key={d} position={[d * (w - 0.08), WINDOW.bottom + 0.1, 0.02]}>
            <boxGeometry args={[0.16, 0.2, 0.02]} />
            <meshBasicMaterial color="#cfe0f5" transparent opacity={0.35} />
          </mesh>
        ))}
        <mesh position={[0, mid, 0.01]}>
          <planeGeometry args={[w * 2, h]} />
          <meshBasicMaterial color="#9fc4ff" transparent opacity={0.06} depthWrite={false} />
        </mesh>
      </group>

      {/* cold light from the window spilling onto the counter and the bartender */}
      <pointLight
        color="#a9c8ff"
        intensity={1.6}
        distance={3.8}
        decay={1.6}
        position={[0, 2.0, -1.3]}
      />
    </group>
  );
}
