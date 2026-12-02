interface SearchableOption {
  label: string;
  description?: string;
  group?: string;
  keywords?: readonly string[];
}

interface CustomOption extends SearchableOption {
  value: string;
  disabled?: boolean;
}

function filterByText<T extends SearchableOption>(
  options: readonly T[],
  term: string,
  includeGroup: boolean,
): T[] {
  return options.filter(({ label, description, group, keywords }) => {
    let text = `${label} ${description ?? ''}`;
    if (includeGroup) text += ` ${group ?? ''}`;
    if (keywords?.length) text += ` ${keywords.join(' ')}`;
    return text.toLocaleLowerCase().includes(term);
  });
}

/** Resolve visible combobox options and the optional nonduplicate custom choice */
export function filterComboboxOptions<T extends SearchableOption & { value: string | number }>(
  options: readonly T[],
  input: string,
  allowCustom: boolean,
  filterOption?: (option: T, query: string) => boolean,
): { matches: readonly (T | CustomOption)[]; customOption?: CustomOption } {
  const query = input.trim();
  if (query === '') return { matches: options };
  const term = filterOption === undefined || allowCustom ? query.toLocaleLowerCase() : '';
  const matches: (T | CustomOption)[] =
    filterOption === undefined
      ? filterByText(options, term, false)
      : options.filter((option) => filterOption(option, query));
  if (
    !allowCustom ||
    (filterOption === undefined ? matches : options).some(
      (option) => option.label.toLocaleLowerCase() === term,
    )
  ) {
    return { matches };
  }
  const customOption: CustomOption = { value: query, label: query };
  matches.push(customOption);
  return { matches, customOption };
}

/** Resolve visible command items with a consumer predicate or the default text match */
export function filterCommandItems<T extends SearchableOption>(
  items: readonly T[],
  input: string,
  filterItem?: (item: T, query: string) => boolean,
): readonly T[] {
  const query = input.trim();
  if (query === '') return items;
  return filterItem === undefined
    ? filterByText(items, query.toLocaleLowerCase(), true)
    : items.filter((item) => filterItem(item, query));
}
