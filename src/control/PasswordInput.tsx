import { useCallback, useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { s } from "./strings";
import css from "./PasswordInput.module.css";

const t = s.login;

/** How far the two lids bow from the middle line. Wide open they draw a full ring, like the site's pointer. */
const LIDS = {
  shut: { up: 6, low: 6 },
  // Pressed tight, for the moment a letter is typed.
  tight: { up: 2.5, low: 2.5 },
  peek: { up: -1.5, low: 8 },
  open: { up: -14.67, low: 14.67 },
};
type Lids = keyof typeof LIDS;

const SWEEP = 520; // ms for the light to cross the field
const NEAR = 150; // px round the eye where it starts to peek
const LOOK = 5; // how far the pupil travels in the open eye

const lidPath = (up: number, low: number) => `M9 20C9 ${20 + up} 31 ${20 + up} 31 20C31 ${20 + low} 9 ${20 + low} 9 20Z`;
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);

/**
 * A password field with an eye of its own, made of the site pointer's ring and dot. Shut, it
 * peeks when the pointer comes near and squeezes tighter with every letter typed. Pressed, it
 * opens and throws a light across the field that turns the dots into letters; pressed again
 * it takes them back. It shakes its head at a wrong password, and always shuts on sending.
 */
export default function PasswordInput({ value, ...input }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "value"> & { value: string }) {
  const [shown, setShown] = useState(false);
  // While the light crosses, two copies of the text lie over the field: its dots and its letters.
  const [sweep, setSweep] = useState<{ text: string; scroll: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const eye = useRef<HTMLButtonElement>(null);
  const lids = useRef<SVGPathElement>(null);
  const mask = useRef<SVGPathElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  const live = useRef({
    shown: false,
    lids: "shut" as Lids,
    up: LIDS.shut.up,
    low: LIDS.shut.low,
    x: 0,
    y: 0,
    toX: 0,
    toY: 0,
    typed: 0,
    from: 0,
    sweeping: false,
    frame: 0,
    last: 0,
  });

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Draws until everything has come to rest, then stops. */
  const wake = useCallback(() => {
    const now = live.current;
    if (now.frame) return;
    now.last = performance.now();
    const draw = (time: number) => {
      const pull = still() ? 1 : 1 - Math.exp(-(time - now.last) / 45);
      now.last = time;
      const goal = LIDS[now.lids];
      let left = 0;
      const step = (key: "up" | "low" | "x" | "y", to: number) => {
        now[key] += (to - now[key]) * pull;
        if (Math.abs(to - now[key]) < 0.02) now[key] = to;
        else left++;
      };
      step("up", goal.up);
      step("low", goal.low);
      step("x", now.toX);
      step("y", now.toY);
      const d = lidPath(now.up, now.low);
      lids.current?.setAttribute("d", d);
      mask.current?.setAttribute("d", d);
      pupil.current?.setAttribute("transform", `translate(${now.x} ${now.y})`);
      if (now.sweeping) {
        const part = Math.min(1, (time - now.from) / SWEEP);
        const lit = now.shown ? ease(part) : 1 - ease(part);
        box.current?.style.setProperty("--lit", `${lit * 100}%`);
        if (part === 1) {
          now.sweeping = false;
          setSweep(null);
        } else left++;
      }
      now.frame = left ? requestAnimationFrame(draw) : 0;
    };
    now.frame = requestAnimationFrame(draw);
  }, []);

  const set = useCallback(
    (next: Lids) => {
      live.current.lids = next;
      wake();
    },
    [wake],
  );

  const toggle = () => {
    const now = live.current;
    const node = field.current;
    const next = !now.shown;
    now.shown = next;
    now.toX = now.toY = 0;
    // Read from the field itself: a password the browser filled in may not have been told to React.
    if (node?.value && !still()) {
      now.from = performance.now();
      now.sweeping = true;
      box.current?.style.setProperty("--lit", next ? "0%" : "100%");
      setSweep({ text: node.value, scroll: node.scrollLeft });
    }
    const at = node && document.activeElement === node ? ([node.selectionStart, node.selectionEnd] as const) : null;
    setShown(next);
    set(next ? "open" : "shut");
    if (at) requestAnimationFrame(() => node?.setSelectionRange(...at));
  };

  /** Hidden at once, with no show: the form is going off. */
  const hide = useCallback(() => {
    const now = live.current;
    now.shown = now.sweeping = false;
    now.toX = now.toY = 0;
    setSweep(null);
    setShown(false);
    set("shut");
  }, [set]);

  useEffect(() => {
    const form = field.current?.form;
    form?.addEventListener("submit", hide);
    return () => form?.removeEventListener("submit", hide);
  }, [hide]);

  // The eye follows the pointer: always when open, from under its lid when only peeking.
  useEffect(() => {
    if (still()) return;
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !eye.current) return;
      const now = live.current;
      const at = eye.current.getBoundingClientRect();
      const dx = event.clientX - at.left - at.width / 2;
      const dy = event.clientY - at.top - at.height / 2;
      const far = Math.hypot(dx, dy);
      const reach = Math.min(1, far / 90) / (far || 1);
      const peeking = !now.shown && far < NEAR && performance.now() - now.typed > 900;
      if (!now.shown && !peeking && now.lids === "shut") return;
      now.toX = dx * reach * LOOK;
      now.toY = now.shown ? dy * reach * LOOK : 1.5;
      if (!now.shown) now.lids = peeking ? "peek" : "shut";
      wake();
    };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [wake]);

  // Open, it blinks now and then.
  useEffect(() => {
    if (!shown || still()) return;
    let timer = 0;
    const blink = () => {
      set("shut");
      timer = window.setTimeout(() => {
        set("open");
        timer = window.setTimeout(blink, 2600 + Math.random() * 3200);
      }, 130);
    };
    timer = window.setTimeout(blink, 2400);
    return () => window.clearTimeout(timer);
  }, [shown, set]);

  // Every letter typed makes it squeeze, as if to say it is not looking.
  const squeeze = useRef(0);
  useEffect(() => () => window.clearTimeout(squeeze.current), []);
  const typing = () => {
    const now = live.current;
    if (now.sweeping) {
      // The copies would show the old text.
      now.sweeping = false;
      setSweep(null);
    }
    if (now.shown) return;
    now.typed = performance.now();
    set("tight");
    window.clearTimeout(squeeze.current);
    squeeze.current = window.setTimeout(() => {
      if (!live.current.shown) set("shut");
    }, 110);
  };

  useEffect(
    () => () => {
      cancelAnimationFrame(live.current.frame);
      live.current.frame = 0;
    },
    [],
  );

  const wrong = input["aria-invalid"] === true || input["aria-invalid"] === "true";
  const copy = (kind: string) => (
    <input
      key={kind}
      ref={(node) => {
        if (node && sweep) node.scrollLeft = sweep.scroll;
      }}
      type="text"
      value={sweep?.text ?? ""}
      readOnly
      tabIndex={-1}
      autoComplete="off"
      data-1p-ignore
      data-lpignore="true"
      className={`control-input ${css.copy} ${kind}`}
    />
  );

  return (
    <div ref={box} className={css.box} data-sweep={sweep ? "" : undefined}>
      <input
        {...input}
        ref={field}
        type={shown ? "text" : "password"}
        value={value}
        onChange={(event) => {
          typing();
          input.onChange?.(event);
        }}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`control-input ${css.field}`}
      />
      {sweep && (
        <div aria-hidden className={css.show}>
          {copy(css.dots)}
          {copy(css.letters)}
          <span className={css.beam} />
        </div>
      )}
      <button
        ref={eye}
        type="button"
        // The field keeps its focus and its caret.
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggle}
        aria-label={shown ? t.hidePassword : t.showPassword}
        data-open={shown ? "" : undefined}
        className={css.eye}
      >
        <svg viewBox="0 0 40 40" fill="none" aria-hidden data-wrong={wrong ? "" : undefined}>
          <clipPath id={`${input.id}-lids`}>
            <path ref={mask} d={lidPath(LIDS.shut.up, LIDS.shut.low)} />
          </clipPath>
          <g clipPath={`url(#${CSS.escape(`${input.id}-lids`)})`}>
            <circle ref={pupil} cx="20" cy="20" r="4" className={css.pupil} />
          </g>
          <path ref={lids} d={lidPath(LIDS.shut.up, LIDS.shut.low)} className={css.lids} />
        </svg>
      </button>
    </div>
  );
}
