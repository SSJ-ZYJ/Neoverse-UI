import { expect, test } from 'bun:test';
import { Window as HappyWindow } from 'happy-dom';

import { createAppearanceCutout, mirrorAttribute } from './transitions/appearance-cutout.js';

function createControlInZoomedSurface(doc: Document, zoom: string) {
  const surface = doc.createElement('div');
  surface.className = 'ui-control-surface ui-control-surface--scale-md';
  surface.style.zoom = zoom;

  const control = doc.createElement('div');
  control.className = 'ui-segmented-control';
  control.style.borderRadius = '10px';
  control.style.setProperty('--neoverse-control-segmented-option-height-sm', '28px');
  control.getBoundingClientRect = () =>
    ({ left: 800, top: 20, width: 108, height: 34.56, right: 908, bottom: 54.56 }) as DOMRect;

  const slider = doc.createElement('span');
  slider.className = 'ui-segmented-control__slider';
  control.append(slider);

  for (const [index, checked] of ['false', 'false', 'true'].entries()) {
    const button = doc.createElement('button');
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', checked);
    Object.defineProperty(button, 'offsetLeft', { configurable: true, value: index * 32 });
    Object.defineProperty(button, 'offsetWidth', { configurable: true, value: 32 });
    control.append(button);
  }

  surface.append(control);
  doc.body.append(surface);
  return { surface, control };
}

test('appearance cutout scales the cloned control to match ancestor zoom without shifting left', () => {
  const win = new HappyWindow();
  try {
    const doc = win.document as unknown as Document;
    const root = doc.documentElement;
    const { control } = createControlInZoomedSurface(doc, '1.08');
    root.style.setProperty('--neoverse-appearance-reveal-radius', '1200px');
    const buttons = Array.from(control.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
    const cutout = createAppearanceCutout(
      doc,
      win as unknown as Window,
      root,
      'theme-reveal',
      control,
      {
        x: 890,
        y: 37,
      },
    );

    cutout.sync(control, buttons[0], true, undefined, false);

    const mirror = doc.querySelector<HTMLElement>(`[${mirrorAttribute}="theme-reveal"]`);
    expect(mirror).not.toBeNull();
    // Outer mirror stays in viewport pixels so radial reveal mask stays aligned.
    expect(mirror?.style.width).toBe('110px');
    expect(mirror?.style.height).toBe('36.56px');
    expect(mirror?.style.getPropertyValue('--neoverse-appearance-mirror-center')).toBe('91px 18px');
    expect(mirror?.style.getPropertyValue('--neoverse-appearance-reveal-radius')).toBe('1200px');
    // Cutout mask scales non-pill border radius with the ancestor zoom factor.
    expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toContain(
      'rx%3D%2210.8%22',
    );

    const cloned = mirror?.querySelector<HTMLElement>('.ui-segmented-control');
    expect(cloned).not.toBeNull();
    expect(Number.parseFloat(cloned?.style.width ?? '')).toBeCloseTo(100, 4);
    expect(Number.parseFloat(cloned?.style.height ?? '')).toBeCloseTo(32, 4);
    expect(cloned?.style.transformOrigin).toBe('0 0');
    expect(cloned?.style.transform).toBe('scale(1.08, 1.08)');
    expect(cloned?.style.zoom).toBe('1');
    expect(cloned?.style.getPropertyValue('--neoverse-control-segmented-option-height-sm')).toBe(
      '28px',
    );

    const slider = cloned?.querySelector<HTMLElement>('.ui-segmented-control__slider');
    expect(slider?.style.getPropertyValue('--segment-active-offset')).toBe('0px');
    expect(slider?.style.getPropertyValue('--segment-active-width')).toBe('32px');

    cutout.clear();
    expect(doc.querySelector(`[${mirrorAttribute}]`)).toBeNull();
  } finally {
    win.close();
  }
});

test('appearance cutout keeps unscaled controls at full container size without transform', () => {
  const win = new HappyWindow();
  try {
    const doc = win.document as unknown as Document;
    const root = doc.documentElement;
    const { control } = createControlInZoomedSurface(doc, '1');
    const buttons = Array.from(control.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
    const cutout = createAppearanceCutout(
      doc,
      win as unknown as Window,
      root,
      'theme-fade',
      control,
    );

    cutout.sync(control, buttons[2], true, undefined, false);

    const cloned = doc.querySelector<HTMLElement>(
      `[${mirrorAttribute}="theme-fade"] .ui-segmented-control`,
    );
    expect(cloned?.style.width).toBe('100%');
    expect(cloned?.style.height).toBe('100%');
    expect(cloned?.style.transform).toBe('none');

    cutout.clear();
  } finally {
    win.close();
  }
});
