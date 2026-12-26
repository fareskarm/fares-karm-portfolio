import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { NoticeBox } from "@/components/ConsentNotice";
import {
  CONSENT_LOOKS,
  TOOL_IDS,
  TOOLS,
  toolsInUse,
  tracksVisitors,
  type ConsentLook,
  type ToolId,
  type TrackingSettings,
} from "@/content/site-settings";
import { useDraft } from "../draftContext";
import { Line, Text, TextLink } from "../fields";
import { go } from "../route";
import { s } from "../strings";
import { Choice, Follows, Panel, ScreenHead, Switch } from "../ui";
import RandomRow from "./RandomRow";

const t = s.tracking;

/** An id as its tool writes it: Google's and TikTok's in capitals, Clarity's in small letters, Meta's in digits. */
const tidy: Record<ToolId, (typed: string) => string> = {
  ga4: (typed) => typed.trim().toUpperCase(),
  gtm: (typed) => typed.trim().toUpperCase(),
  clarity: (typed) => typed.trim().toLowerCase(),
  metaPixel: (typed) => typed.replace(/\D/g, ""),
  tiktokPixel: (typed) => typed.trim().toUpperCase(),
};

/** One tool: its switch, and under it the id it asks for. */
function Tool({ tool, value, onChange }: { tool: ToolId; value: string; onChange: (next: string) => void }) {
  // What was typed stays while the switch is off, on this screen.
  const [kept, setKept] = useState(value);
  const [on, setOn] = useState(value !== "");
  const good = TOOL_IDS[tool].test(kept);

  return (
    <div>
      <Switch
        label={t.tools.names[tool]}
        hint={t.tools.about[tool]}
        checked={on}
        onChange={(next) => {
          setOn(next);
          onChange(next ? kept : "");
        }}
      />
      {on && (
        <Follows>
          <Line
            label={t.tools.idLabel}
            hint={t.tools.where[tool]}
            error={kept && !good ? t.tools.wrong : undefined}
            value={kept}
            example={t.tools.examples[tool]}
            onChange={(typed) => {
              const next = tidy[tool](typed);
              setKept(next);
              onChange(next);
            }}
          />
          <p className="flex items-center gap-1.5 text-sm text-muted">
            {good && <Check className="size-4 text-accent" aria-hidden />}
            {good ? t.tools.set : kept ? "" : t.tools.waiting}
          </p>
        </Follows>
      )}
    </div>
  );
}

/**
 * The tools that watch the site's visitors, and the cookie notice that stands in front of
 * them. A tool's switch opens its id; the notice's switch opens its words. Only a tool
 * whose id is whole is ever loaded.
 */
export default function Tracking() {
  const { content, change } = useDraft();
  const { tracking } = content.site;
  const set = (patch: Partial<TrackingSettings>) =>
    change((now) => ({ ...now, site: { ...now.site, tracking: { ...now.site.tracking, ...patch } } }));
  const setConsent = (patch: Partial<TrackingSettings["consent"]>) => set({ consent: { ...tracking.consent, ...patch } });

  const [code, setCode] = useState(tracking.code);
  const [codeOn, setCodeOn] = useState(tracking.code !== "");
  const inUse = toolsInUse(tracking);
  const tracks = tracksVisitors(tracking);

  return (
    <div>
      <ScreenHead kicker={s.groups.insights} title={t.title} lead={t.lead} />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{t.rules}</p>

      <div className="mt-8 space-y-6">
        <Panel title={t.tools.title}>
          {TOOLS.map((tool) => (
            <Tool key={tool} tool={tool} value={tracking[tool]} onChange={(next) => set({ [tool]: next })} />
          ))}
          {inUse.includes("ga4") && inUse.includes("gtm") && (
            <p className="rounded-2xl border border-line bg-bg px-4 py-3 text-sm leading-relaxed text-muted">{t.tools.twice}</p>
          )}
        </Panel>

        <Panel title={t.code.title}>
          <div>
            <Switch
              label={t.code.on}
              hint={t.code.hint}
              checked={codeOn}
              onChange={(on) => {
                setCodeOn(on);
                set({ code: on ? code : "" });
              }}
            />
            {codeOn && (
              <Follows>
                <div className="[&_textarea]:font-mono [&_textarea]:text-[0.8125rem]">
                  <Text
                    label={t.code.label}
                    hint={t.code.warn}
                    rows={7}
                    value={code}
                    onChange={(next) => {
                      setCode(next);
                      set({ code: next });
                    }}
                  />
                </div>
              </Follows>
            )}
          </div>
        </Panel>

        <Panel title={t.consent.title}>
          <div>
            <Switch label={t.consent.on} hint={t.consent.onHint} checked={tracking.consent.on} onChange={(on) => setConsent({ on })} />
            {tracking.consent.on ? (
              <Follows>
                {!tracks && <p className="text-sm leading-relaxed text-muted">{t.consent.idle}</p>}
                <Line label={t.consent.heading} hint={t.consent.headingHint} value={tracking.consent.title} onChange={(title) => setConsent({ title })} />
                <Text label={t.consent.text} rows={3} value={tracking.consent.text} onChange={(text) => setConsent({ text })} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Line label={t.consent.accept} value={tracking.consent.accept} onChange={(accept) => setConsent({ accept })} />
                  <Line label={t.consent.decline} value={tracking.consent.decline} onChange={(decline) => setConsent({ decline })} />
                </div>
                <Choice
                  title={t.consent.look}
                  value={tracking.consent.look}
                  options={Object.fromEntries(CONSENT_LOOKS.map((look) => [look, t.consent.looks[look]]))}
                  notes={t.consent.lookNotes}
                  onChange={(look: ConsentLook) => setConsent({ look })}
                />
                <RandomRow name="consent" />
                <div>
                  <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted">{t.consent.sample}</p>
                  {/* The notice as the site draws it (components/ConsentNotice.tsx). */}
                  <div className={`mt-2 ${tracking.consent.look === "card" ? "max-w-[25rem]" : ""}`} aria-hidden>
                    <NoticeBox consent={tracking.consent} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{t.consent.lookAll}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <a
                      href="/?preview"
                      target="fk-preview"
                      className="inline-flex items-center gap-1 font-medium text-accent underline-offset-4 hover:underline"
                    >
                      {t.consent.see}
                      <ArrowUpRight className="size-4" aria-hidden />
                    </a>
                    {t.consent.seeHint}
                  </p>
                </div>
              </Follows>
            ) : (
              tracks && (
                <Follows>
                  <p className="text-sm font-medium leading-relaxed text-[var(--danger)]">{t.consent.off}</p>
                </Follows>
              )
            )}
          </div>
        </Panel>

        <Panel title={t.counter.title}>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-muted">
            {t.counter.body}
            <TextLink onClick={() => go("analytics")}>{t.counter.open}</TextLink>
          </p>
        </Panel>
      </div>
    </div>
  );
}
