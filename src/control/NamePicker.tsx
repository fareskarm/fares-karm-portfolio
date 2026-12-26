import { useId, useState } from "react";
import { s } from "./strings";
import { Chip } from "./ui";

const t = s.editor;

/** Up to this many names are offered as buttons; a longer list is searched instead. */
const FEW = 8;

/**
 * Picks a name out of the ones the site already knows, or takes a new one. A short list
 * is a row of choices with "Other" at the end; a long one is a field that narrows the
 * choices as it is typed in.
 */
export default function NamePicker({
  label,
  hint,
  value,
  onChange,
  options,
  more = [],
  search,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (next: string) => void;
  /** The names offered first. */
  options: string[];
  /** Older names, offered once "Other" is picked. */
  more?: string[];
  /** The placeholder of the field when the list is long. */
  search?: string;
}) {
  const id = useId();
  const [other, setOther] = useState(() => !!value && !options.includes(value));
  // The field takes the cursor when "Other" is picked, not when the form opens on it.
  const [picked, setPicked] = useState(false);
  const head = (
    <>
      <label htmlFor={id} id={`${id}-label`} className="block text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm leading-snug text-muted">
          {hint}
        </p>
      )}
    </>
  );

  // No names to offer: a plain field.
  if (!options.length && !more.length)
    return (
      <div>
        {head}
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t.otherExample}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="control-input mt-2"
        />
      </div>
    );

  if (options.length > FEW) {
    const typed = value.trim().toLowerCase();
    const exact = options.some((option) => option.toLowerCase() === typed);
    const matches = typed && !exact ? options.filter((option) => option.toLowerCase().includes(typed)) : options;
    return (
      <div>
        {head}
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={search ?? t.otherExample}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="control-input mt-2"
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {matches.slice(0, FEW).map((option) => (
            <Chip key={option} small on={option === value} onClick={() => onChange(option === value ? "" : option)}>
              {option}
            </Chip>
          ))}
          {matches.length > FEW && <span className="px-1 text-sm text-muted">{t.moreNames(matches.length - FEW)}</span>}
          {typed && !matches.length && <span className="text-sm text-muted">{t.newName(value.trim())}</span>}
        </div>
      </div>
    );
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      {head}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option}
            on={!other && option === value}
            onClick={() => {
              setOther(false);
              onChange(!other && option === value ? "" : option);
            }}
          >
            {option}
          </Chip>
        ))}
        <Chip
          on={other}
          onClick={() => {
            // Leaving "Other" empties the field; entering it keeps nothing picked above.
            onChange("");
            setOther(!other);
            setPicked(true);
          }}
        >
          {t.other}
        </Chip>
      </div>
      {other && (
        <>
          <input
            id={id}
            autoFocus={picked}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={t.otherExample}
            className="control-input mt-2.5"
          />
          {more.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-sm text-muted">{t.earlier}</span>
              {more.map((option) => (
                <Chip key={option} small on={option === value} onClick={() => onChange(option === value ? "" : option)}>
                  {option}
                </Chip>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
