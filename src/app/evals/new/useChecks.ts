"use client";

import { useMemo, useState } from "react";
import { fromChecks, newDraft, toChecks, type CheckType, type Draft } from "@/lib/checkDrafts";
import { parseJson } from "@/lib/shared";

/**
 * The checks being written, as builder drafts or as Jev JSON text, and the moves between them.
 * Lives in the form so the Checks and Review tabs share it.
 */
export function useChecks(initial?: Record<string, unknown>) {
  // Editing starts from the saved checks: in the builder when it can show them, otherwise as JSON.
  const [start] = useState(() => {
    if (!initial) return { mode: "builder" as const, drafts: [] as Draft[], json: "" };
    const parsed = fromChecks(initial);
    return parsed.ok
      ? { mode: "builder" as const, drafts: parsed.value, json: "" }
      : { mode: "json" as const, drafts: [] as Draft[], json: JSON.stringify(initial, null, 2) };
  });
  const [mode, setMode] = useState<"builder" | "json">(start.mode);
  const [drafts, setDrafts] = useState<Draft[]>(start.drafts);
  const [focus, setFocus] = useState<string | undefined>(start.drafts[0]?.uid);
  const [json, setJsonText] = useState(start.json);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const built = useMemo(() => toChecks(drafts), [drafts]);
  const live = useMemo(() => (json.trim() ? parseJson(json) : null), [json]);
  const jsonError = live && !live.ok ? `${live.message} · line ${live.line}, column ${live.column}` : null;
  /** The checks as the form submits them: Jev JSON text, or "" while the builder's aren't complete. */
  const submitted = mode === "json" ? json : built.ok ? JSON.stringify(built.value) : "";

  const index = Math.max(0, drafts.findIndex((d) => d.uid === focus));
  const current = drafts[index] as Draft | undefined;

  const editDrafts = (next: Draft[]) => { setDrafts(next); setSwitchError(null); };
  const setJson = (text: string) => { setJsonText(text); setSwitchError(null); };

  return {
    mode, drafts, json, switchError, jsonError, built, submitted, index, current,
    setFocus,
    setJson,
    update: (uid: string, patch: Partial<Draft>) => editDrafts(drafts.map((d) => (d.uid === uid ? { ...d, ...patch } : d))),
    add: (type: CheckType) => {
      const d = newDraft(type);
      editDrafts([...drafts, d]);
      setFocus(d.uid);
      setMode("builder");
    },
    remove: (uid: string) => {
      const next = drafts.filter((d) => d.uid !== uid);
      editDrafts(next);
      setFocus(next[Math.min(index, next.length - 1)]?.uid);
    },
    step: (by: number) => setFocus(drafts[(index + by + drafts.length) % drafts.length].uid),
    formatJson: () => live?.ok && setJsonText(JSON.stringify(live.value, null, 2)),
    canFormat: !!live?.ok,
    // Switching never blocks: half-built checks come across with stand-in ids (check_1, option_1).
    toJson: () => {
      const lenient = toChecks(drafts, false);
      setJsonText(drafts.length > 0 && lenient.ok ? JSON.stringify(lenient.value, null, 2) : "");
      setSwitchError(null);
      setMode("json");
    },
    toBuilder: () => {
      if (!json.trim()) {
        setDrafts([]);
      } else {
        if (!live?.ok) return setSwitchError("Fix the JSON before switching to the builder.");
        const parsed = fromChecks(live.value);
        if (!parsed.ok) return setSwitchError(parsed.error);
        setDrafts(parsed.value);
        setFocus(parsed.value[0]?.uid);
      }
      setSwitchError(null);
      setMode("builder");
    },
  };
}

export type Checks = ReturnType<typeof useChecks>;
