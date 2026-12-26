import { useEffect, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import { showsName, type PageSettings } from "@/content/page";
import { loadSkin, lookVariables } from "@/content/theme";
import { s } from "../../strings";
import { Chip, IconButton, Kicker } from "../../ui";

const t = s.identity.preview;

/**
 * A handful of the site's pieces in the identity being edited: the browser's tab, the
 * header, the three kinds of text, a card, and the buttons at rest and under the mouse.
 * It wears the draft's own colours and fonts in the look picked on it, whatever the
 * dashboard around it wears, so both looks can be checked from one place.
 */
export default function Preview({ page }: { page: PageSettings }) {
  const { look, theme, logo, tab, skin } = page;
  // The dashboard does not wear the site theme, so its font has to be asked for here.
  useEffect(() => loadSkin(skin), [skin]);
  // Starts on the look the dashboard is in.
  const [picked, setPicked] = useState<"dark" | "light">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
  // Over the form on a narrow screen it would cover half of it, so there it starts folded.
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 1100px)").matches);
  const side = look.modes === "both" ? picked : look.modes;
  const palette = theme[side];
  const picture = side === "light" && logo.light ? logo.light : logo.src;
  const button = "rounded-full px-3.5 py-2 text-xs font-semibold";

  return (
    <aside aria-label={t.title} className="rounded-3xl border border-line bg-surface p-3 shadow-xl">
      <div className="flex min-h-9 items-center gap-1.5 pl-2">
        <Kicker>{t.title}</Kicker>
        <div className="ml-auto flex gap-1.5">
          {look.modes === "both" &&
            (["dark", "light"] as const).map((mode) => (
              <Chip key={mode} small on={side === mode} onClick={() => setPicked(mode)}>
                {t[mode]}
              </Chip>
            ))}
        </div>
        {/* On a narrow screen the preview rides along over the form, so it can be folded away. */}
        <IconButton label={open ? t.hide : t.show} aria-expanded={open} onClick={() => setOpen(!open)} className="min-[1100px]:hidden">
          {open ? <ChevronUp className="size-5" aria-hidden /> : <ChevronDown className="size-5" aria-hidden />}
        </IconButton>
      </div>

      {/* Beside the form it is always open: the fold is only for a narrow screen. */}
      <div className={open ? "" : "hidden min-[1100px]:block"}>
        <div
          style={lookVariables(theme, side) as CSSProperties}
          data-skin={skin === "studio" ? undefined : skin}
          className="mt-3 overflow-hidden rounded-2xl border border-line bg-bg font-sans text-fg transition-colors"
        >
          {/* The browser's tab. */}
          <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
            <img src={tab.icon || "/favicon.svg"} alt="" className="size-4 shrink-0 rounded-[3px] object-contain" />
            <span className="truncate text-xs">{tab.title}</span>
          </div>

          <div className="space-y-3 p-4">
            {/* The header. */}
            <div className="flex items-center gap-2 rounded-full border border-line bg-surface/60 py-1.5 pl-3 pr-4 text-xs font-semibold">
              {picture ? <img src={picture} alt="" className="h-4 w-auto max-w-24 object-contain" /> : <LogoMark className="h-4 w-auto shrink-0" />}
              {showsName(page) && <span className="truncate">{page.name}</span>}
              <span className="ml-auto flex shrink-0 gap-3 font-medium text-muted">
                {t.links.map((link) => (
                  <span key={link}>{link}</span>
                ))}
              </span>
            </div>

            <p className="pt-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-accent">{t.kicker}</p>
            <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight">{t.heading}</h2>
            <p className="text-sm leading-relaxed">
              {t.body} <span className="text-muted">{t.quiet}</span>
            </p>

            <div className="glass rounded-xl p-3">
              <p className="text-sm font-bold">{t.card}</p>
              <p className="mt-0.5 text-xs text-muted">{t.cardNote}</p>
              <div className="mt-2.5 flex gap-1.5">
                {Object.entries(theme.brand).map(([name, colour]) => (
                  <span key={name} className="size-4 rounded-full border border-line" style={{ background: colour }} />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={`btn btn-solid ${button}`}>
                {t.button}
              </button>
              {/* The same button as it is under the mouse, held still. */}
              <span className={button} style={{ background: palette.buttonHover, color: palette.buttonHoverText }}>
                {t.hover}
              </span>
              <button type="button" className={`btn btn-line ${button}`}>
                {t.outline}
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
