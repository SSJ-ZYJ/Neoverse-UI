import { fileURLToPath } from 'node:url';
import type * as OverlayRuntime from '../../../packages/overlay-runtime/src/index';
import { adapters, disablePopoverApi, expect, sampleOverlayMotion, test } from '../../support/e2e';

test.describe('overlay layering', () => {
  for (const adapter of adapters) {
    for (const mode of ['native', 'fallback'] as const) {
      test(`${adapter.name}: a theme choice waits for both menu columns to disappear / ${mode}`, {
        tag: '@desktop-baseline',
      }, async ({ page }) => {
        if (mode === 'fallback') await disablePopoverApi(page);
        const discrete = await page.evaluate(() => CSS.supports('overlay: auto'));
        await page.emulateMedia({
          reducedMotion: mode === 'native' && discrete ? 'reduce' : 'no-preference',
        });
        await page.goto(adapter.url('light', 'overlays'));
        // Make the submenu outlive its parent even under reduced motion.
        await page.addStyleTag({
          content: `.ui-context-menu { transition-duration: 50ms !important; }
            .ui-context-menu__submenu { transition-duration: 400ms !important; }`,
        });
        await page.locator('[data-context-menu-keyboard]').press('Enter');
        const panel = page.locator('.ui-context-menu:visible');
        await panel.locator('[data-entry-id="theme"]').press('ArrowRight');
        const submenu = page.locator('.ui-context-menu__submenu:visible');
        // Wait for the entrance to start before sampling opacity and observing its reversal.
        await submenu.evaluate(() => {
          const { promise, resolve } = Promise.withResolvers<number>();
          requestAnimationFrame(resolve);
          return promise;
        });
        await expect(submenu).not.toHaveAttribute('data-neoverse-motion-replay', 'from');
        await expect(submenu).toHaveCSS('opacity', '1');

        const zone = page.locator('[data-context-menu-zone]');
        const observation = await zone.evaluateHandle((target) => {
          const panels = Array.from(
            document.querySelectorAll('.ui-context-menu, .ui-context-menu__submenu'),
          ).filter((node) => getComputedStyle(node).display !== 'none');
          const result = {
            panels: panels.length,
            fading: false,
            display: false,
            paintedAtCommit: -1,
          };
          const submenu = panels.find((node) => node.matches('.ui-context-menu__submenu'));
          function observeExit(event: Event) {
            if (event.target !== submenu || !(event instanceof TransitionEvent)) return;
            if (event.propertyName === 'opacity') result.fading = true;
            if (event.propertyName === 'display') result.display = true;
          }
          submenu?.addEventListener('transitionrun', observeExit);
          // WebKit may dispatch transitionrun after the controlled selection commits.
          const animations = new MutationObserver(() => {
            for (const motion of submenu?.getAnimations() ?? []) {
              if (!(motion instanceof CSSTransition)) continue;
              if (motion.transitionProperty === 'opacity') result.fading = true;
              if (motion.transitionProperty === 'display') result.display = true;
            }
          });
          if (submenu) animations.observe(submenu, { attributes: true });
          const observer = new MutationObserver(() => {
            observer.disconnect();
            animations.disconnect();
            submenu?.removeEventListener('transitionrun', observeExit);
            result.paintedAtCommit = panels.filter(
              (node) => node.isConnected && getComputedStyle(node).display !== 'none',
            ).length;
          });
          observer.observe(target, { attributeFilter: ['data-context-theme'] });
          return result;
        });
        await submenu.locator('[data-entry-id="theme:dark"]').press('Enter');
        await expect(zone).toHaveAttribute('data-context-theme', 'dark');
        const { display, ...result } = await observation.jsonValue();
        await observation.dispose();
        expect(result).toEqual({ panels: 2, fading: true, paintedAtCommit: 0 });
        if (mode === 'native' && discrete) expect(display).toBe(true);
      });

      test(`${adapter.name}: a hover card stays usable over clipped content / ${mode}`, async ({
        page,
      }, testInfo) => {
        if (mode === 'fallback') await disablePopoverApi(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(adapter.url('light', 'overlays-hover-card'));

        const trigger = page
          .locator('#overlays-hover-card, [data-react-adapter="UiHoverCard"]')
          .locator('.ui-hover-card__trigger');
        const panel = page.locator('.ui-hover-card');
        await trigger.evaluate((button) => {
          const host = button.parentElement;
          if (!host) throw new Error('The hover card must have a containing element.');
          host.setAttribute('data-neoverse-material', 'solid');
          host.setAttribute('dir', 'rtl');
          host.setAttribute('lang', 'ar');
          host.style.setProperty('--neoverse-hover-card-padding', '19px');
          Object.assign(host.style, {
            height: `${(button as HTMLElement).offsetHeight}px`,
            overflow: 'hidden',
            transform: 'translateZ(0)',
            zIndex: '0',
          });
          button.scrollIntoView({ block: 'center' });
        });
        await panel.evaluate((element) => {
          const action = document.createElement('button');
          action.type = 'button';
          action.textContent = 'Profile action';
          action.dataset.hoverCardAction = 'idle';
          action.addEventListener('click', () => {
            action.dataset.hoverCardAction = 'activated';
          });
          element.append(action);
        });
        const touch = Boolean(testInfo.project.use.hasTouch);
        if (touch) await trigger.tap();
        else await trigger.hover();
        await expect(panel).toBeVisible();
        if (!touch) await expect(trigger).not.toBeFocused();

        const layer = await panel.evaluate((element) => ({
          card: Number(getComputedStyle(element).zIndex),
          toast: Number.parseFloat(
            getComputedStyle(element.ownerDocument.documentElement).getPropertyValue(
              '--neoverse-layout-layer-toast',
            ),
          ),
        }));
        expect(await panel.getAttribute('popover')).toBeNull();
        expect(layer.card).toBeLessThan(layer.toast);
        await expect(panel).toHaveClass(/material-role-overlay/);
        const protectedPoint = await panel.locator('p').evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const toolbar = document.createElement('div');
          toolbar.id = 'hover-card-protected-toolbar';
          Object.assign(toolbar.style, {
            position: 'fixed',
            left: `${rect.left - 16}px`,
            top: `${rect.top - 8}px`,
            width: `${rect.width + 32}px`,
            height: `${rect.height + 16}px`,
            zIndex: 'var(--neoverse-layout-layer-toast)',
            borderRadius: '8px',
          });
          document.body.append(toolbar);
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          return { toolbarAbove: document.elementsFromPoint(x, y)[0] === toolbar };
        });
        expect(protectedPoint.toolbarAbove).toBe(true);
        await page.locator('#hover-card-protected-toolbar').evaluate((element) => element.remove());

        const action = panel.locator('[data-hover-card-action]');
        const cardAboveCover = await action.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const cover = document.createElement('div');
          Object.assign(cover.style, {
            position: 'fixed',
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            zIndex: '1',
          });
          document.body.append(cover);
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          return document.elementFromPoint(x, y) === element;
        });
        expect(cardAboveCover).toBe(true);
        await expect(panel).toHaveCSS('--neoverse-scope-material', 'solid');
        await expect(panel).toHaveCSS('direction', 'rtl');
        await expect(panel).toHaveCSS('padding-top', '19px');
        await expect(panel).toHaveCSS('position', 'fixed');
        await expect
          .poll(() => panel.evaluate((element) => element.matches(':lang(ar)')))
          .toBe(true);

        await trigger.evaluate((button) => {
          button.parentElement?.setAttribute('data-neoverse-material', 'frosted');
        });
        await expect(panel).toHaveCSS('--neoverse-scope-material', 'frosted');
        if (touch) await action.tap();
        else await action.click();
        await expect(action).toHaveAttribute('data-hover-card-action', 'activated');

        await trigger.focus();
        await page.keyboard.press('Tab');
        await expect(action).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(trigger).toBeFocused();
      });
    }

    test(`${adapter.name}: a shared tooltip follows focus until Escape or blur`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'status-feedback'));
      const first = page.locator('[data-contract-tooltip-trigger="export"]');
      const second = page.locator('[data-contract-tooltip-trigger="publish"]');
      const panel = page.locator('[data-neoverse-anchored-tooltip]');
      await first.scrollIntoViewIfNeeded();
      await first.evaluate((node) => node.setAttribute('aria-describedby', 'existing-help'));
      await first.focus();
      await expect(panel).toBeVisible();
      const id = await panel.getAttribute('id');
      await expect(first).toHaveAttribute('aria-describedby', `existing-help ${id}`);
      const hint = await panel.innerText();
      await page.keyboard.press('Tab');
      await expect(second).toBeFocused();
      await expect(first).toHaveAttribute('aria-describedby', 'existing-help');
      await expect(second).toHaveAttribute('aria-describedby', String(id));
      await expect(panel).toBeVisible();
      await expect(panel).not.toBeEmpty();
      await expect(panel).not.toHaveText(hint);
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(second).toBeFocused();
      await expect(second).not.toHaveAttribute('aria-describedby');
      await first.focus();
      await expect(panel).toBeVisible();
      await first.blur();
      await expect(panel).toBeHidden();
    });

    test(`${adapter.name}: the tooltip follows a clipped trigger without covering it`, async ({
      page,
    }) => {
      await page.goto(adapter.url('light', 'status-feedback'));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const group = page.locator('[data-contract-tooltip]');
      const trigger = group.locator('button').first();
      const panel = page.locator('[data-neoverse-anchored-tooltip]');
      await group.evaluate((node) => {
        Object.assign(node.style, { width: '192px', overflow: 'auto' });
        for (const button of node.querySelectorAll('button')) {
          button.style.flex = '0 0 112px';
        }
        node.scrollIntoView({ block: 'center' });
      });
      await trigger.focus();
      await expect(panel).toBeVisible();
      const aligned = () =>
        panel.evaluate((node) => {
          const group = document.querySelector('[data-contract-tooltip]');
          const trigger = group?.querySelector('button');
          if (!trigger || !group) throw new Error('Missing tooltip trigger');
          const anchor = trigger.getBoundingClientRect();
          const clip = group.getBoundingClientRect();
          const box = node.getBoundingClientRect();
          const arrow = getComputedStyle(node, '::after');
          const x = box.left + Number.parseFloat(arrow.left);
          const height = Number.parseFloat(arrow.height);
          const above = box.bottom < anchor.top;
          return (
            Math.abs(x - anchor.left - anchor.width / 2) < 2 &&
            Number.parseFloat(arrow.width) > 0 &&
            // Firefox exposes fractional DOMRect sums such as 918.000015 for a 918px edge.
            box.left >= clip.left - 0.01 &&
            box.right <= clip.right + 0.01 &&
            (above
              ? Number.parseFloat(arrow.bottom) < 0 && box.bottom + height <= anchor.top + 1
              : Number.parseFloat(arrow.top) < 0 && box.top - height >= anchor.bottom - 1) &&
            document.documentElement.scrollWidth <= document.documentElement.clientWidth
          );
        });
      await expect.poll(aligned).toBe(true);
      await trigger.evaluate((button) => {
        button.style.marginLeft = '40px';
      });
      await expect.poll(aligned).toBe(true);
      await group.evaluate((node) => node.scrollTo(24, 0));
      await expect.poll(aligned).toBe(true);
      // Include the outermost cells of a dense date grid, narrower than the
      // default pointer plus the rounded corner on either side.
      for (const edge of ['left', 'right']) {
        await group.evaluate((node, side) => {
          const first = node.querySelector('button');
          if (!first) throw new Error('Missing tooltip trigger');
          Object.assign(first.style, {
            flexBasis: '12px',
            minWidth: '0',
            padding: '0',
            marginLeft: side === 'left' ? '0' : '180px',
            overflow: 'hidden',
          });
          node.scrollTo({ left: 0, behavior: 'instant' });
        }, edge);
        await expect.poll(aligned).toBe(true);
      }
      await group.evaluate((node) => {
        const trailing = node.querySelector<HTMLButtonElement>(
          '[data-contract-tooltip-trigger="publish"]',
        );
        if (!trailing) throw new Error('Missing trailing tooltip trigger');
        trailing.style.flexBasis = '320px';
        node.scrollTo({ left: node.scrollWidth, behavior: 'instant' });
      });
      await expect(trigger).not.toBeInViewport();
      await expect(trigger).toBeFocused();
      await expect(panel).toBeHidden();
    });

    test(`${adapter.name}: leaving a hovered tooltip respects keyboard focus without Popover`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      await disablePopoverApi(page);
      await page.goto(adapter.url('light', 'status-feedback'));
      const trigger = page.locator('[data-contract-tooltip-trigger="export"]');
      const panel = page.locator('[data-neoverse-anchored-tooltip]');
      await trigger.hover();
      await expect(panel).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(panel).toBeHidden();
      await trigger.hover();
      await trigger.focus();
      await page.mouse.move(0, 0);
      await expect(panel).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test(`${adapter.name}: scrolling dialog leaves gutters for shadows and focus`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 375, height: 480 });
      await page.goto(adapter.url('light', 'overlays'));
      const primary = page.locator('[data-dialog-open]');
      const trigger = page.locator('[data-dialog-open-scrollable]');
      await trigger.focus();
      await expect(primary).toHaveCSS('backdrop-filter', /blur\(/);
      await trigger.press('Enter');
      const dialog = page.locator('dialog.ui-dialog[open]');
      const body = dialog.locator('.ui-dialog__body');
      await expect(body).toBeVisible();
      const gutters = await body.evaluate((node) => {
        const panel = node.closest('dialog');
        if (!panel) throw new Error('Missing dialog panel');
        const style = getComputedStyle(node);
        return {
          inset: style.paddingInlineStart,
          panelInset: getComputedStyle(panel).paddingInlineStart,
          scrollPadding: Number.parseFloat(style.scrollPaddingBlockStart),
          overflow: node.scrollHeight - node.clientHeight,
        };
      });
      expect(gutters.inset).toBe(gutters.panelInset);
      expect(gutters.scrollPadding).toBeGreaterThan(0);
      expect(gutters.overflow).toBeGreaterThan(0);
      await expect(body).toHaveCSS('mask-image', /linear-gradient/);
      await expect(dialog).toHaveCSS('backdrop-filter', /blur\(18px\)/);
      await expect(primary).toHaveCSS('backdrop-filter', /blur\(/);
      await body.evaluate((node) => node.scrollTo(0, node.scrollHeight));
      const last = body.locator('p').last();
      await expect(last).toBeInViewport({ ratio: 1 });
      await expect(dialog.locator('.ui-dialog__footer')).toBeInViewport();
      await page.emulateMedia({ forcedColors: 'active' });
      await expect(body).toHaveCSS('mask-image', 'none');
      await page.emulateMedia({ forcedColors: 'none' });
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(primary).toHaveCSS('backdrop-filter', /blur\(/);
    });

    test(`${adapter.name}: dialogs and menus retract visibly before disappearing`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(adapter.url('light', 'overlays'));
      // A font swap can resize the trigger and reflow the rows above it.
      await page.evaluate(() => document.fonts.ready);
      const vue = adapter.name === 'Vue';
      for (const [owner, action, surface] of [
        [
          vue ? '#overlays-dialog' : '[data-react-adapter="UiDialog"]',
          '[data-dialog-open]',
          'dialog.ui-dialog',
        ],
        [
          vue ? '[data-overlay-popover]' : '[data-react-adapter="UiPopover"]',
          '.ui-popover__trigger',
          '.ui-popover__content',
        ],
        [
          vue ? '[data-overlay-dropdown]' : '[data-react-adapter="UiDropdownMenu"]',
          '.ui-dropdown-menu__trigger',
          '.ui-dropdown-menu__panel',
        ],
      ] as const) {
        const trigger = page.locator(owner).locator(action).first();
        const panel = page.locator(surface).first();
        await trigger.scrollIntoViewIfNeeded();
        // A modal scrollbar lock can move both the panel and its anchor. Compare
        // each end against the trigger in the corresponding unlocked viewport.
        const source = await trigger.boundingBox();
        const entry = await sampleOverlayMotion(panel, () => trigger.press('Enter'));
        await expect(panel).toHaveCSS('opacity', '1');
        await expect(panel).toHaveCSS('clip-path', 'none');
        const exit = await sampleOverlayMotion(panel, () => page.keyboard.press('Escape'));
        await expect(panel).toBeHidden();
        await expect(trigger).toBeFocused();
        expect(exit.from.contentHeight, surface).toBeCloseTo(entry.to.contentHeight, 1);
        expect(exit.from.contentWidth, surface).toBeCloseTo(entry.to.contentWidth, 1);
        for (const [endpoint, anchor] of [
          [entry.from, source],
          [exit.to, await trigger.boundingBox()],
        ] as const) {
          if (!anchor) throw new Error(`Missing anchor for ${surface}`);
          expect(endpoint.height, surface).toBeCloseTo(anchor.height, 0);
          expect(endpoint.width, surface).toBeCloseTo(Math.min(anchor.width, entry.to.width), 0);
          expect(endpoint.y, surface).toBeCloseTo(anchor.y, 0);
          expect(endpoint.x, surface).toBeGreaterThanOrEqual(anchor.x - 1);
          expect(endpoint.x + endpoint.width, surface).toBeLessThanOrEqual(
            anchor.x + anchor.width + 1,
          );
        }
      }
    });

    for (const material of ['glass', 'solid', 'frosted'] as const) {
      test(`${adapter.name}: a ${material} drawer slides in and out`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const url = new URL(adapter.url('light', 'overlays'), 'http://localhost');
        url.searchParams.set('material', material);
        await page.goto(`${url.pathname}${url.search}${url.hash}`);
        const trigger = page.locator('[data-drawer-open]');
        const drawer = page.locator('[data-drawer-panel]');
        const transitions = await drawer.evaluateHandle((panel) => {
          const host = panel.parentElement;
          if (!host) throw new Error('A modal drawer needs its host');
          const started: string[] = [];
          new MutationObserver(() => {
            const sliding = panel.getAnimations().some((motion) => {
              return motion instanceof CSSTransition && motion.transitionProperty === 'translate';
            });
            if (sliding && getComputedStyle(panel).visibility === 'visible') {
              started.push(host.dataset.open === 'true' ? 'enter' : 'exit');
            }
          }).observe(host, { attributeFilter: ['data-open'] });
          return started;
        });

        await trigger.press('Enter');
        await expect.poll(() => transitions.jsonValue()).toEqual(['enter']);
        await expect(drawer).toBeVisible();
        expect(
          await drawer.evaluate((panel) => panel.contains(panel.ownerDocument.activeElement)),
        ).toBe(true);
        await expect.poll(() => drawer.evaluate((panel) => panel.getAnimations().length)).toBe(0);
        const contour = await drawer.evaluate((panel) => {
          const scrim = panel.parentElement?.querySelector('.ui-drawer__backdrop');
          if (!scrim) throw new Error('Missing drawer backdrop');
          return {
            panel: getComputedStyle(panel).getPropertyValue('corner-shape'),
            shadow: getComputedStyle(scrim, '::after').getPropertyValue('corner-shape'),
            hole: getComputedStyle(scrim, '::before').clipPath,
          };
        });
        expect(contour.shadow).toBe(contour.panel);
        expect(contour.hole).not.toBe('none');
        expect(contour.hole.includes('curve')).toBe(contour.panel === 'superellipse(1.58496)');
        if (material === 'glass') {
          await expect(trigger).toHaveCSS('backdrop-filter', /blur\(/);
          await expect(drawer).toHaveCSS('overflow', 'auto');
          const shadow = await drawer
            .locator('..')
            .locator('.ui-drawer__backdrop')
            .evaluate((node) => {
              const layer = getComputedStyle(node, '::after');
              return layer.content === 'none' ? 'none' : layer.boxShadow;
            });
          expect(shadow).not.toBe('none');
        }
        await page.keyboard.press('Escape');
        await expect.poll(() => transitions.jsonValue()).toEqual(['enter', 'exit']);
        await expect(drawer).toBeHidden();
        await expect(trigger).toBeFocused();
        await transitions.dispose();
      });
    }

    test(`${adapter.name}: a drawer covers page overlays but leaves a higher toolbar usable`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light', 'overlays'));
      const trigger = page.locator('[data-drawer-open]');
      const drawer = page.locator('[data-drawer-panel]');
      const close = drawer.locator('[data-drawer-close]');
      await trigger.focus();
      await trigger.press('Enter');
      await expect
        .poll(() => drawer.evaluate((panel) => panel.contains(panel.ownerDocument.activeElement)))
        .toBe(true);
      // Native dialog focus may start on the panel rather than on its button.
      await page.keyboard.press('Tab');
      await expect(close).toBeFocused();

      const { x: overlapX, y: overlapY } = await close.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x: x + width / 2, y: y + height / 2 };
      });
      await page.evaluate(
        ({ x, y }) => {
          const toolbar = document.createElement('button');
          toolbar.id = 'drawer-competing-toolbar';
          toolbar.textContent = 'External toolbar';
          toolbar.style.cssText = `position: fixed; left: ${x - 8}px; top: ${y - 8}px;
            width: 16px; height: 16px; z-index: var(--neoverse-layout-layer-overlay)`;
          toolbar.onclick = () => {
            toolbar.textContent = 'Toolbar activated';
          };
          document.body.append(toolbar);
        },
        { x: overlapX, y: overlapY },
      );
      const toolbar = page.locator('#drawer-competing-toolbar');
      await page.mouse.click(overlapX, overlapY);
      await expect(drawer).toBeHidden();
      await expect(toolbar).toHaveText('External toolbar');
      await expect(trigger).toBeFocused();

      await toolbar.evaluate((element) => {
        element.style.zIndex = '2147483647';
      });
      await trigger.press('Enter');
      await expect(drawer).toBeVisible();
      await page.mouse.click(overlapX, overlapY);
      await expect(toolbar).toHaveText('Toolbar activated');
      await toolbar.press('Escape');
      await expect(drawer).toBeVisible();
      await toolbar.evaluate((element) => element.remove());
      await close.click();
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.press('Enter');
      await expect(drawer).toBeVisible();
      const { x, y } = await drawer.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left > innerWidth - rect.right ? 1 : innerWidth - 2, y: innerHeight / 2 };
      });
      await page.mouse.click(x, y);
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  test('an anchored panel respects a gap composed of font and viewport units', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&lang=en#overlays-hover-card');
    const trigger = page.locator('#overlays-hover-card .ui-hover-card__trigger');
    const panel = page.locator('.ui-hover-card');
    await page.locator('html').evaluate((root) => {
      root.style.setProperty('--neoverse-overlay-gap', 'calc(0.5rem + 1vw)');
    });
    await trigger.evaluate((button) =>
      button.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    if (testInfo.project.use.hasTouch) await trigger.tap();
    else await trigger.hover();
    await expect(panel).toBeVisible();
    const result = await panel.evaluate((overlay) => {
      const anchor = document.querySelector('#overlays-hover-card .ui-hover-card__trigger');
      if (!anchor) throw new Error('The overlay trigger is missing');
      const field = anchor.getBoundingClientRect();
      const floating = overlay.getBoundingClientRect();
      return {
        gap: Math.max(floating.top - field.bottom, field.top - floating.bottom),
        expected:
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 2 +
          innerWidth / 100,
      };
    });
    expect(Math.abs(result.gap - result.expected)).toBeLessThan(1);
  });

  test('a panel opened by its parent window follows the iframe viewport', async ({ page }) => {
    const fixture = '/__overlay-runtime__/';
    const dist = new URL('../../../packages/overlay-runtime/dist/', import.meta.url);
    await page.route(`${fixture}**`, async (route) => {
      const source = new URL(route.request().url()).pathname.slice(fixture.length);
      if (!source) {
        await route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><title>Overlay fixture</title>',
        });
        return;
      }
      await route.fulfill({
        contentType: 'text/javascript',
        path: fileURLToPath(new URL(source, dist)),
      });
    });
    await page.goto(fixture);
    const runtimeHandle = await page.evaluateHandle(async (entry) => {
      // Load the packaged module in the parent browser realm, not the test runner.
      const runtime: typeof OverlayRuntime = await import(entry);
      const frame = document.createElement('iframe');
      frame.style.cssText = 'width:300px;height:240px;border:0';
      frame.srcdoc = `<!doctype html><style>
        html { font-size: 20px }
        button { position: fixed; top: 40px; right: 10px; width: 40px; height: 20px }
        #panel { display: none; position: fixed; width: 100px; height: 40px;
          --gap: calc(1rem + 1vw); inset: var(--top) auto auto var(--left) }
        #panel.open { display: block }
      </style><button>Anchor</button><div id="panel">Panel</div>`;
      const loaded = Promise.withResolvers<void>();
      frame.addEventListener('load', () => loaded.resolve(), { once: true });
      document.body.append(frame);
      await loaded.promise;
      const trigger = frame.contentDocument?.querySelector('button');
      const overlay = frame.contentDocument?.querySelector<HTMLElement>('#panel');
      if (!trigger || !overlay) throw new Error('The iframe fixture did not mount');
      runtime.showAnchoredOverlay({
        trigger,
        overlay,
        gapVariable: '--gap',
        leftVariable: '--left',
        topVariable: '--top',
        fallbackOpenClass: 'open',
      });
      return runtime;
    }, `${fixture}index.js`);

    const frame = page.locator('iframe');
    const panel = frame.contentFrame().locator('#panel');
    await expect(panel).toHaveCSS('left', '177px');
    await expect(panel).toHaveCSS('top', '83px');
    await frame.evaluate((iframe) => {
      iframe.style.width = '250px';
    });
    await expect(panel).toHaveCSS('left', '127.5px');
    await expect(panel).toHaveCSS('top', '82.5px');

    const phases = await runtimeHandle.evaluate(async (runtime) => {
      const owner = document.querySelector('iframe')?.contentDocument;
      const overlay = owner?.querySelector<HTMLElement>('#panel');
      if (!owner || !overlay) throw new Error('The iframe panel is missing');
      const retained = await runtime.waitForOverlayExit(owner);
      const parent = runtime.getOverlayPhase(document);
      runtime.hideAnchoredOverlay({ overlay, fallbackOpenClass: 'open' });
      const result = await runtime.waitForOverlayExit(owner);
      return { retained, parent, result, display: getComputedStyle(overlay).display };
    });
    await runtimeHandle.dispose();
    expect(phases).toEqual({
      retained: 'open',
      parent: 'closed',
      result: 'closed',
      display: 'none',
    });
  });

  test('a fallback context menu still accepts a click over the next specimen', async ({ page }) => {
    await disablePopoverApi(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/frame?theme=light&lang=en#overlays');

    const section = page.locator('#overlays-context-menu');
    const zone = section.locator('[data-context-menu-asset-zone]');
    await zone.evaluate(async (element) => {
      await document.fonts.ready;
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    const bounds = await zone.boundingBox();
    if (!bounds) throw new Error('The context menu specimen must be laid out.');
    await zone.click({ button: 'right', position: { x: 28, y: bounds.height - 10 } });
    await page.mouse.move(2, 2);

    const menu = section.getByRole('menu');
    const action = menu.getByRole('menuitem').and(page.locator('[data-entry-id="remove"]'));
    const next = page.locator('#overlays-dialog');
    await expect(action).toBeVisible();
    const actionBounds = await action.boundingBox();
    if (!actionBounds) throw new Error('Missing context menu action');
    // The fallback corrects its containing block on the frame after scrolling.
    await next.evaluate((node) => node.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
    await expect.poll(async () => (await action.boundingBox())?.y).toBeCloseTo(actionBounds.y, 2);
    const nextBounds = await next.boundingBox();
    if (!nextBounds) throw new Error('Missing dialog specimen');
    const left = Math.max(actionBounds.x, nextBounds.x);
    const right = Math.min(actionBounds.x + actionBounds.width, nextBounds.x + nextBounds.width);
    const top = Math.max(actionBounds.y, nextBounds.y);
    const bottom = Math.min(actionBounds.y + actionBounds.height, nextBounds.y + nextBounds.height);
    expect(right).toBeGreaterThan(left);
    expect(bottom).toBeGreaterThan(top);
    await page.mouse.click((left + right) / 2, (top + bottom) / 2);
    await expect(menu).toBeHidden();
    await expect(section.locator('[data-overlay-selection]')).toContainText('remove');
  });
});
