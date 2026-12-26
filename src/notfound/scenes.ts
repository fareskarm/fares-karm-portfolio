// The twelve scenes of the "page not found" page (content/notFound.ts lists them). Each is a
// small toy: it is drawn once, then moved on every frame by where the pointer is and how
// fast it is going. All of them are made of the site's own colours and of its mark.

import type { NotFoundId } from "@/content/notFound";
import {
  DEG,
  GROUND,
  MARK_A,
  MARK_B,
  S,
  blade,
  clamp,
  curl,
  digits,
  ease,
  eyesOn,
  floor,
  horse,
  label,
  mix,
  n,
  name,
  pull,
  set,
  toward,
  type Scene,
  type Spring,
} from "./kit";

/** A star with four points, 9 from middle to tip. */
const STAR = "M0,-9L2.5,-2.5L9,0L2.5,2.5L0,9L-2.5,2.5L-9,0L-2.5,-2.5Z";

// ---- 1. The pulled plug ---------------------------------------------------------------
// The sign has no power: its cable lies on the floor. Dragged to the socket, the plug goes
// in and the lights come on. It can be pulled out again.
const unplugged: Scene = ({ svg, root, p }) => {
  root.dataset.theme = "dark";
  floor(svg);
  const sign = digits(svg, "nf-ghost", 270, 318);
  const status = label(svg, 500, 58, "no power");

  const SOCKET = { x: 880, y: 396 };
  const wall = S("g", { transform: `translate(${SOCKET.x} ${SOCKET.y})` }, svg);
  S("rect", { class: "nf-box", x: -30, y: -44, width: 60, height: 88, rx: 14 }, wall);
  S("circle", { class: "nf-ink", cx: 0, cy: -13, r: 5 }, wall);
  S("circle", { class: "nf-ink", cx: 0, cy: 13, r: 5 }, wall);
  const cable = S("path", { class: "nf-cable" }, svg);
  const plug = S("g", {}, svg);
  S("rect", { class: "nf-ink", x: 38, y: -15, width: 20, height: 5, rx: 2 }, plug);
  S("rect", { class: "nf-ink", x: 38, y: 10, width: 20, height: 5, rx: 2 }, plug);
  S("rect", { class: "nf-plug", x: 0, y: -19, width: 42, height: 38, rx: 10 }, plug);
  const hint = label(svg, 0, 0, "drag me to the socket");

  // The cable: a chain of points, the first fixed under the sign, the last the plug.
  const COUNT = 22;
  const ANCHOR = { x: 500, y: 326 };
  const LONG = 520;
  const LINK = LONG / (COUNT - 1);
  const FLOOR = GROUND - 8;
  const IN = { x: SOCKET.x - 60, y: SOCKET.y };
  const chain = Array.from({ length: COUNT }, (_, index) => {
    const k = index / (COUNT - 1);
    const x = mix(ANCHOR.x, 215, k);
    const y = Math.min(FLOOR, ANCHOR.y + 420 * k);
    return { x, y, px: x, py: y };
  });
  const end = chain[COUNT - 1];
  let held = false;
  let plugged = false;
  let tried = false;
  let turn = 0;

  const power = (on: boolean) => {
    plugged = on;
    tried = true;
    // With the power back the page is in whichever look the visitor has.
    if (on) delete root.dataset.theme;
    else root.dataset.theme = "dark";
    for (const figure of sign) figure.setAttribute("class", `nf-num ${on ? "nf-lit" : "nf-ghost"}`);
    status.textContent = on ? "power’s back. still a 404." : "no power";
  };

  return {
    down() {
      if (Math.hypot(p.x - (end.x + 21 * Math.cos(turn)), p.y - (end.y + 21 * Math.sin(turn))) > 80) return;
      held = true;
      if (plugged) power(false);
    },
    up() {
      held = false;
    },
    tick(t, dt) {
      if (held) {
        let x = p.x - 21;
        let y = Math.min(p.y, FLOOR);
        // No further than the cable reaches.
        const far = Math.hypot(x - ANCHOR.x, y - ANCHOR.y);
        if (far > LONG - 8) {
          x = ANCHOR.x + ((x - ANCHOR.x) / far) * (LONG - 8);
          y = ANCHOR.y + ((y - ANCHOR.y) / far) * (LONG - 8);
        }
        end.x = end.px = x;
        end.y = end.py = y;
        if (Math.hypot(x - IN.x, y - IN.y) < 46) {
          held = false;
          power(true);
        }
      }
      if (plugged) {
        end.x = end.px = IN.x;
        end.y = end.py = IN.y;
      }
      const fixed = held || plugged;
      for (let i = 1; i < COUNT - (fixed ? 1 : 0); i++) {
        const link = chain[i];
        const vx = (link.x - link.px) * 0.985;
        const vy = (link.y - link.py) * 0.985;
        link.px = link.x;
        link.py = link.y;
        link.x += vx;
        link.y += vy + 2400 * dt * dt;
      }
      for (let pass = 0; pass < 14; pass++) {
        for (let i = 0; i < COUNT - 1; i++) {
          const a = chain[i];
          const b = chain[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const far = Math.hypot(dx, dy) || 1;
          const off = (far - LINK) / far;
          const last = i + 1 === COUNT - 1 && fixed;
          const moveA = i === 0 ? 0 : last ? 1 : 0.5;
          const moveB = last ? 0 : i === 0 ? 1 : 0.5;
          a.x += dx * off * moveA;
          a.y += dy * off * moveA;
          b.x -= dx * off * moveB;
          b.y -= dy * off * moveB;
        }
        for (const link of chain) if (link.y > FLOOR) link.y = FLOOR;
      }
      // What lies on the floor soon stops sliding.
      for (const link of chain) if (link.y >= FLOOR) link.px = mix(link.px, link.x, 0.35);

      const before = chain[COUNT - 2];
      const along = plugged ? 0 : Math.atan2(end.y - before.y, end.x - before.x);
      turn = plugged ? 0 : turn + Math.atan2(Math.sin(along - turn), Math.cos(along - turn)) * toward(14, dt);
      // Drawn through the middle of each link, so it bends like a cable and not like a chain.
      let d = `M${n(chain[0].x)},${n(chain[0].y)}`;
      for (let i = 1; i < COUNT - 1; i++) d += `Q${n(chain[i].x)},${n(chain[i].y)} ${n((chain[i].x + chain[i + 1].x) / 2)},${n((chain[i].y + chain[i + 1].y) / 2)}`;
      cable.setAttribute("d", `${d}L${n(end.x)},${n(end.y)}`);
      plug.setAttribute("transform", `translate(${n(end.x)} ${n(end.y)}) rotate(${n(turn / DEG)})`);
      set(hint, { x: clamp(end.x + 20, 130, 870), y: end.y - 46, opacity: tried || held ? 0 : 0.6 + 0.4 * Math.sin(t * 4) });
    },
  };
};

// ---- 2. The power cut -----------------------------------------------------------------
// The page is black and the pointer is a torch. What is in the dark looks back, until the
// light reaches it.
const blackout: Scene = ({ svg, root, p }) => {
  root.dataset.theme = "dark";
  floor(svg);
  digits(svg, "nf-ink", 290, 372);
  label(svg, 96, 118, "fuse box: not here either", "start");
  S("rect", { class: "nf-box", x: 96, y: 138, width: 108, height: 124, rx: 10 }, svg);
  for (let i = 0; i < 3; i++) S("rect", { class: "nf-soft", x: 112 + i * 28, y: 158, width: 18, height: 58, rx: 5 }, svg);
  label(svg, 850, 196, "page was here");
  S("path", { class: "nf-stroke", d: "M850,208l0,42m-11,-13l11,13l11,-13" }, svg);
  S("rect", { class: "nf-stroke nf-dash", x: 800, y: 268, width: 100, height: 130, rx: 8 }, svg);
  label(svg, 500, 520, "the bright one below is the way home");

  // The dark is a sheet over the whole page with a hole in it where the torch points.
  const night = name("night");
  const hole = S("radialGradient", { id: night, gradientUnits: "userSpaceOnUse", cx: 500, cy: 250, r: 150 }, S("defs", {}, svg));
  S("stop", { offset: 0, "stop-color": "#000", "stop-opacity": 0 }, hole);
  S("stop", { offset: 0.4, "stop-color": "#000", "stop-opacity": 0 }, hole);
  S("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.94 }, hole);
  S("rect", { x: -4000, y: -4000, width: 9000, height: 9000, fill: `url(#${night})` }, svg);
  const pairs = [
    [150, 392, 0],
    [852, 330, 1.7],
    [640, 84, 3.1],
    [330, 70, 4.4],
  ].map(([x, y, late]) => {
    const all = S("g", {}, svg);
    const lids = [-13, 13].map((dx) => S("ellipse", { class: "nf-ink", cx: x + dx, cy: y, rx: 9, ry: 11 }, all));
    const dots = [-13, 13].map((dx) => S("circle", { class: "nf-hole", cx: x + dx, cy: y, r: 4 }, all));
    return { all, lids, dots, x, y, late };
  });
  const light = { x: 500, y: 250 };

  return {
    tick(t, dt) {
      // Until a pointer comes, the torch wanders by itself.
      const tx = p.on ? p.x : 500 + Math.cos(t * 0.55) * 330;
      const ty = p.on ? p.y : 250 + Math.sin(t * 0.9) * 150;
      light.x = mix(light.x, tx, toward(16, dt));
      light.y = mix(light.y, ty, toward(16, dt));
      // On a small screen the scene is small, and the torch is kept wide enough to see by.
      const shown = svg.clientWidth / 1000 || 1;
      set(hole, { cx: light.x, cy: light.y, r: 230 * Math.max(1, 0.55 / shown) * (1 + 0.015 * Math.sin(t * 23)) });
      for (const pair of pairs) {
        const dx = light.x - pair.x;
        const dy = light.y - pair.y;
        const far = Math.hypot(dx, dy) || 1;
        const blink = (t + pair.late) % 3.7 < 0.13;
        // They shut as the light comes near, and are gone when it arrives.
        pair.all.setAttribute("opacity", clamp((far - 150) / 90).toFixed(2));
        const open = blink ? 0.1 : clamp((far - 150) / 160, 0.25, 1);
        pair.lids.forEach((lid) => set(lid, { ry: 11 * open }));
        pair.dots.forEach((dot, index) =>
          set(dot, { cx: pair.x + (index ? 13 : -13) + (dx / far) * 3.5, cy: pair.y + (dy / far) * 3.5, opacity: open < 0.5 ? 0 : 1 }),
        );
      }
    },
  };
};

// ---- 3. The knight fell ---------------------------------------------------------------
// The horse stands and watches. The rider is on his back, rocking; the sword is in the
// ground. Both answer to a nudge.
const knight: Scene = ({ svg, p }) => {
  digits(svg, "nf-ghost", 290, 300);
  floor(svg);
  const { nod, swish } = horse(svg, 290);

  const cut = name("clip");
  S("rect", { x: -200, y: -400, width: 1400, height: 400 + GROUND }, S("clipPath", { id: cut }, svg));
  const sword = S("path", { class: "nf-acc", d: MARK_A }, S("g", { "clip-path": `url(#${cut})` }, svg));
  const sway: Spring = { at: 0, speed: 0 };
  const SWORD = 868;

  const rider = S("g", {}, svg);
  S("path", { class: "nf-ink", d: MARK_B }, rider);
  S("line", { class: "nf-visor", x1: 346, y1: 316, x2: 412, y2: 316 }, rider);
  const stars = [0, 1, 2].map(() => S("path", { class: "nf-yel", d: STAR }, svg));
  const ow = label(svg, 0, 0, "ow.");
  // He lies on the round of his back, which is a circle this big, and rocks on it.
  const ROUND = 160.4 * 0.3;
  const REST = -16;
  const rock: Spring = { at: REST, speed: 0 };
  const MIDDLE = 640;
  let look = 20;
  let next = 1.2;

  return {
    tick(t, dt) {
      const cx = MIDDLE + ROUND * (rock.at - REST) * DEG;
      const cy = GROUND - ROUND;
      if (p.on && Math.hypot(p.x - cx, p.y - cy) < 150) rock.speed += clamp(p.vx, -1600, 1600) * 0.5 * dt;
      // Every few seconds he tries to get up, and does not.
      if (t > next) {
        rock.speed += 150;
        next = t + 3.6;
      }
      pull(rock, REST, 26, 1.5, dt);
      rock.at = clamp(rock.at, -34, 62);
      const lean = (-90 + rock.at) * DEG;
      rider.setAttribute("transform", `translate(${n(cx)} ${n(cy)}) rotate(${n(-90 + rock.at)}) scale(0.3) translate(-324.94 -447.41)`);
      const hx = cx + Math.cos(lean) + 37.4 * Math.sin(lean);
      const hy = cy + Math.sin(lean) - 37.4 * Math.cos(lean);
      stars.forEach((star, index) => {
        const round = t * 3 + index * 2.09;
        star.setAttribute("transform", `translate(${n(hx + Math.cos(round) * 34)} ${n(hy - 38 + Math.sin(round) * 9)}) rotate(${n(t * 90)})`);
      });
      set(ow, { x: hx, y: hy - 66, opacity: clamp((Math.abs(rock.speed) - 40) / 80) });

      // The sword twangs when something passes it.
      if (p.on && Math.abs(p.x - SWORD) < 34 && p.y > 300 && p.y < GROUND) sway.speed += clamp(p.vx, -1800, 1800) * 3.5 * dt;
      pull(sway, 0, 190, 2.6, dt);
      sword.setAttribute("transform", blade(SWORD, GROUND + 26, -97 + clamp(sway.at, -28, 28), 0.46, 1, 0.3));

      // The horse looks at whatever moves, and at its rider when nothing does.
      const from = { x: 290 + 70, y: GROUND - 165 };
      const aim = p.on ? Math.atan2(p.y - from.y, p.x - from.x) / DEG : Math.atan2(cy - from.y, cx - from.x) / DEG;
      const off = ((((aim + 51 + 180) % 360) + 360) % 360) - 180;
      look = mix(look, clamp(off, -22, 34), toward(4, dt));
      nod(look);
      swish(9 * Math.sin(t * 1.7) + 5 * Math.sin(t * 4.3));
    },
  };
};

// ---- 4. The worm dozed off ------------------------------------------------------------
// It sleeps against its dash. Come near and it wakes, looks, says less each time, and goes
// back to sleep when it is left alone.
const worm: Scene = ({ svg, p }) => {
  digits(svg, "nf-ghost", 290, 300);
  floor(svg);
  const LINE = GROUND - 40;
  const TAIL = 770;
  S("path", { class: "nf-acc", d: MARK_A, transform: `translate(455 ${LINE}) rotate(51.3) scale(0.4988) translate(-124 -212.9)` }, svg);
  const body = S("path", { class: "nf-worm" }, svg);
  const lids = [0, 1].map(() => S("ellipse", { class: "nf-hole", rx: 11 }, svg));
  const glints = [0, 1].map(() => S("circle", { class: "nf-ink", r: 3 }, svg));
  const snores = [0, 1, 2].map(() => S("text", { class: "nf-num nf-mut", "font-size": 30 }, svg, "z"));
  const says = S("text", { class: "nf-num nf-yel", "font-size": 40, "text-anchor": "middle" }, svg, "?");
  const SAID = ["?", "what.", "no page here.", "go home."];
  let wake = 0;
  let awake = false;
  let left = 0;
  let times = 0;
  const jump: Spring = { at: 0, speed: 0 };

  return {
    tick(t, dt) {
      const head = TAIL - 187;
      const near = p.on && Math.hypot(p.x - head, p.y - (LINE - 30)) < 230;
      if (near) {
        if (!awake) {
          awake = true;
          says.textContent = SAID[Math.min(times++, SAID.length - 1)];
          jump.speed = 260;
        }
        left = 0;
      } else if (awake && (left += dt) > 1.5) awake = false;
      wake = mix(wake, awake ? 1 : 0, toward(awake ? 9 : 3, dt));
      pull(jump, 0, 120, 9, dt);

      const breath = Math.sin(t * 2.1);
      const pose = curl(TAIL, LINE - Math.max(0, jump.at), mix(0.045 + 0.035 * breath, 0.52, ease(wake)));
      body.setAttribute("d", pose.d);
      body.setAttribute("stroke-width", n(80 + 5 * breath * (1 - wake)));
      const blink = awake && t % 2.9 < 0.12;
      eyesOn(pose, p.on ? clamp((head - p.x) / 70, -4, 5) : 0, blink ? 0.1 : mix(0.1, 1, wake), lids, glints);
      set(says, { x: pose.head[0] - 6, y: pose.head[1] - 46, opacity: clamp(wake * 2 - 0.8) });
      snores.forEach((snore, index) => {
        const up = (t * 0.45 + index / 3) % 1;
        set(snore, { x: head - 30 - up * 50 + Math.sin(up * 6) * 8, y: LINE - 60 - up * 110, "font-size": 22 + up * 26, opacity: (1 - wake) * Math.sin(up * Math.PI) });
      });
    },
  };
};

// ---- 5. Take me with you --------------------------------------------------------------
// The mark has grown legs, and runs after the pointer wherever it goes: it wants out too.
const chase: Scene = ({ svg, p, button, where }) => {
  digits(svg, "nf-ghost", 300, 360);
  const dust = S("g", {}, svg);
  const who = S("g", {}, svg);
  const flip = S("g", {}, who);
  const legs = [0, 1].map(() => S("line", { class: "nf-leg" }, flip));
  const mark = S("g", { transform: "translate(-42 -119) scale(0.17)" }, flip);
  S("path", { class: "nf-acc", d: MARK_A }, mark);
  S("path", { class: "nf-ink", d: MARK_B }, mark);
  const eyes = [9, 20].map((x) => S("circle", { class: "nf-hole", cx: x, cy: -65, r: 4.2 }, flip));
  const bubble = S("g", {}, who);
  const plate = S("rect", { class: "nf-card", y: -176, height: 34, rx: 17 }, bubble);
  const said = S("text", { class: "nf-say", y: -153, "text-anchor": "middle" }, bubble, "");
  const LINES = { idle: "psst. over here.", run: "wait for me!", got: "take me with you!", yes: "yes! that one!", left: "hey! come back!" };
  let mood: keyof typeof LINES | "" = "";
  const at = { x: 500, y: 430, vx: 0, vy: 0 };
  const last = { x: 500, y: 430 };
  let face = 1;
  let stride = 0;
  let puff = 0;

  return {
    tick(t, dt) {
      let to = { x: 500, y: 430 };
      let now: keyof typeof LINES = "idle";
      const onButton = button.matches(":hover");
      if (onButton) {
        const spot = where(button);
        // On top of the button, like something waiting at a door.
        to = { x: spot.x, y: spot.y - 38 };
        now = "yes";
      } else if (p.on) {
        last.x = p.x;
        last.y = p.y;
        // Beside the pointer, on the side it came from, never under it.
        to = { x: p.x - face * 74, y: p.y + 52 };
        now = Math.hypot(at.x - to.x, at.y - to.y) > 70 ? "run" : "got";
      } else if (p.seen) {
        to = { x: last.x, y: last.y + 58 };
        now = "left";
      }
      const dx = to.x - at.x;
      const dy = to.y - at.y;
      const far = Math.hypot(dx, dy) || 1;
      const want = Math.min(640, far * 5);
      at.vx = mix(at.vx, (dx / far) * want, toward(6, dt));
      at.vy = mix(at.vy, (dy / far) * want, toward(6, dt));
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      const speed = Math.hypot(at.vx, at.vy);
      if (at.vx < -30) face = -1;
      else if (at.vx > 30) face = 1;
      stride += speed * dt * 0.085;
      const hop = speed < 60 && (now === "got" || now === "yes") ? -Math.abs(Math.sin(t * 9)) * 12 : 0;
      who.setAttribute("transform", `translate(${n(at.x)} ${n(at.y + hop)})`);
      flip.setAttribute("transform", `scale(${face} 1) rotate(${n(clamp(speed / 640) * 13)})`);
      legs.forEach((one, index) => {
        const swing = stride + index * Math.PI;
        const moving = clamp(speed / 200);
        set(one, { x1: index ? 10 : -8, y1: -18, x2: (index ? 10 : -8) + Math.sin(swing) * 11 * moving, y2: -Math.max(0, Math.cos(swing)) * 7 * moving });
      });
      // The eyes go to the pointer.
      const sees = p.on ? Math.atan2(p.y - (at.y - 65), (p.x - at.x) * face) : 0;
      eyes.forEach((eye, index) => set(eye, { cx: (index ? 20 : 9) + Math.cos(sees) * 1.6, cy: -65 + Math.sin(sees) * 1.6 }));

      if (now !== mood) {
        mood = now;
        said.textContent = LINES[now];
        const wide = said.getComputedTextLength() + 30;
        set(plate, { x: -wide / 2, width: wide });
      }
      if (speed > 260 && (puff += dt) > 0.07) {
        puff = 0;
        S("circle", { class: "nf-soft", cx: at.x - face * 14, cy: at.y, r: 6 }, dust);
      }
      for (const one of [...dust.children]) {
        const life = Number(one.getAttribute("data-life") ?? 0) + dt;
        if (life > 0.5) one.remove();
        else set(one, { "data-life": life, r: 6 + life * 22, opacity: 1 - life * 2 });
      }
    },
  };
};

// ---- 6. The page is avoiding you ------------------------------------------------------
// The three figures keep away from the pointer, and creep back when it has gone.
const shy: Scene = ({ svg, p }) => {
  floor(svg);
  const note = label(svg, 500, 58, "it can do this all day");
  const NOTES = ["it can do this all day", "honestly, it is quite fast", "the page is not under it either", "it can do this all day"];
  const REST = GROUND - 114;
  const all = [310, 500, 690].map((home, index) => {
    const group = S("g", {}, svg);
    S("text", { class: "nf-num nf-ink", "font-size": 280, "text-anchor": "middle", x: 0, y: 100 }, group, index === 1 ? "0" : "4");
    const lean = index === 1 ? 0 : 34;
    const whites = [-15, 15].map((dx) => S("circle", { class: "nf-white", cx: lean + dx, cy: -106, r: 13 }, group));
    const dots = [-15, 15].map((dx) => S("circle", { class: "nf-pupil", cx: lean + dx, cy: -106, r: 5.5 }, group));
    return { group, home, lean, whites, dots, x: home, y: REST, vx: 0, vy: 0 };
  });

  return {
    tick(t, dt) {
      note.textContent = NOTES[Math.floor(t / 6) % NOTES.length];
      all.forEach((one, index) => {
        const dx = one.x - p.x;
        const dy = one.y - p.y;
        const far = Math.hypot(dx, dy) || 1;
        let fx = (one.home - one.x) * 38 - one.vx * 5.5;
        let fy = (REST - one.y) * 38 - one.vy * 5.5;
        // They keep their distance from one another too: no hiding behind a neighbour.
        all.forEach((other, at) => {
          const gap = Math.abs(other.x - one.x);
          if (at !== index && gap < 178) fx += (at > index ? -1 : 1) * (178 - gap) * 90;
        });
        const close = p.on && far < 300;
        if (close) {
          const push = (1 - far / 300) ** 2 * 26000;
          // From a pointer overhead there is no going down: it gets out sideways instead.
          const side = Math.abs(dx) > 6 ? Math.sign(dx) : index - 1 || 1;
          fx += (dy > 0 ? side * Math.max(Math.abs(dx) / far, 0.8) : dx / far) * push;
          if (dy < 0) fy += (dy / far) * push;
        }
        one.vx += fx * dt;
        one.vy += fy * dt;
        one.x = clamp(one.x + one.vx * dt, 60, 940);
        one.y = one.y + one.vy * dt;
        // The ground is the ground.
        if (one.y > REST) {
          one.y = REST;
          one.vy = Math.min(one.vy, 0);
        }
        if (one.y < 120) one.y = 120;
        const shake = p.on && far < 160 ? Math.sin(t * 70) * 2.5 : 0;
        one.group.setAttribute("transform", `translate(${n(one.x + shake)} ${n(one.y)}) rotate(${n(clamp(one.vx * 0.03, -16, 16))})`);
        // They watch the pointer, wide-eyed when it is close.
        const ex = p.x - (one.x + one.lean);
        const ey = p.y - (one.y - 106);
        const reach = Math.hypot(ex, ey) || 1;
        const wide = close ? 15 : 13;
        one.whites.forEach((white) => set(white, { r: wide }));
        one.dots.forEach((dot, side) =>
          set(dot, { cx: one.lean + (side ? 15 : -15) + (p.on ? (ex / reach) * 6 : 0), cy: -106 + (p.on ? (ey / reach) * 6 : 0) }),
        );
      });
    },
  };
};

// ---- 7. Off the pitch -----------------------------------------------------------------
// The zero is a ball. The pointer kicks it; touches without letting it land are counted.
const ball: Scene = ({ svg, p }) => {
  floor(svg);
  for (const x of [310, 690]) S("text", { class: "nf-num nf-ink", x, y: GROUND - 14, "font-size": 280, "text-anchor": "middle" }, svg, "4");
  const score = label(svg, 500, 58, "kick the zero");
  const R = 84;
  const FOOT = 30;
  const one = S("g", {}, svg);
  S("circle", { class: "nf-ring", r: R - 22 }, one);
  S("circle", { class: "nf-acc", cx: R - 22, r: 9 }, one);
  const at = { x: 500, y: GROUND - R, vx: 0, vy: 0, turn: 0 };
  let ups = 0;
  let best = 0;
  let touching = false;
  let flying = false;

  return {
    tick(_t, dt) {
      at.vy += 2000 * dt;
      at.x += at.vx * dt;
      at.y += at.vy * dt;
      if (p.on) {
        const dx = at.x - p.x;
        const dy = at.y - p.y;
        const far = Math.hypot(dx, dy) || 1;
        if (far < R + FOOT) {
          const nx = dx / far;
          const ny = dy / far;
          at.x = p.x + nx * (R + FOOT);
          at.y = p.y + ny * (R + FOOT);
          const closing = (at.vx - clamp(p.vx, -2400, 2400)) * nx + (at.vy - clamp(p.vy, -2400, 2400)) * ny;
          if (closing < 0) {
            at.vx -= 1.7 * closing * nx;
            at.vy -= 1.7 * closing * ny;
          }
          if (!touching && at.vy < -160) best = Math.max(best, ++ups);
          touching = true;
        } else touching = false;
      }
      const fast = Math.hypot(at.vx, at.vy);
      if (fast > 2600) {
        at.vx *= 2600 / fast;
        at.vy *= 2600 / fast;
      }
      if (at.x < R) {
        at.x = R;
        at.vx = Math.abs(at.vx) * 0.7;
      }
      if (at.x > 1000 - R) {
        at.x = 1000 - R;
        at.vx = -Math.abs(at.vx) * 0.7;
      }
      if (at.y < -260) {
        at.y = -260;
        at.vy = Math.abs(at.vy) * 0.5;
      }
      if (at.y >= GROUND - R) {
        at.y = GROUND - R;
        at.vy = at.vy > 150 ? -at.vy * 0.62 : 0;
        at.vx *= 1 - Math.min(1, 2.2 * dt);
        // It landed: the count starts again.
        if (flying) ups = 0;
        flying = false;
      } else if (at.y < GROUND - R - 6) flying = true;
      at.turn += (at.vx / R) * dt;
      one.setAttribute("transform", `translate(${n(at.x)} ${n(at.y)}) rotate(${n(at.turn / DEG)})`);
      score.textContent = ups ? `keepy-ups ${ups} · best ${best}` : best ? `dropped it · best ${best}` : "kick the zero";
    },
  };
};

// ---- 8. Wrong floor -------------------------------------------------------------------
// A lift that stopped at 404. Its doors open for whoever stands in front of them, on a wall.
const lift: Scene = ({ svg, p, button }) => {
  floor(svg);
  const LEFT = 350;
  const TOP = 138;
  const WIDE = 300;
  const TALL = GROUND - TOP;
  const cut = name("clip");
  S("rect", { x: LEFT, y: TOP, width: WIDE, height: TALL }, S("clipPath", { id: cut }, svg));
  const shaft = S("g", { "clip-path": `url(#${cut})` }, svg);
  S("rect", { class: "nf-soft", x: LEFT, y: TOP, width: WIDE, height: TALL }, shaft);
  let bricks = "";
  for (let row = 0; row * 34 < TALL; row++) {
    bricks += `M${LEFT},${TOP + row * 34}h${WIDE}`;
    for (let x = LEFT + (row % 2 ? 38 : 0); x < LEFT + WIDE; x += 76) bricks += `M${x},${TOP + row * 34}v34`;
  }
  S("path", { class: "nf-stroke nf-thin", d: bricks }, shaft);
  const sheet = S("g", { transform: `rotate(-4 500 ${TOP + 150})` }, shaft);
  S("rect", { class: "nf-card", x: 404, y: TOP + 96, width: 192, height: 112, rx: 6 }, sheet);
  S("text", { class: "nf-num nf-ink", x: 500, y: TOP + 142, "font-size": 25, "text-anchor": "middle" }, sheet, "NOTHING ON");
  S("text", { class: "nf-num nf-ink", x: 500, y: TOP + 170, "font-size": 25, "text-anchor": "middle" }, sheet, "THIS FLOOR");
  label(sheet, 500, TOP + 194, "(we checked)");
  const doors = [0, 1].map((index) => {
    const door = S("g", {}, shaft);
    S("rect", { class: "nf-door", x: LEFT + index * (WIDE / 2), y: TOP, width: WIDE / 2, height: TALL }, door);
    S("rect", { class: "nf-stroke nf-thin", x: LEFT + index * (WIDE / 2) + 50, y: TOP + 50, width: 50, height: 110, rx: 6 }, door);
    return door;
  });
  S("path", { class: "nf-stroke nf-frame", d: `M${LEFT - 8},${GROUND}V${TOP - 8}H${LEFT + WIDE + 8}V${GROUND}` }, svg);
  S("rect", { class: "nf-box", x: 430, y: 52, width: 140, height: 56, rx: 12 }, svg);
  const floorNow = S("text", { class: "nf-num nf-acc", x: 500, y: 93, "font-size": 36, "text-anchor": "middle" }, svg, "404");
  S("rect", { class: "nf-box", x: 700, y: 262, width: 46, height: 92, rx: 12 }, svg);
  S("circle", { class: "nf-stroke nf-thin", cx: 723, cy: 290, r: 11 }, svg);
  const call = S("circle", { class: "nf-stroke nf-thin", cx: 723, cy: 326, r: 11 }, svg);
  const ding = label(svg, 500, 36, "ding.");
  let open = 0;
  let shown = 404;
  let rung = -9;

  return {
    tick(t, dt) {
      const home = button.matches(":hover");
      const inFront = p.on ? p.x > LEFT - 70 && p.x < LEFT + WIDE + 70 && p.y > TOP - 90 && p.y < GROUND + 30 : !p.seen && Math.sin(t * 0.9) > 0.2;
      const want = !home && inFront ? 1 : 0;
      if (want && open < 0.05) rung = t;
      open = mix(open, want, toward(5, dt));
      doors.forEach((door, index) => door.setAttribute("transform", `translate(${n((index ? 1 : -1) * ease(open) * (WIDE / 2 - 12))} 0)`));
      // On the way home the floors count down to the ground.
      shown = mix(shown, home ? 0 : 404, toward(home ? 3.5 : 8, dt));
      floorNow.textContent = Math.round(shown) < 1 ? "G" : String(Math.round(shown));
      call.setAttribute("class", home ? "nf-acc" : "nf-stroke nf-thin");
      set(ding, { opacity: clamp(1.4 - (t - rung)) });
    },
  };
};

// ---- 9. The empty artboard ------------------------------------------------------------
// A designer's canvas with nothing on it. The guides follow the pointer, a drag selects
// nothing, and every click leaves another comment.
const artboard: Scene = ({ svg, p }) => {
  const dots = name("dots");
  S("circle", { class: "nf-dot", cx: 2, cy: 2, r: 1.4 }, S("pattern", { id: dots, width: 25, height: 25, patternUnits: "userSpaceOnUse" }, S("defs", {}, svg)));
  S("rect", { x: -500, y: -300, width: 2000, height: 1160, fill: `url(#${dots})` }, svg);
  const BOARD = { x: 230, y: 96, w: 540, h: 350 };
  label(svg, BOARD.x, BOARD.y - 14, "Page 404 · 0 layers", "start");
  S("rect", { class: "nf-board", x: BOARD.x, y: BOARD.y, width: BOARD.w, height: BOARD.h }, svg);
  S("path", { class: "nf-stroke nf-thin nf-dash", d: `M${BOARD.x},${BOARD.y}l${BOARD.w},${BOARD.h}M${BOARD.x + BOARD.w},${BOARD.y}l${-BOARD.w},${BOARD.h}` }, svg);
  S("text", { class: "nf-num nf-ghost", x: 500, y: BOARD.y + BOARD.h / 2 + 56, "font-size": 160, "text-anchor": "middle" }, svg, "404");
  const guides = [S("line", { class: "nf-guide" }, svg), S("line", { class: "nf-guide" }, svg)];
  const marquee = S("rect", { class: "nf-marquee", opacity: 0 }, svg);
  const picked = label(svg, 0, 0, "0 selected", "start");
  const pins = S("g", {}, svg);
  const tag = S("g", {}, svg);
  const tagBack = S("rect", { class: "nf-acc", height: 24, rx: 6 }, tag);
  const tagText = S("text", { class: "nf-tag", x: 9, y: 17 }, tag, "");
  const LINES = [
    "Can we make the 404 bigger?",
    "Make it pop.",
    "I liked version 1.",
    "Is this final_final_v7?",
    "My nephew could find this page.",
    "Love it. Change everything.",
  ];
  let count = 0;
  const pin = (x: number, y: number, who: string, text: string) => {
    const one = S("g", { transform: `translate(${n(x)} ${n(y)})` }, pins);
    const back = S("rect", { class: "nf-card", y: -18, height: 36, rx: 18 }, one);
    const words = S("text", { class: "nf-say", y: 5 }, one, text);
    S("circle", { class: "nf-acc", r: 14 }, one);
    S("text", { class: "nf-tag", y: 5, "text-anchor": "middle" }, one, who);
    const wide = words.getComputedTextLength() + 34;
    // Near the right edge the comment opens to the left.
    const side = x + wide + 30 > 990 ? -1 : 1;
    set(back, { x: side > 0 ? 10 : -10 - wide, width: wide });
    set(words, { x: side > 0 ? 28 : -wide + 6 });
    while (pins.children.length > 5) pins.firstElementChild?.remove();
  };
  pin(690, 160, "F", "I swear it was here yesterday.");
  let from: { x: number; y: number } | null = null;

  return {
    down() {
      from = { x: p.x, y: p.y };
    },
    up() {
      if (from && Math.hypot(p.x - from.x, p.y - from.y) < 8) pin(p.x, p.y, String(count + 1), LINES[count++ % LINES.length]);
      from = null;
    },
    tick() {
      const shows = p.on ? 1 : 0;
      set(guides[0], { x1: p.x, y1: -300, x2: p.x, y2: 860, opacity: shows });
      set(guides[1], { x1: -500, y1: p.y, x2: 1500, y2: p.y, opacity: shows });
      tagText.textContent = `X ${Math.round(p.x)}  Y ${Math.round(p.y)}`;
      set(tagBack, { width: tagText.getComputedTextLength() + 18 });
      set(tag, { transform: `translate(${n(p.x + 14)} ${n(p.y + 16)})`, opacity: shows });
      const dragged = from && p.down && Math.hypot(p.x - from.x, p.y - from.y) >= 8 ? from : null;
      set(marquee, { opacity: dragged ? 1 : 0 });
      set(picked, { opacity: dragged ? 1 : 0 });
      if (dragged) {
        set(marquee, { x: Math.min(dragged.x, p.x), y: Math.min(dragged.y, p.y), width: Math.abs(p.x - dragged.x), height: Math.abs(p.y - dragged.y) });
        set(picked, { x: Math.min(dragged.x, p.x), y: Math.min(dragged.y, p.y) - 10 });
      }
    },
  };
};

// ---- 10. Gone for tea -----------------------------------------------------------------
// The page left a sign on a nail and went for tea. The sign swings when the pointer brushes
// it, and it keeps count of how long "five minutes" has been.
const tea: Scene = ({ svg, p }) => {
  floor(svg);
  label(svg, 930, 80, "room 404", "end");
  const NAIL = { x: 500, y: 62 };
  const sign = S("g", {}, svg);
  S("path", { class: "nf-stroke", d: `M${NAIL.x},${NAIL.y}L${NAIL.x - 130},166M${NAIL.x},${NAIL.y}L${NAIL.x + 130},166` }, sign);
  S("rect", { class: "nf-card", x: NAIL.x - 200, y: 166, width: 400, height: 170, rx: 18 }, sign);
  S("text", { class: "nf-num nf-ink", x: NAIL.x, y: 252, "font-size": 50, "text-anchor": "middle" }, sign, "BACK IN 5 MIN");
  const gone = label(sign, NAIL.x, 300, "");
  S("circle", { class: "nf-ink", cx: NAIL.x, cy: NAIL.y, r: 6 }, svg);
  const swing: Spring = { at: 7, speed: 0 };

  const GLASS = 800;
  const cup = S("g", { transform: `translate(${GLASS} ${GROUND})` }, svg);
  S("path", { class: "nf-tea", d: "M-31,-70L31,-70L26,-4L-26,-4Z" }, cup);
  S("path", { class: "nf-stroke", d: "M-34,-98L34,-98L26,-2L-26,-2Z" }, cup);
  S("path", { class: "nf-stroke", d: "M-50,0L50,0" }, cup);
  const steam = [0, 1, 2].map(() => S("path", { class: "nf-stroke nf-thin nf-steam" }, cup));
  let bend = 0;

  return {
    tick(t, dt) {
      if (p.on && Math.abs(p.x - NAIL.x) < 240 && p.y > 130 && p.y < 370) swing.speed += clamp(p.vx, -2200, 2200) * 0.3 * dt;
      pull(swing, 0, 13, 0.75, dt);
      swing.at = clamp(swing.at, -48, 48);
      sign.setAttribute("transform", `rotate(${n(swing.at)} ${NAIL.x} ${NAIL.y})`);
      const since = 300 + Math.floor(t);
      gone.textContent = `the page · gone ${String(Math.floor(since / 60)).padStart(2, "0")}:${String(since % 60).padStart(2, "0")}`;
      // The steam leans away from whatever comes near.
      const dx = GLASS - p.x;
      const wants = p.on && Math.abs(dx) < 170 && p.y > 200 ? Math.sign(dx || 1) * (170 - Math.abs(dx)) * 0.35 : 0;
      bend = mix(bend, wants, toward(5, dt));
      steam.forEach((curlOf, index) => {
        const x = -16 + index * 16;
        const wave = 8 * Math.sin(t * 2 + index * 1.7);
        curlOf.setAttribute("d", `M${x},-108C${n(x + wave)},-128 ${n(x - wave + bend * 0.5)},-148 ${n(x + bend)},-174`);
      });
    },
  };
};

// ---- 11. Catch the worm ---------------------------------------------------------------
// The worm is afraid of the pointer and runs from it, anywhere on the
// page, and is never caught: whatever the pointer does, the worm is faster.
const flee: Scene = ({ svg, p }) => {
  digits(svg, "nf-ghost", 290, 330);
  const body = S("path", { class: "nf-worm nf-runner" }, svg);
  const whites = [0, 1].map(() => S("circle", { class: "nf-white", r: 11 }, svg));
  const dots = [0, 1].map(() => S("circle", { class: "nf-pupil", r: 5 }, svg));
  const drops = [0, 1].map(() => S("path", { class: "nf-acc", d: "M0,-9C5,-2 6,2 6,5A6,6 0 1,1 -6,5C-6,2 -5,-2 0,-9Z" }, svg));
  const says = S("text", { class: "nf-num nf-yel", "font-size": 34, "text-anchor": "middle" }, svg, "");
  const SAID = ["nope.", "too slow.", "not today.", "almost. (no.)", "404: worm not found.", "try the button."];
  // Where it may go: a little past the scene on every side, so it can leave the picture and come back.
  const EDGE = { left: -60, right: 1060, top: -120, bottom: 600 };
  const COUNT = 16;
  const GAP = 15;
  const spine = Array.from({ length: COUNT }, (_, index) => ({ x: 640 + index * GAP, y: 250 }));
  const head = spine[0];
  let heading = Math.PI;
  let speed = 0;
  let turn = 0;
  let wander = 0;
  let scare = 0;
  let spoke = -9;
  let line = 0;
  let wasNear = false;

  return {
    tick(t, dt) {
      const dx = head.x - p.x;
      const dy = head.y - p.y;
      const far = Math.hypot(dx, dy) || 1;
      const near = p.on && far < 340;
      scare = mix(scare, near ? 1 : 0, toward(near ? 14 : 2.5, dt));

      // Where it wants to go: away from the pointer, and never into a corner. Near a wall the
      // way out is along it or back across the page, whichever is further from the pointer.
      let want = heading;
      if (near) {
        let ax = dx / far;
        let ay = dy / far;
        const room = 190;
        if (head.x < EDGE.left + room) ax += ((EDGE.left + room - head.x) / room) * 1.8;
        if (head.x > EDGE.right - room) ax -= ((head.x - (EDGE.right - room)) / room) * 1.8;
        if (head.y < EDGE.top + room) ay += ((EDGE.top + room - head.y) / room) * 1.8;
        if (head.y > EDGE.bottom - room) ay -= ((head.y - (EDGE.bottom - room)) / room) * 1.8;
        // Pinned between the pointer and a wall, it slips past sideways.
        if (Math.hypot(ax, ay) < 0.45) {
          const side = (500 - head.x) * -dy + (250 - head.y) * dx > 0 ? 1 : -1;
          ax = (-dy / far) * side;
          ay = (dx / far) * side;
        }
        want = Math.atan2(ay, ax) + Math.sin(t * 9) * 0.35;
      } else {
        // Left alone it wanders, and turns back towards the middle when it strays.
        if ((wander -= dt) < 0) {
          wander = 0.5 + Math.random() * 1.4;
          turn = (Math.random() - 0.5) * 2.4;
        }
        want = heading + turn * dt * 2;
        if (head.x < 120 || head.x > 880 || head.y < 60 || head.y > 420) want = Math.atan2(250 - head.y, 500 - head.x);
      }
      const off = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
      heading += off * toward(near ? 16 : 3, dt);

      // Always faster than what is after it: the closer and the quicker the pointer, the quicker the worm.
      const chased = Math.hypot(p.vx, p.vy);
      const top = near ? Math.max(520, chased * 1.35 + 260) * (0.55 + 0.45 * (1 - far / 340)) + 260 : 70 + 40 * Math.sin(t * 1.3);
      speed = mix(speed, Math.min(top, 3400), toward(near ? 12 : 3, dt));
      head.x = clamp(head.x + Math.cos(heading) * speed * dt, EDGE.left, EDGE.right);
      head.y = clamp(head.y + Math.sin(heading) * speed * dt, EDGE.top, EDGE.bottom);
      // The last resort, if a pointer ever lands right on it: it is simply somewhere else.
      if (p.on && far < 34) {
        head.x = clamp(p.x + (p.x > 500 ? -1 : 1) * 380, 80, 920);
        head.y = clamp(p.y + (p.y > 250 ? -1 : 1) * 200, 40, 430);
        for (const link of spine) {
          link.x = head.x;
          link.y = head.y;
        }
      }

      // The body follows the head, each link a fixed step behind the one before, and wriggles.
      for (let i = 1; i < COUNT; i++) {
        const before = spine[i - 1];
        const link = spine[i];
        const lx = link.x - before.x;
        const ly = link.y - before.y;
        const long = Math.hypot(lx, ly) || 1;
        link.x = before.x + (lx / long) * GAP;
        link.y = before.y + (ly / long) * GAP;
      }
      const wave = (index: number) => Math.sin(t * (6 + speed * 0.012) - index * 0.7) * Math.min(7, 2 + speed * 0.01) * Math.min(1, index / 3);
      let d = "";
      spine.forEach((link, index) => {
        const next = spine[Math.min(index + 1, COUNT - 1)];
        const prev = spine[Math.max(index - 1, 0)];
        const tx = next.x - prev.x;
        const ty = next.y - prev.y;
        const long = Math.hypot(tx, ty) || 1;
        const w = wave(index);
        d += `${index ? "L" : "M"}${n(link.x - (ty / long) * w)},${n(link.y + (tx / long) * w)}`;
      });
      body.setAttribute("d", d);

      // Its eyes are on the pointer, and wide when it is close.
      const fx = Math.cos(heading);
      const fy = Math.sin(heading);
      const look = p.on ? Math.atan2(p.y - head.y, p.x - head.x) : heading;
      [-1, 1].forEach((side, index) => {
        const ex = head.x + fx * 3 - fy * side * 11;
        const ey = head.y + fy * 3 + fx * side * 11;
        set(whites[index], { cx: ex, cy: ey, r: 10 + 3 * scare });
        set(dots[index], { cx: ex + Math.cos(look) * 4, cy: ey + Math.sin(look) * 4, r: 5 - 1.5 * scare });
      });
      drops.forEach((drop, index) => {
        const life = (t * 2.2 + index * 0.5) % 1;
        const side = index ? 1 : -1;
        set(drop, {
          transform: `translate(${n(head.x - fx * 18 - fy * side * (26 + life * 22))} ${n(head.y - fy * 18 + fx * side * (26 + life * 22) - 16)}) scale(${n(0.7 + life * 0.5)})`,
          opacity: scare * (1 - life),
        });
      });

      // After each narrow escape it has something to say.
      if (wasNear && !near && t - spoke > 1.6) {
        spoke = t;
        says.textContent = SAID[line++ % SAID.length];
      }
      wasNear = near;
      set(says, { x: clamp(head.x, 150, 850), y: clamp(head.y - 44, 40, 520), opacity: clamp(2.2 - (t - spoke)) * (near ? 0 : 1) });
    },
  };
};

// ---- 12. Stuck in the machine ----------------------------------------------------------
// A vending machine with the page caught behind its glass. It leans towards the pointer; a
// click shakes it. The page slips a little with every shake, and on the third the machine
// winds it back up and drops a can of 404 instead. It never gives the page.
const GIVEN = ["that is not the page.", "a 404. the machine’s favourite.", "still not it.", "you could open a shop.", "it kept your coin, too.", "the page is laughing."];
const vending: Scene = ({ svg, p }) => {
  floor(svg);
  const LEFT = 320;
  const TOP = 58;
  const WIDE = 360;
  const BASE = GROUND - 12;
  /** The machine's own lettering is small. */
  const small = (text: SVGTextElement) => {
    text.style.fontSize = "11px";
    return text;
  };
  const says = S("text", { class: "nf-say", x: 500, y: 36, "text-anchor": "middle", opacity: 0 }, svg, "");
  const machine = S("g", {}, svg);
  for (const x of [LEFT + 26, LEFT + WIDE - 62]) S("rect", { class: "nf-ink", x, y: BASE - 2, width: 36, height: 14, rx: 3 }, machine);
  S("rect", { class: "nf-box", x: LEFT, y: TOP, width: WIDE, height: BASE - TOP, rx: 18 }, machine);
  // Behind the glass: three shelves, a coil and a can in every place but one.
  const GLASS = { x: LEFT + 20, y: TOP + 22, w: 244, h: 282 };
  S("rect", { class: "nf-soft", x: GLASS.x, y: GLASS.y, width: GLASS.w, height: GLASS.h, rx: 10 }, machine);
  const SHELF = [GLASS.y + 88, GLASS.y + 180, GLASS.y + 272];
  const SLOT = [0, 1, 2, 3].map((index) => GLASS.x + 35 + index * 58);
  const FILL = ["nf-acc", "nf-yel", "nf-red", "nf-blue"];
  interface Can {
    el: SVGGElement;
    x: number;
    y: number;
  }
  const cans: Can[] = [];
  SHELF.forEach((y, row) => {
    S("path", { class: "nf-stroke nf-thin", d: `M${GLASS.x + 6},${y}H${GLASS.x + GLASS.w - 6}` }, machine);
    SLOT.forEach((x, col) => {
      S("path", { class: "nf-stroke nf-thin", d: `M${x - 22},${y - 5}q5.5,-11 11,0t11,0t11,0t11,0` }, machine);
      if (row === 1 && col === 1) return;
      const el = S("g", {}, machine);
      S("rect", { class: FILL[(row * 3 + col) % FILL.length], x: -16, y: -50, width: 32, height: 48, rx: 7 }, el);
      S("rect", { class: "nf-hole", x: -16, y: -34, width: 32, height: 13, opacity: 0.85 }, el);
      S("text", { class: "nf-num nf-ink", x: 0, y: -23.5, "font-size": 11, "text-anchor": "middle" }, el, "404");
      el.setAttribute("transform", `translate(${x} ${y})`);
      cans.push({ el, x, y });
    });
  });
  // The page, caught by a corner on the middle shelf.
  const HOOK = { x: SLOT[1] + 6, y: SHELF[1] - 76 };
  const sheet = S("g", {}, machine);
  S("path", { class: "nf-white", d: "M-27,0H16L27,11V74H-27Z" }, sheet);
  S("path", { class: "nf-rule", d: "M16,0V11H27M-17,28H17M-17,40H17M-17,52H6" }, sheet);
  S("rect", { class: "nf-acc", x: -17, y: 12, width: 20, height: 7, rx: 2 }, sheet);
  small(label(machine, SLOT[1], SHELF[1] + 16, "your page"));
  // The glass itself, with the light on it.
  S("rect", { class: "nf-stroke", x: GLASS.x, y: GLASS.y, width: GLASS.w, height: GLASS.h, rx: 10 }, machine);
  S("path", { class: "nf-stroke nf-thin", d: `M${GLASS.x + 26},${GLASS.y + 62}l44,-44M${GLASS.x + 30},${GLASS.y + 92}l76,-76` }, machine);
  // Where things come out.
  const TRAY = { x: GLASS.x, y: BASE - 76, w: GLASS.w, h: 56 };
  S("rect", { class: "nf-hole", x: TRAY.x, y: TRAY.y, width: TRAY.w, height: TRAY.h, rx: 10 }, machine);
  const out = S("g", {}, machine);
  S("rect", { class: "nf-stroke", x: TRAY.x, y: TRAY.y, width: TRAY.w, height: TRAY.h, rx: 10 }, machine);
  small(label(machine, TRAY.x + TRAY.w / 2, TRAY.y - 8, "push"));
  // The side panel: what it says, the coin slot, the keys.
  const SIDE = GLASS.x + GLASS.w + 16;
  S("rect", { class: "nf-hole", x: SIDE, y: GLASS.y, width: 64, height: 40, rx: 8 }, machine);
  const screen = S("text", { class: "nf-num nf-acc", x: SIDE + 32, y: GLASS.y + 27, "font-size": 19, "text-anchor": "middle" }, machine, "E4");
  S("rect", { class: "nf-stroke nf-thin", x: SIDE + 22, y: GLASS.y + 58, width: 20, height: 34, rx: 4 }, machine);
  S("path", { class: "nf-stroke", d: `M${SIDE + 32},${GLASS.y + 66}v18` }, machine);
  for (let key = 0; key < 9; key++) S("rect", { class: "nf-dot", x: SIDE + 4 + (key % 3) * 20, y: GLASS.y + 108 + Math.floor(key / 3) * 20, width: 16, height: 16, rx: 4 }, machine);
  small(label(machine, SIDE + 32, GLASS.y + 196, "page"));
  small(label(machine, SIDE + 32, GLASS.y + 212, "free"));
  const tilt = S("g", {}, machine);
  small(label(tilt, SIDE + 32, TRAY.y + 26, "do not"));
  small(label(tilt, SIDE + 32, TRAY.y + 42, "shake"));

  const lean: Spring = { at: 0, speed: 0 };
  const swing: Spring = { at: 0, speed: 0 };
  /** How far the page has slipped: 0, 1, 2, and at 3 it is wound back. */
  let slip = 0;
  let hangs = 0;
  let shakes = 0;
  let given = 0;
  let spoke = -9;
  let shows = "E4";
  let until = 0;
  let now = 0;
  let idle = 2;
  const falling: { can: Can; k: number; to: { x: number; y: number }; turn: number }[] = [];

  const shake = () => {
    const side = p.on ? Math.sign(p.x - 500) || 1 : shakes % 2 ? 1 : -1;
    lean.speed += side * 95;
    swing.speed += side * -260;
    shakes += 1;
    slip += 1;
    spoke = now;
    until = now + 0.9;
    shows = "TILT";
    if (slip < 3) {
      says.textContent = slip === 1 ? "it moved. a bit." : "nearly…";
      return;
    }
    // The third shake: the coil turns the wrong way, and something else falls.
    slip = 0;
    const can = cans.pop();
    if (!can) {
      says.textContent = "sold out. of everything but the page.";
      shows = "0";
      until = now + 9e9;
      return;
    }
    says.textContent = GIVEN[given % GIVEN.length];
    falling.push({ can, k: 0, to: { x: TRAY.x + 32 + (given % 4) * 52 + (Math.floor(given / 4) % 2) * 26, y: TRAY.y + TRAY.h + 3 }, turn: given % 2 ? 90 : -90 });
    given += 1;
    shows = `×${given}`;
    until = now + 9e9;
  };

  return {
    down() {
      shake();
    },
    tick(t, dt) {
      now = t;
      // Nobody here yet: it rattles by itself now and then, to show that it can.
      if (!p.seen) {
        idle -= dt;
        if (idle <= 0) {
          idle = 2.6;
          lean.speed += (shakes % 2 ? 1 : -1) * 60;
          swing.speed += 200;
          shakes += 1;
        }
      }
      const wants = p.on ? clamp((p.x - 500) / 420, -1, 1) * 3.2 : 0;
      pull(lean, wants, 60, 7, dt);
      lean.at = clamp(lean.at, -7, 7);
      machine.setAttribute("transform", `rotate(${n(lean.at)} 500 ${GROUND})`);
      // The page hangs from its corner, and swings with every knock. A pointer rushing past the glass stirs it too.
      if (p.on && p.x > GLASS.x && p.x < GLASS.x + GLASS.w && p.y > GLASS.y && p.y < GLASS.y + GLASS.h) swing.speed += clamp(p.vx, -1800, 1800) * 0.12 * dt;
      pull(swing, -lean.at * 2.5, 38, 2.2, dt);
      swing.at = clamp(swing.at, -40, 40);
      hangs = mix(hangs, slip, toward(slip ? 9 : 3.5, dt));
      sheet.setAttribute("transform", `translate(${n(HOOK.x + hangs * 3)} ${n(HOOK.y + hangs * 15)}) rotate(${n(16 + hangs * 7 + swing.at)} 21 5)`);
      for (const drop of falling) {
        if (drop.k >= 1) continue;
        drop.k = Math.min(1, drop.k + dt * 1.9);
        const k = drop.k * drop.k;
        if (drop.k >= 1) out.append(drop.can.el);
        drop.can.el.setAttribute("transform", `translate(${n(mix(drop.can.x, drop.to.x, ease(drop.k)))} ${n(mix(drop.can.y, drop.to.y, k))}) rotate(${n(drop.turn * ease(drop.k))} 0 -25)`);
      }
      if (t > until) shows = "E4";
      screen.textContent = shows;
      tilt.setAttribute("opacity", n(shows === "TILT" ? 0.4 + 0.6 * Math.abs(Math.sin(t * 16)) : 1));
      set(says, { opacity: clamp(2.6 - (t - spoke)) });
    },
  };
};

export const SCENES: Record<NotFoundId, Scene> = { unplugged, blackout, knight, worm, flee, chase, shy, ball, lift, artboard, tea, vending };
