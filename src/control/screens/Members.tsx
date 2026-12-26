import { useEffect, useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { backend, type Member, type Role, type Team } from "../data/backend";
import { EditorPanel, Line, TextLink } from "../fields";
import { setViewAs, useSession } from "../marks";
import { nav, screens } from "../nav";
import { go } from "../route";
import { s } from "../strings";
import { Chip, Choice, Dialog, IconButton, Panel, ScreenHead, SearchBox, Switch, TabRow } from "../ui";

const t = s.members;

const emailGood = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** What a role lets a member do, in a line. */
const powers = (role: Role) => `${t.opens(role.areas.length, screens.length)} · ${role.publish ? t.canPublish : t.noPublish}`;

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/15 font-display text-base font-extrabold uppercase text-accent" aria-hidden>
      {name.trim().charAt(0) || "?"}
    </span>
  );
}

const Tag = ({ children }: { children: string }) => (
  <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.12em]">{children}</span>
);

/** A member's account: who they are, their role, and how their password is handled. */
function MemberEditor({
  member,
  team,
  onSave,
  onDelete,
  onClose,
  onNeedsSignIn,
}: {
  member: Member | null;
  team: Team;
  /** With a first password where their account is still to be made. Resolves with what went wrong, if anything did. */
  onSave: (member: Member, password: string) => Promise<string>;
  onDelete: () => void;
  onClose: () => void;
  onNeedsSignIn: () => void;
}) {
  const remote = backend?.kind === "remote";
  // The account at the sign-in service is made with the first password, on save.
  const makes = remote && !member?.uid;
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState<"" | "sent" | "failed">("");
  const [draft, setDraft] = useState<Member>(
    () => member ?? { id: newId("member"), name: "", email: "", role: team.roles[0]?.id ?? "", mustChange: true, added: Date.now() },
  );
  const [dirty, setDirty] = useState(false);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Member>) => {
    setDraft((now) => ({ ...now, ...patch }));
    setDirty(true);
  };

  const email = draft.email.trim().toLowerCase();
  const errors = {
    name: draft.name.trim() ? "" : t.member.nameError,
    email: !emailGood(email)
      ? t.member.emailError
      : team.members.some((other) => other.id !== draft.id && other.email.toLowerCase() === email)
        ? t.member.emailTaken
        : "",
    role: team.roles.some((role) => role.id === draft.role) ? "" : t.member.roleError,
    password: makes && password.length < 8 ? t.member.firstError : "",
  };
  const role = team.roles.find((other) => other.id === draft.role);

  return (
    <EditorPanel
      title={member ? t.member.editTitle : t.member.newTitle}
      dirty={dirty || !!password}
      saveLabel={t.member.save}
      removeLabel={member ? t.member.remove : undefined}
      onDelete={onDelete}
      onClose={onClose}
      onSave={async () => {
        setTried(true);
        if (busy || errors.name || errors.email || errors.role || errors.password) return;
        setBusy(true);
        setProblem(await onSave({ ...draft, name: draft.name.trim(), email }, makes ? password : ""));
        setBusy(false);
      }}
    >
      <Line label={t.member.name} error={tried ? errors.name : undefined} value={draft.name} onChange={(name) => set({ name })} />
      <Line
        label={t.member.email}
        hint={t.member.emailHint}
        error={tried || (email && errors.email === t.member.emailTaken) ? errors.email : undefined}
        value={draft.email}
        example={s.login.emailExample}
        inputMode="email"
        onChange={(next) => set({ email: next.trim() })}
      />

      {team.roles.length === 0 ? (
        <p className="text-sm font-medium text-[var(--danger)]">{t.member.noRoles}</p>
      ) : (
        <div>
          <Choice
            title={t.member.role}
            value={draft.role}
            options={Object.fromEntries(team.roles.map((option) => [option.id, option.name]))}
            notes={role ? { [role.id]: powers(role) } : undefined}
            onChange={(next: string) => set({ role: next })}
          />
          {tried && errors.role && (
            <p role="alert" className="mt-1.5 text-sm font-medium text-[var(--danger)]">
              {errors.role}
            </p>
          )}
        </div>
      )}

      <Switch
        label={t.member.mustChange}
        hint={t.member.mustChangeHint}
        checked={draft.mustChange}
        onChange={(mustChange) => set({ mustChange })}
      />
      {member && <Switch label={t.member.paused} hint={t.member.pausedHint} checked={!!draft.paused} onChange={(paused) => set({ paused })} />}

      <div>
        <p className="text-sm font-semibold">{t.member.password}</p>
        {!remote && <p className="mt-1 text-sm leading-relaxed text-muted">{t.off.body}</p>}
        {makes && (
          <div className="mt-3">
            {/* Shown as typed: he gives it to the member himself. It goes to the accounts service and is kept nowhere here. */}
            <Line
              label={t.member.first}
              hint={t.member.firstHint}
              error={(tried && errors.password) || problem || undefined}
              value={password}
              onChange={(next) => {
                setPassword(next);
                setProblem("");
              }}
            />
          </div>
        )}
        {remote && member?.uid && (
          <div className="mt-1">
            <p className="text-sm leading-relaxed text-muted">{t.member.hasAccount}</p>
            <button
              type="button"
              onClick={() =>
                backend?.team.sendReset(member.id).then(
                  () => setReset("sent"),
                  () => setReset("failed"),
                )
              }
              className="btn btn-line mt-3 rounded-full px-4 py-2 text-sm font-semibold"
            >
              {t.member.sendReset}
            </button>
            {reset && (
              <p role="status" className={`mt-2 text-sm font-medium ${reset === "failed" ? "text-[var(--danger)]" : "text-accent"}`}>
                {reset === "sent" ? t.member.resetSent : t.member.resetFailed}
              </p>
            )}
          </div>
        )}
        {!remote && member && (
          <div className="mt-3 flex flex-wrap gap-2">
            {/* The field for a new password comes with the accounts service: nothing here ever holds one. */}
            <button type="button" onClick={onNeedsSignIn} className="btn btn-line rounded-full px-4 py-2 text-sm font-semibold">
              {t.member.setPassword}
            </button>
            <button
              type="button"
              onClick={() => backend?.team.sendReset(member.id).catch(onNeedsSignIn)}
              className="btn btn-line rounded-full px-4 py-2 text-sm font-semibold"
            >
              {t.member.sendReset}
            </button>
          </div>
        )}
      </div>
    </EditorPanel>
  );
}

/** A role: its name, the screens it opens (picked group by group), and whether it publishes. */
function RoleEditor({
  role,
  used,
  onSave,
  onDelete,
  onClose,
  onViewAs,
}: {
  role: Role | null;
  used: number;
  onSave: (role: Role) => void;
  onDelete: () => void;
  onClose: () => void;
  onViewAs: (role: Role) => void;
}) {
  const [draft, setDraft] = useState<Role>(() => role ?? { id: newId("role"), name: "", areas: [], publish: false });
  const [dirty, setDirty] = useState(false);
  const [tried, setTried] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const set = (patch: Partial<Role>) => {
    setDraft((now) => ({ ...now, ...patch }));
    setDirty(true);
  };
  const toggle = (id: string) => set({ areas: draft.areas.includes(id) ? draft.areas.filter((area) => area !== id) : [...draft.areas, id] });

  return (
    <EditorPanel
      title={role ? t.role.editTitle : t.role.newTitle}
      dirty={dirty}
      saveLabel={t.role.save}
      removeLabel={role ? t.role.remove : undefined}
      onDelete={() => (used ? setBlocked(true) : onDelete())}
      onClose={onClose}
      onSave={() => {
        setTried(true);
        if (!draft.name.trim() || draft.areas.length === 0) return;
        // Kept in the menu's order, whatever order they were picked in.
        onSave({ ...draft, name: draft.name.trim(), areas: screens.map((screen) => screen.id as string).filter((id) => draft.areas.includes(id)) });
      }}
    >
      <Line
        label={t.role.name}
        error={tried && !draft.name.trim() ? t.role.nameError : undefined}
        value={draft.name}
        example={t.role.nameExample}
        onChange={(name) => set({ name })}
      />

      <div>
        <p className="text-sm font-semibold">{t.role.areas}</p>
        <p className="mt-1 text-sm leading-snug text-muted">{t.role.areasHint}</p>
        <div className="mt-4 space-y-5">
          {nav.map((group) => {
            const ids = group.items.map((item) => item.id as string);
            return (
              <div key={group.title}>
                <p className="flex items-center gap-3 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted">
                  {group.title}
                  <span className="flex gap-3 font-sans text-xs normal-case tracking-normal">
                    <TextLink onClick={() => set({ areas: [...new Set([...draft.areas, ...ids])] })}>{t.role.all}</TextLink>
                    <TextLink onClick={() => set({ areas: draft.areas.filter((area) => !ids.includes(area)) })}>{t.role.clear}</TextLink>
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <Chip key={item.id} small on={draft.areas.includes(item.id)} onClick={() => toggle(item.id)}>
                      {s.nav[item.id].label}
                    </Chip>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {tried && draft.areas.length === 0 && (
          <p role="alert" className="mt-3 text-sm font-medium text-[var(--danger)]">
            {t.role.areasError}
          </p>
        )}
      </div>

      <Switch label={t.role.publish} hint={t.role.publishHint} checked={draft.publish} onChange={(publish) => set({ publish })} />

      {role && !dirty && (
        <button
          type="button"
          onClick={() => onViewAs(role)}
          className="btn btn-line inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold"
        >
          <Eye className="size-4" aria-hidden />
          {t.role.viewAs}
        </button>
      )}
      {blocked && (
        // It is the last thing in a long panel, under the fold: brought into view, or the
        // press on "Delete role" looks like it did nothing.
        <p
          role="alert"
          ref={(node) => node?.scrollIntoView({ block: "nearest", behavior: "smooth" })}
          className="text-sm font-medium text-[var(--danger)]"
        >
          {t.role.inUse(used)}
        </p>
      )}
    </EditorPanel>
  );
}

type Editing = { kind: "member"; member: Member | null } | { kind: "role"; role: Role | null };

/**
 * The team: accounts on one tab, roles on the other. A role is a list of the screens it
 * opens and whether it may publish; "See the dashboard as this role" shows exactly what a
 * member with it would get. Until sign-in is connected the accounts are records only, and
 * no password is ever kept here.
 */
export default function Members() {
  const session = useSession();
  const [team, setTeam] = useState<Team | null>(null);
  const [tab, setTab] = useState<"members" | "roles">("members");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  // A role has no draft and no history behind it: deleting one asks first, like a member.
  const [droppingRole, setDroppingRole] = useState<Role | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  useEffect(() => {
    void backend?.team.load().then(setTeam);
  }, []);

  if (!team) return <ScreenHead kicker={s.groups.team} title={t.title} lead={t.lead} />;

  const save = (next: Team) => {
    setTeam(next);
    return backend?.team.save(next);
  };
  const roleOf = (member: Member) => team.roles.find((role) => role.id === member.role);
  const usedBy = (role: Role) => team.members.filter((member) => member.role === role.id).length;
  const wanted = query.trim().toLowerCase();
  const members = team.members.filter((member) => `${member.name} ${member.email} ${roleOf(member)?.name ?? ""}`.toLowerCase().includes(wanted));
  const roles = team.roles.filter((role) => role.name.toLowerCase().includes(wanted));
  const row = "flex flex-wrap items-center gap-x-4 gap-y-2 p-4";

  return (
    <div>
      <ScreenHead kicker={s.groups.team} title={t.title} lead={t.lead} />
      {backend?.kind !== "remote" && (
        <p className="mt-4 max-w-2xl rounded-2xl border border-dashed border-line px-4 py-3 text-sm leading-relaxed text-muted">{t.local}</p>
      )}

      <TabRow label={t.title} className="mt-8">
        {(["members", "roles"] as const).map((option) => (
          <Chip
            key={option}
            on={option === tab}
            onClick={() => {
              setTab(option);
              setQuery("");
            }}
          >
            {t.tabs[option]} · {option === "members" ? team.members.length + 1 : team.roles.length}
          </Chip>
        ))}
      </TabRow>

      <div className="mt-6">
        <Panel>
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox value={query} onChange={setQuery} label={tab === "members" ? t.member.search : t.role.search} className="mr-auto" />
            <button
              type="button"
              onClick={() => setEditing(tab === "members" ? { kind: "member", member: null } : { kind: "role", role: null })}
              className="btn btn-solid inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4 text-sm font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Plus className="size-4" aria-hidden />
              {tab === "members" ? t.member.add : t.role.add}
            </button>
          </div>

          {tab === "members" ? (
            <>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-bg">
                {!wanted && (
                  <li className={row}>
                    <Avatar name={session.name} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {session.name} <Tag>{t.owner}</Tag>
                      </p>
                      <p className="mt-0.5 text-sm text-muted">{t.ownerNote}</p>
                    </div>
                  </li>
                )}
                {members.map((member) => {
                  const role = roleOf(member);
                  return (
                    <li key={member.id} className={`${row} ${member.paused ? "opacity-60" : ""}`}>
                      <Avatar name={member.name} />
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          <span className="truncate">{member.name}</span>
                          <Tag>{role?.name ?? t.member.noRole}</Tag>
                          {member.paused && <Tag>{t.member.pausedFlag}</Tag>}
                          {backend?.kind === "remote" && !member.uid && <Tag>{t.member.noAccount}</Tag>}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-muted">{member.email}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {role ? powers(role) : ""}
                          {member.mustChange ? ` · ${t.member.firstFlag}` : ""}
                        </p>
                      </div>
                      <IconButton label={`${s.list.edit}: ${member.name}`} onClick={() => setEditing({ kind: "member", member })}>
                        <Pencil className="size-[1.125rem]" aria-hidden />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
              {team.members.length === 0 ? (
                <p className="text-muted">{t.member.none}</p>
              ) : (
                members.length === 0 && <p className="text-muted">{t.member.nothing}</p>
              )}
            </>
          ) : (
            <>
              {roles.length > 0 && (
                <ul className="divide-y divide-line rounded-2xl border border-line bg-bg">
                  {roles.map((role) => (
                    <li key={role.id} className={row}>
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="truncate font-semibold">{role.name}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {powers(role)} · {t.role.used(usedBy(role))}
                        </p>
                        <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted">
                          {screens
                            .filter((screen) => role.areas.includes(screen.id))
                            .map((screen) => s.nav[screen.id].label)
                            .join(", ")}
                        </p>
                      </div>
                      <IconButton
                        label={`${t.role.viewAs}: ${role.name}`}
                        onClick={() => {
                          setViewAs(role);
                          go(role.areas[0]);
                        }}
                      >
                        <Eye className="size-[1.125rem]" aria-hidden />
                      </IconButton>
                      <IconButton label={`${s.list.edit}: ${role.name}`} onClick={() => setEditing({ kind: "role", role })}>
                        <Pencil className="size-[1.125rem]" aria-hidden />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}
              {team.roles.length === 0 ? <p className="text-muted">{t.role.none}</p> : roles.length === 0 && <p className="text-muted">{t.role.nothing}</p>}
            </>
          )}
        </Panel>
      </div>

      {editing?.kind === "member" && (
        <MemberEditor
          key={editing.member?.id ?? "new"}
          member={editing.member}
          team={team}
          onClose={() => setEditing(null)}
          onNeedsSignIn={() => setNeedsSignIn(true)}
          onDelete={() => setRemoving(editing.member)}
          onSave={async (member, password) => {
            try {
              // By id, not by "was it new": a save that could not make the account is tried again.
              await save({
                ...team,
                members: team.members.some((other) => other.id === member.id)
                  ? team.members.map((other) => (other.id === member.id ? member : other))
                  : [...team.members, member],
              });
              // Their account is made with the first password, and the member is tied to it.
              if (password && backend) {
                await backend.team.setPassword(member.id, password, member.mustChange);
                setTeam(await backend.team.load());
              }
            } catch (problem) {
              // Saved as a member all the same: the panel stays open on it, to try again.
              const word = problem instanceof Error ? problem.message : "";
              return t.member.accountErrors[word] ?? t.member.accountErrors.failed;
            }
            setEditing(null);
            return "";
          }}
        />
      )}
      {editing?.kind === "role" && (
        <RoleEditor
          key={editing.role?.id ?? "new"}
          role={editing.role}
          used={editing.role ? usedBy(editing.role) : 0}
          onClose={() => setEditing(null)}
          onViewAs={(role) => {
            setEditing(null);
            setViewAs(role);
            go(role.areas[0]);
          }}
          onDelete={() => setDroppingRole(editing.role ?? null)}
          onSave={(role) => {
            save({ ...team, roles: editing.role ? team.roles.map((other) => (other.id === role.id ? role : other)) : [...team.roles, role] });
            setEditing(null);
          }}
        />
      )}

      {removing && (
        <Dialog
          title={t.member.removeTitle(removing.name)}
          onClose={() => setRemoving(null)}
          actions={
            <>
              <button type="button" onClick={() => setRemoving(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.list.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  save({ ...team, members: team.members.filter((other) => other.id !== removing.id) });
                  setRemoving(null);
                  setEditing(null);
                }}
                className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg"
              >
                {t.member.remove}
              </button>
            </>
          }
        >
          {t.member.removeBody}
        </Dialog>
      )}
      {droppingRole && (
        <Dialog
          title={t.role.removeTitle(droppingRole.name)}
          onClose={() => setDroppingRole(null)}
          actions={
            <>
              <button type="button" onClick={() => setDroppingRole(null)} className="btn btn-line rounded-full px-5 py-2.5 text-sm font-semibold">
                {s.list.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  save({ ...team, roles: team.roles.filter((other) => other.id !== droppingRole.id) });
                  setDroppingRole(null);
                  setEditing(null);
                }}
                className="rounded-full bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-bg"
              >
                {t.role.remove}
              </button>
            </>
          }
        >
          {t.role.removeBody}
        </Dialog>
      )}
      {needsSignIn && (
        <Dialog
          title={t.off.title}
          onClose={() => setNeedsSignIn(false)}
          actions={
            <button type="button" onClick={() => setNeedsSignIn(false)} className="btn btn-solid rounded-full px-5 py-2.5 text-sm font-semibold">
              {s.bar.gotIt}
            </button>
          }
        >
          {t.off.body}
        </Dialog>
      )}
    </div>
  );
}
