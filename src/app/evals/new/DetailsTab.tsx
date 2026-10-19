"use client";

import { Combobox } from "@/components/Combobox";
import type { EvalDetails } from "@/lib/newEval";
import { MODELS } from "@/lib/shared";
import type { Collection } from "@/lib/schema";

export type Details = EvalDetails & { collectionId: string };

/** What the evaluation is: its name, a description people and MCP clients choose it by, the model that judges it, and its category. */
export function DetailsTab({ details: d, onChange, collections, steps }: { details: Details; onChange: (patch: Partial<Details>) => void; collections: Collection[]; steps: React.ReactNode }) {
  return (
    <section className="card" aria-label="Details" style={{ flex: 1 }}>
      <div className="eval-body" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="label">Name</span>
          <input className="field" value={d.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="Resume Screening" maxLength={80} autoFocus />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="label">Description</span>
          <textarea
            className="field"
            rows={3}
            style={{ resize: "vertical" }}
            value={d.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="What this evaluation judges, and when to use it"
            maxLength={500}
            aria-describedby="description-hint"
          />
          <span id="description-hint" className="muted mono" style={{ alignSelf: "flex-end", fontSize: "var(--fs-1)" }} aria-label={`${d.description.length} of 500 characters`}>{d.description.length} / 500</span>
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 22 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="label">Model</span>
            <Combobox
              value={d.model}
              onChange={(model) => onChange({ model })}
              options={MODELS.map((m) => ({ value: m, label: m }))}
              searchPlaceholder="Search models…"
              empty="No model found."
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="label">Category</span>
            <Combobox
              value={d.collectionId}
              onChange={(collectionId) => onChange({ collectionId })}
              options={[{ value: "", label: "Default" }, ...collections.map((c) => ({ value: c.id, label: c.name }))]}
              searchPlaceholder="Search categories…"
              empty="No category found."
            />
          </label>
        </div>
      </div>
      {steps}
    </section>
  );
}
