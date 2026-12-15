import * as THREE from "three";

// Layout (metres). The player sits at +z looking toward -z.
export const COUNTER_TOP = 1.08;

export function Flat(props: {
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

export function makeWoodTexture(base: string, line: string, planks: number, repeat: [number, number]) {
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
