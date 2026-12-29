// What a character holds out for a moment when it reaches a section: a cup too heavy for it,
// a letter, a pile of tools. The same three for all of them; where the hand is, each one says.

import { BLUE, INK, PAPER, RED, SUN, TEAL, clamp, ease, n, type Group, type Pose } from "./rig";

export function props(stage: Group, hand: [number, number], half: number) {
  const cup = stage.group();
  cup.fill("path", SUN, { d: "M-11 -30H11C11 -14 7 -9 2 -7V-3H7V1H-7V-3H-2V-7C-7 -9 -11 -14 -11 -30Z" });
  cup.mark("path", { d: "M-11 -26C-20 -27 -19 -14 -9 -14M11 -26C20 -27 19 -14 9 -14", stroke: SUN, "stroke-width": 3, fill: "none" });
  cup.mark("path", { d: "M-5 -26V-17", stroke: "#fff", "stroke-width": 2.6, "stroke-linecap": "round", opacity: 0.8 });
  const mail = stage.group();
  mail.fill("rect", PAPER, { x: -15, y: -22, width: 30, height: 21, rx: 3 });
  mail.mark("path", { d: "M-14 -20L0 -9L14 -20", stroke: BLUE, "stroke-width": 2, fill: "none", "stroke-linejoin": "round" });
  mail.mark("circle", { cx: 11, cy: -20, r: 4.4, fill: RED });
  const tools = stage.group();
  // A brush, a ruler, a phone, a reel: one on top of the other, for as long as it lasts.
  const pile = [TEAL, SUN, INK, RED].map((colour, index) => {
    const one = tools.group();
    one.fill("rect", colour, { x: -13, y: -10, width: 26, height: 9.4, rx: 2.4 });
    const signs = ["M-8 -5.3H4M4 -7.6V-3L9 -5.3Z", "M-8 -10V-6M-3 -10V-7M2 -10V-6M7 -10V-7", "M-6 -7.6H6V-3.2H-6Z", "M-7 -5.3h.1M0 -5.3h.1M7 -5.3h.1"];
    one.mark("path", { d: signs[index], stroke: index === 1 ? INK : "#fff", "stroke-width": index === 3 ? 4 : 1.7, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" });
    return one;
  });
  // Clear of its face.
  const x = Math.max(hand[0], half + 15);
  const y = hand[1];
  return (p: Pose) => {
    for (const [name, it] of [["cup", cup], ["mail", mail], ["tools", tools]] as const) {
      const on = p.act === name;
      it.over.setAttribute("display", on ? "inline" : "none");
      it.under.setAttribute("display", on ? "inline" : "none");
      if (!on) continue;
      const size = Math.min(ease(p.k * 6), name === "tools" ? 1 : ease((1 - p.k) * 7));
      const shake = name === "cup" ? Math.sin(p.t * 24) * 3.5 : name === "mail" ? Math.sin(p.t * 6) * 6 : 0;
      it.move(`translate(${x} ${n(y + (name === "cup" ? Math.sin(p.t * 5) * 2.5 : 0))}) rotate(${n(shake)}) scale(${n(size * 1.05)})`);
    }
    if (p.act !== "tools") return;
    const falls = clamp((p.k - 0.58) / 0.34);
    pile.forEach((one, index) => {
      const tilt = Math.sin(p.t * 5) * (index + 1) * 1.6 * (1 + p.k * 1.5);
      const go = clamp(falls * 1.5 - (3 - index) * 0.14);
      one.move(`translate(${n(tilt + go * (10 + index * 13))} ${n(-index * 9.6 + go * go * (30 + index * 12) - Math.sin(Math.PI * go) * 12)}) rotate(${n(go * (70 + index * 60))})`);
      one.fade(1 - clamp((falls - 0.75) * 4));
    });
  };
}
