// The address of a picture under /photos, with a mark that changes when the picture does. For the build only (it reads the files).
// A photo keeps its file name when it is replaced, and browsers keep photos for a day: without the mark a visitor who has been here before
// goes on seeing the old photo, and lines are drawn over an older crop.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const KINDS = ['-full.webp', '-tile.webp', '-halftone.webp', '-depth.webp', '-geo.json'], marks = new Map<string, string>();

/** '/photos/malaga/25-giant-lilies-tile.webp' becomes '…-tile.webp?v=1a2b3c4d'. All files of one photo share one mark,
 *  so the photo viewer goes from the small file to the large one, the depth map and the lines by changing only the end of the name. */
export function photoUrl(path: string) {
	if (path.includes('?')) return path;
	const kind = KINDS.find((k) => path.endsWith(k)), base = kind ? path.slice(0, -kind.length) : path;
	let mark = import.meta.env.PROD ? marks.get(base) : undefined;
	if (!mark) {
		const files = (kind ? KINDS.map((k) => base + k) : [path]).map((f) => `public${f}`).filter((f) => existsSync(f));
		if (!files.includes(`public${path}`)) throw new Error(`No picture at public${path}`);
		const sum = createHash('sha1');
		for (const f of files) sum.update(readFileSync(f));
		marks.set(base, (mark = sum.digest('hex').slice(0, 8)));
	}
	return `${path}?v=${mark}`;
}
