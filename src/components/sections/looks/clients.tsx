import { useEffect, useRef, type CSSProperties, type ComponentType, type ReactNode } from "react";
import { BrandDisc } from "@/components/LogoStrip";
import Clients from "@/components/sections/Clients";
import { cut, DEFAULT_LINES, timesToFill } from "@/content/lines";
import type { LookOf } from "@/content/looks";
import { useContent } from "@/content/store";
import { whileVisible } from "@/lib/reach";
import styles from "./clients.module.css";
import { headline, kicker, section, two } from "./kit";

// The other looks of the Clients section (content/looks.ts). All of them show what the
// moving strip shows: every brand that is not hidden, by its logo on a white disc and its
// name. Only the two looks made of type
// ("Big names" and "Columns") write every brand as its name.

interface Brand {
  id: string;
  name: string;
  logo?: string;
}

const useBrands = (): Brand[] => useContent().clients.filter((client) => !client.hidden);

/** The words over every look: the same as over the moving strip. */
function Head({ count, className = "" }: { count?: number; className?: string }) {
  return (
    <div className={className}>
      <p className={`flex items-baseline gap-3 ${kicker}`}>
        Worked with
        {count !== undefined && <span className="font-medium text-muted">{count}</span>}
      </p>
      <h2 className={`${headline} max-w-3xl`}>Brands and organisations I have designed for.</h2>
    </div>
  );
}

// The sizes a brand's name is written at; the disc has the same three (LogoStrip). A
// capsule is the smallest, and smaller still on a phone, so two can share a line there.
const faces = {
  tile: { name: "text-base md:text-lg", gap: "gap-3" },
  small: { name: "text-[0.9375rem]", gap: "gap-3" },
  capsule: { name: "text-sm sm:text-[0.9375rem]", gap: "gap-2 sm:gap-3" },
};

/**
 * A brand as a tile shows it: its logo on the white disc, and its name. Unlike on the strip
 * the name may wrap, so a long one fits a narrow tile; `stacked` puts it under the logo.
 */
function Face({ brand, stacked, size = "tile" }: { brand: Brand; stacked?: boolean; size?: keyof typeof faces }) {
  const face = faces[size];
  return (
    <span className={`flex min-w-0 items-center ${stacked ? "flex-col gap-3 text-center" : face.gap}`}>
      <BrandDisc logo={brand.logo} size={size} />
      <span className={`font-bold leading-tight tracking-tight text-balance ${face.name}`}>{brand.name}</span>
    </span>
  );
}

/** Marks the element as running only while it is on screen: what moves in it stops when it is not. */
function useRunning<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return whileVisible(el, (visible) => {
      el.dataset.run = String(visible);
    });
  }, []);
  return ref;
}

/** Every brand in a glass tile of its own, in a grid that stands still. */
function Wall() {
  const brands = useBrands();
  return (
    <section id="clients" className={section}>
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <Head count={brands.length} />
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:mt-14 md:gap-4 lg:grid-cols-4">
          {brands.map((brand) => (
            <li key={brand.id} className="glass grid min-h-28 place-items-center rounded-2xl p-4 sm:min-h-36 sm:p-5 md:min-h-40">
              <Face brand={brand} stacked />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * The names set large in running lines, outlined and solid in turn. They move as the strip
 * does and at the speed set for it in Effects; set to stand still, they wrap.
 */
function Names() {
  const brands = useBrands();
  const strips = useRunning<HTMLDivElement>();
  // As many lines as asked for; with no number, two once there are names enough for both.
  const lines = useContent().page.sections.find((section) => section.id === "clients")?.lines;
  const rows = cut(brands, lines ?? (brands.length >= 8 ? DEFAULT_LINES : 1));
  const list = `${styles.line} flex items-center motion-reduce:flex-wrap motion-reduce:justify-center`;
  const names = (row: Brand[], offset: number): ReactNode =>
    row.map((brand, index) => (
      <li key={brand.id} className={styles.name}>
        <span className={(index + offset) % 2 ? "year-outline" : undefined}>{brand.name}</span>
      </li>
    ));

  return (
    <section id="clients" className={`${section} section-y`}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Head count={brands.length} />
      </div>
      <div
        ref={strips}
        data-run="false"
        className={`${styles.names} strip group mt-10 grid gap-2 overflow-hidden py-2 font-display text-5xl font-extrabold leading-[1.15] tracking-tight motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] motion-reduce:px-4 md:mt-14 md:gap-4 md:text-7xl lg:text-8xl`}
      >
        {rows.map((row, index) => (
          <div
            key={index}
            style={{ "--tiles": row.length * timesToFill(row.length, 8) } as CSSProperties}
            className={`strip-row flex w-max hover:[animation-play-state:paused] group-data-[run=false]:[animation-play-state:paused] motion-reduce:w-auto ${
              index % 2 ? "motion-safe:animate-[marquee_calc(var(--tiles)*12.9s)_linear_infinite_reverse]" : "motion-safe:animate-[marquee_calc(var(--tiles)*12.9s)_linear_infinite]"
            }`}
          >
            {/* One real list, and copies that only fill the line. */}
            <ul className={list}>{names(row, index)}</ul>
            {Array.from({ length: timesToFill(row.length, 8) * 2 - 1 }, (_, copy) => (
              <ul key={copy} className={`${list} motion-reduce:hidden`} aria-hidden>
                {names(row, index)}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** A numbered list in columns, parted by hairlines: names only. */
function Columns() {
  const brands = useBrands();
  return (
    <section id="clients" className={section}>
      <div className="mx-auto max-w-6xl px-4 section-y sm:px-6">
        <Head count={brands.length} />
        {/* The list reads down each column, as a printed index does. */}
        <ol className="mt-10 gap-x-10 sm:columns-2 md:mt-14 lg:columns-3">
          {brands.map((brand, index) => (
            <li key={brand.id} className="flex break-inside-avoid items-baseline gap-4 border-t border-line py-4">
              <span className="w-6 shrink-0 font-mono text-xs text-muted">{two(index + 1)}</span>
              <span className="text-lg font-semibold leading-snug tracking-tight">{brand.name}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Round capsules gathered in the middle, standing still, under a headline set in the middle too. */
function Capsules() {
  const brands = useBrands();
  return (
    <section id="clients" className={section}>
      <div className="mx-auto max-w-5xl px-4 section-y text-center sm:px-6">
        <p className={kicker}>Worked with</p>
        <h2 className={`${headline} mx-auto max-w-3xl`}>Brands and organisations I have designed for.</h2>
        <ul className="mt-10 flex flex-wrap justify-center gap-2 sm:gap-2.5 md:mt-14 md:gap-3">
          {brands.map((brand) => (
            <li key={brand.id} className="glass-lite flex min-h-11 max-w-full items-center rounded-full py-1.5 pl-1.5 pr-3.5 text-left sm:min-h-14 sm:py-2 sm:pl-2 sm:pr-5">
              <Face brand={brand} size="capsule" />
            </li>
          ))}
        </ul>
        <p className="mt-8 font-mono text-xs uppercase tracking-[0.16em] text-muted">
          {brands.length} {brands.length === 1 ? "brand" : "brands"}
        </p>
      </div>
    </section>
  );
}

/**
 * The headline at the side, and beside it columns of tiles that rise slowly, each column
 * at its own pace and every second one the other way. On a phone the columns sit under the
 * headline, in a box of fixed height.
 */
function Drift() {
  const brands = useBrands();
  const box = useRunning<HTMLDivElement>();
  // Two columns when there are brands enough to fill both.
  const half = brands.length >= 6 ? Math.ceil(brands.length / 2) : brands.length;
  const columns = [brands.slice(0, half), brands.slice(half)].filter((column) => column.length);
  const list = "grid gap-3 pb-3 md:gap-4 md:pb-4";
  const tiles = (column: Brand[]) =>
    column.map((brand) => (
      <li key={brand.id} className="glass-lite flex min-h-20 items-center rounded-2xl px-3 py-3 sm:px-4 md:min-h-24">
        <Face brand={brand} size="small" />
      </li>
    ));

  return (
    <section id="clients" className={section}>
      <div className="mx-auto grid max-w-6xl items-start gap-x-12 gap-y-10 px-4 section-y sm:px-6 md:grid-cols-12">
        <div className={`${styles.side} md:col-span-5`}>
          <p className={kicker}>Worked with</p>
          <h2 className="mt-5 text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-5xl lg:text-6xl">
            Brands and organisations I have designed for.
          </h2>
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-muted">
            {brands.length} {brands.length === 1 ? "brand" : "brands"}
          </p>
        </div>
        <div ref={box} data-run="false" className={`${styles.box} grid grid-cols-2 items-start gap-3 md:col-span-7 md:gap-4`}>
          {columns.map((column, index) => (
            <div key={index} className={styles.col}>
              <ul className={list}>{tiles(column)}</ul>
              <ul className={list} aria-hidden>
                {tiles(column)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const looks: Partial<Record<LookOf<"clients">, ComponentType>> = {
  wall: Wall,
  names: Names,
  columns: Columns,
  capsules: Capsules,
  drift: Drift,
};

export default function ClientsLooks({ look }: { look: string }) {
  const Look = looks[look as LookOf<"clients">] ?? Clients;
  return <Look />;
}
