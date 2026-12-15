import type { RefObject } from "react";
import type * as THREE from "three";
import type { BartenderLook } from "@/data/bartenders";
import { Flat } from "./parts";

type GroupRef = RefObject<THREE.Group | null>;

export const HEAD_Y = 1.9;
const DARK = "#1c120d";

/** Blocky bartender; the look decides clothes, hat, glasses and neckwear. */
export function BartenderFigure(props: {
  look: BartenderLook;
  root: GroupRef;
  head: GroupRef;
  arm: GroupRef;
}) {
  const { look, root, head, arm } = props;
  const sleeve = look.sleeve ?? look.coat;
  const { hat, neck } = look;
  const covered = hat?.kind === "cap" || hat?.kind === "beanie";

  return (
    <group ref={root} position={[0, 0, -0.35]}>
      <mesh position={[0, 1.22, 0]}>
        <boxGeometry args={[0.62, 0.8, 0.34]} />
        <Flat color={look.coat} />
      </mesh>
      {look.shirt ? (
        <mesh position={[0, 1.36, 0.165]}>
          <boxGeometry args={[0.17, 0.52, 0.03]} />
          <Flat color={look.shirt} />
        </mesh>
      ) : null}
      {look.stripes?.map((color, i) => (
        <mesh key={i} position={[0, 1.44 - i * 0.1, 0]}>
          <boxGeometry args={[0.635, 0.07, 0.355]} />
          <Flat color={color} />
        </mesh>
      ))}
      <mesh position={[0, 1.66, 0]}>
        <boxGeometry args={[0.16, 0.1, 0.16]} />
        <Flat color={look.skin} />
      </mesh>

      {neck?.kind === "tie" ? (
        <>
          <mesh position={[0, 1.58, 0.185]}>
            <boxGeometry args={[0.07, 0.06, 0.03]} />
            <Flat color={neck.color} />
          </mesh>
          <mesh position={[0, 1.38, 0.185]}>
            <boxGeometry args={[0.06, 0.36, 0.02]} />
            <Flat color={neck.color} />
          </mesh>
        </>
      ) : null}
      {neck?.kind === "bowtie" ? (
        <>
          {[-0.05, 0.05].map((x) => (
            <mesh key={x} position={[x, 1.59, 0.185]}>
              <boxGeometry args={[0.08, 0.07, 0.03]} />
              <Flat color={neck.color} />
            </mesh>
          ))}
        </>
      ) : null}
      {neck?.kind === "chain" ? (
        <>
          {[-1, 1].map((d) => (
            <mesh key={d} position={[d * 0.055, 1.5, 0.19]} rotation={[0, 0, d * 0.45]}>
              <boxGeometry args={[0.025, 0.24, 0.025]} />
              <Flat color={neck.color} roughness={0.3} emissive={neck.color} emissiveIntensity={0.25} />
            </mesh>
          ))}
          <mesh position={[0, 1.38, 0.2]}>
            <sphereGeometry args={[0.04, 6, 4]} />
            <Flat color={neck.color} roughness={0.3} emissive={neck.color} emissiveIntensity={0.25} />
          </mesh>
        </>
      ) : null}
      {neck?.kind === "scarf" ? (
        <>
          <mesh position={[0, 1.66, 0]}>
            <boxGeometry args={[0.3, 0.1, 0.3]} />
            <Flat color={neck.color} />
          </mesh>
          <mesh position={[0.08, 1.48, 0.19]}>
            <boxGeometry args={[0.09, 0.3, 0.03]} />
            <Flat color={neck.color} />
          </mesh>
        </>
      ) : null}
      {neck?.kind === "collar" ? (
        <>
          {[-1, 1].map((d) => (
            <mesh key={d} position={[d * 0.15, 1.68, 0.02]} rotation={[0, 0, d * -0.25]}>
              <boxGeometry args={[0.1, 0.2, 0.3]} />
              <Flat color={neck.color} />
            </mesh>
          ))}
        </>
      ) : null}

      <group ref={head} position={[0, HEAD_Y, 0]}>
        <mesh>
          <boxGeometry args={[0.36, 0.38, 0.34]} />
          <Flat color={look.skin} />
        </mesh>

        {!covered && look.hairStyle === "short" ? (
          <mesh position={[0, 0.2, -0.02]}>
            <boxGeometry args={[0.4, 0.1, 0.38]} />
            <Flat color={look.hair} />
          </mesh>
        ) : null}
        {!covered && look.hairStyle === "messy" ? (
          <>
            <mesh position={[0, 0.21, -0.02]}>
              <boxGeometry args={[0.41, 0.12, 0.39]} />
              <Flat color={look.hair} />
            </mesh>
            <mesh position={[-0.05, 0.15, 0.17]} rotation={[0, 0, 0.25]}>
              <boxGeometry args={[0.26, 0.07, 0.05]} />
              <Flat color={look.hair} />
            </mesh>
          </>
        ) : null}
        {!covered && look.hairStyle === "big" ? (
          <>
            <mesh position={[0, 0.25, 0]}>
              <boxGeometry args={[0.44, 0.2, 0.42]} />
              <Flat color={look.hair} />
            </mesh>
            <mesh position={[0, 0.24, 0.16]}>
              <boxGeometry args={[0.36, 0.16, 0.14]} />
              <Flat color={look.hair} />
            </mesh>
            {[-0.2, 0.2].map((x) => (
              <mesh key={x} position={[x, 0.06, -0.02]}>
                <boxGeometry args={[0.06, 0.22, 0.3]} />
                <Flat color={look.hair} />
              </mesh>
            ))}
          </>
        ) : null}
        {covered ? (
          <mesh position={[0, 0.02, -0.165]}>
            <boxGeometry args={[0.38, 0.2, 0.04]} />
            <Flat color={look.hair} />
          </mesh>
        ) : null}

        {hat?.kind === "cap" ? (
          <>
            <mesh position={[0, 0.235, -0.01]}>
              <boxGeometry args={[0.4, 0.13, 0.38]} />
              <Flat color={hat.color} />
            </mesh>
            <mesh position={[0, 0.185, 0.27]}>
              <boxGeometry args={[0.34, 0.03, 0.2]} />
              <Flat color={hat.color} />
            </mesh>
            <mesh position={[0, 0.24, 0.185]}>
              <boxGeometry args={[0.18, 0.08, 0.015]} />
              <Flat color="#f4f1e8" />
            </mesh>
          </>
        ) : null}
        {hat?.kind === "beanie" ? (
          <>
            <mesh position={[0, 0.27, 0]}>
              <boxGeometry args={[0.4, 0.16, 0.38]} />
              <Flat color={hat.color} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.43, 0.07, 0.41]} />
              <Flat color={hat.color} roughness={1} />
            </mesh>
          </>
        ) : null}
        {hat?.kind === "headband" ? (
          <mesh position={[0, 0.125, 0]}>
            <boxGeometry args={[0.385, 0.05, 0.365]} />
            <Flat color={hat.color} />
          </mesh>
        ) : null}

        {look.glasses === "sun" ? (
          <>
            <mesh position={[0, 0.045, 0.18]}>
              <boxGeometry args={[0.35, 0.075, 0.03]} />
              <Flat color="#0b0b10" roughness={0.2} />
            </mesh>
            {[-0.19, 0.19].map((x) => (
              <mesh key={x} position={[x, 0.05, 0.08]}>
                <boxGeometry args={[0.015, 0.02, 0.2]} />
                <Flat color="#0b0b10" />
              </mesh>
            ))}
          </>
        ) : (
          <>
            {[-0.09, 0.09].map((x) => (
              <mesh key={x} position={[x, 0.04, 0.175]}>
                <boxGeometry args={[0.045, 0.03, 0.02]} />
                <Flat color={DARK} />
              </mesh>
            ))}
            {[-0.09, 0.09].map((x) => (
              <mesh key={x} position={[x, 0.1, 0.178]} rotation={[0, 0, x > 0 ? 0.18 : -0.18]}>
                <boxGeometry args={[0.09, 0.022, 0.02]} />
                <Flat color={look.hair} />
              </mesh>
            ))}
          </>
        )}
        {look.glasses === "round" ? (
          <>
            {[-0.09, 0.09].map((x) => (
              <group key={x} position={[x, 0.04, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.065, 0.065, 0.012, 10]} />
                  <Flat color={DARK} />
                </mesh>
                <mesh position={[0, 0.006, 0]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.012, 10]} />
                  <Flat color="#cfe4ea" opacity={0.45} roughness={0.2} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0.045, 0.19]}>
              <boxGeometry args={[0.06, 0.012, 0.012]} />
              <Flat color={DARK} />
            </mesh>
          </>
        ) : null}

        <mesh position={[0, -0.03, 0.2]}>
          <boxGeometry args={[0.07, 0.09, 0.07]} />
          <Flat color={look.skin} roughness={1} />
        </mesh>
        {look.mustache ? (
          <mesh position={[0, -0.095, 0.185]}>
            <boxGeometry args={[0.2, 0.045, 0.03]} />
            <Flat color={look.mustache} />
          </mesh>
        ) : (
          <mesh position={[0, -0.115, 0.175]}>
            <boxGeometry args={[0.11, 0.018, 0.02]} />
            <Flat color="#7a3f33" />
          </mesh>
        )}
      </group>

      <group position={[-0.4, 1.56, 0]}>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[0.16, 0.62, 0.18]} />
          <Flat color={sleeve} />
        </mesh>
      </group>
      <group ref={arm} position={[0.4, 1.56, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[0.16, 0.5, 0.18]} />
          <Flat color={sleeve} />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <boxGeometry args={[0.13, 0.14, 0.14]} />
          <Flat color={look.skin} />
        </mesh>
      </group>
    </group>
  );
}
