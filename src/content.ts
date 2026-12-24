// Loads essays and pages from content/ and renders their Markdown to HTML.
import { Marked, type Tokens } from 'marked';
import footnote from 'marked-footnote';
import { markedSmartypants } from 'marked-smartypants';
import { readdir } from 'node:fs/promises';
import { SITE } from './site';

export type Essay = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string; // YYYY-MM-DD, set in frontmatter when an essay is revised
  tags: string[];
  image?: string; // site-relative path of the essay's own preview image, if it has one
  path: string; // /YYYY/MM/DD/slug
  url: string;
  markdown: string; // body as written
  html: string;
  words: number;
};

export type Page = { name: string; title: string; markdown: string; html: string };

const ROOT = new URL('..', import.meta.url).pathname;

// Heading ids match the ones the old Jekyll site generated, so existing #links keep working.
export const headingId = (text: string) =>
  text
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, '')
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .trim()
    .toLowerCase()
    .replace(/ /g, '-');

// Intrinsic PNG size, read from the file header, so every <img> gets width and height and the page doesn't jump.
async function pngSize(sitePath: string): Promise<[number, number] | null> {
  const file = Bun.file(`${ROOT}public${decodeURIComponent(sitePath)}`);
  if (!(await file.exists())) throw new Error(`Missing image ${sitePath}`);
  const head = new DataView(await file.slice(0, 24).arrayBuffer());
  if (head.getUint32(0) !== 0x89504e47) return null;
  return [head.getUint32(16), head.getUint32(20)];
}

function renderer(imageWidths: Record<string, number>, sizes: Map<string, [number, number] | null>, webp: Map<string, string>) {
  const ids = new Set<string>();
  const md = new Marked({ gfm: true });
  md.use(markedSmartypants());
  md.use(footnote({ prefixId: 'fn:', description: 'Notes' }));
  md.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const base = headingId(inner) || 'section';
        let id = base;
        for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
        ids.add(id);
        const link = inner.includes('<a ') ? inner : `<a href="#${id}">${inner}</a>`;
        return `<h${depth} id="${id}">${link}</h${depth}>\n`;
      },
      image({ href, text }: Tokens.Image) {
        const size = sizes.get(href);
        const name = href.split('/').pop()!;
        let dims = '';
        if (size) {
          const w = Math.min(imageWidths[name] ?? size[0], size[0], 680);
          dims = ` width="${w}" height="${Math.round((size[1] * w) / size[0])}"`;
        }
        const img = `<img src="${escapeAttr(href)}" alt="${escapeAttr(text)}"${dims} loading="lazy" decoding="async">`;
        const source = webp.get(href);
        return source ? `<picture><source type="image/webp" srcset="${escapeAttr(source)}">${img}</picture>` : img;
      },
    },
  });
  return md;
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
export const escapeAttr = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function splitFrontmatter(raw: string, file: string) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  return { data: Bun.YAML.parse(m[1]) as Record<string, any>, body: m[2].trim() + '\n' };
}

const isoDate = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10);

async function render(body: string, imageWidths: Record<string, number> = {}) {
  const sizes = new Map<string, [number, number] | null>();
  const webp = new Map<string, string>();
  for (const [, href] of body.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)\)/g)) {
    sizes.set(href, await pngSize(href));
    const source = href.replace(/\.png$/, '.webp');
    if (source !== href && await Bun.file(`${ROOT}public${decodeURIComponent(source)}`).exists()) webp.set(href, source);
  }
  const html = await renderer(imageWidths, sizes, webp).parse(body);
  return html.replace(/<table>[\s\S]*?<\/table>/g, (table) => {
    const wide = (table.match(/<th[ >]/g)?.length ?? 0) > 3;
    return wide ? `<div class="scroll" tabindex="0" role="region" aria-label="Scrollable table">${table}</div>` : table;
  });
}

export async function loadEssays(): Promise<Essay[]> {
  const dir = `${ROOT}content/essays`;
  const essays: Essay[] = [];
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.md')).sort()) {
    const m = file.match(/^(\d{4})-(\d{2})-(\d{2})-(.+)\.md$/);
    if (!m) throw new Error(`${file}: name must be YYYY-MM-DD-slug.md`);
    const [, y, mo, d, slug] = m;
    const { data, body } = splitFrontmatter(await Bun.file(`${dir}/${file}`).text(), file);
    for (const key of ['title', 'description']) if (!data[key]) throw new Error(`${file}: frontmatter needs ${key}`);
    const path = `/${y}/${mo}/${d}/${slug}`;
    essays.push({
      slug,
      title: String(data.title),
      description: String(data.description),
      date: `${y}-${mo}-${d}`,
      updated: data.updated ? isoDate(data.updated) : undefined,
      tags: data.tags ?? [],
      image: data.image,
      path,
      url: SITE + path,
      markdown: body,
      html: await render(body, data.image_widths ?? {}),
      words: body.replace(/\[\^\d+\]:.*$/gm, '').split(/\s+/).filter((w) => /\w/.test(w)).length,
    });
  }
  return essays.sort((a, b) => b.date.localeCompare(a.date));
}

export async function loadPage(name: string): Promise<Page> {
  const { data, body } = splitFrontmatter(await Bun.file(`${ROOT}content/pages/${name}.md`).text(), name);
  return { name, title: String(data.title), markdown: body, html: await render(body) };
}

// Markdown for agents: relative links and images become absolute so the text stands on its own anywhere.
export const absolutize = (markdown: string) => markdown.replace(/\]\((\/[^)\s]*)/g, `](${SITE}$1`);

// The home page bio is the only description of the site. Its first paragraph, as plain text, is used wherever one is needed:
// search results, link previews, the home share image, structured data and feeds.
export const HOME = await loadPage('index');
export const SITE_DESCRIPTION = HOME.markdown.trim().split(/\n{2,}/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ');
