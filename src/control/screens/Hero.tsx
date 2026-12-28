import { useState } from "react";
import { Clapperboard, EyeOff } from "lucide-react";
import { useDraft } from "../draftContext";
import { s } from "../strings";
import { Kicker, SearchBox } from "../ui";
import Studio from "./hero/Studio";
import { joinName } from "./hero/joinName";

const t = s.hero.studio;

/** The opening film: what is in it now, and the way into its studio, where all of it is made. */
export default function Hero() {
  const { hero } = useDraft().content;
  /** The studio, open: on the whole film, or on one scene. */
  const [open, setOpen] = useState<{ scene?: string } | null>(null);
  const [search, setSearch] = useState("");
  const asked = search.trim().toLowerCase();
  const list = hero.scenes.filter((scene) => `${scene.title} ${scene.line}`.toLowerCase().includes(asked));
  const first = hero.scenes.find((scene) => !scene.hidden && scene.photo);

  return (
    <div>
      <Kicker>{s.fields.kicker}</Kicker>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{s.hero.title}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{t.lead}</p>

      <button
        type="button"
        onClick={() => setOpen({})}
        className="group relative mt-8 grid aspect-[21/9] min-h-56 w-full place-items-center overflow-hidden rounded-3xl border border-line bg-[#05080f] outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {first && <img src={first.photo} alt="" className="absolute inset-0 size-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />}
        <span className="btn btn-solid relative inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-base font-semibold">
          <Clapperboard className="size-5" aria-hidden />
          {t.open}
        </span>
      </button>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-extrabold tracking-tight">{t.scenes}</h2>
        <SearchBox value={search} onChange={setSearch} label={t.find} />
      </div>
      {list.length === 0 && <p className="mt-5 text-sm text-muted">{t.none}</p>}
      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((scene) => (
          <li key={scene.id}>
            <button
              type="button"
              onClick={() => setOpen({ scene: scene.id })}
              className="group block w-full overflow-hidden rounded-2xl border border-line bg-surface/50 text-left outline-offset-2 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="relative block aspect-video bg-[#05080f]">
                {scene.photo && <img src={scene.photo} alt="" loading="lazy" className={`size-full object-cover ${scene.hidden ? "opacity-30" : ""}`} />}
                {scene.hidden && (
                  <span className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold text-white">
                    <EyeOff className="size-4" aria-hidden />
                    {t.hiddenTag}
                  </span>
                )}
              </span>
              <span className="block p-3.5">
                <span className="block truncate font-bold tracking-tight">{scene.title}</span>
                <span className="mt-0.5 block truncate text-sm text-muted">{joinName(scene, hero.film)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open && <Studio start={open.scene} onClose={() => setOpen(null)} />}
    </div>
  );
}
