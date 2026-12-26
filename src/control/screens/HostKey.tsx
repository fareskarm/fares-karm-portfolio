import { useEffect, useState, type FormEvent } from "react";
import { backend } from "../data/backend";
import { TextLink } from "../fields";
import { s } from "../strings";
import { Field } from "../ui";

const t = s.settings.hosting.hostKey;

/**
 * The file host's own key, for the owner to save once: with it, a picture deleted in the
 * library is deleted at the host too. What was typed is never shown again, only whether a
 * key is saved. A member sees one line saying when their deletes reach the host.
 */
export default function HostKey({ owner }: { owner: boolean }) {
  const host = backend?.host;
  const [saved, setSaved] = useState<boolean | null>(null);
  const [key, setKey] = useState("");
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!host || !owner) return;
    let live = true;
    void host.has().then(
      (has) => live && setSaved(has),
      () => live && setSaved(false),
    );
    return () => {
      live = false;
    };
  }, [host, owner]);

  if (!host) return null;
  if (!owner) return <p className="text-sm leading-relaxed text-muted">{t.members}</p>;
  if (saved === null) return null;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    // Two slips the host would only answer with a refusal: the stars copied in place of the
    // secret, and the key pasted on both lines. Each is named here, without asking the host.
    const typed = secret.trim();
    if (/^[*\u2022\u25cf\u00b7.]+$/.test(typed)) return setError(t.errors.stars);
    if (typed === key.trim() || /^\d+$/.test(typed)) return setError(t.errors.same);
    setBusy(true);
    setError("");
    try {
      await host.save(key, secret);
      setKey("");
      setSecret("");
      setSaved(true);
    } catch (problem) {
      setError(problem instanceof Error && problem.message === "wrong" ? t.errors.wrong : t.errors.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="text-sm font-semibold">{t.title}</p>
      {saved ? (
        <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
          <p>{t.on}</p>
          <p>{t.kept}</p>
          <TextLink onClick={() => void host.clear().then(() => setSaved(false))}>{t.remove}</TextLink>
        </div>
      ) : (
        <form onSubmit={save} className="mt-2 space-y-4">
          <p className="text-sm leading-relaxed text-muted">{t.off}</p>
          <p className="text-sm leading-relaxed text-muted">{t.where}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.key}>
              {({ id }) => (
                <input id={id} value={key} onChange={(event) => setKey(event.target.value)} autoComplete="off" spellCheck={false} className="control-input" />
              )}
            </Field>
            <Field label={t.secret} error={error || undefined}>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="password"
                  value={secret}
                  onChange={(event) => setSecret(event.target.value)}
                  autoComplete="off"
                  aria-invalid={invalid}
                  aria-describedby={describedBy}
                  className="control-input"
                />
              )}
            </Field>
          </div>
          <button
            type="submit"
            disabled={busy || !key.trim() || !secret.trim()}
            className="btn btn-line inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
          >
            {busy ? t.saving : t.save}
          </button>
        </form>
      )}
    </div>
  );
}
