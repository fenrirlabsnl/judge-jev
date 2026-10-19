"use client";

import { useRef, useState } from "react";
import { SearchIcon } from "./icons";
import { useHotkeys } from "./useHotkeys";

/**
 * A toolbar search: the magnifying glass grows into a text field when pressed.
 * It folds away again when it loses focus empty, or on Escape (which also clears it). `/` opens it from anywhere on the page.
 */
export function SearchToggle({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const expanded = open || value !== "";
  const focus = () => {
    setOpen(true);
    input.current?.focus();
  };
  useHotkeys({ "/": focus });

  return (
    <div className="search-toggle" data-open={expanded}>
      <button
        type="button"
        className="ib"
        aria-label={label}
        title={`${label} (/)`}
        aria-keyshortcuts="/"
        aria-expanded={expanded}
        onClick={focus}
      >
        <SearchIcon size={17} />
      </button>
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          onChange("");
          setOpen(false);
          e.currentTarget.blur();
        }}
        placeholder={`${label}…`}
        aria-label={label}
        tabIndex={expanded ? 0 : -1}
      />
    </div>
  );
}
