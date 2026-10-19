"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ChecklistIcon, EyeIcon, FileTextIcon, TrashIcon } from "@/components/icons";
import { useHotkeys } from "@/components/useHotkeys";
import type { Collection, Eval } from "@/lib/schema";
import { MODELS } from "@/lib/shared";
import { createEval, saveEval, type CreateState } from "./actions";
import { ChecksTab } from "./ChecksTab";
import { DetailsTab, type Details } from "./DetailsTab";
import { review, ReviewTab, type Issue, type Tab } from "./ReviewTab";
import { useChecks } from "./useChecks";

const TABS: { id: Tab; label: string; Icon: typeof FileTextIcon }[] = [
  { id: "details", label: "Details", Icon: FileTextIcon },
  { id: "checks", label: "Checks", Icon: ChecklistIcon },
  { id: "review", label: "Review", Icon: EyeIcon },
];

/**
 * A new evaluation in three tabs: Details, Checks, then Review and create. All state lives here and is
 * posted from hidden inputs, so a tab that's out of view keeps its work; the server checks everything again.
 * Given `editing`, the same form starts from that evaluation and saves over it.
 */
export function NewEvalForm({ collections, initialCollection, editing }: { collections: Collection[]; initialCollection: string; editing?: Eval }) {
  const [tab, setTab] = useState<Tab>("details");
  const [reviewed, setReviewed] = useState(false);
  const [details, setDetails] = useState<Details>(
    editing
      ? { name: editing.name, description: editing.description, model: editing.model, collectionId: editing.collectionId ?? "" }
      : { name: "", description: "", model: MODELS[0], collectionId: initialCollection },
  );
  const checks = useChecks(editing?.checks);
  const [state, action, pending] = useActionState<CreateState, FormData>(editing ? saveEval.bind(null, editing.id) : createEval, {});
  const done = editing ? "Save changes" : "Create evaluation";
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const form = useRef<HTMLFormElement>(null);

  const { issues, preview } = review(details, checks, collections);
  const at = TABS.findIndex((t) => t.id === tab);

  const open = (next: Tab) => {
    setTab(next);
    if (next === "review") setReviewed(true);
  };
  const fix = (issue: Issue) => {
    open(issue.tab);
    if (issue.uid) checks.setFocus(issue.uid);
  };
  // ← and → step back and on from anywhere outside a field; ⌘/Ctrl+Enter creates from Review.
  const canCreate = tab === "review" && !pending && issues.length === 0;
  useHotkeys({
    ArrowLeft: () => at > 0 && open(TABS[at - 1].id),
    ArrowRight: () => at < TABS.length - 1 && open(TABS[at + 1].id),
    "$mod+Enter": () => canCreate && form.current?.requestSubmit(),
  });

  // Tabs pattern: arrow keys move between tabs, Home and End jump to the ends.
  const onTabKey = (e: KeyboardEvent) => {
    const to = ({ ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = TABS[(to + TABS.length) % TABS.length].id;
    open(next);
    tabRefs.current[next]?.focus();
  };

  // Back, Next and Create: each tab places them at the foot of its last card.
  const steps = (
    <nav aria-label="Steps" className="card-foot">
      {at > 0 && (
        <button type="button" className="btn btn-icon" aria-keyshortcuts="ArrowLeft" aria-label={`Back to ${TABS[at - 1].label}`} title={`Back to ${TABS[at - 1].label}`} onClick={() => open(TABS[at - 1].id)}>
          <ArrowLeftIcon size={18} />
        </button>
      )}
      {/* Separate keys, so clicking Next swaps in a new Create button rather than turning the clicked one into a submit mid-click. */}
      {tab === "review" ? (
        <button
          key="create"
          type="submit"
          className="btn btn-go btn-icon"
          disabled={pending || issues.length > 0}
          aria-busy={pending}
          aria-keyshortcuts="Meta+Enter Control+Enter"
          aria-label={pending ? "Saving…" : done}
          title={issues.length > 0 ? "Fix the items listed first" : done}
        >
          <CheckIcon size={20} />
        </button>
      ) : (
        <button key="next" type="button" className="btn btn-primary btn-icon" aria-keyshortcuts="ArrowRight" aria-label={`Next: ${TABS[at + 1].label}`} title={`Next: ${TABS[at + 1].label}`} onClick={() => open(TABS[at + 1].id)}>
          <ArrowRightIcon size={18} />
        </button>
      )}
    </nav>
  );

  return (
    <form ref={form} action={action} onSubmit={(e) => issues.length > 0 && e.preventDefault()} className="flow">
      <input type="hidden" name="name" value={details.name} />
      <input type="hidden" name="description" value={details.description} />
      <input type="hidden" name="model" value={details.model} />
      <input type="hidden" name="collectionId" value={details.collectionId} />
      <input type="hidden" name="checks" value={checks.submitted} />

      <div className="tabbar">
        <div role="tablist" aria-label={editing ? "Edit evaluation" : "New evaluation"} className="tabs" onKeyDown={onTabKey}>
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
              className="tab"
              onClick={() => open(t.id)}
            >
              <t.Icon size={16} />
              {t.label}
            </button>
          ))}
        </div>
        {/* Up here, away from Next, so discarding is never a slip of the primary button. */}
        <Link href={editing ? `/evals/${editing.id}` : "/"} className="btn btn-quiet btn-icon" aria-label="Discard and leave" title="Discard and leave"><TrashIcon size={18} /></Link>
      </div>

      {TABS.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id}>
          {t.id === "details" && <DetailsTab steps={steps} details={details} onChange={(patch) => setDetails((d) => ({ ...d, ...patch }))} collections={collections} />}
          {t.id === "checks" && <ChecksTab steps={steps} name={details.name} model={details.model} checks={checks} showProblems={reviewed} />}
          {t.id === "review" && tab === "review" && (
            <ReviewTab steps={steps} details={details} collections={collections} issues={issues} preview={preview} serverError={!pending ? state.error : undefined} onFix={fix} />
          )}
        </div>
      ))}

    </form>
  );
}
