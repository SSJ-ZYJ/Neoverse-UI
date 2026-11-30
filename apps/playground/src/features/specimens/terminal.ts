import type {
  TerminalPromptPreset,
  TerminalSegmentIcon,
  TerminalSurfaceProps,
  TerminalTitlebar,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { localized } from '../../content/playground-content';
import { defineSpecimen } from './lab-specimen-config';
import { surfaceLabel, surfaceOptions } from './shared';

const TerminalTranscriptExample = lazyComponent(
  () => import('../../catalogue/terminal/TerminalTranscriptExample.vue'),
);

export interface TerminalSpecimenProps {
  titlebar: TerminalTitlebar;
  preset: TerminalPromptPreset;
  hostIcon: TerminalSegmentIcon;
  density: NonNullable<TerminalSurfaceProps['density']>;
  surface: NonNullable<TerminalSurfaceProps['surface']>;
}

interface TerminalSpecimenState {
  maximized: boolean;
}

/** The editable Terminal composition specimen */
export const terminal = withPreload(
  defineSpecimen<TerminalSpecimenProps, TerminalSpecimenState>()({
    initialProps: {
      titlebar: 'auto',
      preset: 'tokyo-night',
      hostIcon: 'auto',
      density: 'compact',
      surface: 'auto',
    },
    initialState: () => ({ maximized: false }),
    controls: {
      props: {
        titlebar: {
          kind: 'select',
          label: localized('Titlebar style', '标题栏样式'),
          options: [
            { value: 'auto', label: localized('Auto detect', '自动识别') },
            { value: 'default', label: localized('Default', '默认') },
            { value: 'macos', label: localized('macOS', 'macOS') },
            { value: 'windows', label: localized('Windows', 'Windows') },
            { value: 'linux', label: localized('Linux / GNOME', 'Linux / GNOME') },
          ],
        },
        preset: {
          kind: 'select',
          label: localized('Prompt preset', '提示行预设'),
          options: [
            { value: 'tokyo-night', label: localized('Tokyo Night', 'Tokyo Night') },
            { value: 'powerline', label: localized('Powerline', 'Powerline') },
            { value: 'capsule', label: localized('Capsule', 'Capsule') },
            { value: 'minimal', label: localized('Minimal', 'Minimal') },
          ],
        },
        hostIcon: {
          kind: 'select',
          label: localized('Commandline icon', '命令行图标'),
          options: [
            { value: 'auto', label: localized('Auto (OS / App)', '自动识别系统/应用') },
            { value: 'macos', label: localized('macOS', 'macOS') },
            { value: 'windows', label: localized('Windows', 'Windows') },
            { value: 'linux', label: localized('Linux', 'Linux') },
            { value: 'ubuntu', label: localized('Ubuntu', 'Ubuntu') },
            { value: 'debian', label: localized('Debian', 'Debian') },
            { value: 'arch', label: localized('Arch Linux', 'Arch Linux') },
            { value: 'fedora', label: localized('Fedora', 'Fedora') },
            { value: 'android', label: localized('Android', 'Android') },
            { value: 'ios', label: localized('iOS', 'iOS') },
            { value: 'windows-terminal', label: localized('Windows Terminal', 'Windows Terminal') },
            { value: 'powershell', label: localized('PowerShell', 'PowerShell') },
            { value: 'bash', label: localized('Bash', 'Bash') },
            { value: 'zsh', label: localized('Zsh', 'Zsh') },
            { value: 'vscode', label: localized('VS Code', 'VS Code') },
            { value: 'iterm2', label: localized('iTerm2', 'iTerm2') },
            { value: 'warp', label: localized('Warp', 'Warp') },
            { value: 'ghostty', label: localized('Ghostty', 'Ghostty') },
            { value: 'bun', label: localized('Bun', 'Bun') },
            { value: 'node', label: localized('Node.js', 'Node.js') },
          ],
        },
        density: {
          kind: 'select',
          label: localized('Density', '密度'),
          options: [
            { value: 'compact', label: localized('Compact', '紧凑') },
            { value: 'expanded', label: localized('Expanded', '宽松') },
          ],
        },
        surface: {
          kind: 'select',
          label: surfaceLabel,
          options: surfaceOptions,
        },
      },
      state: {
        maximized: {
          kind: 'boolean',
          label: localized('Maximized', '最大化'),
        },
      },
    },
    render: ({ props, state, setState, locale }) =>
      h(TerminalTranscriptExample, {
        ...props,
        maximized: state.maximized,
        'onUpdate:maximized': (value: boolean) => setState('maximized', value),
        locale,
        inlineControls: false,
        class: 'w-full min-w-0',
      }),
  }),
  TerminalTranscriptExample,
);
