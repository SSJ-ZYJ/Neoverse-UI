import type { RootContent } from 'hast';
import bash from 'refractor/bash';
import { refractor } from 'refractor/core';
import css from 'refractor/css';
import markup from 'refractor/markup';
import python from 'refractor/python';
import tsx from 'refractor/tsx';

// Register markup first so the JavaScript grammar also handles embedded scripts.
refractor.register(markup);
refractor.register(css);
refractor.register(tsx);
refractor.register(bash);
refractor.register(python);
refractor.alias('markup', 'vue');

const aliases: Record<string, string> = {
  'attr-name': 'property',
  'attr-value': 'string',
  builtin: 'type',
  'class-name': 'type',
  'function-variable': 'function',
  tag: 'type',
  'template-string': 'string',
  boolean: 'keyword',
  module: 'keyword',
};

type Part = { column: number; text: string; role: string | undefined };

/** Tokenize the full source before separating lines, including multiline literals. */
export function syntaxLines(code: string, language: string) {
  let parts: Part[] = [];
  let column = 0;
  const lines = [{ number: 1, parts }];
  function append(text: string, role?: string) {
    if (!text) return;
    parts.push({ column, text, role });
    column += text.length;
  }
  function visit(node: RootContent, role?: string) {
    if (node.type === 'element') {
      const classes = node.properties.className;
      const kind = Array.isArray(classes) ? classes[1] : undefined;
      const next = typeof kind === 'string' ? (aliases[kind] ?? kind) : role;
      for (const child of node.children) visit(child, next);
    } else if (node.type === 'text') {
      let start = 0;
      for (let end = node.value.indexOf('\n'); end >= 0; end = node.value.indexOf('\n', start)) {
        append(node.value.slice(start, end), role);
        parts = [];
        column = 0;
        lines.push({ number: lines.length + 1, parts });
        start = end + 1;
      }
      append(node.value.slice(start), role);
    }
  }
  if (refractor.registered(language)) {
    for (const node of refractor.highlight(code, language).children) visit(node);
  } else {
    visit({ type: 'text', value: code });
  }
  if (code.endsWith('\n')) lines.pop();
  return lines;
}
