import LogoStrip from "@/components/LogoStrip";
import { useContent } from "@/content/store";

export default function Clients() {
  const { clients, page } = useContent();
  const shown = clients.filter((client) => !client.hidden);
  const lines = page.sections.find((section) => section.id === "clients")?.lines;

  return (
    <section id="clients" className="section-y">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">Worked with</p>
        <h2 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-tight text-balance md:text-6xl">
          Brands and organisations I have designed for.
        </h2>
      </div>

      <LogoStrip brands={shown} lines={lines} className="mt-7 md:mt-11" />
    </section>
  );
}
