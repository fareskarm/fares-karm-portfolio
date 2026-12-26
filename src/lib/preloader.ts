// The preloader is drawn by a script written into index.html (src/preloader/engine.js), so
// that it is on the screen before any of this code has arrived. That script leaves
// `window.__fkp` behind; this file is how the site and the dashboard reach it.

export interface PreloaderHandle {
  el: HTMLElement;
  /** Lets it leave once its story is told. Resolves when nothing of it is left. */
  finish(): Promise<void>;
  /** Takes it away at once. */
  remove(): void;
  /** Resolves when it starts to leave. */
  leaving: Promise<void>;
  gone: Promise<void>;
}

export interface PreloaderOptions {
  /** Inside its host, not over the whole page. */
  box?: boolean;
  /** Plays in full even with reduced motion set on the device. */
  force?: boolean;
  name?: string;
  motto?: string;
  logo?: string;
  lines?: string;
  /** CSS variables for it to wear: the theme being edited. */
  vars?: Record<string, string>;
}

interface PreloaderApi {
  mount(host: HTMLElement, design: string, options?: PreloaderOptions): PreloaderHandle;
  /** How long a design plays before it can leave, in milliseconds. */
  time(design: string): number;
  ready(): void;
  gone(): Promise<void>;
  active: boolean;
}

declare global {
  interface Window {
    __fkp?: PreloaderApi;
    /** The published content, asked for by the preloader's script before this code came. */
    __fkAsk?: Promise<string | null>;
  }
}

export const preloader = () => window.__fkp;

/** Resolves when the live page is uncovered: at once when no preloader played. */
export const preloaderGone = () => window.__fkp?.gone() ?? Promise.resolve();

/** Tells the preloader the page is drawn, once the browser has painted it. */
export function pageDrawn() {
  requestAnimationFrame(() => requestAnimationFrame(() => window.__fkp?.ready()));
}
