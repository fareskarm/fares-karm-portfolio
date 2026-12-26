import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, CircleAlert } from "lucide-react";
import LogoMark from "@/components/LogoMark";
import PortraitStage from "@/components/PortraitStage";
import Backdrop from "@/components/backdrop/Backdrop";
import { startRide } from "@/components/soon/rider";
// The tape and the knight are the coming-soon page's: drawn the same here.
import "@/components/soon/soon.css";
import { showsName, type PageSettings } from "@/content/page";
import { DRAFT_KEY, readLocalDraft } from "@/content/preview";
import { useContent } from "@/content/store";
import { applyLook, applyTheme } from "@/content/theme";
import { BLUE_CARD } from "@/lib/blueCard";
import { useFitScreen } from "@/lib/fitScreen";
import type { Backend, Session } from "./data/backend";
import { readable } from "./readable";
import SiteFeel from "./SiteFeel";
import { s } from "./strings";
import { Field } from "./ui";

const t = s.login;

function Brand({ page }: { page: PageSettings }) {
  return (
    <a href="/" className="group relative inline-flex w-fit items-center gap-3 font-semibold">
      {/* The ground is always dark blue, so the logo is the one made for a dark ground. */}
      <LogoMark className="h-8 w-auto max-w-40 object-contain" logo={{ src: page.logo.src, light: "" }} />
      {showsName(page) && <span>{page.name}</span>}
    </a>
  );
}

const SmallLine = () => (
  <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-yellow)]">{t.kicker}</p>
);

/** The small line, the motto and the line about the room, as the full-page layouts set them. */
function Words({ stacked = false, className = "" }: { stacked?: boolean; className?: string }) {
  return (
    <div className={className}>
      <SmallLine />
      <p className="mt-4 font-display text-5xl font-extrabold leading-[0.92] tracking-tight sm:text-6xl 2xl:text-7xl max-sm:short:text-4xl">
        {t.motto.split(" ").map((word) => (
          <span key={word} className={stacked ? "xl:block" : undefined}>
            {word}{" "}
          </span>
        ))}
      </p>
      <p className={`mt-5 max-w-xs text-lg leading-relaxed text-white/80 ${SHORT_OUT}`}>{t.lead}</p>
    </div>
  );
}

/** The knight on guard at the foot of a panel, beside a signpost that carries the small line. */
function Guard() {
  const road = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!road.current) return;
    return startRide(road.current, t.kicker, true);
  }, []);
  return <svg ref={road} className="absolute inset-0 size-full" aria-hidden />;
}

/** What a phone with little height does without: the page has to stay one screen. */
const SHORT_OUT = "max-lg:short:hidden";
const shade = "drop-shadow-[0_24px_40px_rgba(5,8,15,0.45)]";
/** The card the form sits in, where the page behind it is blue or dark. */
const CARD = "rounded-3xl border border-white/15 bg-bg/92 text-fg shadow-[0_40px_80px_-30px_rgba(5,8,15,0.8)] backdrop-blur-xl";
const DARK = "radial-gradient(90% 70% at 100% 0%, rgba(63,182,178,0.22), transparent 60%), #081226";

/**
 * The blue panel beside the form, in one of its layouts. With no portrait every layout is
 * the same: the motto and its line at the foot of the panel. On a phone the panel is a band
 * over the form and carries only the words.
 *
 * The effect behind the page is drawn here too, in white, by a canvas of the panel's own
 * (index.css, ".backdrop-on-blue"): that is why the panel is isolated and clipped.
 */
function BluePanel({
  layout,
  picture,
  page,
  place,
}: {
  layout: "poster" | "frame" | "circle" | "guard";
  picture: string;
  page: PageSettings;
  place: string;
}) {
  const panel = "@container relative isolate flex flex-col overflow-clip p-6 text-white [clip-path:inset(0)] max-lg:short:gap-6 sm:p-10 lg:p-14";
  const motto = "mt-4 font-display text-5xl font-extrabold leading-none tracking-tight max-sm:short:text-4xl sm:text-6xl";
  const backdrop = <Backdrop kind={page.effects.backdrop} className="backdrop-on-blue" />;

  // The words at the top, and the knight standing guard on the road along the foot.
  if (layout === "guard")
    return (
      <div className={`${panel} gap-8`} style={{ background: BLUE_CARD }}>
        {backdrop}
        <Brand page={page} />
        <div className="relative lg:mt-[2vh]">
          <SmallLine />
          <p className={motto}>{t.motto}</p>
          <p className={`mt-4 max-w-sm text-lg leading-relaxed text-white/75 ${SHORT_OUT}`}>{t.lead}</p>
        </div>
        <div className="relative -mx-14 -mb-14 mt-auto hidden h-[38vh] min-h-52 lg:block">
          <Guard />
        </div>
      </div>
    );

  if (!picture)
    return (
      <div className={`${panel} justify-between gap-10`} style={{ background: BLUE_CARD }}>
        {backdrop}
        <Brand page={page} />
        <div className="relative">
          <SmallLine />
          <p className={`${motto} lg:text-7xl`}>{t.motto}</p>
          <p className={`mt-5 max-w-sm text-lg leading-relaxed text-white/75 ${SHORT_OUT}`}>{t.lead}</p>
        </div>
      </div>
    );

  // The motto as wide as the panel, the portrait standing in front of it, and the line
  // about the room on a shade at the foot.
  if (layout === "poster")
    return (
      <div className={`${panel} gap-10 lg:gap-[5vh]`} style={{ background: BLUE_CARD }}>
        {backdrop}
        <Brand page={page} />
        <div className="relative">
          <SmallLine />
          <p className={`${motto} lg:mt-3 lg:text-[min(20cqw,19vh)] lg:leading-[0.88] lg:tracking-[-0.04em]`}>
            {/* One word to a line, so the motto spans the panel. */}
            {t.motto.split(" ").map((word) => (
              <span key={word} className="lg:block">
                {word}{" "}
              </span>
            ))}
          </p>
          <p className="mt-5 max-w-sm text-lg leading-relaxed text-white/75 short:hidden lg:hidden">{t.lead}</p>
        </div>
        <PortraitStage src={picture} side="center" size="h-[61%]" className="hidden lg:block" />
        <div className="absolute inset-x-0 bottom-0 hidden bg-linear-to-t from-[#081226]/90 via-[#081226]/50 to-transparent px-14 pb-12 pt-32 lg:block">
          <p className="max-w-[17rem] text-lg leading-relaxed text-white/90">{t.lead}</p>
        </div>
      </div>
    );

  // The words at the top, and under them a glass card that holds the portrait, with his
  // name across its foot: the About section's portrait card, on blue.
  if (layout === "frame")
    return (
      <div className={`${panel} gap-8`} style={{ background: BLUE_CARD }}>
        {backdrop}
        <Brand page={page} />
        <div className="relative lg:mt-[2vh]">
          <SmallLine />
          <p className={motto}>{t.motto}</p>
          <p className={`mt-4 max-w-sm text-lg leading-relaxed text-white/75 ${SHORT_OUT}`}>{t.lead}</p>
        </div>
        <div className="relative hidden min-h-72 flex-1 overflow-hidden rounded-[2rem] border border-white/20 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_30px_60px_-20px_rgba(5,8,15,0.6)] lg:block">
          <PortraitStage src={picture} side="center" size="h-[95%]" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-linear-to-t from-[#081226]/90 via-[#081226]/45 to-transparent p-7 pt-24">
            <div>
              <p className="text-2xl font-extrabold tracking-tight">{page.name}</p>
              {place && <p className="mt-1 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white/75">{place}</p>}
            </div>
            <LogoMark className="h-7 w-auto max-w-24 object-contain opacity-80" logo={{ src: page.logo.src, light: "" }} />
          </div>
        </div>
      </div>
    );

  // Everything on the middle line: the portrait rising out of a disc, rings around the
  // disc, and the words under it.
  return (
    <div className={`${panel} gap-10`} style={{ background: BLUE_CARD }}>
      {backdrop}
      <Brand page={page} />
      <div className="relative flex flex-col lg:my-auto lg:items-center lg:text-center">
        <div className="relative mb-[5vh] hidden aspect-square w-[min(60cqw,42vh)] lg:block" aria-hidden>
          {[16, 36, 60, 88].map((gap, index) => (
            <span
              key={gap}
              className="absolute rounded-full border border-white"
              style={{ inset: `-${gap}%`, opacity: 0.2 - index * 0.04 }}
            />
          ))}
          <span className="absolute inset-0 rounded-full border border-white/30 bg-[linear-gradient(160deg,rgba(63,182,178,0.7),rgba(47,111,179,0.35))] shadow-[0_30px_60px_-20px_rgba(5,8,15,0.6)]" />
          {/* Taller than the disc and round only along its foot, so the head rises out of
              the top while the body is cut by the disc's own edge. */}
          <div className="absolute inset-x-0 bottom-0 h-[135%] overflow-hidden rounded-b-full">
            <img src={picture} alt="" className="absolute bottom-0 left-1/2 h-[86%] w-auto max-w-none -translate-x-1/2" />
          </div>
        </div>
        <SmallLine />
        <p className={motto}>{t.motto}</p>
        <p className={`mt-4 max-w-sm text-lg leading-relaxed text-white/75 ${SHORT_OUT}`}>{t.lead}</p>
      </div>
    </div>
  );
}

/**
 * The door to the dashboard: email and password, on or beside the site's own blue.
 * `sample` is the page shown in a box in Settings: it wears the draft and follows it, and
 * nothing on it does anything.
 */
export default function Login({ backend, onEnter, sample = false }: { backend: Backend | null; onEnter: (session: Session) => void; sample?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const connected = backend?.kind === "remote";
  const local = backend?.kind === "local";
  // A sample shows the form a member meets, never the note about a site with no hosting.
  const linked = connected || sample;

  // The page wears what the site wears. In the local demo that is the draft, so a change
  // made in Settings shows here; otherwise it is what the live site shows.
  const published = useContent();
  const [content, setShown] = useState(() => (local || sample ? readLocalDraft() : null) ?? published);
  useEffect(() => {
    if (!sample) return;
    const follow = (event: StorageEvent) => {
      if (event.key === DRAFT_KEY || event.key === null) setShown(readLocalDraft() ?? published);
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [sample, published]);
  const { page, site, about } = content;
  const { layout } = site.signIn;
  const picture = site.signIn.showPicture ? site.signIn.picture || about.photo.src : "";
  useEffect(() => applyTheme(readable(page.theme)), [page.theme]);
  useEffect(() => applyLook(page.look), [page.look]);
  // One screen, whatever the screen: no layout of this page scrolls.
  useFitScreen(JSON.stringify([layout, picture, linked, error, about.place, page.name]));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sample) return;
    if (!backend || !connected) return setError(t.offTitle);
    setBusy(true);
    setError("");
    try {
      onEnter(await backend.signIn(email.trim(), password));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t.wrong);
      setBusy(false);
    }
  };

  // `tight` closes the form up a little, for a layout that puts something over its card
  // and still has to fit one screen.
  const makeForm = (tight: boolean): ReactNode => (
    <form onSubmit={submit} noValidate className="mx-auto w-full max-w-sm">
      <h1 className={`font-extrabold tracking-tight ${tight ? "text-3xl" : "text-4xl short:text-3xl"}`}>{t.title}</h1>

      <div className={`space-y-5 short:space-y-4 ${tight ? "mt-6" : "mt-8 short:mt-6"}`}>
        <Field label={t.email}>
          {({ id }) => (
            <input
              id={id}
              type="email"
              name="email"
              autoComplete="username"
              placeholder={t.emailExample}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="control-input"
            />
          )}
        </Field>
        <Field label={t.password} error={error}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              className="control-input"
            />
          )}
        </Field>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="btn btn-solid mt-7 w-full rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent short:mt-6"
      >
        {t.submit}
      </button>

      {linked && backend?.openDemo && (
        <div
          className={`rounded-2xl border border-dashed border-line short:flex short:flex-wrap short:items-center short:justify-between short:gap-x-4 short:gap-y-2 short:px-4 short:py-3 ${tight ? "mt-6 p-4" : "mt-8 p-5 short:mt-6"}`}
        >
          <p className="font-semibold">{t.guestTitle}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted short:hidden">{t.guestBody}</p>
          <button
            type="button"
            onClick={() => {
              if (!sample) void backend.openDemo!();
            }}
            className="btn btn-line mt-4 rounded-full px-5 py-2.5 text-sm font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent short:mt-0 short:px-4 short:py-2"
          >
            {t.demoOpen}
          </button>
        </div>
      )}

      {!linked && (
        <div className={`rounded-2xl border border-dashed border-line ${tight ? "mt-6 p-4" : "mt-8 p-5"}`}>
          <p className="flex items-center gap-2 font-semibold">
            <CircleAlert className="size-5 text-accent" aria-hidden />
            {t.offTitle}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t.offBody}</p>
          {backend?.openDemo && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t.demoBody}</p>
              <button
                type="button"
                onClick={async () => onEnter(await backend.openDemo!())}
                className="btn btn-line mt-4 rounded-full px-5 py-2.5 text-sm font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
              >
                {t.demoOpen}
              </button>
            </>
          )}
        </div>
      )}

      <a
        href="/"
        className={`inline-flex items-center gap-1.5 border-b border-line pb-0.5 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent ${tight ? "mt-6 short:mt-5" : "mt-8 short:mt-5"}`}
      >
        {t.back}
        <ArrowUpRight className="size-4" aria-hidden />
      </a>
    </form>
  );
  const form = makeForm(false);
  const tight = makeForm(true);

  const feel = <SiteFeel effects={page.effects} />;
  const backdrop = <Backdrop kind={page.effects.backdrop} className="backdrop-on-blue" />;
  // A page that is one colour from edge to edge, with the form in a card on it.
  const whole = "control relative isolate min-h-dvh overflow-hidden text-white [clip-path:inset(0)]";
  const card = <div className={`w-full p-6 sm:p-8 ${CARD}`}>{form}</div>;

  // The blue over the whole page: the words on the left, the portrait standing in the
  // middle, and the form in a card on the right.
  if (layout === "wide")
    return (
      <>
        {feel}
        <div className={whole} style={{ background: BLUE_CARD }}>
          {backdrop}
          {picture && (
            <>
              <PortraitStage src={picture} side="middle" size="h-[min(84%,38vw)]" className="hidden xl:block" />
              {/* On a narrower screen there is no room between the words and the card: the
                  words go to the top and the portrait stands under them. */}
              <PortraitStage src={picture} side="left" size="h-[min(54%,40vw)]" className="hidden lg:block xl:hidden" />
            </>
          )}
          <div className="relative grid min-h-dvh gap-10 p-6 max-lg:short:gap-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_27rem] lg:p-14">
            <div className={`flex flex-col gap-10 max-lg:short:gap-6 ${picture ? "lg:max-xl:justify-start xl:justify-between" : "justify-between"}`}>
              <Brand page={page} />
              <Words stacked={!!picture} />
            </div>
            <div className="flex items-center">{card}</div>
          </div>
        </div>
      </>
    );

  // The form in the middle of the blue, rings opening behind it, and him standing behind
  // the card: only his head and shoulders show over its top edge.
  if (layout === "peek")
    return (
      <>
        {feel}
        <div className={`${whole} flex flex-col`} style={{ background: BLUE_CARD }}>
          {backdrop}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff">
            {[14, 22, 30, 38, 46, 54].map((radius, index) => (
              <circle key={radius} cx="50" cy="52" r={radius} strokeOpacity={0.2 - index * 0.03} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {/* On a wide screen the logo stands in the corner, out of the middle column's way. */}
          <div className="relative p-6 sm:p-10 lg:px-14 xl:absolute xl:left-0 xl:top-0 xl:z-10 xl:p-14">
            <Brand page={page} />
          </div>
          <div className="relative order-2 mx-auto my-auto w-full max-w-[29rem] px-6 pb-10 short:pb-6 xl:py-5">
            {/* Room over the card for as much of him as shows. */}
            {picture && <div className="h-[min(15vh,8rem)]" />}
            <div className="relative">
              {picture && (
                <img
                  src={picture}
                  alt=""
                  className={`pointer-events-none absolute bottom-[calc(100%-6rem)] left-1/2 h-[min(15vh+6rem,14rem)] w-auto max-w-none -translate-x-1/2 ${shade}`}
                />
              )}
              <div className={`relative w-full p-6 sm:p-8 ${CARD}`}>{tight}</div>
            </div>
          </div>
          {/* Under the wide layout a short screen has no room for the words over him: they go. */}
          <div className="relative order-1 px-6 pb-8 max-xl:short:hidden sm:px-10 lg:px-14 xl:absolute xl:bottom-14 xl:left-14 xl:order-3 xl:p-0">
            <Words stacked />
          </div>
        </div>
      </>
    );

  // The blue page, the words at the left, and the form as a staff pass on a lanyard: his
  // photo, name and place across its head, the form under a tear line.
  if (layout === "pass")
    return (
      <>
        {feel}
        <div className={whole} style={{ background: BLUE_CARD }}>
          {backdrop}
          <div className="relative grid min-h-dvh gap-10 p-6 max-lg:short:gap-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_28rem_minmax(0,0.3fr)] lg:px-14 lg:py-5">
            <div className="flex flex-col justify-between gap-10 lg:py-8">
              <Brand page={page} />
              {/* The pass carries his name: on a short phone the words give it their room. */}
              <Words stacked className={SHORT_OUT} />
            </div>
            <div className="flex items-center lg:pt-[3vh]">
              <div className="sign-pass relative w-full">
                <svg aria-hidden className="pointer-events-none absolute bottom-full left-1/2 hidden h-[70vh] w-48 -translate-x-1/2 lg:block" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
                  <path d="M3 0L50 100M97 0L50 100" stroke="var(--brand-yellow)" strokeWidth="11" vectorEffect="non-scaling-stroke" />
                </svg>
                <span aria-hidden className="absolute -top-3.5 left-1/2 z-10 hidden h-7 w-14 -translate-x-1/2 rounded-md border border-black/10 bg-white shadow-[0_4px_10px_rgba(5,8,15,0.4)] lg:block" />
                <div className={`overflow-hidden ${CARD}`}>
                  <div className="flex items-center gap-4 border-b border-dashed border-line px-6 pb-4 pt-6 sm:px-8">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-[linear-gradient(160deg,#3fb6b2,#2f6fb3)]">
                      {picture ? (
                        <img src={picture} alt="" className="absolute left-1/2 top-[4%] h-[230%] w-auto max-w-none -translate-x-1/2" />
                      ) : (
                        <LogoMark className="absolute inset-[26%] size-[48%] object-contain" logo={{ src: page.logo.src, light: "" }} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-accent">{t.pass}</p>
                      <p className="mt-1 truncate text-xl font-extrabold tracking-tight">{page.name}</p>
                      {about.place && <p className="mt-0.5 truncate text-sm text-muted">{about.place}</p>}
                    </div>
                  </div>
                  <div className="p-6 sm:px-8 sm:py-6">{tight}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    );

  // A dark page with a yellow tape run across it, the words moving along the tape. The form
  // is at the left; he stands at the right, in front of the tape, his head just over it.
  if (layout === "tape") {
    const run = `${t.staff}  •  ${t.kicker}  •  ${t.motto}  •  `;
    return (
      <>
        {feel}
        <div className={`${whole} flex flex-col`} style={{ background: DARK }}>
          {backdrop}
          <div className="relative p-6 sm:p-10 lg:px-14 lg:pb-6 lg:pt-14">
            <Brand page={page} />
          </div>
          <div className="relative flex flex-1 flex-col">
            {/* On a wide screen the tape is taken out of the column (control.css): the card
                stands over it, so the page stays one screen tall. */}
            <div aria-hidden className="soon-tape sign-tape -rotate-3">
              <div className="soon-run">
                {[0, 1].map((half) => (
                  <span key={half}>{run.repeat(8)}</span>
                ))}
              </div>
            </div>
            {picture && (
              <img
                src={picture}
                alt=""
                className={`pointer-events-none absolute bottom-0 right-[4%] z-[1] hidden h-[calc(100%+1rem)] w-auto max-w-none lg:block ${shade}`}
              />
            )}
            <div className="relative z-[2] my-auto w-full max-w-[34rem] px-6 pb-10 pt-2 short:pb-6 sm:px-10 lg:px-14 lg:pb-6 lg:pt-0">
              <p className="mb-6 max-w-sm text-lg leading-relaxed text-white/75 short:hidden lg:hidden">{t.lead}</p>
              {/* Solid here: the tape must not show through it. */}
              <div className={`w-full p-6 sm:p-8 ${CARD.replace("bg-bg/92", "bg-bg")}`}>{tight}</div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // A dark page and one light from above. He stands in it; the words are at the top left,
  // out of the light, and the form in a card on the right.
  if (layout === "stage")
    return (
      <>
        {feel}
        <div className={whole} style={{ background: "radial-gradient(60% 50% at 40% 100%, rgba(47,111,179,0.45), transparent 70%), #05080f" }}>
          {backdrop}
          <div aria-hidden className="sign-light hidden lg:block" />
          {picture && (
            <img
              src={picture}
              alt=""
              className="pointer-events-none absolute bottom-0 left-[40%] hidden h-[min(76%,42vw)] w-auto max-w-none -translate-x-1/2 drop-shadow-[0_0_60px_rgba(255,255,255,0.18)] lg:block"
            />
          )}
          <div className="relative grid min-h-dvh gap-10 p-6 max-lg:short:gap-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_27rem] lg:p-14">
            <div className="flex flex-col gap-10 max-lg:short:gap-6 lg:max-w-[17rem]">
              <Brand page={page} />
              <Words stacked />
            </div>
            <div className="flex items-center">{card}</div>
          </div>
        </div>
      </>
    );

  // The form first. Beside it the blue panel, his logo very large behind his portrait.
  if (layout === "mark")
    return (
      <>
        {feel}
        <div className="control grid min-h-dvh lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="order-2 flex flex-col justify-center px-6 py-10 short:py-6 sm:px-10 lg:order-1 lg:px-16">{form}</div>
          <div
            className="relative isolate order-1 flex flex-col gap-8 overflow-clip p-6 text-white [clip-path:inset(0)] max-lg:short:gap-6 sm:p-10 lg:order-2 lg:p-14"
            style={{ background: BLUE_CARD }}
          >
            {backdrop}
            <LogoMark
              className="pointer-events-none absolute left-1/2 top-[46%] hidden h-[78%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.14] lg:block"
              logo={{ src: page.logo.src, light: "" }}
            />
            <Brand page={page} />
            <div className="relative lg:mt-[2vh]">
              <SmallLine />
              <p className="mt-4 font-display text-5xl font-extrabold leading-none tracking-tight max-sm:short:text-4xl sm:text-6xl">{t.motto}</p>
              <p className={`mt-4 max-w-sm text-lg leading-relaxed text-white/75 ${SHORT_OUT}`}>{t.lead}</p>
            </div>
            {picture && (
              <img src={picture} alt="" className={`pointer-events-none absolute bottom-0 left-1/2 hidden h-[60%] w-auto max-w-none -translate-x-1/2 lg:block ${shade}`} />
            )}
          </div>
        </div>
      </>
    );

  return (
    <>
      {feel}
      <div className="control grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <BluePanel layout={layout} picture={picture} page={page} place={about.place} />
        <div className="flex flex-col justify-center px-6 py-10 short:py-6 sm:px-10 lg:px-16">{form}</div>
      </div>
    </>
  );
}
