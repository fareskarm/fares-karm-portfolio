import { useState } from "react";
import type { Logo, PageSettings, Tab } from "@/content/page";
import PictureTools from "../../PictureTools";
import { s } from "../../strings";
import { Choice, Field, Panel, Switch } from "../../ui";

const t = s.identity;
type Kind = "builtIn" | "own";

/** A picture chosen for a slot: shown small with a way to take it out, then the two ways to choose one. */
function Picture({ value, empty, onChange }: { value: string; empty: string; onChange: (next: string) => void }) {
  return (
    <div>
      {value ? (
        <div className="flex items-center gap-3">
          <span className="grid h-16 min-w-16 place-items-center rounded-xl border border-line bg-fg/5 px-3">
            <img src={value} alt="" className="max-h-10 max-w-40 object-contain" />
          </span>
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-full px-3 py-2 text-sm font-medium text-muted underline-offset-4 outline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t.logo.remove}
          </button>
        </div>
      ) : (
        <p className="text-sm font-semibold">{empty}</p>
      )}
      <PictureTools onPick={onChange} />
    </div>
  );
}

/** The logo and the name beside it, then what the browser's tab shows. */
export default function LogoPanel({ page, set }: { page: PageSettings; set: (patch: Partial<PageSettings>) => void }) {
  const { logo, tab, look } = page;
  const setLogo = (patch: Partial<Logo>) => set({ logo: { ...logo, ...patch } });
  const setTab = (patch: Partial<Tab>) => set({ tab: { ...tab, ...patch } });

  // "My own" picked before a picture is there: the built-in one stays until one arrives.
  const [wantsLogo, setWantsLogo] = useState(false);
  const [wantsLight, setWantsLight] = useState(false);
  const [wantsIcon, setWantsIcon] = useState(false);
  // His pictures, kept while the built-in choice is on, so coming back does not ask again.
  const [keptLogo, setKeptLogo] = useState(logo);
  const [keptIcon, setKeptIcon] = useState(tab.icon);

  const logoKind: Kind = logo.src || wantsLogo ? "own" : "builtIn";
  const iconKind: Kind = tab.icon || wantsIcon ? "own" : "builtIn";
  const lightOn = !!logo.light || wantsLight;

  return (
    <>
      <Panel title={t.logo.title}>
        <Choice<Kind>
          title={t.logo.which}
          value={logoKind}
          options={t.logo.kinds}
          notes={t.logo.notes}
          onChange={(next) => {
            if (logo.src) setKeptLogo(logo);
            setWantsLogo(next === "own");
            setLogo(next === "own" ? (logo.src ? logo : keptLogo) : { src: "", light: "" });
          }}
        >
          {logoKind === "own" && (
            <Picture
              value={logo.src}
              empty={t.logo.none}
              onChange={(src) => {
                // Taking the picture out leaves the choice on, waiting for another.
                if (!src) setWantsLogo(true);
                setLogo(src ? { src } : { src, light: "" });
              }}
            />
          )}
          {/* Only once there is a logo, and only on a site that has a light look. */}
          {logoKind === "own" && logo.src && look.modes !== "dark" && (
            <div>
              <Switch
                label={t.logo.light}
                hint={t.logo.lightHint}
                checked={lightOn}
                onChange={(on) => {
                  setWantsLight(on);
                  if (!on) setLogo({ light: "" });
                }}
              />
              {lightOn && (
                <div className="mt-3">
                  <Picture
                    value={logo.light}
                    empty={t.logo.lightNone}
                    onChange={(light) => {
                      if (!light) setWantsLight(true);
                      setLogo({ light });
                    }}
                  />
                </div>
              )}
            </div>
          )}
          {logoKind === "own" && logo.src && (
            <Switch label={t.logo.hasName} hint={t.logo.hasNameHint} checked={logo.hasName} onChange={(hasName) => setLogo({ hasName })} />
          )}
        </Choice>

        <Field label={t.logo.name} hint={t.logo.nameHint}>
          {({ id, describedBy }) => (
            <input
              id={id}
              value={page.name}
              onChange={(event) => set({ name: event.target.value })}
              aria-describedby={describedBy}
              className="control-input"
            />
          )}
        </Field>
        <p className="text-sm leading-relaxed text-muted">{t.logo.where}</p>
      </Panel>

      <Panel title={t.tab.title}>
        <Field label={t.tab.text} hint={t.tab.textHint}>
          {({ id, describedBy }) => (
            <input
              id={id}
              value={tab.title}
              onChange={(event) => setTab({ title: event.target.value })}
              aria-describedby={describedBy}
              className="control-input"
            />
          )}
        </Field>
        <Choice<Kind>
          title={t.tab.icon}
          value={iconKind}
          options={t.tab.kinds}
          notes={t.tab.notes}
          onChange={(next) => {
            if (tab.icon) setKeptIcon(tab.icon);
            setWantsIcon(next === "own");
            setTab({ icon: next === "own" ? tab.icon || keptIcon : "" });
          }}
        >
          {iconKind === "own" && (
            <Picture
              value={tab.icon}
              empty={t.tab.none}
              onChange={(icon) => {
                if (!icon) setWantsIcon(true);
                setTab({ icon });
              }}
            />
          )}
        </Choice>
        <p className="text-sm leading-relaxed text-muted">{t.tab.google}</p>
      </Panel>
    </>
  );
}
