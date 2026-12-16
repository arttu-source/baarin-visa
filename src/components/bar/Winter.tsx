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
];

const STARS = 60;

/** Window frame, the snowy night behind it and a cold glow that spills into the pub. */
export function Winter(props: { snowRef: RefObject<THREE.Points | null>; flakes: Float32Array }) {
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
