import * as THREE from "three";

// Layout (metres). The player sits at +z looking toward -z.
export const COUNTER_TOP = 1.08;

export function Flat(props: {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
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
