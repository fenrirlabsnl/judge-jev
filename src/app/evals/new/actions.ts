"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buildEval } from "@/lib/newEval";
import { addEval, getEval, listCollections, listEvalIds, removeEval, updateEval } from "@/lib/store";

export type CreateState = { error?: string };

/** The fields the form posts, as buildEval takes them. */
const fields = (formData: FormData) => {
  const field = (key: string) => String(formData.get(key) ?? "");
  return { name: field("name"), description: field("description"), model: field("model"), checksJson: field("checks"), collectionId: field("collectionId") };
};

const COLLECTION_GONE = "That category no longer exists.";
/** Tries for a free id: someone may take the one picked between reading the ids and inserting. */
const ID_ATTEMPTS = 3;

/** Validates the details and Jev JSON, saves the new evaluation, and opens it. */
export async function createEval(_prev: CreateState, formData: FormData): Promise<CreateState> {
  for (let attempt = 0; attempt < ID_ATTEMPTS; attempt++) {
    const [ids, collections] = await Promise.all([listEvalIds(), listCollections()]);
    // "new" is this page's own route, so no evaluation can take it.
    const result = buildEval(fields(formData), { takenIds: ["new", ...ids], collectionIds: collections.map((c) => c.id) });
    if (!result.ok) return { error: result.error };
    const outcome = await addEval(result.eval);
    if (outcome === "collection-gone") return { error: COLLECTION_GONE };
    if (outcome === "added") {
      revalidatePath("/");
      redirect(`/evals/${result.eval.id}`);
    }
  }
  return { error: "Couldn't find a free name for this evaluation just now. Try again." };
}

/** Saves changes to an existing evaluation (bound to its id) and opens it. */
export async function saveEval(id: string, _prev: CreateState, formData: FormData): Promise<CreateState> {
  const collections = await listCollections();
  const result = buildEval(fields(formData), { takenIds: [], collectionIds: collections.map((c) => c.id), id });
  if (!result.ok) return { error: result.error };
  const outcome = await updateEval(result.eval);
  if (outcome === "not-found") return { error: "This evaluation no longer exists." };
  if (outcome === "collection-gone") return { error: COLLECTION_GONE };
  revalidatePath("/");
  redirect(`/evals/${id}`);
}

/** Deletes an evaluation; the home page drops it straight away. */
export async function deleteEval(id: string): Promise<{ error?: string }> {
  if (!(await removeEval(id))) return { error: "This evaluation no longer exists." };
  revalidatePath("/");
  return {};
}
