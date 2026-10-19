import type { CheckType } from "@/lib/schema";
import { ListChoiceIcon, ScaleIcon, YesNoIcon } from "./icons";

/** What each kind of check is called, and the icon that marks it everywhere one appears. */
export const TYPE_LABEL: Record<CheckType, string> = { choice: "Choice", score: "Score", noul: "Yes / No" };

const ICONS = { choice: ListChoiceIcon, score: ScaleIcon, noul: YesNoIcon } satisfies Record<CheckType, unknown>;

export function CheckTypeIcon({ type, size = 16 }: { type: CheckType; size?: number }) {
  const Icon = ICONS[type];
  return <Icon size={size} />;
}
