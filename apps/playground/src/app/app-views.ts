import { lazyComponent } from './lazy-component';

// The document selects one entry at runtime; do not fetch workspace views on the library site.
export const LibrarySite = lazyComponent(() => import('../features/site/LibrarySite.vue'));
export const LabBoard = lazyComponent(() => import('../features/workspace/LabBoard.vue'));
export const LabWorkspace = lazyComponent(() => import('../features/workspace/LabWorkspace.vue'));
export const EditorFrame = lazyComponent(() => import('../features/editor/EditorFrame.vue'));
