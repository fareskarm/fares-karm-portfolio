/** One tab of a row of filter tabs, with the number of things behind it. Work and Experience share it. */
export function TabButton({
  label,
  count,
  active,
  onChoose,
}: {
  label: string;
  count: number;
  active: boolean;
  onChoose: (button: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={(event) => onChoose(event.currentTarget)}
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
        active ? "border-fg bg-fg text-bg" : "border-line hover:border-accent hover:text-accent"
      }`}
    >
      {label}
      <span className={`font-mono text-xs font-medium ${active ? "opacity-60" : "text-muted"}`}>{count}</span>
    </button>
  );
}
