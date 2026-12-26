import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { COMING_SOON, SOON_WITH_PORTRAIT, type ComingSoonDesign } from "@/content/site-settings";
import { s } from "../strings";
import DesignList from "./DesignList";
import PageFrame from "./effects/PageFrame";
import RandomRow from "./RandomRow";

const t = s.settings.soon;

/**
 * The designs of the coming-soon page, with the page itself live beside the list. It is the
 * real page in a frame, reading the draft, so it shows the picked design and every word as
 * it is typed, switched on or not. `children` are the words and switches, under the list.
 */
export default function SoonPicker({ design, onChange, children }: { design: ComingSoonDesign; onChange: (next: ComingSoonDesign) => void; children: ReactNode }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="xl:order-2">
        <div className="xl:sticky xl:top-24">
          <PageFrame src="/?preview&show=soon&frame=1" title={t.title} note={t.frame} />
          <a
            href="/?preview&show=soon"
            target="fk-preview"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            {t.see}
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </div>
      </div>

      <div className="min-w-0">
        <p className="font-semibold">{t.design}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t.designHint}</p>
        <div className="mt-4">
          <DesignList
            ids={COMING_SOON}
            value={design}
            onChange={onChange}
            names={t.names}
            about={t.about}
            tag={(id) => (SOON_WITH_PORTRAIT.includes(id) ? `${t.moods[id]} · ${t.withPortrait}` : t.moods[id])}
            label={t.design}
            search={t.search}
            none={t.none}
          />
        </div>
        <div className="mt-4">
          <RandomRow name="comingSoon" />
        </div>

        <div className="mt-7 space-y-5 border-l-2 border-accent/40 pl-4">
          <p className="font-semibold">{t.words(t.names[design])}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
