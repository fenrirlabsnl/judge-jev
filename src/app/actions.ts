"use server";

import { revalidatePath } from "next/cache";
import { buildCollection, editCollection } from "@/lib/newEval";
import { addCollection, listCollections, removeCollection, updateCollection } from "@/lib/store";

export type CollectionState = { ok?: boolean; error?: string };

const GONE = "That category no longer exists.";
const ID_ATTEMPTS = 3;

/**
 * Adds an empty collection, or, when the form carries an id, saves changes to that one.
 * The home page shows the result straight away.
 */
export async function saveCollection(_prev: CollectionState, formData: FormData): Promise<CollectionState> {
  const field = (key: string) => String(formData.get(key) ?? "");
  const input = { name: field("name"), description: field("description"), icon: field("icon") };
  const id = field("id");
  // Creating retries when someone takes the picked id between reading the ids and inserting.
  for (let attempt = 0; attempt < (id ? 1 : ID_ATTEMPTS); attempt++) {
    const ids = (await listCollections()).map((c) => c.id);
    const result = id ? editCollection(id, input, ids) : buildCollection(input, ids);
    if (!result.ok) return { error: result.error };
    if (await (id ? updateCollection(result.collection) : addCollection(result.collection))) {
      revalidatePath("/");
      return { ok: true };
    }
  }
  return { error: id ? GONE : "Couldn't find a free name for this category just now. Try again." };
}

/** Deletes a collection; its evaluations move to Default, which itself can't be deleted. */
export async function deleteCollection(id: string): Promise<CollectionState> {
  if (!(await removeCollection(id))) return { error: GONE };
  revalidatePath("/");
  return { ok: true };
}
