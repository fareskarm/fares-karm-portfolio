// Liquid glass: an element marked `data-liquid` bends what passes behind its rim, the way
// a thick piece of glass does. The bending is an SVG displacement filter used as the
// element's backdrop filter. The filter needs a map the exact size and corner radius of
// the element, so one is drawn for each size in use, and redrawn when an element changes
// size. Only Chromium browsers can draw an SVG filter behind an element; everywhere else
// nothing here runs and the stylesheet's plain blur stays (see .liquid in index.css).
//
// `data-liquid="clear"` bends without blurring.

const MARK = "[data-liquid]";
const SVG = "http://www.w3.org/2000/svg";

/** How far in from the edge the glass curves, in px. Never more than the corner radius. */
const BEZEL = 16;
/** How far the rim pulls the picture, as a share of the bezel. */
const PULL = 1.5;
const BLUR = 4;

// Not on a phone or a tablet: the lens is redrawn for every frame of whatever moves behind
// it, and under the header that is the whole page as it scrolls. On a touch screen that
// alone made scrolling stutter; the plain blur there is cheap, and at a
// thumb's distance the bent rim was not seen anyway.
const canBend = () =>
  matchMedia("(hover: hover) and (pointer: fine)").matches &&
  /Chrom(e|ium)\//.test(navigator.userAgent) &&
  typeof CSS !== "undefined" &&
  CSS.supports("backdrop-filter", "url(#a)");

/**
 * The map: for every pixel, how far to look sideways (red) and up or down (green) for the
 * picture to show there. Flat in the middle; inside the bezel it looks further in towards
 * the middle, more and more the nearer the edge.
 */
function lensMap(width: number, height: number, radius: number, bezel: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const data = image.data;
  const halfW = width / 2;
  const halfH = height / 2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW;
      const py = y + 0.5 - halfH;
      // Distance in from the edge of the rounded box.
      const qx = Math.abs(px) - (halfW - radius);
      const qy = Math.abs(py) - (halfH - radius);
      const inset = radius - (Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)));
      let outX = 0;
      let outY = 0;
      if (inset < bezel) {
        const bend = (1 - Math.max(inset, 0) / bezel) ** 2;
        if (qx > 0 && qy > 0) {
          const length = Math.hypot(qx, qy);
          outX = (qx / length) * Math.sign(px) * bend;
          outY = (qy / length) * Math.sign(py) * bend;
        } else if (qx > qy) outX = Math.sign(px) * bend;
        else outY = Math.sign(py) * bend;
      }
      const at = (y * width + x) * 4;
      data[at] = 128 - outX * 127;
      data[at + 1] = 128 - outY * 127;
      data[at + 2] = 128;
      data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const node = (name: string, attributes: Record<string, string | number>) => {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
};

/** One colour of the bent picture. Each colour bends a little less than the one before: the coloured fringe of real glass. */
function colour(filter: SVGElement, name: string, scale: number, keep: string) {
  filter.append(
    node("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "map",
      scale,
      xChannelSelector: "R",
      yChannelSelector: "G",
      result: `${name}-bent`,
    }),
    node("feColorMatrix", { in: `${name}-bent`, type: "matrix", values: keep, result: name }),
  );
}

function buildFilter(id: string, width: number, height: number, radius: number, bezel: number) {
  const filter = node("filter", { id, x: 0, y: 0, width: "100%", height: "100%", "color-interpolation-filters": "sRGB" });
  const scale = bezel * PULL * 2;
  filter.append(
    node("feImage", { href: lensMap(width, height, radius, bezel), x: 0, y: 0, width, height, preserveAspectRatio: "none", result: "map" }),
  );
  colour(filter, "red", scale, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0");
  colour(filter, "green", scale * 0.92, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0");
  colour(filter, "blue", scale * 0.84, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0");
  filter.append(
    node("feBlend", { in: "red", in2: "green", mode: "screen", result: "red-green" }),
    node("feBlend", { in: "red-green", in2: "blue", mode: "screen" }),
  );
  return filter;
}

/** Starts fitting a lens to every marked element. Returns the function that stops. */
export function startLiquidGlass() {
  if (!canBend()) return () => {};

  const svg = node("svg", { "aria-hidden": "true", width: 0, height: 0 }) as SVGSVGElement;
  svg.style.cssText = "position:absolute;pointer-events:none";
  document.body.append(svg);

  const filters = new Map<string, SVGElement>();
  /** Each element with the key of the lens it wears. */
  const worn = new Map<HTMLElement, string>();
  let serial = 0;

  const fit = (el: HTMLElement) => {
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    if (width < 8 || height < 8) return;
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, width / 2, height / 2);
    const bezel = Math.max(Math.min(radius, BEZEL), 4);
    const key = `${width}x${height}r${Math.round(radius)}`;
    if (worn.get(el) === key) return;
    let filter = filters.get(key);
    if (!filter) {
      filter = buildFilter(`liquid-${++serial}`, width, height, radius, bezel);
      svg.append(filter);
      filters.set(key, filter);
    }
    worn.set(el, key);
    const blur = el.dataset.liquid === "clear" ? "" : `blur(${BLUR}px) `;
    el.style.backdropFilter = `${blur}url(#${filter.id}) saturate(1.6)`;
  };

  const sizes = new ResizeObserver(() => refit());
  let timer = 0;
  // A little after the last change: a window being dragged wider changes size every frame.
  const refit = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      for (const el of worn.keys()) fit(el);
      const used = new Set(worn.values());
      for (const [key, filter] of filters) {
        if (used.has(key)) continue;
        filter.remove();
        filters.delete(key);
      }
    }, 120);
  };

  /** Picks up elements that were marked, and lets go of ones that no longer are. */
  let looking = 0;
  const look = () => {
    looking = 0;
    for (const el of worn.keys()) {
      if (el.isConnected && el.matches(MARK)) continue;
      worn.delete(el);
      sizes.unobserve(el);
      el.style.backdropFilter = "";
    }
    for (const el of document.querySelectorAll<HTMLElement>(MARK)) {
      if (worn.has(el)) continue;
      worn.set(el, "");
      sizes.observe(el);
    }
    refit();
  };
  const marks = new MutationObserver(() => {
    if (!looking) looking = requestAnimationFrame(look);
  });
  marks.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-liquid"] });
  look();

  return () => {
    marks.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(looking);
    clearTimeout(timer);
    for (const el of worn.keys()) el.style.backdropFilter = "";
    svg.remove();
  };
}
