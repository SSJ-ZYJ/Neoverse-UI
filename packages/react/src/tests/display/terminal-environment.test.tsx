import { describe, expect, it } from 'bun:test';
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { UiTerminalEcho } from '../../components/terminal/terminal-echo.js';
import {
  detectTerminalEnvironment,
  matchTerminalSegmentIcon,
  resolveTerminalSegmentIcon,
  resolveTerminalTitlebar,
  type TerminalWindowAction,
  terminalSegmentIconNames,
} from '../../components/terminal/terminal-environment.js';
import { terminalSegmentGlyphs } from '../../components/terminal/terminal-icons.js';
import { UiTerminalPrompt } from '../../components/terminal/terminal-prompt.js';
import { UiTerminalSurface } from '../../components/terminal/terminal-surface.js';
import { withBrowser } from '../browser.test-support';

describe('terminal environment detection and icon recognition in React', () => {
  it('environment helpers resolve OS, app and titlebar variants consistently', () => {
    expect(detectTerminalEnvironment()).toEqual({
      os: 'unknown',
      browser: undefined,
      app: undefined,
      titlebar: 'default',
      icon: 'terminal',
    });
    expect(
      detectTerminalEnvironment({
        platform: 'MacIntel',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Safari/605',
      }),
    ).toMatchObject({ os: 'macos', browser: 'safari', titlebar: 'macos', icon: 'macos' });
    const iphone = {
      platform: 'iPhone',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/605.1.15',
      maxTouchPoints: 5,
    };
    expect(detectTerminalEnvironment(iphone)).toMatchObject({
      os: 'ios',
      titlebar: 'macos',
      icon: 'macos',
    });
    expect(
      detectTerminalEnvironment({
        platform: 'Win32',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0) Edg/130.0',
      }),
    ).toMatchObject({ os: 'windows', browser: 'edge', titlebar: 'windows', icon: 'windows' });
    expect(
      detectTerminalEnvironment({
        platform: 'Linux x86_64',
        userAgent: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64) Firefox/130.0',
      }),
    ).toMatchObject({ os: 'ubuntu', browser: 'firefox', titlebar: 'linux', icon: 'ubuntu' });

    expect(resolveTerminalTitlebar('auto', { platform: 'Win32' })).toBe('windows');
    expect(matchTerminalSegmentIcon('PowerShell 7')).toBe('powershell');
    expect(matchTerminalSegmentIcon('VS Code')).toBe('vscode');
    expect(resolveTerminalSegmentIcon({ icon: 'auto', label: 'bun v1.4.0' })).toBe('bun');
    expect(
      resolveTerminalSegmentIcon({ icon: 'auto', label: 'neoverse', tone: 'host' }, iphone),
    ).toBe('macos');

    for (const iconName of terminalSegmentIconNames) {
      expect(terminalSegmentGlyphs[iconName].nodes.length).toBeGreaterThan(0);
    }
  });

  it('UiTerminalSurface renders macOS, Windows and Linux titlebars and dispatches window actions', async () => {
    await withBrowser(async ({ browser, container, render }) => {
      const actions: TerminalWindowAction[] = [];
      await render(
        <>
          <UiTerminalSurface
            title="macOS terminal"
            titlebar="macos"
            maximized
            restoreLabel="Restore macOS window"
            onWindowAction={(action) => actions.push(action)}
          >
            macOS body
          </UiTerminalSurface>
          <UiTerminalSurface title="Windows terminal" titlebar="windows">
            Windows body
          </UiTerminalSurface>
          <UiTerminalSurface title="Linux terminal" titlebar="linux">
            Linux body
          </UiTerminalSurface>
        </>,
      );
      const macos = container.querySelector('[data-titlebar="macos"]');
      const lights = macos?.querySelector('.ui-terminal-surface__window-controls');
      expect(lights?.getAttribute('aria-hidden')).toBe('true');
      expect(lights?.querySelector('button')).toBeNull();
      expect(lights?.querySelectorAll('.ui-terminal-surface__window-light')).toHaveLength(3);
      const expand = macos?.querySelector('[data-window-action="maximize"]');
      if (!(expand instanceof browser.HTMLButtonElement))
        throw new Error('Missing maximize button');
      expect(expand.getAttribute('aria-expanded')).toBe('true');
      expect(expand.getAttribute('aria-label')).toBe('Restore macOS window');
      await act(() => expand.click());
      expect(actions).toEqual(['maximize']);
      for (const os of ['windows', 'linux']) {
        const surface = container.querySelector(`[data-titlebar="${os}"]`);
        expect(surface?.querySelector('.ui-terminal-surface__app-icon svg')).toBeTruthy();
        expect(surface?.querySelectorAll('[data-window-action]')).toHaveLength(1);
      }
    });
  });

  it('UiTerminalSurface resolves auto titlebar without hydration mismatch and renders prompt/echo icons', async () => {
    const fixture = (
      <div>
        <UiTerminalSurface title="Auto terminal" titlebar="auto">
          <UiTerminalEcho
            text="bun test"
            preset="capsule"
            segments={[
              { id: 'host', label: 'neoverse', tone: 'host', icon: 'auto', iconOnly: true },
            ]}
          />
          <UiTerminalPrompt
            label="Command input"
            preset="minimal"
            defaultValue=""
            segments={[
              { id: 'host', label: 'neoverse', tone: 'host', icon: 'auto', iconOnly: true },
              { id: 'runtime', label: 'bun v1.4.0', tone: 'runtime', icon: 'auto' },
              { id: 'legacy', label: '~/playground', tone: 'path' },
            ]}
          />
        </UiTerminalSurface>
      </div>
    );

    const serverHtml = renderToString(fixture);
    expect(serverHtml).toContain('data-titlebar="default"');
    expect(serverHtml).not.toContain('ui-terminal-surface__window-controls');

    await withBrowser(
      async ({ container, hydrate }) => {
        container.innerHTML = serverHtml;
        await hydrate(fixture);
        expect(container.querySelector('.ui-terminal-surface')?.getAttribute('data-titlebar')).toBe(
          'windows',
        );
        const prompt = container.querySelector('.ui-terminal-prompt');
        const echo = container.querySelector('.ui-terminal-echo');
        expect(prompt?.getAttribute('data-preset')).toBe('minimal');
        expect(echo?.getAttribute('data-preset')).toBe('capsule');
        const segment = '.ui-terminal-prompt__segment';
        const segments = prompt?.querySelectorAll(segment);
        expect(segments?.[0]?.getAttribute('data-icon')).toBe('windows');
        expect(segments?.[0]?.querySelector('svg')).toBeTruthy();
        expect(segments?.[0]?.querySelector('.sr-only')?.textContent).toBe('neoverse');
        expect(segments?.[1]?.getAttribute('data-icon')).toBe('bun');
        expect(segments?.[1]?.querySelector('.sr-only')).toBeNull();
        expect(segments?.[2]?.getAttribute('data-icon')).toBeNull();
        expect(echo?.querySelector(segment)?.getAttribute('data-icon')).toBe('windows');
      },
      {
        navigator: { platform: 'Win32', userAgent: 'Windows NT 10.0', maxTouchPoints: 0 },
        acquireVsCodeApi: () => ({}),
      },
    );
  });
});
