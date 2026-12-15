import type { DrinkKind } from "@/lib/barRules";
import { Flat } from "./parts";

function Glass({ r1, r2, h, y }: { r1: number; r2: number; h: number; y: number }) {
  return (
    <mesh position={[0, y, 0]} renderOrder={2}>
      <cylinderGeometry args={[r1, r2, h, 8]} />
      <Flat color="#dff1f5" opacity={0.28} roughness={0.2} />
    </mesh>
  );
}

function Liquid(p: { r1: number; r2: number; h: number; y: number; color: string }) {
  return (
    <mesh position={[0, p.y, 0]}>
      <cylinderGeometry args={[p.r1, p.r2, p.h, 8]} />
      <Flat color={p.color} roughness={0.4} emissive={p.color} emissiveIntensity={0.12} />
    </mesh>
  );
}

function Shot({ color, x = 0 }: { color: string; x?: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Liquid r1={0.024} r2={0.019} h={0.05} y={0.032} color={color} />
      <Glass r1={0.03} r2={0.022} h={0.07} y={0.035} />
    </group>
  );
}

function BottleModel(p: { body: string; label: string; cap: string; mark?: string; sides: number }) {
  return (
    <group>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.042, 0.042, 0.2, p.sides]} />
        <Flat color={p.body} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.215, 0]}>
        <cylinderGeometry args={[0.016, 0.042, 0.03, p.sides]} />
        <Flat color={p.body} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.014, 0.016, 0.07, p.sides]} />
        <Flat color={p.body} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.305, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.025, p.sides]} />
        <Flat color={p.cap} />
      </mesh>
      <mesh position={[0, 0.1, 0.036]}>
        <boxGeometry args={[0.06, 0.09, 0.016]} />
        <Flat color={p.label} />
      </mesh>
      {p.mark ? (
        <>
          <mesh position={[0, 0.1, 0.046]}>
            <boxGeometry args={[0.04, 0.012, 0.004]} />
            <Flat color={p.mark} />
          </mesh>
          <mesh position={[0, 0.1, 0.046]}>
            <boxGeometry args={[0.012, 0.04, 0.004]} />
            <Flat color={p.mark} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

export function DrinkModel({ kind }: { kind: DrinkKind }) {
  switch (kind) {
    case "vesi":
      return (
        <group>
          <Liquid r1={0.04} r2={0.034} h={0.09} y={0.052} color="#9fd4e6" />
          <Glass r1={0.046} r2={0.038} h={0.13} y={0.065} />
        </group>
      );
    case "kotikalja":
      return (
        <group>
          <Liquid r1={0.05} r2={0.05} h={0.1} y={0.06} color="#5b3518" />
          <Liquid r1={0.05} r2={0.05} h={0.015} y={0.117} color="#d9c7a0" />
          <Glass r1={0.057} r2={0.057} h={0.14} y={0.07} />
          <mesh position={[0.078, 0.07, 0]}>
            <boxGeometry args={[0.022, 0.085, 0.03]} />
            <Flat color="#dff1f5" opacity={0.4} />
          </mesh>
        </group>
      );
    case "keskiolut":
      return (
        <group>
          <Liquid r1={0.046} r2={0.034} h={0.15} y={0.085} color="#d9972b" />
          <Liquid r1={0.049} r2={0.047} h={0.028} y={0.174} color="#f6efdd" />
          <Glass r1={0.053} r2={0.038} h={0.2} y={0.1} />
        </group>
      );
    case "lonkero":
      return (
        <group>
          <mesh position={[0, 0.065, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.13, 10]} />
            <Flat color="#8ea6b3" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.0365, 0.0365, 0.045, 10]} />
            <Flat color="#f1efe6" />
          </mesh>
          <mesh position={[0, 0.133, 0]}>
            <cylinderGeometry args={[0.03, 0.036, 0.008, 10]} />
            <Flat color="#c8ccd0" roughness={0.3} />
          </mesh>
        </group>
      );
    case "punaviini":
      return (
        <group>
          <mesh position={[0, 0.004, 0]}>
            <cylinderGeometry args={[0.04, 0.042, 0.008, 8]} />
            <Flat color="#dff1f5" opacity={0.45} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.09, 5]} />
            <Flat color="#dff1f5" opacity={0.5} />
          </mesh>
          <Liquid r1={0.04} r2={0.018} h={0.05} y={0.122} color="#7a1424" />
          <Glass r1={0.044} r2={0.02} h={0.1} y={0.145} />
        </group>
      );
    case "minttuviina":
      return <Shot color="#3fbf7a" />;
    case "salmari":
      return <Shot color="#120c0c" />;
    case "koskenkorva":
      return (
        <group>
          <group position={[-0.06, 0, -0.03]}>
            <BottleModel body="#cfe3e8" label="#f4f1e8" cap="#b02a2a" sides={8} />
          </group>
          <Shot color="#e8f4f6" x={0.05} />
        </group>
      );
    case "pirtu":
      return (
        <group>
          <group position={[-0.06, 0, -0.03]}>
            <BottleModel body="#5a3415" label="#eadfc4" cap="#c8b27a" mark="#b02a2a" sides={6} />
          </group>
          <Shot color="#f2f6f6" x={0.05} />
        </group>
      );
  }
}
