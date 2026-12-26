import { useCallback, useEffect, useRef, useState } from "react";
import { useContent } from "@/content/store";
import { createAmbient, type Player } from "@/lib/ambient";

const KEY = "music";

/** The visitor's own choice if they made one; otherwise what the site is set to start with. */
const wantsMusic = (startsOn: boolean) => {
  try {
    const chosen = localStorage.getItem(KEY);
    return chosen === "on" || chosen === "off" ? chosen === "on" : startsOn;
  } catch {
    return startsOn; // private mode
  }
};
const remember = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Private mode: the choice just does not survive a reload.
  }
};

/** A music file, behind the same three buttons as the built-in theme. */
function filePlayer(src: string, volume: number): Player {
  const audio = new Audio();
  audio.preload = "none";
  audio.loop = true;
  audio.volume = volume;
  audio.src = src;
  return {
    play: () =>
      audio.play().then(
        () => true,
        () => false,
      ),
    pause: () => audio.pause(),
    dispose: () => audio.pause(),
  };
}

/** What a visitor does that a browser accepts as their leave for sound. A touch counts when
 *  the finger lifts, a mouse when its button goes down; scrolling never counts. */
const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;

/**
 * The site's music and its switch in the header. What plays is set in the page settings:
 * a file if `music.src` names one, otherwise the built-in theme (lib/ambient.ts).
 *
 * On a site set to start with music on, it is started as the page opens. Most browsers
 * keep a page silent until the visitor's first click, tap or key press, so where that
 * start gives no sound the music begins with the first of those instead; the switch shows
 * it as on only once sound is really coming out. A visitor who used the switch keeps their
 * choice on the next visit. It goes quiet while the tab is in the background.
 */
export default function MusicToggle() {
  const { music } = useContent().page;
  const playerRef = useRef<Player | null>(null);
  const onRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  const turn = useCallback((on: boolean) => {
    const player = playerRef.current;
    if (!player || on === onRef.current) return;
    onRef.current = on;
    setPlaying(on);
    if (!on) return player.pause();
    void player.play().then((sounding) => {
      // The file could not be played, or the browser kept it silent: the switch says so.
      if (sounding || playerRef.current !== player || !onRef.current) return;
      onRef.current = false;
      setPlaying(false);
      player.pause();
    });
  }, []);

  useEffect(() => {
    if (!music.on) return;
    const player = music.src ? filePlayer(music.src, music.volume) : createAmbient(music.volume);
    playerRef.current = player;

    // Starts it without showing it as on before there is sound to hear.
    let trying = false;
    const start = async () => {
      if (trying || onRef.current) return onRef.current;
      trying = true;
      const sounding = await player.play();
      trying = false;
      if (playerRef.current !== player) return false;
      if (sounding) {
        onRef.current = true;
        setPlaying(true);
      } else if (!onRef.current) player.pause();
      return sounding;
    };

    // Until it has started: every click, tap or key press tries again. One on the switch
    // itself ends the waiting, since from then on the visitor has chosen.
    const first = (event: Event) => {
      const onSwitch = event.target instanceof Element && event.target.closest("[data-music-switch]");
      if (onSwitch || !wantsMusic(music.startsOn)) return forget();
      void start().then((sounding) => sounding && forget());
    };
    const forget = () => GESTURES.forEach((name) => window.removeEventListener(name, first, true));
    if (wantsMusic(music.startsOn)) {
      GESTURES.forEach((name) => window.addEventListener(name, first, true));
      void start().then((sounding) => sounding && forget());
    }

    let resume = false;
    const onVisibility = () => {
      if (document.hidden) {
        resume = onRef.current;
        turn(false);
      } else if (resume) turn(true);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      forget();
      document.removeEventListener("visibilitychange", onVisibility);
      player.dispose();
      playerRef.current = null;
      onRef.current = false;
      setPlaying(false);
    };
  }, [turn, music.on, music.src, music.volume, music.startsOn]);

  if (!music.on) return null;

  const toggle = () => {
    remember(!playing);
    turn(!playing);
  };
  const label = playing ? "Turn the music off" : "Turn the music on";

  return (
    <button
      type="button"
      data-music-switch
      onClick={toggle}
      aria-pressed={playing}
      aria-label={label}
      title={music.title ? `${label} (${music.title})` : label}
      className="grid size-9 cursor-pointer place-items-center rounded-full transition-colors hover:bg-[color-mix(in_srgb,currentColor_14%,transparent)]"
    >
      {/* A speaker: with its sound waves while the music plays, struck through while it
          is off. Nothing in it moves. */}
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M11 5 6 9H3v6h3l5 4z" />
        {playing ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}
