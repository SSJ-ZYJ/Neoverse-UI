import { UiButton, UiCard, UiContainer, UiGrid, UiStack } from '@neoverse-ui/vue';
import { h, type VNode } from 'vue';
import type { LayoutActions, LayoutNode } from './model';

const registry = {
  container: UiContainer,
  grid: UiGrid,
  stack: UiStack,
  card: UiCard,
  action: UiButton,
  text: 'p',
} as const;

export function renderSchemaVue(node: LayoutNode, actions: LayoutActions): VNode {
  const attrs = { key: node.id, 'data-schema-node': node.id };
  if (node.type === 'text') return h(registry.text, attrs, node.props.label);
  if (node.type === 'action') {
    return h(
      registry.action,
      { ...attrs, onClick: actions.get(node.props.action) },
      {
        default: () => node.props.label,
      },
    );
  }
  return h(
    registry[node.type],
    { ...attrs, ...node.props },
    {
      default: () => node.children.map((child) => renderSchemaVue(child, actions)),
    },
  );
}
