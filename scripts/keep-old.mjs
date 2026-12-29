// node scripts/keep-old.mjs [dist], after a build and before `wrangler deploy`: brings the style and script files of the version that is live now into the build.
// A page that somebody has open, or that a server of Cloudflare still holds, asks for them after the upload. One version back is enough, so only the files that version lists are taken.
import { existsSync, writeFileSync } from 'node:fs';
const dir = `${process.argv[2] ?? 'dist'}/_a/`, live = 'https://scenerity.org/_a/', got = await fetch(live + 'files.txt', { cache: 'no-store' });
if (!got.ok) { console.log('The live site has no list of its files, so nothing was kept'); process.exit(1); }
const want = (await got.text()).split('\n').filter((f) => /^[\w.-]+$/.test(f) && !existsSync(dir + f));
await Promise.all(want.map(async (f) => { const r = await fetch(live + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); writeFileSync(dir + f, new Uint8Array(await r.arrayBuffer())); }));
console.log(want.length, 'older files kept');
