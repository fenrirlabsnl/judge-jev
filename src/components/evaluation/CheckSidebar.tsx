import { analyse } from "@/lib/analyse";
import { CheckTypeIcon, TYPE_LABEL } from "../CheckType";
import type { CheckResult } from "./types";

/** The evaluation's name, its decision model, and every check: just names until something is judged, then answers to pick from. */
export function CheckSidebar({ name, model, results, focusKey, onSelect }: {
  /** Shown above the checks; leave out when the page already titles the evaluation. */
  name?: string;
  model?: string;
  results: CheckResult[];
  /** Set once judged; the check shown in the panel. */
  focusKey?: string;
  onSelect?: (key: string) => void;
}) {
  return (
    <aside className="raised eval-side">
      {name !== undefined && (
        <>
          <div className="sect" style={{ marginTop: 4 }}>Evaluation</div>
          <h1 style={{ margin: 0, padding: "0 12px", fontSize: "var(--fs-2)", fontWeight: 600 }}>{name}</h1>
        </>
      )}
      {model !== undefined && (
        <>
          <div className="sect">Decision model</div>
          <div style={{ padding: "0 12px" }}><span className="pill">{model}</span></div>
        </>
      )}

      {/* Without the name above, "Checks" heads the sidebar, so it matches the panel header beside it. */}
      <div className={name === undefined ? "sect sect-head" : "sect"}>Checks</div>
      {focusKey === undefined ? (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {results.map((r) => (
            <li key={r.key} className="with-icon" style={{ padding: "6px 12px", fontSize: "var(--fs-2)" }}>
              <CheckTypeIcon type={r.check.type} /><span><span className="sr-only">{TYPE_LABEL[r.check.type]}: </span>{r.label}</span>
            </li>
          ))}
        </ul>
      ) : (
        <nav aria-label="Checks" className="results-in" style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {results.map((r, i) => {
            const a = r.probs && analyse(r.check, r.probs, r.confidence);
            return (
              <button key={r.key} type="button" onClick={() => onSelect?.(r.key)} className="nav-item" style={{ "--i": i } as React.CSSProperties} aria-current={r.key === focusKey ? "true" : undefined}>
                <span className="with-icon" style={{ fontSize: "var(--fs-1)", color: "var(--muted)" }}><CheckTypeIcon type={r.check.type} size={14} /><span><span className="sr-only">{TYPE_LABEL[r.check.type]}: </span>{r.label}</span></span>
                {a && <span className="line"><span style={{ fontSize: "var(--fs-2)" }}>{a.answer}</span><span className="v">{a.topP}%</span></span>}
                {/* Certainty at a glance: the answer's share, then any close runner-up in grey. */}
                {a && (
                  <span className="cbar" aria-hidden="true" title={a.alt ? `${a.alt.name} ${a.alt.p}%` : undefined}>
                    <span style={{ width: `${a.topP}%` }} />
                    {a.alt && <span className="alt" style={{ width: `${a.alt.p}%` }} />}
                  </span>
                )}
                {a?.alt && <span className="sr-only">Runner-up: {a.alt.name}, {a.alt.p}%</span>}
              </button>
            );
          })}
        </nav>
      )}
    </aside>
  );
}
