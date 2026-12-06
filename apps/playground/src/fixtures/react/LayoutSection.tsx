import {
  UiCard,
  UiContainer,
  UiDataTable,
  UiDatePicker,
  UiGrid,
  UiGridItem,
  UiScrollArea,
  UiSidebar,
  UiSplitPane,
  UiStack,
} from '@neoverse-ui/react';
import { useState } from 'react';
import { layoutColumns, layoutDirection, layoutItems, layoutSpacing } from '../layout-primitives';
import AppShellSection from './AppShellSection';
import LayoutQuerySection from './LayoutQuerySection';

const rows = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Systems', score: 98 },
  { id: 'grace', name: 'Grace Hopper', role: 'Compiler', score: 96 },
  { id: 'alan', name: 'Alan Turing', role: 'Research', score: 94 },
];
const columns = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'role', header: 'Role', sortable: true },
  { key: 'score', header: 'Score', sortable: true, align: 'end' as const },
];

const changes = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

export default function LayoutSection() {
  const [date, setDate] = useState<string | null>('2026-11-15');
  return (
    <section className="grid gap-4" data-layout-fixture>
      <h2 className="text-title-md font-title text-primary">Layout adapters</h2>

      <UiContainer
        as="section"
        width="full"
        padded={false}
        data-contract-layout
        data-react-adapter="UiContainer"
      >
        <UiStack gap={6}>
          <UiGrid
            columns={layoutColumns}
            gap={layoutSpacing}
            data-contract-layout-fixed
            data-react-adapter="UiGrid"
          >
            {layoutItems.map((item) => (
              <UiCard key={item.en}>
                <button type="button">{item.en}</button>
              </UiCard>
            ))}
          </UiGrid>
          <UiGrid minColumnWidth="16rem" gap={layoutSpacing} data-contract-layout-auto>
            {layoutItems.map((item) => (
              <UiCard key={item.en}>{item.en}</UiCard>
            ))}
          </UiGrid>
          <UiStack
            direction={layoutDirection}
            gap={layoutSpacing}
            data-contract-layout-stack
            data-react-adapter="UiStack"
          >
            <span>Stack A</span>
            <span>Stack B</span>
          </UiStack>
          <UiGrid columns={{ base: 1, md: 3 }} gap={4} data-contract-layout-span-grid>
            <UiGridItem colSpan={{ base: 'full', md: 2 }} data-react-adapter="UiGridItem">
              <UiCard>Spanning feature</UiCard>
            </UiGridItem>
            <UiGridItem>
              <UiCard>Side tile</UiCard>
            </UiGridItem>
          </UiGrid>
        </UiStack>
      </UiContainer>
      <div data-contract-split-pane data-react-adapter="UiSplitPane">
        <UiSplitPane
          defaultSize={38}
          minPrimary={20}
          minSecondary={25}
          step={4}
          stackBelow="md"
          style={{ minBlockSize: '10rem' }}
          data-contract-split-pane-root
          primary={<UiCard>Primary pane</UiCard>}
          secondary={<UiCard>Secondary pane</UiCard>}
        />
      </div>
      <LayoutQuerySection />
      <AppShellSection />

      <div data-react-adapter="UiSidebar" className="h-80 w-full max-w-container-md">
        <UiSidebar ariaLabel="Fixture sidebar" header={<strong>N</strong>} footer="Account">
          <a href="/overview">Overview</a>
          <a href="/projects">Projects</a>
        </UiSidebar>
      </div>

      <div data-react-adapter="UiScrollArea">
        <UiScrollArea header="Release notes" maxHeight="10rem">
          <div className="grid gap-2 p-3" data-contract-scroll-body>
            {changes.map((change, index) => (
              <p key={change}>Change {index + 1} — scroll shadows follow the edge.</p>
            ))}
          </div>
        </UiScrollArea>
      </div>

      <div data-react-adapter="UiDataTable">
        <UiDataTable
          rows={rows}
          columns={columns}
          rowKey="id"
          pageSize={2}
          selectable
          ariaLabel="Fixture table"
        />
      </div>

      <div data-react-adapter="UiDatePicker">
        <UiDatePicker
          value={date}
          onValueChange={setDate}
          name="fixture-date"
          ariaLabel="Fixture date"
          locale="en-US"
          firstDayOfWeek={5}
        />
      </div>
    </section>
  );
}
