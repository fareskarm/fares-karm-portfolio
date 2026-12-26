import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Upload, X } from "lucide-react";
import { familyOf, fontOptions, loadEveryFont, type FontFile } from "@/content/fonts";
import { theme as builtIn, type Fonts, type Theme } from "@/content/theme";
import { FONT_ACCEPT, uploadFont } from "../../media";
import { s } from "../../strings";
import { Chip, IconButton, Panel } from "../../ui";

const t = s.identity.fonts;
const ROLES: (keyof Fonts)[] = ["display", "body", "mono"];

/** A file's name as a font's name: "My-Font_Bold.woff2" is "My Font Bold". */
const nameFrom = (file: string) =>
  file
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/["\\]/g, "")
    .trim() || "Font";

/** The font of the headlines, of the text and of the small labels, and his own font files. */
export default function FontsPanel({ theme, setTheme }: { theme: Theme; setTheme: (patch: Partial<Theme>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Every font of the list is fetched here, so each name can be shown in its own letters.
  useEffect(() => {
    loadEveryFont();
  }, []);

  const send = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setSending(true);
    try {
      const stored = await uploadFont(file);
      // A second file of the same name gets a number, so each one can be told apart.
      let name = nameFrom(file.name);
      for (let count = 2; theme.fontFiles.some((other) => other.name === name); count++) name = `${nameFrom(file.name)} ${count}`;
      setTheme({ fontFiles: [...theme.fontFiles, { name, src: stored.url }] });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t.errors.failed);
    }
    setSending(false);
  };

  const remove = (file: FontFile) => {
    // A part of the site set in it goes back to the font the site was built with.
    const fonts = { ...theme.fonts };
    for (const role of ROLES) if (fonts[role] === familyOf(file)) fonts[role] = builtIn.fonts[role];
    setTheme({ fonts, fontFiles: theme.fontFiles.filter((other) => other !== file) });
  };

  return (
    <Panel title={t.title}>
      {ROLES.map((role) => {
        // Labels are set in a typewriter face; headlines and text in anything else.
        const listed = fontOptions.filter((font) => (font.kind === "mono") === (role === "mono"));
        const pick = (family: string) => setTheme({ fonts: { ...theme.fonts, [role]: family } });
        return (
          <div key={role}>
            <p className="text-sm font-semibold">{t.roles[role]}</p>
            <p className="mt-1 text-sm text-muted">{t.hints[role]}</p>
            <div role="group" aria-label={t.roles[role]} className="mt-2 flex flex-wrap gap-2">
              {listed.map((font) => (
                <Chip key={font.family} on={theme.fonts[role] === font.family} onClick={() => pick(font.family)}>
                  <span style={{ fontFamily: `${font.family}, system-ui` }}>{font.name}</span>
                </Chip>
              ))}
              {theme.fontFiles.map((file) => (
                <Chip key={file.src} on={theme.fonts[role] === familyOf(file)} onClick={() => pick(familyOf(file))}>
                  <span style={{ fontFamily: `${familyOf(file)}, system-ui` }}>{file.name}</span>
                </Chip>
              ))}
            </div>
          </div>
        );
      })}
      <p className="text-sm leading-relaxed text-muted">{t.source}</p>

      <div>
        <p className="text-sm font-semibold">{t.yours}</p>
        {theme.fontFiles.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {theme.fontFiles.map((file) => (
              <li key={file.src} className="flex items-center gap-1 rounded-full border border-line py-0.5 pl-4 pr-1 text-sm font-semibold">
                <span style={{ fontFamily: `${familyOf(file)}, system-ui` }}>{file.name}</span>
                <IconButton label={t.remove(file.name)} onClick={() => remove(file)} className="!size-8">
                  <X className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted">{t.yoursNone}</p>
        )}
        <input
          ref={input}
          type="file"
          accept={FONT_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            void send(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => input.current?.click()}
          className="btn btn-line mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
        >
          {sending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {sending ? t.sending : t.upload}
        </button>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.uploadHint}</p>
        <p role="alert" className="mt-2 text-sm font-medium text-[var(--danger)] empty:hidden">
          {error}
        </p>
      </div>
    </Panel>
  );
}
