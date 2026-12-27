import type { ComponentProps } from "react";
import { lightSet } from "@/lib/picture";

/**
 * An <img> that offers the picture's lighter copies first (lib/picture.ts). `sizes` says how
 * wide it is shown, so a small screen takes a small copy. The wrapper takes no part in the layout.
 */
export default function Picture({ sizes, ...img }: ComponentProps<"img"> & { src: string }) {
  const set = lightSet(img.src);
  if (!set) return <img {...img} />;
  return (
    <picture className="contents">
      {/* Hidden: with the wrapper out of the layout it would take a place of its own in a grid. */}
      <source className="hidden" type="image/avif" srcSet={set} sizes={sizes} />
      <img {...img} />
    </picture>
  );
}
