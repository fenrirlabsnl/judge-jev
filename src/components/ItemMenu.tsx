"use client";

import * as Popover from "@radix-ui/react-popover";
import { useId, useRef, useState, useTransition } from "react";
import { EllipsisIcon, PencilIcon, TrashIcon, XIcon } from "./icons";

/**
 * A "…" menu with Edit and Delete, for a category or an evaluation. Delete asks first in an in-app dialog;
 * the browser's own confirm() is blocked in some embedded browsers, which silently cancelled every delete.
 */
export function ItemMenu({ name, onEdit, deleteNote, onDelete, className }: {
  name: string;
  onEdit: () => void;
  /** What deleting does, shown under the question. */
  deleteNote: string;
  onDelete: () => Promise<{ error?: string }>;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const askToDelete = () => {
    setOpen(false);
    setError(null);
    dialog.current?.showModal();
  };
  const remove = () =>
    startTransition(async () => {
      const r = await onDelete();
      if (r.error) setError(r.error);
      else dialog.current?.close();
    });

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button type="button" className={`ib${className ? ` ${className}` : ""}`} aria-label={`${name} options`} title="Options" disabled={pending}>
            <EllipsisIcon size={18} />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="raised menu-panel" align="end" sideOffset={6}>
            <button type="button" className="menu-item" onClick={() => { setOpen(false); onEdit(); }}>
              <PencilIcon size={16} /><span>Edit</span>
            </button>
            <button type="button" className="menu-item menu-item-danger" onClick={askToDelete}>
              <TrashIcon size={16} /><span>Delete</span>
            </button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <dialog ref={dialog} className="raised dialog" aria-labelledby={titleId}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <h2 id={titleId} style={{ margin: 0, fontSize: "var(--fs-3)", fontWeight: 600 }}>Delete “{name}”?</h2>
            <button type="button" className="ib" onClick={() => dialog.current?.close()} aria-label="Close" title="Close">
              <XIcon size={16} />
            </button>
          </div>
          <p className="muted" style={{ margin: 0 }}>{deleteNote}</p>
          {error && <p role="alert" style={{ margin: 0, color: "var(--fail)", fontSize: "var(--fs-1)" }}>{error}</p>}
          <button type="button" className="btn btn-danger" onClick={remove} disabled={pending} style={{ alignSelf: "flex-end", height: 40, padding: "0 16px" }}>
            <TrashIcon size={16} /> {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
