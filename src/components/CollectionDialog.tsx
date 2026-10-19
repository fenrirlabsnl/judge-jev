"use client";

import { forwardRef, useActionState, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { saveCollection, type CollectionState } from "@/app/actions";
import type { Collection } from "@/lib/schema";
import { COLLECTION_ICONS } from "@/lib/shared";
import { COLLECTION_ICON, CheckIcon, XIcon } from "./icons";

/** Opens empty to add a category, or filled in to edit one. */
export type CollectionDialogHandle = { open: (collection?: Collection) => void };

/** A modal for a category's name, description and icon (stored as a collection). */
export const CollectionDialog = forwardRef<CollectionDialogHandle>(function CollectionDialog(_props, ref) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Each opening gets a fresh form (and a fresh action state, so an old error doesn't linger).
  const [session, setSession] = useState<{ n: number; collection?: Collection }>({ n: 0 });

  useImperativeHandle(ref, () => ({
    open: (collection) => {
      setSession((s) => ({ n: s.n + 1, collection }));
      dialog.current?.showModal();
    },
  }), []);
  const close = useCallback(() => dialog.current?.close(), []);

  return (
    <dialog ref={dialog} className="raised dialog" aria-labelledby="collection-h">
      <CollectionForm key={session.n} collection={session.collection} onDone={close} />
    </dialog>
  );
});

function CollectionForm({ collection, onDone }: { collection?: Collection; onDone: () => void }) {
  const [state, action, pending] = useActionState<CollectionState, FormData>(saveCollection, {});
  const verb = collection ? "Save category" : "Add category";

  // Close once saved; the page refreshes behind it.
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={action} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {collection && <input type="hidden" name="id" value={collection.id} />}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <h2 id="collection-h" style={{ margin: 0, fontSize: "var(--fs-3)", fontWeight: 600 }}>{collection ? "Edit category" : "Add category"}</h2>
        <button type="button" className="ib" onClick={onDone} aria-label="Close" title="Close">
          <XIcon size={16} />
        </button>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="label">Name</span>
        <input name="name" className="field" placeholder="Hiring" maxLength={60} required autoFocus defaultValue={collection?.name} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span className="label">Description <span style={{ fontWeight: 400 }}>(optional)</span></span>
        <textarea name="description" className="field" placeholder="Evaluations used when screening candidates" maxLength={200} rows={2} style={{ resize: "vertical" }} defaultValue={collection?.description} />
      </label>
      <fieldset className="icon-picker">
        <legend className="label">Icon</legend>
        {COLLECTION_ICONS.map((name) => {
          const Icon = COLLECTION_ICON[name];
          const label = name[0].toUpperCase() + name.slice(1);
          return (
            <label key={name} className="icon-choice" title={label}>
              <input type="radio" name="icon" value={name} defaultChecked={name === (collection?.icon ?? COLLECTION_ICONS[0])} aria-label={label} />
              <Icon size={18} />
            </label>
          );
        })}
      </fieldset>
      {state.error && !pending && <p role="alert" style={{ margin: 0, color: "var(--fail)", fontSize: "var(--fs-1)" }}>{state.error}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending} aria-label={verb} title={verb} style={{ alignSelf: "flex-end", width: 44, padding: 0, justifyContent: "center" }}>
        <CheckIcon size={20} />
      </button>
    </form>
  );
}
