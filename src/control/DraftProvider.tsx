import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { builtIn, getPublished, setPublished, type SiteContent } from "@/content/store";
import { liveSettled } from "@/lib/live";
import type { Backend } from "./data/backend";
import { DraftContext, type Draft } from "./draftContext";

/** Holds the draft for every screen, and saves it a moment after each change. */
export default function DraftProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [state, setState] = useState<Draft["state"]>("saved");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // What the live site shows, as text: the draft is compared with it.
  const [live, setLive] = useState("");
  const base = useRef<SiteContent>(builtIn);
  const latest = useRef<SiteContent | null>(null);
  const unsaved = useRef(false);
  const timer = useRef(0);

  /** Takes up what the live site shows: what a draft starts from, and goes back to. */
  const rebase = useCallback((published: SiteContent) => {
    base.current = published;
    setPublished(published);
    setLive(JSON.stringify(published));
  }, []);

  /** What the live site shows now, asked of the backend where it knows. */
  const readLive = useCallback(async (): Promise<SiteContent> => {
    if (backend.loadPublished) return (await backend.loadPublished()) ?? builtIn;
    await liveSettled();
    return getPublished();
  }, [backend]);

  useEffect(() => {
    let on = true;
    Promise.all([readLive().catch(() => getPublished()), backend.loadDraft()]).then(([published, draft]) => {
      if (!on) return;
      rebase(published);
      latest.current = draft ?? published;
      setContent(latest.current);
    });
    return () => {
      on = false;
    };
  }, [backend, readLive, rebase]);

  // The dashboard open in two tabs, or by two members, is one draft, not two: a change, a
  // discard or a publish made elsewhere is taken up here, so nobody can save an older copy
  // over it.
  useEffect(
    () =>
      backend.watchDraft(async (draft) => {
        window.clearTimeout(timer.current);
        unsaved.current = false;
        // The draft ended elsewhere: discarded, or published, and then the live site moved on.
        if (!draft) await readLive().then(rebase, () => {});
        latest.current = draft ?? base.current;
        setContent(latest.current);
        setState("saved");
      }),
    [backend, readLive, rebase],
  );

  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!unsaved.current || !latest.current) return;
    unsaved.current = false;
    try {
      await backend.saveDraft(latest.current);
      // A change made while this save was on its way has its own save coming.
      if (!unsaved.current) {
        setState("saved");
        setSavedAt(new Date());
      }
    } catch {
      unsaved.current = true;
      setState("failed");
    }
  }, [backend]);

  const change = useCallback<Draft["change"]>(
    (edit) => {
      if (!latest.current) return;
      const next = edit(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      unsaved.current = true;
      setContent(next);
      setState("saving");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(save, 400);
    },
    [save],
  );

  const discard = useCallback(async () => {
    window.clearTimeout(timer.current);
    unsaved.current = false;
    await backend.clearDraft();
    latest.current = base.current;
    setContent(base.current);
    setState("saved");
    setSavedAt(null);
  }, [backend]);

  const send = backend.publish;
  const publish = useMemo<Draft["publish"]>(
    () =>
      send &&
      (async (by) => {
        const going = latest.current;
        if (!going) return;
        window.clearTimeout(timer.current);
        unsaved.current = false;
        await send(going, by);
        rebase(going);
        setState("saved");
        setSavedAt(null);
      }),
    [send, rebase],
  );

  // Nothing typed is lost to a closed tab.
  useEffect(() => {
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, [save]);

  const differs = useMemo(() => content !== null && JSON.stringify(content) !== live, [content, live]);

  if (!content) return null;
  return (
    <DraftContext.Provider value={{ content, change, state, savedAt, differs, discard, publish }}>
      {children}
    </DraftContext.Provider>
  );
}
