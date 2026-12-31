import type { ReactNode } from "react";
import { ENEMY_TYPES, type EnemyType, type Hud } from "../game/types";

const ORDER: EnemyType[] = ["puff", "scurry", "grumpy", "floaty"];
const UNLOCK: Record<EnemyType, number> = { puff: 1, scurry: 2, grumpy: 4, floaty: 6 };

function Grumbler({ type }: { type: EnemyType }) {
  const cfg = ENEMY_TYPES[type];
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0" aria-hidden="true">
      {type === "floaty" ? (
        <path
          d="M7 24c0 8 6 13 15 13s15-5 15-13"
          fill={cfg.dark}
          opacity="0.85"
        />
      ) : (
        <>
          <ellipse cx="15" cy="36" rx="5.5" ry="4.2" fill={cfg.dark} />
          <ellipse cx="29" cy="36" rx="5.5" ry="4.2" fill={cfg.dark} />
        </>
      )}
      {type === "scurry" && (
        <>
          <path d="M14 9 11 1l7 5Z" fill={cfg.color} stroke={cfg.dark} strokeWidth="1.6" />
          <path d="M30 9 33 1l-7 5Z" fill={cfg.color} stroke={cfg.dark} strokeWidth="1.6" />
        </>
      )}
      {type === "puff" && (
        <>
          <circle cx="11" cy="10" r="5" fill={cfg.color} stroke={cfg.dark} strokeWidth="1.6" />
          <circle cx="33" cy="10" r="5" fill={cfg.color} stroke={cfg.dark} strokeWidth="1.6" />
        </>
      )}
      {type === "grumpy" && (
        <path d="M16 7 22 0l7 8Z" fill={cfg.light} stroke={cfg.dark} strokeWidth="1.6" />
      )}
      <path
        d="M22 5c9 0 16 6.4 16 15.4S31 36 22 36 6 29.8 6 20.8 13 5 22 5Z"
        fill={cfg.color}
        stroke={cfg.dark}
        strokeWidth="2"
      />
      <ellipse cx="15" cy="12" rx="5" ry="3" fill="rgba(255,255,255,0.45)" transform="rotate(-22 15 12)" />
      <ellipse cx="22" cy="30" rx="9" ry="5" fill={cfg.light} opacity="0.5" />
      <circle cx="16.5" cy="19.5" r="5" fill="#FFFDF7" />
      <circle cx="27.5" cy="19.5" r="5" fill="#FFFDF7" />
      <circle cx="17.7" cy="20" r="2.4" fill="#241E2B" />
      <circle cx="28.7" cy="20" r="2.4" fill="#241E2B" />
      {type === "grumpy" ? (
        <>
          <path d="M12 14.5 20 17M32 14.5 24 17" stroke="#241E2B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 27a5 5 0 0 1 10 0" fill="none" stroke="#241E2B" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <path d="M18.5 26.5a4.5 4.5 0 0 0 7 0" fill="none" stroke="#241E2B" strokeWidth="2" strokeLinecap="round" />
      )}
      <ellipse cx="11" cy="24.5" rx="3" ry="2" fill="#F291B8" opacity="0.45" />
      <ellipse cx="33" cy="24.5" rx="3" ry="2" fill="#F291B8" opacity="0.45" />
    </svg>
  );
}

function Key({ children }: { children: ReactNode }) {
  return <span className="keycap">{children}</span>;
}

export default function Rail({ hud }: { hud: Hud }) {
  return (
    <div className="flex flex-col gap-4">
      {/* ------------------------------------------------ instruction sticker */}
      <div className="sticker -rotate-[0.7deg] p-3.5">
        <div className="sticker-rule p-3">
          <p className="font-mono text-[9px] font-bold tracking-[0.26em] text-[#93866f] uppercase">
            Instruction card
          </p>
          <h2 className="mt-1 text-[27px] leading-none font-bold tracking-tight">Trap. Pop. Chain.</h2>

          <ul className="mt-3.5 space-y-2">
            <li className="grid grid-cols-[1fr_auto] items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Key>←</Key>
                <Key>→</Key>
                <span className="self-center font-mono text-[10px] text-[#7a7060]">/</span>
                <Key>A</Key>
                <Key>D</Key>
              </div>
              <span className="font-mono text-[10px] font-bold tracking-[0.16em]">MOVE</span>
            </li>
            <li className="grid grid-cols-[1fr_auto] items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Key>SPACE</Key>
                <span className="self-center font-mono text-[10px] text-[#7a7060]">/</span>
                <Key>↑</Key>
              </div>
              <span className="font-mono text-[10px] font-bold tracking-[0.16em]">JUMP</span>
            </li>
            <li className="grid grid-cols-[1fr_auto] items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Key>J</Key>
                <span className="self-center font-mono text-[10px] text-[#7a7060]">/</span>
                <Key>Z</Key>
                <span className="self-center font-mono text-[10px] text-[#7a7060]">/</span>
                <Key>SHIFT</Key>
              </div>
              <span className="font-mono text-[10px] font-bold tracking-[0.16em]">BLOW</span>
            </li>
          </ul>

          <p className="mt-3.5 border-t-2 border-dashed border-[#241e2b]/30 pt-2.5 text-[12.5px] leading-snug font-medium">
            Blow a bubble to trap a grumbler, then touch the floating film to pop it. Pops landing
            within three seconds chain — all the way to <b>×8</b>.
          </p>
          <p className="mt-2 font-mono text-[10px] leading-snug tracking-[0.06em] text-[#7a7060] uppercase">
            Touch controls live on the cabinet below.
          </p>
        </div>
      </div>

      {/* ------------------------------------------------------- bestiary card */}
      <div className="card-dark p-4">
        <div className="flex items-baseline justify-between">
          <h3 className="font-mono text-[10px] font-bold tracking-[0.24em] text-teal uppercase">
            Bestiary
          </h3>
          <span className="font-mono text-[9px] tracking-[0.18em] text-mist uppercase">
            {hud.enemiesLeft} on screen
          </span>
        </div>
        <ul className="mt-2 divide-y divide-[#3b3348]">
          {ORDER.map((t) => (
            <li key={t} className="flex items-center gap-3 py-2.5">
              <Grumbler type={t} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-2 text-[15px] leading-tight font-semibold">
                  {ENEMY_TYPES[t].name}
                  <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-amber uppercase">
                    lv {UNLOCK[t]}+
                  </span>
                </p>
                <p className="font-mono text-[10.5px] leading-snug text-mist">
                  {ENEMY_TYPES[t].blurb}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ---------------------------------------------------------- run stats */}
      <div className="card-dark grid grid-cols-3 gap-2 p-4 text-center">
        {[
          { label: "Best", value: hud.best },
          { label: "Last run", value: hud.lastRun },
          { label: "Level", value: hud.level },
        ].map((s) => (
          <div key={s.label}>
            <p className="tnum glow-amber font-mono text-[21px] leading-none font-bold">
              {String(s.value).padStart(4, "0")}
            </p>
            <p className="mt-1.5 font-mono text-[8.5px] font-bold tracking-[0.2em] text-mist uppercase">
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
