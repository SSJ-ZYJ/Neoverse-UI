import { expect, test } from 'bun:test';
import type { ButtonProps } from '@neoverse-ui/vue';
import { h, type VNode, watchSyncEffect } from 'vue';
import { specimenById } from '../features/catalogue/lab-modules';
import { defineComposition, defineSpecimen } from '../features/specimens/lab-specimen-config';

const specimen = defineSpecimen<ButtonProps, { presses: number }>()({
  initialProps: { size: 'sm', disabled: false },
  initialState: () => ({ presses: 0 }),
  controls: {
    props: {
      size: {
        kind: 'select',
        label: { en: 'Size', zh: '尺寸' },
        options: [{ value: 'lg', label: { en: 'Large', zh: '大' } }],
      },
      disabled: { kind: 'boolean', label: { en: 'Disabled', zh: '禁用' } },
      surface: {
        kind: 'select',
        label: { en: 'Surface', zh: '表面' },
        options: [{ value: 'none', label: { en: 'None', zh: '无' } }],
      },
    },
    state: {
      presses: { kind: 'number', label: { en: 'Presses', zh: '按下次数' }, min: 0, max: 10 },
    },
  },
  render: ({ props, state, setState }) =>
    h('button', { ...props, onClick: () => setState('presses', state.presses + 1) }, state.presses),
});

test('a preview omits inherited props and restores explicit specimen values on reset', () => {
  const session = specimen.createSession();
  expect(session.render('en').props).toMatchObject({ size: 'sm', disabled: false });
  expect(session.render('en').props).not.toHaveProperty('surface');

  expect(session.edit('props', 'size', 'lg')).toBe(true);
  expect(session.edit('props', 'surface', 'none')).toBe(true);
  expect(session.render('en').props).toMatchObject({ size: 'lg', surface: 'none' });
  expect(session.fields.find(({ key }) => key === 'size')?.edited).toBe(true);
  expect(session.edit('props', 'surface', undefined)).toBe(true);
  expect(session.render('en').props).not.toHaveProperty('surface');

  session.reset();
  expect(session.render('en').props).toMatchObject({ size: 'sm', disabled: false });
  expect(session.fields.some(({ edited }) => edited)).toBe(false);
});

test('a session rejects undeclared and invalid edits without changing the preview', () => {
  const session = specimen.createSession();
  expect(session.edit('props', 'size', 'xl')).toBe(false);
  expect(session.edit('props', 'disabled', 'true')).toBe(false);
  expect(session.edit('props', 'size', undefined)).toBe(false);
  expect(session.edit('props', 'variant', 'ghost')).toBe(false);
  expect(session.edit('props', 'constructor', 'ghost')).toBe(false);
  for (const value of [-1, 11, 2.5, Number.NaN, Infinity, '', '3']) {
    expect(session.edit('state', 'presses', value)).toBe(false);
  }
  expect(session.render('en').props).toMatchObject({ size: 'sm', disabled: false });
  expect(session.render('en').props).not.toHaveProperty('variant');
  expect(session.render('en').children).toBe('0');
});

test('a live preview and its Inspector share state without affecting another session', () => {
  const session = specimen.createSession();
  const other = specimen.createSession();
  const press = session.render('en').props?.onClick;
  if (typeof press !== 'function') throw new Error('Missing preview action');
  press();
  expect(session.fields.find(({ key }) => key === 'presses')?.value).toBe(1);
  expect(session.edit('state', 'presses', 7)).toBe(true);
  expect(session.render('en').children).toBe('7');
  expect(other.render('en').children).toBe('0');
  session.reset();
  expect(session.render('en').children).toBe('0');
});

const compositionPresets = [
  {
    id: 'overview',
    label: { en: 'Overview', zh: '总览' },
    props: { compact: false, progress: 30 },
    state: { mode: 'read' },
  },
  {
    id: 'detail',
    label: { en: 'Detail', zh: '详情' },
    props: { compact: true, progress: 75 },
    state: { mode: 'edit' },
  },
] as const;

type TestPreset = (typeof compositionPresets)[number];

function defineTestComposition(presets: [TestPreset, ...TestPreset[]]) {
  return defineComposition<{ compact: boolean; progress: number }, { mode: 'read' | 'edit' }>()({
    presets,
    controls: {
      props: {
        compact: { kind: 'boolean', label: { en: 'Compact', zh: '紧凑' } },
        progress: { kind: 'number', label: { en: 'Progress', zh: '进度' }, min: 0, max: 100 },
      },
      state: {
        mode: {
          kind: 'select',
          label: { en: 'Mode', zh: '模式' },
          options: compositionPresets.map(({ label, state }) => ({ label, value: state.mode })),
        },
      },
    },
    render: ({ props, state, setState }) =>
      h('button', { ...props, ...state, onClick: () => setState('mode', 'read') }),
  });
}

test('a composition applies the full preset and resets temporary edits to that preset', () => {
  const definition = defineTestComposition([...compositionPresets]);
  const session = definition.createSession();
  const preset = session.fields.find(({ source }) => source === 'preset');
  expect(preset?.value).toBe('overview');
  expect(session.render('en').props).toMatchObject({ compact: false, progress: 30, mode: 'read' });
  expect(session.edit('props', 'progress', 100)).toBe(true);
  expect(session.edit('preset', 'preset', 'detail')).toBe(true);
  expect(preset?.value).toBe('detail');
  expect(session.render('en').props).toMatchObject({ compact: true, progress: 75, mode: 'edit' });
  expect(session.fields.some(({ edited }) => edited)).toBe(false);

  const onClick = session.render('en').props?.onClick;
  if (typeof onClick !== 'function') throw new Error('Missing preview action');
  onClick();
  expect(session.fields.find(({ key }) => key === 'mode')?.value).toBe('read');
  expect(session.edit('props', 'compact', false)).toBe(true);
  expect(session.edit('props', 'progress', 0)).toBe(true);
  expect(session.edit('preset', 'preset', 'missing')).toBe(false);
  expect(session.edit('props', 'progress', 101)).toBe(false);
  expect(session.edit('state', 'mode', 'missing')).toBe(false);
  expect(session.render('zh').props).toMatchObject({ compact: false, progress: 0, mode: 'read' });
  expect(definition.createSession().render('en').props?.mode).toBe('read');

  session.reset();
  expect(preset?.value).toBe('detail');
  expect(session.render('en').props).toMatchObject({ compact: true, progress: 75, mode: 'edit' });
  expect(session.fields.some(({ edited }) => edited)).toBe(false);
  expect(session.edit('preset', 'preset', 'overview')).toBe(true);
  expect(session.render('en').props).toMatchObject({ compact: false, progress: 30, mode: 'read' });
});

test('a composition rejects duplicate IDs, invalid IDs and invalid built-in configurations', () => {
  const [overview] = compositionPresets;
  expect(() => defineTestComposition([overview, overview])).toThrow(
    'Duplicate preset ID: overview',
  );
  // Deliberately bypass the authored literal types to exercise runtime validation.
  const invalid = (preset: object) => ({ ...overview, ...preset }) as typeof overview;
  expect(() => defineTestComposition([invalid({ id: 'Not stable' })])).toThrow('Invalid preset ID');
  expect(() => defineTestComposition([invalid({ props: { compact: false } })])).toThrow('progress');
  expect(() =>
    defineTestComposition([invalid({ props: { compact: false, progress: -1 } })]),
  ).toThrow('progress');
  expect(() => defineTestComposition([invalid({ state: { mode: 'other' } })])).toThrow('mode');
});

test('an Inspector observer sees preset selection and all fields change together', () => {
  const session = defineTestComposition([...compositionPresets]).createSession();
  expect(session.edit('props', 'progress', 50)).toBe(true);
  const snapshots: unknown[][] = [];
  const stop = watchSyncEffect(() => {
    snapshots.push(session.fields.map(({ value }) => value));
  });
  try {
    expect(session.edit('preset', 'preset', 'detail')).toBe(true);
    expect(snapshots).toEqual([
      ['overview', false, 50, 'read'],
      ['detail', true, 75, 'edit'],
    ]);
  } finally {
    stop();
  }
});

function openSession(id: string) {
  const preview = specimenById(id)?.preview;
  if (preview === undefined || typeof preview === 'function') {
    throw new Error(`No editable preview for ${id}`);
  }
  return preview.createSession();
}

test('blocked controls retain edited values until reset', () => {
  for (const [id, next, blockedBy] of [
    ['forms-select', 'remote', ['disabled', 'readonly']],
    ['forms-checkbox', false, ['disabled']],
    ['forms-radio-group', 'preview', ['disabled']],
    ['forms-textarea', 'Draft notes', ['readonly']],
    ['forms-switch', false, ['readonly']],
  ] as const) {
    const session = openSession(id);
    const field = session.fields.find(({ key }) => key === 'modelValue');
    const initial = field?.value;
    expect(session.edit('state', 'modelValue', next), id).toBe(true);
    expect(field?.edited, id).toBe(true);
    for (const key of blockedBy) {
      expect(session.edit('props', key, true), id).toBe(true);
      expect(field?.disabled, id).toBe(true);
      expect(session.edit('state', 'modelValue', initial), id).toBe(false);
      expect(field?.value, id).toBe(next);
      if (id !== 'forms-select') expect(session.render('en').props?.modelValue, id).toBe(next);
      expect(session.edit('props', key, false), id).toBe(true);
      expect(field?.disabled, id).toBe(false);
    }
    session.reset();
    expect(field?.value, id).toBe(initial);
    expect(
      session.fields.some(({ edited }) => edited),
      id,
    ).toBe(false);
  }
});

test('the Tabs session accepts only enabled tabs and resets the selected tab', () => {
  const session = openSession('data-display-tabs');
  const selected = session.fields.find(({ key }) => key === 'modelValue');
  expect(session.render('en').props?.modelValue).toBe('overview');
  for (const value of ['disabled', 'missing', false, undefined]) {
    expect(session.edit('state', 'modelValue', value)).toBe(false);
  }
  expect(session.edit('props', 'modelValue', 'activity')).toBe(false);
  expect(selected?.edited).toBe(false);
  expect(session.edit('state', 'modelValue', 'activity')).toBe(true);
  expect(selected?.edited).toBe(true);
  expect(session.render('zh').props?.modelValue).toBe('activity');
  session.reset();
  expect(session.render('en').props?.modelValue).toBe('overview');
  expect(selected?.edited).toBe(false);
});

/** Wrapper nodes own layout, so read the props of every rendered node. */
function renderedProps(vnode: VNode): Array<Record<string, unknown>> {
  const queue: VNode[] = [vnode];
  const found: Array<Record<string, unknown>> = [];
  while (queue.length > 0) {
    const node = queue.pop();
    if (node === undefined) continue;
    if (node.props) found.push(node.props as Record<string, unknown>);
    if (Array.isArray(node.children)) queue.push(...(node.children as VNode[]));
  }
  return found;
}

test('radius edits reach the control and clearing them restores its own corners', () => {
  for (const id of ['controls-button', 'controls-icon-button', 'controls-action']) {
    const session = openSession(id);
    const overrides = () =>
      renderedProps(session.render('en')).filter((props) => 'radius' in props);
    expect(overrides()).toEqual([]);
    expect(session.edit('props', 'radius', 'pill')).toBe(true);
    expect(overrides()).toEqual([expect.objectContaining({ radius: 'pill' })]);
    expect(session.edit('props', 'radius', undefined)).toBe(true);
    expect(overrides()).toEqual([]);
    expect(session.edit('props', 'radius', 'none')).toBe(true);
    expect(overrides()).toEqual([expect.objectContaining({ radius: 'none' })]);
    session.reset();
    expect(overrides()).toEqual([]);
  }
});

test('pagination keeps the current page and radius when the page count becomes unknown', () => {
  const session = openSession('data-display-pagination');
  const changePage = session.render('en').props?.['onUpdate:page'];
  if (typeof changePage !== 'function') throw new Error('Missing page selection');
  changePage(6);
  expect(session.edit('props', 'radius', 'xl')).toBe(true);
  expect(session.edit('props', 'unknownPageCount', true)).toBe(true);
  const props = session.render('zh').props;
  expect(props).toMatchObject({ page: 6, radius: 'xl', hasPrevious: true, hasNext: true });
  expect(props).not.toHaveProperty('totalPages');
  session.reset();
  expect(session.render('en').props).not.toHaveProperty('radius');
});

test('the Disclosure session owns its expanded state and toggles from the stage', () => {
  const session = openSession('data-display-disclosure');
  const expanded = session.fields.find(({ key }) => key === 'open');
  expect(session.render('en').props?.open).toBe(false);
  const toggle = session.render('en').props?.['onUpdate:open'];
  if (typeof toggle !== 'function') throw new Error('Missing disclosure toggle');
  toggle(true);
  expect(session.render('en').props?.open).toBe(true);
  expect(expanded?.value).toBe(true);
  expect(session.edit('state', 'open', false)).toBe(true);
  expect(session.render('en').props?.open).toBe(false);
});

test('the Toast session keeps its variant while the visibility control opens it', () => {
  const session = openSession('status-feedback-toast');
  const toast = (vnode: ReturnType<typeof session.render>) =>
    Array.isArray(vnode.children) ? (vnode.children[1] as VNode) : undefined;
  expect(toast(session.render('en'))?.props).toMatchObject({ open: false, variant: 'success' });
  expect(session.edit('props', 'variant', 'warning')).toBe(true);
  expect(session.edit('props', 'presentation', 'action')).toBe(true);
  expect(session.edit('state', 'open', true)).toBe(true);
  expect(toast(session.render('en'))?.props).toMatchObject({
    open: true,
    variant: 'warning',
    presentation: 'action',
  });
  const dismiss = toast(session.render('en'))?.props?.['onUpdate:open'];
  if (typeof dismiss !== 'function') throw new Error('Missing toast dismissal');
  dismiss(false);
  expect(toast(session.render('en'))?.props?.open).toBe(false);
  session.reset();
  expect(toast(session.render('en'))?.props).toMatchObject({
    open: false,
    variant: 'success',
    presentation: 'compact',
  });
});

test('validation reaches the rendered control and clearing it removes the field message', () => {
  for (const [id, validation] of [
    ['forms-textarea', 'error'],
    ['forms-switch', 'warning'],
  ] as const) {
    const session = openSession(id);
    expect(session.edit('props', 'validation', validation)).toBe(true);
    expect(session.render('en').props?.validation).toBe(validation);
  }

  const field = openSession('forms-field-states');
  expect(field.render('en').props?.message).toMatch(/\S/);
  expect(field.edit('props', 'validation', 'none')).toBe(true);
  expect(field.render('en').props?.message).toBeUndefined();
  expect(field.edit('props', 'required', false)).toBe(true);
  expect(field.render('en').props?.required).toBe(false);
});

test('specimen sessions own local material scope overrides, reject invalid scopes, and reset cleanly', () => {
  const button = openSession('controls-button');
  expect(button.supportsMaterialScope).toBe(true);
  expect(button.materialScope).toBe('inherit');
  expect(button.setMaterialScope('frosted')).toBe(true);
  expect(button.materialScope).toBe('frosted');
  expect(button.setMaterialScope('unknown')).toBe(false);
  expect(button.materialScope).toBe('frosted');
  button.reset();
  expect(button.materialScope).toBe('inherit');

  const core = openSession('materials-core');
  expect(core.supportsMaterialScope).toBe(false);
  expect(core.setMaterialScope('solid')).toBe(false);
  expect(core.materialScope).toBe('inherit');

  const composition = openSession('composition-control-cluster');
  expect(composition.setMaterialScope('solid')).toBe(true);
  expect(composition.edit('props', 'surface', 'auto')).toBe(true);
  expect(composition.edit('props', 'surface', 'frosted')).toBe(true);
  expect(composition.edit('preset', 'preset', 'compact-workspace')).toBe(true);
  expect(composition.materialScope).toBe('inherit');
});
