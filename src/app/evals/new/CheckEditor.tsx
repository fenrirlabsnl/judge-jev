"use client";

import { newContextField, newLevel, newOption, type Draft } from "@/lib/checkDrafts";
import { PlusIcon } from "@/components/icons";
import { CheckTypeIcon, TYPE_LABEL } from "@/components/CheckType";

const INSTRUCTIONS_HINT = "Question the decision model needs to answer";

export const Remove = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="ib" aria-label={label} title={label} onClick={onClick}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
  </button>
);

/**
 * One check, edited in place: laid out like the check panel on the eval page, with the title,
 * question and options as borderless fields that show a border only on hover and focus.
 */
export function CheckEditor({ draft: d, onChange }: { draft: Draft; onChange: (patch: Partial<Draft>) => void }) {
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "16px 40px", alignItems: "flex-end", justifyContent: "space-between" }}>
        {/* Editing the name drops any id loaded from JSON, so the id follows the new name. */}
        <input aria-label="Check name" className="ghost ghost-title" placeholder="Untitled check" value={d.name} onChange={(e) => onChange({ name: e.target.value, id: undefined })} autoFocus={!d.name} />
        <dl style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          <dt className="label">Type</dt>
          <dd className="type-stat"><CheckTypeIcon type={d.type} size={22} />{TYPE_LABEL[d.type]}</dd>
        </dl>
      </div>

      <textarea aria-label="Instructions" className="ghost ghost-question" rows={2} placeholder={INSTRUCTIONS_HINT} value={d.instructions} onChange={(e) => onChange({ instructions: e.target.value })} />

      {/* Context sent with the question, e.g. today: "September 15, 2026". */}
      <ol className="opts opts-edit" aria-label="Context" style={{ marginTop: 12 }}>
        {d.context.map((f, j) => (
          <li key={f.uid} className="opt">
            <input aria-label={`Context field ${j + 1} name`} className="ghost chip ghost-chip mono" placeholder="field" value={f.key} onChange={(e) => onChange({ context: d.context.map((x) => (x.uid === f.uid ? { ...x, key: e.target.value } : x)) })} />
            <textarea aria-label={`Context field ${j + 1} value`} className="ghost ghost-opt" rows={1} placeholder="Value, e.g. {{today}}" value={f.value} onChange={(e) => onChange({ context: d.context.map((x) => (x.uid === f.uid ? { ...x, value: e.target.value } : x)) })} />
            <Remove label={`Remove context field ${f.key || j + 1}`} onClick={() => onChange({ context: d.context.filter((x) => x.uid !== f.uid) })} />
          </li>
        ))}
        <li className="opt">
          <button type="button" className="btn btn-quiet add-row" style={{ gridColumn: "1 / -1" }} onClick={() => onChange({ context: [...d.context, newContextField()] })}>
            <PlusIcon size={14} /> Add context
          </button>
        </li>
      </ol>

      <ol className="opts opts-edit" style={{ marginTop: 36 }}>
        {d.type === "choice" && d.options.map((o, j) => (
          <li key={o.uid} className="opt">
            <input aria-label={`Option ${j + 1} name`} className="ghost chip ghost-chip" placeholder="Choice" value={o.name} onChange={(e) => onChange({ options: d.options.map((x) => (x.uid === o.uid ? { ...x, name: e.target.value, key: undefined } : x)) })} />
            <textarea aria-label={`Option ${j + 1} description`} className="ghost ghost-opt" rows={1} placeholder="Description" value={o.text} onChange={(e) => onChange({ options: d.options.map((x) => (x.uid === o.uid ? { ...x, text: e.target.value } : x)) })} />
            <Remove label={`Remove option ${o.name || j + 1}`} onClick={() => onChange({ options: d.options.filter((x) => x.uid !== o.uid) })} />
          </li>
        ))}

        {d.type === "score" && d.levels.map((l, j) => (
          <li key={l.uid} className="opt">
            <span className="chip" style={{ minWidth: 26, justifyContent: "center" }}>{j}</span>
            <textarea aria-label={`Level ${j}`} className="ghost ghost-opt" rows={1} placeholder="What this level looks like" value={l.text} onChange={(e) => onChange({ levels: d.levels.map((x) => (x.uid === l.uid ? { ...x, text: e.target.value } : x)) })} />
            <Remove label={`Remove level ${j}`} onClick={() => onChange({ levels: d.levels.filter((x) => x.uid !== l.uid) })} />
          </li>
        ))}

        {d.type === "noul" && (["yes", "no"] as const).map((k) => (
          <li key={k} className="opt">
            <span className="chip" style={{ minWidth: 40, justifyContent: "center" }}>{k === "yes" ? "Yes" : "No"}</span>
            <textarea aria-label={`${k === "yes" ? "Yes" : "No"} means`} className="ghost ghost-opt" rows={1} placeholder={`What a ${k} means`} value={d[k]} onChange={(e) => onChange({ [k]: e.target.value })} />
          </li>
        ))}

        {d.type !== "noul" && (
          <li className="opt">
            <button
              type="button"
              className="btn btn-quiet add-row"
              style={{ gridColumn: "1 / -1" }}
              onClick={() => onChange(d.type === "choice" ? { options: [...d.options, newOption()] } : { levels: [...d.levels, newLevel()] })}
            >
              <PlusIcon size={14} /> {d.type === "choice" ? "Add option" : "Add level"}
            </button>
          </li>
        )}
      </ol>
    </>
  );
}
