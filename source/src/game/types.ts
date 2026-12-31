export type Phase = "title" | "intro" | "playing" | "clear" | "gameover";

export type EnemyType = "puff" | "scurry" | "grumpy" | "floaty";

export interface EnemyCfg {
  name: string;
  blurb: string;
  speed: number;
  r: number;
  edgeTurn: boolean;
  color: string;
  dark: string;
  light: string;
  hop?: boolean;
  chase?: boolean;
  float?: boolean;
}

export const ENEMY_TYPES: Record<EnemyType, EnemyCfg> = {
  puff: {
    name: "Niblet",
    blurb: "Plods along, turns at every ledge.",
    speed: 0.95,
    r: 11,
    edgeTurn: true,
    color: "#F291B8",
    dark: "#A84C74",
    light: "#FBC7DC",
  },
  scurry: {
    name: "Skitter",
    blurb: "Sprints, hops, never checks for edges.",
    speed: 1.5,
    r: 10,
    edgeTurn: false,
    color: "#7ED9B0",
    dark: "#3B8A6B",
    light: "#C6F4E1",
    hop: true,
  },
  grumpy: {
    name: "Chomper",
    blurb: "Spots you, then charges the floor.",
    speed: 1.05,
    r: 12,
    edgeTurn: false,
    color: "#E88C3C",
    dark: "#A85A20",
    light: "#F9D2A9",
    chase: true,
  },
  floaty: {
    name: "Wisp",
    blurb: "Drifts through the air, gravity-free.",
    speed: 1.0,
    r: 11,
    edgeTurn: true,
    color: "#B9A3E3",
    dark: "#6E5AAE",
    light: "#E3D9F9",
    float: true,
  },
};

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: number;
  onGround: boolean;
  invuln: number;
  walk: number;
  squash: number;
  fire: number;
  blink: number;
  spawnX: number;
  spawnY: number;
}

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: number;
  onGround: boolean;
  alive: boolean;
  trapped: boolean;
  phase: number;
  hopT: number;
  chaseT: number;
}

export interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  seed: number;
  carrier: Enemy | null;
  dead: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  kind: "dot" | "star" | "ring";
  rot: number;
  spin: number;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
  max: number;
}

export interface Hud {
  score: number;
  best: number;
  level: number;
  lives: number;
  phase: Phase;
  chain: number;
  enemiesLeft: number;
  levelName: string;
  lastRun: number;
}
