import { expect, type Locator, type Page } from '@playwright/test';
import { layoutBreakpoints } from '../../packages/tokens/src/semantic/layout';
import { controlledPanel } from './e2e';

/** Observe even a short transition that finishes before the driver returns. */
export async function expectTransition(node: Locator, property: string, trigger: Locator) {
  const probe = await node.evaluateHandle((element, property) => {
    const listener = new AbortController();
    const state = { listener, started: false };
    element.addEventListener(
      'transitionrun',
      (event) => {
        if (event.target !== element || !(event instanceof TransitionEvent)) return;
        if (event.propertyName === property) state.started = true;
      },
      { signal: listener.signal },
    );
    return state;
  }, property);
  try {
    await trigger.click();
    await expect.poll(() => probe.evaluate((state) => state.started)).toBe(true);
  } finally {
    await probe.evaluate(({ listener }) => listener.abort());
    await probe.dispose();
  }
}

/** Read the fixed viewport width used by Design Lab layout tests. */
export function viewportWidth(page: Page): number {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('The Design Lab tests require a fixed viewport');
  return viewport.width;
}

/** Match the toolbar breakpoint independently of the pointer type. */
export function compactToolbar(page: Page): boolean {
  return viewportWidth(page) < layoutBreakpoints.sm;
}

/** Match the Explorer and Inspector drawer breakpoint. */
export function usesDrawers(page: Page): boolean {
  return viewportWidth(page) < layoutBreakpoints.xl;
}

/** Open the Inspector through its mobile trigger and return its region. */
export async function showInspector(page: Page, mobile: boolean): Promise<Locator> {
  if (mobile) await page.locator('[data-playground-inspector-trigger]').click();
  return page.locator('#design-lab-inspector');
}

/** Pick one Inspector field option by its visible label. */
export async function chooseOption(inspector: Locator, field: string, name: string): Promise<void> {
  const editor = inspector.locator(`[data-specimen-control="${field}"]`);
  const trigger = editor.getByRole('combobox');
  await trigger.click();
  const panel = await controlledPanel(trigger);
  await panel.getByRole('option', { name, exact: true }).click();
}

/** Switch the Design Lab language through the desktop radiogroup or the mobile cycle. */
export async function switchToChinese(page: Page, mobile: boolean): Promise<void> {
  const language = mobile
    ? page.getByRole('button', { name: /Switch language/ })
    : page.getByRole('radiogroup', { name: 'Language' }).getByRole('radio', { name: '中文' });
  await language.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
}
