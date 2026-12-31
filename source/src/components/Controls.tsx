import type { PointerEvent as RPointerEvent } from "react";

export type InputKey = "left" | "right" | "jump" | "bubble";

interface Props {
  onHold: (key: InputKey, down: boolean) => void;
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path
        d={dir === "left" ? "M15.5 5 8 12l7.5 7" : "M8.5 5 16 12l-7.5 7"}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Controls({ onHold }: Props) {
  const hold = (key: InputKey) => ({
    type: "button" as const,
    onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      onHold(key, true);
    },
    onPointerUp: () => onHold(key, false),
    onPointerCancel: () => onHold(key, false),
    onPointerLeave: () => onHold(key, false),
    onLostPointerCapture: () => onHold(key, false),
    onContextMenu: (e: RPointerEvent<HTMLButtonElement>) => e.preventDefault(),
  });

  return (
    <div className="mt-3 rounded-2xl border-2 border-edge bg-linear-to-b from-panel2 to-panel px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between gap-3">
        {/* steering */}
        <div className="flex gap-2">
          <button
            {...hold("left")}
            aria-label="Move left"
            className="pad-key grid h-14 w-14 place-items-center rounded-xl sm:h-16 sm:w-16"
          >
            <Arrow dir="left" />
          </button>
          <button
            {...hold("right")}
            aria-label="Move right"
            className="pad-key grid h-14 w-14 place-items-center rounded-xl sm:h-16 sm:w-16"
          >
            <Arrow dir="right" />
          </button>
        </div>

        {/* coin slot */}
        <div className="hidden flex-col items-center gap-1.5 md:flex">
          <div className="h-1.5 w-16 rounded-full bg-edge shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)]" />
          <span className="font-mono text-[8.5px] font-bold tracking-[0.24em] text-mist uppercase">
            1 coin 1 play
          </span>
        </div>

        {/* action buttons */}
        <div className="flex items-end gap-3">
          <div className="flex flex-col items-center gap-1.5">
            <button
              {...hold("jump")}
              aria-label="Jump"
              className="btn-cap h-[58px] w-[58px] font-mono text-[10px] font-bold tracking-[0.12em] sm:h-[66px] sm:w-[66px] sm:text-[11px]"
              style={{ ["--cap" as string]: "#7FD4D8", ["--cap-dark" as string]: "#3f8f92" }}
            >
              JUMP
            </button>
            <span className="font-mono text-[8px] font-bold tracking-[0.18em] text-mist uppercase">
              space
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <button
              {...hold("bubble")}
              aria-label="Blow bubble"
              className="btn-cap h-[58px] w-[58px] font-mono text-[10px] font-bold tracking-[0.12em] sm:h-[66px] sm:w-[66px] sm:text-[11px]"
              style={{ ["--cap" as string]: "#F291B8", ["--cap-dark" as string]: "#a84c74" }}
            >
              BLOW
            </button>
            <span className="font-mono text-[8px] font-bold tracking-[0.18em] text-mist uppercase">
              j
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
