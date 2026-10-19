"use client";

import { useMemo, type KeyboardEvent } from "react";
import { KeyHint } from "../KeyHint";
import type { Eval } from "@/lib/schema";
import { parseJson } from "@/lib/shared";
import { CheckTypeIcon, TYPE_LABEL } from "../CheckType";
import { GavelIcon } from "../icons";
import { CodeField } from "../CodeField";
import type { CheckResult } from "./types";

export type StateKind = "text" | "json";

const submitOnModEnter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
};

/**
 * The submission card: which evaluation this is, the state to judge, its format, and the checks it will be judged against.
 * The surrounding form (in EvaluationView) owns submitting; Judge closes the card, and ⌘/Ctrl+Enter submits from the field.
 */
export function Composer({ ev, kind, body, onKind, onBody, checks, serverError, pending }: {
  ev: Pick<Eval, "name" | "description" | "model">;
  kind: StateKind;
  body: string;
  onKind: (kind: StateKind) => void;
  onBody: (body: string) => void;
  checks: CheckResult[];
  serverError?: string | null;
  pending: boolean;
}) {
  const live = useMemo(() => (kind === "json" && body.trim() ? parseJson(body) : null), [kind, body]);
  const jsonError = live && !live.ok ? live : null;
  const error = jsonError ? `${jsonError.message} · line ${jsonError.line}, column ${jsonError.column}` : serverError;

  return (
    <section className="card" aria-labelledby="submission-h" style={{ flex: 1 }}>
      <div className="card-head">
        <h2 id="submission-h" className="muted" style={{ margin: 0, fontSize: "var(--fs-2)", fontWeight: 400, marginRight: "auto" }}>Submission</h2>
        <div role="radiogroup" aria-label="State format" className="segs">
          {(["text", "json"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className="seg" onClick={() => onKind(k)}>
              {k === "text" ? "Text" : "JSON"}
            </button>
          ))}
        </div>
      </div>

      <div className="eval-body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <header style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, font: "500 var(--fs-5)/1.2 var(--sans)", letterSpacing: "-0.02em" }}>{ev.name}</h1>
            <span className="pill">{ev.model}</span>
          </div>
          {ev.description && <p style={{ margin: 0, maxWidth: "70ch", fontSize: "var(--fs-2)", lineHeight: 1.6, color: "var(--text-3)" }}>{ev.description}</p>}
        </header>
        <ul className="check-chips" aria-label="Checks this is judged against">
          {checks.map((c) => (
            <li key={c.key} className="check-chip">
              <CheckTypeIcon type={c.check.type} size={14} />
              <span><span className="sr-only">{TYPE_LABEL[c.check.type]}: </span>{c.label}</span>
            </li>
          ))}
        </ul>
        {/* ⌘/Ctrl+Enter judges from either field. */}
        {kind === "json" ? (
          <CodeField
            name="body"
            aria-label="State to judge, as JSON"
            value={body}
            onChange={onBody}
            onKeyDown={submitOnModEnter}
            errorLine={jsonError?.line}
            aria-invalid={!!jsonError}
            aria-describedby={error ? "submission-error" : undefined}
            placeholder={'{ "field": "value" }'}
            style={{ height: 300 }}
            autoFocus
          />
        ) : (
          <textarea
            name="body"
            aria-label="State to judge"
            value={body}
            onChange={(e) => onBody(e.target.value)}
            onKeyDown={submitOnModEnter}
            aria-invalid={!!serverError}
            aria-describedby={error ? "submission-error" : undefined}
            placeholder="Write or paste text to judge…"
            className="field"
            // A fixed height, matching the JSON field, so switching format doesn't resize it.
            style={{ height: 300, resize: "vertical" }}
            autoFocus
          />
        )}
        {error && <p id="submission-error" role="alert" style={{ margin: "-8px 0 0", color: "var(--fail)", fontSize: "var(--fs-1)" }}>{error}</p>}
        {/* Right under the field it submits: 12px, like the error line, not the 20px between sections. */}
        <div style={{ marginTop: -8, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
          <KeyHint keys={["⌘", "Enter"]} />
          <button type="submit" className="btn btn-primary" disabled={pending || !body.trim()} aria-busy={pending} aria-keyshortcuts="Meta+Enter Control+Enter" style={{ height: 40, padding: "0 16px" }}>
            <GavelIcon size={16} /> {pending ? "Judging…" : "Judge"}
          </button>
        </div>
      </div>
    </section>
  );
}
