import { expect, test } from 'bun:test';
import worker from '../worker';
import { SITE } from '../src/site';
import { wantsMarkdown } from '../worker/routing';

test('quality weights respect wildcards, explicit exclusions and case', () => {
  expect(wantsMarkdown('text/markdown;q=0.5, */*')).toBe(false);
  expect(wantsMarkdown('text/*, text/html;q=0, text/markdown;q=0.8')).toBe(true);
  expect(wantsMarkdown('text/markdown; Q=0')).toBe(false);
  expect(wantsMarkdown('text/markdown, text/html')).toBe(true);
  expect(wantsMarkdown('text/x-markdown')).toBe(true);
});

const env = {
  ASSETS: {
    async fetch(input: Request | URL | string) {
      const req = new Request(input);
      const path = new URL(req.url).pathname;
      if (path.startsWith('/missing')) return new Response(null, { status: 404 });
      const etag = '"' + path + '"';
      const status = req.headers.get('If-None-Match') === etag ? 304 : 200;
      return new Response(status === 304 || req.method === 'HEAD' ? null : path, { status, headers: { ETag: etag } });
    },
  },
};

for (const path of ['/', '/readings']) {
  const md = path === '/' ? '/index.md' : path + '.md';
  test(path + ' varies on Accept, links both ways, and preserves Markdown cache validators', async () => {
    const html = await worker.fetch(new Request(SITE + path), env);
    expect(html.headers.get('Link')).toContain(`<${SITE}${md}>; rel="alternate"`);
    expect(html.headers.get('Vary')).toContain('Accept');
    const headers = { Accept: 'text/markdown' };
    const res = await worker.fetch(new Request(SITE + path, { headers }), env);
    expect(await res.text()).toBe(md);
    expect(res.headers.get('Link')).toContain(`<${SITE}${path}>; rel="canonical"`);
    expect(res.headers.get('Link')).toContain('/llms.txt');
    expect(res.headers.get('Vary')).toContain('Accept');
    expect(res.headers.get('Content-Type')).toContain('text/markdown');
    expect(res.headers.get('Cache-Control')).toContain('max-age=300');
    const head = await worker.fetch(new Request(SITE + path, { method: 'HEAD', headers }), env);
    expect(head.body).toBeNull();
    for (const url of [path, md]) {
      const cached = await worker.fetch(new Request(SITE + url, {
        headers: { ...headers, 'If-None-Match': res.headers.get('ETag')! },
      }), env);
      expect(cached.status).toBe(304);
      expect(cached.headers.get('Vary')).toContain('Accept');
      expect(cached.headers.get('Link')).toBe(res.headers.get('Link'));
    }
  });
}

test('preview pages and missing Markdown stay out of the search index', async () => {
  const preview = await worker.fetch(new Request('https://preview.workers.dev/index.md'), env);
  expect(preview.headers.get('X-Robots-Tag')).toBe('noindex');
  for (const path of ['/missing', '/missing.md']) {
    const res = await worker.fetch(new Request(SITE + path, { headers: { Accept: 'text/markdown' } }), env);
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(res.headers.get('Content-Type')).toContain('text/markdown');
  }
});

test('feed compression respects the original client preference before Cloudflare normalization', async () => {
  for (const path of ['/atom.xml', '/feed.json']) {
    for (const value of ['gzip', 'br, gzip', 'gzip;q=0', 'identity', '']) {
      const request = new Request(SITE + path, { headers: { 'Accept-Encoding': 'br, gzip' } });
      Object.assign(request, { cf: { clientAcceptEncoding: value } });
      const response = await worker.fetch(request, env);
      expect(response.headers.get('Content-Encoding')).toBe(value.endsWith('gzip') ? 'gzip' : null);
      expect(response.headers.get('Vary')).toContain('Accept-Encoding');
    }
  }
});
