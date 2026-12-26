import { useEffect, useState } from "react";
import { isFramed, shows } from "@/content/preview";
import "./control.css";
import { backend, type Session } from "./data/backend";
import DraftProvider from "./DraftProvider";
import Login from "./Login";
import NewPassword from "./NewPassword";
import Shell from "./Shell";
import { s } from "./strings";

/** The dashboard. Shows the sign-in until there is a session, then the screens. */
export default function ControlApp() {
  // undefined: still asking whether someone is signed in.
  const [session, setSession] = useState<Session | null | undefined>(backend ? undefined : null);
  // Settings shows the sign-in page in a box: there it is only looked at, whoever is signed in.
  const sample = isFramed() && shows("sign-in");

  useEffect(() => {
    if (sample) return;
    backend?.session().then(setSession, () => setSession(null));
  }, [sample]);

  // The dashboard is nobody's search result.
  useEffect(() => {
    document.title = s.name;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.append(robots);
    return () => robots.remove();
  }, []);

  if (sample) return <Login backend={backend} onEnter={() => {}} sample />;
  if (session === undefined) return null;
  if (!session || !backend) return <Login backend={backend} onEnter={setSession} />;

  const live = backend;
  const signOut = async () => {
    await live.signOut();
    setSession(null);
  };

  // A member given a first password replaces it before anything opens.
  const { changePassword } = live;
  if (session.mustChange && changePassword)
    return <NewPassword onSave={changePassword} onDone={() => setSession({ ...session, mustChange: false })} onSignOut={signOut} />;

  return (
    <DraftProvider backend={live}>
      <Shell
        session={session}
        local={live.kind === "local"}
        onSignOut={signOut}
      />
    </DraftProvider>
  );
}
