import { useLayoutEffect } from "react";

// A page that is one screen and never scrolls: the coming-soon page and the sign-in page.
//
// Nearly everything on those pages is sized in rem, so the page is fitted the way a browser
// zooms out: the root font size is brought down, a little at a time, until the page is no
// taller than the window. What is sized by the screen itself (a portrait, a tape) keeps its
// share, so the guess is taken again until it fits. Below FLOOR the words would be too small
// to read, and only then is the page left to scroll: nothing is ever cut off.

const FLOOR = 10;

function fitScreen() {
  const root = document.documentElement;
  const shrink = () => {
    if (root.scrollHeight <= root.clientHeight) return;
    let size = parseFloat(getComputedStyle(root).fontSize);
    for (let turn = 0; turn < 20 && size > FLOOR && root.scrollHeight > root.clientHeight; turn++) {
      size = Math.max(FLOOR, Math.min(size - 0.25, size * Math.max(0.8, root.clientHeight / root.scrollHeight)));
      root.style.fontSize = `${size}px`;
    }
  };
  const fit = () => {
    root.style.fontSize = "";
    shrink();
  };

  let frame = 0;
  const onResize = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  // Words that change by themselves (a line that rotates, a design that arrives late) can
  // only make the page taller: the size is brought down for them, never back up.
  const grown = new MutationObserver(shrink);
  grown.observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener("resize", onResize);
  void document.fonts?.ready.then(onResize);
  fit();

  return () => {
    cancelAnimationFrame(frame);
    grown.disconnect();
    window.removeEventListener("resize", onResize);
    root.style.fontSize = "";
  };
}

/** Fits the page to one screen while the component is shown, and again whenever `what` (all that it shows, as text) changes. */
export function useFitScreen(what: string) {
  useLayoutEffect(() => fitScreen(), [what]);
}
