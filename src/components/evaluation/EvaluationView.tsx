"use client";

import { useActionState, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { judgeState, type JudgeState } from "@/app/evals/[id]/actions";
import { humanise } from "@/lib/analyse";
import type { Eval } from "@/lib/schema";
import { ScaleIcon, SendIcon } from "../icons";
import { useHotkeys } from "../useHotkeys";
import { CheckPanel } from "./CheckPanel";
import { CheckSidebar } from "./CheckSidebar";
import { Composer, type StateKind } from "./Composer";
import type { CheckResult } from "./types";

type Tab = "submit" | "results";
const TABS: { id: Tab; label: string; Icon: typeof SendIcon }[] = [
  { id: "submit", label: "Submit", Icon: SendIcon },
  { id: "results", label: "Results", Icon: ScaleIcon },
];

/**
 * One evaluation, laid out like creating one: a tab bar (Submit, then Results once judged) and the content.
 * Judge sits at the foot of the submission card. The result lives only in this page; nothing is saved.
 */
export function EvaluationView({ ev }: { ev: Eval }) {
  const [tab, setTab] = useState<Tab>("submit");
  const [kind, setKind] = useState<StateKind>("text");
  const [body, setBody] = useState("");
  const [state, action, pending] = useActionState<JudgeState, FormData>(judgeState, { ok: false });
  const [focus, setFocus] = useState(0);
  /** Bumped on every judging, so the results remount and animate in again. */
  const [run, setRun] = useState(0);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const result = state.result;
  const keys = Object.keys(ev.checks);
  const results: CheckResult[] = keys.map((key) => {
    const c = ev.checks[key];
    const j = result?.judgements.find((x) => x.checkId === key);
    return { key, label: c.label ?? humanise(key), check: c, probs: j?.probs, confidence: j && Math.round(j.confidence * 100), passed: j?.passed };
  });
  const current = results[focus];
  const step = (by: number) => setFocus((i) => (i + by + keys.length) % keys.length);

  // Up and down move between checks while the results are showing.
  useHotkeys(
    {
      ArrowUp: () => step(-1),
      ArrowDown: () => step(1),
    },
    tab === "results" && !!result,
  );

  // A new result: show it.
  useEffect(() => {
    if (!result) return;
    setRun((n) => n + 1);
    setTab("results");
  }, [result]);

  // Tabs pattern: arrow keys move between the tabs that can be opened.
  const onTabKey = (e: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key) || !result) return;
    e.preventDefault();
    const next: Tab = e.key === "Home" ? "submit" : e.key === "End" ? "results" : tab === "submit" ? "results" : "submit";
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <form action={action} className="flow" aria-label={`Judge a submission with ${ev.name}`}>
      <input type="hidden" name="evalId" value={ev.id} />
      <input type="hidden" name="kind" value={kind} />

      <div className="tabbar">
        <div role="tablist" aria-label={ev.name} className="tabs" onKeyDown={onTabKey}>
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => { tabRefs.current[t.id] = el; }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              disabled={t.id === "results" && !result}
              title={t.id === "results" && !result ? "Judge a submission to see results" : undefined}
              className="tab"
              onClick={() => setTab(t.id)}
            >
              <t.Icon size={16} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" id="panel-submit" aria-labelledby="tab-submit" hidden={tab !== "submit"}>
        <Composer ev={ev} kind={kind} body={body} onKind={setKind} onBody={setBody} checks={results} serverError={!state.ok && !pending ? state.error : null} pending={pending} />
      </div>

      <div role="tabpanel" id="panel-results" aria-labelledby="tab-results" hidden={tab !== "results"}>
        {result && (
          <div className="eval-view">
            <CheckSidebar key={run} results={results} focusKey={current.key} onSelect={(key) => setFocus(keys.indexOf(key))} />
            <div className="eval-main">
              {current.probs && <CheckPanel key={`${run}:${current.key}`} result={current} probs={current.probs} onPrev={() => step(-1)} onNext={() => step(1)} />}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
