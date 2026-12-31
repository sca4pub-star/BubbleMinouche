import type { Hud } from "../game/types";
import gameoverArt from "../assets/gameover.jpg";

function BigCat({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 118" className={className} aria-hidden="true">
      <path d="M14 44 20 8 44 26Z" fill="#2E2530" />
      <path d="M20.5 42 24.5 17 41 30Z" fill="#D28B84" />
      <path d="M106 44 100 8 76 26Z" fill="#2E2530" />
      <path d="M99.5 42 95.5 17 79 30Z" fill="#D28B84" />
      <ellipse cx="60" cy="62" rx="44" ry="42" fill="#2E2530" />
      <ellipse cx="44" cy="38" rx="19" ry="15" fill="#E88C3C" transform="rotate(-12 44 38)" />
      <ellipse cx="84" cy="74" rx="17" ry="19" fill="#F4D9A6" transform="rotate(14 84 74)" />
      <ellipse cx="86" cy="38" rx="15" ry="14" fill="#6B4A3A" />
      <ellipse cx="34" cy="74" rx="14" ry="16" fill="#E88C3C" />
      <ellipse cx="45" cy="58" rx="12" ry="12.5" fill="url(#eye)" />
      <ellipse cx="76" cy="58" rx="12" ry="12.5" fill="url(#eye)" />
      <ellipse cx="46.6" cy="58.4" rx="5" ry="6.4" fill="#17131B" />
      <ellipse cx="77.6" cy="58.4" rx="5" ry="6.4" fill="#17131B" />
      <circle cx="43.4" cy="54.4" r="3.4" fill="#fff" />
      <circle cx="74.4" cy="54.4" r="3.4" fill="#fff" />
      <ellipse cx="60" cy="76" rx="15" ry="10" fill="#F6E7CE" />
      <path d="M55 71h10l-5 6Z" fill="#E79A93" />
      <path d="M60 77v4" stroke="#17131B" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M55 82a5.5 5.5 0 0 0 5 3M65 82a5.5 5.5 0 0 1-5 3"
        stroke="#17131B"
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <g stroke="rgba(255,255,255,0.6)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M74 74 106 66M74 79 108 79M74 84 106 92M46 74 14 66M46 79 12 79M46 84 14 92" />
      </g>
      <path
        d="M17 60a44 42 0 0 1 16-32"
        stroke="rgba(127,212,216,0.55)"
        strokeWidth="3.4"
        fill="none"
        strokeLinecap="round"
      />
      <defs>
        <radialGradient id="eye" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FBE7A6" />
          <stop offset="0.55" stopColor="#F2C14E" />
          <stop offset="1" stopColor="#C98A22" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-cream/25 py-1.5 last:border-0">
      <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-cream/60 uppercase">
        {label}
      </span>
      <span className="tnum glow-amber font-mono text-[17px] font-bold">{value}</span>
    </div>
  );
}

interface Props {
  hud: Hud;
  onStart: () => void;
}

export default function Overlays({ hud, onStart }: Props) {
  const base = "absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center";

  if (hud.phase === "title") {
    return (
      <button
        type="button"
        onClick={onStart}
        className={`${base} w-full cursor-pointer bg-[#0e0b12]/78`}
      >
        <span className="font-mono text-[9px] font-bold tracking-[0.32em] text-teal uppercase">
          Single-screen bubble action
        </span>
        <span className="marquee-title mt-2 text-[clamp(2rem,7.5vw,3.4rem)]">BUBBLE MINOUCHE</span>
        <BigCat className="mt-3 h-[clamp(74px,17vw,110px)] w-auto drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]" />
        <span className="coin mt-4 rounded-full border-2 border-amber bg-amber/15 px-5 py-2 font-mono text-[13px] font-bold tracking-[0.26em] text-amber uppercase">
          Press start
        </span>
        <span className="mt-3 font-mono text-[10px] tracking-[0.14em] text-cream/55">
          tap the screen · space · enter
        </span>
      </button>
    );
  }

  if (hud.phase === "intro") {
    return (
      <div key={`intro-${hud.level}`} className={`${base} drop-in bg-[#0e0b12]/62`}>
        <span className="font-mono text-[10px] font-bold tracking-[0.3em] text-teal uppercase">
          Get ready
        </span>
        <span className="marquee-title mt-1 text-[clamp(3rem,13vw,5.5rem)]">
          {String(hud.level).padStart(2, "0")}
        </span>
        <span className="rounded-full border border-cream/30 px-4 py-1.5 font-mono text-[12px] font-bold tracking-[0.2em] text-cream uppercase">
          {hud.levelName}
        </span>
        <span className="mt-3 font-mono text-[10px] tracking-[0.16em] text-cream/60">
          {hud.enemiesLeft} grumblers waiting
        </span>
      </div>
    );
  }

  if (hud.phase === "clear") {
    return (
      <div className={`${base} pop-in bg-[#0e0b12]/55`}>
        <span className="marquee-title text-[clamp(2rem,8vw,3.6rem)]">LEVEL CLEAR</span>
        <span className="tnum glow-teal mt-2 font-mono text-[15px] font-bold tracking-[0.18em]">
          +{String(500 * hud.level + 100 * hud.lives).replace(/\B(?=(\d{3})+(?!\d))/g, ",")} BONUS
        </span>
      </div>
    );
  }

  if (hud.phase === "gameover") {
    return (
      <button
        type="button"
        onClick={onStart}
        className={`${base} w-full cursor-pointer bg-[#0e0b12]/86`}
      >
        <img
          src={gameoverArt}
          alt=""
          className="h-[clamp(56px,15vw,116px)] w-auto rounded-xl border-2 border-cream/20 object-cover shadow-[0_12px_30px_rgba(0,0,0,0.6)] sm:rounded-2xl"
        />
        <span className="marquee-title mt-2 text-[clamp(1.7rem,7vw,3.4rem)] sm:mt-3">
          GAME OVER
        </span>
        <div className="mt-2.5 w-full max-w-[240px] sm:mt-3">
          <StatRow label="Score" value={String(hud.score)} />
          <StatRow label="Best" value={String(hud.best)} />
          <StatRow label="Reached" value={`LV ${hud.level}`} />
        </div>
        <span className="coin mt-3 rounded-full border-2 border-rose bg-rose/15 px-5 py-2 font-mono text-[12px] font-bold tracking-[0.24em] text-rose uppercase sm:mt-4 sm:text-[13px]">
          Play again
        </span>
      </button>
    );
  }

  return null;
}
