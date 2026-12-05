import { describe, expect, test } from 'bun:test';
import { digestText, structureRegistry } from './check-docs';

// The digest is compared between a Windows checkout (CRLF under
// core.autocrlf) and Linux CI (LF), so the canonical form has to be the one
// Git stores rather than the bytes a working tree happens to hold.
describe('translation source digest', () => {
  test('treats CRLF and LF sources as the same text', () => {
    expect(digestText('# Title\r\n\r\nBody\r\n')).toBe(digestText('# Title\n\nBody\n'));
  });

  test('changes when the reviewed text changes', () => {
    expect(digestText('# Title\n\nBody\n')).not.toBe(digestText('# Title\n\nBody.\n'));
  });

  test('keeps a lone carriage return significant', () => {
    expect(digestText('a\rb\n')).not.toBe(digestText('a\nb\n'));
  });
});

describe('structure registry', () => {
  const block = [
    '.agents/notes/',
    '  audits/                      current audits and governance baselines',
    '  archives/                    dated audits, acceptance runs and retired plans',
    '  plans/                       dated implementation plans still in progress',
  ].join('\n');

  test('registers directories as well as files', () => {
    const registry = structureRegistry(block);
    expect(registry.has('.agents/notes/audits')).toBe(true);
    expect(registry.has('.agents/notes/archives')).toBe(true);
  });

  test('does not register an undeclared category', () => {
    expect(structureRegistry(block).has('.agents/notes/scratch')).toBe(false);
  });

  test('keeps nested file paths under their directory', () => {
    const registry = structureRegistry('docs/\n  architecture/\n    README.md\n');
    expect(registry.has('docs/architecture/README.md')).toBe(true);
    expect(registry.has('docs/README.md')).toBe(false);
  });
});
