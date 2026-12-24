/** Refresh a document rail on navigation or a change in scrollable height, until disposed */
export function observeScrollbarLayout(refresh: () => void): () => void {
  const { documentElement, body } = document;
  const contentHeight = () => Math.max(documentElement.scrollHeight, body.scrollHeight);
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
      if (!restoring && nextHeight === height && nextUrl === url) return;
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
  const mutation =
    typeof window.MutationObserver === 'undefined'
      ? undefined
      : new window.MutationObserver(schedule);
  mutation?.observe(body, { childList: true, subtree: true, characterData: true });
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
