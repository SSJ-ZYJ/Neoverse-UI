import { computed, ref } from 'vue';
import { localized } from '../../content/playground-content';
import { browsableSpecimensForFamily, labFamilies } from '../catalogue/lab-modules';
import { examples } from '../usage/examples';
import type { SiteSection } from './navigation';

type SectionId = SiteSection['id'];

function sectionGroups(id: SectionId) {
  const groups = labFamilies.flatMap((family) => {
    const includeComponents = id === 'components' && family.domain === 'foundations';
    if (family.domain !== id && !includeComponents) return [];
    const pages = browsableSpecimensForFamily(family.id).filter(
      (page) => !includeComponents || examples[page.id],
    );
    return pages.length ? [{ family, pages }] : [];
  });
  if (id === 'components') {
    // Keep dedicated component families ahead of related layout and motion recipes.
    groups.sort(
      (a, b) =>
        Number(a.family.domain === 'foundations') - Number(b.family.domain === 'foundations'),
    );
  }
  return groups;
}

const componentGroups = sectionGroups('components');

/** The index and component navigator share ordering and search terms, not filter state. */
export function createCatalogue(id: SectionId) {
  const groups = id === 'components' ? componentGroups : sectionGroups(id);
  const query = ref('');
  const results = computed(() => {
    const term = query.value.trim().toLowerCase();
    if (!term) return groups;
    return groups.flatMap(({ family, pages }) => {
      const matches = pages.filter((page) =>
        [
          family.label.en,
          family.label.zh,
          page.label.en,
          page.label.zh,
          ...page.apiNames,
          ...page.tags,
          page.id,
        ].some((text) => text.toLowerCase().includes(term)),
      );
      return matches.length ? [{ family, pages: matches }] : [];
    });
  });
  return {
    query,
    results,
    search: localized('Search by name or API', '搜索名称或组件 API'),
    clear: localized('Clear search', '清空搜索'),
    empty: localized('No matches. Try another name or API.', '没有匹配项，请尝试其他名称或 API。'),
  };
}
