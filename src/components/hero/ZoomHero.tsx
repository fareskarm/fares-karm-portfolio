import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import LogoMark from "@/components/LogoMark";
import { filmWords, type CaptionWay, type OverId } from "@/content/hero-film";
import { isFramed, isPreview } from "@/content/preview";
import { useContent } from "@/content/store";
import { filmLength, onCanvas, shownScenes, startFilm, type Film } from "./film";
import { keepIn, roomFor, wear } from "./over";
import styles from "./ZoomHero.module.css";

/** The logo on the film's last card. Its own component, so a change of logo redraws only this. */
function EndLogo() {
  const { logo } = useContent().page;
  // The card is always dark, so the light look's logo is never the one here.
  return <LogoMark logo={{ src: logo.src, light: "" }} />;
}

/** Lines converging on the portal, so the placeholder reads as depth. */
function Rays({ cx, cy }: { cx: number; cy: number }) {
  const lines = [];
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    lines.push(
      <line
        key={k}
        x1={(cx * 1600).toFixed(1)}
        y1={(cy * 900).toFixed(1)}
        x2={(cx * 1600 + Math.cos(a) * 2400).toFixed(1)}
        y2={(cy * 900 + Math.sin(a) * 2400).toFixed(1)}
      />,
    );
  }
  return (
    <svg
      className={styles.rays}
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      stroke="rgba(255,255,255,.07)"
      strokeWidth="1.5"
      aria-hidden
    >
      {lines}
    </svg>
  );
}

/** What the dashboard's studio can ask of the film it shows in its frame, and be told by it. */
export interface FilmFrame {
  film: Film | null;
  /** Called with the film's place, in chapters, every time it is drawn. */
  onPlace?: (place: number) => void;
  onPlaying?: (on: boolean) => void;
}

/** The scripts whose letters join: such a word is never taken apart. */
const JOINED = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;

/** A chapter's title in the pieces its way of coming in moves: whole, by the word, or by the letter. */
function Title({ text, way }: { text: string; way: CaptionWay }) {
  if (way === "rise") return text;
  const byLetter = (way === "letters" || way === "type" || way === "wide") && !JOINED.test(text);
  // Each word as its pieces, every piece with its turn in the whole title.
  const words = text.split(/\s+/).filter(Boolean).map((word) => (byLetter ? [...word] : [word]));
  const count = words.reduce((sum, word) => sum + word.length, 0);
  const before = words.map((_, w) => words.slice(0, w).reduce((sum, word) => sum + word.length, 0));
  return (
    // Read out as one line; the pieces are only for the eye.
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) => (
          <Fragment key={w}>
            {w > 0 && " "}
            <span className={styles.word}>
              {word.map((piece, k) => (
                <span key={k} className={styles.piece} style={{ "--i": before[w] + k, "--n": count } as CSSProperties}>
                  <span>{piece}</span>
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

declare global {
  interface Window {
    heroFilm?: FilmFrame;
  }
}

export default function ZoomHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLCanvasElement>(null);
  const sceneRefs = useRef<(HTMLDivElement | null)[]>([]);
  const capRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLElement | null)[]>([]);
  const hintRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLAnchorElement>(null);
  /** The film running on these elements (film.ts). */
  const filmRef = useRef<Film | null>(null);
  const [playing, setPlaying] = useState(false);

  const { hero } = useContent();
  // The photographs that show, in the order of the film.
  const heroScenes = useMemo(() => shownScenes(hero), [hero]);
  const settings = hero.film;
  const words = filmWords(settings);
  /** Scenes plus the final logo card. */
  const COUNT = heroScenes.length + 1;
  const film = onCanvas(heroScenes);

  const { over } = settings;
  /** Whether something over the film shows, and what it wears. */
  const shows = (id: OverId) => !over?.[id]?.hidden;
  const dress = (id: OverId, className?: string, base?: CSSProperties) => wear(id, over?.[id], className, base);

  // What was moved stays inside the screen, whatever its size.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => keepIn(stage);
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [hero]);

  const latest = useRef(hero);
  useEffect(() => {
    latest.current = hero;
    filmRef.current?.update(hero);
  }, [hero]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const running = startFilm(
      {
        section,
        stage,
        canvas: () => sheetRef.current,
        scene: (j) => sceneRefs.current[j] ?? null,
        caption: (j) => capRefs.current[j] ?? null,
        dot: (j) => dotRefs.current[j] ?? null,
        hint: () => hintRef.current,
        shade: () => shadeRef.current,
        controls: () => skipRef.current,
        more: () => moreRef.current,
      },
      latest.current,
      {
        playing: (on) => {
          setPlaying(on);
          window.heroFilm?.onPlaying?.(on);
        },
        at: isPreview() && isFramed() ? (place) => window.heroFilm?.onPlace?.(place) : undefined,
      },
    );
    filmRef.current = running;
    if (isPreview() && isFramed()) window.heroFilm = { ...window.heroFilm, film: running };
    return () => {
      running.end();
      filmRef.current = null;
      if (window.heroFilm) window.heroFilm.film = null;
    };
  }, []);

  const pad = 0.006;
  const lone = COUNT === 1;
  return (
    <section
      ref={sectionRef}
      id="top"
      className={styles.section}
      style={{ height: `${(filmLength(heroScenes, settings) + 1) * 100}vh` }}
      aria-label="Introduction"
    >
      {/* data-built: how "Built live" puts each piece on the first screen (components/LoadBuild.tsx). */}
      <div ref={stageRef} className={styles.stage} data-built="frame">
        {film && <canvas ref={sheetRef} className={styles.film} aria-hidden />}
        {!film && heroScenes.map((scene, j) => {
          const number = String(j + 1).padStart(2, "0");
          const p = scene.portal;
          const ph = p.h ?? p.w;
          return (
            <div
              key={scene.id}
              ref={(el) => {
                sceneRefs.current[j] = el;
              }}
              className={styles.scene}
              style={
                {
                  zIndex: j + 1,
                  visibility: j === 0 ? "visible" : "hidden",
                  "--px": `${p.cx * 100}%`,
                  "--py": `${p.cy * 100}%`,
                  "--c1": scene.tint[0],
                  "--c2": scene.tint[1],
                } as CSSProperties
              }
              aria-hidden
            >
              {scene.photo ? (
                // Already cropped and compressed by scripts/prepare-hero.mjs.
                <img
                  className={styles.photo}
                  src={scene.photo}
                  alt=""
                  decoding="async"
                  // The first screen shows three: the first, the one in its portal, and the one inside that.
                  fetchPriority={j < 3 ? "high" : "low"}
                />
              ) : (
                <>
                  <Rays cx={p.cx} cy={p.cy} />
                  <div className={styles.num}>{number}</div>
                  <div className={styles.shot}>
                    <b>SHOT {number} · PHOTO TO COME</b>
                    {scene.shot}
                  </div>
                  <div
                    className={styles.bezel}
                    style={{
                      left: `${(p.cx - p.w / 2 - pad) * 100}%`,
                      top: `${(p.cy - ph / 2 - (pad * 16) / 9) * 100}%`,
                      width: `${(p.w + pad * 2) * 100}%`,
                      height: `${(ph + (pad * 2 * 16) / 9) * 100}%`,
                      borderRadius: p.shape === "circle" ? "50%" : undefined,
                    }}
                  >
                    <span>{p.label}</span>
                  </div>
                </>
              )}
            </div>
          );
        })}

        <div
          ref={(el) => {
            sceneRefs.current[COUNT - 1] = el;
          }}
          className={`${styles.scene} ${styles.end}`}
          data-look={settings.end}
          style={{ zIndex: COUNT, visibility: "hidden" }}
        >
          {/* data-friend-card: what the character comes in on (components/friends). */}
          <div className={styles.endInner} data-friend-card>
            {shows("logo") && (
              <div {...dress("logo", styles.logo)}>
                <EndLogo />
              </div>
            )}
            {hero.end.headline && shows("headline") && <h2 {...dress("headline")}>{hero.end.headline}</h2>}
            {hero.end.line && shows("subline") && <p {...dress("subline")}>{hero.end.line}</p>}
            {shows("links") && (
            <div {...dress("links", styles.btns)}>
              {hero.end.primary.label && (
                <a className={`btn btn-light ${styles.btn}`} href={hero.end.primary.href}>
                  {hero.end.primary.label}
                </a>
              )}
              {hero.end.secondary.label && (
                <a className={`btn btn-ghost ${styles.btn}`} href={hero.end.secondary.href}>
                  {hero.end.secondary.label}
                </a>
              )}
            </div>
            )}
          </div>
        </div>

        {!lone && <div ref={shadeRef} className={styles.shade} data-place={settings.place} aria-hidden />}

        <div className={`${styles.hud} ${styles.captions}`} data-way={settings.caption} data-place={settings.place}>
          {heroScenes.map((scene, j) => {
            // A scene's own settings stand in for the film's.
            const [title, line, chapter] = (["title", "line", "chapter"] as const).map((id) => scene.over?.[id] ?? over?.[id]);
            return (
            <div
              key={scene.id}
              ref={(el) => {
                capRefs.current[j] = el;
              }}
              className={styles.cap}
              style={title || line ? roomFor([title, line]) : undefined}
            >
              {settings.show.chapter && !chapter?.hidden && (
              <div {...wear("chapter", chapter, styles.kicker)} data-built="type">
                {words.chapter} {String(j + 1).padStart(2, "0")} / {String(heroScenes.length).padStart(2, "0")}
              </div>
              )}
              {scene.title && !title?.hidden && (
                <h2 {...wear("title", title)} data-built="type">
                  <Title text={/[.!?…]$/.test(scene.title) ? scene.title : `${scene.title}.`} way={settings.caption} />
                </h2>
              )}
              {scene.line && !line?.hidden && <p {...wear("line", line)} data-built="type">{scene.line}</p>}
            </div>
            );
          })}
        </div>

        {/* The page's main heading, for search engines and screen readers only: nothing is
            drawn over the film. */}
        <h1 className="sr-only">{hero.heading}</h1>

        {!lone && settings.show.dots && (
        <nav {...dress("dots", `${styles.hud} ${styles.rail}`, { "--dots": COUNT } as CSSProperties)} aria-label="Intro chapters" data-built="box">
          {Array.from({ length: COUNT }, (_, j) => {
            const scene = heroScenes[j];
            const label = scene ? scene.title : hero.end.headline.replace(/[.!?…]+$/, "") || "The end";
            return (
              <button
                key={j}
                type="button"
                ref={(el) => {
                  dotRefs.current[j] = el;
                }}
                data-on={j === 0}
                aria-label={scene ? `${words.chapter} ${j + 1}: ${label}` : `Last chapter: ${label}`}
                data-hero-control
                onClick={() => filmRef.current?.goTo(j)}
              >
                <span aria-hidden>{label}</span>
              </button>
            );
          })}
        </nav>
        )}

        {!lone && settings.show.hint && (
          <div ref={hintRef} {...dress("hint", `${styles.hud} ${styles.hint}`)} aria-hidden data-built="type">
            {words.hint}
          </div>
        )}

        {shows("more") && (
        <a
          ref={moreRef}
          href="#work"
          {...dress("more", `${styles.hud} ${styles.more}`, { opacity: 0, visibility: "hidden" })}
        >
          {words.more}
          <span aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </a>
        )}

        {!lone && settings.show.buttons && (
        <div ref={skipRef} {...dress("buttons", `${styles.hud} ${styles.controls}`)}>
          {/* Plays the rest of the film by itself and stops on the logo card. */}
          {over?.buttons?.only !== "skip" && (
          <button type="button" className={styles.skip} data-hero-control data-built="box" onClick={() => filmRef.current?.toggle()}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              {playing ? (
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
              ) : (
                <path d="M8 5.14v13.72a1 1 0 0 0 1.52.86l11.2-6.86a1 1 0 0 0 0-1.72L9.52 4.28A1 1 0 0 0 8 5.14Z" />
              )}
            </svg>
            <span>{playing ? words.pause : words.play}</span>
          </button>
          )}
          {/* For a visitor with one minute: past the film, straight to the work. Both buttons carry the same weight. */}
          {over?.buttons?.only !== "play" && (
          <a
            href="#work"
            className={styles.skip}
            data-hero-control
            data-built="box"
            onClick={(event) => {
              const work = document.getElementById("work");
              if (settings.glide === undefined || !work || event.ctrlKey || event.metaKey || event.shiftKey) return filmRef.current?.stop();
              event.preventDefault();
              filmRef.current?.leave(work, settings.glide);
            }}
          >
            <span>{words.skip}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          )}
        </div>
        )}
      </div>
    </section>
  );
}
