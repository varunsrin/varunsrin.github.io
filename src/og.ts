// Share images (1200×630 PNG) for link previews on X, Farcaster, Slack and in AI answers.
import { Resvg } from '@resvg/resvg-js';
import { escapeHtml } from './content';
import { INK, SITE_NAME, THEME } from './site';

const FONTS = ['SourceSerif4-Bold.ttf', 'SourceSerif4-Regular.ttf'].map((f) => new URL(`og-fonts/${f}`, import.meta.url).pathname);

// Rough advance widths for Source Serif 4 Bold, in ems. Good enough to wrap a title.
const charWidth = (c: string) => (c === ' ' ? 0.24 : /[A-Z]/.test(c) ? 0.68 : /[mwMW]/.test(c) ? 0.8 : /[.,:;'’!|il]/.test(c) ? 0.3 : 0.52);
const textWidth = (s: string, size: number) => [...s].reduce((w, c) => w + charWidth(c), 0) * size;

function wrap(text: string, size: number, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

export function ogImage(title: string, kicker: string) {
  let size = 92;
  let lines = wrap(title, size, 1040);
  while (lines.length > 3 && size > 56) lines = wrap(title, (size -= 6), 1040);
  const lineHeight = size * 1.08;
  const top = 330 - ((lines.length - 1) * lineHeight) / 2;
  return card(`<text x="80" y="104" font-family="Source Serif 4" font-weight="700" font-size="34" fill="${INK}">${SITE_NAME}</text>
<text font-family="Source Serif 4" font-weight="700" font-size="${size}" letter-spacing="-1.5" fill="${INK}">${tspans(lines, top, lineHeight)}</text>
<text x="80" y="570" font-family="Source Serif 4" font-size="28" fill="${INK}">${escapeHtml(kicker)}</text>`);
}

// The home page's image: the name, then the bio in smaller text.
export function homeOgImage(bio: string) {
  let size = 46;
  let lines = wrap(bio, size, 1040);
  while (lines.length > 4 && size > 28) lines = wrap(bio, (size -= 2), 1040);
  return card(`<text x="80" y="170" font-family="Source Serif 4" font-weight="700" font-size="92" letter-spacing="-1.5" fill="${INK}">${SITE_NAME}</text>
<text font-family="Source Serif 4" font-size="${size}" fill="${INK}">${tspans(lines, 262, size * 1.35)}</text>`);
}

const tspans = (lines: string[], top: number, lineHeight: number) =>
  lines.map((l, i) => `<tspan x="80" y="${top + i * lineHeight}">${escapeHtml(l)}</tspan>`).join('');

// Off-white background, with a rule and the domain at the bottom.
function card(content: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${THEME}"/>
${content}
<rect x="80" y="520" width="1040" height="3" fill="${INK}"/>
<text x="1120" y="570" text-anchor="end" font-family="Source Serif 4" font-size="28" fill="${INK}">varunsrinivasan.com</text>
</svg>`;
  return new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Source Serif 4' } }).render().asPng();
}

// A square icon for home screens: the initials in charcoal on off-white.
export function touchIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="${THEME}"/><text x="90" y="122" text-anchor="middle" font-family="Source Serif 4" font-weight="700" font-size="96" letter-spacing="-4" fill="${INK}">VS</text></svg>`;
  return new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Source Serif 4' } }).render().asPng();
}
