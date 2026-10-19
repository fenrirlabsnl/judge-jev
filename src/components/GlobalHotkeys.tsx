"use client";

import { useRouter } from "next/navigation";
import { useHotkeys } from "./useHotkeys";

/** Shortcuts that work on every page: E for a new evaluation. */
export function GlobalHotkeys() {
  const router = useRouter();
  useHotkeys({ e: () => router.push("/evals/new") });
  return null;
}
