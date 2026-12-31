import { drawGame } from "./render";
import { COLS, ROWS, TILE, W, H, LAYOUTS, PALETTES, LEVEL_NAMES, type Palette } from "./levels";
import {
  ENEMY_TYPES,
  type Bubble,
  type Enemy,
  type EnemyType,
  type Hud,
  type Particle,
  type Phase,
  type Player,
  type Popup,
} from "./types";
import cavernUrl from "../assets/cavern.jpg";

const GRAV = 0.55;
const MOVE = 2.6;
const JUMP_V = -10;
const MAX_FALL = 11;
const STEP = 1000 / 60;
const BEST_KEY = "meowbobble.best.v1";

function makeRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function poolFor(n: number): EnemyType[] {
  const pool: EnemyType[] = ["puff", "puff", "puff"];
  if (n >= 2) pool.push("scurry");
  if (n >= 4) pool.push("grumpy");
  if (n >= 6) pool.push("floaty");
  if (n >= 8) pool.push("scurry", "grumpy");
  return pool;
}

export class Game {
  private ctx: CanvasRenderingContext2D;
  private onHud: (h: Hud) => void;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private destroyed = false;

  grid = new Uint8Array(COLS * ROWS);
  palette: Palette = PALETTES[0];
  player!: Player;
  enemies: Enemy[] = [];
  bubbles: Bubble[] = [];
  particles: Particle[] = [];
  popups: Popup[] = [];
  shake = 0;
  bg = new Image();

  phase: Phase = "title";
  level = 1;
  score = 0;
  best = 0;
  lastRun = 0;
  lives = 3;
  chain = 1;
  levelName = LEVEL_NAMES[0];
  bonus = 0;

  input = { left: false, right: false, jump: false, bubble: false };

  private prevJump = false;
  private prevBubble = false;
  private bubbleCd = 0;
  private phaseT = 0;
  private chainT = 0;
  private speedScale = 1;
  private maxBubbles = 4;
  private nextLife = 20000;
  private lastHud = "";

  constructor(canvas: HTMLCanvasElement, onHud: (h: Hud) => void) {
    this.ctx = canvas.getContext("2d")!;
    this.onHud = onHud;
    this.bg.src = cavernUrl;
    try {
      this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.loadLevel(1);
    this.loop = this.loop.bind(this);
  }

  /* ------------------------------------------------------------- lifecycle */

  start() {
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
  }

  private loop(t: number) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(120, t - this.last);
    this.last = t;
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 5) {
      this.step();
      this.acc -= STEP;
      n++;
    }
    drawGame(this.ctx, this, t);
  }

  pressStart() {
    if (this.phase !== "title" && this.phase !== "gameover") return;
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.chain = 1;
    this.chainT = 0;
    this.nextLife = 20000;
    this.bonus = 0;
    this.loadLevel(1);
    this.phase = "intro";
    this.phaseT = 105;
    this.emit();
  }

  /* ---------------------------------------------------------------- level */

  private makePlayer(x: number, y: number): Player {
    return {
      x,
      y,
      w: 18,
      h: 28,
      vx: 0,
      vy: 0,
      dir: 1,
      onGround: true,
      invuln: 0,
      walk: 0,
      squash: 0,
      fire: 0,
      blink: 80,
      spawnX: x,
      spawnY: y,
    };
  }

  private loadLevel(n: number) {
    const layout = LAYOUTS[(n - 1) % LAYOUTS.length];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        this.grid[r * COLS + c] = layout[r].charCodeAt(c) === 35 ? 1 : 0;
      }
    }
    this.palette = PALETTES[(n - 1) % PALETTES.length];
    this.levelName = LEVEL_NAMES[(n - 1) % LEVEL_NAMES.length];
    this.maxBubbles = n <= 2 ? 4 : 3;
    this.speedScale = Math.min(1 + (n - 1) * 0.06, 2);

    const spawnX = 3 * TILE + 3;
    const spawnY = 19 * TILE + (TILE - 28);
    this.player = this.makePlayer(spawnX, spawnY);

    this.bubbles = [];
    this.particles = [];
    this.popups = [];
    this.shake = 0;
    this.chain = 1;
    this.chainT = 0;

    // candidate standing spots: empty cell with solid ground beneath
    const cands: { c: number; r: number }[] = [];
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (this.grid[r * COLS + c]) continue;
        if (!this.grid[(r + 1) * COLS + c]) continue;
        if (r >= 18 && c <= 7) continue; // keep the cat's start clear
        cands.push({ c, r });
      }
    }
    const rand = makeRng(n * 7919 + 13);
    for (let i = cands.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = cands[i];
      cands[i] = cands[j];
      cands[j] = tmp;
    }

    const count = Math.min(3 + Math.floor((n - 1) * 0.85), 9);
    const pool = poolFor(n);
    const picked: { c: number; r: number }[] = [];
    for (const cand of cands) {
      if (picked.length >= count) break;
      if (picked.some((p) => Math.abs(p.c - cand.c) + Math.abs(p.r - cand.r) < 4)) continue;
      picked.push(cand);
    }
    for (const cand of cands) {
      if (picked.length >= count) break;
      if (!picked.includes(cand)) picked.push(cand);
    }

    this.enemies = picked.map((sp, i) => {
      const type = pool[i % pool.length];
      const r = ENEMY_TYPES[type].r;
      const w = r * 1.55;
      const h = r * 1.55;
      return {
        type,
        x: sp.c * TILE + (TILE - w) / 2,
        y: (sp.r + 1) * TILE - h,
        w,
        h,
        vx: 0,
        vy: 0,
        dir: rand() < 0.5 ? -1 : 1,
        onGround: true,
        alive: true,
        trapped: false,
        phase: rand() * 6.28,
        hopT: 40 + Math.floor(rand() * 80),
        chaseT: 0,
      };
    });
  }

  /* ------------------------------------------------------------------ step */

  private step() {
    if (this.shake > 0) {
      this.shake *= 0.87;
      if (this.shake < 0.4) this.shake = 0;
    }
    this.updateParticles();

    if (this.phase === "intro") {
      this.phaseT--;
      if (this.phaseT <= 0) this.phase = "playing";
    } else if (this.phase === "clear") {
      this.phaseT--;
      if (this.phaseT <= 0) {
        this.level++;
        this.loadLevel(this.level);
        this.phase = "intro";
        this.phaseT = 105;
      }
    } else if (this.phase === "playing") {
      this.updatePlay();
    } else if (this.phase === "title") {
      this.updateEnemies();
      const p = this.player;
      if (p.blink-- <= 0) p.blink = 70 + Math.floor(Math.random() * 130);
    }

    if (this.chainT > 0) {
      this.chainT--;
      if (this.chainT === 0) this.chain = 1;
    }
    if (this.bubbleCd > 0) this.bubbleCd--;
    this.prevJump = this.input.jump;
    this.prevBubble = this.input.bubble;
    this.emit();
  }

  private updatePlay() {
    const p = this.player;
    if (p.invuln > 0) p.invuln--;
    if (p.fire > 0) p.fire--;
    if (p.blink-- <= 0) p.blink = 70 + Math.floor(Math.random() * 130);

    /* --- input --- */
    let ax = 0;
    if (this.input.left) ax -= 1;
    if (this.input.right) ax += 1;
    const target = ax * MOVE;
    p.vx += (target - p.vx) * (ax === 0 ? 0.5 : 0.42);
    if (Math.abs(p.vx) < 0.06) p.vx = 0;
    if (ax !== 0) p.dir = ax;

    if (this.input.jump && !this.prevJump && p.onGround) {
      p.vy = JUMP_V;
      p.onGround = false;
      p.squash = -0.75;
    }
    if (!this.input.jump && p.vy < -3.6) p.vy = -3.6;
    p.vy = Math.min(p.vy + GRAV, MAX_FALL);

    this.moveX(p, p.vx);
    const wasGround = p.onGround;
    const falling = p.vy > 0;
    const hitY = this.moveY(p, p.vy);
    if (hitY) {
      if (falling) {
        if (!wasGround) p.squash = 0.9;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
      p.vy = 0;
    } else {
      p.onGround = false;
    }

    if (p.onGround && Math.abs(p.vx) > 0.3) p.walk += 0.3;
    p.squash *= 0.87;
    if (Math.abs(p.squash) < 0.01) p.squash = 0;

    if (this.input.bubble && !this.prevBubble && this.bubbleCd === 0) {
      this.blow();
      this.bubbleCd = 14;
    }

    this.updateEnemies();
    this.updateBubbles();

    /* --- contact --- */
    if (p.invuln <= 0) {
      for (const e of this.enemies) {
        if (!e.alive || e.trapped) continue;
        if (
          p.x + 3 < e.x + e.w - 3 &&
          p.x + p.w - 3 > e.x + 3 &&
          p.y + 4 < e.y + e.h - 2 &&
          p.y + p.h - 3 > e.y + 4
        ) {
          this.hitPlayer();
          break;
        }
      }
    }

    /* --- clear? --- */
    if (this.enemies.length > 0 && this.enemies.every((e) => !e.alive)) {
      this.bonus = 500 * this.level + 100 * this.lives;
      this.addScore(this.bonus);
      this.phase = "clear";
      this.phaseT = 135;
      this.shake = 7;
      this.burst(W / 2, H / 2, this.palette.glow, 22);
    }
  }

  /* -------------------------------------------------------------- movement */

  private solid(c: number, r: number) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
    return this.grid[r * COLS + c] === 1;
  }

  private moveX(e: { x: number; y: number; w: number; h: number }, dx: number): boolean {
    if (dx === 0) return false;
    e.x += dx;
    const r0 = Math.floor(e.y / TILE);
    const r1 = Math.floor((e.y + e.h - 0.01) / TILE);
    const c0 = Math.floor(e.x / TILE);
    const c1 = Math.floor((e.x + e.w - 0.01) / TILE);
    if (dx > 0) {
      let cMax = -1;
      for (let c = c0; c <= c1; c++)
        for (let r = r0; r <= r1; r++) if (this.solid(c, r)) cMax = Math.max(cMax, c);
      if (cMax >= 0) {
        e.x = cMax * TILE - e.w - 0.01;
        return true;
      }
    } else {
      let cMin = COLS + 1;
      for (let c = c0; c <= c1; c++)
        for (let r = r0; r <= r1; r++) if (this.solid(c, r)) cMin = Math.min(cMin, c);
      if (cMin <= COLS) {
        e.x = (cMin + 1) * TILE + 0.01;
        return true;
      }
    }
    return false;
  }

  private moveY(e: { x: number; y: number; w: number; h: number }, dy: number): boolean {
    if (dy === 0) return false;
    e.y += dy;
    const c0 = Math.floor(e.x / TILE);
    const c1 = Math.floor((e.x + e.w - 0.01) / TILE);
    const r0 = Math.floor(e.y / TILE);
    const r1 = Math.floor((e.y + e.h - 0.01) / TILE);
    if (dy > 0) {
      let rMax = -1;
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) if (this.solid(c, r)) rMax = Math.max(rMax, r);
      if (rMax >= 0) {
        e.y = rMax * TILE - e.h - 0.01;
        return true;
      }
    } else {
      let rMin = ROWS + 1;
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) if (this.solid(c, r)) rMin = Math.min(rMin, r);
      if (rMin <= ROWS) {
        e.y = (rMin + 1) * TILE + 0.01;
        return true;
      }
    }
    return false;
  }

  /* -------------------------------------------------------------- bubbles */

  private blow() {
    const p = this.player;
    if (this.bubbles.length >= this.maxBubbles) return;
    const bx = p.x + p.w / 2 + p.dir * 18;
    const by = p.y + p.h * 0.42;
    this.bubbles.push({
      x: bx,
      y: by,
      vx: p.dir * 4.4,
      vy: -0.3,
      r: 10,
      age: 0,
      life: 7 * 60,
      seed: Math.random() * 10,
      carrier: null,
      dead: false,
    });
    p.fire = 12;
  }

  private moveBubble(b: Bubble) {
    const r = b.r;
    b.x += b.vx;
    if (b.vx !== 0) {
      const c = Math.floor((b.x + Math.sign(b.vx) * r) / TILE);
      const r0 = Math.floor((b.y - r) / TILE);
      const r1 = Math.floor((b.y + r) / TILE);
      let hit = false;
      for (let rr = r0; rr <= r1; rr++) if (this.solid(c, rr)) hit = true;
      if (hit) {
        if (b.vx > 0) b.x = c * TILE - r - 0.01;
        else b.x = (c + 1) * TILE + r + 0.01;
        b.vx *= -1;
      }
    }
    b.y += b.vy;
    if (b.vy !== 0) {
      const c0 = Math.floor((b.x - r) / TILE);
      const c1 = Math.floor((b.x + r) / TILE);
      const rr = Math.floor((b.y + Math.sign(b.vy) * r) / TILE);
      let hit = false;
      for (let c = c0; c <= c1; c++) if (this.solid(c, rr)) hit = true;
      if (hit) {
        if (b.vy > 0) b.y = rr * TILE - r - 0.01;
        else b.y = (rr + 1) * TILE + r + 0.01;
        b.vy *= -1;
      }
    }
    // safety: never let a bubble sit inside masonry
    if (this.solid(Math.floor(b.x / TILE), Math.floor(b.y / TILE))) {
      b.y = Math.floor(b.y / TILE) * TILE - r - 0.01;
      b.vy = Math.abs(b.vy);
    }
  }

  private updateBubbles() {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h * 0.45;

    for (const b of this.bubbles) {
      if (b.dead) continue;
      b.age++;
      b.life--;

      if (b.carrier) {
        b.vx = Math.sin(b.age * 0.028 + b.seed) * 0.95;
        b.vy = -1.25;
      } else {
        // keep sweeping side to side so a grumbler on a platform can be caught
        if (b.age > 24) b.vx *= 0.999;
        // rise slowly at first: the film travels ~12 tiles at the cat's own
        // height before it starts climbing, which is what makes traps feel fair
        b.vy = -0.25 - Math.min(b.age * 0.0035, 0.75);
      }
      this.moveBubble(b);

      if (!b.carrier) {
        for (const e of this.enemies) {
          if (!e.alive || e.trapped) continue;
          const dx = e.x + e.w / 2 - b.x;
          const dy = e.y + e.h / 2 - b.y;
          const reach = b.r + ENEMY_TYPES[e.type].r * 0.72;
          if (dx * dx + dy * dy < reach * reach) {
            e.trapped = true;
            e.vx = 0;
            e.vy = 0;
            b.carrier = e;
            b.r = Math.max(b.r, ENEMY_TYPES[e.type].r + 6); // film stretches around its prisoner
            b.life = Math.max(b.life, 600); // give the cat time to climb up and pop it
            this.addScore(50);
            this.popups.push({
              x: b.x,
              y: b.y - 4,
              text: "+50",
              color: "#7FD4D8",
              size: 14,
              life: 45,
              max: 45,
            });
            this.burst(b.x, b.y, ENEMY_TYPES[e.type].color, 7);
            break;
          }
        }
      }

      // only films carrying a grumbler are popped on contact — never waste a trap
      if (b.carrier) {
        const dxp = pcx - b.x;
        const dyp = pcy - b.y;
        const reach = b.r + 12;
        if (dxp * dxp + dyp * dyp < reach * reach) this.popBubble(b, true);
      }

      if (!b.dead && b.life <= 0) {
        if (b.carrier) {
          this.release(b);
          b.life = 6 * 60;
          b.age = 0;
        } else {
          this.popBubble(b, false);
        }
      }
    }
    if (this.bubbles.some((b) => b.dead)) {
      this.bubbles = this.bubbles.filter((b) => !b.dead);
    }
  }

  private release(b: Bubble) {
    const e = b.carrier;
    if (!e) return;
    e.trapped = false;
    b.carrier = null;
    b.r = 10;
    let guard = 0;
    while (
      guard++ < 30 &&
      this.solid(Math.floor((e.x + e.w / 2) / TILE), Math.floor((e.y + e.h / 2) / TILE))
    ) {
      e.y += 4;
    }
    e.vy = 0;
  }

  private popBubble(b: Bubble, scored: boolean) {
    if (b.dead) return;
    b.dead = true;
    const e = b.carrier;
    if (e) {
      e.alive = false;
      e.trapped = false;
      b.carrier = null;
      if (scored) {
        const pts = 100 * this.chain;
        this.addScore(pts);
        this.popups.push({
          x: b.x,
          y: b.y,
          text: this.chain > 1 ? `+${pts} ×${this.chain}` : `+${pts}`,
          color: "#F2C14E",
          size: this.chain > 1 ? 21 : 17,
          life: 62,
          max: 62,
        });
        this.chain = Math.min(this.chain + 1, 8);
        this.chainT = 180;
      }
    }
    const color = e ? ENEMY_TYPES[e.type].color : "#F6E7CE";
    this.burst(b.x, b.y, color, e ? 16 : 6);
  }

  /* -------------------------------------------------------------- enemies */

  private updateEnemies() {
    const sc = this.speedScale;
    for (const e of this.enemies) {
      if (!e.alive || e.trapped) continue;
      const cfg = ENEMY_TYPES[e.type];
      const sp = cfg.speed * sc;

      if (cfg.float) {
        e.phase += 0.03;
        if (this.moveX(e, e.dir * sp)) e.dir *= -1;
        const vy = Math.sin(e.phase) * 1.3;
        if (this.moveY(e, vy)) e.phase += Math.PI;
        e.onGround = false;
        continue;
      }

      let speed = sp;
      if (cfg.chase) {
        const dx = this.player.x + this.player.w / 2 - (e.x + e.w / 2);
        const dy = Math.abs(this.player.y - e.y);
        if (e.chaseT > 0) e.chaseT--;
        if (Math.abs(dx) < 155 && dy < 48) {
          e.chaseT = 75;
          e.dir = dx >= 0 ? 1 : -1;
        }
        if (e.chaseT > 0) speed = sp * 1.85;
      }

      if (this.moveX(e, e.dir * speed)) {
        e.dir *= -1;
        e.chaseT = 0;
      }

      if (cfg.edgeTurn && e.onGround) {
        const ahead = e.dir > 0 ? e.x + e.w + 3 : e.x - 3;
        const col = Math.floor(ahead / TILE);
        const row = Math.floor((e.y + e.h + 3) / TILE);
        if (!this.solid(col, row)) e.dir *= -1;
      }

      if (cfg.hop && e.onGround) {
        e.hopT--;
        if (e.hopT <= 0) {
          e.vy = -6.4;
          e.hopT = 70 + Math.floor(Math.random() * 70);
        }
      }

      e.vy = Math.min(e.vy + GRAV, MAX_FALL);
      const falling = e.vy > 0;
      if (this.moveY(e, e.vy)) {
        if (falling) e.onGround = true;
        e.vy = 0;
      } else {
        e.onGround = false;
      }
    }
  }

  /* --------------------------------------------------------------- effects */

  private burst(x: number, y: number, color: string, n = 14) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 34,
      max: 34,
      color: "rgba(255,255,255,0.9)",
      size: 9,
      kind: "ring",
      rot: 0,
      spin: 0,
    });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.2 + Math.random() * 2.8;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.7,
        life: 30 + Math.random() * 22,
        max: 52,
        color: i % 3 === 0 ? "#F6E7CE" : color,
        size: 2 + Math.random() * 2.6,
        kind: "dot",
        rot: 0,
        spin: 0,
      });
    }
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.4 + Math.random() * 1.6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 44,
        max: 44,
        color: "#F2C14E",
        size: 5 + Math.random() * 3,
        kind: "star",
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 0.3,
      });
    }
  }

  private updateParticles() {
    for (const p of this.particles) {
      p.life--;
      if (p.kind !== "ring") {
        p.vy += 0.14;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
      }
      p.rot += p.spin;
    }
    if (this.particles.length) this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) p.life--;
    if (this.popups.length) this.popups = this.popups.filter((p) => p.life > 0);
  }

  private hitPlayer() {
    const p = this.player;
    this.lives--;
    this.chain = 1;
    this.chainT = 0;
    this.shake = 15;
    this.burst(p.x + p.w / 2, p.y + p.h / 2, "#F291B8", 18);
    if (this.lives <= 0) {
      this.lives = 0;
      this.lastRun = this.score;
      this.phase = "gameover";
      this.saveBest();
    } else {
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
      p.dir = 1;
      p.onGround = true;
      p.invuln = 110;
    }
  }

  private addScore(n: number) {
    this.score += n;
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    if (this.score >= this.nextLife) {
      this.lives++;
      this.nextLife += 20000;
      this.popups.push({
        x: W / 2,
        y: H / 2,
        text: "1UP!",
        color: "#7FD4D8",
        size: 28,
        life: 75,
        max: 75,
      });
    }
  }

  private saveBest() {
    try {
      localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      /* private mode */
    }
  }

  private emit() {
    let left = 0;
    for (const e of this.enemies) if (e.alive) left++;
    const key = `${this.score}|${this.best}|${this.level}|${this.lives}|${this.phase}|${this.chain}|${left}|${this.levelName}|${this.lastRun}|${this.bonus}`;
    if (key === this.lastHud) return;
    this.lastHud = key;
    this.onHud({
      score: this.score,
      best: this.best,
      level: this.level,
      lives: this.lives,
      phase: this.phase,
      chain: this.chain,
      enemiesLeft: left,
      levelName: this.levelName,
      lastRun: this.lastRun,
    });
  }
}
