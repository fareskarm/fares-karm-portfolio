import { useState, type FormEvent } from "react";
import { s } from "./strings";
import { Field } from "./ui";

const t = s.login.newPassword;
const SHORTEST = 8;

/**
 * What a member meets after signing in with a password someone else chose for them: they
 * replace it before anything opens. The password goes straight to the accounts service and
 * is kept nowhere here.
 */
export default function NewPassword({
  onSave,
  onDone,
  onSignOut,
}: {
  /** Rejects with "weak" or "failed". */
  onSave: (password: string) => Promise<void>;
  onDone: () => void;
  onSignOut: () => void;
}) {
  const [first, setFirst] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const short = first.length < SHORTEST ? t.short : "";
  const differ = !short && first !== again ? t.differ : "";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (short || differ) return;
    setBusy(true);
    setProblem("");
    try {
      await onSave(first);
      onDone();
    } catch (error) {
      setProblem(error instanceof Error && error.message === "weak" ? t.weak : t.failed);
      setBusy(false);
    }
  };

  return (
    <div className="control grid min-h-dvh place-items-center px-6 py-10">
      <form onSubmit={submit} noValidate className="w-full max-w-sm">
        <h1 className="text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="mt-3 leading-relaxed text-muted">{t.lead}</p>

        <div className="mt-8 space-y-5">
          <Field label={t.first} hint={t.firstHint} error={tried ? short || problem : undefined}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="password"
                name="new-password"
                autoComplete="new-password"
                value={first}
                onChange={(event) => {
                  setFirst(event.target.value);
                  setProblem("");
                }}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className="control-input"
              />
            )}
          </Field>
          <Field label={t.again} error={tried ? differ : undefined}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="password"
                name="new-password-again"
                autoComplete="new-password"
                value={again}
                onChange={(event) => setAgain(event.target.value)}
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
          className="btn btn-solid mt-7 w-full rounded-full px-6 py-3 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {t.save}
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 border-b border-line pb-0.5 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent"
        >
          {t.signOut}
        </button>
      </form>
    </div>
  );
}
