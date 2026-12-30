import { attachLayoutSizeMotion, attachSelectionIndicator } from '@neoverse-ui/motion';
import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

/** Presentation for the language switch; stacked only changes multi-variant headers. */
export type UiCodeBlockAppearance = 'inline' | 'stacked';

export interface UiCodeBlockVariant {
  /** Unique language identifier within the code block. */
  language: string;
  code: string;
  label?: string;
}

export interface UiCodeBlockProps extends HTMLAttributes<HTMLElement> {
  /** Plain source; each line renders unstyled. Use children for pre-tokenized markup. */
  code?: string;
  language?: string;
  /** When nonempty, variants replace the single source and start on the first entry. */
  variants?: readonly UiCodeBlockVariant[];
  /** Render tokenized content for the selected variant without changing its copy source. */
  renderVariant?: (variant: UiCodeBlockVariant) => ReactNode;
  /** Stacked moves multi-variant tabs above the title and copy row. */
  appearance?: UiCodeBlockAppearance;
  languageLabel?: string;
  /** Render the active language icon or return null to keep the built-in mark. */
  renderLanguageIcon?: (language: string) => ReactNode;
  title?: string;
  showLineNumbers?: boolean;
  highlight?: readonly number[];
  startLine?: number;
  wrap?: boolean;
  collapsible?: boolean;
  maxHeight?: string;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  expandLabel?: string;
  collapseLabel?: string;
  children?: ReactNode;
}

export function UiCodeBlock({
  code = '',
  language,
  variants,
  renderVariant,
  appearance = 'inline',
  languageLabel = 'Code language',
  renderLanguageIcon,
  title,
  showLineNumbers = false,
  highlight = [],
  startLine = 1,
  wrap = false,
  collapsible = false,
  maxHeight,
  copyable = true,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  expandLabel = 'Expand code',
  collapseLabel = 'Collapse code',
  className = '',
  children,
  ...rest
}: UiCodeBlockProps) {
  const codeId = useId();
  const pre = useRef<HTMLPreElement | null>(null);
  const tablist = useRef<HTMLDivElement | null>(null);
  const tabIndicator = useRef<HTMLSpanElement | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>();
  const [expanded, setExpanded] = useState(!collapsible);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copyRequest = useRef<{ language: string | undefined; code: string } | null>(null);
  const activeVariant =
    variants?.find((variant) => variant.language === selectedLanguage) ?? variants?.[0];
  const activeLanguage = activeVariant?.language ?? language;
  const activeCode = activeVariant?.code ?? code;
  const hasVariants = (variants?.length ?? 0) > 1;
  const stacked = appearance === 'stacked' && hasVariants;
  const activeVariantIndex = Math.max(
    0,
    variants?.findIndex((variant) => variant.language === activeVariant?.language) ?? -1,
  );
  const panelA11y = hasVariants
    ? {
        role: 'tabpanel' as const,
        'aria-labelledby': `${codeId}-tab-${activeVariantIndex}`,
        tabIndex: 0,
      }
    : {};
  const highlighted = new Set(highlight);
  const lines = useMemo(() => activeCode.replace(/\n$/, '').split('\n'), [activeCode]);
  const lineKeys = useMemo(
    () => lines.map((_, index) => `code-line-${startLine + index}`),
    [lines, startLine],
  );
  const collapsed = collapsible && !expanded;

  useLayoutEffect(() => {
    if (!collapsed && pre.current) return bindElementScrollbars(pre.current);
  }, [collapsed]);

  useEffect(() => {
    const root = pre.current?.parentElement;
    if (collapsible && root) {
      return attachLayoutSizeMotion(root, {
        targets: 'pre[data-neoverse-size-motion]',
        attributes: ['data-collapsed'],
      });
    }
  }, [collapsible]);

  useEffect(() => {
    if (!hasVariants) return;
    const track = tablist.current;
    const indicator = tabIndicator.current;
    if (!track || !indicator) return;
    return attachSelectionIndicator(track, indicator, '[role="tab"][aria-selected="true"]');
  }, [hasVariants]);

  useLayoutEffect(() => {
    const request = copyRequest.current;
    if (request && (request.language !== activeLanguage || request.code !== activeCode)) {
      copyRequest.current = null;
      clearTimeout(copiedTimer.current);
      setCopied(false);
    }
  }, [activeLanguage, activeCode]);

  useEffect(
    () => () => {
      copyRequest.current = null;
      clearTimeout(copiedTimer.current);
    },
    [],
  );

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (variants === undefined || variants.length < 2) return;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % variants.length;
        break;
      case 'ArrowLeft':
        next = (index - 1 + variants.length) % variants.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = variants.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const nextVariant = variants[next];
    if (nextVariant === undefined) return;
    setSelectedLanguage(nextVariant.language);
    const tabs = event.currentTarget
      .closest('[role="tablist"]')
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[next]?.focus();
  }

  async function copy() {
    const request = { language: activeLanguage, code: activeCode };
    copyRequest.current = request;
    const text =
      activeVariant || children == null ? activeCode : code || pre.current?.textContent || '';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (request !== copyRequest.current) return;
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.append(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    if (request !== copyRequest.current) return;
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1600);
  }

  return (
    <figure
      {...rest}
      className={mergeClassNames('neoverse-code-block ui-code-block', className)}
      data-code-block=""
      data-appearance={stacked ? 'stacked' : undefined}
      data-line-numbers={showLineNumbers ? '' : undefined}
      data-wrap={wrap ? '' : undefined}
      data-collapsed={collapsed ? '' : undefined}
    >
      {title || activeLanguage || activeVariant || copyable ? (
        <figcaption className="neoverse-code-block__header">
          {title ? <span className="neoverse-code-block__title">{title}</span> : null}
          <div className="ui-code-block__meta">
            {hasVariants && variants ? (
              <div
                ref={tablist}
                className="ui-code-block__language-tabs"
                role="tablist"
                aria-label={languageLabel}
              >
                <span
                  ref={tabIndicator}
                  className="ui-code-block__tab-indicator"
                  aria-hidden="true"
                  data-ready="false"
                />
                {variants.map((variant, index) => (
                  <button
                    id={`${codeId}-tab-${index}`}
                    key={variant.language}
                    className="ui-code-block__language-tab"
                    type="button"
                    role="tab"
                    aria-selected={activeVariant?.language === variant.language}
                    aria-controls={codeId}
                    tabIndex={activeVariant?.language === variant.language ? 0 : -1}
                    onClick={() => setSelectedLanguage(variant.language)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    <span className="ui-code-block__language-mark" aria-hidden="true">
                      {renderLanguageIcon?.(variant.language) ?? (
                        <span
                          className="ui-code-block__language-icon"
                          data-language-icon={variant.language.trim().toLowerCase()}
                        />
                      )}
                    </span>
                    <span>{variant.label ?? variant.language}</span>
                  </button>
                ))}
              </div>
            ) : activeLanguage || activeVariant ? (
              <span className="ui-code-block__language-badge">
                <span className="ui-code-block__language-mark" aria-hidden="true">
                  {renderLanguageIcon?.(activeLanguage ?? '') ?? (
                    <span
                      className="ui-code-block__language-icon"
                      data-language-icon={activeLanguage?.trim().toLowerCase()}
                    />
                  )}
                </span>
                <span className="neoverse-code-block__language">
                  {activeVariant?.label ?? activeLanguage}
                </span>
              </span>
            ) : null}
            {copyable ? (
              <button
                className="ui-code-block__copy"
                type="button"
                aria-label={copied ? copiedLabel : copyLabel}
                title={copied ? copiedLabel : copyLabel}
                data-copied={copied ? '' : undefined}
                onClick={copy}
              >
                <span className="ui-code-block__copy-status" role="status">
                  {copied ? copiedLabel : ''}
                </span>
                <svg className="ui-code-block__copy-glyph" viewBox="0 0 24 24" aria-hidden="true">
                  <g>
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <polyline points="5 15 5 5 5.6 3.6 7 3 17 3" />
                  </g>
                  <path d="m5 12 4 4L19 6" pathLength={1} />
                </svg>
              </button>
            ) : null}
          </div>
        </figcaption>
      ) : null}

      <pre
        {...panelA11y}
        ref={pre}
        id={collapsible || hasVariants ? codeId : undefined}
        data-neoverse-size-motion={collapsible ? '' : undefined}
        data-language={activeLanguage}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <code
          style={
            showLineNumbers && startLine > 1
              ? { counterReset: `neoverse-code-line ${startLine - 1}` }
              : undefined
          }
        >
          {(activeVariant ? renderVariant?.(activeVariant) : children) ??
            lines.map((line, index) => (
              <span
                key={lineKeys[index]}
                className={`line${highlighted.has(startLine + index) ? ' highlighted' : ''}`}
              >
                {line || '\u00a0'}
              </span>
            ))}
        </code>
      </pre>

      {collapsible ? (
        <button
          className="ui-code-block__toggle"
          type="button"
          aria-controls={codeId}
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? collapseLabel : expandLabel}
          <svg
            className="ui-code-block__toggle-glyph"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={expanded ? { transform: 'rotate(180deg)' } : undefined}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      ) : null}
    </figure>
  );
}
