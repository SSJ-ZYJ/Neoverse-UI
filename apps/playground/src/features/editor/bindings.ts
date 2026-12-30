import ts from 'typescript';
import { camelize } from 'vue';
import { parse, type SFCTemplateBlock } from 'vue/compiler-sfc';
import type { Adapter } from '../usage/example-route';
import { fieldOptions } from './field-options';

type Value = string | number | boolean;

/** Edit one literal in the source snapshot that supplied it */
export interface EditableField {
  key: string;
  value: Value;
  choices?: readonly string[];
  update(value: Value): string;
}

/** Represent one opening element, not all instances of a component */
export interface EditableComponent {
  name: string;
  fields: EditableField[];
}

interface Range {
  start: number;
  end: number;
}

interface Attribute extends Range {
  key: string;
  value: Value | undefined;
}

interface Opening {
  name: string;
  insert: number;
  attributes: Attribute[];
  spread?: Range;
}

function literal(node: ts.Expression): Value | undefined {
  if (ts.isParenthesizedExpression(node)) return literal(node.expression);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) {
    if (node.operator === ts.SyntaxKind.MinusToken) return -Number(node.operand.text);
    if (node.operator === ts.SyntaxKind.PlusToken) return Number(node.operand.text);
  }
}

function boundValue(expression: string) {
  if (!/^\s*(?:['"`(+.\d-]|true\b|false\b)/.test(expression)) return;
  const file = ts.createSourceFile('prop.ts', `(${expression})`, ts.ScriptTarget.Latest);
  const statement = file.statements[0];
  if (statement && file.statements.length === 1 && ts.isExpressionStatement(statement)) {
    return literal(statement.expression);
  }
}

type TemplateNode = NonNullable<SFCTemplateBlock['ast']>['children'][number];

function vueOpenings(nodes: TemplateNode[], visit: (opening: Opening) => void) {
  for (const node of nodes) {
    if (!('tag' in node)) continue;
    if (/^Ui[A-Z]/.test(node.tag)) {
      const opening: Opening = {
        name: node.tag,
        insert: node.loc.start.offset + 1 + node.tag.length,
        attributes: [],
      };
      for (const prop of node.props) {
        const start = prop.loc.start.offset;
        const end = prop.loc.end.offset;
        if ('nameLoc' in prop) {
          opening.attributes.push({
            start,
            end,
            key: prop.name,
            value: prop.value?.content ?? true,
          });
          continue;
        }
        if (prop.name !== 'bind' && prop.name !== 'model') continue;
        if (!prop.arg && prop.name === 'bind' && prop.exp) {
          opening.spread = { start: prop.exp.loc.start.offset, end: prop.exp.loc.end.offset };
          continue;
        }
        if (prop.arg && !('isStatic' in prop.arg && prop.arg.isStatic)) continue;
        const key = prop.arg?.content ?? 'modelValue';
        const value =
          prop.name === 'bind' && !prop.modifiers.length && prop.exp && 'content' in prop.exp
            ? boundValue(prop.exp.content)
            : undefined;
        opening.attributes.push({ start, end, key, value });
      }
      visit(opening);
    }
    vueOpenings(node.children, visit);
  }
}

function jsxValue(initializer: ts.JsxAttributeValue | undefined, file: ts.SourceFile) {
  if (!initializer) return true;
  if (ts.isJsxExpression(initializer) && initializer.expression) {
    return literal(initializer.expression);
  }
  if (!ts.isStringLiteral(initializer)) return;
  if (!initializer.text.includes('&')) return initializer.text;
  // JSX string attributes contain HTML entities, unlike JavaScript string literals.
  const markup = `<template><i title=${initializer.getText(file)} /></template>`;
  const node = parse(markup, { sourceMap: false }).descriptor.template?.ast?.children[0];
  const prop = node && 'tag' in node && node.props[0];
  return prop && 'nameLoc' in prop ? prop.value?.content : undefined;
}

function reactOpenings(source: string, visit: (opening: Opening) => void) {
  const file = ts.createSourceFile('App.tsx', source, ts.ScriptTarget.Latest);
  function walk(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText(file);
      if (/^Ui[A-Z]\w*$/.test(name)) {
        const opening: Opening = { name, insert: node.attributes.pos, attributes: [] };
        for (const prop of node.attributes.properties) {
          const start = prop.getStart(file);
          const end = prop.end;
          if (ts.isJsxSpreadAttribute(prop)) {
            opening.spread ??= { start, end };
          } else {
            const key = prop.name.getText(file);
            opening.attributes.push({ start, end, key, value: jsxValue(prop.initializer, file) });
          }
        }
        visit(opening);
      }
    }
    ts.forEachChild(node, walk);
  }
  walk(file);
}

function attribute(key: string, value: Value, adapter: Adapter) {
  if (value === true) return key;
  if (typeof value !== 'string') {
    return adapter === 'vue' ? `:${key}="${value}"` : `${key}={${value}}`;
  }
  if (adapter === 'react' && /["&<>\r\n]/.test(value)) return `${key}={${JSON.stringify(value)}}`;
  const text = value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\r', '&#13;')
    .replaceAll('\n', '&#10;');
  return `${key}="${text}"`;
}

/** Keep the runnable file stable while passing its editable literals to the preview separately */
export function inspectSource(source: string, adapter: Adapter) {
  const components: EditableComponent[] = [];
  const values: Record<string, Record<string, Value>> = {};
  const edits: (Range & { text: string })[] = [];
  const vue = adapter === 'vue';

  function inspect({ name, insert, attributes, spread }: Opening) {
    const id = String(components.length);
    const call = `${vue ? '' : 'globalThis.'}__labProps('${id}')`;
    const fields: EditableField[] = [];
    const props: Record<string, Value> = {};
    components.push({ name, fields });
    values[id] = props;

    const options = fieldOptions[name] ?? {};
    const inputs = new Map<string, Attribute | undefined>();
    for (const key of Object.keys(options)) inputs.set(key, undefined);
    for (const attr of attributes) {
      const key = vue ? camelize(attr.key) : attr.key;
      if (/^(?:key|ref|__proto__)$|^on[A-Z:]/.test(key)) continue;
      // Two spellings of the same input must not change binding precedence.
      if (inputs.get(key)) attr.value = undefined;
      inputs.set(key, attr);
    }
    for (const [name, attr] of inputs) {
      if (attr && attr.value === undefined) continue;
      const option = options[name];
      const key = attr?.key ?? name;
      const value = attr?.value ?? (typeof option === 'object' ? option.value : option);
      if (value === undefined) continue;
      fields.push({
        key,
        value,
        ...(typeof option === 'object' && { choices: option.choices }),
        update(next) {
          const text = attribute(key, next, adapter);
          return attr
            ? source.slice(0, attr.start) + text + source.slice(attr.end)
            : `${source.slice(0, insert)} ${text}${source.slice(insert)}`;
        },
      });
      if (!attr) continue;
      props[key] = value;
      if (spread && attr.start > spread.start) {
        // An explicit prop after a spread must still win over that spread.
        const read = `${call}['${key}']`;
        const text = vue ? `:${key}="${read}"` : `${key}={${read}}`;
        edits.push({ start: attr.start, end: attr.end, text });
      } else {
        let start = attr.start;
        while (start > insert && /\s/.test(source.charAt(start - 1))) start--;
        edits.push({ start, end: attr.end, text: '' });
      }
    }
    if (!fields.length) return;
    if (vue && spread) {
      // Vue rejects a second v-bind. Keep unknown spread keys ahead of optional defaults.
      const text = `{ ...${call}, ...(${source.slice(spread.start, spread.end)}) }`;
      edits.push({ ...spread, text });
    } else {
      const text = vue ? ` v-bind="${call}"` : ` {...${call}}`;
      edits.push({ start: insert, end: insert, text });
    }
  }

  if (vue) {
    const { descriptor, errors } = parse(source, { sourceMap: false, ignoreEmpty: false });
    if (errors.length) return { components, instrumented: source, values };
    const template = descriptor.template?.ast;
    if (template) vueOpenings(template.children, inspect);
    if (edits.length) {
      const setup = descriptor.scriptSetup;
      const start = setup?.loc.end.offset ?? 0;
      const alias = '\nconst __labProps = globalThis.__labProps;\n';
      const text = setup ? alias : `<script setup>${alias}</script>\n`;
      edits.push({ start, end: start, text });
    }
  } else {
    reactOpenings(source, inspect);
  }

  // JSX can contain other editable elements inside a prop expression.
  edits.sort((left, right) => left.start - right.start || left.end - right.end);
  let instrumented = '';
  let offset = 0;
  for (const { start, end, text } of edits) {
    instrumented += source.slice(offset, start) + text;
    offset = end;
  }
  instrumented += source.slice(offset);
  return { components, instrumented, values };
}
