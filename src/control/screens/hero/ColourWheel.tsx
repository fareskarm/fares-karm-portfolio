import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { s } from "../../strings";

const t = s.hero.studio;
const HEX = /^#?[0-9a-f]{6}$/i;

/** Hue in degrees, saturation and brightness from 0 to 1. */
type Hsv = { h: number; s: number; v: number };

function toHex({ h, s: sat, v }: Hsv) {
  const part = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * sat * Math.max(0, Math.min(k, 4 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${part(5)}${part(3)}${part(1)}`;
}

function toHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const span = v - Math.min(r, g, b);
  const h = !span ? 0 : v === r ? ((g - b) / span + 6) % 6 : v === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return { h: h * 60, s: v ? span / v : 0, v };
}

/** A colour wheel: hue goes round it, its middle is white, and a slider under it takes the colour down to black. */
export default function ColourWheel({ label, value, swatches, onChange }: { label: string; value: string; swatches: { hex: string; name: string }[]; onChange: (hex: string) => void }) {
  const id = useId();
  const disc = useRef<HTMLDivElement>(null);
  const [kept, setKept] = useState<Hsv>(() => toHsv(value));
  // What is being typed, which may not be a whole colour yet.
  const [typed, setTyped] = useState<string | null>(null);
  // Black and grey have no hue of their own: the wheel remembers where it stood, unless the colour was changed elsewhere.
  const hsv = toHex(kept) === value ? kept : toHsv(value);
  const bad = typed !== null && !HEX.test(typed.trim());

  const set = (next: Hsv) => {
    setKept(next);
    setTyped(null);
    onChange(toHex(next));
  };
  const point = (event: PointerEvent) => {
    const box = disc.current!.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    // From black, the first touch would show nothing: it starts from full light.
    set({ h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(x, y) * 2), v: hsv.v < 0.05 ? 1 : hsv.v });
  };
  const onKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 3;
    const turn = { ArrowRight: step, ArrowLeft: -step }[event.key];
    const out = { ArrowUp: step, ArrowDown: -step }[event.key];
    if (!turn && !out) return;
    event.preventDefault();
    set({ ...hsv, h: (hsv.h + (turn ?? 0) + 360) % 360, s: Math.min(1, Math.max(0, hsv.s + (out ?? 0) / 100)) });
  };
  const angle = (hsv.h * Math.PI) / 180;

  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <div
          ref={disc}
          role="slider"
          tabIndex={0}
          aria-label={t.wheel}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
          aria-valuetext={value}
          onKeyDown={onKey}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            point(event);
          }}
          onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && point(event)}
          className="relative size-40 shrink-0 cursor-crosshair touch-none rounded-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
          style={{ background: "radial-gradient(closest-side, #fff, transparent), conic-gradient(from 90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
        >
          <span aria-hidden className="absolute inset-0 rounded-full bg-black" style={{ opacity: (1 - hsv.v) * 0.85 }} />
          <span
            aria-hidden
            className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.6)]"
            style={{ left: `${50 + Math.cos(angle) * hsv.s * 50}%`, top: `${50 + Math.sin(angle) * hsv.s * 50}%`, background: value }}
          />
        </div>
        <div className="min-w-36 flex-1 space-y-4">
          <div>
            <label htmlFor={`${id}-code`} className="text-sm font-semibold">
              {t.code}
            </label>
            <input
              id={`${id}-code`}
              value={typed ?? value}
              spellCheck={false}
              aria-invalid={bad}
              onChange={(event) => {
                const next = event.target.value.trim().toLowerCase();
                setTyped(event.target.value);
                if (HEX.test(next)) onChange(next.startsWith("#") ? next : `#${next}`);
              }}
              onBlur={() => setTyped(null)}
              className="control-input mt-1.5 font-mono !text-sm"
            />
          </div>
          <div role="group" aria-label={t.brandColours} className="flex flex-wrap gap-2">
            {swatches.map(({ hex, name }) => (
              <button
                key={hex}
                type="button"
                aria-pressed={value === hex}
                aria-label={name}
                title={name}
                onClick={() => set(toHsv(hex))}
                className={`size-7 rounded-full border-2 outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent ${value === hex ? "border-accent ring-2 ring-accent" : "border-line"}`}
                style={{ background: hex }}
              />
            ))}
          </div>
        </div>
      </div>
      <label htmlFor={`${id}-v`} className="mt-4 block text-sm font-semibold">
        {t.brightness}
      </label>
      <input
        id={`${id}-v`}
        type="range"
        min={0}
        max={100}
        value={Math.round(hsv.v * 100)}
        aria-valuetext={t.percent(Math.round(hsv.v * 100))}
        onChange={(event) => set({ ...hsv, v: Number(event.target.value) / 100 })}
        className="mt-2 block w-full accent-[var(--accent)]"
      />
    </div>
  );
}
