import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { Arrow } from "@/components/icons";
import type { MenuStyle, PageLink } from "@/content/page";
import { BLUE_CARD } from "@/lib/blueCard";

/** The two lines of the menu button, which cross into an X while the menu is open. */
export function MenuIcon({ open }: { open: boolean }) {
  return (
    <span className="menu-icon" data-open={open} aria-hidden>
      <i />
      <i />
    </span>
  );
}

const number = (index: number) => String(index + 1).padStart(2, "0");

/**
 * The header's links on a phone, where they fold behind the menu button: six ways of
 * opening them, picked in the dashboard (Header and footer). Every part is placed against
 * the screen, so the same component draws the dashboard's sample inside a small frame. It
 * stays in the page while shut, so that closing is animated as opening is (index.css,
 * ".site-menu").
 */
export default function SiteMenu({
  style,
  links,
  open,
  motto,
  onClose,
  onPick,
}: {
  style: MenuStyle;
  links: PageLink[];
  open: boolean;
  /** The footer's line, which the two full-screen menus end on. */
  motto: string;
  onClose: () => void;
  onPick: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const items = (className: string, inside: (item: PageLink, index: number) => ReactNode) =>
    links.map((item, index) => (
      <li key={item.id} className="menu-item" style={{ "--i": index } as CSSProperties}>
        <a href={item.href} onClick={onPick} className={className}>
          {inside(item, index)}
        </a>
      </li>
    ));
  const numbered = (item: PageLink, index: number) => (
    <>
      <span className="menu-no">{number(index)}</span>
      {item.label}
    </>
  );
  const scrim = <div className="menu-part menu-scrim" onClick={onClose} aria-hidden />;

  let body: ReactNode;
  if (style === "unfold") {
    body = <ul className="menu-part menu-unfold glass">{items("menu-cell", numbered)}</ul>;
  } else if (style === "capsules") {
    body = (
      <>
        {scrim}
        <ul className="menu-part menu-capsules">{items("menu-capsule liquid", numbered)}</ul>
      </>
    );
  } else if (style === "sheet") {
    body = (
      <>
        {scrim}
        <div className="menu-part menu-sheet menu-scroll gloss">
          <div className="menu-grip" aria-hidden />
          <p className="menu-no">Menu</p>
          <ul>
            {items("menu-line", (item) => (
              <>
                {item.label}
                <Arrow className="size-5 text-muted" />
              </>
            ))}
          </ul>
        </div>
      </>
    );
  } else if (style === "full" || style === "wash") {
    body = (
      <div className={`menu-part menu-scroll menu-${style}`} style={style === "wash" ? { background: BLUE_CARD } : undefined}>
        <ul>{items("menu-big", numbered)}</ul>
        {motto && <p className="menu-foot">{motto}</p>}
      </div>
    );
  } else {
    body = <ul className="menu-part menu-panel glass">{items("menu-row", (item) => item.label)}</ul>;
  }

  return (
    <div id="site-menu" className="site-menu" data-menu={style} data-open={open} inert={!open}>
      {body}
    </div>
  );
}
