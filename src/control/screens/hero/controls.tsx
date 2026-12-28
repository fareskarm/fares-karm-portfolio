// The studio's own controls: a slider, a card with a moving sample, a picture that is
// changed and never taken out, and the block that sets colour and effects.

import { useId, useState, type ReactNode } from "react";
import { CUTS, EFFECTS, GRADES, type Cut, type EffectId, type EffectSet, type Grade } from "@/content/hero-film";
import PictureTools from "../../PictureTools";
import { s } from "../../strings";
import { Chip, SearchBox } from "../../ui";
import Sample from "./Sample";

const t = s.hero.studio;

export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  shown,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** The value in words. */
  shown: string;
  hint?: string;
  onChange: (next: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-xs text-muted">
          {shown}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 block w-full accent-[var(--accent)]"
      />
      {hint && <p className="mt-1 text-sm leading-snug text-muted">{hint}</p>}
    </div>
  );
}

/** A choice shown as a moving sample with its name. */
export function SampleCard({ on, name, about, onClick, children }: { on: boolean; name: string; about?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-xl border-2 p-1.5 text-left outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
        on ? "border-accent bg-accent/10" : "border-line hover:border-accent"
      }`}
    >
      {children}
      <span className="mt-1.5 block px-1 text-sm font-semibold leading-tight">{name}</span>
      {about && <span className="mt-0.5 block px-1 pb-1 text-xs leading-snug text-muted">{about}</span>}
    </button>
  );
}

/** Every cut as a moving sample. `own`: a first card that leaves the choice to the film. */
export function CutPicker({
  shots,
  value,
  mix,
  own,
  onPick,
}: {
  shots: HTMLCanvasElement[];
  value: Cut | "mix" | undefined;
  /** Offers "Mix them all". */
  mix?: boolean;
  own?: ReactNode;
  onPick: (cut: Cut | "mix") => void;
}) {
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const list = [...(mix ? (["mix"] as const) : []), ...CUTS].filter((cut) => t.cuts[cut].toLowerCase().includes(asked));
  return (
    <div>
      <SearchBox value={search} onChange={setSearch} label={t.findCut} className="sm:!w-full" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {!asked && own}
        {list.map((cut) => (
          <SampleCard key={cut} on={value === cut} name={t.cuts[cut]} onClick={() => onPick(cut)}>
            <Sample shots={shots} story="cuts" cut={cut} />
          </SampleCard>
        ))}
      </div>
      {list.length === 0 && <p className="mt-3 text-sm text-muted">{t.noCut}</p>}
    </div>
  );
}

const groups: Record<string, EffectId[]> = {
  light: ["vignette", "glow", "leak", "bokeh", "embers"],
  camera: ["handheld", "breathe", "mouse"],
  film: ["grain", "reel", "bars", "scan"],
  weather: ["snow", "rain", "fog"],
};

/** The colour of the picture and what lies over it. An effect that is on shows its strength. */
export function EffectPicker({
  grade,
  effects,
  onGrade,
  onEffects,
}: {
  grade: Grade;
  effects: EffectSet;
  onGrade: (next: Grade) => void;
  onEffects: (next: EffectSet) => void;
}) {
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const found = EFFECTS.filter((id) => t.effects[id].toLowerCase().includes(asked));
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold">{t.grade}</p>
        <div role="group" aria-label={t.grade} className="mt-2 flex flex-wrap gap-1.5">
          {GRADES.map((id) => (
            <Chip key={id} small on={grade === id} onClick={() => onGrade(id)}>
              {t.grades[id]}
            </Chip>
          ))}
        </div>
      </div>
      <SearchBox value={search} onChange={setSearch} label={t.findEffect} className="sm:!w-full" />
      {found.length === 0 && <p className="text-sm text-muted">{t.noEffect}</p>}
      {Object.entries(groups).map(([group, all]) => {
        const ids = all.filter((id) => found.includes(id));
        if (ids.length === 0) return null;
        const active = ids.filter((id) => effects[id]);
        return (
          <div key={group}>
            <p className="text-sm font-semibold">{t.effectGroups[group]}</p>
            <div role="group" aria-label={t.effectGroups[group]} className="mt-2 flex flex-wrap gap-1.5">
              {ids.map((id) => (
                <Chip
                  key={id}
                  small
                  on={!!effects[id]}
                  onClick={() => {
                    const { [id]: was, ...rest } = effects;
                    onEffects(was ? rest : { ...rest, [id]: 50 });
                  }}
                >
                  {t.effects[id]}
                </Chip>
              ))}
            </div>
            {active.length > 0 && (
              <div className="mt-3 space-y-3 border-l-2 border-accent/40 pl-4">
                {active.map((id) => (
                  <Slider
                    key={id}
                    label={t.effects[id]}
                    min={5}
                    step={5}
                    value={effects[id] ?? 0}
                    shown={t.percent(effects[id] ?? 0)}
                    onChange={(strength) => onEffects({ ...effects, [id]: strength })}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The picture that is there, and the ways to put another in its place. */
export function Picture({ label, hint, src, onPick }: { label: string; hint?: string; src?: string; onPick: (src: string) => void }) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="mt-1 text-sm leading-snug text-muted">{hint}</p>}
      {src && <img src={src} alt="" className="mt-2 max-h-40 w-full rounded-xl border border-line bg-[#05080f] object-contain" />}
      <PictureTools onPick={onPick} />
    </div>
  );
}
