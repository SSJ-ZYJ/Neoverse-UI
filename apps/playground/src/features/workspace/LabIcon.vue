<script lang="ts">
import { Icon } from '@iconify/vue/offline';
import activity from '@iconify-icons/lucide/activity';
import arrowRight from '@iconify-icons/lucide/arrow-right';
import arrowUpRight from '@iconify-icons/lucide/arrow-up-right';
import bookmark from '@iconify-icons/lucide/bookmark';
import check from '@iconify-icons/lucide/check';
import chevron from '@iconify-icons/lucide/chevron-right';
import article from '@iconify-icons/lucide/file-text';
import folder from '@iconify-icons/lucide/folder';
import github from '@iconify-icons/lucide/github';
import globe from '@iconify-icons/lucide/globe';
import home from '@iconify-icons/lucide/house';
import languages from '@iconify-icons/lucide/languages';
import layers from '@iconify-icons/lucide/layers';
import material from '@iconify-icons/lucide/layout-grid';
import lock from '@iconify-icons/lucide/lock';
import mail from '@iconify-icons/lucide/mail';
import menu from '@iconify-icons/lucide/menu';
import message from '@iconify-icons/lucide/message-square';
import minus from '@iconify-icons/lucide/minus';
import system from '@iconify-icons/lucide/monitor';
import dark from '@iconify-icons/lucide/moon';
import move from '@iconify-icons/lucide/move';
import packageIcon from '@iconify-icons/lucide/package';
import inspector from '@iconify-icons/lucide/panel-right';
import plus from '@iconify-icons/lucide/plus';
import replay from '@iconify-icons/lucide/rotate-ccw';
import search from '@iconify-icons/lucide/search';
import sliders from '@iconify-icons/lucide/sliders-horizontal';
import spark from '@iconify-icons/lucide/sparkles';
import light from '@iconify-icons/lucide/sun';
import target from '@iconify-icons/lucide/target';
import users from '@iconify-icons/lucide/users';
import close from '@iconify-icons/lucide/x';

const icons = {
  activity,
  'arrow-right': arrowRight,
  'arrow-up-right': arrowUpRight,
  article,
  bookmark,
  check,
  chevron,
  close,
  dark,
  folder,
  github,
  globe,
  home,
  inspector,
  languages,
  layers,
  light,
  lock,
  mail,
  material,
  menu,
  message,
  minus,
  move,
  package: packageIcon,
  plus,
  replay,
  search,
  sliders,
  spark,
  system,
  target,
  users,
};
</script>

<script setup lang="ts">
defineProps<{ name: keyof typeof icons }>();
</script>

<template>
  <Icon :icon="icons[name]" class="lab-icon shrink-0" aria-hidden="true" />
</template>

<style scoped>
.lab-icon {
  width: var(--ui-action-icon-size, 1rem);
  height: var(--ui-action-icon-size, 1rem);
}
</style>
