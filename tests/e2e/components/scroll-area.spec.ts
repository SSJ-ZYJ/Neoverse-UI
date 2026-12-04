import { expect, test } from '../../support/e2e';
import { chooseOption, showInspector } from '../../support/playground';

for (const adapter of ['Vue', 'React'] as const) {
  test(`${adapter}: Scroll area keeps its header flush as content scrolls and grows`, async ({
    page,
  }) => {
    await page.goto(
      adapter === 'Vue'
        ? '/?theme=dark&lang=en#surfaces-scroll-area'
        : '/react-fixture?theme=dark&lang=en',
    );
    const viewport = page
      .locator('[data-specimen-scroll-area], [data-react-adapter="UiScrollArea"]')
      .getByRole('region');
    const frame = viewport.locator('..');
    const header = frame.locator('.ui-scroll-area__header');
    if (adapter === 'React') await expect(viewport).toHaveAccessibleName(await header.innerText());
    await frame.scrollIntoViewIfNeeded();
    const frameBox = await frame.boundingBox();
    const headerBox = await header.boundingBox();
    const viewportBox = await viewport.boundingBox();
    if (!frameBox || !headerBox || !viewportBox) throw new Error('Scroll area is not visible');
    expect(headerBox.x).toBeCloseTo(viewportBox.x, 0);
    expect(headerBox.width).toBeCloseTo(viewportBox.width, 0);
    expect(viewportBox.y).toBeCloseTo(headerBox.y + headerBox.height, 0);
    expect(headerBox.y - frameBox.y).toBeCloseTo(
      frameBox.y + frameBox.height - viewportBox.y - viewportBox.height,
      0,
    );
    await expect(viewport).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(frame).not.toHaveCSS('border-top-left-radius', '0px');
    await expect(viewport).toHaveCSS('border-top-left-radius', '0px');
    await frame.evaluate((element) =>
      element.style.setProperty('--neoverse-scroll-area-radius', '0px'),
    );
    await expect(frame).toHaveCSS('border-top-left-radius', '0px');
    await expect(viewport).toHaveCSS('border-bottom-right-radius', '0px');

    const moreAbove = viewport.locator('.ui-scroll-area__shadow--block-start');
    const moreBelow = viewport.locator('.ui-scroll-area__shadow--block-end');
    await expect(moreAbove).toBeHidden();
    await expect(moreBelow).toBeVisible();
    await expect(moreBelow).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(moreBelow).toHaveCSS('mask-image', /linear-gradient/);
    await viewport.press('ArrowDown');
    await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(moreAbove).toBeVisible();
    const scrolledFrame = await frame.boundingBox();
    const scrolledHeader = await header.boundingBox();
    if (!scrolledFrame || !scrolledHeader) throw new Error('Scroll area is not visible');
    expect(scrolledHeader.y - scrolledFrame.y).toBeCloseTo(headerBox.y - frameBox.y, 0);

    await viewport.evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(moreBelow).toBeHidden();
    await viewport.locator('[data-contract-scroll-body]').evaluate((element) => {
      element.style.paddingBlockEnd = '12rem';
    });
    await expect(moreBelow).toBeVisible();
  });

  test(`${adapter}: Scroll area follows its material scope without interrupting scrolling`, async ({
    page,
  }) => {
    await page.goto(
      adapter === 'Vue'
        ? '/?theme=light&lang=en&material=glass#surfaces-scroll-area'
        : '/react-fixture?theme=light&lang=en&material=glass',
    );
    const viewport = page
      .locator('[data-specimen-scroll-area], [data-react-adapter="UiScrollArea"]')
      .getByRole('region');
    const frame = viewport.locator('..');
    const header = frame.locator('.ui-scroll-area__header');
    const headerBackdrop = () =>
      header.evaluate((element) => getComputedStyle(element, '::before').backdropFilter);
    const fade = viewport.locator('.ui-scroll-area__shadow--block-start');
    await expect(frame).toHaveCSS('backdrop-filter', /blur\(/);
    const glassFilter = await frame.evaluate((element) => getComputedStyle(element).backdropFilter);
    await expect.poll(headerBackdrop).toMatch(/blur\(/);
    await expect(header).toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
    await expect(fade).toBeHidden();
    await expect(viewport).toHaveCSS('mask-image', /linear-gradient/);
    await viewport.evaluate((element) => element.scrollTo(0, 32));
    await expect(fade).toBeVisible();
    await expect(fade).toHaveCSS('backdrop-filter', /blur\(/);
    await expect(fade).toHaveCSS('mask-image', /linear-gradient/);
    await expect(viewport).toHaveCSS('mask-image', /linear-gradient.*linear-gradient/);
    expect((await fade.boundingBox())?.height).toBeGreaterThan(16);

    for (const material of ['frosted', 'solid'] as const) {
      await frame.evaluate((element, value) => {
        element.setAttribute('data-neoverse-material', value);
      }, material);
      await expect(frame).toHaveCSS('backdrop-filter', material === 'frosted' ? /blur\(/ : 'none');
      await expect(frame).not.toHaveCSS('backdrop-filter', glassFilter);
      const headerFilter = material === 'frosted' ? /blur\(/ : 'none';
      await expect.poll(headerBackdrop).toMatch(headerFilter);
      if (material === 'frosted') {
        await expect(header).toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
      } else {
        await expect(header).not.toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
      }
      await expect(fade).toHaveCSS('backdrop-filter', headerFilter);
      await expect(fade).toHaveCSS(
        'mask-image',
        material === 'frosted' ? /linear-gradient/ : 'none',
      );
      await expect(viewport).toHaveCSS(
        'mask-image',
        material === 'frosted' ? /linear-gradient/ : 'none',
      );
      expect(await viewport.evaluate((element) => element.scrollTop)).toBe(32);
    }

    await frame.evaluate((element) => element.setAttribute('data-neoverse-material', 'glass'));
    await page.emulateMedia({ forcedColors: 'active' });
    await expect.poll(headerBackdrop).toBe('none');
    await expect(header).not.toHaveCSS('border-block-end-color', 'rgba(0, 0, 0, 0)');
    await expect(fade).toHaveCSS('backdrop-filter', 'none');
    await expect(fade).toHaveCSS('mask-image', 'none');
    await expect(viewport).toHaveCSS('mask-image', 'none');
  });
}

for (const direction of ['ltr', 'rtl'] as const) {
  test(`Scroll area softens both axes as content scrolls in ${direction.toUpperCase()}`, async ({
    page,
  }, testInfo) => {
    await page.goto('/?theme=dark&lang=en&material=glass#surfaces-scroll-area');
    const area = page.locator('[data-specimen-scroll-area]');
    const viewport = area.getByRole('region');
    const header = area.locator('.ui-scroll-area__header');
    await area.evaluate((element, dir) => element.setAttribute('dir', dir), direction);
    const horizontalOverflow = await viewport.evaluate((element) => {
      const body = element.querySelector<HTMLElement>('[data-contract-scroll-body]');
      if (!body) throw new Error('Scroll area content is missing');
      body.style.minInlineSize = '80rem';
      const overflow = element.scrollWidth - element.clientWidth;
      body.style.minInlineSize = '';
      return overflow;
    });
    expect(horizontalOverflow).toBe(0);

    const inspector = await showInspector(page, testInfo.project.name === 'mobile');
    const blockStart = viewport.locator('.ui-scroll-area__shadow--block-start');
    const blockEnd = viewport.locator('.ui-scroll-area__shadow--block-end');
    const inlineStart = viewport.locator('.ui-scroll-area__shadow--inline-start');
    const inlineEnd = viewport.locator('.ui-scroll-area__shadow--inline-end');
    await chooseOption(inspector, 'orientation', 'Horizontal');
    await expect(blockEnd).toBeHidden();
    await expect(inlineStart).toBeHidden();
    await expect(inlineEnd).toBeVisible();
    await expect(inlineEnd).toHaveCSS('backdrop-filter', /blur\(/);
    const sign = direction === 'rtl' ? -1 : 1;
    await viewport.evaluate(
      (element, sign) => element.scrollTo(sign * element.scrollWidth, 0),
      sign,
    );
    await expect(inlineStart).toBeVisible();
    await expect(inlineStart).toHaveCSS('mask-image', /linear-gradient/);
    await expect(inlineEnd).toBeHidden();

    await chooseOption(inspector, 'orientation', 'Both');
    const headerBox = await header.boundingBox();
    if (!headerBox) throw new Error('Scroll area header is not visible');
    await viewport.evaluate((element, sign) => {
      element.scrollTo(
        (sign * (element.scrollWidth - element.clientWidth)) / 2,
        (element.scrollHeight - element.clientHeight) / 2,
      );
    }, sign);
    for (const edge of [blockStart, blockEnd, inlineStart, inlineEnd]) {
      await expect(edge).toBeVisible();
      await expect(edge).toHaveCSS('backdrop-filter', /blur\(/);
      await expect(edge).toHaveCSS('mask-image', /linear-gradient/);
      const box = await edge.boundingBox();
      if (!box) throw new Error('Scroll fade is not visible');
      expect(Math.min(box.width, box.height)).toBeCloseTo(40, 0);
    }
    await viewport.evaluate((element, sign) => {
      element.scrollTo(sign * element.scrollWidth, element.scrollHeight);
    }, sign);
    await expect(inlineEnd).toBeHidden();
    await expect(blockEnd).toBeHidden();
    await expect(inlineStart).toBeVisible();
    await expect(blockStart).toBeVisible();
    expect((await header.boundingBox())?.x).toBeCloseTo(headerBox.x, 0);
  });
}
