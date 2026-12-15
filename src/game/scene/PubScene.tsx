import { Canvas, useFrame } from "@react-three/fiber";
import { Instance, Instances } from "@react-three/drei";
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DrinkKind } from "../sim/rules";

// Layout (metres). The player sits at +z looking toward -z.
const COUNTER_TOP = 1.08;
const CAMERA_POS = new THREE.Vector3(0, 1.44, 2.3);
const LOOK_AT = new THREE.Vector3(0, 1.62, -1);
const SLIDE_FROM = new THREE.Vector3(0.4, COUNTER_TOP, 0.55);
const SLIDE_TO = new THREE.Vector3(0.3, COUNTER_TOP, 1.3);
const SLIDE_SECONDS = 1.3;
// Camera sway at full drunkenness.
const SWAY_X = 0.09;
const SWAY_Y = 0.035;
const SWAY_ROLL = 0.07;
const SWAY_LOOK = 0.16;

export interface PubSceneProps {
  serveId: number;
  drink: DrinkKind | null;
  drinkOnCounter: boolean;
  sway: number;
  reducedMotion: boolean;
  onReady: () => void;
}

function Flat(props: {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  map?: THREE.Texture;
  roughness?: number;
}) {
  const { opacity, ...rest } = props;
  return (
    <meshStandardMaterial
      flatShading
      roughness={0.85}
      {...rest}
      {...(opacity !== undefined ? { transparent: true, opacity, depthWrite: false } : {})}
    />
  );
}

function makeWoodTexture(base: string, line: string, planks: number, repeat: [number, number]) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    const h = size / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = `rgba(255,220,170,${0.03 + ((i * 37) % 7) * 0.012})`;
      ctx.fillRect(0, i * h, size, h);
      ctx.fillStyle = line;
      ctx.fillRect(0, i * h, size, 2);
      ctx.fillRect(((i * 97) % size), i * h, 2, h);
      for (let g = 0; g < 5; g++) {
        ctx.fillStyle = "rgba(0,0,0,0.10)";
        ctx.fillRect((g * 61 + i * 23) % size, i * h + 4 + ((g * 13) % (h - 6)), 50 + g * 12, 1);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  return texture;
}

const BOTTLE_COLORS = [
  "#3f8f4f", "#c9882b", "#a8322d", "#2f6f9f", "#e3d9b8", "#6b3a8a",
  "#d9a441", "#1f5f58", "#b8552f", "#8fb6c9", "#3a2a22", "#c2456b",
];

function Shelves({ wallMap }: { wallMap: THREE.Texture }) {
  const bottles = useMemo(() => {
    const list: { x: number; y: number; h: number; r: number; color: string }[] = [];
    const levels = [1.3, 1.78, 2.26];
    levels.forEach((y, row) => {
      for (let i = 0; i < 15; i++) {
        const n = row * 15 + i;
        if ((n * 7) % 11 === 0) continue; // gaps
        list.push({
          x: -2.1 + i * 0.3 + (((n * 13) % 5) - 2) * 0.012,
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
      <mesh position={[0, 2, -0.28]}>
        <boxGeometry args={[10, 4.4, 0.1]} />
        <Flat color="#6b4630" map={wallMap} />
      </mesh>
      {/* shelf unit */}
      <mesh position={[0, 1.75, -0.19]}>
        <boxGeometry args={[4.9, 1.75, 0.06]} />
        <Flat color="#2c1a12" />
      </mesh>
      {[1.27, 1.75, 2.23].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[4.9, 0.05, 0.34]} />
          <Flat color="#8a5a34" />
        </mesh>
      ))}
      {[-2.45, 2.45].map((x) => (
        <mesh key={x} position={[x, 1.75, 0]}>
          <boxGeometry args={[0.07, 1.8, 0.36]} />
          <Flat color="#70462a" />
        </mesh>
      ))}
      <mesh position={[0, 2.68, 0]}>
        <boxGeometry args={[5.1, 0.1, 0.4]} />
        <Flat color="#70462a" />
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

function Lamp({ x }: { x: number }) {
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
      <pointLight color="#ffc888" intensity={4.2} distance={6} decay={1.6} position={[0, -0.1, 0]} />
    </group>
  );
}

function Counter({ topMap }: { topMap: THREE.Texture }) {
  return (
    <group>
      <mesh position={[0, COUNTER_TOP - 0.04, 1.05]}>
        <boxGeometry args={[8, 0.08, 1.6]} />
        <Flat color="#8f643f" map={topMap} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.5, 1.0]}>
        <boxGeometry args={[8, 1, 1.3]} />
        <Flat color="#4a2d1b" />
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

function DrinkModel({ kind }: { kind: DrinkKind }) {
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

interface Rig {
  camera: THREE.Camera;
}

function World(props: PubSceneProps) {
  const { serveId, drink, drinkOnCounter, sway, reducedMotion, onReady } = props;
  const wallMap = useMemo(() => makeWoodTexture("#5a3a27", "rgba(20,10,5,0.55)", 8, [4, 2]), []);
  const topMap = useMemo(() => makeWoodTexture("#9a7048", "rgba(40,20,8,0.4)", 4, [3, 1]), []);

  const bartender = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const drinkGroup = useRef<THREE.Group>(null);
  const state = useRef({ serveId: 0, t: 1, scale: 0, sway: 0, frames: 0, ready: false, time: 0 });
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  // The one stepper: bartender, drink slide, then camera.
  useFrame(({ camera }: Rig, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    s.time += dt;
    if (!s.ready && ++s.frames >= 2) {
      s.ready = true;
      onReady();
    }

    if (s.serveId !== serveId) {
      s.serveId = serveId;
      s.t = 0;
      s.scale = 1;
    }
    s.t = Math.min(1, s.t + dt / SLIDE_SECONDS);
    const ease = 1 - Math.pow(1 - s.t, 3);

    if (bartender.current) bartender.current.position.y = Math.sin(s.time * 1.3) * 0.008;
    if (head.current) {
      head.current.rotation.y = Math.sin(s.time * 0.35) * 0.12;
      head.current.rotation.x = s.t < 0.5 ? 0.22 * Math.sin(s.t * 2 * Math.PI) : 0;
    }
    if (arm.current) {
      const target = s.t < 0.4 ? -1.2 : 0;
      arm.current.rotation.x += (target - arm.current.rotation.x) * (1 - Math.exp(-9 * dt));
    }

    if (drinkGroup.current) {
      const targetScale = drinkOnCounter ? 1 : 0;
      s.scale += (targetScale - s.scale) * (1 - Math.exp(-10 * dt));
      drinkGroup.current.position.lerpVectors(SLIDE_FROM, SLIDE_TO, ease);
      drinkGroup.current.rotation.y = (1 - ease) * 1.4;
      drinkGroup.current.scale.setScalar(Math.max(0.0001, s.scale) * 1.7);
      drinkGroup.current.visible = s.scale > 0.02;
    }

    const swayTarget = sway * (reducedMotion ? 0.25 : 1);
    s.sway += (swayTarget - s.sway) * (1 - Math.exp(-0.8 * dt));
    const a = s.sway;
    camera.position.set(
      CAMERA_POS.x + Math.sin(s.time * 0.55) * SWAY_X * a,
      CAMERA_POS.y + Math.sin(s.time * 0.83 + 1.3) * SWAY_Y * a,
      CAMERA_POS.z,
    );
    lookTarget.set(
      LOOK_AT.x + Math.sin(s.time * 0.37 + 0.6) * SWAY_LOOK * a,
      LOOK_AT.y + Math.cos(s.time * 0.29) * SWAY_LOOK * 0.5 * a,
      LOOK_AT.z,
    );
    camera.lookAt(lookTarget);
    camera.rotateZ(Math.sin(s.time * 0.47 + 2) * SWAY_ROLL * a);
  });

  return (
    <>
      <color attach="background" args={["#120b08"]} />
      <fog attach="fog" args={["#120b08", 5, 13]} />
      <ambientLight intensity={0.55} color="#ffcf9e" />
      <hemisphereLight args={["#ffc890", "#2a160c", 0.5]} />
      <pointLight color="#ffbe80" intensity={8} distance={7} decay={1.5} position={[0, 2.9, -0.9]} />
      <pointLight color="#ffd0a0" intensity={2.5} distance={5} decay={1.6} position={[0, 2.1, 2.2]} />

      <Shelves wallMap={wallMap} />
      <Counter topMap={topMap} />
      {[-1.3, 0, 1.3].map((x) => (
        <Lamp key={x} x={x} />
      ))}
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 2, 0]}>
          <boxGeometry args={[0.1, 4.4, 6]} />
          <Flat color="#4a3021" />
        </mesh>
      ))}
      <mesh position={[0, 3.6, 0]}>
        <boxGeometry args={[10, 0.1, 6]} />
        <Flat color="#24160f" />
      </mesh>

      {/* bartender */}
      <group ref={bartender} position={[0, 0, -0.35]}>
        <mesh position={[0, 1.22, 0]}>
          <boxGeometry args={[0.62, 0.8, 0.34]} />
          <Flat color="#3d5a4a" />
        </mesh>
        <mesh position={[0, 1.12, 0.18]}>
          <boxGeometry args={[0.46, 0.6, 0.03]} />
          <Flat color="#e6dcc6" />
        </mesh>
        <mesh position={[0, 1.66, 0]}>
          <boxGeometry args={[0.16, 0.1, 0.16]} />
          <Flat color="#d9a57e" />
        </mesh>
        <group ref={head} position={[0, 1.9, 0]}>
          <mesh>
            <boxGeometry args={[0.36, 0.38, 0.34]} />
            <Flat color="#e0ad86" />
          </mesh>
          <mesh position={[0, 0.2, -0.02]}>
            <boxGeometry args={[0.4, 0.1, 0.38]} />
            <Flat color="#8d8780" />
          </mesh>
          {[-0.09, 0.09].map((x) => (
            <mesh key={x} position={[x, 0.04, 0.175]}>
              <boxGeometry args={[0.045, 0.03, 0.02]} />
              <Flat color="#1c120d" />
            </mesh>
          ))}
          {[-0.09, 0.09].map((x) => (
            <mesh key={x} position={[x, 0.09, 0.178]} rotation={[0, 0, x > 0 ? 0.18 : -0.18]}>
              <boxGeometry args={[0.09, 0.022, 0.02]} />
              <Flat color="#6f6a64" />
            </mesh>
          ))}
          <mesh position={[0, -0.02, 0.2]}>
            <boxGeometry args={[0.07, 0.09, 0.07]} />
            <Flat color="#cf9a74" />
          </mesh>
          <mesh position={[0, -0.09, 0.185]}>
            <boxGeometry args={[0.2, 0.045, 0.03]} />
            <Flat color="#8d8780" />
          </mesh>
        </group>
        <group position={[-0.4, 1.56, 0]}>
          <mesh position={[0, -0.3, 0]}>
            <boxGeometry args={[0.16, 0.62, 0.18]} />
            <Flat color="#3d5a4a" />
          </mesh>
        </group>
        <group ref={arm} position={[0.4, 1.56, 0]}>
          <mesh position={[0, -0.25, 0]}>
            <boxGeometry args={[0.16, 0.5, 0.18]} />
            <Flat color="#3d5a4a" />
          </mesh>
          <mesh position={[0, -0.56, 0]}>
            <boxGeometry args={[0.13, 0.14, 0.14]} />
            <Flat color="#e0ad86" />
          </mesh>
        </group>
      </group>

      <group ref={drinkGroup} visible={false}>
        {drink ? <DrinkModel kind={drink} /> : null}
      </group>
    </>
  );
}

export const PubScene = memo(function PubScene(props: PubSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 55, near: 0.1, far: 30, position: [CAMERA_POS.x, CAMERA_POS.y, CAMERA_POS.z] }}
    >
      <World {...props} />
    </Canvas>
  );
});
