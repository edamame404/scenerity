// Colour maths shared by the editor and the settings explorer: sRGB in and out of linear light, and the change of white balance. No DOM here.
// Sources: IEC 61966-2-1 (sRGB), Bradford adaptation matrix (Lam 1985, as published by Lindbloom), Krystek 1985 (colour of a glowing body in CIE 1960 u, v).
export type M3 = [number, number, number, number, number, number, number, number, number];
export type XYZ = [number, number, number];

export const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const encode = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
/** Linear light of the 256 values an 8-bit file can hold. */
export const LINEAR = Float64Array.from({ length: 256 }, (_, i) => decode(i / 255));

export const mul = (a: M3, b: M3): M3 => [0, 3, 6].flatMap((r) => [0, 1, 2].map((c) => a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6])) as M3;
export const at = (m: M3, [x, y, z]: XYZ): XYZ => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
export function invert([a, b, c, d, e, f, g, h, i]: M3): M3 {
	const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
	return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D) as M3;
}
const TO_XYZ: M3 = [0.4124564, 0.3575761, 0.1804375, 0.2126729, 0.7151522, 0.072175, 0.0193339, 0.119192, 0.9503041].map((v) => v / 1.0000001) as M3, FROM_XYZ = invert(TO_XYZ);
const BRADFORD: M3 = [0.8951, 0.2664, -0.1614, -0.7502, 1.7135, 0.0367, 0.0389, -0.0685, 1.0296], UNBRADFORD = invert(BRADFORD);
/** How much red, green and blue light add to the brightness (luminance). They add up to 1. */
export const [KR, KG, KB] = [TO_XYZ[3], TO_XYZ[4], TO_XYZ[5]];
const WHITE: XYZ = at(TO_XYZ, [1, 1, 1]);

type UV = [u: number, v: number];
const uvOf = ([X, Y, Z]: XYZ): UV => { const s = X + 15 * Y + 3 * Z; return [4 * X / s, 6 * Y / s]; };
const xyzOf = ([u, v]: UV): XYZ => { const s = 2 * u - 8 * v + 4, x = 3 * u / s, y = 2 * v / s; return [x / y, 1, (1 - x - y) / y]; };
const planck = (T: number): UV => [
	(0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T * T) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T * T),
	(0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T * T) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T * T),
];
const T0 = 6504, SPREAD = 0.8, TINT = 0.035, P0 = planck(T0), W0 = uvOf(WHITE);
/** The colour of light the two sliders stand for. At 0 and 0 it is the white of sRGB. Temperature runs along the colours of a glowing body, in equal ratios
 *  (at -100 about 2,900 K, at +100 about 14,500 K, if the photo was balanced for daylight), and Tint runs across them, from magenta light to green light. */
function lightOf(temperature: number, tint: number): UV {
	const T = T0 * Math.exp(SPREAD * temperature / 100), p = planck(T), q = planck(T * 1.001), du = q[0] - p[0], dv = q[1] - p[1], n = Math.hypot(du, dv), k = TINT * tint / 100;
	return [W0[0] + p[0] - P0[0] + k * dv / n, W0[1] + p[1] - P0[1] - k * du / n];
}
/** Turns light of that colour into neutral light, as a matrix on linear red, green and blue. It is scaled so that white keeps its
 *  brightness: parts that are fully white stay white and do not take on a colour that was never recorded there. */
function neutralise(light: UV): M3 {
	const from = at(BRADFORD, xyzOf(light)), to = at(BRADFORD, WHITE), scale: M3 = [to[0] / from[0], 0, 0, 0, to[1] / from[1], 0, 0, 0, to[2] / from[2]];
	const m = mul(FROM_XYZ, mul(UNBRADFORD, mul(scale, mul(BRADFORD, TO_XYZ)))), w = at(m, [1, 1, 1]), Y = KR * w[0] + KG * w[1] + KB * w[2];
	return m.map((v) => v / Y) as M3;
}
export const balance = (temperature: number, tint: number) => neutralise(lightOf(temperature, tint));

/** The two slider places that make this linear colour grey, or the closest ones the sliders reach (`reached` is false then). */
export function balanceFor(rgb: XYZ): { temperature: number; tint: number; reached: boolean } {
	const goal = uvOf(at(TO_XYZ, rgb)), tenth = (v: number) => Math.round(Math.max(-100, Math.min(100, v)) * 10) / 10 || 0;
	let t = 0, n = 0;
	for (let i = 0; i < 40; i++) {
		const p = lightOf(t, n), a = lightOf(t + 0.01, n), b = lightOf(t, n + 0.01), e = [goal[0] - p[0], goal[1] - p[1]];
		const J = [(a[0] - p[0]) / 0.01, (b[0] - p[0]) / 0.01, (a[1] - p[1]) / 0.01, (b[1] - p[1]) / 0.01], D = J[0] * J[3] - J[1] * J[2];
		// short steps and a limit on the light, because the formula for a glowing body holds only up to 15,000 K
		const dt = (J[3] * e[0] - J[1] * e[1]) / D, dn = (J[0] * e[1] - J[2] * e[0]) / D, cap = Math.min(1, 40 / Math.max(Math.abs(dt), Math.abs(dn), 1e-9));
		t = Math.max(-104, Math.min(104, t + dt * cap)); n = Math.max(-400, Math.min(400, n + dn * cap));
	}
	const p = lightOf(t, n), hit = Math.hypot(p[0] - goal[0], p[1] - goal[1]) < 1e-5;
	return { temperature: tenth(t), tint: tenth(n), reached: hit && Math.abs(t) <= 100 && Math.abs(n) <= 100 };
}
