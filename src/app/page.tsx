import { EvalList } from "@/components/EvalList";
import { listCollections, listEvals } from "@/lib/store";

export default async function Home() {
  const [collections, evals] = await Promise.all([listCollections(), listEvals()]);
  const card = ({ id, name, description }: { id: string; name: string; description: string }) => ({ id, name, description });
  const known = new Set(collections.map((c) => c.id));
  // Default holds evaluations without a (still existing) collection. It always shows, even empty, so it never seems to vanish.
  const loose = evals.filter((e) => !e.collectionId || !known.has(e.collectionId)).map(card);
  const groups = [
    { id: "default", name: "Default", description: "", icon: "book" as const, evals: loose },
    ...collections.map((c) => ({ ...c, evals: evals.filter((e) => e.collectionId === c.id).map(card) })),
  ];
  return (
    <div className="card page-card">
      <div className="page-body">
        <EvalList groups={groups} />
      </div>
    </div>
  );
}
