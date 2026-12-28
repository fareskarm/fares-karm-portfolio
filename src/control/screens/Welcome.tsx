import { ArrowRight, ArrowUpRight, Eye, Monitor, Palette, Rows3 } from "lucide-react";
import { go } from "../route";
import { s } from "../strings";
import { Panel, ScreenHead } from "../ui";

const t = s.welcome;

const card =
  "group flex h-full w-full flex-col rounded-3xl border border-line bg-surface/50 p-5 text-left outline-offset-4 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent sm:p-6";

/** What a card holds: its number, what to try, and where it leads. */
function Inside({ index, icon: Icon, out = false }: { index: number; icon: typeof Eye; out?: boolean }) {
  const step = t.steps[index];
  const Way = out ? ArrowUpRight : ArrowRight;
  return (
    <>
      <span className="flex items-center justify-between">
        <Icon className="size-6 text-accent" aria-hidden />
        <span className="font-mono text-xs text-muted" aria-hidden>
          0{index + 1}
        </span>
      </span>
      <span className="mt-6 text-xl font-extrabold tracking-tight">{step.title}</span>
      <span className="mt-2 text-sm leading-relaxed text-muted">{step.body}</span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold transition-colors group-hover:text-accent">
        {step.go}
        <Way className="size-4" aria-hidden />
      </span>
    </>
  );
}

/** The first screen of the demo: what this place is, three things to try, and how it was made. */
export default function Welcome() {
  return (
    <div>
      <ScreenHead kicker={t.kicker} title={t.title} lead={t.lead} />

      <p className="mt-6 flex items-start gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-sm leading-relaxed text-muted md:hidden">
        <Monitor className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
        {t.phone}
      </p>

      <h2 className="mt-10 text-xl font-extrabold tracking-tight">{t.tryTitle}</h2>
      <ol className="mt-4 grid gap-4 md:grid-cols-3">
        <li>
          <button type="button" onClick={() => go("identity")} className={card}>
            <Inside index={0} icon={Palette} />
          </button>
        </li>
        <li>
          <button type="button" onClick={() => go("sections")} className={card}>
            <Inside index={1} icon={Rows3} />
          </button>
        </li>
        <li>
          <a href="/?preview" target="fk-preview" className={card}>
            <Inside index={2} icon={Eye} out />
          </a>
        </li>
      </ol>

      <div className="mt-6">
        <Panel title={t.how.title}>
          <ul className="grid gap-6 sm:grid-cols-2">
            {t.how.points.map((point) => (
              <li key={point.title}>
                <h3 className="font-semibold">{point.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{point.body}</p>
              </li>
            ))}
          </ul>
          <p className="text-sm leading-relaxed text-muted">{t.how.made}</p>
        </Panel>
      </div>
    </div>
  );
}
