"use client";
import { useId, useMemo, useRef, useState } from "react";

// Free-text field with a small suggestion dropdown. Anything typed is accepted, listed or not.
export default function SuggestInput({ suggestions, name, placeholder, required, defaultValue = "", maxLength = 60, label }: {
  suggestions: string[]; name: string; placeholder?: string; required?: boolean; defaultValue?: string; maxLength?: number; label?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const ref = useRef<HTMLInputElement>(null);

  const shown = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return suggestions.slice(0, 8);
    const starts = suggestions.filter((s) => s.toLowerCase().startsWith(q));
    const inside = suggestions.filter((s) => !s.toLowerCase().startsWith(q) && s.toLowerCase().includes(q));
    return [...starts, ...inside].slice(0, 8);
  }, [value, suggestions]);

  const pick = (s: string) => { setValue(s); setOpen(false); setActive(-1); ref.current?.focus(); };
  const typedIsNew = value.trim() !== "" && !suggestions.some((s) => s.toLowerCase() === value.trim().toLowerCase());

  return (
    <div className="combo">
      <input
        ref={ref} name={name} value={value} required={required} maxLength={maxLength} autoComplete="off" role="combobox"
        aria-label={label} aria-expanded={open} aria-controls={listId} aria-autocomplete="list" placeholder={placeholder}
        onChange={(e) => { setValue(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          else if (e.key === "Enter" && open && active >= 0 && shown[active]) { e.preventDefault(); pick(shown[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && (shown.length > 0 || typedIsNew) && (
        <ul id={listId} role="listbox" className="combo-list">
          {shown.map((s, i) => (
            <li key={s} role="option" aria-selected={i === active} className={i === active ? "on" : ""} onMouseDown={(e) => { e.preventDefault(); pick(s); }}>{s}</li>
          ))}
          {typedIsNew && <li className="combo-hint" role="presentation">Not listed? That's fine. It will be saved as typed.</li>}
        </ul>
      )}
    </div>
  );
}
