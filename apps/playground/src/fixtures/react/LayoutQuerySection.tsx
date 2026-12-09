import { UiContainer, UiGrid, UiStack } from '@neoverse-ui/react';
import {
  layoutDirection,
  layoutSpacing,
  queryColumns,
  queryScopes,
  unrelatedQueryScope,
} from '../layout-primitives';

export default function LayoutQuerySection() {
  return (
    <div className="flex flex-wrap gap-4" data-contract-layout-query>
      {queryScopes.map((scope) => (
        <UiContainer
          key={scope.id}
          data-query-scope={scope.id}
          style={{ inlineSize: scope.inlineSize }}
          width="full"
          padded={false}
          queryScope
        >
          <UiGrid
            responsiveTo="container"
            columns={queryColumns}
            gap={layoutSpacing}
            data-query-grid
          >
            <span>A</span>
            <span>B</span>
            <span>C</span>
          </UiGrid>
          <UiStack responsiveTo="container" direction={layoutDirection} data-query-stack>
            <span>First</span>
            <span>Second</span>
          </UiStack>
          {scope.nested && (
            <UiContainer
              width="full"
              padded={false}
              queryScope
              style={{ inlineSize: 'min(100%, 19rem)' }}
              data-query-scope="nested"
            >
              <UiGrid responsiveTo="container" columns={queryColumns} data-query-grid>
                <span>A</span>
                <span>B</span>
                <span>C</span>
              </UiGrid>
            </UiContainer>
          )}
          {scope.nested && (
            <div style={unrelatedQueryScope} data-query-unrelated>
              <UiGrid responsiveTo="container" columns={queryColumns}>
                <span>A</span>
                <span>B</span>
                <span>C</span>
              </UiGrid>
            </div>
          )}
        </UiContainer>
      ))}
      <UiGrid responsiveTo="container" columns={queryColumns} data-query-unscoped>
        <span>A</span>
        <span>B</span>
        <span>C</span>
      </UiGrid>
    </div>
  );
}
