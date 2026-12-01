import { describe, expect, test } from 'bun:test';
import { digestText } from './check-docs';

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
