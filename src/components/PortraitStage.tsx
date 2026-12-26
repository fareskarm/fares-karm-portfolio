/**
 * His portrait the way the share card shows it: a cut-out standing on the bottom edge,
 * with rings opening behind it. It fills its parent, which has to be positioned and to
 * clip what runs over. `side` is where the portrait stands; `size` is its height.
 */
export default function PortraitStage({
  src,
  side = "right",
  size = "h-[78%]",
  className = "",
}: {
  src: string;
  /**
   * "right" keeps it against the right edge. The others name where its middle line falls:
   * "center" on the parent's, "middle" a little left of it (for a page with a card on its
   * right), "left" a quarter of the way in (the same page, narrower).
   */
  side?: "right" | "center" | "middle" | "left";
  size?: string;
  className?: string;
}) {
  const centre = { right: 70, center: 50, middle: 47, left: 25 }[side];
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff">
        {[14, 22, 30, 38, 46, 54].map((radius, index) => (
          <circle
            key={radius}
            cx={centre}
            cy="60"
            r={radius}
            strokeOpacity={0.2 - index * 0.03}
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <img
        src={src}
        alt=""
        className={`absolute bottom-0 w-auto max-w-none drop-shadow-[0_24px_40px_rgba(5,8,15,0.45)] ${size} ${
          side === "right" ? "right-[3%]" : "-translate-x-1/2"
        }`}
        style={side === "right" ? undefined : { left: `${centre}%` }}
      />
    </div>
  );
}
