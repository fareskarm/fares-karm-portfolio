import ScreenStage from "./ScreenStage";

/**
 * A real page of the site in a box: the page itself, opened in a frame at a real screen's
 * size and shrunk to fit, so it lays itself out for that screen and not for the dashboard's.
 * It reads the draft this browser keeps and follows it, so an edit shows here a moment after
 * it is made. `frame` in the address tells the page where it is (content/preview.ts).
 */
export default function PageFrame({ src, title, note }: { src: string; title: string; note: string }) {
  return (
    <ScreenStage
      stamp={src}
      note={note}
      draw={(host) => {
        const frame = document.createElement("iframe");
        frame.src = src;
        frame.title = title;
        frame.loading = "lazy";
        frame.style.cssText = "display:block;width:100%;height:100%;border:0";
        host.append(frame);
        return () => frame.remove();
      }}
    />
  );
}
