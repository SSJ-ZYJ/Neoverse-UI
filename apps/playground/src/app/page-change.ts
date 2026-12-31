import {
  animateAppearanceChange,
  pageTransitionScopeAttribute,
  startViewTransition,
} from '@neoverse-ui/motion';
import { nextTick, type ObjectDirective, ref } from 'vue';

// Decide once per keyed outlet. A live CSS selector would replay the local
// entrance when the browser releases the document snapshot.
export const vPageEntry: ObjectDirective<HTMLElement> = {
  beforeMount(element) {
    if (document.documentElement.getAttribute(pageTransitionScopeAttribute) !== 'document') {
      element.setAttribute('data-playground-page-enter', '');
    }
  },
};

// One navigation can supersede another even when it changes the entire view.
let request = 0;
let progressTimer: number | undefined;
export const pageLoading = ref(false);

export async function changePage(
  ready: Promise<unknown> | undefined,
  commit: (failed: boolean) => void,
  direction?: 'up' | 'down',
): Promise<void> {
  const current = ++request;
  window.clearTimeout(progressTimer);
  let failed = false;
  if (ready) {
    progressTimer = window.setTimeout(() => {
      pageLoading.value = true;
    }, 150);
    try {
      await ready;
    } catch {
      failed = true;
    }
    if (current !== request) return;
    window.clearTimeout(progressTimer);
  }
  pageLoading.value = false;
  if (failed) return commit(true);
  const update = async () => {
    if (current !== request) return;
    commit(false);
    await nextTick();
  };
  if (direction) {
    return startViewTransition(update, { scope: 'document', variant: 'glide', direction });
  }

  // Fade only the outgoing image. The live preview can move, sample its
  // backdrop and receive input throughout the crossfade.
  return animateAppearanceChange(update, { kind: 'material-fade' });
}
