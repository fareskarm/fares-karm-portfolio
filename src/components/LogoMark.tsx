import type { Logo } from "@/content/page";
import { MARK_A, MARK_B, MARK_BOX } from "@/lib/mark";

/**
 * The logo. With no picture given it is the Fares Karm mark, drawn in the colour of the text
 * around it. A picture of his own (the dashboard's Identity screen) is shown as it is, and
 * where a second one is set for the light look, each shows in its own look.
 */
export default function LogoMark({ className = "", logo }: { className?: string; logo?: Pick<Logo, "src" | "light"> }) {
  if (logo?.src) {
    return logo.light ? (
      <>
        <img src={logo.src} alt="" className={`${className} hidden dark:block`} />
        <img src={logo.light} alt="" className={`${className} dark:hidden`} />
      </>
    ) : (
      <img src={logo.src} alt="" className={className} />
    );
  }
  return (
    <svg className={className} viewBox={MARK_BOX} fill="currentColor" aria-hidden>
      <path d={MARK_A} />
      <path d={MARK_B} />
    </svg>
  );
}
