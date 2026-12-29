import { useEffect, useRef } from "react";
import { linesOf, type FriendSettings } from "@/content/friends";
import type { RunningFriend } from "./engine";

/**
 * The character that keeps the visitor company (content/friends.ts). Nothing of it is on the
 * way of the page: its engine and its one drawing are fetched once the page has loaded and
 * the browser has nothing better to do.
 */
export default function Friend({ settings }: { settings: FriendSettings }) {
  const ref = useRef<HTMLDivElement>(null);
  const { who, talks } = settings;
  const words = JSON.stringify(linesOf(settings, who));

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let gone = false;
    let running: RunningFriend | null = null;
    const start = async () => {
      const [{ startFriend }, { CAST }] = await Promise.all([import("./engine"), import("./cast"), import("./friend.css")]);
      const { default: make } = await CAST[who]();
      if (!gone) running = startFriend(host, { id: who, make, lines: JSON.parse(words), talks });
    };
    // A visitor who lost the connection meanwhile simply has no company.
    const idle = () => void start().catch(() => undefined);
    const wait = () => (window.requestIdleCallback ? window.requestIdleCallback(idle, { timeout: 2500 }) : window.setTimeout(idle, 600));
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      gone = true;
      window.removeEventListener("load", wait);
      running?.end();
    };
  }, [who, words, talks]);

  return <div ref={ref} className="friend" data-state="away" />;
}
