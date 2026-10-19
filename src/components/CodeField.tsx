"use client";

import { useRef, type KeyboardEvent, type TextareaHTMLAttributes } from "react";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  /** 1-based line to mark, e.g. where JSON stopped parsing. */
  errorLine?: number;
};

const INDENT = "  ";

/**
 * A code input: a monospaced textarea with a line-number gutter that scrolls with it, no wrapping,
 * and Tab indenting rather than leaving the field.
 * ponytail: plain textarea + gutter, no syntax colouring; swap for CodeMirror if highlighting is wanted.
 */
export function CodeField({ value, onChange, errorLine, onKeyDown, className, style, ...rest }: Props) {
  const gutter = useRef<HTMLDivElement>(null);
  const lines = value.split("\n").length;

  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.key !== "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
    // Tab indents, Shift+Tab outdents the current line. Edits go through the browser's own insert (keeps the caret and fires onChange).
    e.preventDefault();
    const el = e.currentTarget;
    if (!e.shiftKey) {
      document.execCommand("insertText", false, INDENT);
      return;
    }
    const lineStart = el.value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const strip = el.value.startsWith(INDENT, lineStart) ? INDENT.length : el.value[lineStart] === " " ? 1 : 0;
    if (!strip) return;
    const [start, end] = [el.selectionStart, el.selectionEnd];
    el.setSelectionRange(lineStart, lineStart + strip);
    document.execCommand("delete");
    el.setSelectionRange(Math.max(lineStart, start - strip), Math.max(lineStart, end - strip));
  };

  return (
    <div className={`code-field${className ? ` ${className}` : ""}`} style={style} data-invalid={errorLine !== undefined || undefined}>
      <div ref={gutter} className="code-gutter" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} data-error={i + 1 === errorLine || undefined}>{i + 1}</span>
        ))}
      </div>
      <textarea
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={keyDown}
        onScroll={(e) => { if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop; }}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
    </div>
  );
}
