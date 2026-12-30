const materialAttribute = 'data-neoverse-material';
const scopedMaterialProperty = '--neoverse-scope-material';
const cornerProperty = '--neoverse-corner-shape';
const materialChanges = { attributeFilter: [materialAttribute] };
const scopeChanges = {
  attributeFilter: [materialAttribute, 'class', 'style', 'data-neoverse-glass-renderer'],
};
const inheritedScopeChanges = {
  attributeFilter: [...scopeChanges.attributeFilter, 'dir', 'lang', 'data-theme'],
};

function setMaterialAttribute(element: Element, value: string | null) {
  if (element.getAttribute(materialAttribute) === value) return;
  if (value === null) element.removeAttribute(materialAttribute);
  else element.setAttribute(materialAttribute, value);
}

/** Carry the invocation scope to a portaled host without moving its overlay. */
export function bridgePortalMaterialScope(
  source: HTMLElement,
  host: HTMLElement,
  panelOverride?: HTMLElement,
) {
  return bridgePortalScope(source, host, panelOverride);
}

/** Preserve the invocation's material, locale and component tokens on an anchored portal. */
export function bridgeAnchoredPortalScope(
  source: HTMLElement,
  host: HTMLElement,
  inheritedProperties: readonly string[],
) {
  return bridgePortalScope(source, host, undefined, inheritedProperties);
}

function bridgePortalScope(
  source: HTMLElement,
  host: HTMLElement,
  panelOverride: HTMLElement | undefined,
  inheritedProperties?: readonly string[],
) {
  const view = host.ownerDocument.defaultView;
  if (!view) return;
  const attributes = inheritedProperties ? inheritedScopeChanges : scopeChanges;
  const ancestry = { ...attributes, childList: true };

  const sync = () => {
    // Let CSS validate an explicit panel override on the local invocation marker.
    if (panelOverride) setMaterialAttribute(source, panelOverride.getAttribute(materialAttribute));
    const style = view.getComputedStyle(source);
    // Bridge the scope token, not the trigger's own contour (it may be a pill).
    // Leave the normal document cascade intact when both branches agree.
    const shape = style.getPropertyValue(cornerProperty).trim();
    const inheritedShape = host.parentElement
      ? view.getComputedStyle(host.parentElement).getPropertyValue(cornerProperty).trim()
      : '';
    const override = shape === inheritedShape ? '' : shape;
    setMaterialAttribute(host, style.getPropertyValue(scopedMaterialProperty).trim() || null);
    if (host.style.getPropertyValue(cornerProperty) !== override) {
      host.style.setProperty(cornerProperty, override);
    }
    if (!inheritedProperties) return;
    const lang = source.closest('[lang]')?.getAttribute('lang');
    if (lang !== undefined && lang !== null) host.lang = lang;
    else host.removeAttribute('lang');
    host.style.direction = style.direction;
    host.style.writingMode = style.writingMode;
    host.style.colorScheme = style.colorScheme;
    for (const property of inheritedProperties) {
      host.style.setProperty(property, style.getPropertyValue(property));
    }
  };
  const observer = new view.MutationObserver((records) => {
    if (records.some((record) => record.type === 'childList')) observeAncestry();
    sync();
  });
  function observeAncestry() {
    observer.disconnect();
    if (panelOverride) observer.observe(panelOverride, materialChanges);
    else observer.observe(source, attributes);
    for (let parent = source.parentElement; parent; parent = parent.parentElement) {
      observer.observe(parent, ancestry);
    }
  }

  sync();
  observeAncestry();
  return () => observer.disconnect();
}

/** Carry the invocation scope to a Dialog panel and its separate scrim. */
export function bridgeDialogMaterialScope(source: HTMLElement, dialog: HTMLDialogElement) {
  const host = dialog.parentElement;
  if (host) return bridgePortalMaterialScope(source, host, dialog);
}
