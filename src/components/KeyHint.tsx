/** Key caps beside a control, e.g. ⌘ Enter by Judge. Decorative: the control itself carries aria-keyshortcuts. */
export function KeyHint({ keys }: { keys: string[] }) {
  return (
    <span className="key-hint muted narrow-hide" aria-hidden="true">
      {keys.map((k) => <kbd key={k} className="mono">{k}</kbd>)}
    </span>
  );
}
