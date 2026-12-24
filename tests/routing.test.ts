import { describe, expect, test } from 'bun:test';
import { canonicalPath, wantsMarkdown } from '../worker/routing';

describe('canonicalPath', () => {
  const cases: [string, string | null][] = [
    ['/', null],
    ['/2024/04/28/the-goldilocks-consensus-problem', null],
    ['//2024/04/28/the-goldilocks-consensus-problem', '/2024/04/28/the-goldilocks-consensus-problem'],
    ['/2024/04/28/the-goldilocks-consensus-problem.html', '/2024/04/28/the-goldilocks-consensus-problem'],
    ['/2024/04/28/the-goldilocks-consensus-problem/', '/2024/04/28/the-goldilocks-consensus-problem'],
    ['//index', '/'],
    ['/index.html', '/'],
    ['/readings/', '/readings'],
    ['/writings', '/'],
    ['/writings/', '/'],
    ['/writings/index.html', '/'],
    ['/writings.md', '/index.md'],
    ['/tag/crdt/', '/'],
    ['//tag/crdt/', '/'],
    ['/search', '/'],
    ['/atom.xml', null],
    ['/2024/04/28/the-goldilocks-consensus-problem.md', null],
    ['/llms.txt', null],
  ];
  for (const [input, want] of cases) test(input, () => expect(canonicalPath(input)).toBe(want));
});

describe('wantsMarkdown', () => {
  test('plain markdown', () => expect(wantsMarkdown('text/markdown')).toBe(true));
  test('markdown preferred over html', () => expect(wantsMarkdown('text/markdown, text/html;q=0.5')).toBe(true));
  test('browser', () => expect(wantsMarkdown('text/html,application/xhtml+xml,*/*;q=0.8')).toBe(false));
  test('html preferred', () => expect(wantsMarkdown('text/html, text/markdown;q=0.5')).toBe(false));
  test('none', () => expect(wantsMarkdown(null)).toBe(false));
  test('wildcard only', () => expect(wantsMarkdown('*/*')).toBe(false));
});
