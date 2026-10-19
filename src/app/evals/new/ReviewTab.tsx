"use client";

import { CheckTypeIcon, TYPE_LABEL } from "@/components/CheckType";
import { CheckSidebar } from "@/components/evaluation/CheckSidebar";
import type { CheckResult } from "@/components/evaluation/types";
import { humanise, optionsOf } from "@/lib/analyse";
import { problemOf, toChecks } from "@/lib/checkDrafts";
import { buildEval, detailIssues } from "@/lib/newEval";
import type { Collection, Eval } from "@/lib/schema";
import { questionOf } from "@/lib/shared";
import type { Details } from "./DetailsTab";
import type { Checks } from "./useChecks";

export type Tab = "details" | "checks" | "review";
/** Something to fix before creating, and where: a tab, and for one check, which. */
export type Issue = { text: string; tab: Exclude<Tab, "review">; uid?: string };

const sentence = (s: string) => s[0].toLowerCase() + s.slice(1);

/**
 * Everything still to fix, and the checks to preview. The details and each check are listed separately so
 * every problem shows at once; buildEval, which the server runs too, has the last word.
 */
export function review(details: Details, c: Checks, collections: Collection[]): { issues: Issue[]; preview: Eval["checks"] | null } {
  const issues: Issue[] = detailIssues(details).map((text) => ({ text, tab: "details" }));
  const checkIssues: Issue[] = [];
  if (c.mode === "builder") {
    if (c.drafts.length === 0) checkIssues.push({ text: "Add at least one check.", tab: "checks" });
    c.drafts.forEach((d, i) => {
      const problem = problemOf(d);
      if (problem) checkIssues.push({ text: `${d.name.trim() || `Check ${i + 1}`}: ${sentence(problem)}`, tab: "checks", uid: d.uid });
    });
    // Clashing check names are the one thing no single check can see.
    if (checkIssues.length === 0 && !c.built.ok) checkIssues.push({ text: c.built.error, tab: "checks" });
  } else if (!c.json.trim()) {
    checkIssues.push({ text: "Add at least one check.", tab: "checks" });
  } else if (c.jsonError) {
    checkIssues.push({ text: c.jsonError, tab: "checks" });
  }
  issues.push(...checkIssues);

  // Half-built drafts still preview, with stand-in ids; JSON previews once it's valid.
  const lenient = toChecks(c.drafts, false);
  let preview = c.mode === "builder" && lenient.ok ? (lenient.value as Eval["checks"]) : null;
  if (issues.length === 0) {
    const r = buildEval({ ...details, checksJson: c.submitted }, { takenIds: [], collectionIds: collections.map((x) => x.id) });
    if (r.ok) preview = r.eval.checks;
    // ponytail: matched on wording; the only detail buildEval checks beyond detailIssues is a category deleted meanwhile.
    else issues.push({ text: r.error, tab: r.error.startsWith("That category") ? "details" : "checks" });
  }
  return { issues, preview };
}

/** The evaluation as it will be saved, laid out like its page, with anything still missing at the top. */
export function ReviewTab({ details, collections, issues, preview, serverError, onFix, steps }: {
  details: Details;
  collections: Collection[];
  issues: Issue[];
  preview: Eval["checks"] | null;
  serverError?: string;
  onFix: (issue: Issue) => void;
  /** Back and Create, at the foot of the last card. */
  steps: React.ReactNode;
}) {
  const results: CheckResult[] = Object.entries(preview ?? {}).map(([key, check]) => ({ key, label: check.label ?? humanise(key), check }));
  const category = collections.find((x) => x.id === details.collectionId)?.name ?? "Default";

  return (
    <div className="eval-view">
      <CheckSidebar name={details.name.trim() || "Untitled evaluation"} model={details.model} results={results} />

      <div className="eval-main">
        {(issues.length > 0 || serverError) && (
          <section className="card" aria-labelledby="issues-h">
            <div className="card-head"><h2 id="issues-h" className="muted" style={{ margin: 0, fontSize: "var(--fs-2)", fontWeight: 400 }}>Before you create</h2></div>
            <ul className="issues">
              {serverError && <li><span role="alert">{serverError}</span></li>}
              {issues.map((issue) => (
                <li key={issue.text + issue.uid}>
                  <span>{issue.text}</span>
                  <button type="button" className="btn btn-quiet" onClick={() => onFix(issue)}>Fix</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card" aria-labelledby="details-h">
          <div className="card-head"><h2 id="details-h" className="muted" style={{ margin: 0, fontSize: "var(--fs-2)", fontWeight: 400 }}>Details</h2></div>
          <dl className="eval-body review-details">
            <div><dt className="label">Name</dt><dd>{details.name.trim() || <span className="muted">None yet</span>}</dd></div>
            <div><dt className="label">Description</dt><dd>{details.description.trim() || <span className="muted">None yet</span>}</dd></div>
            <div><dt className="label">Model</dt><dd><span className="pill">{details.model}</span></dd></div>
            <div><dt className="label">Category</dt><dd>{category}</dd></div>
          </dl>
          {results.length === 0 && steps}
        </section>

        {results.map((r, i) => (
          <section key={r.key} className="card" aria-labelledby={`review-${r.key}`}>
            <div className="eval-body">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "16px 40px", alignItems: "flex-end", justifyContent: "space-between" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span className="label">Name</span>
                  <h2 id={`review-${r.key}`} style={{ margin: 0, font: "600 var(--fs-5)/1.2 var(--sans)", letterSpacing: "-0.015em" }}>{r.label}</h2>
                </div>
                <dl style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                  <dt className="label">Type</dt>
                  <dd className="type-stat"><CheckTypeIcon type={r.check.type} size={22} />{TYPE_LABEL[r.check.type]}</dd>
                </dl>
              </div>
              <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="label">Question</span>
                <p style={{ margin: 0, fontSize: "var(--fs-3)", lineHeight: 1.65, color: "var(--text-2)" }}>{questionOf(r.check.instructions) || <span className="muted">No question yet</span>}</p>
              </div>
              <ol className="opts opts-read" style={{ marginTop: 36 }}>
                {optionsOf(r.check).map((o) => (
                  <li key={o.key} className="opt">
                    <span className="chip" style={{ minWidth: 26, justifyContent: "center" }}>{o.chip}</span>
                    <span style={{ fontSize: "var(--fs-2)", lineHeight: 1.6 }}>{o.text || <span className="muted">No description</span>}</span>
                  </li>
                ))}
              </ol>
            </div>
            {i === results.length - 1 && steps}
          </section>
        ))}
      </div>
    </div>
  );
}
