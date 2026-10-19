"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { KeyHint } from "./KeyHint";
import { BookIcon, ChecklistIcon, PlusIcon } from "./icons";

/** "New" (+) button and its dropdown: a blank evaluation, or a new category (stored as a collection). */
export function NewMenu({ onAddCategory }: { onAddCategory: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // A popover opens in the top layer, so place it under the button, right-aligned, just before it shows.
  useEffect(() => {
    const m = menu.current;
    if (!m) return;
    const place = (e: Event) => {
      if ((e as ToggleEvent).newState !== "open" || !button.current) return;
      const r = button.current.getBoundingClientRect();
      m.style.top = `${r.bottom + 6}px`;
      m.style.right = `${document.documentElement.clientWidth - r.right}px`;
    };
    m.addEventListener("beforetoggle", place);
    return () => m.removeEventListener("beforetoggle", place);
  }, []);

  return (
    <>
      <button ref={button} type="button" className="ib" popoverTarget="new-menu" aria-label="New" title="New">
        <PlusIcon size={18} />
      </button>
      <div ref={menu} id="new-menu" popover="auto" className="raised menu">
        <Link href="/evals/new" className="menu-item" aria-keyshortcuts="e">
          <ChecklistIcon size={16} />
          <span style={{ flex: 1 }}>Evaluation</span>
          <KeyHint keys={["E"]} />
        </Link>
        <button
          type="button"
          className="menu-item"
          aria-keyshortcuts="c"
          onClick={() => {
            menu.current?.hidePopover();
            onAddCategory();
          }}
        >
          <BookIcon size={16} />
          <span style={{ flex: 1 }}>Category</span>
          <KeyHint keys={["C"]} />
        </button>
      </div>
    </>
  );
}
