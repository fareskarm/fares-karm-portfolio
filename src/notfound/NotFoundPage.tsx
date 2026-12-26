import { useEffect, useRef } from "react";
import LogoMark from "@/components/LogoMark";
import Pointer from "@/components/Pointer";
import { wordsOf } from "@/content/notFound";
import { showsName } from "@/content/page";
import { isPreview } from "@/content/preview";
import { useContent } from "@/content/store";
import { applyEffects, applyLook, applySkin, applyTab, applyTheme } from "@/content/theme";
import { mountNotFound } from "./index";

/**
 * The page at an address the site does not have: the design picked in the dashboard
 * (Effects), in the site's own identity, with its pointer. With ?preview it shows the
 * draft's pick, like every other page. Nothing is counted or tracked here.
 */
export default function NotFoundPage() {
  const { page } = useContent();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => applyTheme(page.theme), [page.theme]);
  useEffect(() => applyEffects(page.effects), [page.effects]);
  useEffect(() => applySkin(page.skin), [page.skin]);
  useEffect(() => applyLook(page.look, isPreview()), [page.look]);
  useEffect(() => applyTab(`Page not found · ${page.name}`, page.tab.icon), [page.name, page.tab.icon]);

  // Search engines are told to leave this address out.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  const set = page.notFound;
  const { title, line, button } = wordsOf(set);
  useEffect(() => {
    if (!host.current) return;
    // A preview stays a preview on the way home.
    return mountNotFound(host.current, set.design, { title, line, button }, { home: isPreview() ? "/?preview" : "/" });
  }, [set.design, title, line, button]);

  return (
    <>
      <main ref={host} className="nf-page" />
      <a href={isPreview() ? "/?preview" : "/"} aria-label={page.name} className="nf-logo">
        <LogoMark className="h-6 w-auto" logo={page.logo} />
        {showsName(page) && <span className="whitespace-nowrap">{page.name}</span>}
      </a>
      <Pointer />
    </>
  );
}
