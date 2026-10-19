import { listCollections } from "@/lib/store";
import { NewEvalForm } from "./NewEvalForm";

/** Create an evaluation, optionally straight into a collection (?collection=<id>). */
export default async function NewEvalPage({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  const [{ collection }, collections] = await Promise.all([searchParams, listCollections()]);
  return (
    <>
      <h1 className="sr-only">New evaluation</h1>
      <NewEvalForm collections={collections} initialCollection={collections.some((c) => c.id === collection) ? collection! : ""} />
    </>
  );
}
