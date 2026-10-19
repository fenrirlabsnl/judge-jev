import { notFound } from "next/navigation";
import { NewEvalForm } from "@/app/evals/new/NewEvalForm";
import { getEval, listCollections } from "@/lib/store";

/** Edit an evaluation: the creation form, filled in from the saved one. */
export default async function EditEvalPage({ params }: { params: Promise<{ id: string }> }) {
  const [ev, collections] = await Promise.all([params.then((p) => getEval(p.id)), listCollections()]);
  if (!ev) notFound();
  return (
    <>
      <h1 className="sr-only">Edit {ev.name}</h1>
      <NewEvalForm collections={collections} initialCollection="" editing={ev} />
    </>
  );
}
