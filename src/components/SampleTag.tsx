/**
 * Marks filler that stands where real content will go (an award, a testimonial, a result,
 * the email), so it cannot pass for the real thing. `onColour` is for the blue Contact card.
 */
export default function SampleTag({ onColour = false }: { onColour?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full border border-dashed px-2.5 py-1 align-middle font-mono text-[0.6875rem] font-medium uppercase leading-none tracking-[0.12em] ${
        onColour ? "border-white/70 text-white" : "border-accent text-accent"
      }`}
    >
      Sample
    </span>
  );
}
