"use client";

import { AddCheckMenu } from "./AddCheckMenu";
import { CheckEditor, Remove } from "./CheckEditor";
import { CheckList } from "./CheckList";
import { CheckTypePicker } from "./CheckTypePicker";
import type { Checks } from "./useChecks";

const PLACEHOLDER = `{
  "llm_experience": {
    "type": "noul",
    "instructions": "Does the candidate have experience developing LLM products?"
  }
}`;

const Arrow = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/**
 * Laid out like the eval page: the sidebar shows the evaluation and lists its checks, and the main
 * card edits the check in focus in place, or all of them as Jev JSON. With no checks, the card offers
 * the three kinds of check to start one; after that, the + menu in its header adds more.
 */
export function ChecksTab({ name, model, checks: c, showProblems, steps }: { name: string; model: string; checks: Checks; showProblems: boolean; steps: React.ReactNode }) {
  const picking = c.mode === "builder" && c.drafts.length === 0;

  return (
    <div className="eval-view">
      <aside className="raised eval-side">
        <div className="sect" style={{ marginTop: 4 }}>Evaluation</div>
        <h2 style={{ margin: 0, padding: "0 12px", fontSize: "var(--fs-2)", fontWeight: 600, color: name.trim() ? undefined : "var(--muted)" }}>{name.trim() || "Untitled evaluation"}</h2>
        <div className="sect">Decision model</div>
        <div style={{ padding: "0 12px" }}><span className="pill">{model}</span></div>
        <div className="sect">Checks</div>
        {c.mode === "builder" ? (
          <CheckList drafts={c.drafts} focus={c.current?.uid} showProblems={showProblems} onSelect={c.setFocus} />
        ) : (
          <p className="muted" style={{ margin: 0, padding: "0 12px", fontSize: "var(--fs-1)" }}>Written as JSON.</p>
        )}
      </aside>

      <div className="eval-main">
        <section className="card" aria-label="Checks">
          <div className="card-head">
            <span className="muted narrow-hide">Checks</span>
            <div role="radiogroup" aria-label="Edit checks as" className="segs" style={{ marginLeft: 10, marginRight: "auto" }}>
              <button type="button" role="radio" aria-checked={c.mode === "builder"} className="seg" onClick={() => c.mode !== "builder" && c.toBuilder()}>Builder</button>
              <button type="button" role="radio" aria-checked={c.mode === "json"} className="seg" onClick={() => c.mode !== "json" && c.toJson()}>JSON</button>
            </div>
            {c.mode === "builder" && c.current && (
              <div role="toolbar" aria-label="Check actions" className="toolbar">
                <AddCheckMenu onPick={c.add} />
                <button type="button" className="ib" onClick={() => c.step(-1)} aria-label="Previous check"><Arrow d="M12 19V5m-7 7 7-7 7 7" /></button>
                <button type="button" className="ib" onClick={() => c.step(1)} aria-label="Next check"><Arrow d="M12 5v14m7-7-7 7-7-7" /></button>
                <span className="toolbar-sep" aria-hidden="true" />
                <Remove label={`Remove check ${c.current.name || c.index + 1}`} onClick={() => c.remove(c.current!.uid)} />
              </div>
            )}
            {c.mode === "json" && (
              <button type="button" className="btn btn-quiet" style={{ height: 28, padding: "0 8px" }} onClick={c.formatJson} disabled={!c.canFormat}>Format JSON</button>
            )}
          </div>

          <div className="eval-body">
            {c.switchError && <p role="alert" style={{ margin: "0 0 16px", color: "var(--fail)", fontSize: "var(--fs-1)" }}>{c.switchError}</p>}
            {picking ? (
              <CheckTypePicker onPick={c.add} />
            ) : c.mode === "builder" ? (
              c.current && <CheckEditor key={c.current.uid} draft={c.current} onChange={(patch) => c.update(c.current!.uid, patch)} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <textarea
                  aria-label="Checks as JSON"
                  value={c.json}
                  onChange={(e) => c.setJson(e.target.value)}
                  rows={18}
                  spellCheck={false}
                  aria-invalid={!!c.jsonError}
                  aria-describedby={c.jsonError ? "json-error" : undefined}
                  placeholder={PLACEHOLDER}
                  className="field mono"
                  style={{ resize: "vertical", borderColor: c.jsonError ? "var(--fail)" : undefined }}
                />
                {c.jsonError && <p id="json-error" style={{ margin: 0, color: "var(--fail)", fontSize: "var(--fs-1)" }}>{c.jsonError}</p>}
              </div>
            )}
          </div>
          {steps}
        </section>
      </div>
    </div>
  );
}
