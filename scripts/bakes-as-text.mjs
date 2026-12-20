/**
 * Copies the baked players in dist/bakes as base64 text files beside the
 * binary ones (dario.bin → dario.txt), for hosts that serve text but not
 * binary files. The game tries the .bin first, then the .txt, then sculpts.
 *
 *     npm run build && node scripts/bakes-as-text.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../dist/bakes/', import.meta.url);
for (const f of readdirSync(dir).filter((n) => n.endsWith('.bin'))) {
  writeFileSync(new URL(f.replace(/\.bin$/, '.txt'), dir), readFileSync(new URL(f, dir)).toString('base64'));
  console.log(f.replace(/\.bin$/, '.txt'));
}
