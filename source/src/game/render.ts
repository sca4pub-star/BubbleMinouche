import { COLS, ROWS, TILE, W, H, type Palette } from "./levels";
import {
  ENEMY_TYPES,
  type Bubble,
  type Enemy,
  type Particle,
  type Phase,
  type Player,
  type Popup,
} from "./types";

export interface GameView {
  grid: Uint8Array;
  palette: Palette;
  player: Player;
  enemies: Enemy[];
  bubbles: Bubble[];
  particles: Particle[];
  popups: Popup[];
  shake: number;
  phase: Phase;
  bg: HTMLImageElement;
}

const DARK = "#17131B";
const EDGE = "#0E0B12";

/* ------------------------------------------------------------------ utils */

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function blobPath(ctx: CanvasRenderingContext2D, pts: number[][]) {
  const n = pts.length;
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.beginPath();
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const m = mid(p1, p2);
    ctx.quadraticCurveTo(p1[0], p1[1], m[0], m[1]);
  }
  ctx.closePath();
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
}

/* --------------------------------------------------------------- backdrop */

function drawBackdrop(ctx: CanvasRenderingContext2D, g: GameView, ms: number) {
  const img = g.bg;
  if (img && img.complete && img.naturalWidth > 0) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else {
    const fg = ctx.createLinearGradient(0, 0, W, H);
    fg.addColorStop(0, "#4A3A4C");
    fg.addColorStop(0.5, "#2C2434");
    fg.addColorStop(1, "#17131B");
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);
  }

  // studio scrim so sprites always read
  const scrim = ctx.createLinearGradient(0, 0, 0, H);
  scrim.addColorStop(0, "rgba(23,19,27,0.42)");
  scrim.addColorStop(0.55, "rgba(23,19,27,0.62)");
  scrim.addColorStop(1, "rgba(14,11,18,0.88)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // palette key light from upper-left, echoing the reference photograph
  const rg = ctx.createRadialGradient(60, 30, 8, 60, 30, 340);
  rg.addColorStop(0, g.palette.glow + "3d");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  // ambient soap bubbles drifting up
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const sp = 0.014 + (i % 5) * 0.005;
    const y = H + 40 - (((ms * sp + i * 137) % (H + 90)) | 0);
    const x = (i * 71 + Math.sin(ms * 0.0006 + i) * 26 + W) % W;
    const r = 3 + (i % 4) * 2.4;
    ctx.globalAlpha = 0.1 + (i % 3) * 0.035;
    ctx.strokeStyle = "#F6E7CE";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha *= 0.7;
    ctx.fillStyle = "#7FD4D8";
    ctx.beginPath();
    ctx.arc(x + r * 0.4, y + r * 0.4, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ----------------------------------------------------------------- blocks */

function drawBlocks(ctx: CanvasRenderingContext2D, g: GameView) {
  const pal = g.palette;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!g.grid[r * COLS + c]) continue;
      const x = c * TILE;
      const y = r * TILE;
      const border = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;

      if (border) {
        const bg = ctx.createLinearGradient(0, y, 0, y + TILE);
        bg.addColorStop(0, "#251E30");
        bg.addColorStop(1, "#15111C");
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, TILE, TILE);
      } else {
        const px = x + 1.5;
        const py = y + 1.5;
        const pw = TILE - 3;
        const ph = TILE - 3;
        rr(ctx, px, py, pw, ph, 7);
        ctx.fillStyle = pal.block;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = pal.top;
        ctx.fillRect(px, py, pw, ph * 0.44);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = pal.dark;
        ctx.fillRect(px, py + ph * 0.72, pw, ph * 0.28);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ellipse(ctx, px + 5.5, py + 5, 3, 1.9, -0.5);
        ctx.fill();
        ctx.restore();
        rr(ctx, px, py, pw, ph, 7);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = "rgba(23,19,27,0.5)";
        ctx.stroke();
      }

      // lit inner edges wherever the tile faces open space
      ctx.lineWidth = border ? 1.6 : 1.4;
      ctx.strokeStyle = border ? "rgba(127,212,216,0.22)" : "rgba(255,255,255,0.34)";
      const open = (cc: number, rr2: number) =>
        cc < 0 || cc >= COLS || rr2 < 0 || rr2 >= ROWS ? false : !g.grid[rr2 * COLS + cc];
      ctx.beginPath();
      if (open(c, r - 1)) {
        ctx.moveTo(x + 2, y + (border ? 1 : 2));
        ctx.lineTo(x + TILE - 2, y + (border ? 1 : 2));
      }
      if (open(c, r + 1)) {
        ctx.moveTo(x + 2, y + TILE - (border ? 1 : 2));
        ctx.lineTo(x + TILE - 2, y + TILE - (border ? 1 : 2));
      }
      if (open(c - 1, r)) {
        ctx.moveTo(x + (border ? 1 : 2), y + 2);
        ctx.lineTo(x + (border ? 1 : 2), y + TILE - 2);
      }
      if (open(c + 1, r)) {
        ctx.moveTo(x + TILE - (border ? 1 : 2), y + 2);
        ctx.lineTo(x + TILE - (border ? 1 : 2), y + TILE - 2);
      }
      ctx.stroke();
    }
  }
}

/* ---------------------------------------------------------------- bubbles */

function drawBubble(ctx: CanvasRenderingContext2D, b: Bubble, ms: number, r: number) {
  const wob = 1 + Math.sin(ms * 0.006 + b.seed) * 0.05;
  const rad = r * wob;
  const x = b.x;
  const y = b.y;

  const grad = ctx.createRadialGradient(x - rad * 0.3, y - rad * 0.35, rad * 0.08, x, y, rad);
  grad.addColorStop(0, "rgba(255,255,255,0.34)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.05)");
  grad.addColorStop(0.86, "rgba(127,212,216,0.18)");
  grad.addColorStop(1, "rgba(242,145,184,0.42)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "rgba(255,255,255,0.68)";
  ctx.beginPath();
  ctx.arc(x, y, rad - 0.8, 0, Math.PI * 2);
  ctx.stroke();

  // soap-film rainbow band
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "rgba(242,193,78,0.5)";
  ctx.beginPath();
  ctx.arc(x, y, rad - 2.6, Math.PI * 0.62, Math.PI * 1.24);
  ctx.stroke();
  ctx.strokeStyle = "rgba(127,212,216,0.55)";
  ctx.beginPath();
  ctx.arc(x, y, rad - 2.6, Math.PI * 1.6, Math.PI * 1.95);
  ctx.stroke();

  // specular
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ellipse(ctx, x - rad * 0.38, y - rad * 0.44, rad * 0.2, rad * 0.12, -0.6);
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(x + rad * 0.34, y + rad * 0.42, rad * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ enemy */

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, ms: number) {
  const cfg = ENEMY_TYPES[e.type];
  const r = cfg.r;
  const cx = e.x + e.w / 2;
  const feet = e.y + e.h;

  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = EDGE;
  ellipse(ctx, cx, feet + 1.5, r * 0.95, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, feet - r * 0.98);

  const N = 12;
  const pts: number[][] = [];
  const wob = Math.sin(ms * 0.007 + e.phase);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rad = r * (1 + 0.06 * Math.sin(a * 3 + ms * 0.006 + e.phase * 2));
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad * (1 - 0.05 * wob)]);
  }

  // feet / ghost tail first so they tuck behind the body
  if (cfg.float) {
    ctx.fillStyle = cfg.dark;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.5);
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      ctx.lineTo(-r * 0.8 + t * r * 1.6, r * 0.5 + Math.sin(t * Math.PI * 2 + ms * 0.01) * 2.6 + t * 3);
    }
    ctx.lineTo(r * 0.8, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = cfg.dark;
    const step = e.onGround ? Math.sin(ms * 0.02 + e.phase) * 2 : 0;
    ellipse(ctx, -r * 0.42 + step, r * 0.92, r * 0.32, r * 0.26);
    ctx.fill();
    ellipse(ctx, r * 0.42 - step, r * 0.92, r * 0.32, r * 0.26);
    ctx.fill();
  }

  blobPath(ctx, pts);
  ctx.fillStyle = cfg.color;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = cfg.dark;
  ctx.stroke();

  ctx.save();
  blobPath(ctx, pts);
  ctx.clip();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = cfg.light;
  ellipse(ctx, 0, r * 0.4, r * 0.72, r * 0.44);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ellipse(ctx, -r * 0.34, -r * 0.46, r * 0.3, r * 0.18, -0.5);
  ctx.fill();
  ctx.restore();

  // type silhouettes
  ctx.fillStyle = cfg.color;
  ctx.strokeStyle = cfg.dark;
  ctx.lineWidth = 1.6;
  if (e.type === "puff") {
    ellipse(ctx, -r * 0.62, -r * 0.82, r * 0.3, r * 0.3);
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, r * 0.62, -r * 0.82, r * 0.3, r * 0.3);
    ctx.fill();
    ctx.stroke();
  } else if (e.type === "scurry") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.5, -r * 0.75);
      ctx.lineTo(s * r * 0.3, -r * 1.55);
      ctx.lineTo(s * r * 0.86, -r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (e.type === "grumpy") {
    ctx.fillStyle = cfg.light;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.86);
    ctx.lineTo(-r * 0.1, -r * 1.3);
    ctx.lineTo(r * 0.3, -r * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // face
  const ex = r * 0.36;
  const ey = -r * 0.1;
  const look = e.dir * r * 0.11;
  if (e.trapped) {
    ctx.strokeStyle = "#241E2B";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      const x0 = s * ex;
      ctx.beginPath();
      ctx.moveTo(x0 - 3.4, ey - 3);
      ctx.lineTo(x0 + 1.4, ey);
      ctx.lineTo(x0 - 3.4, ey + 3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-4, ey + r * 0.55);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(-4 + i * 2, ey + r * 0.55 + (i % 2 ? 1.8 : -1.8));
    }
    ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#FFFDF7";
      ellipse(ctx, s * ex, ey, r * 0.3, r * 0.34);
      ctx.fill();
      ctx.fillStyle = "#241E2B";
      ctx.beginPath();
      ctx.arc(s * ex + look, ey + r * 0.04, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.arc(s * ex + look - r * 0.07, ey - r * 0.1, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    if (e.type === "grumpy") {
      ctx.strokeStyle = "#241E2B";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-ex - 4, ey - r * 0.6);
      ctx.lineTo(-ex + 3, ey - r * 0.34);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex + 4, ey - r * 0.6);
      ctx.lineTo(ex - 3, ey - r * 0.34);
      ctx.stroke();
    }
    // mouth
    ctx.strokeStyle = "#241E2B";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    if (e.type === "grumpy") {
      ctx.arc(0, ey + r * 0.72, r * 0.34, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, ey + r * 0.7);
      ctx.lineTo(r * 0.02, ey + r * 0.98);
      ctx.lineTo(r * 0.18, ey + r * 0.7);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.arc(0, ey + r * 0.4, r * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    // blush
    ctx.fillStyle = "rgba(242,145,184,0.4)";
    ellipse(ctx, -ex - r * 0.1, ey + r * 0.5, r * 0.2, r * 0.13);
    ctx.fill();
    ellipse(ctx, ex + r * 0.1, ey + r * 0.5, r * 0.2, r * 0.13);
    ctx.fill();
  }

  ctx.restore();
}

/* -------------------------------------------------------------------- cat */

function drawCat(ctx: CanvasRenderingContext2D, p: Player, ms: number) {
  const cx = p.x + p.w / 2;
  const feet = p.y + p.h;

  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = EDGE;
  ellipse(ctx, cx, feet + 1.5, 12, 3.4);
  ctx.fill();
  ctx.restore();

  if (p.invuln > 0 && Math.floor(p.invuln / 3) % 2 === 0) return;

  const sy = (1 - p.squash * 0.15) * (1 + Math.min(0.13, Math.abs(p.vy) * 0.011));
  const sx = 1 + (1 - sy) * 0.65;

  const FUR = "#2E2530";
  const ORANGE = "#E88C3C";
  const CREAM = "#F4D9A6";

  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(p.dir * sx, sy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const wag = Math.sin(ms * 0.005) * (p.onGround ? 1 : 0.5);
  const air = !p.onGround;
  const stepping = p.onGround && Math.abs(p.vx) > 0.3;
  const step = stepping ? Math.sin(p.walk) * 2.6 : 0;

  /* tail */
  ctx.lineWidth = 7;
  ctx.strokeStyle = FUR;
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.quadraticCurveTo(-18, -8 + wag * 5, -20, -22 + wag * 7);
  ctx.stroke();
  ctx.strokeStyle = ORANGE;
  ctx.beginPath();
  ctx.moveTo(-11.5, -9 + wag * 2.4);
  ctx.quadraticCurveTo(-15.5, -8 + wag * 4.2, -17.4, -15 + wag * 5.6);
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-19, -18.6 + wag * 6.2);
  ctx.lineTo(-20, -22 + wag * 7);
  ctx.stroke();

  /* paws */
  ctx.fillStyle = "#3B3039";
  const pawY = air ? -7 : -3.2;
  ellipse(ctx, -5 + step, pawY, 4.3, 3.2);
  ctx.fill();
  ellipse(ctx, 5 - step, pawY, 4.3, 3.2);
  ctx.fill();

  /* body */
  ctx.fillStyle = FUR;
  ellipse(ctx, 0, -16, 11, 12);
  ctx.fill();
  ctx.save();
  ellipse(ctx, 0, -16, 11, 12);
  ctx.clip();
  ctx.fillStyle = ORANGE;
  ellipse(ctx, -4.5, -21, 6, 5, -0.4);
  ctx.fill();
  ellipse(ctx, 5, -11, 5, 6, 0.3);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ellipse(ctx, -2, -9.5, 5, 4, 0.2);
  ctx.fill();
  ctx.fillStyle = "rgba(107,74,58,0.9)";
  ellipse(ctx, 6.5, -20, 4.2, 4.2);
  ctx.fill();
  ctx.fillStyle = "rgba(46,37,48,0.55)";
  ellipse(ctx, -7, -13, 4, 6);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = "rgba(127,212,216,0.5)";
  ctx.beginPath();
  ctx.ellipse(0, -16, 11, 12, 0, Math.PI * 0.62, Math.PI * 1.42);
  ctx.stroke();

  /* ears (behind head) */
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.moveTo(-6.5, -38);
  ctx.lineTo(2, -41.5);
  ctx.lineTo(-2.5, -51.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#D28B84";
  ctx.beginPath();
  ctx.moveTo(-4.2, -39.2);
  ctx.lineTo(0.4, -41.2);
  ctx.lineTo(-2.2, -47.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.moveTo(5, -39);
  ctx.lineTo(14, -36);
  ctx.lineTo(13, -49);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#D28B84";
  ctx.beginPath();
  ctx.moveTo(6.6, -38.6);
  ctx.lineTo(12.2, -37.2);
  ctx.lineTo(12.3, -45.2);
  ctx.closePath();
  ctx.fill();

  /* head */
  const hx = 3;
  const hy = -31;
  const hr = 11;
  ctx.fillStyle = FUR;
  ellipse(ctx, hx, hy, hr, hr * 0.96);
  ctx.fill();
  ctx.save();
  ellipse(ctx, hx, hy, hr, hr * 0.96);
  ctx.clip();
  ctx.fillStyle = ORANGE;
  ellipse(ctx, -1, -35.5, 6, 4.5, -0.3);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ellipse(ctx, 8.5, -27, 5, 5.5, 0.4);
  ctx.fill();
  ctx.fillStyle = "rgba(107,74,58,0.9)";
  ellipse(ctx, 8, -35, 4.5, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(46,37,48,0.6)";
  ellipse(ctx, -4, -27.5, 4.5, 5);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "rgba(127,212,216,0.62)";
  ctx.beginPath();
  ctx.ellipse(hx, hy, hr, hr * 0.96, 0, Math.PI * 0.7, Math.PI * 1.52);
  ctx.stroke();

  /* face */
  const eyeY = -32.4;
  const eyes = [-0.4, 7.4];
  if (p.blink > 0) {
    ctx.strokeStyle = "#F6E7CE";
    ctx.lineWidth = 1.7;
    for (const ex of eyes) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 1, 3.4, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
    }
  } else {
    for (const ex of eyes) {
      const ig = ctx.createRadialGradient(ex - 1, eyeY - 1.4, 0.6, ex, eyeY, 4.7);
      ig.addColorStop(0, "#FBE7A6");
      ig.addColorStop(0.55, "#F2C14E");
      ig.addColorStop(1, "#C98A22");
      ctx.fillStyle = ig;
      ellipse(ctx, ex, eyeY, 4.6, 4.7);
      ctx.fill();
      ctx.fillStyle = "#17131B";
      ellipse(ctx, ex + p.dir * 0.7, eyeY + 0.2, 1.9, 2.5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.arc(ex + p.dir * 0.7 - 1.5, eyeY - 1.7, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(ex + p.dir * 0.7 + 1.3, eyeY + 1.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /* muzzle */
  ctx.fillStyle = "rgba(246,231,206,0.9)";
  ellipse(ctx, 5.6, -26.6, 5.2, 3.6);
  ctx.fill();
  ctx.fillStyle = "#E79A93";
  ctx.beginPath();
  ctx.moveTo(4.2, -29.4);
  ctx.lineTo(7.4, -29.4);
  ctx.lineTo(5.8, -27.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#17131B";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(5.8, -27.2);
  ctx.lineTo(5.8, -26.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.5, -26, 1.55, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7.2, -26, 1.55, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  /* whiskers */
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 0.75;
  const wh = [
    [8.4, -27.8, 16.5, -31],
    [8.8, -26.6, 17.5, -27],
    [8.4, -25.4, 16.5, -23],
    [3.2, -27.8, -4.5, -30.6],
    [2.8, -26.6, -5.5, -27],
    [3.2, -25.4, -4.5, -23.4],
  ];
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of wh) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  /* blush */
  ctx.fillStyle = "rgba(242,145,184,0.34)";
  ellipse(ctx, -3.6, -27.4, 3, 2);
  ctx.fill();
  ellipse(ctx, 11.4, -27.4, 3, 2);
  ctx.fill();

  /* blow puff */
  if (p.fire > 0) {
    const k = 1 - p.fire / 12;
    ctx.globalAlpha = 0.85 * (1 - k * 0.8);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(16, -30, 3 + k * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

/* -------------------------------------------------------------- particles */

function drawParticles(ctx: CanvasRenderingContext2D, parts: Particle[]) {
  for (const p of parts) {
    const k = Math.max(0, p.life / p.max);
    ctx.globalAlpha = Math.min(1, k * 1.6);
    if (p.kind === "ring") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5 * k + 0.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + (1 - k) * 44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === "star") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1 + (1 - k) * 0.5, 1 + (1 - k) * 0.5);
      ctx.fillStyle = p.color;
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.18, -s * 0.18, s, 0);
      ctx.quadraticCurveTo(s * 0.18, s * 0.18, 0, s);
      ctx.quadraticCurveTo(-s * 0.18, s * 0.18, -s, 0);
      ctx.quadraticCurveTo(-s * 0.18, -s * 0.18, 0, -s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + k * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx: CanvasRenderingContext2D, pops: Popup[]) {
  for (const p of pops) {
    const k = Math.max(0, p.life / p.max);
    ctx.globalAlpha = Math.min(1, k * 2.2);
    const y = p.y - (1 - k) * 30;
    const s = 1 + Math.max(0, k - 0.82) * 2.6;
    ctx.save();
    ctx.translate(p.x, y);
    ctx.scale(s, s);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${p.size}px Fredoka, "Trebuchet MS", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(14,11,18,0.9)";
    ctx.lineJoin = "round";
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------- main */

export function drawGame(ctx: CanvasRenderingContext2D, g: GameView, ms: number) {
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  if (g.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }

  drawBackdrop(ctx, g, ms);
  drawBlocks(ctx, g);

  // plain bubbles under everything
  for (const b of g.bubbles) if (!b.dead && !b.carrier) drawBubble(ctx, b, ms, b.r);

  // enemies, each with its own film drawn over it when trapped
  for (const e of g.enemies) {
    if (!e.alive) continue;
    drawEnemy(ctx, e, ms);
    if (e.trapped) {
      const carrier = g.bubbles.find((b) => b.carrier === e && !b.dead);
      if (carrier) drawBubble(ctx, carrier, ms, carrier.r);
    }
  }

  drawCat(ctx, g.player, ms);
  drawParticles(ctx, g.particles);
  drawPopups(ctx, g.popups);

  ctx.restore();

  // CRT edge falloff
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.82);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(14,11,18,0.55)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  void DARK;
}
