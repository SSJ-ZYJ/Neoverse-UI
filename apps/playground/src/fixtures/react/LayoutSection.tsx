import { UiDataTable, UiDatePicker, UiScrollArea, UiSidebar } from '@neoverse-ui/react';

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
  return (
    <section className="grid gap-4" data-layout-fixture>
      <h2 className="text-title-md font-title text-primary">Layout adapters</h2>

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
          value="2026-11-15"
          ariaLabel="Fixture date"
          locale="en-US"
          firstDayOfWeek={5}
        />
      </div>
    </section>
  );
}
