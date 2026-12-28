import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, GripVertical, Pencil, Plus, Search, Star, Trash2, Undo2 } from "lucide-react";
import type { Project } from "@/content/projects";
import { FIRST_PROJECTS, projectsShownFirst } from "@/lib/firstShown";
import { useDraft } from "../draftContext";
import { slug } from "../links";
import { inserted, moved } from "../listTools";
import { s } from "../strings";
import TabsPanel from "../TabsPanel";
import { IconButton, Kicker } from "../ui";
import { useSortable } from "../useSortable";
import ProjectEditor from "./ProjectEditor";

const t = s.projects;
const ALL = "All";

const blank = (categories: string[]): Project => ({
  id: "",
  title: "",
  categories: categories.slice(0, 1),
  discipline: "",
  year: new Date().getFullYear(),
  label: "Client",
  source: "behance",
  href: "",
  cover: "",
  coverAlt: "",
});

/** The list of projects: add, edit, reorder, star, hide, delete. */
export default function Projects() {
  const { content, change } = useDraft();
  const { projects, categories } = content.work;
  const [picked, setTab] = useState(ALL);
  // A tab that was just renamed or deleted is not there any more: back to All.
  const tab = categories.includes(picked) ? picked : ALL;
  const [query, setQuery] = useState("");
  // The project open in the editor: one of the list, or a new one.
  const [editing, setEditing] = useState<{ project: Project; isNew: boolean } | null>(null);
  const [deleted, setDeleted] = useState<{ project: Project; index: number } | null>(null);

  const inTab = (project: Project) => tab === ALL || project.categories.includes(tab);
  const listed = useMemo(() => {
    const words = query.trim().toLowerCase();
    return projects.filter(
      (project) =>
        (tab === ALL || project.categories.includes(tab)) &&
        (!words ||
          [project.title, project.discipline, project.company, project.label, project.year, ...project.categories]
            .join(" ")
            .toLowerCase()
            .includes(words)),
    );
  }, [projects, tab, query]);

  // What a visitor to this tab sees before "Show all": the site works it out the same way.
  const onSite = useMemo(
    () => projects.filter((project) => !project.hidden && (tab === ALL || project.categories.includes(tab))),
    [projects, tab],
  );
  const first = useMemo(() => new Set(projectsShownFirst(onSite).map((project) => project.id)), [onSite]);

  const setProjects = (edit: (list: Project[]) => Project[]) =>
    change((now) => ({ ...now, work: { ...now.work, projects: edit(now.work.projects) } }));

  // A tab is known by its name, so its name in the projects changes with it.
  type Work = typeof content.work;
  const setWork = (edit: (work: Work) => Work) => change((now) => ({ ...now, work: edit(now.work) }));
  const renameTab = (name: string, next: string) => {
    setWork((work) => ({
      categories: work.categories.map((other) => (other === name ? next : other)),
      projects: work.projects.map((project) =>
        project.categories.includes(name)
          ? { ...project, categories: project.categories.map((other) => (other === name ? next : other)) }
          : project,
      ),
    }));
    if (picked === name) setTab(next);
  };
  const removeTab = (name: string) => {
    const at = categories.indexOf(name);
    const held = new Map(projects.map((project) => [project.id, project.categories.indexOf(name)]));
    setWork((work) => ({
      categories: work.categories.filter((other) => other !== name),
      projects: work.projects.map((project) =>
        project.categories.includes(name)
          ? { ...project, categories: project.categories.filter((other) => other !== name) }
          : project,
      ),
    }));
    // Undone, the tab comes back to its place with the projects it held.
    return () =>
      setWork((work) => ({
        categories: inserted(work.categories, at, name),
        projects: work.projects.map((project) => {
          const place = held.get(project.id) ?? -1;
          return place < 0 ? project : { ...project, categories: inserted(project.categories, place, name) };
        }),
      }));
  };

  const patch = (id: string, fields: Partial<Project>) =>
    setProjects((list) => list.map((project) => (project.id === id ? { ...project, ...fields } : project)));

  // Dragging inside a tab reorders that tab's projects among themselves: they trade the
  // places they already hold in the whole list, and no other project moves.
  const sortable = useSortable((id, to) =>
    setProjects((list) => {
      const view = list.filter(inTab);
      const from = view.findIndex((project) => project.id === id);
      if (from < 0 || from === to) return list;
      view.splice(to, 0, view.splice(from, 1)[0]);
      let next = 0;
      return list.map((project) => (inTab(project) ? view[next++] : project));
    }),
  );

  const save = (project: Project) => {
    if (editing?.isNew) {
      const taken = new Set(projects.map((other) => other.id));
      let id = slug(project.title);
      for (let n = 2; taken.has(id); n++) id = `${slug(project.title)}-${n}`;
      setProjects((list) => [{ ...project, id }, ...list]);
    } else {
      patch(project.id, project);
    }
    setEditing(null);
  };

  const remove = (id: string) => {
    const index = projects.findIndex((project) => project.id === id);
    if (index < 0) return;
    setDeleted({ project: projects[index], index });
    setProjects((list) => list.filter((project) => project.id !== id));
    setEditing(null);
  };

  const undo = () => {
    if (!deleted) return;
    setProjects((list) => [...list.slice(0, deleted.index), deleted.project, ...list.slice(deleted.index)]);
    setDeleted(null);
  };

  // The way back from a delete stays for a few seconds.
  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 9000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  const starred = projects.filter((project) => project.featured).length;
  const hidden = projects.filter((project) => project.hidden).length;
  const canDrag = !query.trim();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <Kicker>{t.kicker}</Kicker>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">{t.title}</h1>
          <p className="mt-3 text-muted">{t.count(projects.length, starred, hidden)}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ project: blank(categories), isNew: true })}
          className="btn btn-solid inline-flex items-center gap-2 rounded-full py-3 pl-4 pr-6 font-semibold outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Plus className="size-5" aria-hidden />
          {t.add}
        </button>
      </div>

      <TabsPanel
        tabs={categories.map((name) => ({
          id: name,
          label: name,
          count: projects.filter((project) => project.categories.includes(name)).length,
        }))}
        noun={t.noun}
        about={t.tabsAbout}
        onAdd={(name) => setWork((work) => ({ ...work, categories: [...work.categories, name] }))}
        onRename={renameTab}
        onMove={(name, to) => setWork((work) => ({ ...work, categories: moved(work.categories, work.categories.indexOf(name), to) }))}
        onRemove={removeTab}
      />

      <div className="mt-4 rounded-2xl border border-line bg-surface/50 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Star className="size-4 fill-[var(--brand-yellow)] text-[var(--brand-yellow)]" aria-hidden />
          {t.ruleTitle}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.rule(FIRST_PROJECTS)}</p>
        <p className="mt-1.5 text-sm font-medium" aria-live="polite">
          {t.view(tab, first.size, onSite.length - first.size)}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t.title} className="flex max-w-full gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[ALL, ...categories].map((name) => {
            const active = name === tab;
            const count = name === ALL ? projects.length : projects.filter((project) => project.categories.includes(name)).length;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(name)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold -outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                  active ? "border-fg bg-fg text-bg" : "border-line hover:border-accent hover:text-accent"
                }`}
              >
                {name === ALL ? t.all : name}
                <span className={`font-mono text-xs font-medium ${active ? "opacity-60" : "text-muted"}`}>{count}</span>
              </button>
            );
          })}
        </div>
        <label className="relative ml-auto w-full sm:w-64">
          <span className="sr-only">{t.search}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.search}
            className="control-input !rounded-full !pl-10"
          />
        </label>
      </div>
      {!canDrag && <p className="mt-3 text-sm text-muted">{t.noDrag}</p>}

      <ul ref={sortable.listRef} className="mt-4 space-y-2">
        {listed.map((project) => {
          const state = project.hidden ? "hidden" : first.has(project.id) ? "first" : "behind";
          const lifted = sortable.dragging === project.id;
          return (
            <li
              key={project.id}
              data-row={project.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-surface/50 p-2.5 transition-[box-shadow,border-color,opacity] sm:flex-nowrap sm:gap-x-4 sm:p-3 ${
                lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
              } ${project.hidden ? "opacity-60" : ""}`}
            >
              {canDrag && (
                <button
                  type="button"
                  aria-label={t.drag(project.title)}
                  title={t.drag(project.title)}
                  {...sortable.handle(project.id)}
                  className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                    lifted ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  <GripVertical className="size-5" aria-hidden />
                </button>
              )}

              <img
                src={project.cover}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="aspect-video w-20 shrink-0 rounded-lg bg-surface object-cover sm:w-28"
              />

              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate text-lg font-bold leading-tight tracking-tight">{project.title}</p>
                <p className="mt-0.5 truncate text-sm text-muted">
                  {[project.discipline, project.company && t.at(project.company)].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-1 truncate font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-muted">
                  {[project.year, project.label, ...project.categories].join(" · ")}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] ${
                  state === "first" ? "border-accent text-accent" : "border-line text-muted"
                } ${state === "hidden" ? "border-dashed" : ""}`}
              >
                {t[state]}
              </span>

              <div className="ml-auto flex shrink-0 items-center">
                <IconButton
                  label={project.featured ? t.unstar : t.star}
                  aria-pressed={!!project.featured}
                  onClick={() => patch(project.id, { featured: project.featured ? undefined : true })}
                >
                  <Star
                    className={`size-[1.125rem] ${
                      project.featured ? "fill-[var(--brand-yellow)] text-[var(--brand-yellow)]" : "text-muted"
                    }`}
                    aria-hidden
                  />
                </IconButton>
                <IconButton
                  label={project.hidden ? t.show : t.hide}
                  aria-pressed={!!project.hidden}
                  onClick={() => patch(project.id, { hidden: project.hidden ? undefined : true })}
                >
                  {project.hidden ? (
                    <EyeOff className="size-[1.125rem]" aria-hidden />
                  ) : (
                    <Eye className="size-[1.125rem] text-muted" aria-hidden />
                  )}
                </IconButton>
                <IconButton label={`${t.edit}: ${project.title}`} onClick={() => setEditing({ project, isNew: false })}>
                  <Pencil className="size-[1.125rem]" aria-hidden />
                </IconButton>
                <IconButton
                  label={`${t.remove}: ${project.title}`}
                  onClick={() => remove(project.id)}
                  className="hover:text-[var(--danger)]"
                >
                  <Trash2 className="size-[1.125rem]" aria-hidden />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      {!listed.length && <p className="mt-10 text-center text-muted">{t.none}</p>}

      {editing && (
        <ProjectEditor
          key={editing.project.id || "new"}
          project={editing.project}
          isNew={editing.isNew}
          categories={categories}
          onSave={save}
          onDelete={() => remove(editing.project.id)}
          onClose={() => setEditing(null)}
        />
      )}

      {deleted && (
        <div className="control-layer pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
          <p
            role="status"
            className="pointer-events-auto flex animate-[control-rise_0.25s_ease-out] items-center gap-3 rounded-full bg-fg py-2 pl-5 pr-2 text-sm font-medium text-bg shadow-2xl"
          >
            <span className="max-w-[60vw] truncate">{t.removed(deleted.project.title)}</span>
            <button
              type="button"
              onClick={undo}
              className="inline-flex items-center gap-1.5 rounded-full bg-bg px-3.5 py-1.5 font-semibold text-fg outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Undo2 className="size-4" aria-hidden />
              {t.undo}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
