import { useEffect, useState } from "react";
import { ArrowUpRight, WifiOff } from "lucide-react";
import { offeredGames } from "@/content/offline";
import { useContent } from "@/content/store";

/**
 * A note under the header while the internet is gone: the page stays as it is, and there
 * are games to pass the time (the offline page, src/offline). The way to the games is only
 * offered once the browser has kept that page, because it has to open with no internet.
 */
export default function OfflineNote() {
  const { page } = useContent();
  const [gone, setGone] = useState(() => !navigator.onLine);
  const [kept, setKept] = useState(false);

  useEffect(() => {
    const off = () => setGone(true);
    const on = () => setGone(false);
    window.addEventListener("offline", off);
    window.addEventListener("online", on);
    return () => {
      window.removeEventListener("offline", off);
      window.removeEventListener("online", on);
    };
  }, []);
  useEffect(() => {
    let here = true;
    navigator.serviceWorker?.ready.then(() => here && setKept(true)).catch(() => {});
    return () => {
      here = false;
    };
  }, []);

  if (!gone) return null;
  const games = kept && offeredGames(page.offline).length > 0;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-4">
      <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-full border border-line bg-surface/90 py-2 pl-4 pr-2 text-sm shadow-2xl backdrop-blur-md">
        <WifiOff className="size-4 shrink-0 text-[var(--brand-red)]" aria-hidden />
        <span className="min-w-0 py-1 pr-2 font-semibold">{games ? "No internet." : "No internet. The page stays as it is until it is back."}</span>
        {games && (
          <a
            href="/offline.html"
            className="btn btn-solid inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            Play while it’s away
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}
