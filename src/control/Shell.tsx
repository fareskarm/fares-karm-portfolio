import { useEffect, useState, type ComponentType, type MouseEvent } from "react";
import { ArrowUpRight, Check, CircleAlert, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import ThemeToggle from "@/components/ThemeToggle";
import { showsName } from "@/content/page";
import { applyLook, applyTab, applyTheme } from "@/content/theme";
import { linked } from "@/lib/linked";
import type { Role, Session } from "./data/backend";
import { useDraft } from "./draftContext";
import { SessionContext, setViewAs, useViewAs } from "./marks";
import { HOME, nav, screens, type NavItem, type ScreenId } from "./nav";
import { go, pathTo, useRoute } from "./route";
import About from "./screens/About";
import Analytics from "./screens/Analytics";
import Chrome from "./screens/Chrome";
import Contact from "./screens/Contact";
import Effects from "./screens/Effects";
import Experience from "./screens/Experience";
import Founder from "./screens/Founder";
import Hero from "./screens/Hero";
import History from "./screens/History";
import Identity from "./screens/Identity";
import Media from "./screens/Media";
import Members from "./screens/Members";
import Projects from "./screens/Projects";
import Sections from "./screens/Sections";
import Settings from "./screens/Settings";
import Sharing from "./screens/Sharing";
import Skills from "./screens/Skills";
import Tracking from "./screens/Tracking";
import Welcome from "./screens/Welcome";
import { AwardsScreen, ClientsScreen, CoursesScreen, TestimonialsScreen } from "./screens/lists";
import { PUBLISH } from "./publish";
import { readable } from "./readable";
import SiteFeel from "./SiteFeel";
import { s } from "./strings";
import { Dialog, IconButton, Kicker } from "./ui";

const time = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });

/** The screens that are built. Any other shows what it will do. */
const built: Partial<Record<ScreenId, ComponentType>> = {
  hero: Hero,
  projects: Projects,
  clients: ClientsScreen,
  testimonials: TestimonialsScreen,
  founder: Founder,
  about: About,
  experience: Experience,
  skills: Skills,
  courses: CoursesScreen,
  awards: AwardsScreen,
  contact: Contact,
  sections: Sections,
  chrome: Chrome,
  identity: Identity,
  effects: Effects,
  media: Media,
  sharing: Sharing,
  analytics: Analytics,
  tracking: Tracking,
  members: Members,
  history: History,
  settings: Settings,
};

/** Where the choice to keep the side menu collapsed is remembered, in this browser. */
const SLIM_KEY = "fk:menu";

/** The side menu. `slim` is the collapsed form: icons only, each named on hover. */
function SideMenu({ open, onPick, role, slim = false }: { open: NavItem | null; onPick: () => void; role: Role | null; slim?: boolean }) {
  // For a member, or seen as a role, the menu holds only what the role opens.
  const groups = nav
    .map((group) => ({ ...group, items: group.items.filter((item) => !role || role.areas.includes(item.id)) }))
    .filter((group) => group.items.length > 0);
  // What stands beside a screen's name when it is planned and not built yet.
  const tagOf = (item: NavItem) => (item.ready ? "" : s.soon.tag);
  const follow = (item: NavItem) => (event: MouseEvent) => {
    // A click with a modifier key opens a new tab, as any link would.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    go(item.id);
    onPick();
  };

  return (
    <nav
      aria-label={s.name}
      className={`flex-1 overflow-y-auto pb-6 ${slim ? "space-y-3 px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "quiet-scroll space-y-6 px-3"}`}
    >
      {groups.map((group, index) => (
        <div key={group.title} className={slim && index ? "border-t border-line pt-3" : undefined}>
          <p
            className={
              slim ? "sr-only" : "px-3 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted"
            }
          >
            {group.title}
          </p>
          <ul className={slim ? "space-y-0.5" : "mt-2 space-y-0.5"}>
            {group.items.map((item) => {
              const active = item.id === open?.id;
              const tag = tagOf(item);
              return (
                <li key={item.id}>
                  <a
                    href={pathTo(item.id)}
                    onClick={follow(item)}
                    aria-current={active ? "page" : undefined}
                    title={slim ? `${s.nav[item.id].label}${tag ? ` · ${tag}` : ""}` : undefined}
                    className={`flex items-center rounded-xl text-[0.9375rem] -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      slim ? "justify-center py-2.5" : "gap-3 px-3 py-2"
                    } ${
                      active ? "bg-fg font-semibold text-bg" : item.ready ? "hover:bg-fg/8" : "text-muted hover:bg-fg/8"
                    }`}
                  >
                    <item.icon className={`shrink-0 ${slim ? "size-5" : "size-[1.125rem]"}`} aria-hidden />
                    <span className={slim ? "sr-only" : "min-w-0 flex-1 truncate"}>{s.nav[item.id].label}</span>
                    {tag && !slim && (
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em] ${
                          active ? "border-bg/40" : "border-line"
                        }`}
                      >
                        {tag}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand({ slim = false }: { slim?: boolean }) {
  const { page } = useDraft().content;
  return (
    <a
      href="/"
      target="_blank"
      rel="noreferrer"
      className={`flex items-center gap-3 py-5 ${slim ? "justify-center" : "min-w-0 px-6"}`}
      title={s.openSite}
    >
      <LogoMark className="h-7 w-auto max-w-32 shrink-0 object-contain" logo={page.logo} />
      <span className={slim ? "sr-only" : "min-w-0 leading-tight"}>
        <span className={showsName(page) ? "block truncate font-semibold tracking-tight" : "sr-only"}>{page.name}</span>
        <span className="block font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-accent">
          {s.name}
        </span>
      </span>
    </a>
  );
}

/** A screen that is planned and not built: it says what it will do. */
function Soon({ item }: { item: NavItem }) {
  return (
    <div>
      <Kicker>{s.soon.kicker}</Kicker>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{s.nav[item.id].label}</h1>
      <div className="mt-8 max-w-xl rounded-3xl border border-dashed border-line p-6 sm:p-8">
        <item.icon className="size-7 text-accent" aria-hidden />
        <p className="mt-4 text-sm text-muted">{s.soon.body}</p>
        <p className="mt-2 text-lg leading-relaxed">{s.nav[item.id].about}</p>
      </div>
    </div>
  );
}

/** The frame around every screen: the side menu, and the bar with the draft's state. */
export default function Shell({
  session,
  local,
  onSignOut,
}: {
  session: Session;
  local: boolean;
  onSignOut: () => void;
}) {
  const route = useRoute();
  // A member's own role decides what opens. The owner can look at the dashboard as a role
  // (Members and roles): then only its screens open, and Publish answers as it would for a
  // member with that role.
  const seenAs = useViewAs();
  const role = session.role ?? seenAs;
  const first = role ? screens.find((item) => role.areas.includes(item.id)) : undefined;
  const open = screens.find((item) => item.id === route) ?? first ?? screens.find((item) => item.id === HOME)!;
  const Screen = built[open.id];
  const draft = useDraft();
  // The demo a visitor opens starts on a welcome, at /control itself.
  const welcome = local && linked && !route;
  const closed = !!role && !role.areas.includes(open.id);
  const [menu, setMenu] = useState(false);
  // Publishing: asked first, then on its way, then done or failed.
  const [sending, setSending] = useState<"" | "busy" | "done" | "failed" | "full">("");
  // The side menu collapsed to its icons, on a wide screen. Remembered in this browser.
  const [slim, setSlim] = useState(() => localStorage.getItem(SLIM_KEY) === "slim");
  const [ask, setAsk] = useState<"publish" | "discard" | null>(null);

  const toggleSlim = () =>
    setSlim((now) => {
      if (now) localStorage.removeItem(SLIM_KEY);
      else localStorage.setItem(SLIM_KEY, "slim");
      return !now;
    });

  // The dashboard wears the identity being edited (colours, fonts, the tab's icon), so a
  // change shows here as it is made. Never a look that cannot be read: see readable.ts.
  const { page } = draft.content;
  useEffect(() => applyTheme(readable(page.theme)), [page.theme]);
  // A site set to one look is in it here too, and the switch leaves this bar as it leaves the header.
  useEffect(() => applyLook(page.look), [page.look]);
  useEffect(() => applyTab(`${s.name} · ${page.name}`, page.tab.icon), [page.name, page.tab.icon]);

  // /control itself, or an address that names no screen, lands on the first screen.
  useEffect(() => {
    if (!welcome && route !== open.id) history.replaceState(null, "", pathTo(open.id));
  }, [welcome, route, open.id]);

  // Coming in from the sign-in, the page starts at its top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // A screen that covers this bar (the hero's studio) has a Publish button that asks here.
  useEffect(() => {
    const onAsk = () => {
      setSending("");
      setAsk("publish");
    };
    window.addEventListener(PUBLISH, onAsk);
    return () => window.removeEventListener(PUBLISH, onAsk);
  }, []);

  // The phone menu covers the page: the page behind it should not scroll, and Escape
  // closes it.
  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenu(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const status =
    draft.state === "saving"
      ? { text: s.bar.saving, icon: null }
      : draft.state === "failed"
        ? { text: s.bar.failed, icon: <CircleAlert className="size-4 text-[var(--danger)]" aria-hidden /> }
        : draft.differs
          ? {
              text: draft.savedAt ? `${s.bar.saved} · ${time.format(draft.savedAt)}` : s.bar.saved,
              icon: <Check className="size-4 text-accent" aria-hidden />,
            }
          : { text: s.bar.same, icon: null };

  const notice = (title: string, body: string) => (
    <Dialog
      title={title}
      onClose={() => setAsk(null)}
      actions={
        <button type="button" onClick={() => setAsk(null)} className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold">
          {s.bar.gotIt}
        </button>
      }
    >
      {body}
    </Dialog>
  );

  /** What Publish answers: why it can't, or the question before it does, then how it went. */
  const publishDialog = () => {
    if (role && !role.publish) return notice(s.viewAs.noPublishTitle, s.viewAs.noPublishBody);
    const { publish } = draft;
    if (!publish) return linked ? notice(s.bar.publishDemoTitle, s.bar.publishDemoBody) : notice(s.bar.publishOffTitle, s.bar.publishOffBody);
    if (sending === "done")
      return (
        <Dialog
          title={s.bar.publishedTitle}
          onClose={() => setAsk(null)}
          actions={
            <>
              <a href="/" target="fk-site" className="btn btn-line inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.bar.openSite}
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
              <button type="button" onClick={() => setAsk(null)} className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.bar.gotIt}
              </button>
            </>
          }
        >
          {s.bar.publishedBody}
        </Dialog>
      );
    if (!draft.differs) return notice(s.bar.nothingTitle, s.bar.nothingBody);
    return (
      <Dialog
        title={s.bar.publishTitle}
        onClose={() => sending !== "busy" && setAsk(null)}
        actions={
          <>
            <button
              type="button"
              disabled={sending === "busy"}
              onClick={() => setAsk(null)}
              className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              {s.bar.cancel}
            </button>
            <button
              type="button"
              disabled={sending === "busy"}
              onClick={async () => {
                setSending("busy");
                try {
                  await publish(session.name);
                  setSending("done");
                } catch (problem) {
                  setSending(problem instanceof Error && problem.message === "full" ? "full" : "failed");
                }
              }}
              className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              {sending === "busy" ? s.bar.publishing : s.bar.publishNow}
            </button>
          </>
        }
      >
        {s.bar.publishBody}
        {(sending === "failed" || sending === "full") && (
          <span role="alert" className="mt-3 block font-medium text-[var(--danger)]">
            {sending === "full" ? s.bar.publishFull : s.bar.publishFailed}
          </span>
        )}
      </Dialog>
    );
  };

  return (
    <>
    <SiteFeel effects={page.effects} />
    <div
      className={`control min-h-dvh transition-[grid-template-columns] duration-200 md:grid ${
        slim ? "md:grid-cols-[4.5rem_minmax(0,1fr)]" : "md:grid-cols-[18.5rem_minmax(0,1fr)]"
      }`}
    >
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-hidden border-r border-line bg-surface/50 md:flex">
        <div className={slim ? "flex flex-col items-center pb-3" : "flex items-center justify-between pr-3"}>
          <Brand slim={slim} />
          <IconButton label={slim ? s.bar.expand : s.bar.collapse} aria-expanded={!slim} onClick={toggleSlim}>
            {slim ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
          </IconButton>
        </div>
        <SideMenu open={welcome ? null : open} onPick={() => {}} role={role} slim={slim} />
      </aside>

      {menu && (
        <div className="control-layer fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60" onClick={() => setMenu(false)} aria-hidden />
          <div className="relative flex h-full w-[min(20rem,86vw)] flex-col border-r border-line bg-bg">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <IconButton label={s.bar.closeMenu} onClick={() => setMenu(false)}>
                <X className="size-5" aria-hidden />
              </IconButton>
            </div>
            <SideMenu open={welcome ? null : open} onPick={() => setMenu(false)} role={role} />
          </div>
        </div>
      )}

      <div className="min-w-0">
        {local && (
          <p className="bg-[var(--brand-yellow)] px-4 py-2 text-center text-sm font-medium text-[var(--brand-navy)]">
            {s.demoBanner}
            {linked && !welcome && (
              <button
                type="button"
                onClick={() => go("")}
                className="ml-2 font-semibold underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-current"
              >
                {s.welcome.back}
              </button>
            )}
          </p>
        )}

        <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
            <IconButton label={s.bar.menu} onClick={() => setMenu(true)} className="-ml-2 md:hidden">
              <Menu className="size-5" aria-hidden />
            </IconButton>

            <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted" aria-live="polite">
              {status.icon}
              <span className="truncate">{status.text}</span>
            </p>

            {page.look.modes === "both" && <ThemeToggle />}
            <IconButton label={`${s.bar.signOut} (${session.name})`} onClick={onSignOut}>
              <LogOut className="size-[1.125rem]" aria-hidden />
            </IconButton>

            {/* On a phone these three take a line of their own under the bar. */}
            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
            {draft.differs && (
              <button
                type="button"
                onClick={() => setAsk("discard")}
                className="mr-auto rounded-full px-3 py-2 text-sm font-medium text-muted underline-offset-4 outline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-accent sm:mr-0"
              >
                {s.bar.discard}
              </button>
            )}
            <a
              href={`/?preview${!welcome && open.anchor ? `#${open.anchor}` : ""}`}
              target="fk-preview"
              className="btn btn-line inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {s.bar.preview}
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
            <button
              type="button"
              onClick={() => {
                setSending("");
                setAsk("publish");
              }}
              className="btn btn-solid rounded-full px-5 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {s.bar.publish}
            </button>
            </div>
          </div>
        </header>

        {seenAs && !session.role && (
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-line bg-accent/12 px-4 py-2 text-center text-sm font-medium">
            {s.viewAs.banner(seenAs.name)}
            <button
              type="button"
              onClick={() => setViewAs(null)}
              className="font-semibold text-accent underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {s.viewAs.back}
            </button>
          </p>
        )}

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:py-12">
          <SessionContext.Provider value={session}>
            {welcome ? (
              <Welcome />
            ) : closed ? (
              <p className="rounded-3xl border border-dashed border-line p-6 text-lg sm:p-8">{s.viewAs.closed}</p>
            ) : (
              <>
                {Screen ? <Screen key={open.id} /> : <Soon item={open} />}
              </>
            )}
          </SessionContext.Provider>
        </main>
      </div>

      {ask === "publish" && publishDialog()}
      {ask === "discard" && (
        <Dialog
          title={s.bar.discardTitle}
          onClose={() => setAsk(null)}
          actions={
            <>
              <button type="button" onClick={() => setAsk(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.bar.keep}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await draft.discard();
                  setAsk(null);
                }}
                className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg"
              >
                {s.bar.discard}
              </button>
            </>
          }
        >
          {s.bar.discardBody}
        </Dialog>
      )}
    </div>
    </>
  );
}
