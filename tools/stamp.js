// Writes a fingerprint of the game files into sw.js, so devices notice a new version.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const pattern = /const VERSION = '[^']*'/;

export const files = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');

export function fingerprint() {
  const h = createHash('sha256').update(sw.replace(pattern, ''));
  for (const f of files) h.update(f).update(readFileSync(new URL(f, root)));
  return h.digest('hex').slice(0, 10);
}
export const current = () => sw.match(pattern)[0].slice(17, -1);

if (process.argv.includes('--write')) {
  writeFileSync(new URL('sw.js', root), sw.replace(pattern, `const VERSION = '${fingerprint()}'`));
  console.log('Version', fingerprint());
}
