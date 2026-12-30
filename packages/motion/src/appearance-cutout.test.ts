import { afterEach, expect, test } from 'bun:test';
import { closeMotionDom, motionDom } from './motion.test-support.js';
import { createAppearanceCutout, mirrorAttribute } from './transitions/appearance-cutout.js';

afterEach(closeMotionDom);

function mirrorControl(zoom: string, kind: 'theme-reveal' | 'theme-fade', index: number) {
  const { win, document } = motionDom();
  const root = document.documentElement;
  const surface = document.body.appendChild(document.createElement('div'));
  surface.className = 'ui-control-surface ui-control-surface--scale-md';
  surface.style.zoom = zoom;
  const control = surface.appendChild(document.createElement('div'));
  control.className = 'ui-segmented-control';
  control.style.borderRadius = '10px';
  control.style.setProperty('--neoverse-control-segmented-option-height-sm', '28px');
  control.getBoundingClientRect = () => new win.DOMRect(800, 20, 108, 34.56);
  const slider = control.appendChild(document.createElement('span'));
  slider.className = 'ui-segmented-control__slider';
  const buttons = ['false', 'false', 'true'].map((checked, position) => {
    const button = control.appendChild(document.createElement('button'));
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', checked);
    Object.defineProperties(button, {
      offsetLeft: { value: position * 32 },
      offsetWidth: { value: 32 },
    });
    return button;
  });
  const origin = kind === 'theme-reveal' ? { x: 890, y: 37 } : undefined;
  if (origin) root.style.setProperty('--neoverse-appearance-reveal-radius', '1200px');
  const cutout = createAppearanceCutout(document, win, root, kind, control, origin);
  cutout.sync(control, buttons[index], true, undefined, false);
  const mirror = document.querySelector<HTMLElement>(`[${mirrorAttribute}="${kind}"]`);
  const cloned = mirror?.querySelector<HTMLElement>('.ui-segmented-control');
  return { root, cutout, mirror, cloned };
}

test('appearance cutout scales the cloned control to match ancestor zoom without shifting left', () => {
  const { root, cutout, mirror, cloned } = mirrorControl('1.08', 'theme-reveal', 0);
  // The outer mirror stays in viewport pixels so the reveal mask stays aligned.
  expect(mirror?.style.width).toBe('110px');
  expect(mirror?.style.height).toBe('36.56px');
  expect(mirror?.style.getPropertyValue('--neoverse-appearance-mirror-center')).toBe('91px 18px');
  expect(mirror?.style.getPropertyValue('--neoverse-appearance-reveal-radius')).toBe('1200px');
  expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toContain(
    'rx%3D%2210.8%22',
  );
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
  expect(document.querySelector(`[${mirrorAttribute}]`)).toBeNull();
});

test('appearance cutout keeps unscaled controls at full container size without transform', () => {
  const { cutout, cloned } = mirrorControl('1', 'theme-fade', 2);
  expect(cloned?.style.width).toBe('100%');
  expect(cloned?.style.height).toBe('100%');
  expect(cloned?.style.transform).toBe('none');
  cutout.clear();
});
