import { localized } from './locale.ts';

export const compositionModuleCopy = {
  label: localized('Scenes and modes', '场景与模式'),
  description: localized(
    'Explore workspace and reading patterns with the selected material.',
    '在当前材质下体验工作区与阅读场景。',
  ),
  previewModes: {
    standard: {
      label: localized('Project workspace', '项目工作区'),
      description: localized(
        'Check off release tasks, review the handoff, or look back at the last release. Changing material keeps your progress.',
        '勾选发布任务、审阅交付内容，或回看上次发布。切换材质不会重置进度。',
      ),
    },
    accessibility: {
      label: localized('Reduced transparency simulation', '降低透明度模拟'),
      description: localized(
        'Compare the same project without background blur in each material. This local simulation leaves system preferences unchanged.',
        '对比三种材质移除背景模糊后的同一张项目卡片。模拟仅在这里生效，不会更改系统偏好。',
      ),
      toolbarTitle: localized('Card detail', '卡片详略'),
      summary: localized('Summary', '摘要'),
      details: localized('Details', '详情'),
    },
  },
  scenes: {
    controlCluster: {
      label: localized('Workspace controls', '工作区控件组'),
      description: localized(
        'Switch between current tasks, review items, and archived work.',
        '在当前任务、待审事项和已归档工作之间切换。',
      ),
      workspace: localized('Atlas workspace', 'Atlas 工作区'),
      views: {
        focus: localized('Release tasks', '发布任务'),
        review: localized('Handoff review', '交付审阅'),
        archive: localized('Previous release', '上次发布'),
      },
      modes: {
        focus: localized('Focus', '聚焦'),
        review: localized('Review', '审阅'),
        archive: localized('Archive', '归档'),
      },
      modesLabel: localized('Workspace modes', '工作区模式'),
    },
    projectCard: {
      label: localized('Project Card', '项目卡片'),
      description: localized(
        'Bookmark the project or open its delivery brief without leaving the card.',
        '收藏项目，或在卡片内展开交付说明。',
      ),
      project: localized('Aurora Atlas', 'Aurora Atlas'),
      category: localized('Design systems', '设计系统'),
      summary: localized('Prepare the component library for release.', '整理组件库，准备发布。'),
      brief: localized(
        'The release includes the workspace layout, keyboard navigation, and a guide to choosing materials. Review each on desktop and touch screens.',
        '本次交付包括工作区布局、键盘导航和材质选用指南。请分别在桌面和触屏设备上验收。',
      ),
      progress: localized('Delivery', '交付进度'),
      owner: localized('Core UI team', '核心组件组'),
      open: localized('View brief', '查看交付说明'),
      close: localized('Hide brief', '收起交付说明'),
      bookmark: localized('Bookmark project', '收藏项目'),
    },
    floatingToolbar: {
      label: localized('Floating Toolbar', '悬浮工具栏'),
      description: localized(
        'Browse artwork, inspect the current piece, or revisit recent selections.',
        '浏览作品、查看当前作品信息，或回到最近看过的作品。',
      ),
      modes: {
        canvas: localized('Canvas', '画布'),
        inspect: localized('Inspect', '检查'),
        history: localized('History', '历史'),
      },
      modesLabel: localized('Canvas view', '画布视图'),
      previous: localized('Previous artwork', '上一幅作品'),
      next: localized('Next artwork', '下一幅作品'),
      bookmark: localized('Bookmark artwork', '收藏作品'),
      first: localized('Back to first', '回到首幅'),
      download: localized('Download', '下载'),
      recent: localized('Recently viewed', '最近浏览'),
    },
    docsArticleHeader: {
      label: localized('Docs Article Header', '文档文章头部'),
      description: localized(
        'Save the article for this session or continue to the full guide.',
        '在本页收藏文章，或进入完整指南。',
      ),
      eyebrow: localized('Guide', '指南'),
      title: localized('Choose a surface for each task', '按任务选择表面'),
      summary: localized(
        'A toolbar groups actions. A card groups content. A table already has its own surface. Learn where to let the background show through.',
        '工具栏组织操作，卡片承载内容，表格自带表面。了解哪些位置应该让背景透出来。',
      ),
      meta: localized('2 min read', '阅读约 2 分钟'),
      save: localized('Save', '收藏'),
      saved: localized('Saved', '已收藏'),
      read: localized('Read guide', '阅读指南'),
      author: localized('Neoverse UI editorial', 'Neoverse UI 编辑组'),
    },
    docsNavigationGroup: {
      label: localized('Docs Navigation Group', '文档导航组'),
      description: localized(
        'Choose a chapter to read it alongside the navigation. Collapse the list to give the text more room.',
        '选择章节阅读内容，收起目录可为正文留出更多空间。',
      ),
      group: localized('In this chapter', '本章内容'),
      navigationLabel: localized('Documentation navigation', '文档导航'),
      expand: localized('Expand navigation', '展开导航'),
      collapse: localized('Collapse navigation', '收起导航'),
      links: {
        foundations: localized('Foundations', '基础'),
        tokens: localized('Tokens', '令牌'),
        materials: localized('Materials', '材质'),
        controls: localized('Controls', '控件'),
      },
    },
    docsContentSurface: {
      label: localized('Docs Content Surface', '文档内容表面'),
      description: localized(
        'Move between chapters or open the corresponding example in the lab.',
        '按顺序阅读章节，或打开对应的实验室示例。',
      ),
      reference: localized('Open example', '打开示例'),
      previous: localized('Previous', '上一节'),
      next: localized('Next', '下一节'),
    },
    docsToolbar: {
      label: localized('Docs Toolbar', '文档工具栏'),
      description: localized(
        'Edit the introduction and preview your draft before saving it locally.',
        '编辑导语，预览草稿后保存到本页。',
      ),
      modes: {
        read: localized('Read', '阅读'),
        edit: localized('Edit', '编辑'),
        preview: localized('Preview', '预览'),
      },
      modesLabel: localized('Documentation mode', '文档模式'),
      saved: localized('Saved on this page', '已保存到本页'),
      unsaved: localized('Unsaved draft', '草稿未保存'),
      copyLink: localized('Copy link', '复制链接'),
      copied: localized('Link copied', '已复制链接'),
      copyFailed: localized(
        'Clipboard unavailable. Copy the address from your browser.',
        '无法访问剪贴板，请复制浏览器地址。',
      ),
      save: localized('Save draft', '保存草稿'),
      introduction: localized('Introduction', '导语'),
    },
    reading: {
      label: localized('Reading composition', '正文阅读组合'),
      description: localized(
        'Choose a material once, then let each component paint the surface it needs.',
        '在外层选择一次材质，让每个组件按职责绘制自己的表面。',
      ),
    },
    dataManagement: {
      label: localized('Data management & filtering', '数据管理与筛选'),
      description: localized(
        'Find components by name or owner, narrow the release queue, and select rows across pages.',
        '按组件名或负责组搜索，用分类和状态缩小范围，跨页选择发布条目。',
      ),
    },
    formsAuth: {
      label: localized('Forms & authentication', '表单与认证'),
      description: localized(
        'Try sign-in, code entry, and attachments using sample data only. Nothing is sent or saved.',
        '用示例数据体验登录、验证码和附件校验。内容不会发送或保存，请勿填写真实凭据。',
      ),
    },
    mediaGallery: {
      label: localized('Media & portfolio showcase', '图片与作品展示'),
      description: localized(
        'Filter the collection, browse the matching slides, and open any work full screen.',
        '按主题筛选作品，轮播浏览筛选结果，或打开任意作品全屏查看。',
      ),
    },
    workspaceLayout: {
      label: localized('Application workspace layout', '应用页面布局'),
      description: localized(
        'Choose a module to explore its examples. Drag the divider to resize the panes.',
        '从目录选择模块查看示例，拖动分隔条调整两侧宽度。',
      ),
    },
    settingsPanel: {
      label: localized('Settings & configuration', '设置与配置界面'),
      description: localized(
        'Preview workspace preferences without changing the lab. Export your settings or import a saved configuration.',
        '即时预览工作区偏好，不影响实验室全局设置。可导出配置或导入已保存的文件。',
      ),
    },
  },
} as const;
