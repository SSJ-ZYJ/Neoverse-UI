import type { Locale } from '../content/locale';
import { appCopy, formatLocalized } from '../content/playground-content';
import type { FrameTheme } from '../runtime/playground-types';

export function framePageTitle(locale: Locale, theme: FrameTheme): string {
  return formatLocalized(appCopy.framePageTitle, locale, {
    title: appCopy.pageTitle[locale],
    theme: appCopy.module.themeNames[theme][locale],
  });
}

/** The static frame has no request-time HTML renderer. Resolve its URL before CSS. */
export function renderStaticFrameStartupScript(): string {
  const titles = {
    en: { light: framePageTitle('en', 'light'), dark: framePageTitle('en', 'dark') },
    zh: { light: framePageTitle('zh', 'light'), dark: framePageTitle('zh', 'dark') },
  };
  return `<script>
  (() => {
    const query = new URLSearchParams(location.search);
    const theme = query.get('theme') === 'dark' ? 'dark' : 'light';
    const locale = query.get('lang') === 'zh' ? 'zh' : 'en';
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title = ${JSON.stringify(titles)}[locale][theme];
  })();
</script>`;
}
