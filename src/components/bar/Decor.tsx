import { Instance, Instances } from "@react-three/drei";
import { useMemo, type RefObject } from "react";
import type * as THREE from "three";
import { COUNTER_TOP, Flat } from "./parts";
import { fit, pubSurfaces } from "./textures";

export const DOOR_Z = 7;
const DOOR_W = 1.1;
const DOOR_H = 2.1;
const ROOM_W = 10;
const WALL_TOP = 4.2;

// Neon tubes: each glyph is a list of straight segments [x1, y1, x2, y2] on a 1 x 2 grid.
type Segment = [number, number, number, number];
const GLYPHS: Record<string, Segment[]> = {
  O: [[0, 0, 1, 0], [0, 2, 1, 2], [0, 0, 0, 2], [1, 0, 1, 2]],
  L: [[0, 0, 0, 2], [0, 0, 1, 0]],
  U: [[0, 0, 0, 2], [1, 0, 1, 2], [0, 0, 1, 0]],
  T: [[0, 2, 1, 2], [0.5, 0, 0.5, 2]],
  mug: [
    [0, 0, 1, 0], [0, 0, 0, 1.6], [1, 0, 1, 1.6], [0, 1.6, 1, 1.6],
    [1, 0.4, 1.45, 0.4], [1.45, 0.4, 1.45, 1.2], [1, 1.2, 1.45, 1.2],
  ],
};

function Tubes({ glyph, color, unit }: { glyph: string; color: string; unit: number }) {
  const thick = unit * 0.2;
  return (
    <>
      {(GLYPHS[glyph] ?? []).map(([x1, y1, x2, y2], i) => (
        <mesh key={i} position={[((x1 + x2) / 2) * unit, ((y1 + y2) / 2) * unit, 0]}>
          <boxGeometry
            args={[Math.abs(x2 - x1) * unit + thick, Math.abs(y2 - y1) * unit + thick, thick]}
          />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** A foaming beer mug and the word OLUT in neon tubes; 8.3 units wide. */
function NeonBeer({ unit }: { unit: number }) {
  return (
    <>
      <Tubes glyph="mug" color="#ffb22e" unit={unit} />
      {[0.2, 0.55, 0.9].map((x) => (
        <mesh key={x} position={[x * unit, 1.9 * unit, 0]}>
          <sphereGeometry args={[0.26 * unit, 6, 4]} />
          <meshBasicMaterial color="#fff3d6" toneMapped={false} />
        </mesh>
      ))}
      {["O", "L", "U", "T"].map((glyph, i) => (
        <group key={glyph} position={[(2.5 + i * 1.6) * unit, 0, 0]}>
          <Tubes glyph={glyph} color="#ff4f73" unit={unit} />
        </group>
      ))}
    </>
  );
}

export function NeonSign({ lightRef }: { lightRef: RefObject<THREE.PointLight | null> }) {
  return (
    <group position={[0.75, 2.92, -1.8]}>
      <mesh position={[0.7, 0.19, -0.04]}>
        <boxGeometry args={[1.75, 0.62, 0.03]} />
        <Flat color="#170d0a" />
      </mesh>
      <NeonBeer unit={0.17} />
      <pointLight
        ref={lightRef}
        color="#ff5f7c"
        intensity={2.4}
        distance={4.5}
        decay={1.6}
        position={[0.7, 0.15, 0.5]}
      />
    </group>
  );
}

const GLASS_X = [-2.2, -2.0, -1.8, -1.6, -1.4, -0.85, -0.65, -0.45, 1.4, 1.6, 1.8, 2.0, 2.2];

export function HangingGlasses() {
  return (
    <group position={[0, 0, 0.78]}>
      <mesh position={[0, 2.44, 0]}>
        <boxGeometry args={[4.9, 0.04, 0.2]} />
        <Flat color="#5a3a24" />
      </mesh>
      {[-2.35, 2.35].map((x) => (
        <mesh key={x} position={[x, 3.0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 1.1, 4]} />
          <Flat color="#1a110c" />
        </mesh>
      ))}
      <Instances limit={48}>
        <cylinderGeometry args={[1, 1, 1, 7]} />
        <meshStandardMaterial
          flatShading
          color="#dff1f5"
          transparent
          opacity={0.42}
          roughness={0.2}
          depthWrite={false}
        />
        {GLASS_X.map((x) => (
          <Instance key={`bowl${x}`} position={[x, 2.2, 0]} scale={[0.045, 0.11, 0.045]} />
        ))}
        {GLASS_X.map((x) => (
          <Instance key={`stem${x}`} position={[x, 2.33, 0]} scale={[0.007, 0.15, 0.007]} />
        ))}
        {GLASS_X.map((x) => (
          <Instance key={`base${x}`} position={[x, 2.412, 0]} scale={[0.036, 0.008, 0.036]} />
        ))}
      </Instances>
    </group>
  );
}

const COASTERS: [number, number][] = [
  [0.3, 1.3],
  [-0.85, 1.2],
  [-2.1, 1.05],
  [2.2, 1.2],
];
const PEANUTS: [number, number][] = [
  [0, 0], [0.04, 0.02], [-0.04, 0.015], [0.015, -0.045], [-0.02, 0.045], [0.05, -0.03], [-0.05, -0.03],
];

/** Extra coasters and the peanuts in the bowl that stands on the counter. */
export function CounterDecor() {
  return (
    <group>
      {COASTERS.map(([x, z]) => (
        <mesh key={x} position={[x, COUNTER_TOP + 0.005, z]}>
          <cylinderGeometry args={[0.075, 0.075, 0.01, 8]} />
          <Flat color="#d8c9a3" />
        </mesh>
      ))}
      {PEANUTS.map(([x, z], i) => (
        <mesh key={i} position={[1.45 + x, COUNTER_TOP + 0.075, 0.75 + z]} scale={[1, 0.7, 1.4]}>
          <sphereGeometry args={[0.018, 5, 4]} />
          <Flat color={i % 2 ? "#c99a5b" : "#b98548"} />
        </mesh>
      ))}
    </group>
  );
}

export function Dust(props: { pointsRef: RefObject<THREE.Points | null>; positions: Float32Array }) {
  return (
    <points ref={props.pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[props.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.022}
        sizeAttenuation
        color="#ffd9a8"
        transparent
        opacity={0.45}
        depthWrite={false}
      />
    </points>
  );
}

/** The street-side wall with the pub door; the door group turns on its hinge. */
export function Entrance(props: { doorRef: RefObject<THREE.Group | null> }) {
  const side = (ROOM_W - DOOR_W) / 2;
  const maps = useMemo(() => {
    const s = pubSurfaces();
    return {
      side: fit(s.wall, side, WALL_TOP),
      lintel: fit(s.wall, DOOR_W, WALL_TOP - DOOR_H),
      door: fit(s.oak, DOOR_W, DOOR_H, true),
    };
  }, [side]);
  return (
    <group position={[0, 0, DOOR_Z]}>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * (DOOR_W / 2 + side / 2), WALL_TOP / 2, 0]}>
          <boxGeometry args={[side, WALL_TOP, 0.16]} />
          <Flat color="#5a4032" {...maps.side} />
        </mesh>
      ))}
      <mesh position={[0, (DOOR_H + WALL_TOP) / 2, 0]}>
        <boxGeometry args={[DOOR_W, WALL_TOP - DOOR_H, 0.16]} />
        <Flat color="#5a4032" {...maps.lintel} />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * (DOOR_W / 2 + 0.05), DOOR_H / 2, 0]}>
          <boxGeometry args={[0.1, DOOR_H + 0.1, 0.22]} />
          <Flat color="#24150e" />
        </mesh>
      ))}
      <mesh position={[0, DOOR_H + 0.05, 0]}>
        <boxGeometry args={[DOOR_W + 0.2, 0.1, 0.22]} />
        <Flat color="#24150e" />
      </mesh>

      <group ref={props.doorRef} position={[-DOOR_W / 2, 0, 0]}>
        <mesh position={[DOOR_W / 2, DOOR_H / 2, 0]}>
          <boxGeometry args={[DOOR_W - 0.02, DOOR_H - 0.02, 0.07]} />
          <Flat color="#ffffff" {...maps.door} />
        </mesh>
        <mesh position={[DOOR_W / 2, 0.58, 0.035]}>
          <boxGeometry args={[0.76, 0.84, 0.02]} />
          <Flat color="#6c3f22" />
        </mesh>
        <mesh position={[DOOR_W / 2, 1.55, 0.035]}>
          <boxGeometry args={[0.5, 0.5, 0.02]} />
          <Flat color="#4a2a17" />
        </mesh>
        <mesh position={[DOOR_W / 2, 1.55, 0.04]}>
          <boxGeometry args={[0.4, 0.4, 0.02]} />
          <meshBasicMaterial color="#ffbf6b" toneMapped={false} />
        </mesh>
        <mesh position={[DOOR_W / 2, 1.55, 0.05]}>
          <boxGeometry args={[0.03, 0.4, 0.02]} />
          <Flat color="#4a2a17" />
        </mesh>
        <mesh position={[DOOR_W / 2, 1.55, 0.05]}>
          <boxGeometry args={[0.4, 0.03, 0.02]} />
          <Flat color="#4a2a17" />
        </mesh>
        <mesh position={[DOOR_W - 0.13, 1.04, 0.07]}>
          <boxGeometry args={[0.04, 0.2, 0.06]} />
          <Flat color="#d6ad4e" roughness={0.3} />
        </mesh>
      </group>

      {/* street side: sign, lamp, doormat */}
      <mesh position={[0, 2.66, 0.11]}>
        <boxGeometry args={[1.3, 0.5, 0.06]} />
        <Flat color="#170d0a" />
      </mesh>
      <group position={[-0.5, 2.5, 0.16]}>
        <NeonBeer unit={0.12} />
      </group>
      <mesh position={[0.95, 2.35, 0.2]}>
        <sphereGeometry args={[0.07, 6, 4]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      <pointLight color="#ffc888" intensity={7} distance={6} decay={1.5} position={[0.6, 2.3, 1.0]} />
      <pointLight color="#ff6f86" intensity={2} distance={3.5} decay={1.6} position={[0, 2.6, 0.7]} />
      <mesh position={[0, 0.015, 0.65]}>
        <boxGeometry args={[1.2, 0.03, 0.7]} />
        <Flat color="#3a302b" roughness={1} />
      </mesh>
    </group>
  );
}

/** Stools at the counter and two small tables on the way in. */
export function Furniture() {
  const tableTop = useMemo(() => fit(pubSurfaces().oak, 1, 1), []);
  return (
    <group>
      {[-2.2, -1.1, 1.1, 2.2].map((x) => (
        <group key={x} position={[x, 0, 2.2]}>
          <mesh position={[0, 0.76, 0]}>
            <cylinderGeometry args={[0.19, 0.17, 0.07, 8]} />
            <Flat color="#6b2f25" />
          </mesh>
          <mesh position={[0, 0.37, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.74, 5]} />
            <Flat color="#2a2623" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.17, 0.19, 0.03, 8]} />
            <Flat color="#2a2623" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {[-3.1, 3.1].map((x) => (
        <group key={x} position={[x, 0, 4.6]}>
          <mesh position={[0, 0.74, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.05, 8]} />
            <Flat color="#e2ccb6" {...tableTop} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.72, 5]} />
            <Flat color="#2a2623" />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.28, 0.3, 0.03, 8]} />
            <Flat color="#2a2623" />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.07, 6]} />
            <Flat color="#a8322d" opacity={0.7} />
          </mesh>
          <mesh position={[0, 0.83, 0]}>
            <sphereGeometry args={[0.018, 5, 4]} />
            <meshBasicMaterial color="#ffd27a" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
