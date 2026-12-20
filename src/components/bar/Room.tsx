import { Instance, Instances } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { COUNTER_TOP, Flat } from "./parts";
import { fit, pubSurfaces } from "./textures";

const BOTTLE_COLORS = [
  "#3f8f4f",
  "#c9882b",
  "#a8322d",
  "#2f6f9f",
  "#e3d9b8",
  "#6b3a8a",
  "#d9a441",
  "#1f5f58",
  "#b8552f",
  "#8fb6c9",
  "#3a2a22",
  "#c2456b",
];

// Window opening in the back wall, behind the bartender (shared with Winter.tsx).
export const WINDOW = { halfW: 1.5, bottom: 1.15, top: 2.6 };

export function Shelves() {
  const maps = useMemo(() => {
    const s = pubSurfaces();
    return {
      side: fit(s.wall, 5 - WINDOW.halfW, 4.4),
      below: fit(s.wall, WINDOW.halfW * 2, WINDOW.bottom + 0.2),
      above: fit(s.wall, WINDOW.halfW * 2, 4.2 - WINDOW.top),
      shelf: fit(s.oak, 2.45 - WINDOW.halfW, 0.34),
      beam: fit(s.oak, 5.1, 0.4),
    };
  }, []);
  const bottles = useMemo(() => {
    const list: { x: number; y: number; h: number; r: number; color: string }[] = [];
    const levels = [1.3, 1.78, 2.26];
    levels.forEach((y, row) => {
      for (let i = 0; i < 15; i++) {
        const n = row * 15 + i;
        if ((n * 7) % 11 === 0) continue; // gaps
        const x = -2.1 + i * 0.3 + (((n * 13) % 5) - 2) * 0.012;
        if (Math.abs(x) < WINDOW.halfW + 0.1) continue; // the window
        list.push({
          x,
          y,
          h: 0.2 + ((n * 5) % 4) * 0.035,
          r: 0.045 + ((n * 3) % 3) * 0.008,
          color: BOTTLE_COLORS[(n * 5 + row) % BOTTLE_COLORS.length] ?? "#c9882b",
        });
      }
    });
    return list;
  }, []);

  return (
    <group position={[0, 0, -1.62]}>
      {/* back wall */}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * ((5 + WINDOW.halfW) / 2), 2, -0.28]}>
          <boxGeometry args={[5 - WINDOW.halfW, 4.4, 0.1]} />
          <Flat color="#6b4630" {...maps.side} />
        </mesh>
      ))}
      <mesh position={[0, WINDOW.bottom / 2 - 0.1, -0.28]}>
        <boxGeometry args={[WINDOW.halfW * 2, WINDOW.bottom + 0.2, 0.1]} />
        <Flat color="#6b4630" {...maps.below} />
      </mesh>
      <mesh position={[0, (WINDOW.top + 4.2) / 2, -0.28]}>
        <boxGeometry args={[WINDOW.halfW * 2, 4.2 - WINDOW.top, 0.1]} />
        <Flat color="#6b4630" {...maps.above} />
      </mesh>
      {/* shelf unit, split around the window */}
      {[-1, 1].map((d) => (
        <group key={d}>
          <mesh position={[d * ((2.45 + WINDOW.halfW) / 2), 1.75, -0.19]}>
            <boxGeometry args={[2.45 - WINDOW.halfW, 1.75, 0.06]} />
            <Flat color="#2c1a12" />
          </mesh>
          {[1.27, 1.75, 2.23].map((y) => (
            <mesh key={y} position={[d * ((2.45 + WINDOW.halfW) / 2), y, 0]}>
              <boxGeometry args={[2.45 - WINDOW.halfW, 0.05, 0.34]} />
              <Flat color="#ffffff" {...maps.shelf} />
            </mesh>
          ))}
        </group>
      ))}
      {[-2.45, 2.45].map((x) => (
        <mesh key={x} position={[x, 1.75, 0]}>
          <boxGeometry args={[0.07, 1.8, 0.36]} />
          <Flat color="#70462a" />
        </mesh>
      ))}
      <mesh position={[0, 2.68, 0]}>
        <boxGeometry args={[5.1, 0.1, 0.4]} />
        <Flat color="#d0b8a0" {...maps.beam} />
      </mesh>
      <Instances limit={64}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial flatShading roughness={0.45} />
        {bottles.map((b, i) => (
          <Instance
            key={i}
            position={[b.x, b.y + b.h / 2, 0.02]}
            scale={[b.r, b.h, b.r]}
            color={b.color}
          />
        ))}
        {bottles.map((b, i) => (
          <Instance
            key={`n${i}`}
            position={[b.x, b.y + b.h + 0.045, 0.02]}
            scale={[b.r * 0.38, 0.09, b.r * 0.38]}
            color={b.color}
          />
        ))}
      </Instances>
      {/* wall clock */}
      <group position={[3.25, 2.2, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.26, 0.26, 0.05, 10]} />
          <Flat color="#e9dcc0" />
        </mesh>
        <mesh position={[0.05, 0.03, -0.06]} rotation={[0, -0.7, 0]}>
          <boxGeometry args={[0.03, 0.01, 0.16]} />
          <Flat color="#20140e" />
        </mesh>
        <mesh position={[-0.02, 0.03, 0.08]} rotation={[0, 0.2, 0]}>
          <boxGeometry args={[0.02, 0.01, 0.2]} />
          <Flat color="#20140e" />
        </mesh>
      </group>
      {/* framed picture */}
      <group position={[-3.3, 2.05, -0.2]}>
        <mesh>
          <boxGeometry args={[0.8, 0.6, 0.05]} />
          <Flat color="#2c1a12" />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.66, 0.46, 0.02]} />
          <Flat color="#52738a" />
        </mesh>
        <mesh position={[0, -0.13, 0.045]}>
          <boxGeometry args={[0.66, 0.2, 0.01]} />
          <Flat color="#2f5a3c" />
        </mesh>
      </group>
    </group>
  );
}

export function Lamp({ x }: { x: number }) {
  return (
    <group position={[x, 2.16, 0.45]}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.3, 4]} />
        <Flat color="#1a110c" />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.05, 0.2, 0.17, 6, 1, true]} />
        <meshStandardMaterial
          flatShading
          color="#b5532a"
          emissive="#b5532a"
          emissiveIntensity={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <sphereGeometry args={[0.05, 6, 4]} />
        <meshBasicMaterial color="#ffd9a0" />
      </mesh>
      <pointLight
        color="#ffc888"
        intensity={4.2}
        distance={6}
        decay={1.6}
        position={[0, -0.1, 0]}
      />
    </group>
  );
}

export function Counter() {
  const maps = useMemo(() => {
    const s = pubSurfaces();
    return { top: fit(s.counterTop, 8, 1.6), front: fit(s.barFront, 8, 1) };
  }, []);
  return (
    <group>
      <mesh position={[0, COUNTER_TOP - 0.04, 1.05]}>
        <boxGeometry args={[8, 0.08, 1.6]} />
        <Flat color="#8f643f" {...maps.top} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.5, 1.0]}>
        <boxGeometry args={[8, 1, 1.3]} />
        <Flat color="#e6d6c6" {...maps.front} />
      </mesh>
      {/* beer tap */}
      <group position={[-1.25, COUNTER_TOP, 0.6]}>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.14, 0.4, 0.12]} />
          <Flat color="#c9a24a" roughness={0.4} />
        </mesh>
        {[-0.04, 0.04].map((x) => (
          <mesh key={x} position={[x, 0.36, 0.1]} rotation={[0.5, 0, 0]}>
            <cylinderGeometry args={[0.015, 0.02, 0.16, 5]} />
            <Flat color="#1f1410" />
          </mesh>
        ))}
        <mesh position={[0, 0.01, 0.1]}>
          <boxGeometry args={[0.3, 0.02, 0.22]} />
          <Flat color="#55514c" />
        </mesh>
      </group>
      {/* coasters and a bowl of peanuts */}
      <mesh position={[1.15, COUNTER_TOP + 0.005, 1.15]}>
        <cylinderGeometry args={[0.07, 0.07, 0.01, 8]} />
        <Flat color="#d8c9a3" />
      </mesh>
      <group position={[1.45, COUNTER_TOP, 0.75]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.1, 0.06, 0.06, 7]} />
          <Flat color="#7d3b2b" />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.015, 7]} />
          <Flat color="#d2a765" />
        </mesh>
      </group>
    </group>
  );
}
