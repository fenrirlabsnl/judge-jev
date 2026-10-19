import { analyse } from "@/lib/analyse";
import { questionOf } from "@/lib/shared";
import { CheckTypeIcon, TYPE_LABEL } from "../CheckType";
import type { CheckResult } from "./types";

const Arrow = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** One check in focus: its answer, confidence, question, and the full answer distribution. */
export function CheckPanel({ result, probs, onPrev, onNext }: {
  result: CheckResult;
  probs: NonNullable<CheckResult["probs"]>;
  onPrev: () => void;
  onNext: () => void;
}) {
  const a = analyse(result.check, probs, result.confidence);
  const question = questionOf(result.check.instructions);
  // Choices have no natural order, so rank them most likely first; scores and Yes / No keep their order.
  const options = result.check.type === "choice" ? [...a.options].sort((x, y) => y.p - x.p) : a.options;
  const stat = { margin: 0, fontSize: "var(--fs-5)", fontWeight: 500, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" };
  const unit = { fontSize: "var(--fs-2)", fontWeight: 400, color: "var(--muted)" };

  return (
    <section className="card check-in" aria-labelledby="check-h">
      <div className="card-head">
        <span className="with-icon" style={{ minWidth: 0, color: "var(--text-2)" }}>
          <CheckTypeIcon type={result.check.type} size={16} />
          <span><span className="sr-only">{TYPE_LABEL[result.check.type]}: </span>{result.label}</span>
        </span>
        <div role="toolbar" aria-label="Check navigation" className="toolbar" style={{ marginLeft: "auto" }}>
          <button type="button" className="ib" onClick={onPrev} aria-label="Previous check" aria-keyshortcuts="ArrowUp" title="Previous check (↑)"><Arrow d="M12 19V5m-7 7 7-7 7 7" /></button>
          <button type="button" className="ib" onClick={onNext} aria-label="Next check" aria-keyshortcuts="ArrowDown" title="Next check (↓)"><Arrow d="M12 5v14m7-7-7 7-7-7" /></button>
        </div>
      </div>

      <div className="eval-body">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px 40px", alignItems: "flex-end", justifyContent: "space-between" }}>
          <h2 id="check-h" style={{ margin: 0, font: "600 var(--fs-5)/1.2 var(--sans)", letterSpacing: "-0.015em" }}>{result.label}</h2>
          <dl style={{ margin: 0, display: "flex", gap: 32 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <dt className="label">{a.stat.label}</dt>
              <dd style={stat}>{a.stat.value}<span style={unit}>{a.stat.suffix}</span></dd>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <dt className="label">Confidence</dt>
              <dd style={stat}>{a.confidence}<span style={unit}>%</span></dd>
            </div>
            {result.passed !== undefined && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <dt className="label">Result</dt>
                <dd style={{ ...stat, color: result.passed ? "var(--text)" : "var(--fail)" }}>{result.passed ? "Pass" : "Fail"}</dd>
              </div>
            )}
          </dl>
        </div>

        <p style={{ margin: "20px 0 0", fontSize: "var(--fs-3)", lineHeight: 1.65, color: "var(--text-2)" }}>{question}</p>

        <ol className="opts" style={{ marginTop: 36 }}>
          {options.map((o, i) => (
            <li key={o.key} className="opt" data-top={o.top} style={{ "--i": i } as React.CSSProperties}>
              <span className="chip" style={{ minWidth: 26, justifyContent: "center" }}>{o.chip}</span>
              <span style={{ fontSize: "var(--fs-2)", lineHeight: 1.6 }}>{o.text}</span>
              <span className="track" aria-hidden="true"><span className="fill" style={{ display: "block", width: `${o.p}%` }} /></span>
              <span className="pct">{o.p}%</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
