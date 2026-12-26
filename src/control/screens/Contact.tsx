import { useRef, useState } from "react";
import { ArrowUpRight, Upload } from "lucide-react";
import type { ContactContent } from "@/content/parts";
import { useDraft } from "../draftContext";
import { Line, LinkList, Text, TextLink, TextList } from "../fields";
import { isWebLink } from "../links";
import { DOC_ACCEPT, uploadDoc } from "../media";
import { s } from "../strings";
import { Follows, Panel, ScreenHead, Switch } from "../ui";

const t = s.contact;

const emailGood = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const numberGood = (value: string) => /^\d{8,15}$/.test(value);

/** The CV: the file that is set, and the two ways to set one (a PDF from this device, or a link). */
function CvFile({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [pasting, setPasting] = useState(() => isWebLink(value));

  const send = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSending(true);
    try {
      onChange((await uploadDoc(file)).url);
      setPasting(false);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t.reach.cvErrors.failed);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      {value ? (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="min-w-0 truncate rounded-xl border border-line bg-bg px-3 py-2 font-mono text-[0.8125rem]">{value}</span>
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-accent underline-offset-4 hover:underline"
          >
            {t.reach.cvOpen}
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
          <TextLink onClick={() => onChange("")}>{s.fields.pictureRemove}</TextLink>
        </p>
      ) : (
        <p className="text-sm text-muted">{t.reach.cvNone}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          disabled={sending}
          onClick={() => input.current?.click()}
          className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
        >
          <Upload className="size-4" aria-hidden />
          {sending ? t.reach.cvSending : t.reach.cvUpload}
        </button>
        <input
          ref={input}
          type="file"
          accept={DOC_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            void send(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {!pasting && <TextLink onClick={() => setPasting(true)}>{t.reach.cvPaste}</TextLink>}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      )}
      {pasting && (
        <div className="mt-4 animate-[control-rise_0.25s_ease-out]">
          <Line label={t.reach.cvAddress} value={value} example={t.reach.cvExample} inputMode="url" onChange={onChange} />
        </div>
      )}
    </div>
  );
}

/**
 * The Contact section: its words, the ways to reach him, and the row of links. A switch
 * opens what it asks for (the CV's file, the WhatsApp number), and the LinkedIn address
 * is asked for only while there is no email, which is the one time the site uses it.
 */
export default function Contact() {
  const { content, change } = useDraft();
  const { contact } = content;
  const set = (patch: Partial<ContactContent>) => change((now) => ({ ...now, contact: { ...now.contact, ...patch } }));

  // What was typed under a switch stays while the switch is off, on this screen.
  const [cv, setCv] = useState(contact.cv);
  const [cvOn, setCvOn] = useState(contact.cv !== "");
  const [number, setNumber] = useState(contact.whatsapp);
  const [whatsappOn, setWhatsappOn] = useState(contact.whatsapp !== "");
  const email = contact.email.trim();

  return (
    <div>
      <ScreenHead kicker={s.fields.kicker} title={t.title} lead={t.lead} />

      <div className="mt-8 space-y-6">
        <Panel title={t.words.title}>
          <Line label={s.fields.smallLine} value={contact.kicker} onChange={(kicker) => set({ kicker })} />
          <Line label={t.words.question} value={contact.question} onChange={(question) => set({ question })} />
          <Line label={t.words.answer} value={contact.answer} onChange={(answer) => set({ answer })} />
          <TextList
            label={t.words.openTo}
            hint={t.words.openToHint}
            values={contact.openTo}
            onChange={(openTo) => set({ openTo })}
            one={t.words.chip}
            add={t.words.addChip}
          />
          {contact.openTo.length > 0 && (
            <Line label={t.words.openToLabel} value={contact.openToLabel} onChange={(openToLabel) => set({ openToLabel })} />
          )}
          <Line label={t.words.place} value={contact.place} onChange={(place) => set({ place })} />
        </Panel>

        <Panel title={t.reach.title}>
          <div>
            <Line
              label={t.reach.email}
              hint={t.reach.emailHint}
              error={email && !emailGood(email) ? t.reach.emailError : undefined}
              value={contact.email}
              example={s.login.emailExample}
              inputMode="email"
              onChange={(next) => set({ email: next.trim() })}
            />
            {!email && (
              <Follows>
                <p className="text-sm leading-relaxed text-muted">{t.reach.noEmail}</p>
                <Line
                  label={t.reach.linkedin}
                  value={contact.linkedin}
                  example={s.fields.linkAddressExample}
                  inputMode="url"
                  onChange={(linkedin) => set({ linkedin: linkedin.trim() })}
                />
              </Follows>
            )}
          </div>

          <Text label={t.reach.note} hint={t.reach.noteHint} rows={3} value={contact.nameNote} onChange={(nameNote) => set({ nameNote })} />

          <div>
            <Switch
              label={t.reach.cv}
              hint={t.reach.cvHint}
              checked={cvOn}
              onChange={(on) => {
                setCvOn(on);
                set({ cv: on ? cv : "" });
              }}
            />
            {cvOn && (
              <Follows>
                <CvFile
                  value={contact.cv}
                  onChange={(next) => {
                    setCv(next);
                    set({ cv: next.trim() });
                  }}
                />
              </Follows>
            )}
          </div>

          <div>
            <Switch
              label={t.reach.whatsapp}
              hint={t.reach.whatsappHint}
              checked={whatsappOn}
              onChange={(on) => {
                setWhatsappOn(on);
                set({ whatsapp: on && numberGood(number) ? number : "" });
              }}
            />
            {whatsappOn && (
              <Follows>
                <Line
                  label={t.reach.number}
                  hint={t.reach.numberHint}
                  error={number && !numberGood(number) ? t.reach.numberError : undefined}
                  value={number}
                  example={t.reach.numberExample}
                  inputMode="numeric"
                  onChange={(next) => {
                    // Spaces, dashes and a plus sign are dropped as they are typed or pasted.
                    const digits = next.replace(/[\s+()-]/g, "");
                    setNumber(digits);
                    // Only a whole number reaches the site: half of one would open a wrong chat.
                    set({ whatsapp: numberGood(digits) ? digits : "" });
                  }}
                />
              </Follows>
            )}
          </div>

          <Switch label={t.reach.hold} hint={t.reach.holdHint} checked={contact.holdPlaces} onChange={(holdPlaces) => set({ holdPlaces })} />
        </Panel>

        <Panel title={t.links.title}>
          <LinkList
            label={t.links.title}
            hint={t.links.about}
            links={contact.links}
            onChange={(links) => set({ links })}
            one={t.links.one}
            add={t.links.add}
          />
        </Panel>
      </div>
    </div>
  );
}
