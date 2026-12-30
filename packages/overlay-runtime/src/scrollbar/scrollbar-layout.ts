/** A fixed viewport can keep its size while its content grows or is replaced. */
export function observeContainerLayout(target: HTMLElement, refresh: () => void) {
  let width = target.clientWidth;
  let extent = target.scrollWidth;
  let height = target.clientHeight;
  let content = target.scrollHeight;
  let frame: number | undefined;
  function schedule() {
    if (frame !== undefined) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      const nextHeight = target.clientHeight;
      const nextContent = target.scrollHeight;
      if (
        height === nextHeight &&
        content === nextContent &&
        width === target.clientWidth &&
        extent === target.scrollWidth
      )
        return;
      width = target.clientWidth;
      extent = target.scrollWidth;
      height = nextHeight;
      content = nextContent;
      refresh();
    });
  }

  const resize = new window.ResizeObserver(schedule);
  resize.observe(target);
  for (const child of target.children) resize.observe(child);
  const mutation = new window.MutationObserver((records) => {
    for (const record of records) {
      if (record.target !== target || record.type !== 'childList') continue;
      for (const child of record.removedNodes) {
        if (child instanceof Element) resize.unobserve(child);
      }
      for (const child of record.addedNodes) {
        if (child instanceof Element) resize.observe(child);
      }
    }
    schedule();
  });
  mutation.observe(target, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'open'],
  });
  target.addEventListener('load', schedule, true);
  return () => {
    resize.disconnect();
    mutation.disconnect();
    target.removeEventListener('load', schedule, true);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
  };
}

// Match the document locks in overlay.css, not inline drawers or anchored popovers.
const lockSelector =
  ':is(.ui-dialog[open], .ui-drawer__host[data-open="true"], .ui-image-preview:modal)';

/** Track navigation and document height, reporting modal locks before the next pointer event */
export function observeScrollbarLayout(
  refresh: () => void,
  onLockChange?: (locked: boolean) => void,
): () => void {
  const { documentElement, body } = document;
  let lock = onLockChange ? body.querySelector(lockSelector) : null;
  if (lock) onLockChange?.(true);
  const contentHeight = () => Math.max(documentElement.scrollHeight, body.scrollHeight);
  let width = documentElement.scrollWidth;
  let height = contentHeight();
  let url = window.location.href;
  let frame: number | undefined;
  let restoring = false;

  // A router can replace the page with one of identical height. Checking the URL
  // on DOM commits also covers pushState in engines without the Navigation API.
  const schedule = () => {
    if (frame !== undefined) return;
    frame = window.requestAnimationFrame(() => {
      frame = undefined;
      const nextHeight = contentHeight();
      const nextUrl = window.location.href;
      if (
        !restoring &&
        nextHeight === height &&
        nextUrl === url &&
        width === documentElement.scrollWidth
      )
        return;
      width = documentElement.scrollWidth;
      restoring = false;
      height = nextHeight;
      url = nextUrl;
      refresh();
    });
  };
  const restore = () => {
    restoring = true;
    schedule();
  };

  const resize =
    typeof window.ResizeObserver === 'undefined' ? undefined : new window.ResizeObserver(schedule);
  resize?.observe(documentElement, { box: 'border-box' });
  resize?.observe(body, { box: 'border-box' });
  // A portal can arrive already open. While locked, only look for a successor
  // when the current owner closes or unmounts, regardless of dismissal order.
  const opensModal = (record: MutationRecord) =>
    record.type === 'attributes'
      ? (record.target as Element).matches(lockSelector)
      : record.target === body && record.addedNodes.length > 0;
  const onMutation = (records: MutationRecord[]) => {
    schedule();
    if (!onLockChange) return;
    if (lock ? lock.isConnected && lock.matches(lockSelector) : !records.some(opensModal)) return;
    const previous = lock;
    lock = body.querySelector(lockSelector);
    if (Boolean(lock) !== Boolean(previous)) onLockChange(Boolean(lock));
  };
  const mutation =
    typeof window.MutationObserver === 'undefined'
      ? undefined
      : new window.MutationObserver(onMutation);
  mutation?.observe(body, {
    childList: true,
    subtree: true,
    characterData: true,
    ...(onLockChange && { attributes: true, attributeFilter: ['open', 'data-open'] }),
  });
  const navigation =
    'navigation' in window && window.navigation instanceof EventTarget ? window.navigation : null;
  navigation?.addEventListener('currententrychange', schedule);
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', restore);
  document.addEventListener('load', schedule, true);

  return () => {
    resize?.disconnect();
    mutation?.disconnect();
    navigation?.removeEventListener('currententrychange', schedule);
    window.removeEventListener('popstate', restore);
    window.removeEventListener('hashchange', schedule);
    window.removeEventListener('pageshow', restore);
    document.removeEventListener('load', schedule, true);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
  };
}
