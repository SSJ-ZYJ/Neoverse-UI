import { actionCssVariables } from './actions/action.js';
import { buttonCssVariables } from './actions/button.js';
import { avatarCssVariables } from './display/avatar.js';
import { carouselCssVariables } from './display/carousel.js';
import { codeBlockCssVariables } from './display/content/code-block.js';
import { disclosureCssVariables } from './display/content/disclosure.js';
import { proseCssVariables } from './display/content/prose.js';
import { dataTableCssVariables } from './display/data/data-table.js';
import { detailListCssVariables } from './display/data/detail-list.js';
import { distributionCssVariables } from './display/data/distribution.js';
import { tableCssVariables } from './display/data/table.js';
import { emptyStateCssVariables } from './display/empty-state.js';
import { profileCardCssVariables } from './display/profile-card.js';
import { progressCssVariables } from './display/progress.js';
import { spinnerCssVariables } from './display/spinner.js';
import { tagCssVariables } from './display/tag.js';
import { badgeCssVariables } from './feedback/badge.js';
import { noticeCssVariables } from './feedback/notice.js';
import { skeletonCssVariables } from './feedback/skeleton.js';
import { statusIndicatorCssVariables } from './feedback/status-indicator.js';
import { comboboxCssVariables } from './forms/combobox.js';
import { datePickerCssVariables } from './forms/date-picker.js';
import { fileUploadCssVariables } from './forms/file-upload.js';
import { formControlCssVariables } from './forms/form-control.js';
import { inputGroupCssVariables } from './forms/input-group.js';
import { multiselectCssVariables } from './forms/multiselect.js';
import { otpInputCssVariables } from './forms/otp-input.js';
import { searchBoxCssVariables } from './forms/search-box.js';
import { sliderCssVariables } from './forms/slider.js';
import { timePickerCssVariables } from './forms/time-picker.js';
import { splitPaneCssVariables } from './layout/split-pane.js';
import { breadcrumbCssVariables } from './navigation/breadcrumb.js';
import { dockCssVariables } from './navigation/dock.js';
import { navigationItemCssVariables } from './navigation/navigation-item.js';
import { paginationCssVariables } from './navigation/pagination.js';
import { segmentedControlCssVariables } from './navigation/segmented-control.js';
import { sidebarCssVariables } from './navigation/sidebar.js';
import { tabsCssVariables } from './navigation/tabs.js';
import { tableOfContentsCssVariables } from './navigation/toc.js';
import { treeCssVariables } from './navigation/tree.js';
import { commandCssVariables } from './overlays/command.js';
import { contextMenuCssVariables } from './overlays/context-menu.js';
import { dialogCssVariables } from './overlays/dialog.js';
import { drawerCssVariables } from './overlays/drawer.js';
import { hoverCardCssVariables } from './overlays/hover-card.js';
import { imagePreviewCssVariables } from './overlays/image-preview.js';
import { overlayCssVariables } from './overlays/overlay.js';
import { toastCssVariables } from './overlays/toast.js';
import { tooltipCssVariables } from './overlays/tooltip.js';
import { controlSurfaceCssVariables } from './surfaces/control-surface.js';
import { scrollAreaCssVariables } from './surfaces/scroll-area.js';
import { scrollbarCssVariables } from './surfaces/scrollbar.js';
import { terminalCssVariables } from './terminal/terminal.js';

export const componentCssVariables = {
  terminal: terminalCssVariables,
  button: buttonCssVariables,
  action: actionCssVariables,
  navigationItem: navigationItemCssVariables,
  breadcrumb: breadcrumbCssVariables,
  dock: dockCssVariables,
  controlSurface: controlSurfaceCssVariables,
  statusIndicator: statusIndicatorCssVariables,
  segmentedControl: segmentedControlCssVariables,
  badge: badgeCssVariables,
  notice: noticeCssVariables,
  tooltip: tooltipCssVariables,
  overlay: overlayCssVariables,
  tabs: tabsCssVariables,
  avatar: avatarCssVariables,
  profileCard: profileCardCssVariables,
  pagination: paginationCssVariables,
  emptyState: emptyStateCssVariables,
  dialog: dialogCssVariables,
  drawer: drawerCssVariables,
  toast: toastCssVariables,
  contextMenu: contextMenuCssVariables,
  skeleton: skeletonCssVariables,
  scrollbar: scrollbarCssVariables,
  table: tableCssVariables,
  disclosure: disclosureCssVariables,
  prose: proseCssVariables,
  formControl: formControlCssVariables,
  slider: sliderCssVariables,
  inputGroup: inputGroupCssVariables,
  searchBox: searchBoxCssVariables,
  otpInput: otpInputCssVariables,
  progress: progressCssVariables,
  spinner: spinnerCssVariables,
  tag: tagCssVariables,
  codeBlock: codeBlockCssVariables,
  combobox: comboboxCssVariables,
  multiselect: multiselectCssVariables,
  command: commandCssVariables,
  tableOfContents: tableOfContentsCssVariables,
  hoverCard: hoverCardCssVariables,
  sidebar: sidebarCssVariables,
  scrollArea: scrollAreaCssVariables,
  dataTable: dataTableCssVariables,
  detailList: detailListCssVariables,
  distribution: distributionCssVariables,
  datePicker: datePickerCssVariables,
  timePicker: timePickerCssVariables,
  imagePreview: imagePreviewCssVariables,
  splitPane: splitPaneCssVariables,
  tree: treeCssVariables,
  carousel: carouselCssVariables,
  fileUpload: fileUploadCssVariables,
} as const;

export type ComponentToken = keyof typeof componentCssVariables;
