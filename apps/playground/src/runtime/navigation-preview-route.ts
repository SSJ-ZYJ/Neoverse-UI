type NavigationPreview = 'dock' | 'sidebar';

export function readPreviewDestination(preview: NavigationPreview): string | null {
  return new URLSearchParams(globalThis.location?.search).get(preview);
}

export function previewDestinationHref(preview: NavigationPreview, destination: string): string {
  const query = new URLSearchParams(globalThis.location?.search);
  query.set(preview, destination);
  return `?${query}${globalThis.location?.hash ?? ''}`;
}

type LinkClick = Pick<
  MouseEvent,
  'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'preventDefault'
>;

/** Change the specimen's address without remounting it */
export function replacePreviewLocation(href: string): void {
  history.replaceState(history.state, '', href);
}

/** Keep the specimen mounted while its route changes. Modified clicks open the URL normally. */
export function followPreviewLink(event: LinkClick, href: string): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  event.preventDefault();
  replacePreviewLocation(href);
  return true;
}
