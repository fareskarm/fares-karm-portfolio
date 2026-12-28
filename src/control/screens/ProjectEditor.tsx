import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";
import { projectLabels, whoPrefix, type Project, type ProjectLabel } from "@/content/projects";
import { useDraft } from "../draftContext";
import { isBehance, isPageAddress, isPictureAddress, isWebLink, isYoutubeCover, smallerYoutubeCover, youtubeCover, youtubeId } from "../links";
import NamePicker from "../NamePicker";
import PictureTools from "../PictureTools";
import { placesOf, type Places } from "../places";
import { s } from "../strings";
import { Chip, Field, Follows, IconButton, Switch } from "../ui";

const t = s.editor;
const FIRST_YEAR = 2000;

type Errors = Partial<Record<"title" | "href" | "cover" | "categories" | "year", string>>;

/** Ways a project comes about that leave nobody to name. */
const nameless = (label: ProjectLabel): label is "Concept" | "Personal" => label === "Concept" || label === "Personal";

function check(project: Project): Errors {
  const errors: Errors = {};
  const lastYear = new Date().getFullYear() + 1;
  if (!project.title.trim()) errors.title = t.errors.title;
  if (project.source === "site" ? !isPageAddress(project.href) : !isWebLink(project.href))
    errors.href = project.source === "site" ? t.errors.page : t.errors.link;
  if (!isPictureAddress(project.cover)) errors.cover = t.errors.cover;
  if (!project.categories.length) errors.categories = t.errors.fields;
  if (!Number.isInteger(project.year) || project.year < FIRST_YEAR || project.year > lastYear)
    errors.year = t.errors.year(FIRST_YEAR, lastYear);
  return errors;
}

function TextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-medium text-accent underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {children}
    </button>
  );
}

/**
 * The panel that opens beside the list to add a project or change one. The form follows
 * its choices: how the project came about decides which name is asked for, and where it
 * opens decides the link and the cover.
 */
export default function ProjectEditor({
  project,
  isNew,
  categories,
  onSave,
  onDelete,
  onClose,
}: {
  project: Project;
  isNew: boolean;
  /** The tabs a project can be put under. */
  categories: string[];
  onSave: (project: Project) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { content } = useDraft();
  const [form, setForm] = useState(project);
  // Errors show once Save has been tried, then follow the typing.
  const [tried, setTried] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  // The name typed under each "How it came about", so switching back brings it back.
  const [names, setNames] = useState<Partial<Record<ProjectLabel, string>>>({});
  // Choosing another picture than the video's own, and typing an address by hand.
  const [changing, setChanging] = useState(false);
  const [pasting, setPasting] = useState(false);
  // The result line as it was when its switch was turned off.
  const [keptResult, setKeptResult] = useState(project.result);
  const headingId = useId();
  const coverId = useId();
  const errors = useMemo(() => (tried ? check(form) : {}), [tried, form]);
  const dirty = JSON.stringify(form) !== JSON.stringify(project);
  const video = youtubeId(form.href);
  const hasCover = isPictureAddress(form.cover);
  // The cover is the video's own picture: nothing to upload unless he wants another.
  const ownCover = !!video && isYoutubeCover(form.cover);
  const choosing = !ownCover || changing;
  const who = nameless(form.label) ? null : t.who[form.label];

  const clients = useMemo(() => content.clients.map((client) => client.name), [content.clients]);
  // The names offered for each way a project came about, read from the Experience list.
  // Clients come from the Clients list.
  const offered = useMemo<Partial<Record<ProjectLabel, Places>>>(() => {
    const career = placesOf(content.experience.roles);
    return { Founder: career.ownBrands, "In-house": career.companies, Volunteer: career.volunteering };
  }, [content.experience.roles]);
  const places: Places = form.label === "Client" ? { now: clients, past: [] } : (offered[form.label] ?? { now: [], past: [] });

  // What other projects of the same tabs are called, to pick from instead of typing.
  const usedDisciplines = useMemo(() => {
    const seen = new Set<string>();
    for (const other of content.work.projects)
      if (other.id !== project.id && other.discipline && other.categories.some((name) => form.categories.includes(name)))
        seen.add(other.discipline);
    return [...seen].slice(0, 5);
  }, [content.work.projects, project.id, form.categories]);

  const set = <K extends keyof Project>(key: K, value: Project[K]) => setForm((now) => ({ ...now, [key]: value }));

  const setLabel = (next: ProjectLabel) => {
    if (next === form.label) return;
    setNames((now) => ({ ...now, [form.label]: form.company ?? "" }));
    setForm((now) => ({ ...now, label: next, company: names[next] || undefined }));
  };

  const setCover = (value: string) => {
    setCoverFailed(false);
    set("cover", value);
  };

  // A pasted link says where the project opens, and a video brings its own cover.
  const setLink = (value: string) => {
    const id = youtubeId(value);
    setForm((now) => ({
      ...now,
      href: value,
      source: id ? "youtube" : isBehance(value) ? "behance" : now.source,
      cover: id && (!now.cover || isYoutubeCover(now.cover)) ? youtubeCover(id) : now.cover,
    }));
    if (id) setCoverFailed(false);
  };

  // The large picture of a video does not always exist: fall back to the one that does.
  const coverTrouble = () => {
    const smaller = smallerYoutubeCover(form.cover);
    if (smaller) set("cover", smaller);
    else setCoverFailed(true);
  };

  const showResult = (on: boolean) => {
    if (on) return set("result", keptResult ?? { text: "" });
    setKeptResult(form.result);
    set("result", undefined);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (Object.keys(check(form)).length) return;
    const result = form.result?.text.trim();
    onSave({
      ...form,
      title: form.title.trim(),
      href: form.href.trim(),
      action: (form.source === "site" && form.action?.trim()) || undefined,
      cover: form.cover.trim(),
      coverAlt: form.coverAlt.trim() || form.title.trim(),
      discipline: form.discipline.trim(),
      company: (!nameless(form.label) && form.company?.trim()) || undefined,
      // An untouched line keeps its "sample" mark; a rewritten one is real.
      result: !result ? undefined : result === project.result?.text ? project.result : { text: result },
      featured: form.featured || undefined,
      hidden: form.hidden || undefined,
    });
  };

  // Escape closes the panel, unless that would throw away something typed.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !dirty && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div className="control-layer fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 animate-[control-fade_0.2s_ease-out] bg-black/60"
        onClick={() => !dirty && onClose()}
        aria-hidden
      />
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative flex h-full w-full max-w-xl animate-[control-slide_0.3s_cubic-bezier(0.22,1,0.36,1)] flex-col border-l border-line bg-bg"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id={headingId} className="text-2xl font-extrabold tracking-tight">
            {isNew ? t.newTitle : t.editTitle}
          </h2>
          <IconButton label={t.close} onClick={onClose} className="-mr-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
          <Field label={t.title} error={errors.title}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                autoFocus
                value={form.title}
                onChange={(event) => set("title", event.target.value)}
                placeholder={t.titleExample}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className="control-input"
              />
            )}
          </Field>

          {/* How it came about, then the name that choice asks for. */}
          <fieldset>
            <legend className="text-sm font-semibold">{t.label}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {projectLabels.map((label) => (
                <Chip key={label} on={form.label === label} onClick={() => setLabel(label)}>
                  {label}
                </Chip>
              ))}
            </div>
            <Follows key={form.label}>
              {who ? (
                <NamePicker
                  label={who.label}
                  hint={`${who.hint} ${t.whoShown(whoPrefix[form.label])}`}
                  value={form.company ?? ""}
                  onChange={(next) => set("company", next)}
                  options={places.now}
                  more={places.past}
                  search={t.whoSearch}
                />
              ) : (
                <p className="text-sm text-muted">{form.label === "Personal" ? t.personal : t.concept}</p>
              )}
            </Follows>
          </fieldset>

          {/* Where it opens, then the link, then the cover that goes with it. */}
          <fieldset>
            <legend className="text-sm font-semibold">{t.source}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["behance", "youtube", "site"] as const).map((source) => (
                <Chip key={source} on={form.source === source} onClick={() => set("source", source)}>
                  {t.sources[source]}
                </Chip>
              ))}
            </div>
            <Follows>
              <p className="text-sm leading-snug text-muted">{t.sourceNotes[form.source]}</p>
              <Field label={t.link} error={errors.href}>
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="url"
                    inputMode="url"
                    value={form.href}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder={t.linkExamples[form.source]}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    className="control-input"
                  />
                )}
              </Field>
              {form.source === "site" && (
                <Field label={t.action} hint={t.actionHint}>
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      value={form.action ?? ""}
                      onChange={(event) => set("action", event.target.value)}
                      placeholder={t.actionExample}
                      aria-describedby={describedBy}
                      className="control-input"
                    />
                  )}
                </Field>
              )}
            </Follows>
          </fieldset>

          <div role="group" aria-labelledby={coverId}>
            <p id={coverId} className="text-sm font-semibold">
              {t.cover}
            </p>
            <p className="mt-1 text-sm leading-snug text-muted">{ownCover ? t.coverVideo : t.coverHint}</p>
            {hasCover && !coverFailed && (
              <img
                key={form.cover}
                src={form.cover}
                alt=""
                onError={coverTrouble}
                // A video with no large picture answers with a tiny grey one instead of an error.
                onLoad={(event) => isYoutubeCover(form.cover) && event.currentTarget.naturalWidth <= 120 && coverTrouble()}
                className="mt-3 aspect-video w-full rounded-2xl border border-line bg-surface object-cover"
              />
            )}
            {choosing && <PictureTools onPick={setCover} />}
            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 empty:hidden">
              {!choosing && <TextLink onClick={() => setChanging(true)}>{t.coverChange}</TextLink>}
              {video && !ownCover && <TextLink onClick={() => setCover(youtubeCover(video))}>{t.coverFromVideo}</TextLink>}
              {choosing && !pasting && <TextLink onClick={() => setPasting(true)}>{t.coverPaste}</TextLink>}
            </div>
            {choosing && pasting && (
              <input
                autoFocus
                aria-label={t.coverAddress}
                inputMode="url"
                value={form.cover}
                onChange={(event) => setCover(event.target.value)}
                placeholder={t.coverExample}
                className="control-input mt-2.5 animate-[control-rise_0.25s_ease-out] motion-reduce:animate-none"
              />
            )}
            {(errors.cover || coverFailed) && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
                {errors.cover ?? t.coverBroken}
              </p>
            )}
            {hasCover && (
              <Follows>
                <Field label={t.coverAlt} hint={t.coverAltHint}>
                  {({ id, describedBy }) => (
                    <input
                      id={id}
                      value={form.coverAlt}
                      onChange={(event) => set("coverAlt", event.target.value)}
                      aria-describedby={describedBy}
                      className="control-input"
                    />
                  )}
                </Field>
              </Follows>
            )}
          </div>

          {/* The tabs, then what the work was, with what those tabs have been called before. */}
          <fieldset>
            <legend className="text-sm font-semibold">{t.fields}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((name) => {
                const on = form.categories.includes(name);
                return (
                  <Chip
                    key={name}
                    on={on}
                    onClick={() =>
                      set(
                        "categories",
                        // Kept in the order of the tabs, whatever order they were picked in.
                        categories.filter((other) => (other === name ? !on : form.categories.includes(other))),
                      )
                    }
                  >
                    {name}
                  </Chip>
                );
              })}
            </div>
            {errors.categories && (
              <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
                {errors.categories}
              </p>
            )}
            {form.categories.length > 0 && (
              <Follows>
                <Field label={t.discipline}>
                  {({ id }) => (
                    <>
                      <input
                        id={id}
                        value={form.discipline}
                        onChange={(event) => set("discipline", event.target.value)}
                        placeholder={t.disciplineExample}
                        className="control-input"
                      />
                      {usedDisciplines.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="mr-1 text-sm text-muted">{t.disciplineUsed}</span>
                          {usedDisciplines.map((name) => (
                            <Chip
                              key={name}
                              small
                              on={form.discipline === name}
                              onClick={() => set("discipline", form.discipline === name ? "" : name)}
                            >
                              {name}
                            </Chip>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </Field>
              </Follows>
            )}
          </fieldset>

          <Field label={t.year} error={errors.year}>
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="number"
                inputMode="numeric"
                value={Number.isNaN(form.year) ? "" : form.year}
                onChange={(event) => set("year", event.target.valueAsNumber)}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                className="control-input sm:!w-40"
              />
            )}
          </Field>

          <div className="space-y-4 rounded-2xl border border-line p-4">
            <div>
              <Switch label={t.resultSwitch} hint={t.resultSwitchHint} checked={!!form.result} onChange={showResult} />
              {form.result && (
                <Follows>
                  <textarea
                    aria-label={t.result}
                    rows={2}
                    autoFocus={!form.result.text}
                    value={form.result.text}
                    onChange={(event) => set("result", { ...form.result, text: event.target.value })}
                    placeholder={t.resultExample}
                    className="control-input resize-y"
                  />
                </Follows>
              )}
            </div>
            <Switch label={t.star} hint={t.starHint} checked={!!form.featured} onChange={(next) => set("featured", next)} />
            <Switch label={t.hidden} hint={t.hiddenHint} checked={!!form.hidden} onChange={(next) => set("hidden", next)} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 sm:px-7">
          {!isNew && (
            <button
              type="button"
              onClick={onDelete}
              className="mr-auto inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--danger)] outline-offset-2 hover:bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 className="size-4" aria-hidden />
              {t.remove}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn btn-line ml-auto rounded-full px-5 py-2.5 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="btn btn-solid rounded-full px-6 py-2.5 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {isNew ? t.add : t.save}
          </button>
        </div>
      </form>
    </div>
  );
}
