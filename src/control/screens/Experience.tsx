import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { tracks, type Mark, type RoleTab, type TrackId } from "@/content/experience";
import type { ExperienceContent, RoleItem } from "@/content/parts";
import { LATEST_ROLES, rolesShownFirst } from "@/lib/firstShown";
import { useDraft } from "../draftContext";
import { AddButton, EditorPanel, Line, Text, TextLink, TextList } from "../fields";
import { isWebLink } from "../links";
import { inserted, moved, newId } from "../listTools";
import { s } from "../strings";
import TabsPanel from "../TabsPanel";
import { Chip, Choice, Field, IconButton, Panel, Switch } from "../ui";
import ListScreen from "./ListScreen";

const t = s.experience;
const f = t.fields;
const THIS_YEAR = new Date().getFullYear();

/** A date of a role: "2019" for a whole year, "2019-04" for a month of it. */
const DATE = /^(19|20)\d{2}(-(0[1-9]|1[0-2]))?$/;
/** A date as a number that sorts: 2019, 2019.33. A bare year stands at its start. */
const when = (date: string) => {
  const [year, month] = date.split("-").map(Number);
  return year + (month ? (month - 1) / 12 : 0);
};

const period = (role: RoleItem) => {
  const start = role.start.slice(0, 4);
  const end = role.end ? role.end.slice(0, 4) : role.pausedFrom ? f.states.paused : f.states.on;
  return end === start ? end : `${start} – ${end}`;
};

/** A year, and the month of it if he wants one. Without a month the date covers the whole year. */
function DateField({
  label,
  value,
  error,
  onChange,
}: {
  label: string;
  value: string;
  error?: string;
  onChange: (next: string) => void;
}) {
  const [year, month = ""] = value.split("-");
  return (
    <Field label={label} error={error}>
      {({ id, describedBy, invalid }) => (
        <div className="flex gap-2">
          <input
            id={id}
            inputMode="numeric"
            maxLength={4}
            value={year}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "");
              onChange(month && digits ? `${digits}-${month}` : digits);
            }}
            placeholder={f.year}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="control-input w-28"
          />
          <select
            aria-label={`${label}: ${f.month}`}
            value={month}
            onChange={(event) => onChange(event.target.value ? `${year}-${event.target.value}` : year)}
            className="control-input w-40"
          >
            <option value="">{f.wholeYear}</option>
            {t.months.map((name, index) => (
              <option key={name} value={String(index + 1).padStart(2, "0")}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}
    </Field>
  );
}

type Standing = "on" | "ended" | "paused";
type Errors = Partial<Record<"title" | "org" | "start" | "end" | "paused" | "link" | "marks", string>>;

/** What is wrong with a role as it would be saved, by the field it is under. */
function check(role: RoleItem, standing: Standing): Errors {
  const found: Errors = {};
  if (!role.title) found.title = t.errors.title;
  if (!role.org) found.org = t.errors.org;
  const started = DATE.test(role.start);
  if (!started) found.start = t.errors.start;
  if (standing === "ended") {
    if (!DATE.test(role.end ?? "")) found.end = t.errors.end;
    else if (started && when(role.end!) < when(role.start)) found.end = t.errors.order;
  }
  if (standing === "paused") {
    if (!DATE.test(role.pausedFrom ?? "")) found.paused = t.errors.paused;
    else if (started && when(role.pausedFrom!) < when(role.start)) found.paused = t.errors.order;
  }
  if (role.link && (!role.link.label || !isWebLink(role.link.href))) found.link = t.errors.link;
  if (role.marks?.some((mark) => !mark.label.trim() || !Number.isInteger(mark.year) || mark.year < 1950 || mark.year > THIS_YEAR + 1))
    found.marks = t.errors.mark;
  return found;
}
const emptyRole: RoleItem = { id: "", title: "", org: "", track: "studios", start: "", note: "", tabs: [] };

/**
 * The form of one role. It follows its answers: "Ended" asks when, "On hold" asks since
 * when, and the parts most roles do not have (the steps it grew through, a link, marks
 * on its ring) are asked for only once he adds them.
 */
function RoleEditor({
  role,
  trackNames,
  tabs,
  onSave,
  onDelete,
  onClose,
}: {
  role: RoleItem | null;
  trackNames: Record<TrackId, string>;
  /** The tabs a role can be put under. */
  tabs: RoleTab[];
  onSave: (next: RoleItem) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const before = role ?? emptyRole;
  const [form, setForm] = useState(before);
  const set = (patch: Partial<RoleItem>) => setForm((now) => ({ ...now, ...patch }));
  const [standing, setStanding] = useState<Standing>(before.end ? "ended" : before.pausedFrom ? "paused" : "on");
  // The dates typed under "Ended" and "On hold", so going back to one brings its date back.
  const [end, setEnd] = useState(before.end ?? "");
  const [paused, setPaused] = useState(before.pausedFrom ?? "");
  // The optional parts that were asked for.
  const [steps, setSteps] = useState(!!before.steps?.length);
  const [link, setLink] = useState(!!before.link);
  const [marks, setMarks] = useState(!!before.marks?.length);
  const [tried, setTried] = useState(false);

  /** The role as it would be saved: only what its answers call for. */
  const built = useMemo<RoleItem>(() => {
    const stepList = (form.steps ?? []).map((step) => step.trim()).filter(Boolean);
    const markList = [...(form.marks ?? [])].sort((a, b) => a.year - b.year);
    return {
      ...form,
      title: form.title.trim(),
      org: form.org.trim(),
      note: form.note.trim(),
      end: standing === "ended" ? end : undefined,
      pausedFrom: standing === "paused" ? paused : undefined,
      steps: steps && stepList.length ? stepList : undefined,
      link: link && form.link ? { label: form.link.label.trim(), href: form.link.href.trim() } : undefined,
      marks: marks && markList.length ? markList : undefined,
    };
  }, [form, standing, end, paused, steps, link, marks]);

  const errors = useMemo(() => (tried ? check(built, standing) : {}), [tried, built, standing]);
  const dirty = JSON.stringify(built) !== JSON.stringify(before);
  const save = () => {
    setTried(true);
    if (!Object.keys(check(built, standing)).length) onSave(built);
  };
  const markList = form.marks ?? [];
  const setMark = (index: number, patch: Partial<Mark>) =>
    set({ marks: markList.map((mark, at) => (at === index ? { ...mark, ...patch } : mark)) });

  return (
    <EditorPanel
      title={role ? t.editTitle : t.newTitle}
      dirty={dirty}
      saveLabel={role ? s.list.save : t.add}
      removeLabel={role ? t.remove : undefined}
      onSave={save}
      onDelete={onDelete}
      onClose={onClose}
    >
      <Line label={f.title} error={errors.title} value={form.title} example={f.titleExample} onChange={(title) => set({ title })} />
      <Line label={f.org} error={errors.org} value={form.org} example={f.orgExample} onChange={(org) => set({ org })} />

      <div>
        <p className="text-sm font-semibold">{f.track}</p>
        <div role="group" aria-label={f.track} className="mt-2 flex flex-wrap gap-2">
          {tracks.map((track) => (
            <Chip key={track.id} on={form.track === track.id} onClick={() => set({ track: track.id })}>
              {trackNames[track.id]}
            </Chip>
          ))}
        </div>
      </div>

      {tabs.length > 0 && (
        <div>
          <p className="text-sm font-semibold">{f.tabs}</p>
          <p className="mt-1 text-sm leading-snug text-muted">{f.tabsHint}</p>
          <div role="group" aria-label={f.tabs} className="mt-2 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const on = !!form.tabs?.includes(tab.id);
              return (
                <Chip
                  key={tab.id}
                  on={on}
                  // Kept in the order of the tabs, whatever order they were picked in.
                  onClick={() =>
                    set({ tabs: tabs.map(({ id }) => id).filter((id) => (id === tab.id ? !on : form.tabs?.includes(id))) })
                  }
                >
                  {tab.label}
                </Chip>
              );
            })}
          </div>
        </div>
      )}

      <DateField label={f.start} value={form.start} error={errors.start} onChange={(start) => set({ start })} />

      <Choice title={f.state} value={standing} options={f.states} notes={f.stateNotes} onChange={setStanding}>
        {standing === "ended" && <DateField label={f.end} value={end} error={errors.end} onChange={setEnd} />}
        {standing === "paused" && <DateField label={f.paused} value={paused} error={errors.paused} onChange={setPaused} />}
      </Choice>

      <Text label={f.note} hint={f.noteHint} rows={4} value={form.note} onChange={(note) => set({ note })} />

      {steps && (
        <TextList
          label={f.steps}
          hint={f.stepsHint}
          values={form.steps ?? []}
          onChange={(next) => set({ steps: next })}
          one={f.step}
          add={f.addStep}
        />
      )}

      {link && (
        <div className="space-y-3 rounded-2xl border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{f.link}</p>
            <TextLink onClick={() => setLink(false)}>{f.removeLink}</TextLink>
          </div>
          <Line
            label={s.fields.linkWord}
            value={form.link?.label ?? ""}
            onChange={(label) => set({ link: { label, href: form.link?.href ?? "" } })}
          />
          <Line
            label={s.fields.linkAddress}
            error={errors.link}
            value={form.link?.href ?? ""}
            example={s.fields.linkAddressExample}
            inputMode="url"
            onChange={(href) => set({ link: { label: form.link?.label ?? "", href } })}
          />
        </div>
      )}

      {marks && (
        <div>
          <p className="text-sm font-semibold">
            {f.marks} <span className="ml-1 font-mono text-xs font-medium text-muted">{markList.length}</span>
          </p>
          <p className="mt-1 text-sm leading-snug text-muted">{f.marksHint}</p>
          <ul className="mt-3 space-y-2">
            {markList.map((mark, index) => (
              <li key={index} className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/50 p-2">
                <input
                  aria-label={`${f.mark} ${index + 1}: ${f.year}`}
                  inputMode="numeric"
                  maxLength={4}
                  value={mark.year || ""}
                  onChange={(event) => setMark(index, { year: Number(event.target.value.replace(/\D/g, "")) })}
                  placeholder={f.year}
                  className="control-input w-24"
                />
                <input
                  aria-label={`${f.mark} ${index + 1}: ${f.markLabel}`}
                  value={mark.label}
                  onChange={(event) => setMark(index, { label: event.target.value })}
                  placeholder={f.markLabel}
                  className="control-input min-w-0 flex-1 basis-32"
                />
                <div className="flex gap-1.5">
                  {(["led", "supervised"] as const).map((kind) => (
                    <Chip key={kind} small on={mark.kind === kind} onClick={() => setMark(index, { kind })}>
                      {f.markKinds[kind]}
                    </Chip>
                  ))}
                </div>
                <IconButton
                  label={s.fields.remove(`${f.mark} ${index + 1}`)}
                  onClick={() => set({ marks: markList.filter((_, at) => at !== index) })}
                  className="ml-auto hover:text-[var(--danger)]"
                >
                  <Trash2 className="size-[1.125rem]" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          {errors.marks && (
            <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
              {errors.marks}
            </p>
          )}
          <AddButton onClick={() => set({ marks: [...markList, { year: THIS_YEAR, label: "", kind: "led" }] })}>{f.addMark}</AddButton>
        </div>
      )}

      {(!steps || !link || !marks) && (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {!steps && <TextLink onClick={() => setSteps(true)}>+ {f.addSteps}</TextLink>}
          {!link && <TextLink onClick={() => setLink(true)}>+ {f.addLink}</TextLink>}
          {!marks && <TextLink onClick={() => setMarks(true)}>+ {f.addMarks}</TextLink>}
        </div>
      )}

      <div className="space-y-4 rounded-2xl border border-line p-4">
        <Switch
          label={s.list.starred}
          hint={s.list.starredHint}
          checked={!!form.featured}
          onChange={(on) => set({ featured: on || undefined })}
        />
        <Switch
          label={s.list.hidden}
          hint={s.list.hiddenHint}
          checked={!!form.hidden}
          onChange={(on) => set({ hidden: on || undefined })}
        />
      </div>
    </EditorPanel>
  );
}

const star = { rule: t.rule(LATEST_ROLES), shownFirst: rolesShownFirst<RoleItem> };

/**
 * The Experience section: the roles as a list (its order is the order of the dial's
 * rings), then the section's heading and the names of the dial's three colours.
 */
export default function Experience() {
  const { content, change } = useDraft();
  const { experience } = content;
  const set = (patch: Partial<ExperienceContent>) =>
    change((now) => ({ ...now, experience: { ...now.experience, ...patch } }));

  type Edit = (now: ExperienceContent) => Partial<ExperienceContent>;
  const edit = (next: Edit) => change((now) => ({ ...now, experience: { ...now.experience, ...next(now.experience) } }));
  const removeTab = (id: string) => {
    const at = experience.tabs.findIndex((tab) => tab.id === id);
    const tab = experience.tabs[at];
    const held = new Map(experience.roles.map((role) => [role.id, role.tabs?.indexOf(id) ?? -1]));
    edit((now) => ({
      tabs: now.tabs.filter((other) => other.id !== id),
      roles: now.roles.map((role) => (role.tabs?.includes(id) ? { ...role, tabs: role.tabs.filter((other) => other !== id) } : role)),
    }));
    // Undone, the tab comes back to its place with the roles it held.
    return () =>
      edit((now) => ({
        tabs: inserted(now.tabs, at, tab),
        roles: now.roles.map((role) => {
          const place = held.get(role.id) ?? -1;
          return place < 0 ? role : { ...role, tabs: inserted(role.tabs ?? [], place, id) };
        }),
      }));
  };
  const tabNames = (role: RoleItem) => experience.tabs.filter((tab) => role.tabs?.includes(tab.id)).map((tab) => tab.label);

  return (
    <ListScreen
      lead={
        <TabsPanel
          tabs={experience.tabs.map((tab) => ({
            ...tab,
            count: experience.roles.filter((role) => role.tabs?.includes(tab.id)).length,
          }))}
          noun={t.noun}
          about={t.tabsAbout}
          onAdd={(label) => edit((now) => ({ tabs: [...now.tabs, { id: newId("tab"), label }] }))}
          onRename={(id, label) => edit((now) => ({ tabs: now.tabs.map((tab) => (tab.id === id ? { ...tab, label } : tab)) }))}
          onMove={(id, to) => edit((now) => ({ tabs: moved(now.tabs, now.tabs.findIndex((tab) => tab.id === id), to) }))}
          onRemove={removeTab}
        />
      }
      words={t}
      items={experience.roles}
      onChange={(edit) => change((now) => ({ ...now, experience: { ...now.experience, roles: edit(now.experience.roles) } }))}
      primary={(role) => role.title}
      secondary={(role) => [period(role), role.org, ...tabNames(role)].join(" · ")}
      searchText={(role) => `${role.title} ${role.org} ${role.note} ${role.start} ${tabNames(role).join(" ")}`}
      star={star}
      idPrefix="role"
      editor={({ item, onSave, onDelete, onClose }) => (
        <RoleEditor
          key={item?.id ?? "new"}
          role={item}
          trackNames={experience.tracks}
          tabs={experience.tabs}
          onSave={onSave}
          onDelete={onDelete}
          onClose={onClose}
        />
      )}
    >
      <div className="mt-10 space-y-6">
        <Panel title={s.fields.heading}>
          <Line label={s.fields.smallLine} value={experience.kicker} onChange={(kicker) => set({ kicker })} />
          <Line label={s.fields.headline} value={experience.headline} onChange={(headline) => set({ headline })} />
          <Text label={t.heading.lead} rows={3} value={experience.lead} onChange={(lead) => set({ lead })} />
        </Panel>

        <Panel title={t.legend.title}>
          <p className="text-sm leading-relaxed text-muted">{t.legend.about}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {tracks.map((track) => (
              <Line
                key={track.id}
                label={track.label}
                value={experience.tracks[track.id]}
                onChange={(name) => set({ tracks: { ...experience.tracks, [track.id]: name } })}
              />
            ))}
          </div>
        </Panel>
      </div>
    </ListScreen>
  );
}
