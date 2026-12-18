import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const base = '/sdk-docs/';
const origin = 'https://langboard.github.io';
const pages = readdirSync('dist', {recursive:true}).filter(path => path.endsWith('index.html'));
assert(pages.length > 0);
let count = 0;
for (const page of pages) {
  const other = page.startsWith('ko/') ? page.slice(3) : 'ko/' + page;
  assert(pages.includes(other), 'Missing translation of ' + page);
  const source = readFileSync('dist/' + page, 'utf8');
  assert.equal((source.match(/<h1\b/g) || []).length, 1, page);
  for (const [, ref] of source.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = new URL(ref, origin + base + page);
    if (url.origin !== origin) continue;
    assert(url.pathname.startsWith(base), page + ' → ' + ref);
    const file = 'dist/' + decodeURIComponent(url.pathname.slice(base.length)) +
      (url.pathname.endsWith('/') ? 'index.html' : '');
    assert(existsSync(file), page + ' → ' + ref);
    if (url.hash && file.endsWith('.html')) {
      const anchor = decodeURIComponent(url.hash.slice(1));
      assert(readFileSync(file,'utf8').includes('id="' + anchor + '"'), page + ' → ' + ref);
    }
    count++;
  }
}
assert(existsSync('dist/pagefind/pagefind.js'));
console.log(pages.length, 'localized pages,', count, 'internal references checked');
