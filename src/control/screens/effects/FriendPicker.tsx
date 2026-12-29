import { useEffect, useRef, useState } from "react";
import { Eye, Play } from "lucide-react";
import { CAST } from "@/components/friends/cast";
import { startFriend, type RunningFriend } from "@/components/friends/engine";
import { Group, REST, make, type Pose } from "@/components/friends/rig";
import "@/components/friends/friend.css";
import LogoMark from "@/components/LogoMark";
import { FRIEND_LINES, FRIEND_WORDS, FRIENDS, linesOf, type FriendId, type FriendLine, type FriendLines, type FriendSettings } from "@/content/friends";
import { Line, TextLink } from "../../fields";
import { s } from "../../strings";
import { SearchBox, Switch } from "../../ui";

const t = s.effects.friend;

/** One character standing in its card: it blinks and looks about while the mouse is on the card. */
function Portrait({ id, lively }: { id: FriendId; lively: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const draw = useRef<((pose: Pose) => void) | null>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    let gone = false;
    void CAST[id]().then(({ default: build }) => {
      if (gone) return;
      svg.replaceChildren();
      const under = make("g", {}, svg);
      const character = build(new Group(make("g", {}, svg), under));
      draw.current = character.draw;
      character.draw({ ...REST });
    });
    return () => {
      gone = true;
      draw.current = null;
    };
  }, [id]);

  useEffect(() => {
    if (!lively || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const at = (now - from) / 1000 + 0.001;
      draw.current?.({ ...REST, t: at, walk: Math.min(1, at * 4), beat: at * 1.9, mood: "happy", look: [0.7, 0] });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      draw.current?.({ ...REST });
    };
  }, [lively]);

  return <svg ref={ref} viewBox="-72 -118 144 128" className="h-24 w-full" aria-hidden />;
}

/** The character of the site: whether there is one, who, what it says, and a stage to try it on. */
export default function FriendPicker({ value, headline, onChange }: { value: FriendSettings; headline: string; onChange: (next: FriendSettings) => void }) {
  const [search, setSearch] = useState("");
  const [over, setOver] = useState<FriendId | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const running = useRef<RunningFriend | null>(null);
  const { who, talks } = value;
  const lines = linesOf(value, who);
  const words = JSON.stringify(lines);

  const asked = search.trim().toLowerCase();
  const shown = FRIENDS.filter((id) => !asked || `${t.names[id]} ${t.notes[id]}`.toLowerCase().includes(asked));

  // The stage plays with the lines as they are. While they are typed it waits for a pause.
  const first = useRef(who);
  useEffect(() => {
    if (!value.on) return;
    let gone = false;
    const settled = first.current === who && running.current !== null;
    const timer = window.setTimeout(
      () =>
        void CAST[who]().then(({ default: build }) => {
          if (gone || !stage.current) return;
          running.current?.end();
          running.current = startFriend(stage.current, { id: who, make: build, lines: JSON.parse(words), talks, boxed: true, settled });
          first.current = who;
        }),
      settled ? 700 : 0,
    );
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [who, words, talks, value.on]);
  useEffect(
    () => () => {
      running.current?.end();
      running.current = null;
    },
    [value.on],
  );

  const setLine = (key: FriendLine, next: string) => {
    const own: Partial<FriendLines> = { ...value.lines[who], [key]: next };
    if (next === FRIEND_WORDS[who][key]) delete own[key];
    const all = { ...value.lines, [who]: own };
    if (!Object.keys(own).length) delete all[who];
    onChange({ ...value, lines: all });
  };

  return (
    <>
      <p className="text-sm leading-relaxed text-muted">{t.about}</p>
      <Switch label={t.on} checked={value.on} onChange={(on) => onChange({ ...value, on })} />
      {value.on && (
        <>
          <div>
            <SearchBox value={search} onChange={setSearch} label={t.search} />
            <div role="group" aria-label={t.title} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {shown.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === who}
                  onClick={() => onChange({ ...value, who: id })}
                  onPointerEnter={() => setOver(id)}
                  onPointerLeave={() => setOver(null)}
                  className={`rounded-2xl border p-3 text-center text-sm font-semibold outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    id === who ? "border-accent bg-accent/10" : "border-line hover:border-accent"
                  }`}
                >
                  <Portrait id={id} lively={over === id} />
                  <span className="mt-2 block">{t.names[id]}</span>
                </button>
              ))}
            </div>
            {!shown.length && <p className="mt-3 text-sm text-muted">{t.none}</p>}
            <p className="mt-4 text-sm leading-relaxed text-muted">{t.notes[who]}</p>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-muted">
                {t.stage} · <span className="normal-case tracking-normal">{t.stageHint}</span>
              </p>
              <button
                type="button"
                onClick={() => running.current?.enter()}
                className="btn btn-line inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Play className="size-4" aria-hidden />
                {t.enter}
              </button>
            </div>
            {/* The film's last card, small: what it comes in on. There is room over it, since some of them stand on the logo. */}
            <div className="relative mt-2 grid h-[30rem] justify-items-center overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#5bb9c4_0%,#3f8fb8_45%,#2a62a6_100%)] pt-40 text-center text-white">
              <div data-friend-card className="h-fit">
                <div data-over="logo" className="mx-auto w-14 [&_svg]:h-auto [&_svg]:w-full">
                  <LogoMark logo={{ src: "", light: "" }} />
                </div>
                <p data-over="headline" className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
                  {headline || "Be Different."}
                </p>
              </div>
              <div ref={stage} className="friend friend-boxed" data-state="away" />
            </div>
          </div>

          <div>
            <Switch label={t.talks} checked={talks} onChange={(next) => onChange({ ...value, talks: next })} />
            <p className="mt-2 text-sm text-muted">{talks ? t.linesHint : t.silentHint}</p>
            {talks && (<><div className="mt-4 grid gap-4 lg:grid-cols-2">
              {FRIEND_LINES.map((key) => (
                <div key={key} className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Line label={t.moments[key]} value={lines[key]} onChange={(next) => setLine(key, next)} />
                  </div>
                  <button
                    type="button"
                    aria-label={t.see(t.moments[key])}
                    title={t.see(t.moments[key])}
                    onClick={() => {
                      stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                      running.current?.show(key);
                    }}
                    className="grid size-11 shrink-0 place-items-center rounded-xl border border-line outline-offset-2 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Eye className="size-4" aria-hidden />
                  </button>
                </div>
              ))}
            </div>
            {value.lines[who] && (
              <div className="mt-4">
                <TextLink
                  onClick={() => {
                    const all = { ...value.lines };
                    delete all[who];
                    onChange({ ...value, lines: all });
                  }}
                >
                  {t.reset}
                </TextLink>
              </div>
            )}</>)}
          </div>
        </>
      )}
    </>
  );
}
