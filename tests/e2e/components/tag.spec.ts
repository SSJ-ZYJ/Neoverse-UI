import { expect, test } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

test('Tag keeps neutral ink and moves semantic variants to the outer frame', async ({
  page,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.goto('/?theme=light&lang=en#status-feedback-tag', {
    waitUntil: 'domcontentloaded',
  });
  const tag = page.locator('#status-feedback-tag .ui-tag').first();
  await expect(tag).toBeVisible();
  await expect(tag).not.toHaveAttribute('data-selected', 'true');

  const read = () =>
    tag.evaluate((element) => {
      const style = getComputedStyle(element);
      return { border: style.borderTopColor, ink: style.color };
    });
  const statusColor = (token: string) =>
    page.evaluate((token) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${token})`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, token);
  const selectedColor = (variant: string) =>
    page.evaluate((variant) => {
      const probe = document.createElement('span');
      probe.style.color = `color-mix(in srgb, var(--neoverse-tag-${variant}-border) var(--neoverse-effect-alpha-intense), var(--neoverse-color-text-primary))`;
      document.body.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, variant);

  const neutral = await read();
  const inspector = await showInspector(page, mobile);
  const selected = inspector.getByRole('switch', { name: 'Selected' });
  for (const [variant, label] of [
    ['info', 'Info'],
    ['success', 'Success'],
    ['warning', 'Warning'],
    ['danger', 'Danger'],
  ] as const) {
    await chooseOption(inspector, 'variant', label);
    await expect
      .poll(async () => (await read()).border)
      .toBe(await statusColor(`--neoverse-effect-label-${variant}-foreground`));
    expect((await read()).ink).toBe(neutral.ink);

    await selected.press('Space');
    await expect.poll(async () => (await read()).border).toBe(await selectedColor(variant));
    expect((await read()).ink).toBe(neutral.ink);
    await selected.press('Space');
  }
});
