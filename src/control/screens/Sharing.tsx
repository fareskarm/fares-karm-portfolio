import { useState, type ReactNode } from "react";
import type { ShareSettings } from "@/content/site-settings";
import { useDraft } from "../draftContext";
import { Line, PictureField, Text, TextLink } from "../fields";
import { isWebLink } from "../links";
import { go } from "../route";
import { s } from "../strings";
import { Choice, Follows, Panel, ScreenHead, Switch } from "../ui";

const t = s.sharing;

/** A sample of how something looks outside the site, under a small line saying what it is. */
function Sample({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted">{label}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/**
 * How the site looks from outside: the result Google shows and the card a shared link
 * shows, each beside a sample that follows what is typed. A choice opens only what it
 * asks for: a title of its own, a picture of his own, a verification code.
 */
export default function Sharing() {
  const { content, change } = useDraft();
  const { page } = content;
  const { share } = content.site;
  const set = (patch: Partial<ShareSettings>) =>
    change((now) => ({ ...now, site: { ...now.site, share: { ...now.site.share, ...patch } } }));

  // What was typed under a choice stays while the other choice is on, on this screen.
  const [ownTitle, setOwnTitle] = useState(share.title);
  const [titleMode, setTitleMode] = useState<"tab" | "own">(share.title ? "own" : "tab");
  const [ownImage, setOwnImage] = useState(share.image);
  const [imageMode, setImageMode] = useState<"builtIn" | "own">(share.image ? "own" : "builtIn");
  const [codeOpen, setCodeOpen] = useState(share.googleCode !== "");

  const address = share.address.trim().replace(/\/+$/, "");
  const shownAddress = address || location.origin;
  const host = shownAddress.replace(/^https?:\/\//, "");
  const description = share.description.trim();
  const icon = page.tab.icon || "/favicon.svg";

  return (
    <div>
      <ScreenHead kicker={s.groups.site} title={t.title} lead={t.lead} />
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{t.applies}</p>

      <div className="mt-8 space-y-6">
        <Panel title={t.google.title}>
          <Sample label={t.google.sample}>
            <div className="max-w-xl rounded-2xl border border-line bg-bg p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-surface">
                  <img src={icon} alt="" className="size-4 object-contain" />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm">{page.name}</p>
                  <p className="truncate text-xs text-muted">{shownAddress}</p>
                </div>
              </div>
              <p className="mt-2.5 truncate text-xl text-accent">{page.tab.title}</p>
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{description || t.google.empty}</p>
            </div>
          </Sample>

          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {t.google.titleFrom}
            <TextLink onClick={() => go("identity")}>{t.google.titleChange}</TextLink>
          </p>

          <div>
            <Text
              label={t.google.description}
              hint={t.google.descriptionHint}
              rows={3}
              value={share.description}
              onChange={(next) => set({ description: next })}
            />
            <p className={`mt-1.5 text-sm ${description.length > 160 ? "font-medium text-[var(--danger)]" : "text-muted"}`}>
              {description.length > 160 ? t.google.long : description ? t.google.count(description.length) : t.google.empty}
            </p>
          </div>

          <div>
            <Switch
              label={t.google.hide}
              hint={t.google.hideHint}
              checked={share.hideFromSearch}
              onChange={(hideFromSearch) => set({ hideFromSearch })}
            />
            {share.hideFromSearch && (
              <Follows>
                <p className="text-sm font-medium leading-relaxed text-[var(--danger)]">{t.google.hideOn}</p>
              </Follows>
            )}
          </div>

          {codeOpen ? (
            <Line
              label={t.google.code}
              hint={t.google.codeHint}
              value={share.googleCode}
              // Pasted with the whole tag, only what is inside content="…" is kept.
              onChange={(next) => set({ googleCode: (/content="([^"]*)"/.exec(next)?.[1] ?? next).trim() })}
            />
          ) : (
            <TextLink onClick={() => setCodeOpen(true)}>{t.google.codeAdd}</TextLink>
          )}
        </Panel>

        <Panel title={t.card.title}>
          <Sample label={t.card.sample}>
            <div className="max-w-md overflow-hidden rounded-2xl border border-line bg-bg">
              <img src={share.image.trim() || "/og.jpg"} alt="" className="aspect-[1200/630] w-full bg-surface object-cover" />
              <div className="p-4">
                <p className="truncate font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-muted">{host}</p>
                <p className="mt-1 line-clamp-2 font-semibold leading-snug">{share.title.trim() || page.tab.title}</p>
                {share.text.trim() && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{share.text}</p>}
              </div>
            </div>
          </Sample>

          <Choice
            title={t.card.cardTitle}
            value={titleMode}
            options={t.card.titleModes}
            onChange={(mode: "tab" | "own") => {
              setTitleMode(mode);
              set({ title: mode === "own" ? ownTitle : "" });
            }}
          >
            {titleMode === "own" && (
              <Line
                label={t.card.own}
                value={ownTitle}
                example={page.tab.title}
                onChange={(next) => {
                  setOwnTitle(next);
                  set({ title: next });
                }}
              />
            )}
          </Choice>

          <Text label={t.card.text} rows={2} value={share.text} onChange={(text) => set({ text })} />

          <Choice
            title={t.card.picture}
            value={imageMode}
            options={t.card.pictureModes}
            notes={{ builtIn: t.card.builtInNote }}
            onChange={(mode: "builtIn" | "own") => {
              setImageMode(mode);
              set({ image: mode === "own" ? ownImage : "" });
            }}
          >
            {imageMode === "own" && (
              <>
                <PictureField
                  wide
                  shared
                  label={t.card.ownPicture}
                  hint={t.card.ownHint}
                  // One picked from the library may be a WebP: said, since some cards stay empty.
                  error={ownImage && !/\.(jpe?g|png)(\?.*)?$/i.test(ownImage) ? t.card.kindNote : undefined}
                  value={ownImage}
                  onChange={(next) => {
                    setOwnImage(next);
                    set({ image: next });
                  }}
                />
                {ownImage && (
                  <Line
                    label={s.fields.describe}
                    hint={s.fields.describeHint}
                    value={share.imageAlt}
                    onChange={(imageAlt) => set({ imageAlt })}
                  />
                )}
              </>
            )}
          </Choice>
        </Panel>

        <Panel title={t.address.title}>
          <Line
            label={t.address.label}
            hint={t.address.hint}
            error={address && !isWebLink(address) ? t.address.error : undefined}
            value={share.address}
            example={t.address.example}
            inputMode="url"
            onChange={(next) => set({ address: next.trim() })}
          />
          {!address && <p className="text-sm text-muted">{t.address.none}</p>}
        </Panel>
      </div>
    </div>
  );
}
