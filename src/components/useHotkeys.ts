"use client";

import { useEffect, useEffectEvent } from "react";
import { defaultKeybindingsHandlerIgnore, tinykeys, type KeybindingsMap } from "tinykeys";

const ignore = (e: KeyboardEvent) =>
  e.defaultPrevented || defaultKeybindingsHandlerIgnore(e) || (e.target instanceof Element && e.target.closest("dialog") !== null);

/**
 * Binds keyboard shortcuts on the window while mounted and `enabled`, in tinykeys syntax ("c", "$mod+k", "g e").
 * Key presses while typing in a field are skipped (tinykeys' default), and so are ones a component already handled
 * (defaultPrevented), such as arrows in a tab list, and any from inside an open dialog. Handlers always see the latest render.
 * A shortcut owns its key press: the default is prevented, so a key that focuses a field isn't typed into it
 * and the arrows don't scroll the page.
 */
export function useHotkeys(bindings: KeybindingsMap, enabled = true) {
  const run = useEffectEvent((key: string, e: KeyboardEvent) => {
    e.preventDefault();
    bindings[key]?.(e);
  });
  // Rebind only when the set of keys changes, not on every render's new handlers.
  const keys = Object.keys(bindings).join("\n");

  useEffect(() => {
    if (!enabled) return;
    return tinykeys(window, Object.fromEntries(keys.split("\n").map((k) => [k, (e: KeyboardEvent) => run(k, e)])), { ignore });
  }, [keys, enabled]);
}
