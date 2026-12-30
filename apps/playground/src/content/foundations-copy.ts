import { glassMaterial } from '@neoverse-ui/tokens';
import { localized } from './locale.ts';

export const foundationsModuleCopy = {
  layoutShape: {
    label: localized('Layout & Shape', '布局与几何'),
    description: localized(
      'Spacing, radius, and border tokens are calibrated together because they jointly define component geometry.',
      '对照间距、圆角与边框如何影响布局和组件轮廓。',
    ),
  },
  materials: {
    label: localized(`Surfaces & ${glassMaterial.name.en}`, `表面与${glassMaterial.name.zh}`),
    description: localized(
      'Opaque surfaces and Aurora Glass are compared in one place to make layer hierarchy easier to judge.',
      '将不透明表面与极光玻璃集中展示，便于直接比较不同层级关系。',
    ),
  },
  colors: {
    label: localized('Colors', '色彩'),
    description: localized(
      'Primitive color scales and semantic roles from @neoverse-ui/tokens.',
      '对照 @neoverse-ui/tokens 的基础色板与语义色彩角色。',
    ),
    primitive: {
      label: localized('Primitive palettes', '基础色板'),
      description: localized(
        'Compare shades from light to dark. Each family shows the CSS variable pattern once.',
        '按色系从浅到深对照色阶。每组只标一次 CSS 变量格式。',
      ),
    },
    aliases: {
      label: localized('Semantic color roles', '语义色彩角色'),
      description: localized(
        'Look up each role by purpose, with its current theme color, CSS variable, and Tailwind utility.',
        '按用途查看语义色在当前主题下的颜色、CSS 变量和 Tailwind 工具类。',
      ),
    },
  },
  typography: {
    label: localized('Typography', '排版'),
    description: localized(
      'Compare typography roles by font size, weight, line height, and letter spacing.',
      '对照各排版角色的字号、字重、行高和字距。',
    ),
    scale: {
      label: localized('Type scale', '排版层级'),
      description: localized(
        'Compare the same sentence within each role. Open the token reference to see utility classes and CSS variables.',
        '按用途分组对照同一句样文。展开 Token 参考可查看工具类和 CSS 变量。',
      ),
      groups: {
        display: localized('Display', '展示标题'),
        title: localized('Titles', '界面标题'),
        body: localized('Body', '正文'),
        label: localized('Labels', '标签'),
        supporting: localized('Captions and code', '图注与代码'),
      },
      reference: localized('Utility classes and CSS variables', '工具类与 CSS 变量'),
      roles: {
        label: localized('Text roles', '文本角色'),
        primary: localized('Primary', '主要文本'),
        secondary: localized('Secondary', '次要文本'),
        muted: localized('Muted', '弱化文本'),
      },
    },
    sample: localized('Type hierarchy · Aa Bb 0123', '清晰层级 · Type hierarchy'),
    bodySample: localized(
      'Aurora Glass keeps type legible across surfaces — Aa Bb 0123.',
      '清晰层级让中英混排在各类表面上同样易读 — Aurora Glass 0123。',
    ),
    codeSample: localized(
      "const material: Material = 'aurora-glass'; // 48px",
      "const material: Material = 'aurora-glass'; // 48px",
    ),
  },
  spacing: {
    label: localized('Spacing', '间距'),
    description: localized(
      'See where padding and gaps apply in a layout, then compare actual spacing lengths.',
      '先看内边距和元素间隔加在哪里，再对照各级间距的实际长度。',
    ),
    primitive: {
      label: localized('Base spacing scale', '基础间距刻度'),
      description: localized(
        'The rulers share one start. The --neoverse-space-* values advance by 0.25rem (4px at a 16px root).',
        '标尺从同一条线起算。--neoverse-space-* 每级增加 0.25rem，根字号为 16px 时相差 4px。',
      ),
    },
    aliases: {
      label: localized('Spacing in layouts', '布局中的间距'),
      description: localized(
        'Gutters leave space inside the container and respond to the viewport. Grid gap separates items.',
        '内边距留在容器边界与内容之间，随视口变化；网格间隔留在相邻元素之间。',
      ),
    },
    roles: {
      label: localized('Page layout roles', '页面布局角色'),
      description: localized(
        'Semantic page, content, reading, sidebar, and header roles sit above the primitive container and spacing scales.',
        '页面、内容、阅读区、侧栏与顶栏等语义角色建立在基础容器与间距刻度之上。',
      ),
    },
  },
  radius: {
    label: localized('Radius', '圆角'),
    description: localized(
      'Compare corner shapes, base sizes and semantic roles.',
      '对比圆角轮廓、基础刻度和语义角色。',
    ),
    corners: {
      label: localized('Continuous corners', '完美圆角'),
      description: localized(
        'Compare circular arcs on the left with continuous curves on the right at the same radius.',
        '相同半径下，左侧为普通圆弧，右侧为连续曲率圆角。下方标注实际生效的轮廓。',
      ),
    },
    primitive: {
      label: localized('Base radius scale', '基础圆角刻度'),
      description: localized(
        'The base scale defines none, xs, sm, md, lg, xl, and 2xl.',
        '基础刻度包含 none、xs、sm、md、lg、xl 与 2xl。',
      ),
    },
    aliases: {
      label: localized('Semantic aliases', '语义别名'),
      description: localized(
        'Semantic aliases include pill=9999px, control=md (12px), controlInner=control - 0.18rem (9.12px), controlCompact=sm (8px), card=lg (16px), and panel=xl (24px).',
        '语义别名包括 pill=9999px、control=md（12px）、controlInner=control - 0.18rem（9.12px）、controlCompact=sm（8px）、card=lg（16px）与 panel=xl（24px）。',
      ),
    },
  },
  border: {
    label: localized('Border', '边框'),
    description: localized(
      'Token-backed border widths and styles. Width controls thickness; style controls the stroke pattern.',
      '由令牌驱动的边框宽度与样式。宽度控制粗细，样式控制描边模式。',
    ),
    width: {
      label: localized('Border width', '边框宽度'),
      description: localized(
        'Controls stroke thickness while the solid style and default semantic border color stay fixed.',
        '控制描边粗细，同时保持实线样式与默认语义边框色不变。',
      ),
    },
    style: {
      label: localized('Border style', '边框样式'),
      description: localized(
        'Controls the stroke pattern across solid, dashed, dotted, double, and none; the preview uses the strong width so every stroke pattern stays clear.',
        '控制边框描边模式，提供实线（solid）、虚线（dashed）、点线（dotted）、双线（double）与无边框（none）；预览使用强调宽度以确保样式清晰可见。',
      ),
    },
  },
  shadow: {
    label: localized('Elevation', '层级阴影'),
    description: localized(
      'Shadow tokens are calibrated as elevation roles rather than isolated decoration.',
      '将阴影令牌作为层级关系进行校准，而不是作为孤立的装饰效果。',
    ),
    primitive: {
      label: localized('Primitive shadows', '基础阴影'),
      description: localized(
        'Geometry tokens define the depth scale from none through inset.',
        '几何令牌定义从 none 到 inset 的深度刻度。',
      ),
    },
    aliases: {
      label: localized('Shadow aliases', '阴影语义别名'),
      description: localized(
        'Role aliases map elevation to intent: control, float, raised=sm, card=md, overlay=lg, modal=xl.',
        '按界面用途映射阴影层级：control、float、raised=sm、card=md、overlay=lg、modal=xl。',
      ),
    },
  },
  surface: {
    label: localized('Surface presets', '表面预设'),
    description: localized(
      'Opaque roles and Aurora Glass tiers share one preset grid, each labelled with its semantic preset and implementation class. The controls below reveal how the same glass samples a backdrop.',
      '不透明角色与极光玻璃档位共用同一预设网格，并标注各自的语义预设与实现类名。下方控件展示同一种玻璃如何采样背景。',
    ),
  },
  glass: {
    label: glassMaterial.name,
  },
  motion: {
    primitive: {
      description: localized(
        'Compare durations, easing curves and travel distances on the same track.',
        '在相同的轨道上对比时长、缓动曲线和移动距离。',
      ),
    },
    presence: {
      label: localized('Presence presets', '进出场预设'),
      description: localized(
        'Show or hide the examples together, or replay an individual entrance.',
        '同时显示或隐藏所有示例，也可单独重播某个入场动效。',
      ),
      replay: localized('Replay', '重播'),
      visible: localized('Show', '显示'),
      hide: localized('Hide', '隐藏'),
      stagger: localized('Staggered list', '交错列表'),
      staggerDescription: localized(
        'Replay to see items fade and rise in sequence. Reorder to follow the same items as they slide into new positions.',
        '重播观察条目依次淡入、上移；重排观察同一条目平滑移到新位置。',
      ),
      replayEntries: localized('Replay entrance', '重播入场'),
      shuffle: localized('Shuffle', '重排'),
      fallbackLabel: localized('Fallback profile', '回退档位'),
      fallbackFull: localized('Full motion', '完整动效'),
      fallbackNoFilter: localized('No filter', '无滤镜'),
      fallbackFadeOnly: localized('Fade only', '仅淡入淡出'),
      fallbackHint: localized(
        'Replay without blur or limit the transition to opacity changes.',
        '重播时可移除模糊效果，或只改变透明度。',
      ),
    },
    disclosure: {
      label: localized('Disclosure motion', '展开与收起'),
      description: localized(
        'One reusable height animation for mounted disclosure regions. Opening measures the natural height; closing guards the region with inert and aria-hidden, then applies hidden when the height reaches zero. Reversing continues from the visible frame, and reduced motion applies the target state immediately.',
        '用于已挂载披露区域的统一高度动效。展开时测量自然高度；收起时先加上 inert 与 aria-hidden，高度归零后再设置 hidden。反向切换从当前可见帧继续，减少动效时直接应用目标状态。',
      ),
      expand: localized('Expand list', '展开列表'),
      collapse: localized('Collapse list', '收起列表'),
      hint: localized(
        'The Explorer keeps its links mounted. Reverse the animation to continue from the current height.',
        '资源浏览器中的链接始终保持挂载。中途反向切换时，动画会从当前高度继续。',
      ),
      items: {
        overview: localized('Overview', '总览'),
        tokens: localized('Motion tokens', '动效令牌'),
        reduced: localized('Reduced motion', '减少动效'),
      },
    },
    page: {
      label: localized('Page transitions', '页面切换'),
      description: localized(
        'Compare page presets, follow a shared element into a detail view, or try a particle dissolve.',
        '对比页面切换预设，观察共享元素如何进入详情页，或体验粒子消散。',
      ),
      replay: localized('Swap panel', '切换面板'),
      pipeline: localized('Active pipeline', '当前管线'),
      pipelineWebgl: localized(
        'WebGL particles (HTML-in-Canvas capture)',
        'WebGL 粒子（HTML-in-Canvas 捕获）',
      ),
      pipelineWebglSynthetic: localized(
        'WebGL particles (synthetic dust)',
        'WebGL 粒子（合成尘埃）',
      ),
      pipelineCrossfadeFallback: localized('Crossfade fallback', '淡入淡出回退'),
      pipelineLabel: {
        auto: localized('Auto', '自动'),
        capture: localized('Capture', '捕获'),
        synthetic: localized('Synthetic', '合成'),
        crossfade: localized('Crossfade', '淡入淡出'),
      },
      panelAlpha: localized('Panel Alpha', '面板 Alpha'),
      panelBeta: localized('Panel Beta', '面板 Beta'),
    },
  },
} as const;
