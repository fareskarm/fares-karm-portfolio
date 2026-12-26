import { useState } from "react";
import { STAT_IDS, statShown, toolCount, type AboutContent, type StatId } from "@/content/parts";
import { useDraft } from "../draftContext";
import { Line, PictureField, TextList } from "../fields";
import { s } from "../strings";
import { Choice, Field, Panel, ScreenHead, Switch } from "../ui";

const t = s.about;
const THIS_YEAR = new Date().getFullYear();

/**
 * The About section: its words, the portrait, and the numbers. Each number is counted by
 * the site or typed by him ("+20"): its row says which, shows what it comes to now, and
 * asks only for what that choice needs.
 */
export default function About() {
  const { content, change } = useDraft();
  const { about } = content;
  const set = (patch: Partial<AboutContent>) => change((now) => ({ ...now, about: { ...now.about, ...patch } }));

  const year = about.careerStartYear;
  const yearGood = Number.isInteger(year) && year >= 1950 && year <= THIS_YEAR;
  const counted: Record<StatId, number> = {
    years: yearGood ? THIS_YEAR - year : 0,
    projects: content.work.projects.filter((project) => !project.hidden).length,
    brands: content.clients.filter((client) => !client.hidden).length,
    tools: toolCount(content.toolkit),
  };
  const setStat = (id: StatId, patch: Partial<AboutContent["stats"][StatId]>) =>
    set({ stats: { ...about.stats, [id]: { ...about.stats[id], ...patch } } });
  // What was typed for a number before it went back to being counted.
  const [kept, setKept] = useState<Partial<Record<StatId, string>>>({});

  return (
    <div>
      <ScreenHead kicker={s.fields.kicker} title={t.title} lead={t.lead} />

      <div className="mt-8 space-y-6">
        <Panel title={t.words.title}>
          <Line label={s.fields.smallLine} value={about.kicker} onChange={(kicker) => set({ kicker })} />
          <Line label={s.fields.headline} value={about.headline} onChange={(headline) => set({ headline })} />
          <TextList
            label={t.words.paragraphs}
            hint={t.words.paragraphsHint}
            values={about.paragraphs}
            onChange={(paragraphs) => set({ paragraphs })}
            one={t.words.paragraph}
            add={t.words.addParagraph}
            paragraphs
          />
        </Panel>

        <Panel title={t.portrait.title}>
          <PictureField
            label={t.portrait.picture}
            hint={t.portrait.pictureHint}
            value={about.photo.src}
            onChange={(src) => set({ photo: { ...about.photo, src } })}
            dark
          />
          {/* Only a picture can be described, and only a portrait has a name on it. */}
          {about.photo.src && (
            <>
              <Line
                label={s.fields.describe}
                hint={s.fields.describeHint}
                value={about.photo.alt}
                onChange={(alt) => set({ photo: { ...about.photo, alt } })}
              />
              <Line
                label={t.portrait.place}
                hint={t.portrait.placeHint(content.page.name)}
                value={about.place}
                onChange={(place) => set({ place })}
              />
            </>
          )}
        </Panel>

        <Panel title={t.numbers.title}>
          <p className="text-sm leading-relaxed text-muted">{t.numbers.about}</p>

          <ul className="space-y-3">
            {STAT_IDS.map((id) => {
              const stat = about.stats[id];
              const typed = stat.value !== undefined;
              const shown = statShown(stat.value, counted[id]);
              return (
                <li key={id} className="space-y-4 rounded-2xl border border-line bg-bg p-3 sm:p-4">
                  <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 ${stat.hidden ? "opacity-60" : ""}`}>
                    {/* The number as the site draws it now. */}
                    <p className="min-w-16 shrink-0 font-display text-4xl font-extrabold leading-none tracking-tight tabular-nums">
                      {shown.before}
                      {shown.number}
                      {shown.after}
                    </p>
                    <div className="min-w-0 flex-1 basis-56">
                      <input
                        aria-label={`${t.numbers.label}: ${stat.label}`}
                        value={stat.label}
                        onChange={(event) => setStat(id, { label: event.target.value })}
                        className="control-input"
                      />
                    </div>
                    <div className="shrink-0">
                      <Switch
                        label={t.numbers.show}
                        checked={!stat.hidden}
                        onChange={(on) => setStat(id, { hidden: on ? undefined : true })}
                      />
                    </div>
                  </div>

                  {/* A hidden number asks nothing more. */}
                  {!stat.hidden && (
                    <Choice
                      title={t.numbers.source}
                      value={typed ? "typed" : "auto"}
                      options={t.numbers.modes}
                      notes={{ auto: t.numbers.counted[id] }}
                      onChange={(mode: "auto" | "typed") => {
                        if (mode === "typed") return setStat(id, { value: kept[id] ?? String(counted[id]) });
                        // What was typed comes back if he returns to typing it, on this screen.
                        setKept((now) => ({ ...now, [id]: stat.value }));
                        setStat(id, { value: undefined });
                      }}
                    >
                      {typed && (
                        <Line
                          label={t.numbers.typed}
                          hint={stat.value?.trim() ? t.numbers.typedHint : t.numbers.typedEmpty}
                          value={stat.value ?? ""}
                          example={t.numbers.typedExample}
                          onChange={(value) => setStat(id, { value })}
                        />
                      )}
                      {/* Only the counted years need the year they are counted from. */}
                      {!typed && id === "years" && (
                        <Field
                          label={t.numbers.since}
                          hint={yearGood ? t.numbers.sinceHint(counted.years) : undefined}
                          error={yearGood ? undefined : t.numbers.sinceError}
                        >
                          {({ id: field, describedBy, invalid }) => (
                            <input
                              id={field}
                              inputMode="numeric"
                              maxLength={4}
                              value={year ? String(year) : ""}
                              onChange={(event) => set({ careerStartYear: Number(event.target.value.replace(/\D/g, "")) })}
                              aria-invalid={invalid}
                              aria-describedby={describedBy}
                              className="control-input max-w-32"
                            />
                          )}
                        </Field>
                      )}
                    </Choice>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
