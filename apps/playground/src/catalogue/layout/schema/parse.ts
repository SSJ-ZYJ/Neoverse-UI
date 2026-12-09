import { type LayoutBreakpoint, layoutBreakpoints, type SpaceToken } from '@neoverse-ui/tokens';
import {
  type LayoutActions,
  type LayoutDocument,
  type LayoutNode,
  schemaLimits,
  schemaWidths,
} from './model';

type Data = Record<string, unknown>;
type Decode<T> = (value: unknown, path: string) => T;
type Step = 'base' | LayoutBreakpoint;
const steps = new Set<string>(['base', ...Object.keys(layoutBreakpoints)]);

function invalid(path: string, problem: string): never {
  throw new TypeError(`${path}: ${problem}`);
}

function fields(value: unknown, allowed: readonly string[], path: string): Data {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    invalid(path, 'expected an object');
  const object = value as Data;
  if (Object.keys(object).some((key) => !allowed.includes(key))) invalid(path, 'unexpected field');
  return object;
}

function optional<T>(value: unknown, decode: Decode<T>, fallback: T, path: string): T {
  return value === undefined ? fallback : decode(value, path);
}

function oneOf<const T extends string>(...allowed: T[]): Decode<T> {
  return (value, path) => {
    for (const entry of allowed) if (entry === value) return entry;
    return invalid(path, 'unsupported value');
  };
}

function integer(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) invalid(path, 'expected an integer');
  return value;
}

function columns(value: unknown, path: string): number {
  const count = integer(value, path);
  return count >= 1 && count <= 12 ? count : invalid(path, 'expected 1 through 12 columns');
}

function gap(value: unknown, path: string): SpaceToken {
  const count = integer(value, path);
  return count >= 0 && count <= 32
    ? (count as SpaceToken)
    : invalid(path, 'expected a space token from 0 through 32');
}

function responsive<T>(decode: Decode<T>): Decode<T | Partial<Record<Step, T>>> {
  return (value, path) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return decode(value, path);
    const result: Partial<Record<Step, T>> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (!steps.has(key)) invalid(path, 'unknown breakpoint');
      result[key as Step] = decode(entry, `${path}.${key}`);
    }
    return result;
  };
}

function label(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > schemaLimits.label)
    invalid(path, 'expected a non-empty short text label');
  return value;
}

function branchProps(
  type: 'container' | 'grid' | 'stack' | 'card',
  value: unknown,
  path: string,
  base: { id: string; children: readonly LayoutNode[] },
): LayoutNode {
  switch (type) {
    case 'container': {
      const data = fields(value, ['width', 'queryScope'], path);
      if (data.queryScope !== undefined && typeof data.queryScope !== 'boolean')
        invalid(path, 'queryScope must be boolean');
      return {
        ...base,
        type,
        props: {
          width: optional(data.width, oneOf(...schemaWidths), 'full', path),
          queryScope: data.queryScope ?? false,
        },
      };
    }
    case 'grid': {
      const data = fields(value, ['columns', 'gap', 'responsiveTo'], path);
      return {
        ...base,
        type,
        props: {
          columns: optional(data.columns, responsive(columns), 1, `${path}.columns`),
          gap: optional(data.gap, responsive(gap), 4, `${path}.gap`),
          responsiveTo: optional(
            data.responsiveTo,
            oneOf('viewport', 'container'),
            'viewport',
            `${path}.responsiveTo`,
          ),
        },
      };
    }
    case 'stack': {
      const data = fields(value, ['direction', 'gap'], path);
      return {
        ...base,
        type,
        props: {
          direction: optional(
            data.direction,
            responsive(oneOf('row', 'column')),
            'column',
            `${path}.direction`,
          ),
          gap: optional(data.gap, responsive(gap), 4, `${path}.gap`),
        },
      };
    }
    case 'card':
      fields(value, [], path);
      return { ...base, type, props: {} };
  }
}

export function parseLayoutSchema(source: string, actions: LayoutActions): LayoutDocument {
  if (
    source.length > schemaLimits.bytes ||
    new TextEncoder().encode(source).byteLength > schemaLimits.bytes
  )
    invalid('document', 'input exceeds the byte budget');
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    invalid('document', 'invalid JSON');
  }
  const document = fields(data, ['version', 'root'], 'document');
  if (document.version !== 1) invalid('document.version', 'unsupported version');
  const ids = new Set<string>();

  function walk(input: unknown, depth: number, path: string): LayoutNode {
    if (depth > schemaLimits.depth || ids.size >= schemaLimits.nodes)
      invalid(path, 'layout exceeds the depth or node budget');
    const node = fields(input, ['id', 'type', 'props', 'children'], path);
    const { id, type, props = {}, children } = node;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(id) || ids.has(id))
      invalid(path, 'node IDs must be valid and unique');
    ids.add(id);

    const propPath = `${path}.props`;
    if (type === 'text' || type === 'action') {
      if (children !== undefined) invalid(path, 'leaf nodes cannot have children');
      const leaf = fields(props, type === 'text' ? ['label'] : ['label', 'action'], propPath);
      const text = label(leaf.label, `${propPath}.label`);
      if (type === 'text') return { id, type, props: { label: text } };
      if (typeof leaf.action !== 'string' || !actions.has(leaf.action))
        invalid(`${propPath}.action`, 'unregistered action');
      return { id, type, props: { label: text, action: leaf.action } };
    }
    if (type !== 'container' && type !== 'grid' && type !== 'stack' && type !== 'card')
      invalid(path, 'unregistered component');
    if (!Array.isArray(children)) invalid(path, 'expected a children array');
    return branchProps(type, props, propPath, {
      id,
      children: children.map((child, index) =>
        walk(child, depth + 1, `${path}.children[${index}]`),
      ),
    });
  }

  return { version: 1, root: walk(document.root, 1, 'document.root') };
}
