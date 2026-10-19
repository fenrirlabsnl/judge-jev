"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteCollection } from "@/app/actions";
import { deleteEval } from "@/app/evals/new/actions";
import { useRef, useState } from "react";
import type { Collection } from "@/lib/schema";
import { COLLECTION_ICON, ChecklistIcon, PlusIcon } from "./icons";
import { CollectionDialog, type CollectionDialogHandle } from "./CollectionDialog";
import { ItemMenu } from "./ItemMenu";
import { NewMenu } from "./NewMenu";
import { SearchToggle } from "./SearchToggle";
import { useHotkeys } from "./useHotkeys";

type Group = Collection & { evals: { id: string; name: string; description: string }[] };

const GroupIcon = ({ icon }: { icon: Collection["icon"] }) => {
  const Icon = COLLECTION_ICON[icon];
  return <Icon size={18} />;
};

/** The title with a search and New toolbar, and one section per collection, filtered by evaluation name as you type. */
export function EvalList({ groups }: { groups: Group[] }) {
  const [query, setQuery] = useState("");
  const dialog = useRef<CollectionDialogHandle>(null);
  const router = useRouter();
  // C adds a category; it lives here because the category dialog does.
  useHotkeys({ c: () => dialog.current?.open() });
  const q = query.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, evals: g.evals.filter((e) => e.name.toLowerCase().includes(q)) }))
    // While searching, only collections with a match; otherwise every collection, even an empty one.
    .filter((g) => (q ? g.evals.length > 0 : true));

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
        <h1 style={{ margin: 0, font: "500 var(--fs-5)/1.2 var(--sans)", letterSpacing: "-0.025em" }}>Evaluations</h1>
        <div role="toolbar" aria-label="Evaluation actions" className="toolbar">
          <SearchToggle value={query} onChange={setQuery} label="Search evaluations" />
          <span className="toolbar-sep" aria-hidden="true" />
          <NewMenu onAddCategory={() => dialog.current?.open()} />
        </div>
      </div>

      {shown.length === 0 && <p className="muted" style={{ margin: "32px 0 0" }}>No evaluations match “{query.trim()}”.</p>}
      {shown.map((g) => (
        <section key={g.id} className="collection" aria-labelledby={`group-${g.id}`}>
          <header className="collection-head">
            <span className="eval-card-icon"><GroupIcon icon={g.icon} /></span>
            <div className="collection-title">
              <h2 id={`group-${g.id}`}>{g.name}</h2>
              {g.description && <p>{g.description}</p>}
            </div>
            {/* Default is built in: nothing to edit or delete. */}
            {g.id !== "default" && (
              <ItemMenu
                name={g.name}
                onEdit={() => dialog.current?.open({ id: g.id, name: g.name, description: g.description, icon: g.icon })}
                deleteNote="Its evaluations move to Default."
                onDelete={() => deleteCollection(g.id)}
              />
            )}
          </header>
          {g.evals.length === 0 ? (
            <Link href={`/evals/new${g.id === "default" ? "" : `?collection=${encodeURIComponent(g.id)}`}`} className="pill-tool">
              <PlusIcon size={16} /> Add evaluation
            </Link>
          ) : (
            <ul className="eval-cards">
              {g.evals.map((e) => (
                <li key={e.id} className="eval-card-item">
                  <Link href={`/evals/${e.id}`} className="eval-card">
                    <span className="eval-card-icon"><ChecklistIcon size={18} /></span>
                    <span className="eval-card-text">
                      <span className="eval-card-name">{e.name}</span>
                      {e.description && <span className="eval-card-desc">{e.description}</span>}
                    </span>
                  </Link>
                  {/* Beside the link, not inside it: a button can't sit in a link. */}
                  <ItemMenu
                    className="eval-card-menu"
                    name={e.name}
                    onEdit={() => router.push(`/evals/${e.id}/edit`)}
                    deleteNote="This can't be undone."
                    onDelete={() => deleteEval(e.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <CollectionDialog ref={dialog} />
    </>
  );
}
