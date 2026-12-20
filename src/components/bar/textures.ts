import * as THREE from "three";

// Painted surfaces for the pub. Everything is drawn in code on a canvas: no image files.
// Each surface has a colour picture and a matching height picture, so lamp light catches
// plank seams, knots and panel edges.

export interface Surface {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  /** Size in metres that one copy of the picture covers: [along u, along v]. */
  tile: [number, number];
  bumpScale: number;
}

export interface MapProps {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  bumpScale: number;
}

/** How deep seams and grooves look. */
const BUMP = 2.2;
const ANISOTROPY = 8;

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
type Painter = (c: Ctx, b: Ctx, w: number, h: number, rand: () => number) => void;

function makeSurface(
  w: number,
  h: number,
  tile: [number, number],
  seed: number,
  paint: Painter,
  bumpScale = BUMP,
): Surface {
  const colour = document.createElement("canvas");
  const height = document.createElement("canvas");
  colour.width = height.width = w;
  colour.height = height.height = h;
  const c = colour.getContext("2d");
  const b = height.getContext("2d");
  if (c && b) {
    b.fillStyle = "#808080";
    b.fillRect(0, 0, w, h);
    paint(c, b, w, h, mulberry(seed));
  }
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(height);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = ANISOTROPY;
  }
  return { map, bump, tile, bumpScale };
}

/** Material props for a face of `w` x `h` metres. `turn` runs the planks the other way. */
export function fit(s: Surface, w: number, h: number, turn = false): MapProps {
  const [tu, tv] = s.tile;
  const place = (source: THREE.CanvasTexture) => {
    const t = source.clone();
    if (turn) {
      t.rotation = Math.PI / 2;
      t.repeat.set(w / tv, h / tu);
    } else {
      t.repeat.set(w / tu, h / tv);
    }
    t.needsUpdate = true;
    return t;
  };
  return { map: place(s.map), bumpMap: place(s.bump), bumpScale: s.bumpScale };
}

/** Soft blotches that wrap around the edges, so the picture still tiles. */
function blotches(c: Ctx, w: number, h: number, rand: () => number, count: number, strength: number) {
  for (let n = 0; n < count; n++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = (0.08 + rand() * 0.2) * Math.min(w, h);
    const dark = rand() < 0.65;
    const a = strength * (0.5 + rand() * 0.5);
    for (const dx of [-w, 0, w]) {
      for (const dy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, dark ? `rgba(14,6,2,${a})` : `rgba(255,222,170,${a * 0.6})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
}

function speckle(c: Ctx, w: number, h: number, rand: () => number, count: number, alpha: number) {
  for (let n = 0; n < count; n++) {
    c.fillStyle = rand() < 0.6 ? `rgba(10,5,2,${alpha})` : `rgba(255,235,200,${alpha * 0.7})`;
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 1.5, 1);
  }
}

interface WoodOptions {
  base: string;
  seam: string;
  planks: number;
  knots?: number;
  nails?: boolean;
  wear?: number;
  /** Stains left by wet glasses, as [radius u, radius v] in pixels. */
  rings?: [number, number];
}

/** Grain lines running along x inside the rectangle; the same strokes go on the height picture. */
function grain(c: Ctx, b: Ctx, x0: number, y0: number, w: number, h: number, rand: () => number) {
  const cycles = 1 + Math.floor(rand() * 3);
  const phase = rand() * 6.28;
  const amp = 1 + rand() * h * 0.07;
  const lines = Math.round(h * 0.6);
  for (let g = 0; g < lines; g++) {
    const y = y0 + rand() * h;
    const dark = rand() < 0.72;
    const width = 0.6 + rand() * 1.3;
    const path = new Path2D();
    for (let x = 0; x <= w; x += 8) {
      const k = (x / w) * 6.2832;
      const yy = y + Math.sin(k * cycles + phase) * amp + Math.sin(k * (cycles + 3) + phase * 1.7) * amp * 0.3;
      if (x === 0) path.moveTo(x0 + x, yy);
      else path.lineTo(x0 + x, yy);
    }
    c.lineWidth = width;
    c.strokeStyle = dark
      ? `rgba(25,10,3,${0.05 + rand() * 0.15})`
      : `rgba(255,225,180,${0.03 + rand() * 0.08})`;
    c.stroke(path);
    if (dark && width > 1.3) {
      b.lineWidth = width;
      b.strokeStyle = "rgba(0,0,0,0.22)";
      b.stroke(path);
    }
  }
}

function woodPainter(o: WoodOptions): Painter {
  return (c, b, w, h, rand) => {
    c.fillStyle = o.base;
    c.fillRect(0, 0, w, h);
    const ph = h / o.planks;
    for (let i = 0; i < o.planks; i++) {
      const y0 = i * ph;
      c.save();
      c.beginPath();
      c.rect(0, y0, w, ph);
      c.clip();
      b.save();
      b.beginPath();
      b.rect(0, y0, w, ph);
      b.clip();

      const tone = rand() - 0.5;
      c.fillStyle = tone > 0 ? `rgba(255,214,160,${tone * 0.24})` : `rgba(18,8,2,${-tone * 0.42})`;
      c.fillRect(0, y0, w, ph);
      const level = 112 + Math.floor(rand() * 30);
      b.fillStyle = `rgb(${level},${level},${level})`;
      b.fillRect(0, y0, w, ph);
      grain(c, b, 0, y0, w, ph, rand);

      if (rand() < (o.knots ?? 0)) {
        const kx = w * (0.12 + rand() * 0.76);
        const ky = y0 + ph * (0.3 + rand() * 0.4);
        const r = ph * (0.1 + rand() * 0.1);
        for (let ring = 5; ring >= 1; ring--) {
          c.beginPath();
          c.ellipse(kx, ky, (r * ring * 1.7) / 5, (r * ring) / 5, 0, 0, 6.2832);
          c.strokeStyle = `rgba(22,9,3,${0.12 + (5 - ring) * 0.05})`;
          c.lineWidth = 1.2;
          c.stroke();
        }
        c.beginPath();
        c.ellipse(kx, ky, r * 0.5, r * 0.32, 0, 0, 6.2832);
        c.fillStyle = "rgba(20,8,3,0.55)";
        c.fill();
        b.beginPath();
        b.ellipse(kx, ky, r * 0.6, r * 0.4, 0, 0, 6.2832);
        b.fillStyle = "#4c4c4c";
        b.fill();
      }

      // where two boards meet end to end
      const jx = Math.floor(rand() * (w - 4));
      c.fillStyle = o.seam;
      c.fillRect(jx, y0, 2, ph);
      c.fillStyle = "rgba(255,230,190,0.10)";
      c.fillRect(jx + 2, y0, 1, ph);
      b.fillStyle = "#1c1c1c";
      b.fillRect(jx, y0, 2, ph);
      if (o.nails) {
        for (const nx of [jx - 8, jx + 10]) {
          for (const ny of [y0 + ph * 0.25, y0 + ph * 0.75]) {
            c.beginPath();
            c.arc(nx, ny, 1.8, 0, 6.2832);
            c.fillStyle = "rgba(12,8,6,0.75)";
            c.fill();
            c.fillStyle = "rgba(255,240,210,0.25)";
            c.fillRect(nx - 0.5, ny - 1, 1, 1);
            b.beginPath();
            b.arc(nx, ny, 2, 0, 6.2832);
            b.fillStyle = "#3a3a3a";
            b.fill();
          }
        }
      }
      c.restore();
      b.restore();
    }
    // seams between planks, drawn last so they stay crisp
    for (let i = 0; i < o.planks; i++) {
      const y0 = i * ph;
      c.fillStyle = "rgba(0,0,0,0.20)";
      c.fillRect(0, y0 + ph - 2, w, 2);
      c.fillStyle = o.seam;
      c.fillRect(0, y0, w, 2);
      c.fillStyle = "rgba(255,230,190,0.09)";
      c.fillRect(0, y0 + 2, w, 1);
      b.fillStyle = "#161616";
      b.fillRect(0, y0, w, 3);
    }
    if (o.wear) blotches(c, w, h, rand, 14, o.wear);
    if (o.rings) {
      const [ru, rv] = o.rings;
      for (let n = 0; n < 7; n++) {
        const start = rand() * 6.28;
        c.beginPath();
        c.ellipse(
          ru * 2 + rand() * (w - ru * 4),
          rv * 2 + rand() * (h - rv * 4),
          ru * (0.85 + rand() * 0.3),
          rv * (0.85 + rand() * 0.3),
          0,
          start,
          start + 3.6 + rand() * 2.6,
        );
        c.lineWidth = 2 + rand() * 1.5;
        c.strokeStyle = rand() < 0.5 ? "rgba(30,14,5,0.26)" : "rgba(255,236,205,0.16)";
        c.stroke();
      }
    }
    speckle(c, w, h, rand, (w * h) / 110, 0.06);
  };
}

/** Side walls: aged wallpaper above a dado rail, vertical board panelling below, skirting at the floor. */
const paintPanelWall: Painter = (c, b, w, h, rand) => {
  const rail = h * 0.693;
  const floor = h * 0.9545;
  const skirt = h * 0.925;

  // wallpaper
  c.fillStyle = "#6a4c33";
  c.fillRect(0, 0, w, rail);
  const stripe = w / 8;
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? "rgba(255,214,150,0.07)" : "rgba(20,8,2,0.10)";
    c.fillRect(i * stripe, 0, stripe, rail);
    c.fillStyle = "rgba(222,176,104,0.20)";
    c.fillRect(i * stripe, 0, 1.5, rail);
  }
  const cell = w / 4;
  for (let row = -1; row * cell * 0.5 < rail; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0) + cell / 2;
      const y = row * cell * 0.5 + cell * 0.25;
      const r = cell * 0.16;
      c.beginPath();
      c.moveTo(x, y - r * 1.5);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 1.5);
      c.lineTo(x - r, y);
      c.closePath();
      c.strokeStyle = "rgba(226,182,108,0.30)";
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = "rgba(120,44,30,0.30)";
      c.fill();
      c.beginPath();
      c.arc(x, y, 3, 0, 6.2832);
      c.fillStyle = "rgba(232,196,128,0.45)";
      c.fill();
    }
  }
  // decades of smoke: darker toward the ceiling
  const smoke = c.createLinearGradient(0, 0, 0, rail);
  smoke.addColorStop(0, "rgba(16,8,3,0.55)");
  smoke.addColorStop(0.45, "rgba(16,8,3,0.12)");
  smoke.addColorStop(1, "rgba(16,8,3,0)");
  c.fillStyle = smoke;
  c.fillRect(0, 0, w, rail);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, rail);
  c.clip();
  blotches(c, w, h, rand, 9, 0.16);
  c.restore();

  // board panelling
  c.fillStyle = "#543421";
  c.fillRect(0, rail, w, h - rail);
  const board = w / 8;
  for (let i = 0; i < 8; i++) {
    const x0 = i * board;
    const tone = rand() - 0.5;
    c.fillStyle = tone > 0 ? `rgba(255,214,160,${tone * 0.22})` : `rgba(18,8,2,${-tone * 0.4})`;
    c.fillRect(x0, rail, board, h - rail);
    for (let g = 0; g < 26; g++) {
      const x = x0 + rand() * board;
      const sway = (rand() - 0.5) * 6;
      c.beginPath();
      c.moveTo(x, rail);
      c.bezierCurveTo(x + sway, rail + (h - rail) * 0.3, x - sway, rail + (h - rail) * 0.7, x, h);
      c.lineWidth = 0.6 + rand() * 1.2;
      c.strokeStyle =
        rand() < 0.72 ? `rgba(25,10,3,${0.06 + rand() * 0.14})` : `rgba(255,225,180,${0.03 + rand() * 0.07})`;
      c.stroke();
    }
    c.fillStyle = "rgba(10,4,1,0.75)";
    c.fillRect(x0, rail, 3, h - rail);
    c.fillStyle = "rgba(255,230,190,0.10)";
    c.fillRect(x0 + 3, rail, 1.5, h - rail);
    b.fillStyle = "#141414";
    b.fillRect(x0, rail, 4, h - rail);
  }

  // dado rail and skirting board
  for (const [y, t, colour] of [
    [rail - 9, 20, "#8a5a34"],
    [skirt, floor - skirt, "#3a2316"],
  ] as const) {
    c.fillStyle = colour;
    c.fillRect(0, y, w, t);
    c.fillStyle = "rgba(255,232,196,0.22)";
    c.fillRect(0, y, w, 3);
    c.fillStyle = "rgba(0,0,0,0.45)";
    c.fillRect(0, y + t, w, 5);
    b.fillStyle = "#d8d8d8";
    b.fillRect(0, y, w, t);
    b.fillStyle = "#101010";
    b.fillRect(0, y + t, w, 4);
  }
  speckle(c, w, h, rand, (w * h) / 140, 0.05);
};

/** Front of the bar: framed, recessed panels above a dark kick board. */
const paintBarFront: Painter = (c, b, w, h, rand) => {
  c.fillStyle = "#553320";
  c.fillRect(0, 0, w, h);
  // upright grain on the frame
  for (let g = 0; g < 150; g++) {
    const x = rand() * w;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + (rand() - 0.5) * 8, h);
    c.lineWidth = 0.6 + rand() * 1.2;
    c.strokeStyle =
      rand() < 0.72 ? `rgba(25,10,3,${0.05 + rand() * 0.14})` : `rgba(255,225,180,${0.03 + rand() * 0.07})`;
    c.stroke();
  }
  b.fillStyle = "#a0a0a0";
  b.fillRect(0, 0, w, h);
  const inset = w * 0.1;
  const top = h * 0.14;
  const bottom = h * 0.8;
  const px = inset;
  const pw = w - inset * 2;
  const phh = bottom - top;
  c.fillStyle = "#3f2515";
  c.fillRect(px, top, pw, phh);
  c.save();
  c.beginPath();
  c.rect(px, top, pw, phh);
  c.clip();
  grain(c, b, px, top, pw, phh, rand);
  c.restore();
  b.fillStyle = "#585858";
  b.fillRect(px, top, pw, phh);
  // bevel: shadow under the top and left edge, light on the bottom and right
  c.fillStyle = "rgba(0,0,0,0.55)";
  c.fillRect(px, top, pw, 6);
  c.fillRect(px, top, 6, phh);
  c.fillStyle = "rgba(255,226,184,0.20)";
  c.fillRect(px, bottom - 4, pw, 4);
  c.fillRect(px + pw - 4, top, 4, phh);
  // post between panels
  c.fillStyle = "rgba(10,4,1,0.7)";
  c.fillRect(0, 0, 3, h);
  b.fillStyle = "#202020";
  b.fillRect(0, 0, 3, h);
  // top moulding and kick board
  c.fillStyle = "#7a4e2c";
  c.fillRect(0, 0, w, h * 0.05);
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.fillRect(0, h * 0.05, w, 4);
  c.fillStyle = "#1f120b";
  c.fillRect(0, h * 0.88, w, h * 0.12);
  c.fillStyle = "rgba(214,173,78,0.55)";
  c.fillRect(0, h * 0.88, w, 5);
  b.fillStyle = "#d0d0d0";
  b.fillRect(0, 0, w, h * 0.05);
  b.fillStyle = "#505050";
  b.fillRect(0, h * 0.88, w, h * 0.12);
  blotches(c, w, h, rand, 5, 0.12);
  speckle(c, w, h, rand, (w * h) / 130, 0.05);
};

const paintFelt: Painter = (c, b, w, h, rand) => {
  c.fillStyle = "#1f6a45";
  c.fillRect(0, 0, w, h);
  for (let n = 0; n < (w * h) / 6; n++) {
    const light = rand() < 0.5;
    const x = rand() * w;
    const y = rand() * h;
    c.fillStyle = light ? "rgba(150,230,180,0.10)" : "rgba(0,20,10,0.16)";
    c.fillRect(x, y, 1.5, 1.5);
    b.fillStyle = light ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)";
    b.fillRect(x, y, 1.5, 1.5);
  }
  blotches(c, w, h, rand, 5, 0.1);
};

interface PubSurfaces {
  wall: Surface;
  floor: Surface;
  counterTop: Surface;
  ceiling: Surface;
  oak: Surface;
  panelWall: Surface;
  barFront: Surface;
  felt: Surface;
}

let cache: PubSurfaces | null = null;

/** Painted once and shared by every part of the scene. */
export function pubSurfaces(): PubSurfaces {
  cache ??= {
    wall: makeSurface(
      512,
      512,
      [2.6, 1.56],
      11,
      woodPainter({ base: "#5a3a27", seam: "rgba(14,7,3,0.8)", planks: 6, knots: 0.45, nails: true, wear: 0.12 }),
    ),
    floor: makeSurface(
      1024,
      1024,
      [3.2, 1.6],
      23,
      woodPainter({ base: "#4a3122", seam: "rgba(8,4,2,0.85)", planks: 8, knots: 0.3, nails: true, wear: 0.22 }),
    ),
    counterTop: makeSurface(
      1024,
      512,
      [3.2, 1.6],
      37,
      woodPainter({
        base: "#9a7048",
        seam: "rgba(40,20,8,0.55)",
        planks: 4,
        knots: 0.35,
        wear: 0.1,
        rings: [0.045 * (1024 / 3.2), 0.045 * (512 / 1.6)],
      }),
      1.2,
    ),
    ceiling: makeSurface(
      512,
      512,
      [2.6, 1.8],
      41,
      woodPainter({ base: "#33211a", seam: "rgba(4,2,1,0.9)", planks: 6, knots: 0.2, wear: 0.2 }),
    ),
    oak: makeSurface(
      512,
      512,
      [1.6, 0.72],
      53,
      woodPainter({ base: "#8a5a34", seam: "rgba(30,14,6,0.7)", planks: 4, knots: 0.3, wear: 0.1 }),
    ),
    panelWall: makeSurface(512, 1024, [1.6, 4.4], 67, paintPanelWall),
    barFront: makeSurface(512, 512, [1, 1], 71, paintBarFront),
    felt: makeSurface(256, 256, [0.5, 0.5], 83, paintFelt, 0.6),
  };
  return cache;
}
