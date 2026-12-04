import { expect, test } from '@playwright/test';
import { familyPages } from '../../../apps/playground/src/features/catalogue/family-pages';
import { labFamilies } from '../../../apps/playground/src/features/catalogue/lab-families';

const pagesPerTest = 3;

for (const family of labFamilies) {
  const batchCount = Math.ceil(familyPages[family.id].length / pagesPerTest);
  for (let batchIndex = 0; batchIndex < batchCount; batchIndex++) {
    test(`Explorer ${family.id} previews open independently at their own size (${batchIndex + 1})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/?theme=system&lang=en', { waitUntil: 'domcontentloaded' });
      const links = page.locator(`#explorer-pages-${family.id} a[href^="#"]`);
      await expect(links.first()).toBeAttached();
      const hashes = await links.evaluateAll((items: HTMLAnchorElement[]) =>
        items.map(({ hash }) => hash),
      );
      if (family.id === 'layout-elevation') hashes.push('#foundation-layout-shape');
      const batch = [...new Set(hashes)].filter((_, index) => index % batchCount === batchIndex);
      expect(batch.length).toBeGreaterThan(0);
      const stage = page.locator('[data-design-lab-workspace]');
      for (const hash of batch) {
        await test.step(hash, async () => {
          await page.goto(`/?theme=system&lang=en${hash}`, { waitUntil: 'domcontentloaded' });
          const region = stage.locator(
            `:is([data-design-lab-region="docs"], [data-design-lab-region="specimen"])${hash}`,
          );
          await expect(region).toBeVisible();
          await expect(page.locator(hash)).toHaveCount(1);
          await expect(
            stage.locator('[data-design-lab-region="module"], [data-qa-matrix]'),
          ).toHaveCount(0);
          const content = region
            .locator('.playground-docs__body, .playground-stage__specimen-content')
            .first();
          await expect(content.locator(':scope > *').first()).toBeAttached();
          const hasPreview = await content.evaluate((element) => {
            const hasSize = (node: Element) => {
              const { width, height } = node.getBoundingClientRect();
              return width > 0 && height > 0;
            };
            return hasSize(element) && Array.from(element.children).some(hasSize);
          });
          expect(hasPreview).toBe(true);
          const overflow = await stage.evaluate(
            (element) => element.scrollWidth - element.clientWidth,
          );
          expect(overflow).toBeLessThanOrEqual(1);
        });
      }
    });
  }
}
