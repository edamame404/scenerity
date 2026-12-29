// What is where in a photo: sky, water, plants, people, ground, buildings and mountains. The model sorts places of the photo into 150 kinds of things, and its file adds them up into these seven groups. No DOM here.
//
//   thingsIn(photo, net, Tensor)   how sure the model is of each group, on a coarse grid over the photo
//   sureAt(things, x, y, i)        the same for one place of the photo, x and y from 0 to 1, softly between the squares of the grid
//
// It is a guess and it can be wrong: dark green water can count as plants, and a grey wall as sky. So match.ts uses only places the model is sure of, and the page names the groups that were compared.
import type { Rgb } from '../maps.ts';

export const THINGS = ['sky', 'water', 'plants', 'people', 'ground', 'buildings', 'mountains'] as const;
export type Thing = (typeof THINGS)[number];
/** `p` holds one grid of `w` × `h` for each group, one after another. */
export interface Things { w: number; h: number; p: Float32Array }
interface Net { run(feeds: Record<string, unknown>): Promise<Record<string, { data: unknown; dims: readonly number[] }>> }
type MakeTensor = new (type: 'float32', data: Float32Array, dims: number[]) => unknown;

const SHORT = 384, STEP = 32, LONGEST = 1024;       // the short side the model gets, and the step its sizes have to follow; a very long panorama is squeezed

/** The photo in the size of the model, red, green and blue from 0 to 1. Each new pixel is the average of the ones it covers, or a mix of its neighbours where the photo is smaller. */
export function inputOf({ w, h, d }: Rgb): { w: number; h: number; x: Float32Array } {
	const k = SHORT / Math.min(w, h), size = (v: number) => Math.min(LONGEST, Math.ceil(v * k / STEP) * STEP), W = size(w), H = size(h), x = new Float32Array(3 * W * H);
	const steps = (from: number, to: number) => Array.from({ length: to }, (_, i) => { const r = from / to, half = Math.max(1, r), mid = (i + 0.5) * r - 0.5, at: [number, number][] = []; let sum = 0; for (let j = Math.floor(mid - half) + 1; j < mid + half; j++) { const v = 1 - Math.abs(j - mid) / half; if (v > 0) { at.push([Math.min(from - 1, Math.max(0, j)), v]); sum += v; } } return at.map(([j, v]) => [j, v / sum] as const); });
	const across = steps(w, W), down = steps(h, H), mid = new Float32Array(3 * W * h);
	for (let y = 0; y < h; y++) for (let i = 0; i < W; i++) for (const [j, v] of across[i]) for (let c = 0; c < 3; c++) mid[3 * (y * W + i) + c] += v * d[3 * (y * w + j) + c];
	for (let y = 0; y < H; y++) for (const [j, v] of down[y]) for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) x[c * W * H + y * W + i] += v * mid[3 * (j * W + i) + c] / 255;
	return { w: W, h: H, x };
}
export async function thingsIn(photo: Rgb, net: Net, Tensor: MakeTensor): Promise<Things> {
	const { w, h, x } = inputOf(photo), { groups } = await net.run({ photo: new Tensor('float32', x, [1, 3, h, w]) }); return { w: groups.dims[3], h: groups.dims[2], p: Float32Array.from(groups.data as Float32Array) };
}
export function sureAt({ w, h, p }: Things, x: number, y: number, i: number): number {
	const u = Math.min(w - 1, Math.max(0, x * w - 0.5)), v = Math.min(h - 1, Math.max(0, y * h - 0.5)), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, c = Math.min(w - 1, a + 1), e = Math.min(h - 1, b + 1), o = i * w * h;
	return (p[o + b * w + a] * (1 - s) + p[o + b * w + c] * s) * (1 - t) + (p[o + e * w + a] * (1 - s) + p[o + e * w + c] * s) * t;
}
