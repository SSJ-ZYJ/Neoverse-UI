import { describe, expect, test } from 'bun:test';
import { renderToString as renderReact } from 'react-dom/server';
import { createSSRApp } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { sampleSchema } from '../catalogue/layout/schema/fixture';
import { schemaLimits } from '../catalogue/layout/schema/model';
import { parseLayoutSchema } from '../catalogue/layout/schema/parse';
import { renderSchemaReact } from '../catalogue/layout/schema/react-registry';
import { renderSchemaVue } from '../catalogue/layout/schema/vue-registry';

const actions = new Map([['bookmark', () => undefined]]);
const node = (id: string, label = 'Read') => ({ id, type: 'text', props: { label } });
const container = (id: string, children: unknown[]) => ({ id, type: 'container', children });
const parse = (root: unknown, version = 1) =>
  parseLayoutSchema(JSON.stringify({ version, root }), actions);

describe('Experimental layout schema', () => {
  test('both presets and both languages use the same stable tree', () => {
    const original = parseLayoutSchema(sampleSchema('columns', false), actions);
    const alternate = parseLayoutSchema(sampleSchema('stacked', true), actions);
    expect(original.root.id).toBe(alternate.root.id);
    if (original.root.type !== 'container' || alternate.root.type !== 'container')
      throw new Error('Expected a query scope');
    expect(original.root.props.queryScope).toBe(true);
    expect(original.root.children[0]).toMatchObject({
      id: 'chapters',
      props: { columns: { base: 1, md: 2 } },
    });
    expect(alternate.root.children[0]).toMatchObject({ id: 'chapters', props: { columns: 1 } });
  });

  test('allows plain markup-looking text without treating it as component markup', () => {
    expect(parse(node('content', '<b>Read</b>')).root.props).toEqual({ label: '<b>Read</b>' });
  });

  test('both adapters render deterministic server markup and escape text', async () => {
    const label = '<b>Read</b>';
    const document = parse(container('root', [node('read', label)]));
    const vue = () =>
      renderVue(createSSRApp({ render: () => renderSchemaVue(document.root, actions) }));
    const react = () => renderReact(renderSchemaReact(document.root, actions));
    const frames = [await vue(), react()];
    expect([await vue(), react()]).toEqual(frames);
    for (const html of frames) {
      expect(html).toContain('data-schema-node="read"');
      expect(html).toContain('&lt;b&gt;Read&lt;/b&gt;');
      expect(html).not.toContain(label);
    }
  });

  test('rejects unsupported versions, components, props, actions and malformed values', () => {
    expect(() => parse(node('read'), 2)).toThrow('unsupported version');
    const invalid = [
      { id: 'element', type: 'iframe', children: [] },
      { ...node('read'), props: { label: 'read', innerHTML: '<p>read</p>' } },
      { ...node('read'), props: { label: 'read', style: {} } },
      { ...node('read'), props: { label: 'read', onClick: 'bookmark' } },
      { id: 'read', type: 'action', props: { label: 'Read', action: 'constructor' } },
      { id: 'read', type: 'action', props: { label: 'Read', action: 'missing' } },
      { id: 'grid', type: 'grid', children: [], props: { columns: { unknown: 2 } } },
      { id: 'grid', type: 'grid', children: [], props: { columns: { base: 0 } } },
      { id: 'grid', type: 'grid', children: [], props: { gap: '2' } },
      { id: 'stack', type: 'stack', children: [], props: { direction: 'reverse' } },
      { ...container('root', []), props: { queryScope: 'true' } },
      { ...node('read'), children: [] },
      { ...container('root', []), children: null },
    ];
    for (const root of invalid) expect(() => parse(root)).toThrow('document.root');
    expect(() =>
      parseLayoutSchema(
        '{"version":1,"root":{"id":"root","type":"grid","children":[],"props":{"columns":{"__proto__":2}}}}',
        actions,
      ),
    ).toThrow('unknown breakpoint');
  });

  test('bounds input, depth, number of nodes, labels and duplicate IDs', () => {
    expect(() => parseLayoutSchema('界'.repeat(schemaLimits.bytes / 2), actions)).toThrow(
      'byte budget',
    );
    expect(() => parse(container('root', [node('root')]))).toThrow('valid and unique');
    expect(() => parse(node('read', 'x'.repeat(schemaLimits.label + 1)))).toThrow('short text');
    expect(() =>
      parse(
        container(
          'root',
          Array.from({ length: schemaLimits.nodes }, (_, i) => node(`n-${i}`)),
        ),
      ),
    ).toThrow('node budget');
    let nested: unknown = node('bottom');
    for (let i = 0; i < schemaLimits.depth; i++) nested = container(`depth-${i}`, [nested]);
    expect(() => parse(nested)).toThrow('depth');
  });
});
