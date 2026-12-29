<script setup lang="ts">
import { themeGlyphPaths } from '../../runtime/preference-segments';

type LabIconName =
  | 'activity'
  | 'arrow-right'
  | 'article'
  | 'bookmark'
  | 'check'
  | 'chevron'
  | 'close'
  | 'folder'
  | 'github'
  | 'globe'
  | 'home'
  | 'inspector'
  | 'layers'
  | 'lock'
  | 'mail'
  | 'material'
  | 'menu'
  | 'message'
  | 'minus'
  | 'move'
  | 'package'
  | 'plus'
  | 'replay'
  | 'search'
  | 'sliders'
  | 'spark'
  | 'target'
  | 'users'
  | keyof typeof themeGlyphPaths;

interface LabIconProps {
  name: LabIconName;
}

const props = defineProps<LabIconProps>();

const paths: Record<LabIconName, string> = {
  ...themeGlyphPaths,
  activity: 'M4 13h3l2-7 4 12 2-7h5',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  article: 'M6 3h9l3 3v15H6V3Zm3 6h6M9 13h6M9 17h4',
  bookmark: 'M7 4h10v16l-5-3-5 3V4Z',
  check: 'm5 12 4 4L19 6',
  chevron: 'm9 5 7 7-7 7',
  close: 'm6 6 12 12M18 6 6 18',
  folder: 'M3 6h7l2 2h9v10H3V6Z',
  github:
    'M8 18c-3 1-3-2-4-2m8 4v-3c0-1-.5-2-1-2 4-.5 8-2 8-7a5.5 5.5 0 0 0-1.5-3.8A5 5 0 0 0 18 1s-1.5 0-3 1a13 13 0 0 0-6 0C7.5 1 6 1 6 1a5 5 0 0 0-.5 4.2A5.5 5.5 0 0 0 4 9c0 5 4 6.5 8 7-.5.5-1 1-1 2v3',
  globe:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-18c2.2 2.5 3.3 5.5 3.3 9S14.2 18.5 12 21c-2.2-2.5-3.3-5.5-3.3-9S9.8 5.5 12 3ZM3 12h18',
  home: 'm4 10 8-7 8 7v10h-5v-6H9v6H4V10Z',
  inspector: 'M3 5h18v14H3V5Zm12 0v14',
  layers: 'M2 7.5 12 2l10 5.5L12 13z M2 12l10 5.5L22 12 M2 16.5 12 22l10-5.5',
  lock: 'M6 10h12v10H6V10Zm3 0V7a3 3 0 0 1 6 0v3m-3 4v2',
  mail: 'M3 6h18v12H3V6Zm1 1 8 6 8-6',
  material: 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  message: 'M4 5h16v11H8l-4 4V5Z',
  minus: 'M5 12h14',
  move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  package: 'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5',
  plus: 'M12 5v14M5 12h14',
  replay: 'M4 10a8 8 0 1 1 2.3 6.2M4 4v6h6',
  search: 'M16 10a6 6 0 1 0-12 0 6 6 0 0 0 12 0Zm-1.8 4.2L20 20',
  sliders: 'M4 7h4m4 0h8M4 17h8m4 0h4M8 4v6m4 4v6',
  spark: 'm12 3 1.6 6.4L20 11l-6.4 1.6L12 19l-1.6-6.4L4 11l6.4-1.6L12 3Z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-4h.01',
  users:
    'M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m16 0v-2a4 4 0 0 0-3-3.9M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3-3a3 3 0 0 1 0 6',
};
</script>

<template>
  <svg
    aria-hidden="true"
    class="lab-icon shrink-0 fill-none stroke-current stroke-2"
    viewBox="0 0 24 24"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="paths[props.name]" />
  </svg>
</template>

<style scoped>
/* The icon follows the owning action's size token instead of a fixed utility
   class, so compact/large NavigationItems scale their glyph with the item. */
.lab-icon {
  width: var(--ui-action-icon-size, 1rem);
  height: var(--ui-action-icon-size, 1rem);
}
</style>
