// CLDR 49 supplemental weekData.firstDay. Monday is the world (001) default.
// https://github.com/unicode-org/cldr-json/blob/49.0.0/cldr-json/cldr-core/supplemental/weekData.json
const sundayRegions = new Set(
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(
    ' ',
  ),
);
const saturdayRegions = new Set('AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

interface LocaleWithWeekInfo extends Intl.Locale {
  getWeekInfo?(): { firstDay: number };
  readonly weekInfo?: { firstDay: number };
}

/** Resolve a calendar's first weekday using JavaScript weekday numbering (Sunday = 0). */
export function resolveCalendarWeekStart(firstDayOfWeek?: number, locale?: string): number {
  if (firstDayOfWeek !== undefined) return firstDayOfWeek;
  if (typeof Intl === 'undefined') return 1;

  const tag = locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
  const resolved: LocaleWithWeekInfo | undefined = Intl.Locale ? new Intl.Locale(tag) : undefined;
  const languageTag = resolved?.toString() ?? tag.toLowerCase();
  // Only read keys in the Unicode extension, not other extensions or private-use subtags.
  const extension = /(?:^|-)u((?:-[a-z\d]{2,8})+)/.exec(languageTag.split('-x-', 1)[0] ?? '')?.[1];
  const weekday = weekdays.indexOf(/-fw-([a-z]{3})(?=-|$)/.exec(extension ?? '')?.[1] ?? '');
  if (weekday >= 0) return weekday;

  const native = resolved?.getWeekInfo?.() ?? resolved?.weekInfo;
  if (native !== undefined) return native.firstDay % 7;

  const regionOverride = /-rg-([a-z]{2}|\d{3})zzzz(?=-|$)/.exec(extension ?? '')?.[1];
  const subdivision = /-sd-([a-z]{2}|\d{3})[a-z\d]+(?=-|$)/.exec(extension ?? '')?.[1];
  const tagRegion = /^[a-z]{2,8}(?:-[a-z]{4})?-([a-z]{2}|\d{3})(?=-|$)/.exec(languageTag)?.[1];
  const region = (
    regionOverride ??
    resolved?.region ??
    tagRegion ??
    subdivision ??
    resolved?.maximize().region ??
    '001'
  ).toUpperCase();
  if (region === 'MV') return 5;
  if (saturdayRegions.has(region)) return 6;
  if (sundayRegions.has(region)) return 0;
  return 1;
}
