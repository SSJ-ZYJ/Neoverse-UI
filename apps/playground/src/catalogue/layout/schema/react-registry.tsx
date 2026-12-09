import { UiButton, UiCard, UiContainer, UiGrid, UiStack } from '@neoverse-ui/react';
import type { ReactElement } from 'react';
import type { LayoutActions, LayoutNode } from './model';

const registry = {
  container: UiContainer,
  grid: UiGrid,
  stack: UiStack,
  card: UiCard,
  action: UiButton,
  text: 'p',
} as const;

export function renderSchemaReact(node: LayoutNode, actions: LayoutActions): ReactElement {
  const attrs = { 'data-schema-node': node.id };
  if (node.type === 'text')
    return (
      <registry.text key={node.id} {...attrs}>
        {node.props.label}
      </registry.text>
    );
  if (node.type === 'action') {
    return (
      <registry.action key={node.id} {...attrs} onClick={actions.get(node.props.action)}>
        {node.props.label}
      </registry.action>
    );
  }
  const children = node.children.map((child) => renderSchemaReact(child, actions));
  switch (node.type) {
    case 'container':
      return (
        <registry.container key={node.id} {...attrs} {...node.props}>
          {children}
        </registry.container>
      );
    case 'grid':
      return (
        <registry.grid key={node.id} {...attrs} {...node.props}>
          {children}
        </registry.grid>
      );
    case 'stack':
      return (
        <registry.stack key={node.id} {...attrs} {...node.props}>
          {children}
        </registry.stack>
      );
    case 'card':
      return (
        <registry.card key={node.id} {...attrs}>
          {children}
        </registry.card>
      );
  }
}
