// Procedural canvas textures: no image files, so the page stays light and self-contained.
import * as THREE from 'three';

function canvas(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, { repeat = [1, 1], srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// small seeded RNG so the room looks the same on every load
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Grainy noise used for plaster and the floor.
export function noiseTex(base, amp = 10, size = 256, repeat = [1, 1], seed = 3) {
  const [c, g] = canvas(size); const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size); const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - .5) * amp;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  // soft blotches (trowel marks)
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${.012 + r() * .02})`;
    g.beginPath(); g.ellipse(r() * size, r() * size, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 7); g.fill();
  }
  return tex(c, { repeat });
}

// Walnut grain.
export function woodTex(base = '#5a3a26', size = 256, repeat = [1, 1]) {
  const [c, g] = canvas(size); const r = rng(11);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const k = Math.sin(y * .21 + Math.sin(y * .05) * 3) * .5 + .5;
    g.fillStyle = `rgba(0,0,0,${k * .09 + r() * .03})`;
    g.fillRect(0, y, size, 1);
  }
  for (let k = 0; k < 18; k++) {
    g.strokeStyle = `rgba(255,220,180,${.03 + r() * .04})`; g.lineWidth = .6 + r();
    g.beginPath(); const y = r() * size; g.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) g.lineTo(x, y + Math.sin(x * .03 + k) * 3);
    g.stroke();
  }
  return tex(c, { repeat });
}

// Light laminate floor with planks (matches the beige floor in the scan).
export function floorTex(size = 1024) {
  const [c, g] = canvas(size); const r = rng(5);
  g.fillStyle = '#cfc8bc'; g.fillRect(0, 0, size, size);
  const pw = size / 6;
  for (let i = 0; i < 6; i++) {
    let y = -r() * 300;
    while (y < size) {
      const len = 260 + r() * 420; const shade = (r() - .5) * 14;
      g.fillStyle = `rgb(${207 + shade},${200 + shade},${188 + shade})`;
      g.fillRect(i * pw + 1, y + 1, pw - 2, len - 2);
      for (let s = 0; s < 14; s++) {
        g.strokeStyle = `rgba(90,70,50,${.025 + r() * .03})`; g.lineWidth = 1;
        const x = i * pw + 4 + r() * (pw - 8);
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 4, y + len * .3, x - 4, y + len * .6, x + 2, y + len); g.stroke();
      }
      g.fillStyle = 'rgba(60,50,40,.18)'; g.fillRect(i * pw, y, pw, 1.5);
      y += len;
    }
    g.fillStyle = 'rgba(60,50,40,.16)'; g.fillRect(i * pw, 0, 1.5, size);
  }
  return tex(c);
}

// Charcoal rug with thin off-white lines (the look of the rug in the reference).
export function rugTex(w = 512, h = 768) {
  const [c, g] = canvas(w, h); const r = rng(9);
  g.fillStyle = '#1b1b1c'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(225,222,214,.85)'; g.lineWidth = 3;
  g.strokeRect(26, 26, w - 52, h - 52);
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(26, h * .72); g.lineTo(w - 26, h * .72); g.stroke();
  g.beginPath(); g.moveTo(w * .62, 26); g.lineTo(w * .62, h * .72); g.stroke();
  g.beginPath(); g.moveTo(26, h * .78); g.lineTo(w * .62, h * .78); g.stroke();
  return tex(c);
}

// Soft fabric weave for bedding and the chair.
export function fabricTex(base, size = 128, repeat = [4, 4]) {
  const [c, g] = canvas(size); const r = rng(21);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) { g.fillStyle = `rgba(0,0,0,${.03 + r() * .03})`; g.fillRect(0, y, size, 1); }
  for (let x = 0; x < size; x += 2) { g.fillStyle = `rgba(255,255,255,${.02 + r() * .02})`; g.fillRect(x, 0, 1, size); }
  return tex(c, { repeat });
}

// Fur strand mask: random specks used by the fur shells (alpha test cuts the rest).
export function furTex(size = 256) {
  const [c, g] = canvas(size); const r = rng(33);
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size); const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = r() ** 1.6 * 255;
    d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, { repeat: [6, 6], srgb: false });
}
export function bumpTex(size = 256) { return furTex(size); }

// An original abstract print for the wall (pen-and-ink lines, not a copy of any artwork).
export function printTex(w = 512, h = 360) {
  const [c, g] = canvas(w, h); const r = rng(4);
  g.fillStyle = '#ece9e2'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1a1a1a';
  for (let k = 0; k < 9; k++) {
    g.lineWidth = 1 + r() * 2.5; g.beginPath();
    let x = 40, y = 60 + k * 30 + r() * 20; g.moveTo(x, y);
    while (x < w - 40) { x += 20 + r() * 30; y += (r() - .5) * 40; g.lineTo(x, Math.max(30, Math.min(h - 30, y))); }
    g.stroke();
  }
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(w * .7, h * .32, 34, 0, 7); g.fill();
  g.fillStyle = '#ece9e2'; g.beginPath(); g.arc(w * .7 + 12, h * .32 - 8, 30, 0, 7); g.fill();
  return tex(c, { repeat: [1, 1] });
}

// Laptop screen content (a code editor / notes look).
export function screenTex(w = 256, h = 160) {
  const [c, g] = canvas(w, h); const r = rng(8);
  g.fillStyle = '#16181c'; g.fillRect(0, 0, w, h);
  for (let y = 14; y < h - 6; y += 9) {
    let x = 12 + Math.floor(r() * 3) * 10;
    while (x < w - 30 && r() > .12) {
      const l = 8 + r() * 40;
      g.fillStyle = ['#8ab4f8', '#c9c9c9', '#e6b673', '#9ad19a', '#6a6f78'][Math.floor(r() * 5)];
      g.globalAlpha = .75; g.fillRect(x, y, l, 3); x += l + 6;
    }
  }
  g.globalAlpha = 1;
  return tex(c);
}

// Book spines for shelves.
export const SPINES = ['#2b2b2b', '#d8d3c8', '#6b5a48', '#8b8a84', '#b9a989', '#3d4a52', '#e9e6df', '#4f4038', '#a64b3c', '#7a8c78'];

// Radial "contact shadow" blob texture, used under furniture and the whole model.
export function blobTex(size = 128) {
  const [c, g] = canvas(size);
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(.5, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); return t;
}

// Soft rectangular blob (for long furniture: bed, desk, shelving).
export function rectBlobTex(size = 128) {
  const [c, g] = canvas(size);
  g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.fillRect(22, 22, size - 44, size - 44);
  return new THREE.CanvasTexture(c);
}

// Window backdrop: winter trees and a far roofline, drawn in black on transparent.
export function outsideTex(w = 1024, h = 768) {
  const [c, g] = canvas(w, h); const r = rng(17);
  g.clearRect(0, 0, w, h);
  // roofline of the building across the street
  g.fillStyle = 'rgba(40,40,44,.55)';
  g.beginPath(); g.moveTo(0, h);
  let x = 0; while (x < w) { const bw = 80 + r() * 160; const bh = h * (.28 + r() * .2); g.lineTo(x, h - bh); g.lineTo(x + bw, h - bh); x += bw; }
  g.lineTo(w, h); g.fill();
  // windows of the far building
  g.fillStyle = 'rgba(255,214,150,.0)';
  // bare trees
  function branch(x, y, len, ang, wd, depth) {
    if (depth === 0 || len < 4) return;
    const x2 = x + Math.cos(ang) * len, y2 = y - Math.sin(ang) * len;
    g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    const n = 2 + (r() > .6 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x2, y2, len * (.66 + r() * .15), ang + (r() - .5) * 1.1, wd * .68, depth - 1);
  }
  g.strokeStyle = 'rgba(18,18,20,.92)'; g.lineCap = 'round';
  branch(w * .3, h, h * .34, Math.PI / 2 + .05, 14, 8);
  branch(w * .78, h, h * .3, Math.PI / 2 - .08, 12, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Black and ochre striped towel.
export function stripeTex(size = 128) {
  const [c, g] = canvas(size);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#141414' : '#b08a52'; g.fillRect(i * size / 8, 0, size / 8, size); }
  return tex(c, { repeat: [1, 1] });
}
// White shower curtain with a grey fish-scale pattern.
export function scaleTex(size = 256) {
  const [c, g] = canvas(size);
  g.fillStyle = '#f4f3f0'; g.fillRect(0, 0, size, size);
  g.strokeStyle = '#7d7c79'; g.lineWidth = 3;
  const r = size / 8;
  for (let row = 0; row < 10; row++) for (let col = -1; col < 9; col++) {
    const x = col * 2 * r + (row % 2 ? r : 0), y = row * r;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI); g.stroke();
  }
  return tex(c, { repeat: [2, 6] });
}
