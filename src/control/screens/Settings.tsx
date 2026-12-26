import { useRef, useState } from "react";
import { ArrowUpRight, Download, Upload } from "lucide-react";
import { RANDOM_KEYS } from "@/content/random";
import { SIGN_IN_LAYOUTS, SIGN_IN_WITH_PORTRAIT, SOON_WITH_PORTRAIT, type ComingSoonSettings, type SignInSettings } from "@/content/site-settings";
import { complete, type SiteContent } from "@/content/store";
import { hasUploadHost, linked } from "@/lib/linked";
import { backend } from "../data/backend";
import { useDraft } from "../draftContext";
import { Line, PictureField, Text, TextLink } from "../fields";
import { useSession } from "../marks";
import { go } from "../route";
import { s } from "../strings";
import DesignList from "./DesignList";
import HostKey from "./HostKey";
import RandomRow from "./RandomRow";
import SoonPicker from "./SoonPicker";
import PageFrame from "./effects/PageFrame";
import { Chip, Dialog, Follows, Panel, ScreenHead, Switch } from "../ui";

const t = s.settings;

/** His portrait on a page of its own: shown or not, and the About one or another. */
function PortraitChoice({
  show,
  picture,
  onChange,
}: {
  show: boolean;
  picture: string;
  onChange: (patch: { showPicture?: boolean; picture?: string }) => void;
}) {
  const [own, setOwn] = useState(picture !== "");
  return (
    <div>
      <Switch label={t.portrait.show} checked={show} onChange={(showPicture) => onChange({ showPicture })} />
      {show && (
        <Follows>
          {own ? (
            <>
              <PictureField dark label={t.portrait.picture} hint={t.portrait.hint} value={picture} onChange={(next) => onChange({ picture: next })} />
              <TextLink
                onClick={() => {
                  setOwn(false);
                  onChange({ picture: "" });
                }}
              >
                {t.portrait.same}
              </TextLink>
            </>
          ) : (
            <TextLink onClick={() => setOwn(true)}>{t.portrait.own}</TextLink>
          )}
        </Follows>
      )}
    </div>
  );
}

const linkOut = "inline-flex items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline";

/**
 * What is about the site as a whole: the page that stands in for it while it is not
 * ready, the page the dashboard is entered from, a backup of everything, and a plain
 * list of what is still waiting for hosting.
 */
export default function Settings() {
  const { content, change } = useDraft();
  const session = useSession();
  const { comingSoon, signIn } = content.site;
  const email = content.contact.email.trim();
  const links = content.contact.links.filter((link) => link.label.trim() && link.href.trim());
  const setSoon = (patch: Partial<ComingSoonSettings>) =>
    change((now) => ({ ...now, site: { ...now.site, comingSoon: { ...now.site.comingSoon, ...patch } } }));
  const setSignIn = (patch: Partial<SignInSettings>) =>
    change((now) => ({ ...now, site: { ...now.site, signIn: { ...now.site.signIn, ...patch } } }));

  const input = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<{ name: string; content: SiteContent } | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  const download = () => {
    const file = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    // The day as his own clock has it: the ISO date is the one in London, which names
    // yesterday for the first hours after midnight in Cairo.
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
    link.download = `${content.page.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "site"}-backup-${day}.json`;
    link.click();
    // Not at once: some browsers drop a download whose address is taken back in the same breath.
    const address = link.href;
    window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
  };

  const read = async (file: File | undefined) => {
    if (!file) return;
    setNote(null);
    try {
      const saved: unknown = JSON.parse(await file.text());
      // A backup of this site is the content document: it has its version, the page and the work.
      const looksRight =
        !!saved && typeof saved === "object" && "version" in saved && "page" in saved && "work" in saved && typeof saved.page === "object";
      if (!looksRight) throw new Error("not a backup");
      setLoaded({ name: file.name, content: complete(saved) });
    } catch {
      setNote({ text: t.backup.bad, bad: true });
    }
  };

  return (
    <div>
      <ScreenHead kicker={s.groups.team} title={t.title} lead={t.lead} />

      <div className="mt-8 space-y-6">
        <Panel title={t.soon.title}>
          <div>
            <Switch label={t.soon.on} hint={t.soon.onHint} checked={comingSoon.on} onChange={(on) => setSoon({ on })} />
            <p className="mt-2 text-sm leading-relaxed text-muted">{comingSoon.on ? t.soon.live : t.soon.off}</p>
          </div>
          {/* The design and its words are set whether the page is on or not: it can be made ready before the day it is needed. */}
          <SoonPicker design={comingSoon.design} onChange={(design) => setSoon({ design })}>
            <Line label={t.soon.kicker} hint={t.soon.kickerHint} value={comingSoon.kicker} onChange={(kicker) => setSoon({ kicker })} />
            <Line label={t.soon.headline} value={comingSoon.headline} onChange={(headline) => setSoon({ headline })} />
            <Text label={t.soon.text} rows={2} value={comingSoon.text} onChange={(text) => setSoon({ text })} />
            {comingSoon.design === "stuck" && (
              <Text label={t.soon.lines} hint={t.soon.linesHint} rows={6} value={comingSoon.lines} onChange={(lines) => setSoon({ lines })} />
            )}
            <Switch
              label={t.soon.email}
              hint={email ? t.soon.emailHint(email) : t.soon.noEmail}
              checked={comingSoon.showEmail}
              onChange={(showEmail) => setSoon({ showEmail })}
            />
            <div>
              <Switch
                label={t.soon.links}
                hint={links.length ? t.soon.linksHint : t.soon.noLinks}
                checked={comingSoon.showLinks}
                onChange={(showLinks) => setSoon({ showLinks })}
              />
              {comingSoon.showLinks && links.length > 0 && (
                <Follows>
                  <div>
                    <p className="text-sm font-semibold">{t.soon.linksPick}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{t.soon.linksPickHint}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {links.map((link) => {
                        const off = comingSoon.hiddenLinks.includes(link.id);
                        return (
                          <Chip
                            key={link.id}
                            small
                            on={!off}
                            onClick={() =>
                              setSoon({
                                hiddenLinks: off
                                  ? comingSoon.hiddenLinks.filter((id) => id !== link.id)
                                  : [...comingSoon.hiddenLinks, link.id],
                              })
                            }
                          >
                            {link.label}
                          </Chip>
                        );
                      })}
                    </div>
                    {links.every((link) => comingSoon.hiddenLinks.includes(link.id)) && (
                      <p className="mt-2 text-sm text-muted">{t.soon.linksNone}</p>
                    )}
                  </div>
                  <TextLink onClick={() => go("contact")}>{t.soon.linksChange}</TextLink>
                </Follows>
              )}
            </div>
            {SOON_WITH_PORTRAIT.includes(comingSoon.design) && (
              <PortraitChoice show={comingSoon.showPicture} picture={comingSoon.picture} onChange={setSoon} />
            )}
          </SoonPicker>
        </Panel>

        <Panel title={t.signIn.title}>
          <p className="-mt-2 text-sm leading-relaxed text-muted">{t.signIn.about}</p>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="xl:order-2">
              <div className="xl:sticky xl:top-24">
                <PageFrame src="/control?show=sign-in&frame=1" title={t.signIn.frame} note={t.signIn.live} />
              </div>
            </div>
            <div className="min-w-0 space-y-5">
              <div>
                <p className="font-semibold">{s.login.layout}</p>
                <div className="mt-4">
                  <DesignList
                    ids={SIGN_IN_LAYOUTS}
                    value={signIn.layout}
                    onChange={(layout) => setSignIn({ layout })}
                    names={s.login.layouts}
                    about={s.login.layoutNotes}
                    tag={(id) => (SIGN_IN_WITH_PORTRAIT.includes(id) ? s.login.layoutMoods[id] : `${s.login.layoutMoods[id]} · ${s.login.noPortrait}`)}
                    label={s.login.layout}
                    search={s.login.layoutSearch}
                    none={s.login.layoutNone}
                  />
                </div>
              </div>
              <RandomRow name="signIn" />
              {SIGN_IN_WITH_PORTRAIT.includes(signIn.layout) && (
                <PortraitChoice show={signIn.showPicture} picture={signIn.picture} onChange={setSignIn} />
              )}
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <a href="/control" target="_blank" rel="noreferrer" className={linkOut}>
                  {t.signIn.see}
                  <ArrowUpRight className="size-4" aria-hidden />
                </a>
                {t.signIn.seeHint}
              </p>
            </div>
          </div>
        </Panel>

        {/* Every "Random" switch of the dashboard in one list: the same ones that sit under each picker. */}
        <Panel title={s.random.title}>
          <p className="max-w-3xl text-sm leading-relaxed text-muted">{s.random.lead}</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {RANDOM_KEYS.map((key) => (
              <RandomRow key={key} float name={key} title={s.random.things[key]} hint={s.random.setIn(s.random.screens[key])} />
            ))}
          </div>
        </Panel>

        <Panel title={t.backup.title}>
          <p className="-mt-2 text-sm leading-relaxed text-muted">{t.backup.about}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={download}
              className="btn btn-solid inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Download className="size-4" aria-hidden />
              {t.backup.download}
            </button>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Upload className="size-4" aria-hidden />
              {t.backup.load}
            </button>
            <input
              ref={input}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(event) => {
                void read(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          {note && (
            <p role="status" className={`text-sm font-medium ${note.bad ? "text-[var(--danger)]" : "text-accent"}`}>
              {note.text}
            </p>
          )}
        </Panel>

        <Panel title={t.hosting.title}>
          <p className="-mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-muted">
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em]">
              {linked ? t.hosting.on : t.hosting.status}
            </span>
            {!linked ? t.hosting.about : backend?.kind === "remote" ? t.hosting.onAbout : t.hosting.demoAbout}
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed marker:text-accent">
            {(linked ? t.hosting.onItems : t.hosting.items).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {linked && hasUploadHost && <p className="text-sm leading-relaxed text-muted">{t.hosting.hostNote}</p>}
          {backend?.kind === "remote" && <HostKey owner={session.owner} />}
          {linked && <p className="text-sm leading-relaxed text-muted">{t.hosting.onLater}</p>}
          <p className="text-sm text-muted">
            <TextLink onClick={() => go("sharing")}>{s.sharing.address.title}</TextLink>
          </p>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={t.language.title}>
            <p className="-mt-2 font-semibold">{t.language.now}</p>
            <p className="text-sm leading-relaxed text-muted">{t.language.later}</p>
          </Panel>
          <Panel title={t.account.title}>
            <p className="-mt-2 font-semibold">{session.name}</p>
            <p className="text-sm leading-relaxed text-muted">{session.email ? t.account.signedIn(session.email) : t.account.demo}</p>
          </Panel>
        </div>
      </div>

      {loaded && (
        <Dialog
          title={t.backup.loadTitle}
          onClose={() => setLoaded(null)}
          actions={
            <>
              <button type="button" onClick={() => setLoaded(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.list.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  // The draft as it stands goes to History first, so loading a backup can be undone.
                  try {
                    await backend?.versions.add({ by: session.name, label: "", kind: "backup", content });
                  } catch {
                    setLoaded(null);
                    return setNote({ text: s.history.keep.full, bad: true });
                  }
                  const next = loaded.content;
                  change(() => next);
                  setLoaded(null);
                  setNote({ text: t.backup.loaded });
                }}
                className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold"
              >
                {t.backup.replace}
              </button>
            </>
          }
        >
          {t.backup.loadBody(loaded.name)}
        </Dialog>
      )}
    </div>
  );
}
