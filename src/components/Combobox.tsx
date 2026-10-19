"use client";

import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { useState } from "react";
import { CheckIcon, ChevronsUpDownIcon, SearchIcon } from "./icons";

export type ComboboxOption = { value: string; label: string };

/**
 * shadcn's Combobox (Radix Popover + cmdk), styled with the app's tokens: a button that opens a
 * searchable list. Type to filter, arrow keys to move, Enter to pick, Escape to close.
 * `name` posts the chosen value with the surrounding form.
 */
export function Combobox({ options, value, onChange, name, placeholder = "Select…", searchPlaceholder = "Search…", empty = "No results." }: {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  name?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  empty?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={value} />}
      <Popover.Trigger asChild>
        <button type="button" role="combobox" aria-expanded={open} className="field combo-trigger">
          <span className={selected ? undefined : "muted"}>{selected?.label ?? placeholder}</span>
          <ChevronsUpDownIcon size={15} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="raised combo-content" align="start" sideOffset={6}>
          <Command loop>
            <div className="combo-search">
              <SearchIcon size={15} />
              <Command.Input placeholder={searchPlaceholder} />
            </div>
            <Command.List>
              <Command.Empty className="combo-empty">{empty}</Command.Empty>
              {options.map((o) => (
                <Command.Item
                  key={o.value}
                  value={o.value || "__none"}
                  keywords={[o.label]}
                  onSelect={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="combo-item"
                >
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{o.label}</span>
                  <span style={{ display: "grid", opacity: o.value === value ? 1 : 0 }}><CheckIcon size={15} /></span>
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
