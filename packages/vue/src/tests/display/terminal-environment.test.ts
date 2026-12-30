import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import {
  detectTerminalEnvironment,
  matchTerminalSegmentIcon,
  resolveTerminalSegmentIcon,
  resolveTerminalTitlebar,
  terminalSegmentGlyphs,
  terminalSegmentIconNames,
  UiTerminalEcho,
  UiTerminalPrompt,
  UiTerminalSurface,
} from '../../index';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('terminal environment detection and icon recognition', () => {
  it('distinguishes desktop, touch and browser hints when choosing window chrome', () => {
    expect(detectTerminalEnvironment()).toEqual({
      os: 'unknown',
      titlebar: 'default',
      icon: 'terminal',
    });
    const mac = { platform: 'MacIntel', userAgent: 'AppleWebKit/605 Safari/605' };
    expect(detectTerminalEnvironment({ ...mac, userAgent: `Macintosh; ${mac.userAgent}` })).toEqual(
      {
        os: 'macos',
        browser: 'safari',
        titlebar: 'macos',
        icon: 'macos',
      },
    );
    expect(detectTerminalEnvironment({ ...mac, maxTouchPoints: 5 })).toMatchObject({
      os: 'ios',
      titlebar: 'macos',
      icon: 'macos',
    });
    const userAgentData = {
      platform: 'Windows',
      brands: [{ brand: 'Microsoft Edge', version: '130' }],
    };
    expect(detectTerminalEnvironment({ userAgentData, userAgent: 'Edg/130.0' })).toEqual({
      os: 'windows',
      browser: 'edge',
      titlebar: 'windows',
      icon: 'windows',
    });
    const android = { platform: 'Linux armv8l', userAgent: 'Linux; Android 15 Chrome/130.0' };
    expect(detectTerminalEnvironment(android)).toEqual({
      os: 'android',
      browser: 'chrome',
      titlebar: 'default',
      icon: 'android',
    });
  });

  it('uses the distribution icon with a shared Linux titlebar', () => {
    for (const name of ['Ubuntu', 'Debian', 'Arch', 'Fedora', 'Linux']) {
      const os = name.toLowerCase();
      const userAgent = `Mozilla/5.0 (X11; ${name}; Linux x86_64) Firefox/130.0`;
      expect(detectTerminalEnvironment({ platform: 'Linux x86_64', userAgent })).toEqual({
        os,
        browser: 'firefox',
        titlebar: 'linux',
        icon: os,
      });
    }
  });

  it('recognizes host applications and respects an explicit titlebar', () => {
    const windows = { platform: 'Win32', userAgent: 'WindowsTerminal Chrome/130.0' };
    expect(detectTerminalEnvironment(windows)).toMatchObject({
      os: 'windows',
      app: 'windows-terminal',
      titlebar: 'windows',
      icon: 'windows',
    });
    const editor = { platform: 'MacIntel', userAgent: 'Ghostty/1.0', hasVscodeHost: true };
    expect(detectTerminalEnvironment(editor)).toMatchObject({
      os: 'macos',
      app: 'vscode',
      titlebar: 'macos',
      icon: 'macos',
    });
    expect(resolveTerminalTitlebar('auto', { platform: 'Win32' })).toBe('windows');
    expect(resolveTerminalTitlebar('linux', { platform: 'MacIntel' })).toBe('linux');
  });

  it('recognizes application names, shell aliases and versioned labels', () => {
    for (const [label, icon] of [
      ['Windows Terminal', 'windows-terminal'],
      ['PowerShell 7', 'powershell'],
      ['Git Bash', 'bash'],
      ['oh-my-zsh', 'zsh'],
      ['VS Code', 'vscode'],
      ['iTerm2', 'iterm2'],
      ['Warp', 'warp'],
      ['Ghostty', 'ghostty'],
      ['Ubuntu 24.04', 'ubuntu'],
      ['Debian 12', 'debian'],
      ['Arch Linux', 'arch'],
      ['Fedora 41', 'fedora'],
      ['macOS Sequoia', 'macos'],
      ['Microsoft Edge', 'edge'],
      ['Google Chrome', 'chrome'],
      ['Safari', 'safari'],
      ['Firefox', 'firefox'],
      ['bun v1.4.0', 'bun'],
      ['Node.js v22', 'node'],
      ['   ', undefined],
    ] as const) {
      expect(matchTerminalSegmentIcon(label), label).toBe(icon);
    }
  });

  it('uses explicit icons before label, tone and host fallbacks', () => {
    const runtime = { label: 'bun v1.4.0', tone: 'runtime' } as const;
    expect(resolveTerminalSegmentIcon({ ...runtime, icon: 'ghostty' })).toBe('ghostty');
    expect(resolveTerminalSegmentIcon({ ...runtime, icon: 'auto' })).toBe('bun');
    for (const [tone, label, icon] of [
      ['branch', 'main', 'branch'],
      ['time', '12:30:00', 'time'],
      ['path', '~/repo', 'folder'],
    ] as const) {
      expect(resolveTerminalSegmentIcon({ icon: 'auto', label, tone })).toBe(icon);
    }
    const host = { icon: 'auto', label: 'neoverse', tone: 'host' } as const;
    const linux = { platform: 'Linux x86_64', userAgent: 'Ubuntu' };
    const phone = { platform: 'iPhone', userAgent: 'iPhone; like Mac OS X', maxTouchPoints: 5 };
    expect(resolveTerminalSegmentIcon(host, linux)).toBe('ubuntu');
    expect(resolveTerminalSegmentIcon(host, phone)).toBe('macos');

    for (const name of terminalSegmentIconNames) {
      expect(terminalSegmentGlyphs[name].nodes.length, name).toBeGreaterThan(0);
    }
  });
});

describe('UiTerminalSurface titlebars and segment icons in Vue', () => {
  it('toggles maximization on the default titlebar', async () => {
    const surface = mount(UiTerminalSurface, { props: { title: 'Shell' } });
    expect(surface.attributes('data-titlebar')).toBe('default');
    expect(surface.find('.ui-terminal-surface__window-controls').exists()).toBe(false);
    const expand = surface.get('[data-window-action="maximize"]');
    await expand.trigger('click');
    expect(surface.attributes('data-maximized')).toBe('true');
    await expand.trigger('click');
    expect(surface.attributes('data-maximized')).toBeUndefined();
    surface.unmount();
  });

  it('keeps macOS lights decorative and emits the controlled restore action', async () => {
    const surface = mount(UiTerminalSurface, {
      props: { title: 'Shell', titlebar: 'macos', maximized: true, restoreLabel: 'Restore window' },
    });
    const lights = surface.get('.ui-terminal-surface__window-controls');
    expect(lights.attributes('aria-hidden')).toBe('true');
    expect(lights.find('button').exists()).toBe(false);
    expect(lights.findAll('.ui-terminal-surface__window-light')).toHaveLength(3);
    const expand = surface.get('[data-window-action="maximize"]');
    expect(expand.attributes('aria-expanded')).toBe('true');
    expect(expand.attributes('aria-label')).toBe('Restore window');
    await expand.trigger('click');
    expect(surface.emitted('windowAction')).toEqual([['maximize']]);
    surface.unmount();
  });

  it.each(['windows', 'linux'] as const)('offers one window action on %s', (titlebar) => {
    const surface = mount(UiTerminalSurface, { props: { title: 'Shell', titlebar } });
    expect(surface.attributes('data-titlebar')).toBe(titlebar);
    expect(surface.find('.ui-terminal-surface__app-icon svg').exists()).toBe(true);
    expect(surface.findAll('[data-window-action]')).toHaveLength(1);
    surface.unmount();
  });

  it('UiTerminalSurface resolves auto titlebar safely across SSR and client mount', async () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel', userAgent: 'Macintosh; Safari/605' });
    const props = { title: 'Auto shell', titlebar: 'auto' } as const;
    const ssrHtml = await renderToString(
      createSSRApp({ render: () => h(UiTerminalSurface, props) }),
    );
    expect(ssrHtml).toContain('data-titlebar="default"');
    expect(ssrHtml).not.toContain('ui-terminal-surface__window-controls');

    const wrapper = mount(UiTerminalSurface, { props });
    await nextTick();
    expect(wrapper.attributes('data-titlebar')).toBe('macos');
    expect(wrapper.find('.ui-terminal-surface__window-controls').exists()).toBe(true);
    wrapper.unmount();
  });

  it('UiTerminalPrompt and UiTerminalEcho render recognized and icon-only segment glyphs', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32', userAgent: 'WindowsTerminal Chrome/130' });

    const promptWrapper = mount(UiTerminalPrompt, {
      props: {
        label: 'Command input',
        modelValue: '',
        preset: 'powerline',
        segments: [
          { id: 'host', label: 'neoverse', tone: 'host', icon: 'auto', iconOnly: true },
          { id: 'runtime', label: 'bun v1.4.0', tone: 'runtime', icon: 'auto' },
          { id: 'legacy', label: '~/repo', tone: 'path' },
        ],
      },
    });
    await nextTick();

    expect(promptWrapper.attributes('data-preset')).toBe('powerline');
    const segments = promptWrapper.findAll('.ui-terminal-prompt__segment');
    expect(segments.map((item) => item.attributes('data-icon'))).toEqual([
      'windows',
      'bun',
      undefined,
    ]);
    expect(segments.map((item) => item.find('svg').exists())).toEqual([true, true, false]);
    expect(segments[0]?.get('.sr-only').text()).toBe('neoverse');
    expect(segments[1]?.find('.sr-only').exists()).toBe(false);
    promptWrapper.unmount();

    const echoWrapper = mount(UiTerminalEcho, {
      props: {
        text: 'bun run test',
        preset: 'capsule',
        segments: [{ id: 'host', label: 'PowerShell', tone: 'host', icon: 'auto', iconOnly: true }],
      },
    });
    await nextTick();
    expect(echoWrapper.attributes('data-preset')).toBe('capsule');
    expect(echoWrapper.get('[data-icon="powershell"] .sr-only').text()).toBe('PowerShell');
    echoWrapper.unmount();
  });
});
