/**
 * Values and helpers the browser needs, kept free of zod so client components can import them
 * without pulling the schemas into their bundle. schema.ts re-exports them for server code.
 */
import type { Instructions } from "./schema.ts";

/** Icons a collection can show; the first is the default. */
export const COLLECTION_ICONS = ["book", "folder", "briefcase", "users", "shield", "star"] as const;
export type CollectionIcon = (typeof COLLECTION_ICONS)[number];

/** Decision models an evaluation can be judged by; the first is the default. */
export const MODELS = ["jev-preview"] as const;

/** The question to show for a check; extra context such as "today" is for the decision model only. */
export const questionOf = (i: Instructions) => (typeof i === "string" ? i : (i.question ?? ""));

// ── Parsing what a person types ──────────────────────────────────────────

export type JsonParse = { ok: true; value: unknown } | { ok: false; message: string; line: number; column: number };

/** Parses JSON and reports where it broke, as line and column. */
export function parseJson(source: string): JsonParse {
  if (source.trim() === "") return { ok: false, message: "Add some JSON to judge", line: 1, column: 1 };
  try {
    return { ok: true, value: JSON.parse(source) };
  } catch {
    const { index, message } = locateJsonError(source);
    const before = source.slice(0, index);
    const line = before.split("\n").length;
    const column = index - before.lastIndexOf("\n");
    return { ok: false, message, line, column };
  }
}

/**
 * Walks the text as JSON to find the first problem, because engines differ in whether
 * their error messages include a position.
 */
function locateJsonError(src: string): { index: number; message: string } {
  let i = 0;
  class Stop extends Error {
    index: number;
    constructor(index: number, msg: string) { super(msg); this.index = index; }
  }
  const ws = () => { while (i < src.length && " \t\n\r".includes(src[i])) i++; };
  const fail = (msg: string): never => { throw new Stop(i, msg); };
  const describe = () => (i >= src.length ? "Unexpected end of JSON" : `Unexpected ${JSON.stringify(src[i])}`);
  const literal = (word: string) => { if (src.startsWith(word, i)) i += word.length; else fail(describe()); };
  const string = () => {
    i++;
    while (i < src.length && src[i] !== '"') {
      if (src[i] === "\\") i++;
      else if (src[i] < " ") fail("Control character in string");
      i++;
    }
    if (i >= src.length) fail("Unterminated string");
    i++;
  };
  const number = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i));
    if (!m) fail(describe());
    i += m![0].length;
  };
  const value = (): void => {
    ws();
    const c = src[i];
    if (c === "{") {
      i++; ws();
      if (src[i] === "}") { i++; return; }
      for (;;) {
        ws();
        if (src[i] !== '"') fail(src[i] === "}" ? "Trailing comma" : "Expected a property name in double quotes");
        string(); ws();
        if (src[i] !== ":") fail("Expected ':' after property name");
        i++; value(); ws();
        if (src[i] === ",") { i++; continue; }
        if (src[i] === "}") { i++; return; }
        fail("Expected ',' or '}'");
      }
    }
    if (c === "[") {
      i++; ws();
      if (src[i] === "]") { i++; return; }
      for (;;) {
        ws();
        if (src[i] === "]") fail("Trailing comma");
        value(); ws();
        if (src[i] === ",") { i++; continue; }
        if (src[i] === "]") { i++; return; }
        fail("Expected ',' or ']'");
      }
    }
    if (c === '"') return string();
    if (c === "t") return literal("true");
    if (c === "f") return literal("false");
    if (c === "n") return literal("null");
    if (c === "-" || (c >= "0" && c <= "9")) return number();
    fail(describe());
  };
  try {
    value(); ws();
    if (i < src.length) fail("Unexpected text after the JSON");
    return { index: src.length, message: "Invalid JSON" };
  } catch (e) {
    if (e instanceof Stop) return { index: e.index, message: e.message };
    return { index: 0, message: "Invalid JSON" };
  }
}
