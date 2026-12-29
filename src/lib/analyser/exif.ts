// Shutter, ISO and focal length from a photo file, nothing else (no place, no date, no names).
export interface Exif { shutter: number | null; iso: number | null; focal: number | null; focal35: number | null }

/** `buf` is the start of the file; camera data sits in the first few hundred kilobytes. */
export function readExif(buf: ArrayBuffer): Exif {
	const none: Exif = { shutter: null, iso: null, focal: null, focal35: null }, b = new Uint8Array(buf), v = new DataView(buf);
	try {
		// "Exif", two zero bytes, then a TIFF block that starts with its byte order
		let at = -1;
		for (let i = 0; i < b.length - 14 && at < 0; i++)
			if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && !b[i + 4] && !b[i + 5] && ((b[i + 6] === 0x49 && b[i + 7] === 0x49) || (b[i + 6] === 0x4d && b[i + 7] === 0x4d))) at = i + 6;
		if (at < 0) return none;
		const le = b[at] === 0x49, u16 = (o: number) => v.getUint16(at + o, le), u32 = (o: number) => v.getUint32(at + o, le);
		const tags = (dir: number) => {
			const out = new Map<number, number>();
			for (let i = 0; i < u16(dir); i++) {
				const e = dir + 2 + i * 12, type = u16(e + 2);
				if (type === 3) out.set(u16(e), u16(u32(e + 4) > 2 ? u32(e + 8) : e + 8));
				else if (type === 4) out.set(u16(e), u32(e + 8));
				else if (type === 5) { const o = u32(e + 8); if (at + o + 8 <= b.length && u32(o + 4)) out.set(u16(e), u32(o) / u32(o + 4)); }
			}
			return out;
		};
		const sub = tags(u32(4)).get(0x8769); if (!sub) return none;
		const t = tags(sub), get = (k: number) => t.get(k) || null;
		return { shutter: get(0x829a), iso: get(0x8827), focal: get(0x920a), focal35: get(0xa405) };
	} catch { return none; }       // a cut or damaged block: the photo is analysed without camera data
}
