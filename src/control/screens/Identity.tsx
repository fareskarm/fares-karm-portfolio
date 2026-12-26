import { useId, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { builtInPage, type Look, type PageSettings } from "@/content/page";
import { contrast, type Palette, type Skin, type Theme } from "@/content/theme";
import { useDraft } from "../draftContext";
import { unreadable } from "../readable";
import { s } from "../strings";
import { Choice, Panel, ScreenHead } from "../ui";
import FontsPanel from "./identity/FontsPanel";
import LogoPanel from "./identity/LogoPanel";
import Preview from "./identity/Preview";
import RandomRow from "./RandomRow";

const t = s.identity;
const HEX = /^#[0-9a-f]{6}$/i;
const grid = "mt-3 grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-4";

/** One colour: a swatch that opens the computer's colour picker, and its code to type or paste. */
function Colour({ label, value, onChange }: { label: string; value: string; onChange: (next: string) => void }) {
  const id = useId();
  // What is being typed, which may not be a whole colour yet.
  const [typed, setTyped] = useState<string | null>(null);
  const shown = typed ?? value;
  const bad = typed !== null && !HEX.test(typed.trim());

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => {
            setTyped(null);
            onChange(event.target.value);
          }}
          aria-label={label}
          className="size-11 shrink-0 cursor-pointer rounded-xl border border-line bg-transparent p-1"
        />
        <input
          id={id}
          value={shown}
          spellCheck={false}
          onChange={(event) => {
            const next = event.target.value.trim();
            setTyped(event.target.value);
            if (HEX.test(next)) onChange(next.toLowerCase());
          }}
          onBlur={() => !bad && setTyped(null)}
          aria-invalid={bad}
          className="control-input font-mono !text-sm"
        />
      </div>
      {bad && <p className="mt-1.5 text-sm font-medium text-[var(--danger)]">{t.colours.bad}</p>}
    </div>
  );
}

const PAGE: (keyof Palette)[] = ["bg", "surface", "fg", "muted", "accent"];
const BUTTON: (keyof Palette)[] = ["button", "buttonText", "buttonHover", "buttonHoverText"];
/** Each colour that is read as words, with what it is read on. */
const READ: [keyof Palette, keyof Palette, string][] = [
  ["fg", "bg", t.colours.onPage],
  ["muted", "bg", t.colours.onPage],
  ["accent", "bg", t.colours.onPage],
  ["buttonText", "button", t.colours.onButton],
  ["buttonHoverText", "buttonHover", t.colours.onHover],
];

/** The colours of one look, with a warning for any words that would be hard to read. */
function LookColours({ title, palette, onChange }: { title: string; palette: Palette; onChange: (next: Palette) => void }) {
  const weak = READ.filter(([words, under]) => contrast(palette[words], palette[under]) < 4.5);
  const colours = (keys: (keyof Palette)[]) =>
    keys.map((key) => (
      <Colour key={key} label={t.colours.names[key]} value={palette[key]} onChange={(value) => onChange({ ...palette, [key]: value })} />
    ));

  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="text-base font-extrabold tracking-tight">{title}</p>
      <p className="mt-4 text-sm font-semibold text-muted">{t.colours.page}</p>
      <div className={grid}>{colours(PAGE)}</div>
      <p className="mt-6 text-sm font-semibold text-muted">{t.colours.buttons}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{t.colours.buttonsHint}</p>
      <div className={grid}>{colours(BUTTON)}</div>
      {weak.map(([words, under, on]) => (
        <p key={words} role="alert" className="mt-3 flex items-start gap-2 text-sm font-medium text-[var(--danger)]">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.colours.weak(t.colours.names[words], on, contrast(palette[words], palette[under]).toFixed(1))}
        </p>
      ))}
      {unreadable(palette) && <p className="mt-3 text-sm leading-relaxed text-muted">{t.colours.kept}</p>}
    </div>
  );
}

/** The logo and name, the browser's tab, dark and light, the colours and the fonts, beside a small live preview. */
export default function Identity() {
  const { content, change } = useDraft();
  const { page } = content;
  const { look, theme } = page;
  const set = (patch: Partial<PageSettings>) => change((now) => ({ ...now, page: { ...now.page, ...patch } }));
  const setTheme = (patch: Partial<Theme>) => set({ theme: { ...theme, ...patch } });
  const colours = ({ brand, light, dark }: Theme) => JSON.stringify({ brand, light, dark });
  const builtIn = colours(theme) === colours(builtInPage.theme);

  return (
    <div>
      <ScreenHead kicker={s.groups.site} title={t.title} lead={t.note} />

      <div className="mt-8 min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,1fr)_19rem] min-[1100px]:items-start min-[1100px]:gap-5">
        {/* Beside the form on a wide screen; over it, and following the scroll, on a narrow one. */}
        <div className="sticky top-[7.5rem] z-20 mb-4 sm:top-[4.75rem] min-[1100px]:order-2 min-[1100px]:mb-0">
          <Preview page={page} />
        </div>

        <div className="min-w-0 space-y-4">
          <LogoPanel page={page} set={set} />

          <Panel title={t.skin.title}>
            <Choice<Skin> title={t.skin.which} value={page.skin} options={t.skin.options} notes={t.skin.notes} onChange={(skin) => set({ skin })}>
              {/* Only a theme other than the site's own takes anything over. */}
              {page.skin !== "studio" && <p className="text-sm leading-relaxed text-muted">{t.skin.sets}</p>}
            </Choice>
            <RandomRow name="skin" />
            <p className="text-sm leading-relaxed text-muted">
              {t.skin.keeps} {t.skin.dashboard}
            </p>
          </Panel>

          <Panel title={t.look.title}>
            <Choice<Look["modes"]>
              title={t.look.which}
              value={look.modes}
              options={t.look.modes}
              notes={t.look.notes}
              onChange={(modes) => set({ look: { ...look, modes } })}
            >
              {/* Only a site with both looks has a first one to choose. */}
              {look.modes === "both" && (
                <div>
                  <Choice<Look["first"]>
                    title={t.look.first}
                    value={look.first}
                    options={t.look.firsts}
                    onChange={(first) => set({ look: { ...look, first } })}
                  />
                  <p className="mt-3 text-sm leading-relaxed text-muted">{t.look.firstNote}</p>
                </div>
              )}
            </Choice>
          </Panel>

          <Panel title={t.colours.title}>
            <div>
              <p className="text-sm font-semibold">{t.colours.brand}</p>
              <p className="mt-1 text-sm text-muted">{t.colours.brandHint}</p>
              <div className={grid}>
                {(Object.keys(theme.brand) as (keyof Theme["brand"])[]).map((key) => (
                  <Colour
                    key={key}
                    label={t.colours.names[key]}
                    value={theme.brand[key]}
                    onChange={(value) => setTheme({ brand: { ...theme.brand, [key]: value } })}
                  />
                ))}
              </div>
            </div>
            {/* A site with one look has only that look's colours to set. */}
            {look.modes !== "light" && <LookColours title={t.colours.dark} palette={theme.dark} onChange={(dark) => setTheme({ dark })} />}
            {look.modes !== "dark" && <LookColours title={t.colours.light} palette={theme.light} onChange={(light) => setTheme({ light })} />}
            <div className="flex justify-end">
              {builtIn ? (
                <p className="text-sm text-muted">{t.colours.same}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setTheme({ brand: builtInPage.theme.brand, light: builtInPage.theme.light, dark: builtInPage.theme.dark })}
                  className="btn btn-line rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {t.colours.reset}
                </button>
              )}
            </div>
          </Panel>

          <FontsPanel theme={theme} setTheme={setTheme} />
        </div>
      </div>
    </div>
  );
}
