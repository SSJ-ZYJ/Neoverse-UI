import { type Locale, type LocalizedText, localized } from './locale';

const slots: Record<string, LocalizedText> = {
  default: localized('Places child content inside the component.', '放置组件内部的主体内容。'),
  'UiButton.default': localized(
    'Sets the button text between the leading and trailing content.',
    '在前置和后置内容之间放置按钮文字。',
  ),
  'UiIconButton.default': localized(
    'Supplies the icon. Use label for its accessible name.',
    '放置按钮图标，另用 label 提供无障碍名称。',
  ),
  'UiField.default': localized(
    'Bind controlAttrs to the input to link its label and feedback.',
    '将插槽提供的 controlAttrs 绑定到输入控件，关联标签和反馈信息。',
  ),
  'UiTable.default': localized(
    'Supplies table sections, rows and cells.',
    '放置表头、表体、行和单元格。',
  ),
  'UiCodeBlock.default': localized(
    'Provides pre-highlighted markup instead of plain code.',
    '放置已做语法高亮的标记，替代纯文本代码。',
  ),
  'UiDivider.default': localized(
    'Places a label along the dividing line.',
    '在分隔线上放置说明文字。',
  ),
  'UiStagger.default': localized(
    'Supplies the children that enter in sequence.',
    '放置按顺序入场的子元素。',
  ),
  header: localized('Places content above the main area.', '在主体上方放置标题或工具。'),
  footer: localized(
    'Places supplementary content or actions below the main area.',
    '在主体下方放置补充信息或操作按钮。',
  ),
  sidebar: localized(
    'Supplies the main sidebar, typically for navigation.',
    '放置主侧栏内容，例如站点导航。',
  ),
  aside: localized(
    'Supplies a supplementary panel alongside the main content.',
    '在正文旁放置辅助面板。',
  ),
  primary: localized('Fills the resizable primary pane.', '放置可调整尺寸的主面板内容。'),
  secondary: localized('Fills the pane across the divider.', '放置分隔条另一侧的面板内容。'),
  leading: localized(
    'Inserts an icon or other content before the label.',
    '在文字前插入图标等内容。',
  ),
  trailing: localized(
    'Adds content at the end, such as a direction arrow.',
    '在末尾添加内容，例如指向箭头。',
  ),
  decoration: localized('Adds a decorative element to the action.', '为操作项添加装饰元素。'),
  label: localized('Replaces the plain label with custom content.', '用自定义内容替代纯文本标签。'),
  description: localized('Adds guidance alongside the field.', '为字段补充填写说明。'),
  message: localized('Displays validation feedback for the field.', '展示字段的校验反馈。'),
  caption: localized('Provides a custom table caption.', '自定义表格标题。'),
  icon: localized('Supplies the icon for this item.', '自定义当前项的图标。'),
  action: localized(
    'Places an action beside the message, such as a retry button.',
    '在提示旁放置操作，例如重试按钮。',
  ),
  summary: localized(
    'Sets the visible heading used to toggle the details.',
    '放置始终可见、用于展开或收起详情的标题。',
  ),
  trigger: localized(
    'Supplies the element that opens the overlay.',
    '放置用于打开浮层的触发元素。',
  ),
  item: localized(
    'Customizes how each data item is rendered.',
    '根据当前项的数据自定义每一项的内容。',
  ),
  'UiFileUpload.item': localized(
    'Renders each upload with its remove and retry actions.',
    '自定义文件行，可使用移除和重试操作。',
  ),
  separator: localized(
    'Replaces the separator between breadcrumb links.',
    '替换面包屑链接之间的分隔符。',
  ),
  suffix: localized('Adds content after the main label or input.', '在标签或输入框后添加内容。'),
  prefix: localized(
    'Adds content before the input, such as a URL scheme.',
    '在输入框前添加内容，例如网址协议。',
  ),
  context: localized(
    'Customizes the context shown before the command input.',
    '自定义命令输入前的上下文信息。',
  ),
  segment: localized(
    'Renders each segment of the terminal prompt.',
    '自定义终端提示符中每个片段的内容。',
  ),
  status: localized('Provides a custom status indicator or label.', '自定义状态指示器或状态文字。'),
  actions: localized('Groups the available action buttons.', '放置一组可用的操作按钮。'),
  value: localized('Formats the main metric value.', '自定义指标主数值的展示格式。'),
  trend: localized('Shows the direction or size of a metric change.', '展示指标的变化方向或幅度。'),
  footnote: localized('Adds context beneath the metric.', '在指标下方放置补充说明。'),
  filters: localized('Adds filtering controls to the search box.', '在搜索框中添加筛选控件。'),
  'language-icon': localized(
    'Provides the icon beside each code language.',
    '根据代码语言自定义标签旁的图标。',
  ),
  variant: localized(
    'Renders the active file using its code and language.',
    '根据当前文件的代码和语言自定义渲染。',
  ),
  toolbar: localized('Places table actions above the rows.', '在数据行上方放置表格操作工具。'),
  node: localized('Customizes the contents of each tree node.', '根据节点数据自定义树节点内容。'),
  slide: localized('Renders an individual carousel slide.', '自定义单个轮播项的内容。'),
  dropzone: localized(
    'Customizes the file drop area and its instructions.',
    '自定义文件拖放区域和操作提示。',
  ),
};

/** Explain what to render at the slot location. */
export function slotDescription(component: string, name: string, locale: Locale) {
  return (slots[`${component}.${name}`] ?? slots[name])?.[locale];
}
