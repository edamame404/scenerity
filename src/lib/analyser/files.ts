// The photos the visitor chooses or drops, one by one or as a whole folder. Only their names are read here; a photo is opened when the visitor goes to it.
export interface Found { file: File; path: string }
const PHOTO = /\.(jpe?g|jfif|png|webp|avif|heic|heif|bmp|gif|tiff?)$/i, HIDDEN = /(^|\/)(\.|__MACOSX(\/|$))/;

export const chosen = (files: Iterable<File>): Found[] => [...files].map((file) => ({ file, path: file.webkitRelativePath || file.name }));

/** The folder a file lies in, with its closing slash; empty for a file on its own. */
export const folderOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);
const count = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });
/** A photo can also come without an ending in its name. Then the first bytes of the file tell. */
async function isPhoto(file: File) {
	if (file.type.startsWith('image/')) return true;
	const b = new Uint8Array(await file.slice(0, 12).arrayBuffer().catch(() => new ArrayBuffer(0))), at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
	return (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || at(1, 'PNG') || (at(0, 'RIFF') && at(8, 'WEBP')) || at(0, 'GIF8') || (at(4, 'ftyp') && ['avif', 'heic', 'heix', 'mif1'].some((k) => at(8, k)));
}
/** Keeps the photos and says which other files there were. A folder comes before the folders inside it, and names stand in the order a person would count them (IMG_2 before IMG_10). */
export async function photosOf(found: Found[]): Promise<{ photos: Found[]; others: string[] }> {
	const photos: Found[] = [], others: string[] = [];
	for (const f of found) if (!HIDDEN.test(f.path)) { if (PHOTO.test(f.path) || (!/\.[^./]+$/.test(f.path) && await isPhoto(f.file))) photos.push(f); else others.push(`${f.path}|${f.file.size}`); }
	return { photos: photos.sort((a, b) => count(folderOf(a.path), folderOf(b.path)) || count(a.path, b.path)), others };
}

/** What was dropped on the page. Folders are read to the bottom. The list of dropped things is only there during the event, so it is copied before the first wait. */
export async function dropped(d: DataTransfer): Promise<Found[]> {
	const plain = [...d.files], tops = [...d.items].map((i) => (i.kind === 'file' ? i.webkitGetAsEntry?.() ?? null : null)), out: Found[] = [];
	if (!tops.some((e) => e?.isDirectory)) return chosen(plain);
	const walk = async (e: FileSystemEntry): Promise<void> => {
		if (HIDDEN.test(e.name)) return;
		if (e.isFile) { out.push({ file: await new Promise<File>((ok, no) => (e as FileSystemFileEntry).file(ok, no)), path: e.fullPath.replace(/^\//, '') }); return; }
		const r = (e as FileSystemDirectoryEntry).createReader();
		for (;;) { const some = await new Promise<FileSystemEntry[]>((ok, no) => r.readEntries(ok, no)); if (!some.length) return; for (const x of some) await walk(x).catch(() => {}); }       // it hands them over a hundred at a time
	};
	for (const e of tops) if (e) await walk(e).catch(() => {});
	return out;
}
