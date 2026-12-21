// Checks that every URL the old site served still works on a running copy of the new site:
// each one must answer 200 directly, or after exactly one permanent redirect.
// Usage: bun scripts/check-urls.ts [base URL]   (default http://127.0.0.1:8787, from `bun run preview`)
const base = process.argv[2] ?? 'http://127.0.0.1:8787';
const urls = (await Bun.file(new URL('../tests/legacy-urls.txt', import.meta.url)).text()).split('\n').filter(Boolean);

// Old files with no value to readers or search engines, removed on purpose.
const REMOVED = new Set(['/search.js', '/search.json', '/assets/js/search-script.min.js']);

let failures = 0;
for (const path of urls) {
  const first = await fetch(base + path, { redirect: 'manual' });
  let status = first.status;
  let finalPath = path;
  let hops = 0;
  if ([301, 308].includes(status)) {
    hops = 1;
    const location = new URL(first.headers.get('Location')!, base + '/');
    finalPath = location.pathname;
    const second = await fetch(new URL(finalPath, base), { redirect: 'manual' });
    status = second.status;
  } else if (status >= 300 && status < 400) {
    console.log(`FAIL ${path}: temporary redirect ${status}`);
    failures++;
    continue;
  }
  const want = REMOVED.has(path) ? 404 : path === '/404' || path === '/404.html' || path === '/404/' ? 404 : 200;
  const ok = status === want;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${path}${hops ? ` -> ${finalPath}` : ''} (${status})`);
}
console.log(failures ? `\n${failures} of ${urls.length} old URLs failed` : `\nAll ${urls.length} old URLs work`);
process.exit(failures ? 1 : 0);
