/** Inline in the SSR head for shells that always hide native rails, even with a client-only UiScrollbar */
export const scrollbarCriticalCss = `@media (scripting: enabled) {
  html:not(:has(.ui-scrollbar[data-native-only]:not([data-scrollbar-scope="container"]))),
  body:not(:has(.ui-scrollbar[data-native-only]:not([data-scrollbar-scope="container"]))) { scrollbar-width: none; }
  html:not(:has(.ui-scrollbar[data-native-only]:not([data-scrollbar-scope="container"])))::-webkit-scrollbar,
  body:not(:has(.ui-scrollbar[data-native-only]:not([data-scrollbar-scope="container"])))::-webkit-scrollbar { display: none; width: 0; height: 0; }
}`;

// Host indicators are outside the DOM. In-app tokens can coexist with browser branding.
const embeddedApp =
  /\b(?:MicroMessenger|wxwork|QQ|aweme|Douyin|Kwai|Kuaishou|XiaoHongShu|BiliApp|bilibili|Weibo|ZhihuHybrid|AlipayClient|DingTalk|Lark|Feishu)\b/i;
const standaloneBrowser = /\b(?:MQQBrowser|CriOS|FxiOS|EdgiOS|OPiOS|EdgA|SamsungBrowser)\//i;

// TypeScript's DOM library does not yet declare the ScrollTimeline constructor.
export function scrollTimelineConstructor() {
  return (
    globalThis as typeof globalThis & {
      ScrollTimeline?: new (options: { source: Element; axis: 'x' | 'y' }) => AnimationTimeline;
    }
  ).ScrollTimeline;
}

export function prefersNativeDocumentScrollbar(userAgent = navigator.userAgent): boolean {
  if (embeddedApp.test(userAgent)) return true;
  // Gecko's async panning cannot stay in sync with a script-positioned document thumb.
  if (/\bFirefox\//i.test(userAgent)) return !scrollTimelineConstructor();
  if (standaloneBrowser.test(userAgent)) return false;
  if (/\bAndroid\b/i.test(userAgent)) return /;\s*wv\b/i.test(userAgent);
  // A bare WebKit string is ambiguous. Require the mobile Apple device signature too.
  return (
    /\b(?:iPhone|iPad|iPod)\b/i.test(userAgent) &&
    /AppleWebKit\//i.test(userAgent) &&
    /\bMobile\//i.test(userAgent) &&
    !/\b(?:Safari|Version|Chrome)\//i.test(userAgent)
  );
}

const owners = new Map<HTMLElement, { count: number; original: boolean; marked: boolean }>();

function resolveTargets(): HTMLElement[] {
  return [document.documentElement, document.body].filter((node): node is HTMLElement =>
    Boolean(node),
  );
}

/** Only the last owner restores a viewport's original native scrollbar. */
export function acquireNativeScrollbarHiding(container?: HTMLElement): () => void {
  const targets = container ? [container] : resolveTargets();
  for (const target of targets) {
    const owner = owners.get(target) ?? {
      count: 0,
      original: target.classList.contains('ui-scrollbar-target'),
      marked: container ? target.hasAttribute('data-scrollbar-target') : false,
    };
    owner.count += 1;
    owners.set(target, owner);
    target.classList.add('ui-scrollbar-target');
    if (container) target.setAttribute('data-scrollbar-target', '');
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const target of targets) {
      const owner = owners.get(target);
      if (owner === undefined) continue;
      owner.count -= 1;
      if (owner.count > 0) continue;
      if (!owner.original) target.classList.remove('ui-scrollbar-target');
      if (container && !owner.marked) target.removeAttribute('data-scrollbar-target');
      owners.delete(target);
    }
  };
}
