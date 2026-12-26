import { useState } from "react";
import { DEFAULT_LINES, isLines, MAX_LINES } from "@/content/lines";
import { lookOf } from "@/content/looks";
import { useDraft } from "../draftContext";
import { s } from "../strings";
import { Field } from "../ui";

const t = s.clients.lines;

/**
 * How many lines the brands move in, typed as a number. It is shown where the look of the
 * section is picked and over the list of brands, and only while the look has moving lines.
 */
export default function ClientLines({ className = "" }: { className?: string }) {
  const { content, change } = useDraft();
  const section = content.page.sections.find(({ id }) => id === "clients");
  const saved = section?.lines ?? DEFAULT_LINES;
  // What is being typed, kept apart until it is a number the section can use.
  const [typed, setTyped] = useState<string | null>(null);
  const look = lookOf("clients", section?.look);
  if (look !== "strip" && look !== "names") return null;

  const set = (value: string) => {
    setTyped(value);
    const lines = Number(value);
    if (!value.trim() || !isLines(lines)) return;
    change((now) => ({
      ...now,
      page: {
        ...now.page,
        sections: now.page.sections.map((one) => (one.id === "clients" ? { ...one, lines } : one)),
      },
    }));
  };
  const wrong = typed !== null && typed.trim() !== "" && !isLines(Number(typed));

  return (
    <div className={`rounded-2xl border border-line bg-surface/50 p-4 sm:p-5 ${className}`}>
      <Field label={t.label} hint={t.hint} error={wrong ? t.error : undefined}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_LINES}
            step={1}
            value={typed ?? String(saved)}
            onChange={(event) => set(event.target.value)}
            // Left empty or out of range, it goes back to the number that is kept.
            onBlur={() => setTyped(null)}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="control-input !w-28"
          />
        )}
      </Field>
    </div>
  );
}
