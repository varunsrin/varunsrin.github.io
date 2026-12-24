// Runs in front of the static files on Cloudflare. It does three things:
// 1. Sends every old or variant URL to its one canonical address with a single permanent (301) redirect.
// 2. Serves the Markdown copy of a page to clients that ask for text/markdown (AI agents and tools).
// 3. Adds headers that point crawlers from each page to its Markdown copy and back.

interface Env {
  ASSETS: { fetch(input: Request | URL | string, init?: RequestInit): Promise<Response> };
}

import { CANONICAL_HOST, canonicalPath, wantsMarkdown } from './routing';

const isPage = (path: string) => !/\.[a-z0-9]+$/i.test(path);
const markdownPath = (path: string) => (path === '/' ? '/index.md' : `${path}.md`);

function redirect(url: URL) {
  return new Response(null, { status: 301, headers: { Location: url.toString(), 'Cache-Control': 'public, max-age=86400' } });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // One host, one scheme. (The workers.dev preview host is left alone.)
    // cf-visitor tells us the scheme the visitor actually used (local dev sees plain http everywhere).
    const plainHttp = (request.headers.get('cf-visitor') ?? '').includes('"http"');
    if (url.hostname === 'varunsrinivasan.com' || (url.hostname === CANONICAL_HOST && plainHttp)) {
      url.hostname = CANONICAL_HOST;
      url.protocol = 'https:';
      url.pathname = canonicalPath(url.pathname) ?? url.pathname;
      return redirect(url);
    }

    const canonical = canonicalPath(url.pathname);
    if (canonical !== null) {
      url.pathname = canonical;
      return redirect(url);
    }

    const path = url.pathname;
    // Copies of the site on other hosts (the workers.dev preview) stay out of search indexes.
    const offHost = url.hostname !== CANONICAL_HOST && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1';
    const keepOffIndex = (res: Response) => {
      if (!offHost) return res;
      const out = new Response(res.body, res);
      out.headers.set('X-Robots-Tag', 'noindex');
      return out;
    };
    if (path === '/404') {
      const page = await env.ASSETS.fetch(new URL('/404.html', url));
      return new Response(page.body, { status: 404, headers: page.headers });
    }
    // Reuse the original method and validators, including on negotiated Markdown.
    // In particular, a 304 is a successful revalidation and must never fall through to HTML.
    const direct = path.endsWith('.md');
    const negotiate = isPage(path) && wantsMarkdown(request.headers.get('Accept'));
    if (direct || negotiate) {
      const target = new URL(url);
      if (negotiate) target.pathname = markdownPath(path);
      const md = await env.ASSETS.fetch(new Request(target, request));
      const page = direct ? (path === '/index.md' ? '/' : path.slice(0, -3)) : path;
      if (md.ok || md.status === 304) return keepOffIndex(pageResponse(md, page, true));
      if (md.status !== 404) return keepOffIndex(md);
      return new Response(request.method === 'HEAD' ? null : '# Page not found\n\n[Site index](' + origin + '/llms.txt)\n', {
        status: 404,
        headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'X-Robots-Tag': 'noindex', Vary: 'Accept' },
      });
    }

    const res = keepOffIndex(await env.ASSETS.fetch(request));
    if (path === '/feed.json' || path === '/atom.xml') {
      // Cloudflare did not compress these two feed MIME types by default.
      const out = new Response(res.body, res);
      out.headers.append('Vary', 'Accept-Encoding');
      out.headers.set('Access-Control-Allow-Origin', '*');
      // The edge rewrites Accept-Encoding. Respect the visitor's original value.
      const cf = (request as Request & { cf?: { clientAcceptEncoding?: string } }).cf;
      const encodings = cf?.clientAcceptEncoding ?? request.headers.get('Accept-Encoding') ?? '';
      if (res.status === 200 && !res.headers.has('Content-Encoding') && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(encodings)) {
        // Workers encodes the response stream automatically when Content-Encoding is set.
        out.headers.delete('Content-Length');
        out.headers.set('Content-Encoding', 'gzip');
        const etag = res.headers.get('ETag');
        if (etag?.startsWith('"')) out.headers.set('ETag', `W/${etag}`);
      }
      return out;
    }
    if (isPage(path) && (res.ok || res.status === 304)) return pageResponse(res, path, false);
    return res;
  },
};

const origin = `https://${CANONICAL_HOST}`;

function pageResponse(res: Response, path: string, markdown: boolean) {
  const out = new Response(res.body, res);
  out.headers.append('Vary', 'Accept');
  out.headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
  out.headers.append('Link', `<${origin}/llms.txt>; rel="index"; type="text/plain"`);
  if (markdown) {
    out.headers.set('Content-Type', 'text/markdown; charset=utf-8');
    out.headers.append('Link', `<${origin}${path}>; rel="canonical"`);
    out.headers.set('Access-Control-Allow-Origin', '*');
    out.headers.set('Access-Control-Expose-Headers', 'Link, ETag');
  } else {
    out.headers.append('Link', `<${origin}${markdownPath(path)}>; rel="alternate"; type="text/markdown"`);
  }
  return out;
}
