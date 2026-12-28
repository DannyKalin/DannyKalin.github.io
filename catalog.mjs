import { readFileSync, writeFileSync } from 'node:fs';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const entries = Array.from(css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm), ([, name, value]) => [name, value]);
const names = new Set(entries.map(([name]) => name));
if (names.size !== entries.length) throw Error('Duplicate token');
for (const file of ['tokens.css', 'components.css', 'preview.css']) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8');
  for (const [, token] of source.matchAll(/var\((--[\w-]+)/g)) {
    if (!names.has(token)) throw Error('Missing token ' + token);
  }
}
writeFileSync(new URL('./catalog.js', import.meta.url), 'const catalog = ' + JSON.stringify(entries, null, 2) + ';\n');
console.log(entries.length, 'tokens');
