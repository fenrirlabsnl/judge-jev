"use client";

import { problemOf, type Draft } from "@/lib/checkDrafts";
import { CheckTypeIcon, TYPE_LABEL } from "@/components/CheckType";

/**
 * The sidebar's checks: one row per draft, its name after its type's icon. Checks are added in the builder.
 * Once a create has been tried, an incomplete check says what it's missing under its name.
 */
export function CheckList({ drafts, focus, showProblems, onSelect }: {
  drafts: Draft[];
  focus?: string;
  showProblems: boolean;
  onSelect: (uid: string) => void;
}) {
  return drafts.length === 0 ? (
    <p className="muted" style={{ margin: 0, padding: "0 12px", fontSize: "var(--fs-1)" }}>None yet.</p>
  ) : (
        <nav aria-label="Checks" style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {drafts.map((d) => {
            const problem = showProblems && problemOf(d);
            return (
              <button key={d.uid} type="button" className="nav-item" aria-current={d.uid === focus ? "true" : undefined} onClick={() => onSelect(d.uid)}>
                <span className="with-icon" style={{ fontSize: "var(--fs-2)", color: d.name ? undefined : "var(--muted)" }}><CheckTypeIcon type={d.type} /><span><span className="sr-only">{TYPE_LABEL[d.type]}: </span>{d.name || "Untitled check"}</span></span>
                {problem && <span className="problem">{problem}</span>}
              </button>
            );
          })}
        </nav>
  );
}
