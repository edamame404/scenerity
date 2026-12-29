// Packs files into one ZIP, in the browser. Photos are already compressed, so they are stored as they are.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b: Uint8Array) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
/** Numbers in the byte order of the format: each pair is a value and its length in bytes. */
function bytes(...pairs: [value: number, size: 2 | 4][]) {
	const v = new DataView(new ArrayBuffer(pairs.reduce((n, p) => n + p[1], 0))); let at = 0;
	for (const [x, n] of pairs) { if (n === 2) v.setUint16(at, x, true); else v.setUint32(at, x, true); at += n; }
	return new Uint8Array(v.buffer);
}

export class Zip {
	size = 0; count = 0;
	#parts: BlobPart[] = []; #list: Uint8Array<ArrayBuffer>[] = []; #names = new Set<string>();
	/** Adds one file. A name that is taken gets a number. The same letters can be written in two ways (й as one sign or as two), and unpacked they are one name, so names are brought to one way. A Mac also takes ß and ss, and large and small letters, for the same. */
	async add(path: string, blob: Blob, when = new Date()) {
		path = path.normalize('NFC'); const alike = (s: string) => s.toLowerCase().toUpperCase(); let name = path; for (let i = 2; this.#names.has(alike(name)); i++) name = path.replace(/(\.[^./]+)?$/, (e) => `-${i}${e}`);
		this.#names.add(alike(name));
		const crc = crc32(new Uint8Array(await blob.arrayBuffer())), id = new TextEncoder().encode(name), n = blob.size;
		const time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, day = Math.max(0, when.getFullYear() - 1980) << 9 | when.getMonth() + 1 << 5 | when.getDate();
		// version 2.0, names in UTF-8, stored without compression
		const same: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [time, 2], [day, 2], [crc, 4], [n, 4], [n, 4], [id.length, 2], [0, 2]], head = bytes([0x04034b50, 4], ...same);
		this.#list.push(bytes([0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [this.size, 4]), id);
		this.#parts.push(head, id, blob); this.size += head.length + id.length + n; this.count++;
	}
	done() {
		const list = this.#list.reduce((n, p) => n + p.length, 0);
		return new Blob([...this.#parts, ...this.#list, bytes([0x06054b50, 4], [0, 2], [0, 2], [this.count, 2], [this.count, 2], [list, 4], [this.size, 4], [0, 2])], { type: 'application/zip' });
	}
}
