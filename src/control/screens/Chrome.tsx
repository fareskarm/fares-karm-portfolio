import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, Moon, Music2, Pencil } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import SiteMenu, { MenuIcon } from "@/components/SiteMenu";
import { FOOTER_LOOKS, HEADER_LOOKS, oneOf } from "@/content/looks";
import { menuTone, shownLinks, showsName, type PageLink, type PageSettings } from "@/content/page";
import { getPublished } from "@/content/store";
import { useDraft } from "../draftContext";
import { go } from "../route";
import { sectionChoices } from "../sections";
import { s } from "../strings";
import { Choice, Field, Kicker, Panel } from "../ui";
import ListScreen, { type FieldDef } from "./ListScreen";
import LookWindow from "./LookWindow";
import RandomRow from "./RandomRow";

const t = s.chrome;
const year = new Date().getFullYear();

/** The number that ties a part of the footer's picture to the field that sets it. */
function Mark({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent font-mono text-[0.6875rem] font-bold leading-none text-bg">
      {children}
    </span>
  );
}

/** The look a part wears now, and the button that opens the window to pick another. */
function LookRow({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-2xl border border-line px-4 py-3">
      <p className="text-sm">
        <span className="text-muted">{t.looks.current} · </span>
        <span className="font-semibold">{name}</span>
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3.5 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <Pencil className="size-4" aria-hidden />
        {t.looks.change}
      </button>
    </div>
  );
}

/** The header as it stands, drawn small: the logo and name, the links shown, the two switches. */
function HeaderPicture({ page, onLook }: { page: PageSettings; onLook: () => void }) {
  const links = shownLinks(page);
  return (
    <figure className="mt-8 rounded-3xl border border-line bg-surface/50 p-4 sm:p-5">
      <figcaption>
        <Kicker>{t.header.tag}</Kicker>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.header.about}</p>
      </figcaption>
      <div className="mt-4 rounded-2xl border border-line bg-bg p-3" aria-hidden>
        <div className="flex items-center gap-4 rounded-full border border-line px-4 py-2.5">
          <span className="flex shrink-0 items-center gap-2">
            <LogoMark className="h-5 w-auto max-w-24 object-contain" logo={page.logo} />
            {showsName(page) && <span className="text-sm font-semibold tracking-tight">{page.name}</span>}
          </span>
          <span className="ml-auto flex min-w-0 gap-4 overflow-hidden text-sm font-medium">
            {links.length ? (
              links.map((link) => (
                <span key={link.id} className="shrink-0 whitespace-nowrap">
                  {link.label}
                </span>
              ))
            ) : (
              <span className="text-muted">{t.header.noLinks}</span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-muted" title={t.header.menu}>
            {page.music.on && <Music2 className="size-4" />}
            {page.look.modes === "both" && <Moon className="size-4" />}
          </span>
        </div>
      </div>
      <div className="mt-4">
        <LookRow name={t.looks.header.options[page.header].name} onOpen={onLook} />
      </div>
    </figure>
  );
}

/**
 * A phone with the header on it and the real menu inside, to try the choice on. The frame
 * is what the menu's parts are placed against (a transform makes it so), so they open
 * here as they do on a phone's screen. It opens by itself when it is first drawn.
 */
function MenuSample({ page }: { page: PageSettings }) {
  const [open, setOpen] = useState(false);
  const links = shownLinks(page);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const white = open && menuTone(page.menu) === "film";

  return (
    <div
      className="relative mx-auto h-[31rem] w-[17.5rem] shrink-0 overflow-hidden rounded-[2rem] border border-line bg-bg"
      style={{ transform: "translateZ(0)", "--header-side": "0.75rem" } as CSSProperties}
    >
      {/* A page for the menu to open over. */}
      <div className="px-5 pt-24" aria-hidden>
        <p className="font-mono text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-accent">Selected work</p>
        <p className="mt-3 font-display text-3xl font-extrabold leading-none tracking-tight">{page.name}</p>
        <div className="mt-5 h-32 rounded-2xl border border-line bg-surface" />
        <div className="mt-3 h-2.5 w-3/4 rounded-full bg-line" />
        <div className="mt-2 h-2.5 w-1/2 rounded-full bg-line" />
        <div className="mt-5 h-32 rounded-2xl border border-line bg-surface" />
      </div>
      <SiteMenu
        style={page.menu}
        links={links}
        open={open}
        motto={page.footer.motto}
        onClose={() => setOpen(false)}
        onPick={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
      />
      <div
        className={`liquid absolute inset-x-3 top-3 flex h-14 items-center justify-between rounded-full pl-5 pr-2.5 ${
          white ? "text-white [--glass-tint:#ffffff] [--liquid-fill:9%]" : "text-fg"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5 font-semibold tracking-tight">
          <LogoMark className="h-6 w-auto" logo={white ? { src: page.logo.src, light: "" } : page.logo} />
          {showsName(page) && <span className="truncate">{page.name}</span>}
        </span>
        <button
          type="button"
          aria-label={open ? "Close the menu" : "Open the menu"}
          aria-expanded={open}
          onClick={() => setOpen((was) => !was)}
          className="grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,currentColor_14%,transparent)]"
        >
          <MenuIcon open={open} />
        </button>
      </div>
    </div>
  );
}

/**
 * The header's links as a list, under a small picture of the header, then the footer:
 * a picture of its three parts, each numbered like the field that sets it.
 */
export default function Chrome() {
  const { content, change } = useDraft();
  const { page } = content;
  // Which of the two is open in the window that picks its look.
  const [styling, setStyling] = useState<"header" | "footer" | null>(null);
  const set = (patch: Partial<PageSettings>) => change((now) => ({ ...now, page: { ...now.page, ...patch } }));

  // A link leads to a section, picked by name (the added ones too), or to another address, typed.
  const places = useMemo(() => sectionChoices(page.sections), [page.sections]);
  const fields = useMemo<FieldDef<PageLink>[]>(
    () => [
      { key: "label", label: t.fields.label, example: t.fields.labelExample, required: true },
      {
        key: "href",
        label: t.fields.href,
        hint: t.fields.hrefHint,
        choices: places,
        other: t.fields.other,
        example: t.fields.hrefExample,
        required: true,
        check: (value) => (/^(https?:\/\/|mailto:|tel:|#|\/)\S+$/.test(value) ? undefined : t.fields.hrefError),
      },
    ],
    [places],
  );
  const copyright = `© ${year} ${page.name}`;

  return (
    <ListScreen
      words={t}
      items={page.links}
      onChange={(edit) => change((now) => ({ ...now, page: { ...now.page, links: edit(now.page.links) } }))}
      fields={fields}
      primary={(link) => link.label}
      secondary={(link) => places.find((place) => place.value === link.href)?.label ?? link.href}
      idPrefix="link"
      lead={<HeaderPicture page={page} onLook={() => setStyling("header")} />}
    >
      <div className="mt-10">
        <Panel title={t.menu.title}>
          <div className="grid gap-7 min-[1000px]:grid-cols-[minmax(0,1fr)_auto]">
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-muted">{t.menu.about}</p>
              <Choice title={t.menu.choice} value={page.menu} options={t.menu.options} notes={t.menu.notes} onChange={(menu) => set({ menu })} />
              <RandomRow name="menu" />
            </div>
            <div>
              <p className="mb-3 text-center font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">{t.menu.sample}</p>
              {shownLinks(page).length ? (
                <MenuSample key={page.menu} page={page} />
              ) : (
                <p className="max-w-[17.5rem] text-sm leading-relaxed text-muted">{t.menu.noLinks}</p>
              )}
            </div>
          </div>
        </Panel>
      </div>
      <div className="mt-7">
        <Panel title={t.footer.title}>
          <div>
            <p className="text-sm leading-relaxed text-muted">{t.footer.about}</p>
            <div className="mt-4 rounded-2xl border border-line bg-bg px-4 py-5" aria-hidden>
              <div className="grid items-center gap-4 text-sm text-muted sm:grid-cols-3">
                <span className="flex min-w-0 items-center gap-2 sm:justify-self-start">
                  <Mark>1</Mark>
                  <LogoMark className="h-5 w-auto max-w-20 shrink-0 object-contain text-fg" logo={page.logo} />
                  {showsName(page) && <span className="truncate font-semibold tracking-tight text-fg">{page.name}</span>}
                </span>
                <span className="flex min-w-0 items-center gap-2 sm:justify-self-center">
                  <Mark>2</Mark>
                  {page.footer.motto ? (
                    <span className="truncate font-display text-lg font-bold tracking-tight text-fg">{page.footer.motto}</span>
                  ) : (
                    <span className="italic">{t.footer.mottoEmpty}</span>
                  )}
                </span>
                <span className="flex min-w-0 items-center gap-2 sm:justify-self-end">
                  <Mark>3</Mark>
                  <span className="truncate">{copyright}</span>
                </span>
              </div>
            </div>
          </div>
          <LookRow name={t.looks.footer.options[page.footer.look].name} onOpen={() => setStyling("footer")} />

          <Field label={`1 · ${t.footer.name}`} hint={t.footer.nameHint}>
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
          <Field label={`2 · ${t.footer.motto}`} hint={t.footer.mottoHint}>
            {({ id, describedBy }) => (
              <input
                id={id}
                value={page.footer.motto}
                onChange={(event) => set({ footer: { ...page.footer, motto: event.target.value } })}
                aria-describedby={describedBy}
                className="control-input"
              />
            )}
          </Field>
          {(["text", "link"] as const).map((part) => (
            <Field key={part} label={part === "text" ? t.footer.demo : t.footer.demoLink} hint={part === "text" ? t.footer.demoHint : undefined}>
              {({ id, describedBy }) => (
                <input
                  id={id}
                  value={page.footer.demo[part]}
                  onChange={(event) => set({ footer: { ...page.footer, demo: { ...page.footer.demo, [part]: event.target.value } } })}
                  aria-describedby={describedBy}
                  className="control-input"
                />
              )}
            </Field>
          ))}
          <div>
            <p className="text-sm font-semibold">{`3 · ${t.footer.copyright}`}</p>
            <p className="mt-1 text-sm leading-snug text-muted">{t.footer.copyrightHint}</p>
            <p className="mt-2 rounded-xl border border-dashed border-line px-3.5 py-2.5 text-[0.9375rem] text-muted">{copyright}</p>
          </div>

          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {t.footer.logo}
            <button
              type="button"
              onClick={() => go("identity")}
              className="inline-flex items-center gap-1 font-medium text-accent underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t.footer.openIdentity}
              <ArrowUpRight className="size-4" aria-hidden />
            </button>
          </p>
        </Panel>
      </div>

      {styling === "header" && (
        <LookWindow
          kicker={t.looks.kicker}
          title={t.looks.header.title}
          note={t.looks.header.note}
          frameNote={t.looks.header.frame}
          src="/?preview&frame=1&only=header"
          looks={HEADER_LOOKS}
          names={t.looks.header.options}
          picked={page.header}
          live={getPublished().page.header}
          onChange={(look) => set({ header: oneOf(HEADER_LOOKS, look) })}
          onClose={() => setStyling(null)}
        />
      )}
      {styling === "footer" && (
        <LookWindow
          kicker={t.looks.kicker}
          title={t.looks.footer.title}
          note={t.looks.footer.note}
          frameNote={t.looks.footer.frame}
          src="/?preview&frame=1&only=footer"
          looks={FOOTER_LOOKS}
          names={t.looks.footer.options}
          picked={page.footer.look}
          live={getPublished().page.footer.look}
          onChange={(look) => set({ footer: { ...page.footer, look: oneOf(FOOTER_LOOKS, look) } })}
          onClose={() => setStyling(null)}
        />
      )}
    </ListScreen>
  );
}
