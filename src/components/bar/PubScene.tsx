import { Canvas, useFrame } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BartenderLook } from "@/data/bartenders";
import type { DrinkKind } from "@/lib/barRules";
import { BartenderFigure, HEAD_Y } from "./Bartender";
import { CounterDecor, DOOR_Z, Dust, Entrance, Furniture, HangingGlasses, NeonSign } from "./Decor";
import { DrinkModel } from "./Drinks";
import { Counter, Lamp, Shelves } from "./Room";
import { COUNTER_TOP, Flat, makeWoodTexture } from "./parts";
import { auroraPalette } from "./auroraPalette";
import { SNOW_FLAKES, Winter } from "./Winter";
import {
  ARM_RAISED,
  ARM_REST,
  Jukebox,
  PoolTable,
  Pictures,
  REGULARS,
  Regular,
  SPARKS,
  Sparks,
} from "./Tavern";

// Layout (metres). The player ends up seated at +z looking toward -z.
const CAMERA_POS = new THREE.Vector3(0, 1.44, 2.3);
const LOOK_AT = new THREE.Vector3(0, 1.62, -1);
const SLIDE_FROM = new THREE.Vector3(0.4, COUNTER_TOP, 0.55);
const SLIDE_TO = new THREE.Vector3(0.3, COUNTER_TOP, 1.3);
const SLIDE_SECONDS = 1.3;
const SLIDE_SECONDS_STRONG = 0.9;
// Entrance walk.
const START_Z = DOOR_Z + 2.8;
const STAND_Y = 1.62;
const START_LOOK_Y = 1.78;
const WALK_SECONDS = 4.6;
const WALK_SECONDS_REDUCED = 1.2;
const STEPS = 7;
const STEP_BOB = 0.045;
const DOOR_SWING = 1.8;
// Strong-drink punch.
const BASE_FOV = 55;
const PUNCH_FOV = 13;
const THUD_BOUNCE = 0.012;
const THUD_BOUNCE_STRONG = 0.04;
// Camera sway at full drunkenness.
const SWAY_X = 0.09;
const SWAY_Y = 0.035;
const SWAY_ROLL = 0.07;
const SWAY_LOOK = 0.16;
const DUST = 140;
// Cheer after a good answer.
const CHEER_DECAY = 1.1;
const SPARK_SECONDS = 1.8;
const SANTA_SECONDS = 3.8;

export interface PubSceneProps {
  /** "door": waiting outside. "inside": walk in, then stay seated. */
  stage: "door" | "inside";
  look: BartenderLook;
  serveId: number;
  drink: DrinkKind | null;
  drinkOnCounter: boolean;
  /** The drink being served is 32 % or stronger. */
  strong: boolean;
  /** The last answer was recognised, so the bar cheers when the glass lands. */
  good: boolean;
  /** Rarity (0–80) of the recognised answer; colours the aurora. */
  rarity: number;
  sway: number;
  reducedMotion: boolean;
  onReady: () => void;
  onSeated: () => void;
  onThud: (strong: boolean) => void;
  /** Santa's sleigh starts across the window. */
  onSleigh: () => void;
}

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

function World(props: PubSceneProps) {
  const { stage, look, serveId, drink, drinkOnCounter, strong, good, rarity, sway, reducedMotion } =
    props;
  const { onReady, onSeated, onThud, onSleigh } = props;
  const wallMap = useMemo(() => makeWoodTexture("#5a3a27", "rgba(20,10,5,0.55)", 8, [4, 2]), []);
  const topMap = useMemo(() => makeWoodTexture("#9a7048", "rgba(40,20,8,0.4)", 4, [3, 1]), []);
  const floorMap = useMemo(() => makeWoodTexture("#4a3122", "rgba(10,5,2,0.6)", 8, [5, 7]), []);
  const dust = useMemo(() => {
    const positions = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      positions[i * 3] = (((i * 73) % 100) / 100) * 7 - 3.5;
      positions[i * 3 + 1] = 0.4 + (((i * 37) % 100) / 100) * 2.8;
      positions[i * 3 + 2] = -1 + (((i * 59) % 100) / 100) * 8.5;
    }
    return positions;
  }, []);

  const bartender = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const drinkGroup = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const neon = useRef<THREE.PointLight>(null);
  const dustPoints = useRef<THREE.Points>(null);
  const snowPoints = useRef<THREE.Points>(null);
  const aurora = useRef<THREE.Group>(null);
  const santa = useRef<THREE.Group>(null);
  const flakes = useMemo(() => {
    const a = new Float32Array(SNOW_FLAKES * 3);
    for (let i = 0; i < SNOW_FLAKES; i++) {
      a[i * 3] = -6 + (((i * 73) % 100) / 100) * 12;
      a[i * 3 + 1] = 0.9 + (((i * 37) % 100) / 100) * 6;
      a[i * 3 + 2] = -2.6 - (((i * 59) % 100) / 100) * 11;
    }
    return a;
  }, []);
  const jukeLight = useRef<THREE.PointLight>(null);
  const jukeBars = useRef<THREE.Group>(null);
  const cheerLight = useRef<THREE.PointLight>(null);
  const sparkPoints = useRef<THREE.Points>(null);
  const regularRoots = useRef<(THREE.Group | null)[]>([]);
  const regularHeads = useRef<(THREE.Group | null)[]>([]);
  const regularArms = useRef<(THREE.Group | null)[]>([]);
  const regularMugs = useRef<(THREE.Group | null)[]>([]);
  const sparkPositions = useMemo(() => new Float32Array(SPARKS * 3).fill(-50), []);
  const sparkVelocities = useMemo(() => {
    const v = new Float32Array(SPARKS * 3);
    for (let i = 0; i < SPARKS; i++) {
      const a = (i / SPARKS) * Math.PI * 2 * 3.7;
      const r = 0.4 + (((i * 41) % 10) / 10) * 0.9;
      v[i * 3] = Math.cos(a) * r * 0.6;
      v[i * 3 + 1] = 1.4 + (((i * 29) % 10) / 10) * 1.6;
      v[i * 3 + 2] = Math.sin(a) * r * 0.4 - 0.2;
    }
    return v;
  }, []);
  const state = useRef({
    aurora: 0,
    auroraVis: 0,
    auroraColors: auroraPalette(0).map((c) => new THREE.Color(c)),
    santa: -1,
    cheer: 0,
    sparkT: 99,
    serveId: 0,
    t: 1,
    scale: 0,
    sway: 0,
    frames: 0,
    ready: false,
    time: 0,
    walk: 0,
    seated: false,
    strong: false,
    thudded: true,
    bounce: 9,
    punch: 0,
    shake: 0,
  });
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  // The one stepper: entrance, bartender, drink, effects, then camera.
  useFrame(({ camera }: { camera: THREE.Camera }, delta: number) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    const cam = camera as THREE.PerspectiveCamera;
    s.time += dt;
    if (!s.ready && ++s.frames >= 2) {
      s.ready = true;
      onReady();
    }

    // Entrance: the door swings open, then the walk to the bar seat.
    if (stage === "door") {
      s.walk = 0;
    } else if (s.walk < 1) {
      const seconds = reducedMotion ? WALK_SECONDS_REDUCED : WALK_SECONDS;
      s.walk = Math.min(1, s.walk + Math.min(delta, 0.1) / seconds);
      if (s.walk >= 1 && !s.seated) {
        s.seated = true;
        onSeated();
      }
    }
    if (door.current) door.current.rotation.y = DOOR_SWING * smooth(s.walk / 0.22);
    const moved = smooth((s.walk - 0.08) / 0.92);
    const sit = smooth((s.walk - 0.78) / 0.22);
    const stride = reducedMotion ? 0 : Math.sin(Math.PI * moved);
    const step = moved * STEPS * Math.PI;

    // Serve.
    if (s.serveId !== serveId) {
      s.serveId = serveId;
      s.t = 0;
      s.scale = 1;
      s.strong = strong;
      s.thudded = false;
      s.bounce = 9;
    }
    s.t = Math.min(1, s.t + dt / (s.strong ? SLIDE_SECONDS_STRONG : SLIDE_SECONDS));
    const ease = 1 - Math.pow(1 - s.t, s.strong ? 2 : 3);
    if (s.t >= 1 && !s.thudded) {
      s.thudded = true;
      if (drinkOnCounter) {
        s.bounce = 0;
        if (s.strong && !reducedMotion) s.shake = 1;
        onThud(s.strong);
        if (good) {
          s.cheer = 1;
          s.sparkT = 0;
          s.aurora = 1;
          s.auroraColors = auroraPalette(rarity).map((c) => new THREE.Color(c));
          // A rare answer (a strong drink) also brings Santa past the window.
          if (s.strong && !reducedMotion) {
            s.santa = 0;
            onSleigh();
          }
        }
      }
    }
    s.bounce += dt;
    const hop =
      s.bounce < 0.7
        ? Math.abs(Math.sin(s.bounce * 18)) *
          (s.strong ? THUD_BOUNCE_STRONG : THUD_BOUNCE) *
          Math.exp(-7 * s.bounce)
        : 0;

    const serving = s.t < 0.7;
    if (bartender.current) bartender.current.position.y = Math.sin(s.time * 1.3) * 0.008;
    if (head.current) {
      head.current.position.y =
        HEAD_Y + (serving ? Math.abs(Math.sin(s.t * Math.PI * 5)) * 0.025 : 0);
      head.current.rotation.y = Math.sin(s.time * 0.35) * 0.12;
      head.current.rotation.x = s.t < 0.5 ? 0.22 * Math.sin(s.t * 2 * Math.PI) : 0;
      head.current.rotation.z = serving ? Math.sin(s.t * Math.PI * 5) * 0.06 : 0;
    }
    if (arm.current) {
      const target = s.t < 0.4 ? -1.2 : 0;
      arm.current.rotation.x += (target - arm.current.rotation.x) * (1 - Math.exp(-9 * dt));
    }

    if (drinkGroup.current) {
      const targetScale = drinkOnCounter ? 1 : 0;
      s.scale += (targetScale - s.scale) * (1 - Math.exp(-10 * dt));
      drinkGroup.current.position.lerpVectors(SLIDE_FROM, SLIDE_TO, ease);
      drinkGroup.current.position.y += hop;
      drinkGroup.current.rotation.y = (1 - ease) * 1.4;
      drinkGroup.current.scale.setScalar(Math.max(0.0001, s.scale) * 1.7);
      drinkGroup.current.visible = s.scale > 0.02;
    }

    // Room life: neon flicker and drifting dust.
    if (neon.current) {
      const dip = Math.sin(s.time * 2.3) > 0.985 ? -1.2 : 0;
      neon.current.intensity = 2.4 + Math.sin(s.time * 13) * 0.15 + (reducedMotion ? 0 : dip);
    }
    if (dustPoints.current && !reducedMotion) {
      const attr = dustPoints.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < DUST; i++) {
        let y = attr.getY(i) + dt * (0.012 + (i % 5) * 0.004);
        if (y > 3.3) y = 0.4;
        attr.setY(i, y);
        attr.setX(i, attr.getX(i) + Math.sin(s.time * 0.4 + i) * dt * 0.012);
      }
      attr.needsUpdate = true;
    }

    // Snow falling outside the window.
    if (snowPoints.current && !reducedMotion) {
      const attr = snowPoints.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < SNOW_FLAKES; i++) {
        let y = attr.getY(i) - dt * (0.45 + (i % 7) * 0.09);
        if (y < 0.9) y = 6.9;
        attr.setY(i, y);
        attr.setX(i, attr.getX(i) + Math.sin(s.time * 0.7 + i) * dt * 0.18);
      }
      attr.needsUpdate = true;
    }

    // Window: the aurora fades in after a good answer; a rare one sends Santa across.
    s.aurora *= Math.exp(-0.28 * dt);
    s.auroraVis = Math.min(s.aurora, s.auroraVis + 2.2 * dt);
    const auroraLevel = s.auroraVis * (reducedMotion ? 0.4 : 1);
    if (aurora.current) {
      aurora.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mesh.visible = auroraLevel > 0.01;
        const tint = s.auroraColors[i];
        if (tint) mat.color.lerp(tint, 1 - Math.exp(-5 * dt));
        mat.opacity = Math.min(0.55, auroraLevel * (0.7 - i * 0.15));
        if (!reducedMotion) {
          if (mat.map) mat.map.offset.x += dt * (0.012 + i * 0.008);
          mesh.position.x = Math.sin(s.time * (0.25 + i * 0.1) + i) * 0.9;
          mesh.rotation.z = Math.sin(s.time * 0.35 + i * 2) * 0.04;
        }
      });
    }
    if (santa.current) {
      if (s.santa >= 0) {
        s.santa += dt / SANTA_SECONDS;
        if (s.santa > 1) s.santa = -1;
      }
      santa.current.visible = s.santa >= 0;
      if (s.santa >= 0) {
        const t = s.santa;
        santa.current.position.set(
          -7 + t * 14,
          2.95 + Math.sin(t * Math.PI) * 0.5 + Math.sin(s.time * 6) * 0.06,
          -8,
        );
        santa.current.rotation.z = Math.cos(t * Math.PI) * -0.1;
      }
    }

    // A good answer: warm light swell, jukebox beat, regulars turn and raise a glass.
    const effect = reducedMotion ? 0.35 : 1;
    s.cheer *= Math.exp(-CHEER_DECAY * dt);
    const cheer = s.cheer * effect;
    if (cheerLight.current) cheerLight.current.intensity = 16 * cheer;
    if (jukeLight.current)
      jukeLight.current.intensity = 1.4 + 3.2 * cheer + Math.sin(s.time * 3) * 0.25;
    if (jukeBars.current) {
      jukeBars.current.children.forEach((bar, i) => {
        const beat = Math.abs(Math.sin(s.time * (3 + i * 1.7) + i * 1.3));
        bar.scale.y = 0.25 + beat * (0.35 + 0.9 * cheer);
      });
    }
    REGULARS.forEach((r, i) => {
      const dir = -Math.sign(r.x);
      const root = regularRoots.current[i];
      const rHead = regularHeads.current[i];
      const rArm = regularArms.current[i];
      if (root) root.position.y = Math.abs(Math.sin(s.time * 14 + i * 2)) * 0.035 * cheer;
      if (rHead) {
        const idle = dir * (0.55 + Math.sin(s.time * 0.4 + i) * 0.1);
        rHead.rotation.y = idle * (1 - Math.min(1, cheer * 1.6));
        rHead.rotation.x = Math.sin(s.time * 16 + i) * 0.08 * cheer;
      }
      if (rArm) {
        const target = ARM_REST + (ARM_RAISED - ARM_REST) * Math.min(1, cheer * 1.8);
        rArm.rotation.x += (target - rArm.rotation.x) * (1 - Math.exp(-10 * dt));
        const rMug = regularMugs.current[i];
        if (rMug) rMug.rotation.x = -rArm.rotation.x; // keep the glass upright
      }
    });
    if (sparkPoints.current && !reducedMotion) {
      s.sparkT += dt;
      const attr = sparkPoints.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      const live = s.sparkT < SPARK_SECONDS;
      for (let i = 0; i < SPARKS; i++) {
        const t = s.sparkT;
        if (live) {
          attr.setXYZ(
            i,
            SLIDE_TO.x + (sparkVelocities[i * 3] ?? 0) * t,
            COUNTER_TOP + 0.15 + (sparkVelocities[i * 3 + 1] ?? 0) * t - 2.4 * t * t,
            SLIDE_TO.z + (sparkVelocities[i * 3 + 2] ?? 0) * t,
          );
        } else {
          attr.setY(i, -50);
        }
      }
      attr.needsUpdate = true;
    }

    // Strong drinks: zoom toward the glass while it slides and lands.
    const punching = s.strong && drinkOnCounter && (s.t < 1 || s.bounce < 1.5);
    s.punch += ((punching ? 1 : 0) - s.punch) * (1 - Math.exp(-6 * dt));
    s.shake *= Math.exp(-9 * dt);
    const fov = BASE_FOV - PUNCH_FOV * s.punch * (reducedMotion ? 0.3 : 1);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // Camera: walk path, then drunken sway.
    const swayTarget = sway * (reducedMotion ? 0.25 : 1);
    s.sway += (swayTarget - s.sway) * (1 - Math.exp(-0.8 * dt));
    const a = s.sway;
    const camZ = START_Z + (CAMERA_POS.z - START_Z) * moved;
    cam.position.set(
      CAMERA_POS.x + Math.sin(s.time * 0.55) * SWAY_X * a + Math.sin(step) * 0.03 * stride,
      STAND_Y +
        (CAMERA_POS.y - STAND_Y) * sit +
        Math.sin(s.time * 0.83 + 1.3) * SWAY_Y * a +
        Math.abs(Math.sin(step)) * STEP_BOB * stride +
        Math.sin(s.time * 70) * 0.012 * s.shake,
      camZ,
    );
    lookTarget.set(
      LOOK_AT.x + Math.sin(s.time * 0.37 + 0.6) * SWAY_LOOK * a + 0.12 * s.punch,
      START_LOOK_Y +
        (LOOK_AT.y - START_LOOK_Y) * moved +
        Math.cos(s.time * 0.29) * SWAY_LOOK * 0.5 * a -
        0.24 * s.punch,
      camZ - (CAMERA_POS.z - LOOK_AT.z),
    );
    cam.lookAt(lookTarget);
    cam.rotateZ(Math.sin(s.time * 0.47 + 2) * SWAY_ROLL * a + Math.sin(step) * 0.012 * stride);
  });

  return (
    <>
      <color attach="background" args={["#120b08"]} />
      <fog attach="fog" args={["#120b08", 8, 22]} />
      <ambientLight intensity={0.55} color="#ffcf9e" />
      <hemisphereLight args={["#ffc890", "#2a160c", 0.5]} />
      <pointLight
        color="#ffbe80"
        intensity={8}
        distance={7}
        decay={1.5}
        position={[0, 2.9, -0.9]}
      />
      <pointLight
        color="#ffd0a0"
        intensity={2.5}
        distance={5}
        decay={1.6}
        position={[0, 2.1, 2.2]}
      />
      <pointLight color="#ffc088" intensity={6} distance={8} decay={1.5} position={[0, 3.1, 4.8]} />

      <Shelves wallMap={wallMap} />
      <NeonSign lightRef={neon} />
      <Counter topMap={topMap} />
      <CounterDecor />
      <HangingGlasses />
      {[-1.3, 0, 1.3].map((x) => (
        <Lamp key={x} x={x} />
      ))}
      <Furniture />
      <Pictures />
      <Jukebox lightRef={jukeLight} barsRef={jukeBars} />
      <PoolTable />
      {REGULARS.map((look, i) => (
        <Regular
          key={look.x}
          look={look}
          rootRef={(n) => (regularRoots.current[i] = n)}
          headRef={(n) => (regularHeads.current[i] = n)}
          armRef={(n) => (regularArms.current[i] = n)}
          mugRef={(n) => (regularMugs.current[i] = n)}
        />
      ))}
      <Sparks pointsRef={sparkPoints} positions={sparkPositions} />
      <pointLight
        ref={cheerLight}
        color="#ffb766"
        intensity={0}
        distance={9}
        decay={1.4}
        position={[0, 2.6, 1.2]}
      />
      <Entrance doorRef={door} wallMap={wallMap} />
      <Dust pointsRef={dustPoints} positions={dust} />
      <Winter snowRef={snowPoints} flakes={flakes} auroraRef={aurora} santaRef={santa} />

      {/* side walls, ceiling and floor */}
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 2, 2.5]}>
          <boxGeometry args={[0.1, 4.4, 9.2]} />
          <Flat color="#4a3021" />
        </mesh>
      ))}
      <mesh position={[0, 3.6, 2.5]}>
        <boxGeometry args={[10, 0.1, 9.2]} />
        <Flat color="#24160f" />
      </mesh>
      <mesh position={[0, -0.05, 4.5]}>
        <boxGeometry args={[12, 0.1, 13.5]} />
        <Flat color="#6a4a36" map={floorMap} />
      </mesh>

      <BartenderFigure look={look} root={bartender} head={head} arm={arm} />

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
      camera={{ fov: BASE_FOV, near: 0.1, far: 40, position: [0, STAND_Y, START_Z] }}
    >
      <World {...props} />
    </Canvas>
  );
});
