import { useMemo, type RefObject } from "react";
import * as THREE from "three";
import { Flat } from "./parts";
import { fit, pubSurfaces } from "./textures";

type GroupRef = RefObject<THREE.Group | null>;
type NodeRef = (node: THREE.Group | null) => void;

// ---------------------------------------------------------------------------
// Old framed pictures of Finnish glory days (sepia, a bit faded, a bit cheeky).
// ---------------------------------------------------------------------------

interface Picture {
  x: number;
  year: string;
  line1: string;
  line2: string;
  tone: string;
}

const PICTURES: Picture[] = [
  {
    x: -3.55,
    year: "1995",
    line1: "MAAILMANMESTARIT",
    line2: "Leijonat, Tukholma",
    tone: "#c8a56e",
  },
  { x: -2.7, year: "1924", line1: "PAAVO NURMI", line2: "Pariisi, viisi kultaa", tone: "#b9a17d" },
  { x: 2.75, year: "2006", line1: "EUROVISIOT", line2: "Hard Rock Hallelujah", tone: "#b89a82" },
  {
    x: 3.55,
    year: "1952",
    line1: "HELSINGIN OLYMPIA-",
    line2: "KISAT, sauna kuumana",
    tone: "#c0a77a",
  },
];

function makePictureTexture(p: Picture) {
  const w = 256;
  const h = 192;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = p.tone;
    ctx.fillRect(0, 0, w, h);
    // Faded vignette and a few "photographed people" silhouettes.
    const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 150);
    grad.addColorStop(0, "rgba(255,240,200,0.25)");
    grad.addColorStop(1, "rgba(40,20,5,0.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(50,30,15,0.55)";
    for (let i = 0; i < 6; i++) {
      const cx = 40 + i * 35;
      ctx.beginPath();
      ctx.arc(cx, 96, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 12, 108, 24, 34);
    }
    ctx.fillStyle = "rgba(30,15,5,0.85)";
    ctx.textAlign = "center";
    ctx.font = "bold 44px serif";
    ctx.fillText(p.year, w / 2, 56);
    ctx.font = "bold 17px serif";
    ctx.fillText(p.line1, w / 2, 164);
    ctx.font = "italic 14px serif";
    ctx.fillText(p.line2, w / 2, 184);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Four framed pictures on the back wall, above the shelves. */
export function Pictures() {
  const textures = useMemo(() => PICTURES.map(makePictureTexture), []);
  return (
    <group position={[0, 3.02, -1.82]}>
      {PICTURES.map((p, i) => (
        <group key={p.year} position={[p.x, 0, 0]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.02]}>
          <mesh>
            <boxGeometry args={[0.72, 0.56, 0.04]} />
            <Flat color="#2a170e" />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <planeGeometry args={[0.6, 0.45]} />
            <meshStandardMaterial {...(textures[i] ? { map: textures[i] } : {})} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Jukebox with glowing arch and equalizer bars.
// ---------------------------------------------------------------------------

const BAR_COLORS = ["#ff4f73", "#ffb22e", "#7be0a0", "#6fb7ff", "#ff4f73"];

/** Children of `barsRef` are the equalizer bars; the stepper scales them. */
export function Jukebox(props: {
  lightRef: RefObject<THREE.PointLight | null>;
  barsRef: GroupRef;
}) {
  return (
    <group position={[3.6, 0, -1.45]}>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[0.86, 1.6, 0.5]} />
        <Flat color="#5b2417" />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.43, 0.43, 0.5, 10, 1, false, 0, Math.PI]} />
        <Flat color="#5b2417" />
      </mesh>
      <mesh position={[0, 1.42, 0.255]}>
        <boxGeometry args={[0.6, 0.62, 0.02]} />
        <meshBasicMaterial color="#ffcf7a" toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.42, 0.27]}>
        <boxGeometry args={[0.62, 0.64, 0.01]} />
        <Flat color="#e8b04a" opacity={0.25} />
      </mesh>
      <group ref={props.barsRef} position={[0, 1.18, 0.275]}>
        {BAR_COLORS.map((color, i) => (
          <mesh key={i} position={[(i - 2) * 0.1, 0.12, 0]}>
            <boxGeometry args={[0.06, 0.24, 0.015]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.6, 0.255]}>
        <boxGeometry args={[0.5, 0.4, 0.02]} />
        <Flat color="#1d0e08" />
      </mesh>
      <mesh position={[0, 0.2, 0.255]}>
        <boxGeometry args={[0.7, 0.14, 0.02]} />
        <Flat color="#d6ad4e" roughness={0.3} />
      </mesh>
      <pointLight
        ref={props.lightRef}
        color="#ffb259"
        intensity={1.4}
        distance={3.5}
        decay={1.6}
        position={[-0.2, 1.3, 0.9]}
      />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Pool table, seen from the entrance walk.
// ---------------------------------------------------------------------------

const BALLS: [number, number, string][] = [
  [-0.12, -0.5, "#e84a3c"],
  [0.1, -0.35, "#f1d23a"],
  [-0.05, -0.2, "#3a7bd5"],
  [0.14, 0.1, "#2c2c2c"],
  [0, 0.5, "#f5efe0"],
];

export function PoolTable() {
  const maps = useMemo(() => {
    const s = pubSurfaces();
    return { felt: fit(s.felt, 0.72, 1.64), rail: fit(s.oak, 0.92, 1.84, true) };
  }, []);
  return (
    <group position={[-3.4, 0, 6]}>
      {[-0.35, 0.35].flatMap((x) =>
        [-0.75, 0.75].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.35, z]}>
            <boxGeometry args={[0.1, 0.7, 0.1]} />
            <Flat color="#2a170e" />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.76, 0]}>
        <boxGeometry args={[0.92, 0.12, 1.84]} />
        <Flat color="#8a6a52" {...maps.rail} />
      </mesh>
      <mesh position={[0, 0.83, 0]}>
        <boxGeometry args={[0.72, 0.03, 1.64]} />
        <Flat color="#ffffff" {...maps.felt} />
      </mesh>
      {BALLS.map(([x, z, color]) => (
        <mesh key={color} position={[x, 0.875, z]}>
          <sphereGeometry args={[0.03, 6, 4]} />
          <Flat color={color} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.42, 0.9, 0.3]} rotation={[0.12, 0, 0.22]}>
        <cylinderGeometry args={[0.008, 0.014, 1.4, 5]} />
        <Flat color="#c9a06a" />
      </mesh>
      <pointLight
        color="#ffe0a8"
        intensity={1.8}
        distance={3.5}
        decay={1.6}
        position={[0, 1.7, 0]}
      />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Regulars behind the counter who react to a good answer.
// ---------------------------------------------------------------------------

export interface RegularLook {
  x: number;
  z: number;
  coat: string;
  hair: string;
  skin: string;
}

// Seated on a bar stool at a small round table, just behind the counter's back edge.
export const REGULARS: RegularLook[] = [
  { x: -2.3, z: -0.5, coat: "#3b4a3d", hair: "#2a1f18", skin: "#e0b48e" },
  { x: 2.3, z: -0.5, coat: "#6a2f28", hair: "#b8b0a4", skin: "#d8a77f" },
];

/** Arm angles (radians about the shoulder): hand on the table, and glass raised. */
export const ARM_REST = -1.15;
export const ARM_RAISED = -2.6;
const SEAT_Y = 0.62;
const NECK_Y = 1.47;

export function Regular(props: {
  look: RegularLook;
  rootRef: NodeRef;
  headRef: NodeRef;
  armRef: NodeRef;
  /** The glass in hand; the stepper keeps it upright while the arm moves. */
  mugRef: NodeRef;
}) {
  const { look } = props;
  return (
    <group position={[look.x, 0, look.z]}>
      {/* stool and table */}
      <mesh position={[0, SEAT_Y - 0.03, 0]}>
        <cylinderGeometry args={[0.19, 0.17, 0.06, 8]} />
        <Flat color="#6b2f25" />
      </mesh>
      <mesh position={[0, SEAT_Y / 2 - 0.03, 0]}>
        <cylinderGeometry args={[0.025, 0.025, SEAT_Y - 0.06, 5]} />
        <Flat color="#2a2623" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.17, 0.19, 0.03, 8]} />
        <Flat color="#2a2623" roughness={0.4} />
      </mesh>
      <group position={[0.16, 0, 0.5]}>
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.04, 8]} />
          <Flat color="#7a5232" />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.96, 5]} />
          <Flat color="#2a2623" />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.2, 0.22, 0.03, 8]} />
          <Flat color="#2a2623" />
        </mesh>
      </group>

      {/* the person; root bounces on a good answer */}
      <group ref={props.rootRef}>
        {/* thighs and shins */}
        {[-0.12, 0.12].map((lx) => (
          <group key={lx}>
            <mesh position={[lx, SEAT_Y + 0.08, 0.2]}>
              <boxGeometry args={[0.15, 0.15, 0.42]} />
              <Flat color="#262a33" />
            </mesh>
            <mesh position={[lx, 0.32, 0.4]}>
              <boxGeometry args={[0.13, 0.62, 0.13]} />
              <Flat color="#262a33" />
            </mesh>
            <mesh position={[lx, 0.04, 0.46]}>
              <boxGeometry args={[0.14, 0.08, 0.26]} />
              <Flat color="#1a110c" />
            </mesh>
          </group>
        ))}
        {/* torso, shoulders, neck */}
        <mesh position={[0, 1.04, 0]}>
          <boxGeometry args={[0.5, 0.64, 0.3]} />
          <Flat color={look.coat} />
        </mesh>
        <mesh position={[-0.33, 1.02, 0]}>
          <boxGeometry args={[0.13, 0.6, 0.16]} />
          <Flat color={look.coat} />
        </mesh>
        <mesh position={[0, NECK_Y - 0.07, 0]}>
          <boxGeometry args={[0.13, 0.12, 0.13]} />
          <Flat color={look.skin} />
        </mesh>
        <group ref={props.armRef} position={[0.33, 1.3, 0]} rotation={[ARM_REST, 0, 0]}>
          <mesh position={[0, -0.28, 0]}>
            <boxGeometry args={[0.13, 0.6, 0.16]} />
            <Flat color={look.coat} />
          </mesh>
          <group ref={props.mugRef} position={[0, -0.62, 0]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.055, 0.05, 0.11, 6]} />
              <Flat color="#e3b14a" opacity={0.85} />
            </mesh>
          </group>
        </group>
        {/* head pivots at the neck */}
        <group ref={props.headRef} position={[0, NECK_Y, 0]}>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.28, 0.28, 0.28]} />
            <Flat color={look.skin} />
          </mesh>
          <mesh position={[0, 0.3, -0.01]}>
            <boxGeometry args={[0.3, 0.1, 0.3]} />
            <Flat color={look.hair} />
          </mesh>
          {[-0.065, 0.065].map((x) => (
            <mesh key={x} position={[x, 0.16, 0.142]}>
              <boxGeometry args={[0.04, 0.04, 0.01]} />
              <Flat color="#1a110c" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Sparks that burst over the counter after a good answer.
// ---------------------------------------------------------------------------

export const SPARKS = 48;

export function Sparks(props: {
  pointsRef: RefObject<THREE.Points | null>;
  positions: Float32Array;
}) {
  return (
    <points ref={props.pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[props.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        sizeAttenuation
        color="#ffd47a"
        transparent
        opacity={0.95}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}
