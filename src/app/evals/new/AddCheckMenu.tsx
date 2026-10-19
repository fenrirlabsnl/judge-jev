"use client";

import * as Popover from "@radix-ui/react-popover";
import { useState } from "react";
import type { CheckType } from "@/lib/checkDrafts";
import { PlusIcon } from "@/components/icons";
import { CheckTypeIcon, TYPE_LABEL } from "@/components/CheckType";
import { CHECK_TYPES } from "./CheckTypePicker";

/** A + button whose menu adds a Choice, Score or Yes / No check, each with the same icon as the picker. */
export function AddCheckMenu({ onPick }: { onPick: (type: CheckType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" className="ib" aria-label="Add check" title="Add check">
          <PlusIcon size={16} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="raised add-menu" align="end" sideOffset={6} aria-label="Add check">
          {CHECK_TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              className="menu-item"
              onClick={() => {
                setOpen(false);
                onPick(t.type);
              }}
            >
              <CheckTypeIcon type={t.type} />
              <span>{TYPE_LABEL[t.type]}</span>
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
