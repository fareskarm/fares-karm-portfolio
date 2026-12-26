// The visitor's answer to the cookie notice, and the tracking tools that wait for it.
// Nothing here is loaded on a preview page or in the dashboard, and a tool is loaded once
// only: an answer cannot unload a script, so "no" is honoured from the next page load.

import { TOOL_IDS, toolsInUse, type ToolId, type TrackingSettings } from "@/content/site-settings";

const CONSENT_KEY = "fk:consent";
const CONSENT_EVENT = "fk:consent";

export type Answer = "yes" | "no" | null;

export function readConsent(): Answer {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === "yes" || saved === "no" ? saved : null;
  } catch {
    return null;
  }
}

export function answerConsent(answer: "yes" | "no") {
  try {
    localStorage.setItem(CONSENT_KEY, answer);
  } catch {
    // Storage blocked: the answer holds for this page only.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: answer }));
}

/** Tells when the visitor answers. Returns how to stop listening. */
export function onConsent(heard: (answer: "yes" | "no") => void) {
  const listen = (event: Event) => heard((event as CustomEvent<"yes" | "no">).detail);
  window.addEventListener(CONSENT_EVENT, listen);
  return () => window.removeEventListener(CONSENT_EVENT, listen);
}

/** Each tool's own loader, as its maker publishes it, with the id in place. */
const loaders: Record<ToolId, (id: string) => string> = {
  ga4: (id) =>
    `(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${id}';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${id}');})();`,
  gtm: (id) =>
    `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`,
  clarity: (id) =>
    `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script','${id}');`,
  metaPixel: (id) =>
    `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${id}');fbq('track','PageView');`,
  tiktokPixel: (id) =>
    `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie'];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var i='https://analytics.tiktok.com/i18n/pixel/events.js';ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;var o=d.createElement('script');o.type='text/javascript';o.async=!0;o.src=i+'?sdkid='+e+'&lib='+t;var a=d.getElementsByTagName('script')[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page();}(window,document,'ttq');`,
};

/** What has been loaded on this page, so nothing is loaded twice. */
const loaded = new Set<string>();

/**
 * Loads every tool that is set, and his own code. Call it only for a visitor who may be
 * tracked: one who accepted the notice, or any visitor when the notice is off.
 */
export function loadTools(tracking: TrackingSettings) {
  for (const tool of toolsInUse(tracking)) {
    const id = tracking[tool].trim();
    // The id was checked against the tool's own shape, so it is safe to write into the loader.
    if (loaded.has(tool) || !TOOL_IDS[tool].test(id)) continue;
    loaded.add(tool);
    const script = document.createElement("script");
    script.dataset.tool = tool;
    script.text = loaders[tool](id);
    document.head.append(script);
  }

  const code = tracking.code.trim();
  if (code && !loaded.has("code")) {
    loaded.add("code");
    // A fragment made this way runs the scripts inside it once it is in the page.
    document.head.append(document.createRange().createContextualFragment(code));
  }
}
