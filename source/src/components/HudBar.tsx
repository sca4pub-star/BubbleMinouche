import type { ReactNode } from "react";
import type { Hud } from "../game/types";

function CatIcon({ dim = false }: { dim?: boolean }) {
  return (
    <svg viewBox="0 0 24 22" className="h-[17px] w-[18px] shrink-0" aria-hidden="true">
      <path d="M3.4 8.8 4.5 2.5 9.4 5.8Z" fill={dim ? "#4a4156" : "#E88C3C"} />
      <path d="M20.6 8.8 19.5 2.5 14.6 5.8Z" fill={dim ? "#4a4156" : "#E88C3C"} />
      <circle cx="12" cy="12.7" r="8.3" fill={dim ? "#332b3e" : "#2E2530"} />
      <circle cx="9" cy="11.7" r="2.05" fill={dim ? "#4a4156" : "#F2C14E"} />
      <circle cx="15" cy="11.7" r="2.05" fill={dim ? "#4a4156" : "#F2C14E"} />
      <circle cx="9" cy="11.7" r="0.85" fill="#17131b" />
      <circle cx="15" cy="11.7" r="0.85" fill="#17131b" />
      <path d="M11.15 15.1h1.7l-.85 1.05Z" fill={dim ? "#4a4156" : "#E79A93"} />
    </svg>
  );
}

function Cell({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`readout flex min-w-0 flex-col justify-center gap-[3px] overflow-hidden px-2.5 py-1.5 ${className}`}
    >
      <span className="font-mono text-[8.5px] leading-none font-bold tracking-[0.18em] text-mist uppercase">
        {label}
      </span>
      <div className="flex min-w-0 items-center">{children}</div>
    </div>
  );
}

export default function HudBar({ hud }: { hud: Hud }) {
  const score = String(hud.score).padStart(6, "0");
  const lives = Math.min(hud.lives, 3);
  const extra = Math.max(0, hud.lives - 3);

  return (
    <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-1.5 sm:grid-cols-[1.35fr_1.1fr_0.8fr_0.95fr]">
      <Cell label="Score">
        <span className="tnum glow-amber font-mono text-[17px] leading-none font-bold sm:text-[22px]">
          {score}
        </span>
        {hud.chain > 1 && (
          <span className="chain-chip ml-1.5 rounded-[4px] bg-rose px-1 py-[2px] font-mono text-[10px] leading-none font-bold text-edge">
            ×{hud.chain}
          </span>
        )}
      </Cell>

      <Cell label={`Level ${String(hud.level).padStart(2, "0")}`}>
        <span className="truncate font-mono text-[11px] leading-tight font-bold tracking-tight text-cream sm:text-[12px]">
          {hud.levelName}
        </span>
      </Cell>

      <Cell label="Grumblers" className="hidden sm:flex">
        <span className="tnum font-mono text-[19px] leading-none font-bold text-cream">
          {String(hud.enemiesLeft).padStart(2, "0")}
        </span>
      </Cell>

      <Cell label="Lives">
        <div className="flex items-center gap-[4px]">
          {Array.from({ length: lives }, (_, i) => (
            <CatIcon key={i} />
          ))}
          {extra > 0 && (
            <span className="tnum font-mono text-[11px] font-bold text-mist">+{extra}</span>
          )}
          {hud.lives === 0 && (
            <span className="font-mono text-[11px] font-bold tracking-widest text-rose">NONE</span>
          )}
        </div>
      </Cell>
    </div>
  );
}
