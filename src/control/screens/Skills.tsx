import { useState } from "react";
import { GripVertical, Trash2 } from "lucide-react";
import { toolCount, type SkillGroup, type ToolGroupItem, type ToolItem, type ToolkitContent } from "@/content/parts";
import { useDraft } from "../draftContext";
import { AddButton, EditorPanel, Line, TextLink, TextList } from "../fields";
import PictureTools from "../PictureTools";
import { s } from "../strings";
import { Chip, IconButton, Panel, Switch, TabRow } from "../ui";
import { useSortable } from "../useSortable";
import ListScreen from "./ListScreen";

const t = s.skills;
const f = t.fields;

const newId = () => `tool-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** The two switches every group ends with. */
function Hidden({ hidden, onChange }: { hidden: boolean; onChange: (next: boolean) => void }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <Switch label={s.list.hidden} hint={s.list.hiddenHint} checked={hidden} onChange={onChange} />
    </div>
  );
}

const emptySkills: SkillGroup = { id: "", title: "", items: [] };

/** One group of skills: its name and the skills in it. */
function SkillEditor({
  group,
  onSave,
  onDelete,
  onClose,
}: {
  group: SkillGroup | null;
  onSave: (next: SkillGroup) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const before = group ?? emptySkills;
  const [form, setForm] = useState(before);
  const [tried, setTried] = useState(false);
  const built: SkillGroup = { ...form, title: form.title.trim(), items: form.items.map((item) => item.trim()).filter(Boolean) };

  return (
    <EditorPanel
      title={group ? t.skill.editTitle : t.skill.newTitle}
      dirty={JSON.stringify(built) !== JSON.stringify(before)}
      saveLabel={group ? s.list.save : t.skill.add}
      removeLabel={group ? t.skill.remove : undefined}
      onSave={() => {
        setTried(true);
        if (built.title && built.items.length) onSave(built);
      }}
      onDelete={onDelete}
      onClose={onClose}
    >
      <Line
        label={f.name}
        error={tried && !built.title ? t.errors.title : undefined}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
      />
      <div>
        <TextList
          label={f.skills}
          values={form.items}
          onChange={(items) => setForm({ ...form, items })}
          one={f.skill}
          add={f.addSkill}
        />
        {tried && !built.items.length && (
          <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
            {t.errors.items}
          </p>
        )}
      </div>
      <Hidden hidden={!!form.hidden} onChange={(on) => setForm({ ...form, hidden: on || undefined })} />
    </EditorPanel>
  );
}

const emptyTools: ToolGroupItem = { id: "", title: "", items: [] };

/** One group of tools: its name, and each tool with its logo. A logo is asked for only once he adds one. */
function ToolEditor({
  group,
  onSave,
  onDelete,
  onClose,
}: {
  group: ToolGroupItem | null;
  onSave: (next: ToolGroupItem) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const before = group ?? emptyTools;
  const [form, setForm] = useState(before);
  const [tried, setTried] = useState(false);
  // The tools whose logo is being chosen now.
  const [asked, setAsked] = useState<string[]>([]);
  const [fresh, setFresh] = useState("");
  const setItems = (edit: (list: ToolItem[]) => ToolItem[]) => setForm((now) => ({ ...now, items: edit(now.items) }));
  const patch = (id: string, change: Partial<ToolItem>) =>
    setItems((list) => list.map((tool) => (tool.id === id ? { ...tool, ...change } : tool)));

  const sortable = useSortable((id, to) =>
    setItems((list) => {
      const from = list.findIndex((tool) => tool.id === id);
      if (from < 0 || from === to) return list;
      const next = [...list];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    }),
  );

  const built: ToolGroupItem = {
    ...form,
    title: form.title.trim(),
    items: form.items.map((tool) => ({ ...tool, name: tool.name.trim(), logo: tool.logo || undefined })),
  };
  const unnamed = built.items.some((tool) => !tool.name);

  return (
    <EditorPanel
      title={group ? t.tool.editTitle : t.tool.newTitle}
      dirty={JSON.stringify(built) !== JSON.stringify(before)}
      saveLabel={group ? s.list.save : t.tool.add}
      removeLabel={group ? t.tool.remove : undefined}
      onSave={() => {
        setTried(true);
        if (built.title && built.items.length && !unnamed) onSave(built);
      }}
      onDelete={onDelete}
      onClose={onClose}
    >
      <Line
        label={f.name}
        error={tried && !built.title ? t.errors.title : undefined}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
      />

      <div>
        <p className="text-sm font-semibold">
          {f.tools} <span className="ml-1 font-mono text-xs font-medium text-muted">{form.items.length}</span>
        </p>
        <p className="mt-1 text-sm leading-snug text-muted">{f.noLogo}</p>
        <ul ref={sortable.listRef} className="mt-3 space-y-2">
          {form.items.map((tool, index) => {
            const name = tool.name.trim() || `${f.tool} ${index + 1}`;
            const lifted = sortable.dragging === tool.id;
            const choosing = asked.includes(tool.id);
            return (
              <li
                key={tool.id}
                data-row={tool.id}
                className={`rounded-2xl border bg-surface/50 p-2 transition-[box-shadow,border-color] ${
                  lifted ? "relative z-10 border-accent shadow-2xl" : "border-line"
                }`}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={s.fields.move(name)}
                    title={s.fields.move(name)}
                    {...sortable.handle(tool.id)}
                    className={`grid h-11 w-7 shrink-0 place-items-center rounded-lg text-muted outline-offset-2 hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${
                      lifted ? "cursor-grabbing" : "cursor-grab"
                    }`}
                  >
                    <GripVertical className="size-5" aria-hidden />
                  </button>
                  {/* The same white disc the site puts every logo on. */}
                  {tool.logo && (
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white ring-1 ring-black/10">
                      <img src={tool.logo} alt="" className="size-5 object-contain" />
                    </span>
                  )}
                  <input
                    aria-label={`${name}: ${f.toolName}`}
                    autoFocus={fresh === tool.id}
                    value={tool.name}
                    onChange={(event) => patch(tool.id, { name: event.target.value })}
                    placeholder={f.toolName}
                    className="control-input min-w-0 flex-1"
                  />
                  <IconButton
                    label={s.fields.remove(name)}
                    onClick={() => setItems((list) => list.filter((other) => other.id !== tool.id))}
                    className="hover:text-[var(--danger)]"
                  >
                    <Trash2 className="size-[1.125rem]" aria-hidden />
                  </IconButton>
                </div>
                {/* The logo is one line until it is asked for: the disc above already shows it. */}
                <div className="mt-1 pl-8">
                  {choosing ? (
                    <div className="pb-1">
                      <PictureTools
                        onPick={(logo) => {
                          patch(tool.id, { logo });
                          setAsked((now) => now.filter((id) => id !== tool.id));
                        }}
                      />
                      <p className="mt-2">
                        <TextLink onClick={() => setAsked((now) => now.filter((id) => id !== tool.id))}>{s.list.cancel}</TextLink>
                      </p>
                    </div>
                  ) : (
                    <p className="flex flex-wrap gap-x-5 gap-y-1">
                      <TextLink onClick={() => setAsked((now) => [...now, tool.id])}>
                        {tool.logo ? f.changeLogo : `+ ${f.addLogo}`}
                      </TextLink>
                      {tool.logo && <TextLink onClick={() => patch(tool.id, { logo: undefined })}>{f.removeLogo}</TextLink>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {tried && (!built.items.length || unnamed) && (
          <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
            {built.items.length ? t.errors.tool : t.errors.items}
          </p>
        )}
        <AddButton
          onClick={() => {
            const id = newId();
            setFresh(id);
            setItems((list) => [...list, { id, name: "" }]);
          }}
        >
          {f.addTool}
        </AddButton>
      </div>

      <Hidden hidden={!!form.hidden} onChange={(on) => setForm({ ...form, hidden: on || undefined })} />
    </EditorPanel>
  );
}

/**
 * Skills and tools: two lists of groups under one heading, switched by the tabs over the
 * list. Under either list sits the heading the section opens with.
 */
export default function Skills() {
  const { content, change } = useDraft();
  const { toolkit } = content;
  const [tab, setTab] = useState<"skills" | "tools">("skills");
  const set = (patch: Partial<ToolkitContent>) => change((now) => ({ ...now, toolkit: { ...now.toolkit, ...patch } }));

  const tabs = (
    <TabRow label={t.tabsLabel} className="mt-8">
      {(["skills", "tools"] as const).map((name) => (
        <Chip key={name} on={tab === name} onClick={() => setTab(name)}>
          {t.tabs[name]}
          <span className="ml-2 font-mono text-xs font-medium opacity-70">
            {name === "skills" ? toolkit.skills.length : toolCount(toolkit)}
          </span>
        </Chip>
      ))}
    </TabRow>
  );

  const heading = (
    <div className="mt-10">
      <Panel title={s.fields.heading}>
        <Line label={s.fields.smallLine} value={toolkit.kicker} onChange={(kicker) => set({ kicker })} />
        <Line label={s.fields.headline} value={toolkit.headline} onChange={(headline) => set({ headline })} />
      </Panel>
    </div>
  );

  return tab === "skills" ? (
    <ListScreen
      key="skills"
      words={t.skill}
      items={toolkit.skills}
      onChange={(edit) => change((now) => ({ ...now, toolkit: { ...now.toolkit, skills: edit(now.toolkit.skills) } }))}
      primary={(group) => group.title}
      secondary={(group) => group.items.join(" · ")}
      searchText={(group) => `${group.title} ${group.items.join(" ")}`}
      idPrefix="skill"
      lead={tabs}
      editor={({ item, onSave, onDelete, onClose }) => (
        <SkillEditor key={item?.id ?? "new"} group={item} onSave={onSave} onDelete={onDelete} onClose={onClose} />
      )}
    >
      {heading}
    </ListScreen>
  ) : (
    <ListScreen
      key="tools"
      words={t.tool}
      items={toolkit.tools}
      onChange={(edit) => change((now) => ({ ...now, toolkit: { ...now.toolkit, tools: edit(now.toolkit.tools) } }))}
      primary={(group) => group.title}
      secondary={(group) => group.items.map((tool) => tool.name).join(" · ")}
      searchText={(group) => `${group.title} ${group.items.map((tool) => tool.name).join(" ")}`}
      idPrefix="tools"
      lead={tabs}
      editor={({ item, onSave, onDelete, onClose }) => (
        <ToolEditor key={item?.id ?? "new"} group={item} onSave={onSave} onDelete={onDelete} onClose={onClose} />
      )}
    >
      {heading}
    </ListScreen>
  );
}
