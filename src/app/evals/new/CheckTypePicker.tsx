"use client";

import type { CheckType } from "@/lib/checkDrafts";
import { CheckTypeIcon, TYPE_LABEL } from "@/components/CheckType";

/** The kinds of check, in the order they're offered, with a line on each. */
export const CHECK_TYPES: { type: CheckType; about: string; example: string }[] = [
  { type: "choice", about: "Picks one of several named options.", example: "Which team should handle this ticket?" },
  { type: "score", about: "Rates on a scale of levels, lowest first.", example: "How frustrated is the customer?" },
  { type: "noul", about: "Answers a question with yes or no.", example: "Does the message ask for a refund?" },
];

/** The three kinds of check, as squares to pick from: how the builder starts, before there are any checks. */
export function CheckTypePicker({ onPick }: { onPick: (type: CheckType) => void }) {
  return (
    <div className="type-picker">
      <h3 style={{ margin: 0, fontSize: "var(--fs-4)", fontWeight: 600, letterSpacing: "-0.01em" }}>Add your first check</h3>
      <p className="muted" style={{ margin: "8px 0 0", fontSize: "var(--fs-2)" }}>Each check is one question the decision model answers. Pick the kind of answer you want.</p>
      <div className="type-cards">
        {CHECK_TYPES.map((t) => (
          <button key={t.type} type="button" className="type-card" onClick={() => onPick(t.type)}>
            <span className="type-card-icon"><CheckTypeIcon type={t.type} size={22} /></span>
            <span style={{ fontSize: "var(--fs-3)", fontWeight: 600, color: "var(--text)" }}>{TYPE_LABEL[t.type]}</span>
            <span style={{ fontSize: "var(--fs-1)", lineHeight: 1.5 }}>{t.about}</span>
            <span className="type-card-eg">e.g. {t.example}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
