import type { PresenceOrigin, PresenceVariant } from '@neoverse-ui/motion';
import type { ControlRadius, TableOfContentsAppearance } from '@neoverse-ui/tokens';
import type { GlassNestingMode, SurfacePreset } from './controls';

export type DialogSize = 'sm' | 'md' | 'lg';
export type DialogRole = 'dialog' | 'alertdialog';

export interface DialogProps {
  open?: boolean;
  title: string;
  description?: string;
  size?: DialogSize;
  role?: DialogRole;
  /** Class on the portal shared by the panel and backdrop */
  portalClass?: string;
  /** Show a title-row close button with this accessible name */
  closeLabel?: string;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  /** Visual source at open time; omitted uses the focused element, null disables the morph. */
  motionSource?: HTMLElement | null;
}

export interface TabOption {
  /** Supply a document-unique tab ID for an external panel's aria-labelledby */
  id?: string;
  value: string;
  label: string;
  disabled?: boolean;
}

/** Select the tab geometry and selection marker independently of material */
export type TabsVariant = 'standard' | 'underline' | 'pill' | 'card';

export interface TabsProps {
  options: readonly TabOption[];
  ariaLabel: string;
  variant?: TabsVariant;
  radius?: ControlRadius;
  /** Fill the row while preserving each label's intrinsic width */
  stretch?: boolean;
  /** Reference a consumer-owned tabpanel instead of rendering an internal panel */
  panelId?: string;
  /** Pass null to keep all tabs unselected until a panel is opened */
  modelValue?: string | null;
  defaultValue?: string;
}

export type AvatarShape = 'circle' | 'rounded';
/** What a source-less avatar paints: derived initials or the neutral person glyph. */
export type AvatarPlaceholder = 'initials' | 'icon';

export interface AvatarProps {
  radius?: ControlRadius;
  name: string;
  src?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
  shape?: AvatarShape;
  placeholder?: AvatarPlaceholder;
}

export interface PaginationProps {
  page: number;
  radius?: ControlRadius;
  /** Omit for adjacent navigation when the final page is unknown. */
  totalPages?: number;
  /** Available adjacent pages when totalPages is omitted. */
  hasPrevious?: boolean;
  hasNext?: boolean;
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  pageLabel?: string;
  formatPageLabel?: (page: number) => string;
}

export interface SidebarProps {
  collapsed?: boolean | undefined;
  defaultCollapsed?: boolean;
  /** Move one selected navigation background between active items. */
  navigationIndicator?: boolean;
  ariaLabel?: string;
  expandLabel?: string;
  collapseLabel?: string;
}

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export interface ScrollAreaProps {
  radius?: ControlRadius;
  orientation?: ScrollAreaOrientation;
  maxHeight?: string | undefined;
  /** Override the visible header or generic fallback as the scroll region's accessible name. */
  ariaLabel?: string | undefined;
}

export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  format?: (value: unknown, row: Row) => string;
}

export interface DataTableProps<Row = Record<string, unknown>> {
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: string | ((row: Row, index: number) => string);
  caption?: string | undefined;
  ariaLabel?: string | undefined;
  selectable?: boolean;
  selectedKeys?: readonly string[] | undefined;
  defaultSelectedKeys?: readonly string[];
  pageSize?: number;
  page?: number | undefined;
  defaultPage?: number;
  sortKey?: string | undefined;
  sortDirection?: DataTableSortDirection | undefined;
  defaultSortKey?: string;
  defaultSortDirection?: DataTableSortDirection;
  emptyLabel?: string;
  stickyHeader?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  pageLabel?: string;
  formatPageLabel?: (page: number, totalPages: number) => string;
  selectedLabel?: string;
  selectAllLabel?: string;
  selectRowLabel?: string;
  /** Name a row's selection checkbox. The row number starts at one on each page. */
  formatSelectRowLabel?: (row: Row, rowNumber: number) => string;
}

export type ProseMeasure = 'reading' | 'wide' | 'none';

export interface ProseProps {
  as?: string;
  measure?: ProseMeasure;
}

/** Presentation for the language switch; stacked only changes multi-variant headers. */
export type CodeBlockAppearance = 'inline' | 'stacked';

export interface CodeBlockVariant {
  /** Unique language identifier within the code block. */
  language: string;
  code: string;
  label?: string;
}

export interface CodeBlockProps {
  /** Plain source; each line renders unstyled. Use the default slot for pre-tokenized markup. */
  code?: string;
  language?: string;
  /** When nonempty, variants replace the single source and start on the first entry. */
  variants?: readonly CodeBlockVariant[];
  /** Stacked moves multi-variant tabs above the title and copy row. */
  appearance?: CodeBlockAppearance;
  languageLabel?: string;
  title?: string;
  showLineNumbers?: boolean;
  highlight?: readonly number[];
  startLine?: number;
  wrap?: boolean;
  collapsible?: boolean;
  maxHeight?: string;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  expandLabel?: string;
  collapseLabel?: string;
}

export interface TableOfContentsItem {
  id: string;
  label: string;
  level?: number;
}

export interface TableOfContentsProps {
  items: readonly TableOfContentsItem[];
  activeId?: string | undefined;
  ariaLabel: string;
  /** Select the outline style without changing the links or their scroll tracking. */
  appearance?: TableOfContentsAppearance;
  offset?: number;
  maxLevel?: number;
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  variant?: 'default' | 'outlined' | 'compact' | 'subtle';
}

export type ProgressVariant = 'linear' | 'circular';
export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger';

export interface ProgressProps {
  value?: number;
  max?: number;
  variant?: ProgressVariant;
  tone?: ProgressTone;
  size?: 'sm' | 'md' | 'lg';
  indeterminate?: boolean;
  showValue?: boolean;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export type SpinnerVariant = 'ring' | 'dots' | 'bars' | 'ripple' | 'orbit';

export interface SpinnerProps {
  variant?: SpinnerVariant;
  color?: string;
  labelColor?: string;
  /** Animation cycle in milliseconds. */
  duration?: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  ariaLabel?: string;
  block?: boolean;
}

export type DividerOrientation = 'horizontal' | 'vertical';
export type DividerVariant = 'solid' | 'dashed' | 'dotted' | 'strong' | 'double' | 'fade' | 'dots';
export type DividerAlign = 'start' | 'center' | 'end';

export interface DividerProps {
  orientation?: DividerOrientation;
  variant?: DividerVariant;
  align?: DividerAlign;
  label?: string;
  decorative?: boolean;
}

export type TagVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type TagSize = 'sm' | 'md' | 'lg';

export interface TagProps {
  radius?: ControlRadius;
  variant?: TagVariant;
  size?: TagSize;
  selected?: boolean;
  interactive?: boolean;
  removable?: boolean;
  disabled?: boolean;
  removeLabel?: string;
}

export interface ToastProps {
  open?: boolean;
  message: string;
  dismissLabel?: string;
  variant?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** Use action-only to turn the message into a single button that emits action */
  presentation?: 'compact' | 'action' | 'notification' | 'action-only';
  /** Auto-dismiss in milliseconds; default to zero for notification and action-only, otherwise 4000 */
  duration?: number;
  /** Change for each announcement to restart dismissal even when the message repeats */
  resetKey?: string | number;
}

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: string;
  footnote?: string;
  surface?: SurfacePreset;
}

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  dateTime?: string;
}

export interface TimelineProps {
  items: readonly TimelineItem[];
  ariaLabel?: string;
}

export type StepFlowStatus = 'pending' | 'current' | 'complete';

export interface StepFlowItem {
  id: string;
  title: string;
  description?: string;
  status?: StepFlowStatus;
  statusLabel?: string;
}

export interface StepFlowProps {
  items: readonly StepFlowItem[];
  ariaLabel?: string;
}

export interface TableProps {
  radius?: ControlRadius;
  caption?: string | undefined;
  /** Stack simple rows in narrow containers; supply localized data-label on each cell. */
  stacked?: boolean;
  /** Borrow an enclosing surface's backdrop and elevation with `inherit` */
  glassNesting?: GlassNestingMode;
  striped?: boolean;
  hoverable?: boolean;
}

export interface DisclosureProps {
  radius?: ControlRadius;
  summary: string;
  open?: boolean;
}

export type StatusIndicatorStatus = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type StatusIndicatorSize = 'sm' | 'md';
export type NoticeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface NoticeProps {
  radius?: ControlRadius;
  as?: string;
  variant?: NoticeVariant;
}

export type TooltipSurfaceVariant = 'neutral' | 'accent';

export interface TooltipSurfaceProps {
  as?: string;
  variant?: TooltipSurfaceVariant;
}

export interface StatusIndicatorProps {
  status?: StatusIndicatorStatus;
  size?: StatusIndicatorSize;
  pulse?: boolean;
  loading?: boolean;
}

export interface PresenceProps {
  show: boolean;
  variant?: PresenceVariant;
  origin?: PresenceOrigin;
  as?: string;
  /** Fade marked foreground nodes without fading the surface. */
  contentReveal?: boolean;
  /** Maximum exit wait in milliseconds, including any delay. */
  failsafeMs?: number;
}

export type SkeletonVariant = 'text' | 'title' | 'avatar' | 'circle' | 'rect';
export type SkeletonEffect = 'shimmer' | 'pulse' | 'none';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  effect?: SkeletonEffect;
  width?: string | number;
  height?: string | number;
  radius?: string;
  lines?: number;
}

export interface ScrollbarProps {
  /** Omit for document scrolling. Pass null while the container is not mounted. */
  target?: HTMLElement | null | undefined;
  orientation?: 'vertical' | 'horizontal' | 'both';
  autoHideMs?: number;
  minThumbRatio?: number;
  refreshKey?: string | number | undefined;
  hideNative?: boolean;
  nativeOnly?: boolean | undefined;
}
