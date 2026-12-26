import { useEffect, useRef, useState, type ReactNode } from "react";
import LogoStrip from "@/components/LogoStrip";
import { Arrow, PlayBadge } from "@/components/icons";
import type { CustomSection as Section } from "@/content/page";
import { isPreview } from "@/content/preview";
import { useContent } from "@/content/store";
import { lookVariables } from "@/content/theme";
import { coverOf, playerOf, videoOf } from "@/lib/video";

// A section added from the dashboard (Sections → Add section). Every kind is drawn in the
// materials the built-in sections use: the mono kicker, the heavy heading, glass cards,
// hairlines, the site's buttons. Nothing here brings a colour or an ornament of its own.

const frame = "mx-auto max-w-6xl px-4 section-y sm:px-6";
const kickerClass = "font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent";
const headingClass =
  "mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance first:mt-0 md:text-6xl";

const outside = (href: string) => /^https?:\/\//.test(href);
/** A link that leaves the site opens in a new tab; one to a section of the page scrolls to it. */
const leaving = (href: string) => (outside(href) ? { target: "_blank", rel: "noreferrer" } : {});

function Head({ section }: { section: Section }) {
  return (
    <>
      {section.kicker && <p className={kickerClass}>{section.kicker}</p>}
      {section.heading && <h2 className={headingClass}>{section.heading}</h2>}
    </>
  );
}

/** Text typed in the dashboard: an empty line parts two paragraphs, a single one breaks the line. */
function Paragraphs({ text, className }: { text: string; className: string }) {
  const parts = text.split(/\n\s*\n/).filter((part) => part.trim());
  if (!parts.length) return null;
  return (
    <div className={className}>
      {parts.map((part, index) => (
        <p key={index} className="whitespace-pre-line">
          {part.trim()}
        </p>
      ))}
    </div>
  );
}

function LinkButton({ button, look = "btn-solid" }: { button: Section["button"]; look?: string }) {
  if (!button?.label || !button.href) return null;
  return (
    <a href={button.href} {...leaving(button.href)} className={`btn ${look} inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold`}>
      {button.label}
      <Arrow className="size-4" />
    </a>
  );
}

function Text({ section }: { section: Section }) {
  return (
    <>
      <Head section={section} />
      <Paragraphs text={section.text} className="mt-8 max-w-2xl space-y-5 text-lg leading-relaxed text-muted first:mt-0" />
      {section.button && (
        <div className="mt-10">
          <LinkButton button={section.button} />
        </div>
      )}
    </>
  );
}

function Split({ section }: { section: Section }) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      <div className={section.side === "left" ? "md:order-2" : ""}>
        <Text section={section} />
      </div>
      {section.picture && (
        <img
          src={section.picture}
          alt=""
          loading="lazy"
          decoding="async"
          data-pointer-lens
          className="w-full rounded-3xl border border-line object-cover"
        />
      )}
    </div>
  );
}

function Lead({ section }: { section: Section }) {
  return (
    <>
      <Head section={section} />
      <Paragraphs text={section.text} className="mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-muted first:mt-0" />
    </>
  );
}

function Cards({ section }: { section: Section }) {
  return (
    <>
      <Lead section={section} />
      <ul className="mt-12 grid gap-4 first:mt-0 sm:grid-cols-2 lg:grid-cols-3">
        {section.items.map((item) => {
          const inside = (
            <>
              {item.picture && (
                <img src={item.picture} alt="" loading="lazy" decoding="async" className="mb-6 aspect-[16/10] w-full rounded-2xl object-cover" />
              )}
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-2xl font-extrabold leading-tight tracking-tight">{item.title}</h3>
                {item.link && (
                  <Arrow className="mt-1.5 size-5 shrink-0 text-accent transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                )}
              </div>
              {item.text && <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{item.text}</p>}
            </>
          );
          return (
            <li key={item.id}>
              {item.link ? (
                <a href={item.link} {...leaving(item.link)} className="group glass block h-full rounded-3xl p-6 md:p-7">
                  {inside}
                </a>
              ) : (
                <div className="glass h-full rounded-3xl p-6 md:p-7">{inside}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Gallery({ section }: { section: Section }) {
  return (
    <>
      <Lead section={section} />
      <ul className="mt-12 grid grid-cols-2 gap-3 first:mt-0 md:grid-cols-3 md:gap-4">
        {section.items
          .filter((item) => item.picture)
          .map((item) => {
            const picture = (
              <img
                src={item.picture}
                alt={item.title}
                loading="lazy"
                decoding="async"
                data-pointer-lens
                className="aspect-[4/3] w-full rounded-2xl border border-line object-cover"
              />
            );
            return (
              <li key={item.id}>
                <figure>
                  {item.link ? (
                    <a href={item.link} {...leaving(item.link)}>
                      {picture}
                    </a>
                  ) : (
                    picture
                  )}
                  {item.title && <figcaption className="mt-2.5 text-sm text-muted">{item.title}</figcaption>}
                </figure>
              </li>
            );
          })}
      </ul>
    </>
  );
}

function Numbers({ section }: { section: Section }) {
  return (
    <>
      <Lead section={section} />
      <dl className="glass-panel mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl first:mt-0 lg:grid-cols-4">
        {section.items.map((item) => (
          <div key={item.id} className="glass-cell flex flex-col-reverse gap-2 p-6">
            <dt className="text-sm leading-snug text-muted">{item.text}</dt>
            <dd className="font-display text-5xl font-extrabold tracking-tight">{item.title}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** A video that does not load until it is asked for: its picture first, the player on a press. */
function Video({ section }: { section: Section }) {
  const video = videoOf(section.video);
  const cover = video && coverOf(video);
  const [playing, setPlaying] = useState(false);
  const title = section.heading || section.name;
  return (
    <>
      <Lead section={section} />
      {video && (
        <div className="mt-12 aspect-video w-full overflow-hidden rounded-3xl border border-line bg-surface first:mt-0">
          {cover && !playing ? (
            <button type="button" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`} className="group relative block size-full">
              <img src={cover} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
              <PlayBadge />
            </button>
          ) : (
            <iframe
              src={playerOf(video)}
              title={title}
              loading="lazy"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="size-full"
            />
          )}
        </div>
      )}
    </>
  );
}

/** The closing card of the site, in the logo's navy and blue, with one thing to press. */
function CallToAction({ section }: { section: Section }) {
  return (
    <div
      className="relative overflow-hidden rounded-3xl px-6 py-14 text-white sm:px-10 md:px-16 md:py-20"
      style={{
        background:
          "radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--brand-teal) 55%, transparent), transparent 60%), linear-gradient(135deg, var(--brand-navy) 0%, color-mix(in srgb, var(--brand-navy), var(--brand-blue) 55%) 60%, var(--brand-blue) 100%)",
      }}
    >
      {section.kicker && <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-(--brand-yellow)">{section.kicker}</p>}
      {section.heading && (
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance first:mt-0 md:text-6xl">
          {section.heading}
        </h2>
      )}
      <Paragraphs text={section.text} className="mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-white/75 first:mt-0" />
      {section.button && (
        <div className="mt-10">
          <LinkButton button={section.button} look="btn-light" />
        </div>
      )}
    </div>
  );
}

/**
 * His own code, in a frame of its own: it cannot reach the rest of the page, its cookies
 * or its storage, so nothing pasted here can break or read the site. The frame is given
 * the site's colours as variables, wears the same look, and grows to the height of what
 * is in it.
 */
function Code({ id, section }: { id: string; section: Section }) {
  const { theme } = useContent().page;
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(160);
  const [look, setLook] = useState<"light" | "dark">(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));

  useEffect(() => {
    const root = document.documentElement;
    const watch = new MutationObserver(() => setLook(root.dataset.theme === "dark" ? "dark" : "light"));
    watch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow || event.data?.frame !== id) return;
      const next = Number(event.data.height);
      if (Number.isFinite(next)) setHeight(Math.min(Math.max(Math.ceil(next), 0), 6000));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id]);

  const variables = Object.entries(lookVariables(theme, look))
    .map(([name, value]) => `${name}:${value};`)
    .join("");
  const page = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>:root{color-scheme:${look};${variables}}*{box-sizing:border-box}html,body{margin:0;background:transparent}body{display:flow-root;color:var(--fg);font-family:system-ui,sans-serif;line-height:1.5}img,video,iframe{max-width:100%}a{color:var(--accent)}</style></head><body>${section.code}<script>(function(){var tell=function(){parent.postMessage({frame:${JSON.stringify(id)},height:document.body.getBoundingClientRect().height},"*")};new ResizeObserver(tell).observe(document.body);addEventListener("load",tell);tell()})()</script></body></html>`;

  return (
    <iframe
      ref={ref}
      title={section.name}
      srcDoc={page}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
      loading="lazy"
      style={{ height, colorScheme: look }}
      className="block w-full border-0"
    />
  );
}

/** Whether the section has anything a visitor would see. */
function filled(section: Section) {
  switch (section.kind) {
    case "code":
      return !!section.code.trim();
    case "video":
      return !!videoOf(section.video);
    case "split":
      return !!(section.heading || section.text || section.picture);
    case "cards":
    case "numbers":
      return section.items.some((item) => item.title || item.text);
    case "logos":
      return section.items.some((item) => item.title || item.picture);
    case "gallery":
      return section.items.some((item) => item.picture);
    default:
      return !!(section.heading || section.text);
  }
}

export default function CustomSection({ id, section }: { id: string; section: Section }) {
  const shell = (children: ReactNode, wide = false) => (
    <section id={id} className="scroll-mt-16">
      {wide ? children : <div className={frame}>{children}</div>}
    </section>
  );

  if (!filled(section)) {
    // A visitor never sees an empty section. The preview says where it will be.
    if (!isPreview()) return null;
    return shell(
      <p className="rounded-3xl border border-dashed border-line p-8 text-center text-muted">
        “{section.name}” is empty so far. Fill it in Sections, in the dashboard.
      </p>,
    );
  }

  switch (section.kind) {
    case "split":
      return shell(<Split section={section} />);
    case "cards":
      return shell(<Cards section={section} />);
    case "gallery":
      return shell(<Gallery section={section} />);
    case "numbers":
      return shell(<Numbers section={section} />);
    case "video":
      return shell(<Video section={section} />);
    case "cta":
      return shell(<CallToAction section={section} />);
    case "code":
      return shell(<Code id={id} section={section} />, section.wide);
    case "logos":
      return (
        <section id={id} className="scroll-mt-16 section-y">
          {(section.kicker || section.heading) && (
            <div className="mx-auto mb-7 max-w-6xl px-4 sm:px-6 md:mb-11">
              <Head section={section} />
            </div>
          )}
          <LogoStrip
            brands={section.items
              .filter((item) => item.title || item.picture)
              .map((item) => ({ name: item.title, logo: item.picture || undefined, href: item.link || undefined }))}
          />
        </section>
      );
    default:
      return shell(<Text section={section} />);
  }
}
