import {
  type TerminalSegmentIcon,
  type TerminalTitlebar,
  UiBadge,
  UiButton,
  UiControlSurface,
  UiDock,
  UiNavigationItem,
  UiScrollbar,
  UiSegmentedControl,
  UiSkeleton,
  UiStatCard,
  UiStatusIndicator,
  UiStepFlow,
  UiTerminalEcho,
  UiTerminalLine,
  UiTerminalPrompt,
  UiTerminalSurface,
  UiTerminalTranscript,
  UiTimeline,
  UiTooltipSurface,
  useAnchoredTooltip,
  useDockSelection,
} from '@neoverse-ui/react';
import { Fragment, useState } from 'react';
import { scrollbarItems, scrollbarViewportAttrs } from '../../catalogue/display/scrollbar-items';
import { appCopy, type Locale, localize } from '../../content/playground-content';
import {
  followPreviewLink,
  previewDestinationHref,
  readPreviewDestination,
} from '../../runtime/navigation-preview-route';
import {
  type FixtureCopy,
  fixtureLanguageSegments,
  getFixtureCopy,
  pickNext,
  type TerminalHistoryLine,
  terminalSegmentsFor,
} from './fixture-copy';

function ContainerScrollbar({ locale }: { locale: Locale }) {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-w-0">
      <section
        ref={setViewport}
        className="max-h-72 overflow-auto rounded-control p-2"
        {...scrollbarViewportAttrs(locale)}
      >
        <ol className="grid min-w-[max(36rem,125%)] divide-y divide-subtle">
          {scrollbarItems.map((item) => (
            <li key={item.number} className="flex items-center gap-3 px-3 py-4">
              <span className="text-code text-accent-primary">{item.number}</span>
              <span className="text-label font-label text-primary">
                {localize(item.label, locale)}
              </span>
              <span className="ms-auto text-caption text-secondary">
                {localize(item.detail, locale)}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <UiScrollbar target={viewport} orientation="both" />
    </div>
  );
}

export default function ParityFixturesSection({
  locale,
  contractMode,
  copy,
}: {
  locale: Locale;
  contractMode: boolean;
  copy: FixtureCopy;
}) {
  const [active, setActive] = useState(0);
  const { activeTrigger, triggerProps, tooltipProps } = useAnchoredTooltip();
  const [dockDestination, setDockDestination] = useState(() => readPreviewDestination('dock'));
  const [segment, setSegment] = useState<Locale>(locale);
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reject, setReject] = useState(false);
  const [options, setOptions] = useState(true);
  const [command, setCommand] = useState('');
  const [busy, setBusy] = useState(false);
  const [terminalTitlebar, setTerminalTitlebar] = useState<TerminalTitlebar>('auto');
  const [terminalHostIcon, setTerminalHostIcon] = useState<TerminalSegmentIcon>('auto');
  const [terminalMaximized, setTerminalMaximized] = useState(false);
  const terminalSegments = terminalSegmentsFor(terminalHostIcon);
  const cycleTitlebar = () =>
    setTerminalTitlebar((value) =>
      pickNext(['auto', 'macos', 'windows', 'linux', 'default'], value),
    );
  const cycleHostIcon = () =>
    setTerminalHostIcon((value) =>
      pickNext(['auto', 'windows-terminal', 'powershell', 'macos'], value),
    );
  const [lines, setLines] = useState<TerminalHistoryLine[]>([
    { text: 'help --all', segments: terminalSegmentsFor('auto').map((entry) => ({ ...entry })) },
  ]);
  const [follow, setFollow] = useState(true);
  const [scrollbar, setScrollbar] = useState(true);
  const [hideNative, setHideNative] = useState(!contractMode);
  const [password, setPassword] = useState(false);
  const [mounted, setMounted] = useState(true);
  const text = (en: string, zh: string) => (locale === 'zh' ? zh : en);
  const labels = segment === locale ? copy : getFixtureCopy(segment);
  const languageOptions = [
    { value: 'en', label: 'EN' },
    { value: 'blocked', label: text('Unavailable', '不可用'), disabled: true },
    { value: 'zh', label: '中文' },
  ];
  const dockItems = [
    { label: labels.home, id: 'react-dock-home' },
    { label: labels.docs, id: 'react-dock-docs' },
  ] as const;
  const dockActive = dockItems.find(({ id }) => id === dockDestination) ?? dockItems[0];
  const { selected, navigate } = useDockSelection(dockActive.id);
  const stackedItems = [
    { id: 'home', label: copy.home, path: 'm4 10 8-7 8 7v10h-5v-6H9v6H4V10Z' },
    { id: 'posts', label: text('Posts', '文章'), path: 'M6 3h9l3 3v15H6V3Zm3 6h6M9 13h6M9 17h4' },
    { id: 'topics', label: text('Topics', '专题'), path: 'M3 6h7l2 2h9v10H3V6Z' },
  ];

  return (
    <section data-react-parity-fixture className="grid min-w-0 gap-4">
      <h2 className="text-subtitle font-heading">
        {text('Shared framework components', '跨框架共享组件')}
      </h2>
      <div className="flex flex-wrap gap-3">
        <UiBadge data-react-adapter="UiBadge" variant="success">
          {copy.ready}
        </UiBadge>
        <UiStatusIndicator data-react-adapter="UiStatusIndicator" loading={loading}>
          {copy.runtime}
        </UiStatusIndicator>
        <UiSkeleton
          data-react-adapter="UiSkeleton"
          variant="rect"
          width={120}
          height={24}
          radius="8px"
        />
        <UiTooltipSurface data-react-adapter="UiTooltipSurface">{copy.notice}</UiTooltipSurface>
      </div>
      <div className="flex gap-2" data-contract-tooltip>
        <UiButton
          {...triggerProps}
          data-contract-tooltip-trigger="export"
          data-hint={text('Select a file to export.', '请先选择要导出的文件。')}
          variant="secondary"
          aria-disabled="true"
        >
          {text('Export', '导出')}
        </UiButton>
        <UiButton
          {...triggerProps}
          data-contract-tooltip-trigger="publish"
          data-hint={text('Request approval before publishing.', '请先申请发布审批。')}
          variant="secondary"
          aria-disabled="true"
        >
          {text('Publish', '发布')}
        </UiButton>
      </div>
      <UiTooltipSurface {...tooltipProps}>{activeTrigger?.dataset.hint}</UiTooltipSurface>
      <UiStatCard
        data-react-adapter="UiStatCard"
        label={
          <span className="ui-section-title ui-section-title--success">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            {copy.count}
          </span>
        }
        value={lines.length}
        unit={text('lines', '行')}
        trend={copy.ready}
      />
      <UiTimeline
        data-react-adapter="UiTimeline"
        items={[{ id: 'ready', title: copy.ready, time: '2026', dateTime: '2026' }]}
      />
      <UiStepFlow
        data-react-adapter="UiStepFlow"
        items={[
          { id: 'build', title: copy.button, status: 'complete' },
          { id: 'runtime', title: copy.runtime, status: 'current', statusLabel: copy.ready },
        ]}
      />
      <UiControlSurface
        data-react-adapter="UiControlSurface"
        navigationIndicator
        data-parity-navigation
      >
        <UiNavigationItem
          data-react-adapter="UiNavigationItem"
          as="button"
          label={copy.home}
          active={active === 0}
          suffix={
            <small aria-hidden="true" data-contract-navigation-suffix>
              {' · 01'}
            </small>
          }
          decoration={
            <span aria-hidden="true" data-contract-navigation-decoration>
              •
            </span>
          }
          onClick={() => setActive(0)}
        />
        <UiNavigationItem
          as="button"
          label={copy.docs}
          active={active === 1}
          onClick={() => setActive(1)}
        />
      </UiControlSurface>
      <UiDock
        aria-label={copy.dock}
        shape="pill"
        widthMotionKey={segment}
        data-motion-width-stage
        data-parity-dock
      >
        {dockItems.map(({ label, id }) => {
          const href = previewDestinationHref('dock', id);
          return (
            <UiNavigationItem
              key={id}
              href={href}
              label={label}
              active={selected === id}
              aria-current={dockActive.id === id ? 'page' : undefined}
              onClick={(event) => {
                if (followPreviewLink(event, href)) void navigate(id, () => setDockDestination(id));
              }}
            />
          );
        })}
      </UiDock>
      <UiDock
        layout="stacked"
        shape="pill"
        style={{ width: 'min(22.5rem, 100vw - 2rem)' }}
        aria-label={copy.navigation}
        data-stacked-dock
      >
        {stackedItems.map(({ id, label, path }) => {
          const href = previewDestinationHref('dock', id);
          return (
            <UiNavigationItem
              key={id}
              label={label}
              href={href}
              draggable={false}
              active={(dockDestination ?? 'home') === id}
              icon={
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                >
                  <path d={path} />
                </svg>
              }
              onClick={(event) => {
                if (followPreviewLink(event, href)) setDockDestination(id);
              }}
            />
          );
        })}
      </UiDock>
      <UiSegmentedControl
        data-react-adapter="UiSegmentedControl"
        ariaLabel={text('Language', '语言')}
        options={languageOptions}
        value={segment}
        onValueChange={(value) => {
          if (!reject && (value === 'en' || value === 'zh')) setSegment(value);
        }}
        disabled={blocked}
      />
      <UiSegmentedControl
        data-parity-uncontrolled
        shape="rounded"
        ariaLabel={text('Uncontrolled language', '非受控语言')}
        options={
          options
            ? [
                { value: 'a', label: 'A' },
                { value: 'b', label: 'B' },
              ]
            : [{ value: 'c', label: 'C' }]
        }
        defaultValue="b"
      />
      <UiSegmentedControl
        data-segmented-example="stretch"
        stretch
        ariaLabel={text('Full-width language selector', '等宽语言选择器')}
        options={languageOptions}
        className="justify-self-start"
      />
      <UiSegmentedControl
        data-segmented-example="language"
        variant="language"
        ariaLabel={localize(appCopy.language.label, locale)}
        options={fixtureLanguageSegments(locale)}
        className="justify-self-start"
      />
      <div className="flex flex-wrap gap-2">
        <UiButton data-parity-disabled onClick={() => setBlocked((value) => !value)}>
          {text('Toggle disabled', '切换禁用')}
        </UiButton>
        <UiButton data-terminal-busy aria-pressed={busy} onClick={() => setBusy(!busy)}>
          {text('Wait for command', '等待命令完成')}
        </UiButton>
        <UiButton data-parity-loading onClick={() => setLoading((value) => !value)}>
          {text('Toggle loading', '切换加载')}
        </UiButton>
        <UiButton data-parity-reject onClick={() => setReject((value) => !value)}>
          {text('Reject selection', '拒绝选择更新')}
        </UiButton>
        <UiButton data-parity-options onClick={() => setOptions((value) => !value)}>
          {text('Replace options', '替换选项')}
        </UiButton>
        <UiButton data-parity-follow onClick={() => setFollow((value) => !value)}>
          {text('Toggle tail following', '切换末尾跟随')}
        </UiButton>
        <UiButton data-parity-scrollbar onClick={() => setScrollbar((value) => !value)}>
          {text('Toggle scrollbar', '切换滚动条')}
        </UiButton>
        <UiButton data-parity-native onClick={() => setHideNative((value) => !value)}>
          {text('Toggle native scrollbar', '切换原生滚动条')}
        </UiButton>
        <UiButton data-parity-password onClick={() => setPassword((value) => !value)}>
          {text('Toggle password input', '切换密码输入')}
        </UiButton>
        <UiButton data-parity-mount onClick={() => setMounted((value) => !value)}>
          {text('Toggle terminal', '切换终端')}
        </UiButton>
        <UiButton data-react-titlebar-cycle onClick={cycleTitlebar}>
          {terminalTitlebar}
        </UiButton>
        <UiButton data-react-icon-cycle onClick={cycleHostIcon}>
          {terminalHostIcon}
        </UiButton>
      </div>
      {mounted ? (
        <UiTerminalSurface
          data-react-adapter="UiTerminalSurface"
          title={text('React terminal', 'React 终端')}
          titlebar={terminalTitlebar}
          maximized={terminalMaximized}
          onWindowAction={(action) => action === 'maximize' && setTerminalMaximized((v) => !v)}
          status={<UiStatusIndicator status="success">{copy.ready}</UiStatusIndicator>}
          actions={
            <>
              <UiButton
                data-parity-append
                onClick={() => setLines((previous) => [...previous, { text: 'Appended output' }])}
              >
                {text('Append output', '追加输出')}
              </UiButton>
              <UiButton onClick={() => setLines([])}>{text('Clear', '清空')}</UiButton>
            </>
          }
        >
          <UiTerminalTranscript
            data-react-adapter="UiTerminalTranscript"
            followTail={follow}
            style={{ height: 240 }}
          >
            <UiTerminalLine preformatted tone="muted" text="Neoverse shell · interactive preview" />
            <UiTerminalLine data-react-adapter="UiTerminalLine" tone="success" text={copy.ready} />
            {lines.map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: This transcript only appends lines or clears the whole list.
              <Fragment key={`${index}-${line.text}`}>
                {line.segments ? (
                  <UiTerminalEcho
                    data-react-adapter="UiTerminalEcho"
                    symbol=">>>"
                    text={line.text}
                    segments={line.segments}
                  />
                ) : (
                  <UiTerminalLine text={line.text} />
                )}
              </Fragment>
            ))}
            <UiTerminalPrompt
              data-react-adapter="UiTerminalPrompt"
              label={busy ? text('Running command', '命令运行中') : text('Command', '命令')}
              symbol=">>>"
              busy={busy}
              value={command}
              onValueChange={setCommand}
              suggestion="help --all"
              disabled={blocked}
              readOnly={loading}
              type={password ? 'password' : 'text'}
              segments={terminalSegments}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !busy &&
                  !loading &&
                  !event.nativeEvent.isComposing &&
                  !event.repeat &&
                  command.trim()
                ) {
                  event.preventDefault();
                  setLines((previous) => [
                    ...previous,
                    {
                      text: command,
                      segments: terminalSegments.map((segmentItem) => ({ ...segmentItem })),
                    },
                  ]);
                  setCommand('');
                }
              }}
            />
          </UiTerminalTranscript>
        </UiTerminalSurface>
      ) : null}
      {contractMode && <ContainerScrollbar locale={locale} />}
      {scrollbar ? (
        <UiScrollbar
          data-react-adapter="UiScrollbar"
          hideNative={hideNative}
          // Keep the fixture at the product default. A 250ms window can elapse
          // before a slow WebKit compositor commits the revealed state, letting
          // show and auto-hide collapse into one render that never exposes the rail.
          autoHideMs={1200}
        />
      ) : null}
    </section>
  );
}
