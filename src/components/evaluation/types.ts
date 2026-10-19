import type { Probs } from "@/lib/analyse";
import type { Check } from "@/lib/schema";

/** One check and how the decision model answered it. */
export type CheckResult = {
  key: string;
  label: string;
  check: Check;
  /** Absent until a state has been judged. */
  probs?: Probs;
  confidence?: number;
  /** Set only when the check has a pass marker. */
  passed?: boolean;
};
