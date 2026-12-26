// The pieces the looks of every section share: the arrow of a link, the button that opens
// the rest of a list, the buttons of a rail. Class names and helpers are in kit.ts.

import type { ReactNode } from "react";

/** The arrow of a link that leaves the site. */
export function Out({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path d="M7 17 17 7M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The button that opens the rest of a list. It goes under its list, in the middle, like
 * "Show all projects" under its pile.
 */
export function SeeAll({ onClick, children, className = "mt-10" }: { onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <div className={`flex justify-center ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className="btn btn-line inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {children}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

/** A round button with an arrow, for a rail that is moved sideways: "back" or "on". */
export function RailButton({ to, label, disabled, onClick }: { to: "back" | "on"; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      data-liquid
      className="liquid grid size-11 place-items-center rounded-full outline-offset-2 transition-opacity focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-35"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`size-5 ${to === "back" ? "rotate-180" : ""}`} aria-hidden>
        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
