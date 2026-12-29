import { useEffect } from "react";
import BackToTop from "@/components/BackToTop";
import LoadBuild from "@/components/LoadBuild";
import Pointer from "@/components/Pointer";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Backdrop from "@/components/backdrop/Backdrop";
import Falling from "@/components/backdrop/Falling";
import SkinSpot from "@/components/backdrop/SkinSpot";
import Friend from "@/components/friends/Friend";
import ZoomHero from "@/components/hero/ZoomHero";
import CustomSection from "@/components/sections/CustomSection";
import Slot from "@/components/sections/Slot";
import { isBuiltInSection } from "@/content/page";
import { askedLook, isFramed, isPreview, onlySection, shows } from "@/content/preview";
import { useContent } from "@/content/store";
import { applyEffects, applyLook, applySkin, applyTab, applyTheme, backdropOf } from "@/content/theme";
import ComingSoon from "@/components/ComingSoon";
import ConsentNotice from "@/components/ConsentNotice";
import { followGlassLight } from "@/lib/glassLight";
import { applyShare } from "@/lib/head";
import { loadTools, onConsent, readConsent } from "@/lib/tracking";
import { startCounting } from "@/lib/visits";
import { startLightSections } from "@/lib/lightSections";
import { startLiquidGlass } from "@/lib/liquidGlass";

export default function App() {
  const { page, site } = useContent();

  useEffect(() => {
    const stopLight = followGlassLight();
    const stopGlass = startLiquidGlass();
    const stopSections = startLightSections();
    return () => {
      stopLight();
      stopGlass();
      stopSections();
    };
  }, []);

  // The identity, the pointer and the look follow the content, so a preview shows an edit
  // the moment it is made.
  useEffect(() => applyTheme(page.theme), [page.theme]);
  useEffect(() => applyEffects(page.effects), [page.effects]);
  useEffect(() => applySkin(page.skin), [page.skin]);
  useEffect(() => applyLook(page.look, isPreview()), [page.look]);
  useEffect(() => applyTab(page.tab.title, page.tab.icon), [page.tab.title, page.tab.icon]);
  useEffect(() => applyShare(site.share, page.tab.title), [site.share, page.tab.title]);

  // The tracking tools wait for the visitor's answer to the cookie notice, when the notice
  // is on. A preview page loads none of them and is not counted as a visit.
  useEffect(() => {
    if (isPreview()) return;
    const load = () => {
      if (!site.tracking.consent.on || readConsent() === "yes") loadTools(site.tracking);
    };
    load();
    return onConsent(load);
  }, [site.tracking]);
  useEffect(() => {
    if (isPreview() || !site.tracking.counter) return;
    return startCounting(site.tracking.keepDays);
  }, [site.tracking.counter, site.tracking.keepDays]);

  // The dashboard shows one section alone in a box while its look is picked (Sections, the
  // pencil): nothing over it, nothing around it, and in the look the address asks for if it
  // asks for one. Shown even while the section is hidden on the page.
  const only = onlySection();
  if (only && isBuiltInSection(only))
    return (
      <>
        <main>
          <Slot id={only} look={askedLook() ?? page.sections.find((section) => section.id === only)?.look} />
        </main>
        <Pointer />
        <Backdrop kind={page.effects.backdrop} skin={page.skin} />
        {backdropOf(page.effects.backdrop, page.skin).spot && <SkinSpot skin={page.skin} />}
      </>
    );

  // The film alone, for its studio, under the header it plays behind.
  if (only === "hero")
    return (
      <>
        <SiteHeader look={null} />
        <main>
          <ZoomHero />
        </main>
        <Pointer />
      </>
    );

  // The footer alone, for the same box: under the end of the Contact section it follows on
  // the page, both held to the foot of the screen so the footer is in view without a scroll.
  if (only === "footer")
    return (
      <>
        <div className="flex h-svh flex-col justify-end overflow-hidden">
          <main className="shrink-0">
            <Slot id="contact" look={page.sections.find((section) => section.id === "contact")?.look} />
          </main>
          <div className="shrink-0">
            <SiteFooter look={askedLook()} />
          </div>
        </div>
        <Pointer />
        <Backdrop kind={page.effects.backdrop} skin={page.skin} />
        {backdropOf(page.effects.backdrop, page.skin).spot && <SkinSpot skin={page.skin} />}
      </>
    );
  // The header is judged on the page it floats over, so its box holds the page, whatever
  // stands in the page's place for visitors.
  const header = only === "header";

  // While the site is not ready, visitors get one page in its place. The dashboard can ask
  // a preview for that page before it is switched on, to see it being designed.
  if (!header && (site.comingSoon.on || (isPreview() && shows("soon"))))
    return (
      <>
        <ComingSoon />
        <Pointer />
        {isPreview() && !isFramed() && <PreviewTag />}
      </>
    );

  return (
    <>
      <SiteHeader look={header ? askedLook() : null} />
      <main>
        <ZoomHero />
        {page.sections.map(({ id, hidden, look, custom }) => {
          if (hidden) return null;
          if (!isBuiltInSection(id)) return custom ? <CustomSection key={id} id={id} section={custom} /> : null;
          return <Slot key={id} id={id} look={look} />;
        })}
      </main>
      <SiteFooter />
      {page.effects.toTop && <BackToTop left={page.friend.on && !isFramed()} />}
      <Pointer />
      <Backdrop kind={page.effects.backdrop} skin={page.skin} />
      <Falling effects={page.effects} />
      {backdropOf(page.effects.backdrop, page.skin).spot && <SkinSpot skin={page.skin} />}
      {page.friend.on && !isFramed() && <Friend settings={page.friend} />}
      <ConsentNotice />
      {page.effects.load === "build" && <LoadBuild names={page.effects.loadNames} />}
      {isPreview() && !isFramed() && <PreviewTag />}
    </>
  );
}

/** Only on a page the dashboard opened to show the draft. */
function PreviewTag() {
  return (
    <p className="pointer-events-none fixed bottom-4 left-4 z-50 rounded-full bg-[var(--brand-yellow)] px-3.5 py-1.5 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-[var(--brand-navy)] shadow-lg">
      Preview · draft, not published
    </p>
  );
}
