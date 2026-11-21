import * as THREE from 'three';
import { about, future, ongoing, projects } from '../content.js';

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function toTexture(canvas, { color = true, wrap = false } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  if (wrap) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

// -------------------------------------------------------------
// DESK TEXTURE (Rich Dark Walnut / Antique Mahogany Table)
// -------------------------------------------------------------
export function makeDeskTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Base deep wood gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1c130d');
  grad.addColorStop(0.3, '#140c07');
  grad.addColorStop(0.65, '#22160e');
  grad.addColorStop(1, '#0e0804');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(412);

  // Planks lines
  const plankCount = 5;
  const plankH = h / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    // Subtle variation per plank
    ctx.fillStyle = `rgba(25, 15, 9, ${0.1 + rand() * 0.15})`;
    ctx.fillRect(0, py, w, plankH);

    // Dark plank seam
    ctx.fillStyle = 'rgba(5, 3, 2, 0.75)';
    ctx.fillRect(0, py, w, 3);
    ctx.fillStyle = 'rgba(70, 48, 28, 0.18)';
    ctx.fillRect(0, py + 3, w, 2);
  }

  // Wood grain strokes
  for (let i = 0; i < 450; i++) {
    const y = rand() * h;
    const len = 300 + rand() * 700;
    const x = rand() * w - 100;
    const wave = (rand() - 0.5) * 8;

    ctx.strokeStyle = rand() > 0.4 ? 'rgba(50, 32, 18, 0.22)' : 'rgba(10, 6, 3, 0.35)';
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + wave, x + len * 0.7, y - wave, x + len, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }

  // Fine wood pores & micro speckles
  for (let i = 0; i < 35000; i++) {
    const px = rand() * w;
    const py = rand() * h;
    const a = 0.04 + rand() * 0.12;
    ctx.fillStyle = rand() > 0.5 ? `rgba(62, 42, 24, ${a})` : `rgba(0, 0, 0, ${a})`;
    ctx.fillRect(px, py, rand() * 4 + 1, 1);
  }

  // Soft atmospheric warm vignette
  const radial = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.15, w * 0.5, h * 0.45, w * 0.75);
  radial.addColorStop(0, 'rgba(80, 52, 28, 0.18)');
  radial.addColorStop(0.5, 'rgba(20, 12, 6, 0.05)');
  radial.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  return toTexture(canvas, { wrap: true });
}

export function makeDeskRoughnessTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#606060'; // Satin wood finish
  ctx.fillRect(0, 0, 512, 512);

  const rand = seeded(89);
  for (let i = 0; i < 180; i++) {
    const y = rand() * 512;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(130, 130, 130, 0.18)' : 'rgba(60, 60, 60, 0.2)';
    ctx.lineWidth = 2 + rand() * 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (rand() - 0.5) * 6);
    ctx.stroke();
  }
  return toTexture(canvas, { color: false, wrap: true });
}

// -------------------------------------------------------------
// LEATHER COVER & EMBOSSED GOLD FOIL MAPS
// -------------------------------------------------------------
function drawOrnateCorner(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.beginPath();
  // Trefoil & vine
  ctx.moveTo(0, 68);
  ctx.bezierCurveTo(0, 24, 24, 0, 68, 0);
  ctx.bezierCurveTo(45, 12, 36, 24, 28, 48);
  ctx.bezierCurveTo(24, 36, 12, 45, 0, 68);
  ctx.fill();

  // Little rosette
  ctx.beginPath();
  ctx.arc(28, 28, 6, 0, Math.PI * 2);
  ctx.fill();

  // Fine lines
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(10, 54);
  ctx.quadraticCurveTo(12, 12, 54, 10);
  ctx.stroke();
  ctx.restore();
}

function drawGothicArch(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.bezierCurveTo(cx - w / 2, cy - h * 0.35, cx - w * 0.15, cy - h / 2, cx, cy - h / 2);
  ctx.bezierCurveTo(cx + w * 0.15, cy - h / 2, cx + w / 2, cy - h * 0.35, cx + w / 2, cy);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.stroke();

  // Inner cusp
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 16, cy + h / 2);
  ctx.lineTo(cx - w / 2 + 16, cy + 8);
  ctx.bezierCurveTo(cx - w / 2 + 16, cy - h * 0.28, cx - w * 0.12, cy - h / 2 + 18, cx, cy - h / 2 + 18);
  ctx.bezierCurveTo(cx + w * 0.12, cy - h / 2 + 18, cx + w / 2 - 16, cy - h * 0.28, cx + w / 2 - 16, cy + 8);
  ctx.lineTo(cx + w / 2 - 16, cy + h / 2);
  ctx.stroke();

  // Rosette at arch apex
  ctx.beginPath();
  ctx.arc(cx, cy - h / 2 + 38, 9, 0, Math.PI * 2);
  ctx.fill();
}

export function makeCoverMaps() {
  const w = 1024;
  const h = 1440;

  // 1. Color Map
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  // Rich antique burgundy / obsidian leather
  const lg = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.85);
  lg.addColorStop(0, '#2e1410');
  lg.addColorStop(0.5, '#1e0c09');
  lg.addColorStop(1, '#0e0403');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(177);

  // Micro leather grain & hide texture
  for (let i = 0; i < 48000; i++) {
    const rx = rand() * w;
    const ry = rand() * h;
    const alpha = 0.05 + rand() * 0.18;
    ctx.fillStyle = rand() > 0.55 ? `rgba(180, 110, 60, ${alpha})` : `rgba(0, 0, 0, ${alpha})`;
    ctx.fillRect(rx, ry, rand() * 2.2 + 0.6, rand() * 1.8 + 0.6);
  }

  // Leather wrinkles / veins
  for (let i = 0; i < 45; i++) {
    ctx.strokeStyle = `rgba(8, 2, 1, ${0.08 + rand() * 0.12})`;
    ctx.lineWidth = 4 + rand() * 10;
    ctx.beginPath();
    ctx.moveTo(rand() * w, 0);
    for (let y = 0; y <= h; y += 24) {
      ctx.lineTo(rand() * 40 + (i / 45) * w, y);
    }
    ctx.stroke();
  }

  // 2. Bump Map (Leather texture + recessed gold foil)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Grain in bump
  for (let i = 0; i < 35000; i++) {
    const bx = rand() * w;
    const by = rand() * h;
    const v = rand() > 0.5 ? 255 : 0;
    bctx.fillStyle = `rgba(${v},${v},${v},${0.06 + rand() * 0.12})`;
    bctx.fillRect(bx, by, rand() * 2 + 0.5, rand() * 2 + 0.5);
  }

  // 3. Roughness Map & Metalness Map
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 720;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#b0b0b0'; // Leather is fairly rough
  rctx.fillRect(0, 0, 512, 720);

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 512;
  metalCanvas.height = 720;
  const mctx = metalCanvas.getContext('2d');
  mctx.fillStyle = '#080808'; // Leather is non-metallic
  mctx.fillRect(0, 0, 512, 720);

  // NOW DRAW GOLD FOIL ON COLOR, BUMP, ROUGHNESS, AND METALNESS!
  function drawGold(cb) {
    // Color: glowing metallic gold
    ctx.save();
    ctx.fillStyle = '#f5d688';
    ctx.strokeStyle = '#e2ba5e';
    ctx.shadowColor = 'rgba(240, 196, 92, 0.45)';
    ctx.shadowBlur = 8;
    cb(ctx, 1);
    ctx.restore();

    // Bump: debossed bevel (dark outline, bright center)
    bctx.save();
    bctx.fillStyle = '#ffffff';
    bctx.strokeStyle = '#ffffff';
    bctx.shadowColor = '#000000';
    bctx.shadowBlur = 4;
    cb(bctx, 1);
    bctx.restore();

    // Roughness: super smooth gold foil (low roughness = dark in roughness map)
    rctx.save();
    rctx.fillStyle = '#282828';
    rctx.strokeStyle = '#282828';
    cb(rctx, 0.5);
    rctx.restore();

    // Metalness: high metallic (bright white in metalness map)
    mctx.save();
    mctx.fillStyle = '#f0f0f0';
    mctx.strokeStyle = '#f0f0f0';
    cb(mctx, 0.5);
    mctx.restore();
  }

  // Outer ornate borders
  drawGold((c, s) => {
    c.lineWidth = 7 * s;
    c.strokeRect(58 * s, 58 * s, (w - 116) * s, (h - 116) * s);

    c.lineWidth = 2 * s;
    c.strokeRect(74 * s, 74 * s, (w - 148) * s, (h - 148) * s);
    c.strokeRect(90 * s, 90 * s, (w - 180) * s, (h - 180) * s);

    // Ornate corners
    drawOrnateCorner(c, 92 * s, 92 * s, 1 * s, 1 * s);
    drawOrnateCorner(c, (w - 92) * s, 92 * s, -1 * s, 1 * s);
    drawOrnateCorner(c, 92 * s, (h - 92) * s, 1 * s, -1 * s);
    drawOrnateCorner(c, (w - 92) * s, (h - 92) * s, -1 * s, -1 * s);

    // Center Ornate Gilded Medallion (Matching Reference Tome)
    const cx = (w / 2) * s;
    const cy = 720 * s;
    const rx = 180 * s;
    const ry = 220 * s;

    // Outer decorative ring
    c.lineWidth = 4.5 * s;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();

    // Inner beveled ring
    c.lineWidth = 2.2 * s;
    c.beginPath();
    c.ellipse(cx, cy, rx - 16 * s, ry - 16 * s, 0, 0, Math.PI * 2);
    c.stroke();

    // Fine dotted bead ring
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 18) {
      const bx = cx + Math.cos(a) * (rx - 8 * s);
      const by = cy + Math.sin(a) * (ry - 8 * s);
      c.beginPath();
      c.arc(bx, by, 3 * s, 0, Math.PI * 2);
      c.fill();
    }

    // Medallion top crest
    c.beginPath();
    c.moveTo(cx - 45 * s, cy - ry + 6 * s);
    c.bezierCurveTo(cx - 22 * s, cy - ry - 38 * s, cx + 22 * s, cy - ry - 38 * s, cx + 45 * s, cy - ry + 6 * s);
    c.bezierCurveTo(cx + 18 * s, cy - ry - 12 * s, cx - 18 * s, cy - ry - 12 * s, cx - 45 * s, cy - ry + 6 * s);
    c.fill();

    // Medallion bottom crest
    c.beginPath();
    c.moveTo(cx - 45 * s, cy + ry - 6 * s);
    c.bezierCurveTo(cx - 22 * s, cy + ry + 38 * s, cx + 22 * s, cy + ry + 38 * s, cx + 45 * s, cy + ry - 6 * s);
    c.bezierCurveTo(cx + 18 * s, cy + ry + 12 * s, cx - 18 * s, cy + ry + 12 * s, cx - 45 * s, cy + ry - 6 * s);
    c.fill();

    // Medallion side rosettes
    c.beginPath();
    c.arc(cx - rx - 10 * s, cy, 6 * s, 0, Math.PI * 2);
    c.arc(cx + rx + 10 * s, cy, 6 * s, 0, Math.PI * 2);
    c.fill();

    // Title Lettering
    c.textAlign = 'center';
    c.font = `600 ${22 * s}px Cinzel, serif`;
    c.letterSpacing = `${12 * s}px`;
    c.fillText('CODEX · PRIMUS', (w / 2) * s, 260 * s);

    // Header divider
    c.lineWidth = 1.2 * s;
    c.beginPath();
    c.moveTo((w / 2 - 110) * s, 290 * s);
    c.lineTo((w / 2 + 110) * s, 290 * s);
    c.stroke();
    c.beginPath();
    c.arc((w / 2) * s, 290 * s, 4.5 * s, 0, Math.PI * 2);
    c.fill();

    // Main Title
    c.font = `700 ${88 * s}px "Cinzel Decorative", Cinzel, serif`;
    c.letterSpacing = `${8 * s}px`;
    c.fillText('AKARSHANA', (w / 2) * s, 600 * s);

    // Subtitle
    c.font = `italic 400 ${36 * s}px "IM Fell English", serif`;
    c.letterSpacing = `${3 * s}px`;
    c.fillText('the volume of making', (w / 2) * s, 675 * s);

    // Center divider cross
    c.lineWidth = 1.5 * s;
    c.beginPath();
    c.moveTo((w / 2) * s, 740 * s);
    c.lineTo((w / 2) * s, 860 * s);
    c.moveTo((w / 2 - 28) * s, 775 * s);
    c.lineTo((w / 2 + 28) * s, 775 * s);
    c.stroke();
    c.beginPath();
    c.arc((w / 2) * s, 775 * s, 4 * s, 0, Math.PI * 2);
    c.fill();

    // Bottom folios
    c.font = `600 ${18 * s}px Cinzel, serif`;
    c.letterSpacing = `${8 * s}px`;
    c.fillText('ANNO  MMXXVI', (w / 2) * s, 1260 * s);

    c.font = `500 ${15 * s}px Cinzel, serif`;
    c.letterSpacing = `${6 * s}px`;
    c.fillText('DESIGN  ·  CODE  ·  MOTION', (w / 2) * s, 1315 * s);
  });

  return {
    map: toTexture(colorCanvas),
    bumpMap: toTexture(bumpCanvas, { color: false }),
    roughnessMap: toTexture(roughCanvas, { color: false }),
    metalnessMap: toTexture(metalCanvas, { color: false }),
  };
}

export function makeLeatherMaps(seed = 44) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 1024, 1024);
  g.addColorStop(0, '#2b120e');
  g.addColorStop(0.5, '#1b0a08');
  g.addColorStop(1, '#0e0403');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);

  const rand = seeded(seed);
  for (let i = 0; i < 35000; i++) {
    const a = 0.05 + rand() * 0.15;
    ctx.fillStyle = rand() > 0.5 ? `rgba(160, 95, 50, ${a})` : `rgba(0, 0, 0, ${a})`;
    ctx.fillRect(rand() * 1024, rand() * 1024, rand() * 2 + 0.5, rand() * 2 + 0.5);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 28000; i++) {
    const v = rand() > 0.5 ? 255 : 0;
    bctx.fillStyle = `rgba(${v},${v},${v},${0.06 + rand() * 0.1})`;
    bctx.fillRect(rand() * 1024, rand() * 1024, 2, 2);
  }

  return {
    map: toTexture(canvas, { wrap: true }),
    bumpMap: toTexture(bumpCanvas, { color: false, wrap: true }),
  };
}

// -------------------------------------------------------------
// GILDED PAGE EDGE TEXTURE
// -------------------------------------------------------------
export function makePageEdgeTexture(axis = 'x') {
  const w = axis === 'x' ? 256 : 1024;
  const h = axis === 'x' ? 1440 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Gilded golden ivory tone
  const g = axis === 'x' ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#caa25b');
  g.addColorStop(0.3, '#f2dca0');
  g.addColorStop(0.7, '#deb768');
  g.addColorStop(1, '#9b7634');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(82);
  const lines = axis === 'x' ? 320 : 260;
  for (let i = 0; i < lines; i++) {
    const t = i / lines;
    const a = 0.12 + rand() * 0.28;
    ctx.fillStyle = rand() > 0.5 ? `rgba(60, 40, 16, ${a})` : `rgba(255, 245, 210, ${a * 0.8})`;
    if (axis === 'x') {
      ctx.fillRect(0, t * h, w, 1 + (rand() > 0.8 ? 1 : 0));
    } else {
      ctx.fillRect(t * w, 0, 1 + (rand() > 0.8 ? 1 : 0), h);
    }
  }

  return toTexture(canvas);
}

// -------------------------------------------------------------
// MARBLED ENDPAPERS (Ebru Hand-Marbled)
// -------------------------------------------------------------
export function makeEndpaperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Cream base
  ctx.fillStyle = '#ebdcc0';
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(991);
  // Swirling veins of oxblood, charcoal, and gold
  const colors = [
    'rgba(110, 24, 28, 0.22)',
    'rgba(75, 16, 20, 0.28)',
    'rgba(18, 12, 10, 0.25)',
    'rgba(196, 156, 76, 0.24)',
    'rgba(145, 110, 48, 0.18)',
  ];

  for (let i = 0; i < 65; i++) {
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 14 + rand() * 45;
    ctx.beginPath();
    let cx = rand() * w;
    let cy = rand() * h;
    ctx.moveTo(cx, cy);
    for (let seg = 0; seg < 4; seg++) {
      const nx = rand() * w;
      const ny = rand() * h;
      ctx.bezierCurveTo(cx + (rand() - 0.5) * 300, cy + (rand() - 0.5) * 300, nx, ny, nx, ny);
      cx = nx;
      cy = ny;
    }
    ctx.stroke();
  }

  // Antique border
  ctx.strokeStyle = 'rgba(110, 30, 32, 0.45)';
  ctx.lineWidth = 12;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  return toTexture(canvas);
}

// -------------------------------------------------------------
// HIGH-RES PARCHMENT SPREADS (0 to 4)
// -------------------------------------------------------------
function makeParchmentBase(ctx, w, h, seed = 50) {
  // Rich aged parchment gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f8f1e0');
  grad.addColorStop(0.3, '#f2e7cd');
  grad.addColorStop(0.7, '#ebe0be');
  grad.addColorStop(1, '#dfcfab');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const rand = seeded(seed);
  // Paper grain fibers
  for (let i = 0; i < 28000; i++) {
    const alpha = rand() * 0.06;
    ctx.fillStyle = rand() > 0.5 ? `rgba(90, 60, 25, ${alpha})` : `rgba(255, 255, 255, ${alpha * 0.8})`;
    ctx.fillRect(rand() * w, rand() * h, rand() * 2 + 0.6, rand() * 1.5 + 0.6);
  }

  // Aged deckled edges vignette
  const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.3, w * 0.5, h * 0.5, w * 0.72);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(0.75, 'rgba(130, 85, 40, 0.08)');
  edgeGrad.addColorStop(1, 'rgba(90, 55, 20, 0.32)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  // Outer framing line
  ctx.strokeStyle = 'rgba(115, 80, 42, 0.38)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, w - 96, h - 96);
  ctx.strokeStyle = 'rgba(115, 80, 42, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(58, 58, w - 116, h - 116);
}

function drawIlluminatedDropCap(ctx, letter, x, y, size = 80) {
  ctx.save();
  // Gold gilded background box
  ctx.fillStyle = '#eedca5';
  ctx.fillRect(x, y - size * 0.78, size, size);
  ctx.strokeStyle = '#9e7a3d';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y - size * 0.78, size, size);

  // Tiny filigree in corner of drop cap
  ctx.fillStyle = '#b78943';
  ctx.fillRect(x + 4, y - size * 0.78 + 4, 6, 6);
  ctx.fillRect(x + size - 10, y - size * 0.78 + 4, 6, 6);
  ctx.fillRect(x + 4, y + size * 0.22 - 10, 6, 6);
  ctx.fillRect(x + size - 10, y + size * 0.22 - 10, 6, 6);

  ctx.fillStyle = '#2a170d';
  ctx.font = `700 ${size * 0.88}px "Cinzel Decorative", Cinzel, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(letter, x + size * 0.5, y);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line, x, curY);
      line = words[n] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, curY);
  return curY + lineHeight;
}

// Generate double page spread (Left = Verso, Right = Recto)
export function makeSpreadTexture(spreadIndex) {
  const w = 1024;
  const h = 1440;

  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = w;
  leftCanvas.height = h;
  const lctx = leftCanvas.getContext('2d');

  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = w;
  rightCanvas.height = h;
  const rctx = rightCanvas.getContext('2d');

  makeParchmentBase(lctx, w, h, 100 + spreadIndex * 2);
  makeParchmentBase(rctx, w, h, 101 + spreadIndex * 2);

  // Gutter shadow (left page has shadow on right edge; right page has shadow on left edge)
  const lGutter = lctx.createLinearGradient(w - 70, 0, w, 0);
  lGutter.addColorStop(0, 'rgba(0,0,0,0)');
  lGutter.addColorStop(1, 'rgba(40, 20, 8, 0.35)');
  lctx.fillStyle = lGutter;
  lctx.fillRect(w - 70, 0, 70, h);

  const rGutter = rctx.createLinearGradient(0, 0, 70, 0);
  rGutter.addColorStop(0, 'rgba(40, 20, 8, 0.35)');
  rGutter.addColorStop(1, 'rgba(0,0,0,0)');
  rctx.fillStyle = rGutter;
  rctx.fillRect(0, 0, 70, h);

  // Common Header & Folio Setup
  function setHeaders(lFolio, rFolio, headerTitle) {
    lctx.fillStyle = '#7a5a32';
    lctx.font = '600 16px Cinzel, serif';
    lctx.textAlign = 'left';
    lctx.letterSpacing = '4px';
    lctx.fillText(lFolio, 80, h - 70);
    lctx.textAlign = 'center';
    lctx.fillText('CODEX PRIMUS', w / 2, 95);

    rctx.fillStyle = '#7a5a32';
    rctx.font = '600 16px Cinzel, serif';
    rctx.textAlign = 'right';
    rctx.letterSpacing = '4px';
    rctx.fillText(rFolio, w - 80, h - 70);
    rctx.textAlign = 'center';
    rctx.fillText(headerTitle, w / 2, 95);

    // Header divider
    lctx.strokeStyle = 'rgba(122, 90, 50, 0.25)';
    lctx.lineWidth = 1;
    lctx.beginPath();
    lctx.moveTo(120, 115);
    lctx.lineTo(w - 120, 115);
    lctx.stroke();

    rctx.strokeStyle = 'rgba(122, 90, 50, 0.25)';
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.moveTo(120, 115);
    rctx.lineTo(w - 120, 115);
    rctx.stroke();
  }

  // -------------------------------------------------------------
  // SPREAD 0: Frontispiece & Table of Contents
  // -------------------------------------------------------------
  if (spreadIndex === 0) {
    setHeaders('FOLIO · 01', 'FOLIO · 02', 'TABULA CAPITULORUM');

    // Verso: Frontispiece Arch & Monogram
    lctx.strokeStyle = 'rgba(158, 122, 61, 0.7)';
    lctx.lineWidth = 2;
    drawGothicArch(lctx, w / 2, 580, 480, 680);

    lctx.fillStyle = '#9e7a3d';
    lctx.font = '500 18px Cinzel, serif';
    lctx.textAlign = 'center';
    lctx.letterSpacing = '8px';
    lctx.fillText('INCIPIT CODEX', w / 2, 340);

    lctx.fillStyle = '#22140c';
    lctx.font = '700 82px "Cinzel Decorative", Cinzel, serif';
    lctx.letterSpacing = '4px';
    lctx.fillText('A', w / 2, 470);

    lctx.font = '600 32px Cinzel, serif';
    lctx.letterSpacing = '6px';
    lctx.fillText('AKARSHANA', w / 2, 570);

    lctx.fillStyle = '#654826';
    lctx.font = 'italic 24px "IM Fell English", Georgia, serif';
    lctx.letterSpacing = '1px';
    lctx.fillText('Volume of Making', w / 2, 630);

    lctx.fillStyle = '#3a2516';
    lctx.font = '400 21px "Cormorant Garamond", Georgia, serif';
    const quote = '“In the dark, a rite begins. A volume wrought in light, code, and quiet obsession.”';
    wrapText(lctx, quote, 200, 750, w - 400, 34);

    lctx.fillStyle = '#8b6935';
    lctx.font = '500 15px Cinzel, serif';
    lctx.letterSpacing = '6px';
    lctx.fillText('ANNO MMXXVI · PRIMA EDITIO', w / 2, 890);

    // Recto: Table of Contents
    rctx.fillStyle = '#8b6935';
    rctx.font = '600 18px Cinzel, serif';
    rctx.textAlign = 'center';
    rctx.letterSpacing = '8px';
    rctx.fillText('CODEX PRIMUS', w / 2, 190);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 48px "Cinzel Decorative", Cinzel, serif';
    rctx.letterSpacing = '3px';
    rctx.fillText('TABULA', w / 2, 260);

    rctx.font = 'italic 400 36px "IM Fell English", Georgia, serif';
    rctx.fillStyle = '#8b6935';
    rctx.fillText('Capitulorum', w / 2, 315);

    // Divider
    rctx.strokeStyle = 'rgba(139, 105, 53, 0.4)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(220, 350);
    rctx.lineTo(w - 220, 350);
    rctx.stroke();

    const chaptersList = [
      { num: 'I', title: 'The Author', sub: 'About the Maker · Biography & Discipline', fol: 'Fol. 03' },
      { num: 'II', title: 'The Atelier', sub: 'Selected Works · Lumen, Forma & Fable', fol: 'Fol. 11' },
      { num: 'III', title: 'Unfinished Pages', sub: 'In Progress · The Clockwork Codex & Night Oratory', fol: 'Fol. 19' },
      { num: 'IV', title: 'What Follows', sub: 'Coming Chapters · Future Visions & Correspondence', fol: 'Fol. 27' },
    ];

    chaptersList.forEach((ch, idx) => {
      const cy = 450 + idx * 160;

      // Clickable card background in TOC
      rctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
      rctx.strokeStyle = 'rgba(158, 122, 61, 0.2)';
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.roundRect(110, cy - 35, w - 220, 115, 6);
      rctx.fill();
      rctx.stroke();

      // Roman numeral
      rctx.fillStyle = '#8b6935';
      rctx.font = '700 30px Cinzel, serif';
      rctx.textAlign = 'left';
      rctx.fillText(ch.num, 140, cy + 20);

      // Chapter title
      rctx.fillStyle = '#1c1008';
      rctx.font = '600 24px Cinzel, serif';
      rctx.letterSpacing = '2px';
      rctx.fillText(ch.title, 205, cy);

      // Subtitle
      rctx.fillStyle = '#5c4024';
      rctx.font = 'italic 18px "Cormorant Garamond", Georgia, serif';
      rctx.fillText(ch.sub, 205, cy + 30);

      // Folio
      rctx.fillStyle = '#8b6935';
      rctx.font = '600 16px Cinzel, serif';
      rctx.textAlign = 'right';
      rctx.fillText(ch.fol, w - 145, cy + 20);
    });

    rctx.fillStyle = '#7a5a32';
    rctx.font = 'italic 17px "IM Fell English", Georgia, serif';
    rctx.textAlign = 'center';
    rctx.fillText('Touch any chapter above or turn the page to begin reading.', w / 2, 1190);
  }

  // -------------------------------------------------------------
  // SPREAD 1: Chapter I — About the Maker
  // -------------------------------------------------------------
  else if (spreadIndex === 1) {
    setHeaders('FOLIO · 03', 'FOLIO · 04', 'CAPITULUM I · THE AUTHOR');

    // Verso: Reliquary Portrait Frame & Seals
    lctx.strokeStyle = 'rgba(158, 122, 61, 0.5)';
    lctx.lineWidth = 2;
    lctx.strokeRect(140, 200, w - 280, 480);
    lctx.strokeRect(155, 215, w - 310, 450);

    // Gold medallion
    lctx.fillStyle = '#eedca5';
    lctx.beginPath();
    lctx.arc(w / 2, 380, 85, 0, Math.PI * 2);
    lctx.fill();
    lctx.strokeStyle = '#9e7a3d';
    lctx.lineWidth = 3;
    lctx.stroke();

    lctx.fillStyle = '#1c1008';
    lctx.font = '700 84px "Cinzel Decorative", Cinzel, serif';
    lctx.textAlign = 'center';
    lctx.fillText('A', w / 2, 410);

    lctx.fillStyle = '#1c1008';
    lctx.font = '700 32px Cinzel, serif';
    lctx.letterSpacing = '6px';
    lctx.fillText('AKARSHANA', w / 2, 530);

    lctx.fillStyle = '#6e4f2b';
    lctx.font = 'italic 20px "IM Fell English", Georgia, serif';
    lctx.fillText(about.epithet, w / 2, 580);

    // Wax seals / Traits
    lctx.fillStyle = '#1c1008';
    lctx.font = '600 20px Cinzel, serif';
    lctx.letterSpacing = '3px';
    lctx.fillText('CORE DISCIPLINES', w / 2, 770);

    const traits = ['Motion Direction', 'Interactive 3D Craft', 'Editorial Typography', 'Front-End Engineering'];
    traits.forEach((trait, i) => {
      const ty = 830 + i * 65;
      lctx.fillStyle = 'rgba(158, 122, 61, 0.08)';
      lctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
      lctx.beginPath();
      lctx.roundRect(160, ty - 25, w - 320, 48, 24);
      lctx.fill();
      lctx.stroke();

      lctx.fillStyle = '#8b6935';
      lctx.beginPath();
      lctx.arc(195, ty, 6, 0, Math.PI * 2);
      lctx.fill();

      lctx.fillStyle = '#22140c';
      lctx.font = '600 18px Cinzel, serif';
      lctx.textAlign = 'left';
      lctx.fillText(trait, 225, ty + 6);
    });

    // Recto: Chapter Text
    rctx.fillStyle = '#8b6935';
    rctx.font = '600 16px Cinzel, serif';
    rctx.textAlign = 'left';
    rctx.letterSpacing = '5px';
    rctx.fillText('CHAPTER I · THE MAKER', 130, 200);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 48px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText('About the Author', 130, 260);

    rctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(130, 285);
    rctx.lineTo(w - 130, 285);
    rctx.stroke();

    // Illuminated drop cap
    drawIlluminatedDropCap(rctx, 'I', 130, 410, 84);

    rctx.fillStyle = '#1c1008';
    rctx.font = '600 23px "Cormorant Garamond", Georgia, serif';
    rctx.textAlign = 'left';
    const firstLine = ' build digital objects that feel as if they were bound by a master bookbinder: deliberate, tactile, and a little haunted by beauty.';
    wrapText(rctx, firstLine, 230, 360, w - 360, 36);

    let cy = 470;
    about.body.forEach((para) => {
      rctx.fillStyle = '#3a2516';
      rctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
      cy = wrapText(rctx, para, 130, cy, w - 260, 35) + 24;
    });

    // Quote box
    rctx.fillStyle = 'rgba(158, 122, 61, 0.08)';
    rctx.strokeStyle = 'rgba(158, 122, 61, 0.3)';
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.roundRect(130, cy, w - 260, 140, 8);
    rctx.fill();
    rctx.stroke();

    rctx.fillStyle = '#22140c';
    rctx.font = 'italic 21px "IM Fell English", Georgia, serif';
    wrapText(
      rctx,
      '“I care about ornament that earns its keep, type that has a pulse, and 3D that serves story rather than spectacle.”',
      160,
      cy + 45,
      w - 320,
      32,
    );
  }

  // -------------------------------------------------------------
  // SPREAD 2: Chapter II — Selected Works (The Atelier)
  // -------------------------------------------------------------
  else if (spreadIndex === 2) {
    setHeaders('FOLIO · 11', 'FOLIO · 12', 'CAPITULUM II · SELECTED WORKS');

    // Verso: Works I & II
    lctx.fillStyle = '#8b6935';
    lctx.font = '600 16px Cinzel, serif';
    lctx.textAlign = 'left';
    lctx.letterSpacing = '5px';
    lctx.fillText('CHAPTER II · THE ATELIER', 130, 200);

    lctx.fillStyle = '#1c1008';
    lctx.font = '700 46px "Cinzel Decorative", Cinzel, serif';
    lctx.fillText('Selected Works', 130, 260);

    lctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    lctx.lineWidth = 1.5;
    lctx.beginPath();
    lctx.moveTo(130, 285);
    lctx.lineTo(w - 130, 285);
    lctx.stroke();

    const p1 = projects[0];
    const p2 = projects[1];

    [p1, p2].forEach((p, idx) => {
      const py = 350 + idx * 370;

      // Project card container
      lctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
      lctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
      lctx.beginPath();
      lctx.roundRect(130, py, w - 260, 310, 8);
      lctx.fill();
      lctx.stroke();

      lctx.fillStyle = '#8b6935';
      lctx.font = '700 32px Cinzel, serif';
      lctx.fillText(`PIECE ${p.number}`, 165, py + 50);

      lctx.fillStyle = '#1c1008';
      lctx.font = '700 34px "Cinzel Decorative", Cinzel, serif';
      lctx.fillText(p.name, 165, py + 105);

      lctx.fillStyle = '#7a5a32';
      lctx.font = '600 16px Cinzel, serif';
      lctx.letterSpacing = '3px';
      lctx.fillText(`${p.year}  ·  ${p.category}`, 165, py + 145);

      lctx.fillStyle = '#3a2516';
      lctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
      wrapText(lctx, p.note, 165, py + 200, w - 330, 34);
    });

    // Recto: Work III & Atelier Philosophy
    rctx.fillStyle = '#8b6935';
    rctx.font = '600 16px Cinzel, serif';
    rctx.textAlign = 'left';
    rctx.letterSpacing = '5px';
    rctx.fillText('CONTINUED · THE ATELIER', 130, 200);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 46px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText('Living Artefacts', 130, 260);

    rctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(130, 285);
    rctx.lineTo(w - 130, 285);
    rctx.stroke();

    const p3 = projects[2];
    const py = 350;

    rctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
    rctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
    rctx.beginPath();
    rctx.roundRect(130, py, w - 260, 310, 8);
    rctx.fill();
    rctx.stroke();

    rctx.fillStyle = '#8b6935';
    rctx.font = '700 32px Cinzel, serif';
    rctx.fillText(`PIECE ${p3.number}`, 165, py + 50);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 34px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText(p3.name, 165, py + 105);

    rctx.fillStyle = '#7a5a32';
    rctx.font = '600 16px Cinzel, serif';
    rctx.letterSpacing = '3px';
    rctx.fillText(`${p3.year}  ·  ${p3.category}`, 165, py + 145);

    rctx.fillStyle = '#3a2516';
    rctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
    wrapText(rctx, p3.note, 165, py + 200, w - 330, 34);

    // Philosophy essay
    rctx.fillStyle = '#1c1008';
    rctx.font = '600 24px Cinzel, serif';
    rctx.letterSpacing = '2px';
    rctx.fillText('THE DOCTRINE OF THE VESSEL', 130, 740);

    rctx.fillStyle = '#3a2516';
    rctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
    const phil = '“Every interface is a sanctuary of attention. We do not merely construct layouts or assemble code; we fashion spaces where the reader may linger in contemplation and reverence.”';
    wrapText(rctx, phil, 130, 800, w - 260, 36);

    rctx.fillStyle = '#8b6935';
    rctx.font = 'italic 19px "IM Fell English", Georgia, serif';
    rctx.fillText('— The Atelier Handbook, Fol. IV', 130, 970);
  }

  // -------------------------------------------------------------
  // SPREAD 3: Chapter III — In Progress (The Unfinished Page)
  // -------------------------------------------------------------
  else if (spreadIndex === 3) {
    setHeaders('FOLIO · 19', 'FOLIO · 20', 'CAPITULUM III · IN PROGRESS');

    // Verso: Ongoing 1 & 2
    lctx.fillStyle = '#8b6935';
    lctx.font = '600 16px Cinzel, serif';
    lctx.textAlign = 'left';
    lctx.letterSpacing = '5px';
    lctx.fillText('CHAPTER III · WORKS IN PROGRESS', 130, 200);

    lctx.fillStyle = '#1c1008';
    lctx.font = '700 46px "Cinzel Decorative", Cinzel, serif';
    lctx.fillText('Unfinished Pages', 130, 260);

    lctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    lctx.lineWidth = 1.5;
    lctx.beginPath();
    lctx.moveTo(130, 285);
    lctx.lineTo(w - 130, 285);
    lctx.stroke();

    [ongoing[0], ongoing[1]].forEach((item, idx) => {
      const oy = 350 + idx * 370;

      lctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
      lctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
      lctx.beginPath();
      lctx.roundRect(130, oy, w - 260, 310, 8);
      lctx.fill();
      lctx.stroke();

      // Wax stamp tag
      lctx.fillStyle = '#6b1c22';
      lctx.beginPath();
      lctx.arc(170, oy + 50, 18, 0, Math.PI * 2);
      lctx.fill();

      lctx.fillStyle = '#eedca5';
      lctx.font = '700 16px Cinzel, serif';
      lctx.textAlign = 'center';
      lctx.fillText('★', 170, oy + 56);

      lctx.fillStyle = '#6b1c22';
      lctx.font = 'italic 19px "IM Fell English", Georgia, serif';
      lctx.textAlign = 'left';
      lctx.fillText(item.status, 205, oy + 56);

      lctx.fillStyle = '#1c1008';
      lctx.font = '700 32px "Cinzel Decorative", Cinzel, serif';
      lctx.fillText(item.title, 155, oy + 120);

      lctx.fillStyle = '#3a2516';
      lctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
      wrapText(lctx, item.detail, 155, oy + 175, w - 310, 34);
    });

    // Recto: Ongoing 3 & Working Laboratory
    rctx.fillStyle = '#8b6935';
    rctx.font = '600 16px Cinzel, serif';
    rctx.textAlign = 'left';
    rctx.letterSpacing = '5px';
    rctx.fillText('CHAPTER III · CONTINUED', 130, 200);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 46px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText('The Reliquary', 130, 260);

    rctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(130, 285);
    rctx.lineTo(w - 130, 285);
    rctx.stroke();

    const item3 = ongoing[2];
    const oy = 350;

    rctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
    rctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
    rctx.beginPath();
    rctx.roundRect(130, oy, w - 260, 310, 8);
    rctx.fill();
    rctx.stroke();

    rctx.fillStyle = '#6b1c22';
    rctx.beginPath();
    rctx.arc(170, oy + 50, 18, 0, Math.PI * 2);
    rctx.fill();

    rctx.fillStyle = '#eedca5';
    rctx.font = '700 16px Cinzel, serif';
    rctx.textAlign = 'center';
    rctx.fillText('★', 170, oy + 56);

    rctx.fillStyle = '#6b1c22';
    rctx.font = 'italic 19px "IM Fell English", Georgia, serif';
    rctx.textAlign = 'left';
    rctx.fillText(item3.status, 205, oy + 56);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 32px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText(item3.title, 155, oy + 120);

    rctx.fillStyle = '#3a2516';
    rctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
    wrapText(rctx, item3.detail, 155, oy + 175, w - 310, 34);

    // Wax seal engraving illustration
    rctx.fillStyle = '#1c1008';
    rctx.font = '600 24px Cinzel, serif';
    rctx.letterSpacing = '2px';
    rctx.fillText('ARS LONGA, VITA BREVIS', 130, 740);

    rctx.fillStyle = '#3a2516';
    rctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
    const note = '“What lies unfinished on the writing table is not abandoned, but steeping in darkness until the proper light finds it.”';
    wrapText(rctx, note, 130, 800, w - 260, 36);
  }

  // -------------------------------------------------------------
  // SPREAD 4: Chapter IV — What Follows & Colophon
  // -------------------------------------------------------------
  else if (spreadIndex === 4) {
    setHeaders('FOLIO · 27', 'FOLIO · 28', 'CAPITULUM IV · WHAT FOLLOWS');

    // Verso: Omens & Future Vision
    lctx.fillStyle = '#8b6935';
    lctx.font = '600 16px Cinzel, serif';
    lctx.textAlign = 'left';
    lctx.letterSpacing = '5px';
    lctx.fillText('CHAPTER IV · WHAT FOLLOWS', 130, 200);

    lctx.fillStyle = '#1c1008';
    lctx.font = '700 46px "Cinzel Decorative", Cinzel, serif';
    lctx.fillText('The Coming Works', 130, 260);

    lctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    lctx.lineWidth = 1.5;
    lctx.beginPath();
    lctx.moveTo(130, 285);
    lctx.lineTo(w - 130, 285);
    lctx.stroke();

    lctx.fillStyle = '#1c1008';
    lctx.font = 'italic 25px "IM Fell English", Georgia, serif';
    wrapText(lctx, `“${future.vow}”`, 130, 350, w - 260, 38);

    future.omens.forEach((omen, idx) => {
      const my = 510 + idx * 160;

      lctx.fillStyle = 'rgba(158, 122, 61, 0.06)';
      lctx.strokeStyle = 'rgba(158, 122, 61, 0.25)';
      lctx.beginPath();
      lctx.roundRect(130, my, w - 260, 120, 8);
      lctx.fill();
      lctx.stroke();

      lctx.fillStyle = '#8b6935';
      lctx.font = '700 20px Cinzel, serif';
      lctx.letterSpacing = '2px';
      lctx.fillText(`✦  ${omen.title}`, 160, my + 45);

      lctx.fillStyle = '#3a2516';
      lctx.font = '400 20px "Cormorant Garamond", Georgia, serif';
      wrapText(lctx, omen.line, 160, my + 82, w - 320, 28);
    });

    // Recto: Colophon & Correspondence
    rctx.fillStyle = '#8b6935';
    rctx.font = '600 16px Cinzel, serif';
    rctx.textAlign = 'center';
    rctx.letterSpacing = '6px';
    rctx.fillText('COLOPHON & CORRESPONDENCE', w / 2, 210);

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 48px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText('Send Word', w / 2, 275);

    rctx.strokeStyle = 'rgba(139, 105, 53, 0.35)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.moveTo(200, 305);
    rctx.lineTo(w - 200, 305);
    rctx.stroke();

    rctx.fillStyle = '#3a2516';
    rctx.font = '400 23px "Cormorant Garamond", Georgia, serif';
    const call = 'Whether for commissions, collaborative expeditions, or quiet counsel on interfaces of high craft: the atelier door remains open.';
    wrapText(rctx, call, 160, 375, w - 320, 36);

    // Correspondence link box
    rctx.fillStyle = '#eedca5';
    rctx.strokeStyle = '#9e7a3d';
    rctx.lineWidth = 2;
    rctx.beginPath();
    rctx.roundRect(160, 520, w - 320, 90, 8);
    rctx.fill();
    rctx.stroke();

    rctx.fillStyle = '#1c1008';
    rctx.font = '700 22px Cinzel, serif';
    rctx.letterSpacing = '3px';
    rctx.fillText('hello@akarshana.design', w / 2, 574);

    // Seal of the Maker
    rctx.strokeStyle = 'rgba(139, 105, 53, 0.5)';
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.arc(w / 2, 780, 75, 0, Math.PI * 2);
    rctx.stroke();

    rctx.fillStyle = '#8b6935';
    rctx.font = '700 68px "Cinzel Decorative", Cinzel, serif';
    rctx.fillText('A', w / 2, 805);

    rctx.fillStyle = '#5c4024';
    rctx.font = '500 16px Cinzel, serif';
    rctx.letterSpacing = '4px';
    rctx.fillText('BOUND IN CODE & LIGHT', w / 2, 910);
    rctx.fillText('ANNO MMXXVI · VOLUME I', w / 2, 940);
  }

  return {
    leftMap: toTexture(leftCanvas),
    rightMap: toTexture(rightCanvas),
  };
}

// -------------------------------------------------------------
// HEADBAND & RIBBON
// -------------------------------------------------------------
export function makeHeadbandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 32; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#6b1c22' : '#d4b56a';
    ctx.fillRect(i * 8, 0, 8, 32);
  }
  return toTexture(canvas, { wrap: true });
}

export function makeRibbonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#58141a';
  ctx.fillRect(0, 0, 64, 512);

  const rand = seeded(71);
  for (let y = 0; y < 512; y += 2) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(160, 40, 50, 0.4)' : 'rgba(30, 8, 10, 0.4)';
    ctx.fillRect(0, y, 64, 1);
  }
  return toTexture(canvas, { wrap: true });
}

export function makeBeamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Vertical gradient from bright top to soft bottom
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.65)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.3)');
  grad.addColorStop(0.85, 'rgba(255, 255, 255, 0.1)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);

  // Soft horizontal feathering on edges
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
  hGrad.addColorStop(0.25, 'rgba(0, 0, 0, 0)');
  hGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  hGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 512);

  return toTexture(canvas, { color: true, wrap: false });
}

export function makePageTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Antique parchment tone
  ctx.fillStyle = '#f2ebd9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle paper grain
  const rand = seeded(89);
  for (let i = 0; i < 16000; i++) {
    const v = rand() > 0.5 ? 255 : 210;
    ctx.fillStyle = `rgba(${v}, ${v - 18}, ${v - 48}, 0.04)`;
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }

  // Subtle aged vignette along paper borders
  const g = ctx.createRadialGradient(256, 256, 170, 256, 256, 256);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(120, 85, 45, 0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  return toTexture(canvas, { color: true });
}

