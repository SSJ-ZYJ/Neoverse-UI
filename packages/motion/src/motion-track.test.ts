import { afterEach, describe, expect, it, mock } from 'bun:test';
import {
  animateMotionTrack,
  cssTimeToMilliseconds,
  resolveMotionDistance,
  resolveMotionDuration,
  resolveMotionEasing,
  sampleCubicBezier,
} from './index.js';

type FakeGlobal = Record<string, unknown>;

const originalGetComputedStyle = (globalThis as FakeGlobal).getComputedStyle;
const originalDocument = (globalThis as FakeGlobal).document;

afterEach(() => {
  (globalThis as FakeGlobal).getComputedStyle = originalGetComputedStyle;
  (globalThis as FakeGlobal).document = originalDocument;
});

function installComputedStyles(tokens: Record<string, string>, fontSize = '16px'): HTMLElement {
  const host = { style: { transform: '' } } as unknown as HTMLElement;
  (globalThis as FakeGlobal).document = { documentElement: host };
  (globalThis as FakeGlobal).getComputedStyle = () =>
    ({
      fontSize,
      getPropertyValue: (name: string) => tokens[name] ?? '',
    }) as unknown as CSSStyleDeclaration;
  return host;
}

describe('CSS durations', () => {
  it('keeps optimized seconds and milliseconds on the same timeline', () => {
    expect(cssTimeToMilliseconds('680ms')).toBe(680);
    expect(cssTimeToMilliseconds(' .68s ')).toBe(680);
    expect(cssTimeToMilliseconds('1.25s')).toBe(1250);
    expect(cssTimeToMilliseconds('2.5ms')).toBe(2.5);
    expect(cssTimeToMilliseconds('0ms')).toBe(0);
  });

  it('distinguishes invalid timings from a deliberate zero duration', () => {
    for (const invalid of ['', '680', '-1ms', '1.2.3s', '2 ms', '1px', '2ms, 3s', '1e309ms']) {
      expect(cssTimeToMilliseconds(invalid)).toBeNaN();
    }
  });
});

describe('motion-track helpers', () => {
  it('resolves numeric, literal, and custom-property durations', () => {
    const host = installComputedStyles({
      '--neoverse-motion-duration-standard': '240ms',
      '--test-duration-seconds': '0.5s',
    });

    expect(resolveMotionDuration(180)).toBe(180);
    expect(resolveMotionDuration('180')).toBe(180);
    expect(resolveMotionDuration('1.2.3s')).toBe(0);
    expect(resolveMotionDuration('140ms')).toBe(140);
    expect(resolveMotionDuration('0.42s')).toBe(420);
    expect(resolveMotionDuration('--neoverse-motion-duration-standard', host)).toBe(240);
    expect(resolveMotionDuration('var(--test-duration-seconds)', host)).toBe(500);
  });

  it('resolves easing tokens and samples cubic-bezier curves including spring overshoot', () => {
    const host = installComputedStyles({
      '--neoverse-motion-easing-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    });

    expect(resolveMotionEasing('--neoverse-motion-easing-spring', host)).toBe(
      'cubic-bezier(0.34, 1.56, 0.64, 1)',
    );
    expect(sampleCubicBezier('linear', 0.5)).toBe(0.5);
    expect(sampleCubicBezier('cubic-bezier(0.34, 1.56, 0.64, 1)', 0)).toBe(0);
    expect(sampleCubicBezier('cubic-bezier(0.34, 1.56, 0.64, 1)', 1)).toBe(1);
    expect(sampleCubicBezier('cubic-bezier(0.34, 1.56, 0.64, 1)', 0.65)).toBeGreaterThan(1);
  });

  it('resolves pixel, rem, and nested custom-property distance tokens', () => {
    const host = installComputedStyles(
      {
        '--neoverse-space-4': '1rem',
        '--neoverse-motion-distance-mid': 'var(--neoverse-space-4)',
      },
      '16px',
    );

    expect(resolveMotionDistance(20)).toBe(20);
    expect(resolveMotionDistance('12px')).toBe(12);
    expect(resolveMotionDistance('2rem', host)).toBe(32);
    expect(resolveMotionDistance('--neoverse-motion-distance-mid', host)).toBe(16);
    expect(resolveMotionDistance('var(--neoverse-motion-distance-mid)', host)).toBe(16);
  });

  it('animates across measured track capacity and cancels prior runs on replay', async () => {
    installComputedStyles({});
    const track = {
      clientWidth: 224,
      getBoundingClientRect: () => ({ width: 224 }),
    } as unknown as HTMLElement;

    let resolveFirst: (() => void) | undefined;
    const cancelFirst = mock(() => undefined);
    const animateCalls: Array<{ keyframes: Keyframe[]; options: KeyframeAnimationOptions }> = [];

    const puck = {
      parentElement: track,
      offsetWidth: 24,
      style: { transform: '' },
      getBoundingClientRect: () => ({ width: 24 }),
      animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
        animateCalls.push({ keyframes, options });
        const finished = new Promise<void>((resolve) => {
          if (animateCalls.length === 1) {
            resolveFirst = resolve;
          } else {
            resolve();
          }
        });
        return {
          currentTime: 0,
          playState: 'running',
          finished,
          cancel: animateCalls.length === 1 ? cancelFirst : () => undefined,
        } as unknown as Animation;
      },
    } as unknown as HTMLElement;

    const first = animateMotionTrack(puck, {
      track,
      distance: 'full',
      travelRatio: 0.85,
      duration: '240ms',
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      respectReducedMotion: false,
    });

    expect(first.travelPx).toBe(170);
    expect(animateCalls[0]?.keyframes).toEqual([
      { transform: 'translateX(0px)' },
      { transform: 'translateX(170px)' },
    ]);

    const second = animateMotionTrack(puck, {
      track,
      distance: 32,
      duration: '140ms',
      easing: 'linear',
      respectReducedMotion: false,
    });

    expect(cancelFirst).toHaveBeenCalledTimes(1);
    expect(second.travelPx).toBe(32);
    resolveFirst?.();
    await second.finished;
    expect(puck.style.transform).toBe('translateX(32px)');
  });
});
