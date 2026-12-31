import { useCallback, useEffect, useRef, useState } from "react";
import { Game } from "./game/engine";
import type { Hud } from "./game/types";
import HudBar from "./components/HudBar";
import Controls, { type InputKey } from "./components/Controls";
import Overlays from "./components/Overlays";
import Rail from "./components/Rail";
import marqueeArt from "./assets/marquee.jpg";

const INITIAL: Hud = {
  score: 0,
  best: 0,
  level: 1,
  lives: 3,
  phase: "title",
  chain: 1,
  enemiesLeft: 0,
  levelName: "Bubble Garden",
  lastRun: 0,
};

const MOVE_LEFT = ["arrowleft", "a"];
const MOVE_RIGHT = ["arrowright", "d"];
const JUMP_KEYS = ["arrowup", "w", " "];
const BLOW_KEYS = ["j", "z", "x", "k", "shift", "enter"];
const SCROLL_KEYS = ["arrowleft", "arrowright", "arrowup", "arrowdown", " "];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<Hud>(INITIAL);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new Game(canvas, setHud);
    gameRef.current = game;
    game.start();
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const apply = (e: KeyboardEvent, down: boolean) => {
      const g = gameRef.current;
      if (!g) return;
      const k = e.key.toLowerCase();
      const idle = g.phase === "title" || g.phase === "gameover";

      if (SCROLL_KEYS.includes(k)) e.preventDefault();

      if (idle && down && !e.repeat && (k === "enter" || k === " ")) {
        e.preventDefault();
        g.pressStart();
        return;
      }
      if (idle && !down && (k === "enter" || k === " ")) return;

      if (MOVE_LEFT.includes(k)) g.input.left = down;
      else if (MOVE_RIGHT.includes(k)) g.input.right = down;
      else if (JUMP_KEYS.includes(k)) g.input.jump = down;
      else if (BLOW_KEYS.includes(k)) g.input.bubble = down;
    };

    const onDown = (e: KeyboardEvent) => apply(e, true);
    const onUp = (e: KeyboardEvent) => apply(e, false);
    const onBlur = () => {
      const g = gameRef.current;
      if (g) g.input = { left: false, right: false, jump: false, bubble: false };
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const onHold = useCallback((key: InputKey, down: boolean) => {
    const g = gameRef.current;
    if (!g) return;
    g.input[key] = down;
    if (down && (g.phase === "title" || g.phase === "gameover")) g.pressStart();
  }, []);

  const onStart = useCallback(() => gameRef.current?.pressStart(), []);

  return (
    <div className="min-h-screen">
      {/* ------------------------------------------------------------ marquee */}
      <header className="relative isolate overflow-hidden border-b-[3px] border-edge">
        <img
          src={marqueeArt}
          alt="Painted arcade art of a tortoiseshell kitten pouncing through soap bubbles"
          className="absolute inset-0 h-full w-full object-cover object-[66%_45%]"
        />
        <div className="absolute inset-0 bg-[#17131b]/45" />
        <div className="absolute inset-0 bg-[linear-gradient(97deg,#17131b_4%,rgba(23,19,27,0.9)_34%,rgba(23,19,27,0.35)_64%,rgba(23,19,27,0.6)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-ink to-transparent" />

        <div className="relative mx-auto w-full max-w-[1040px] px-4 py-7 sm:py-11">
          <p className="font-mono text-[9.5px] font-bold tracking-[0.3em] text-teal uppercase sm:text-[10.5px]">
            Single-screen bubble action · 1 player
          </p>
          <h1 className="marquee-title mt-2 text-[clamp(2.6rem,11.5vw,6.2rem)]">BUBBLE MINOUCHE</h1>
          <p className="mt-3 max-w-[36ch] font-mono text-[11px] leading-relaxed text-cream/75 sm:text-[12px]">
            Blow a bubble, trap a grumbler, pop it before it drifts away. Chain the pops — up to ×8 —
            and climb eight candy-coloured caverns.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-[#4a4156] bg-panel/85 px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.18em] text-mist uppercase">
              Best <b className="glow-amber ml-1">{String(hud.best).padStart(6, "0")}</b>
            </span>
            <span className="rounded-full border border-[#4a4156] bg-panel/85 px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.18em] text-mist uppercase">
              Keyboard <b className="ml-1 text-cream">← → · SPACE · J</b>
            </span>
            <span className="rounded-full border border-[#4a4156] bg-panel/85 px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.18em] text-mist uppercase">
              Touch <b className="ml-1 text-cream">cabinet controls</b>
            </span>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------------- rig */}
      <main className="mx-auto grid w-full max-w-[1040px] gap-7 px-4 py-6 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-8 lg:py-10">
        <section className="mx-auto w-full max-w-[540px] lg:mx-0">
          <div className="rounded-[26px] border-[3px] border-edge bg-panel p-3 shadow-[0_28px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.07)]">
            <HudBar hud={hud} />

            <div className="screen-glass relative mt-2 overflow-hidden rounded-2xl border-[3px] border-edge bg-black">
              <canvas
                ref={canvasRef}
                width={960}
                height={1008}
                className="block h-auto w-full"
                aria-label="BUBBLE MINOUCHE game screen"
              />
              <div className="scanlines pointer-events-none absolute inset-0 z-10" />
              <div className="pointer-events-none absolute inset-0 z-10 rounded-2xl shadow-[inset_0_0_64px_rgba(14,11,18,0.72),inset_0_0_16px_rgba(127,212,216,0.09),inset_0_0_0_1px_rgba(246,231,206,0.08)]" />
              <Overlays hud={hud} onStart={onStart} />
            </div>

            <Controls onHold={onHold} />
          </div>

          <p className="mt-3 px-1 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-mist">
            <span className="text-teal">◀ ▶</span> move · <span className="text-teal">SPACE</span>{" "}
            jump · <span className="text-rose">J</span> blow bubble — or use the cabinet controls
            above. Clear every grumbler to open the next cavern.
          </p>
        </section>

        <aside className="lg:self-start">
          <Rail hud={hud} />
        </aside>
      </main>

      <footer className="border-t border-[#2c2539] px-4 py-6">
        <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[9.5px] tracking-[0.2em] text-mist uppercase">
            Bubble Minouche · canvas arcade · no sprites were harmed
          </p>
          <p className="font-mono text-[9.5px] tracking-[0.2em] text-mist uppercase">
            Best score saved locally
          </p>
        </div>
      </footer>
    </div>
  );
}
