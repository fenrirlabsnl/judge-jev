"use client";

import { useRef } from "react";
import { newContextField, type ContextField } from "@/lib/checkDrafts";
import { CONTEXT_PRESETS, resolveTokens } from "@/lib/tokens";
import { PlusIcon, XIcon } from "@/components/icons";
import { Remove } from "./CheckEditor";

/**
 * Context sent with a check's question. "Add context" opens a modal of choices: a preset such as
 * today's date (fixed name, shown as the date it works out to) or custom text (name and value typed).
 */
export function ContextFields({ context, onChange }: { context: ContextField[]; onChange: (context: ContextField[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const edit = (uid: string, patch: Partial<ContextField>) => onChange(context.map((x) => (x.uid === uid ? { ...x, ...patch } : x)));
  const add = (patch: Partial<ContextField> = {}) => {
    onChange([...context, { ...newContextField(), ...patch }]);
    dialog.current?.close();
  };

  return (
    <>
      <ol className="opts opts-edit" aria-label="Context" style={{ marginTop: 12 }}>
        {context.map((f, j) => {
          const preset = CONTEXT_PRESETS.find((p) => p.value === f.value);
          return (
            <li key={f.uid} className="opt">
              {preset ? (
                <>
                  <span className="chip mono">{f.key}</span>
                  <span style={{ fontSize: "var(--fs-2)", color: "var(--text)" }}>
                    {resolveTokens(f.value) as string}
                  </span>
                </>
              ) : (
                <>
                  <input aria-label={`Context field ${j + 1} name`} className="ghost chip ghost-chip mono" placeholder="field" autoFocus={!f.key} value={f.key} onChange={(e) => edit(f.uid, { key: e.target.value })} />
                  <textarea aria-label={`Context field ${j + 1} value`} className="ghost ghost-opt" rows={1} placeholder="Value" value={f.value} onChange={(e) => edit(f.uid, { value: e.target.value })} />
                </>
              )}
              <Remove label={`Remove context field ${f.key || j + 1}`} onClick={() => onChange(context.filter((x) => x.uid !== f.uid))} />
            </li>
          );
        })}
        <li className="opt">
          <button type="button" className="btn btn-quiet add-row" style={{ gridColumn: "1 / -1" }} onClick={() => dialog.current?.showModal()}>
            <PlusIcon size={14} /> Add context
          </button>
        </li>
      </ol>

      <dialog ref={dialog} className="raised dialog" aria-labelledby="context-h">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <h2 id="context-h" style={{ margin: 0, fontSize: "var(--fs-3)", fontWeight: 600 }}>Add context</h2>
          <button type="button" className="ib" onClick={() => dialog.current?.close()} aria-label="Close" title="Close">
            <XIcon size={16} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {CONTEXT_PRESETS.map((p) => {
            const taken = context.some((f) => f.key === p.key);
            return (
              <button key={p.key} type="button" className="menu-item context-choice" disabled={taken} onClick={() => add({ key: p.key, value: p.value })}>
                <span>{p.label}</span>
                <span className="muted">{taken ? "Already added." : `${p.about} Today: ${resolveTokens(p.value) as string}.`}</span>
              </button>
            );
          })}
          <button type="button" className="menu-item context-choice" onClick={() => add()}>
            <span>Custom text</span>
            <span className="muted">A name and value you type.</span>
          </button>
        </div>
      </dialog>
    </>
  );
}
