import { localized } from '../../content/playground-content';

export const proseCopy = {
  prose: localized('Prose & content semantics', '正文与内容语义'),
  proseDescription: localized(
    'Read the rendered article with source syntax beside each example. The six heading sizes follow the article.',
    '对照文章中的语法与渲染效果。文末集中展示六级标题字号。',
  ),
  title: localized('Write a release note people can use', '写一份好读的发布说明'),
  intro: localized('A release note helps readers answer one question:', '发布说明要回答一个问题：'),
  introStrong: localized('what can I do now?', '我现在能做什么？'),
  introBridge: localized(' Explain the change first and leave the', '先讲变化，再补充'),
  introEmphasis: localized('implementation details for later', '实现细节'),
  period: localized('.', '。'),
  headingScale: localized('Markdown heading sizes', 'Markdown 标题字号'),
  headingSample: localized('Release notes', '发布说明'),
  quote: localized(
    'If readers stop after the first sentence, they should still know whether the change affects them.',
    '即使读者只看第一句，也应该知道这项变化是否与自己有关。',
  ),
  quoteExample: localized(
    'For example: you can now export a preview without leaving the editor.',
    '例如：现在无需离开编辑器，就能导出预览。',
  ),
  draftTitle: localized('Start with the outcome', '先写结果，再写用法'),
  draftStart: localized('Open', '打开'),
  draftBridge: localized(' and replace vague notes such as', '，把含糊的'),
  draftOld: localized('various improvements', '多项优化'),
  draftEnd: localized(' with a concrete result.', '换成具体的使用结果。'),
  stepOutcome: localized('Name what readers can now do.', '说明读者现在能做什么。'),
  stepContext: localized('Add only the context readers need:', '只补充读者需要的背景：'),
  contextAudience: localized('Who can use the change.', '哪些人能用到这项变化。'),
  contextAction: localized('Where to find it or how to try it.', '到哪里找，或怎样试用。'),
  shortFormat: localized(
    'For a compact note, keep the action on its own line:',
    '简短说明可以把操作单独放在一行：',
  ),
  shortFormatExample: localized('Preview → Export → Save a copy', '预览 → 导出 → 保存副本'),
  releaseNote: localized(
    '## New: export a reading preview\n\nOpen the preview, then choose Export to save a copy.',
    '## 新增：导出阅读预览\n\n打开预览，选择「导出」即可保存副本。',
  ),
  reviewTitle: localized('Review before publishing', '发布前核对'),
  reviewLead: localized('Read the note out loud.', '把说明读一遍。'),
  reviewBody: localized(
    'Then check that the instructions match the interface.',
    '再核对操作说明是否与界面一致。',
  ),
  reviewComplete: localized('Verify the action label.', '核对操作名称。'),
  reviewPending: localized('Open each link in the preview.', '在预览中打开每个链接。'),
  tableCaption: localized('Release checklist at a glance', '发布核对项一览'),
  itemHeading: localized('Item', '项目'),
  countHeading: localized('Count', '数量'),
  checkHeading: localized('What to check', '核对内容'),
  checks: [
    {
      item: localized('Action', '操作'),
      count: 1,
      check: localized('Use the same label as the interface.', '与界面上的名称一致。'),
    },
    {
      item: localized('Link', '链接'),
      count: 2,
      check: localized(
        'Open the destination without relying on context.',
        '脱离上下文也能找到目标页面。',
      ),
    },
  ],
  footnotes: localized('Footnotes', '脚注'),
  footnoteLabel: localized('Read footnote 1', '阅读脚注 1'),
  footnoteBody: localized(
    'Check the rendered preview: Markdown syntax and extensions can vary by renderer. CommonMark reference:',
    '请核对渲染后的预览：不同渲染器支持的 Markdown 语法和扩展可能不同。CommonMark 参考：',
  ),
  footnoteBack: localized('Return to footnote reference 1', '返回脚注 1 的引用处'),
  appendix: localized('Appendix: image and keyboard checks', '附录：配图与键盘检查'),
  assetTitle: localized('Image source', '配图来源'),
  imageAlt: localized('Neoverse site icon', 'Neoverse 站点图标'),
  imageCaption: localized(
    'Use a current asset and give it a meaningful caption.',
    '使用当前素材，并用图注补充说明。',
  ),
  filenameTitle: localized('File naming', '文件命名'),
  filenameLead: localized('Save the sample as', '将样图保存为'),
  imageFormat: localized(
    'A lossless format for interface screenshots.',
    '适合界面截图的无损格式。',
  ),
  versionLabel: localized('Version label', '版本标记'),
  versionNotice: localized(
    'Match the version shown in the release note.',
    '与发布说明中的版本一致。',
  ),
  keyboardTitle: localized('Keyboard check', '键盘检查'),
  keyboardLead: localized('Activate the disclosure with', '用以下按键展开或收起附录：'),
  typeLink: localized('Typography scale', '查看排版层级'),
  readingLink: localized('Reading layout example', '查看阅读页面示例'),
} as const;

export const proseSyntax = {
  heading1: { name: localized('Heading 1', '一级标题'), source: '# Release notes' },
  heading2: { name: localized('Heading 2', '二级标题'), source: '## Start with the outcome' },
  heading3: { name: localized('Heading 3', '三级标题'), source: '### Review before publishing' },
  heading4: { name: localized('Heading 4', '四级标题'), source: '#### Image source' },
  heading5: { name: localized('Heading 5', '五级标题'), source: '##### File naming' },
  heading6: { name: localized('Heading 6', '六级标题'), source: '###### Keyboard check' },
  paragraph: {
    name: localized('Paragraph, bold, and italic', '段落、粗体和斜体'),
    source: 'Plain text, **bold**, and *italic*.',
  },
  quotes: {
    name: localized('Block quote and nested block quote', '引用与嵌套引用'),
    source: '> Quote text\n>\n> > Nested quote text',
  },
  inlineCodeAndStrike: {
    name: localized('Inline code and strikethrough (extension)', '行内代码和删除线（扩展）'),
    source: '`CHANGELOG.md` · ~~various improvements~~',
  },
  lists: {
    name: localized('Ordered and nested unordered lists', '有序列表与嵌套无序列表'),
    source: '1. First item\n2. Second item\n   - Nested item',
  },
  hardBreak: {
    name: localized('Hard line break (backslash before newline)', '硬换行（行末反斜杠）'),
    source: 'First line\\\nSecond line',
  },
  fencedCode: {
    name: localized('Fenced code block', '围栏代码块'),
    source: '```markdown\n## New: export a reading preview\n```',
  },
  emphasisAndFootnote: {
    name: localized('Bold italic and footnote reference (extension)', '粗斜体与脚注引用（扩展）'),
    source: '***Read the note out loud.*** Check the instructions.[^1]',
  },
  tasks: {
    name: localized('Task list (extension)', '任务列表（扩展）'),
    source: '- [x] Verify the action label\n- [ ] Open each link',
  },
  table: {
    name: localized(
      'Table with left, center, and right alignment (extension)',
      '左、中、右对齐表格（扩展）',
    ),
    source: '| Item | Count | Check |\n| :--- | :---: | ---: |\n| Action | 1 | Verify the label |',
  },
  footnoteAndAutolink: {
    name: localized(
      'Footnote definition and bare URL autolink (extensions)',
      '脚注定义与裸网址自动链接（扩展）',
    ),
    source: '[^1]: CommonMark reference: https://commonmark.org/',
  },
  disclosure: {
    name: localized('Disclosure (HTML)', '折叠区块（HTML）'),
    source: '<details>\n  <summary>Appendix</summary>\n  Content\n</details>',
  },
  image: {
    name: localized('Image (Markdown) and figure caption (HTML)', '图片（Markdown）与图注（HTML）'),
    source:
      '![Neoverse site icon](release.png)\n\n<figure>\n  <img src="release.png" alt="Neoverse site icon">\n  <figcaption>Image caption</figcaption>\n</figure>',
  },
  boldCode: {
    name: localized('Bold inline code', '加粗的行内代码'),
    source: '**`release.png`**',
  },
  definitions: {
    name: localized(
      'Definition list, abbreviation, and highlight (HTML)',
      '定义列表、缩写与高亮（HTML）',
    ),
    source:
      '<dl>\n  <dt><abbr title="Portable Network Graphics">PNG</abbr></dt>\n  <dd><mark>Description</mark></dd>\n</dl>',
  },
  keyboard: {
    name: localized('Keyboard keys (HTML)', '键盘按键（HTML）'),
    source: '<kbd>Enter</kbd> / <kbd>Space</kbd>',
  },
  rule: { name: localized('Thematic break', '分隔线'), source: '---' },
  links: {
    name: localized('Link and bold link text', '链接与加粗的链接文字'),
    source:
      '[Typography scale](#foundation-typography)\n[**Reading layout example**](#composition-reading)',
  },
} as const;
