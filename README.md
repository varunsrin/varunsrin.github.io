# varunsrinivasan.com

A small static site built by one Bun script and served by Cloudflare Workers. The build ships no client-side JavaScript and uses no framework. Cloudflare can add analytics at the edge.

## Writing an essay

Add `content/essays/YYYY-MM-DD-slug.md`:

```markdown
---
title: The Title
description: One sentence on what the essay argues. Used by search engines, link previews and agents.
tags: [crypto, security]
---

Body in Markdown. Footnotes[^1] work.

![Describe what the image shows, including any numbers in it](/assets/posts/YYYY-MM-DD-slug/diagram.png)

[^1]: Like this.
```

- The URL is `/YYYY/MM/DD/slug`. Never change it once published.
- Put images in `public/assets/posts/YYYY-MM-DD-slug/`. Use descriptive alt text for diagrams. Prefer Markdown tables for numerical data so it is searchable and selectable.
- To show an image smaller than its file, add `image_widths: { diagram.png: 400 }` to the frontmatter.
- When you revise an essay, add `updated: YYYY-MM-DD`.

## Editing readings and the bookshelf

Edit `content/pages/readings.md` and `content/pages/bookshelf.md`. Each `## Heading` starts a group. On the bookshelf, groups whose heading ends in "Fiction" go in the right column and the rest go in the left.

Push to `master` and Cloudflare builds and deploys it.

## Commands

```sh
bun install
bun run build     # builds dist/ (about 0.3 s)
bun run test      # builds, then checks every page for search and agent basics
bun run preview   # builds and serves the real Cloudflare setup at http://127.0.0.1:8787
bun scripts/check-urls.ts            # with preview running: every old URL still works
bun scripts/check-urls.ts https://www.varunsrinivasan.com   # same check against production
```

## What the build makes

| Output | For |
| --- | --- |
| `/YYYY/MM/DD/slug` | The essay page: one H1, byline, dates, structured data |
| `/YYYY/MM/DD/slug.md` | The same essay as Markdown, for agents. Also served at the page URL to `Accept: text/markdown` |
| `/llms.txt`, `/llms-full.txt` | Index of the site for language models, and every essay in one file. Built from the same content as the pages, so there is no separate text to maintain |
| `/atom.xml`, `/feed.json` | Full-text feeds (old entry IDs kept, so subscribers see no repeats) |
| `/sitemap.xml`, `/robots.txt` | Search engines. robots.txt allows every crawler, including AI training |
| `/og/...png` | A 1200×630 share image per page |

## Layout

```
content/essays/   essays (Markdown)
content/pages/    home, readings, bookshelf
public/           files copied as-is: images, fonts, favicon, _headers
src/build.ts      the build
src/content.ts    loads and renders Markdown
src/templates.ts  HTML for each page type
src/og.ts         share images
src/*.css         shared styles plus only the relevant page styles, inlined at build time
worker/           redirects and Markdown for agents, in front of the static files
tests/            build checks, routing tests, and the list of every URL the old site served
```

## Performance and agent access

The build uses checked-in fonts and images. There is no new dependency for building or deploying. The Worker allows a five-minute browser cache for HTML and Markdown, varies the response by Accept, and preserves conditional requests. The homepage Markdown lives at `/index.md`. Article and list headings link directly to their sections.

After changing a diagram, regenerate the smaller WebP copies with `python3 scripts/optimize-assets.py`. The optional maintenance script uses `cwebp` from libwebp and Python packages `fonttools` and `brotli`. It also recreates the site's fonts from the original OFL fonts in `node_modules`, so run `bun install` first. They are fixed at optical size 20 to match the design mockups; the smaller default sizes look wider and heavier. Bump the version in the script and CSS if the font bytes change, since browsers cache these URLs for a year. The full fonts cover less common Latin characters. Original PNG URLs stay available to older browsers, Markdown readers and inbound links.

## Deploying

Cloudflare Workers Builds, connected to this repository: build command `bun run build`, deploy command `npx wrangler deploy`. The `routes` block in `wrangler.jsonc` attaches the Worker to `www.varunsrinivasan.com` and `varunsrinivasan.com`; the bare domain redirects to www. Both hostnames need a DNS record in Cloudflare that is set to Proxied; where the record points doesn't matter, because the Worker answers every request.
