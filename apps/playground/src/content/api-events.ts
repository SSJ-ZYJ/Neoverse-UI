import { type Locale, type LocalizedText, localized } from './locale';

const events: Record<string, LocalizedText> = {};
function describe(names: string, text: LocalizedText) {
  for (const name of names.split(' ')) events[name] = text;
}

describe(
  'update:modelValue onValueChange',
  localized(
    'Reports the new value when the user edits or selects it.',
    '用户输入或选择时，传回更新后的值。',
  ),
);
describe(
  'onChange',
  localized(
    'Read the new text from event.currentTarget.value.',
    '输入变化时触发，从 event.currentTarget.value 读取新文本。',
  ),
);
describe(
  'UiSplitPane.update:modelValue onSizeChange',
  localized('Reports the primary pane size after resizing.', '调整分栏时传回主面板的新尺寸。'),
);
describe(
  'reset onReset',
  localized('Reports the restored pane size after reset.', '重置分栏时传回恢复后的尺寸。'),
);
describe(
  'UiCheckbox.update:modelValue UiSwitch.update:modelValue onCheckedChange',
  localized(
    'Reports whether the control is checked after a toggle.',
    '切换时传回布尔值，true 表示选中或开启。',
  ),
);
describe(
  'update:open onOpenChange',
  localized(
    'Requests opening (true) or closing (false).',
    '请求打开时传回 true，关闭时传回 false。',
  ),
);
describe(
  'toggle',
  localized(
    'Reports the expanded state when the details toggle.',
    '展开或收起详情时传回新的展开状态。',
  ),
);
describe(
  'onToggle',
  localized(
    'Read the expanded state from event.currentTarget.open.',
    '展开或收起时，从 event.currentTarget.open 读取状态。',
  ),
);
describe(
  'reselect onReselect',
  localized('Fires when the active tab is selected again.', '再次选择当前激活的标签页时触发。'),
);
describe(
  'update:page pageChange onPageChange',
  localized('Reports the requested page number when navigating.', '翻页时传回目标页码。'),
);
describe(
  'stateChange onStateChange',
  localized('Reports changes to the reveal animation state.', '入场动画状态变化时传回新状态。'),
);
describe(
  'select onSelect',
  localized('Passes the activated menu item or command.', '执行菜单项或命令时传回对应的数据项。'),
);
describe(
  'option-select onOptionSelect',
  localized(
    'Passes the chosen value and the button that triggered it.',
    '选择分段选项时传回选项值和触发操作的按钮。',
  ),
);
describe(
  'action onAction',
  localized('Fires when the notification action is activated.', '用户点击通知中的操作按钮时触发。'),
);
describe(
  'windowAction onWindowAction',
  localized(
    'Reports the window action requested from the terminal title bar.',
    '操作终端标题栏时传回请求的窗口操作。',
  ),
);
describe(
  'UiSlider.change',
  localized('Reports the committed slider value or range.', '确认调整后传回滑块数值或区间。'),
);
describe(
  'update:draft onDraftChange',
  localized(
    'Reports the raw input text before numeric normalization.',
    '编辑数字时传回尚未格式化的输入文本。',
  ),
);
describe(
  'complete onComplete',
  localized(
    'Passes the full code when all positions are filled.',
    '所有位置填满后传回完整验证码。',
  ),
);
describe(
  'update:selected onSelectedChange',
  localized('Reports whether the tag is now selected.', '切换标签时传回新的选中状态。'),
);
describe(
  'remove onRemove',
  localized('Requests removal of the current tag.', '点击移除按钮时请求删除当前标签。'),
);
describe(
  'update:activeId UiTableOfContents.change onActiveChange',
  localized('Reports the ID of the active heading.', '当前章节变化时传回标题 ID。'),
);
describe(
  'UiCombobox.change UiDatePicker.change',
  localized(
    'Reports the chosen value, or null when cleared.',
    '确认选择时传回所选值，清空时传回 null。',
  ),
);
describe(
  'UiMultiSelect.change UiMultiSelect.update:modelValue UiMultiSelect.onValueChange',
  localized(
    'Passes all selected values after an option is added or removed.',
    '添加或移除选项后传回全部已选值。',
  ),
);
describe(
  'update:collapsed onCollapsedChange',
  localized('Reports whether the sidebar should collapse.', '切换侧边栏时传回是否收起。'),
);
describe(
  'scroll onScroll',
  localized('Passes the scroll event from the content viewport.', '内容区域滚动时传回滚动事件。'),
);
describe(
  'update:selectedKeys onSelectedKeysChange selectionChange onSelectionChange',
  localized(
    'Reports all selected row keys after selection changes.',
    '选择变化时传回全部选中行的键。',
  ),
);
describe(
  'update:sortKey',
  localized('Reports the key of the new sort column.', '切换排序列时传回列键。'),
);
describe(
  'update:sortDirection',
  localized('Reports the new ascending or descending order.', '排序方向变化时传回升序或降序。'),
);
describe(
  'sortChange onSortChange',
  localized(
    'Passes the sort column key and direction together.',
    '排序变化时同时传回列键和排序方向。',
  ),
);
describe(
  'update:expandedIds onExpandedIdsChange',
  localized('Reports all expanded tree node IDs.', '展开或收起节点后传回全部展开节点的 ID。'),
);
describe(
  'update:selectedIds onSelectedIdsChange',
  localized('Reports all selected tree node IDs.', '选择变化时传回全部选中节点的 ID。'),
);
describe(
  'expand',
  localized(
    'Passes the node ID, its expanded state and all expanded IDs.',
    '传回操作的节点 ID、展开状态和全部展开节点的 ID。',
  ),
);
describe(
  'UiTree.select',
  localized(
    'Passes the node ID, its selected state and all selected IDs.',
    '传回操作的节点 ID、选中状态和全部选中节点的 ID。',
  ),
);
describe(
  'UiCarousel.change UiCarousel.update:modelValue UiCarousel.onValueChange',
  localized('Reports the new slide index when slides change.', '切换轮播项时传回新的索引。'),
);
describe(
  'UiFileUpload.update:modelValue UiFileUpload.onValueChange',
  localized('Reports the updated list of upload items.', '文件列表变化时传回更新后的上传项。'),
);
describe(
  'UiFileUpload.select UiFileUpload.onSelect',
  localized('Passes the files accepted for upload.', '选择文件后传回通过校验的文件。'),
);
describe(
  'reject onReject',
  localized(
    'Lists rejected files and their rejection reasons.',
    '文件未通过校验时传回被拒绝的文件及原因。',
  ),
);
describe(
  'UiFileUpload.remove UiFileUpload.onRemove',
  localized('Passes the ID of the file to remove.', '请求移除文件时传回文件 ID。'),
);
describe(
  'retry onRetry',
  localized('Passes the ID of the upload to retry.', '请求重试上传时传回文件 ID。'),
);

/** Explain the event as exposed by the selected component. */
export function eventDescription(component: string, name: string, locale: Locale) {
  return (events[`${component}.${name}`] ?? events[name])?.[locale];
}
