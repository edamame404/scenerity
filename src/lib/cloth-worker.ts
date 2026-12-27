// The home page curtain's cloth physics (components/CurtainCloth.astro), run off the main thread: one worker per curtain.
// The page sends { type: 'build', aspect, side, reduce } when it starts or resizes and { type: 'pause', on } when the tab
// is hidden; the worker hangs the cloth, lets it settle, then posts the thread positions (a Float32Array) after every step.
// With the physics here the page keeps scrolling and drawing at full speed even when a step is slow (battery, older laptops).
const W = 56, H = 56;                 // threads across and down
const N = W * H;
const P = { wind: 1, gust: 1, gather: 0.42 };
const FOV = 30, CAM_Z = 11;           // the page's camera, for the size of the view

const pos = new Float32Array(N * 3), prev = new Float32Array(N * 3), acc = new Float32Array(N * 3);
const pinned = new Uint8Array(N);
let CA = new Int32Array(0), CB = new Int32Array(0), CR = new Float32Array(0), CWt = new Float32Array(0), NC = 0;
let Wc = 2.8, Hc = 4.4, side = 1;

function build(aspect: number) {
	const halfH = Math.tan((FOV * Math.PI) / 360) * CAM_Z, halfW = halfH * aspect;
	const narrow = aspect < 1;
	Wc = narrow ? 4.6 : 8.6; Hc = halfH * 2 + 0.55;
	const g = P.gather, gs = (Wc * g) / (W - 1), dx = Wc / (W - 1), dy = Hc / (H - 1);
	const rodRight = halfW + (narrow ? 0.5 : 0.9), rodLeft = rodRight - Wc * g, rodY = halfH + 0.6;   // the rod and the gathered top stay above the screen
	const pleatCols = 5, lam = pleatCols * gs, amp = lam * 0.29;
	for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
		const k = (j * W + i) * 3;
		pos[k] = side * (rodLeft + i * gs); pos[k + 1] = rodY - j * dy * 0.985;
		pos[k + 2] = amp * Math.sin((i / pleatCols) * Math.PI * 2) * (0.35 + 0.65 * Math.min(1, j / 6)) + (Math.random() - 0.5) * 0.01;
		prev[k] = pos[k]; prev[k + 1] = pos[k + 1]; prev[k + 2] = pos[k + 2];
		pinned[j * W + i] = j === 0 ? 1 : 0;
	}
	const la: number[] = [], lb: number[] = [], lr: number[] = [], lw: number[] = [];
	const add = (a: number, b: number, wgt: number) => {
		const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
		la.push(a); lb.push(b); lr.push(Math.hypot((ax - bx) * dx, (ay - by) * dy)); lw.push(wgt);
	};
	for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
		const a = j * W + i;
		if (i + 1 < W) add(a, a + 1, 1);
		if (j + 1 < H) add(a, a + W, 1);
		if (i + 1 < W && j + 1 < H) { add(a, a + W + 1, 0.6); add(a + 1, a + W, 0.6); }
		if (i + 2 < W) add(a, a + 2, 0.09);
		if (j + 2 < H) add(a, a + 2 * W, 0.09);
	}
	CA = Int32Array.from(la); CB = Int32Array.from(lb); CR = Float32Array.from(lr); CWt = Float32Array.from(lw); NC = la.length;
}

// wind: smooth turbulence that drifts across the cloth from the right, on a coarse grid
let gust = 0, nextGust = 1, clock = 0, wob = 0;
const GX = 18, GY = 14;
const wGrid = new Float32Array(GX * GY * 3);
function stepWind(dt: number) {
	nextGust -= dt;
	if (nextGust <= 0) { gust = Math.min(1, gust + 0.18 + Math.random() * 0.3); nextGust = 1.2 + Math.random() * Math.random() * 8; }
	gust *= Math.exp(-dt * 0.22);
	wob += dt;
}
const h2 = (ix: number, iy: number) => { let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const vn2 = (x: number, y: number) => {
	const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
	const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
	const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
	return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
};
function fillWind(t: number) {
	const flutter = 0.5 * Math.sin(wob * 0.8) + 0.3 * Math.sin(wob * 1.7 + 1.3) + 0.2 * Math.sin(wob * 0.4);
	const az = 0.28 * Math.sin(wob * 0.29) + 0.16 * Math.sin(wob * 0.71 + 2.0);
	const ca = Math.cos(az), sa = Math.sin(az);
	for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
		const u = (gx / (GX - 1)) * Wc, v = (gy / (GY - 1)) * Hc;
		const a = vn2(u * 0.42 + t * 0.8, v * 0.36 + t * 0.12);
		const b = vn2(u * 0.95 + t * 1.4 + 17, v * 0.75 - t * 0.2);
		const c = vn2(u * 2.0 + t * 2.2 + 40, v * 1.5 + t * 0.3);
		const local = Math.max(0.05, 0.3 + 0.7 * a + 0.34 * (b - 0.5) + 0.12 * (c - 0.5));
		const lvl = P.wind * (0.36 + 0.14 * flutter + 0.8 * P.gust * gust * (0.65 + 0.7 * a));
		const m = lvl * local * 1.5, o = (gy * GX + gx) * 3;
		wGrid[o] = -side * m * ca; wGrid[o + 1] = 0.1 * m * (b - 0.45); wGrid[o + 2] = m * (0.55 * ca + 0.5 * sa);
	}
}
const wq = [0, 0, 0];
function windAtLattice(i: number, j: number) {
	const fx = (i / (W - 1)) * (GX - 1), fy = (j / (H - 1)) * (GY - 1);
	const x0 = Math.min(GX - 2, Math.floor(fx)), y0 = Math.min(GY - 2, Math.floor(fy)), tx = fx - x0, ty = fy - y0;
	const o00 = (y0 * GX + x0) * 3, o10 = o00 + 3, o01 = o00 + GX * 3, o11 = o01 + 3;
	for (let c = 0; c < 3; c++) wq[c] = (wGrid[o00 + c] * (1 - tx) + wGrid[o10 + c] * tx) * (1 - ty) + (wGrid[o01 + c] * (1 - tx) + wGrid[o11 + c] * tx) * ty;
}

function triForce(p0: number, p1: number, p2: number, idt: number, K: number) {
	const ux = pos[p1] - pos[p0], uy = pos[p1 + 1] - pos[p0 + 1], uz = pos[p1 + 2] - pos[p0 + 2];
	const vx = pos[p2] - pos[p0], vy = pos[p2 + 1] - pos[p0 + 1], vz = pos[p2 + 2] - pos[p0 + 2];
	let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
	const ar = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9; const ia = 1 / ar; nx *= ia; ny *= ia; nz *= ia;
	const vxm = ((pos[p0] - prev[p0]) + (pos[p1] - prev[p1]) + (pos[p2] - prev[p2])) * idt / 3;
	const vym = ((pos[p0 + 1] - prev[p0 + 1]) + (pos[p1 + 1] - prev[p1 + 1]) + (pos[p2 + 1] - prev[p2 + 1])) * idt / 3;
	const vzm = ((pos[p0 + 2] - prev[p0 + 2]) + (pos[p1 + 2] - prev[p1 + 2]) + (pos[p2 + 2] - prev[p2 + 2])) * idt / 3;
	const rel = (wq[0] - vxm) * nx + (wq[1] - vym) * ny + (wq[2] - vzm) * nz;
	const f = K * rel * ar * 0.5 / 3;
	const fx = nx * f, fy = ny * f, fz = nz * f;
	acc[p0] += fx; acc[p0 + 1] += fy; acc[p0 + 2] += fz;
	acc[p1] += fx; acc[p1 + 1] += fy; acc[p1 + 2] += fz;
	acc[p2] += fx; acc[p2 + 1] += fy; acc[p2 + 2] += fz;
}

function physics(dt: number) {
	fillWind(clock);
	for (let k = 0; k < N * 3; k += 3) { acc[k] = 0; acc[k + 1] = -3.6; acc[k + 2] = 0; }
	const K = 270, idt = 1 / dt;
	for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
		windAtLattice(i + 0.5, j + 0.5);
		const a = (j * W + i) * 3, b = a + 3, c = a + W * 3, d = c + 3;
		triForce(a, b, c, idt, K);
		triForce(b, d, c, idt, K);
	}
	const damp = 0.9945, dt2 = dt * dt;
	for (let n = 0; n < N; n++) {
		if (pinned[n]) continue;
		const k = n * 3;
		for (let c = 0; c < 3; c++) {
			const v = (pos[k + c] - prev[k + c]) * damp;
			prev[k + c] = pos[k + c];
			pos[k + c] += v + acc[k + c] * dt2;
		}
	}
	for (let it = 0; it < 8; it++) {
		for (let c = 0; c < NC; c++) {
			const a = CA[c], b = CB[c];
			const ia = a * 3, ib = b * 3;
			const dx = pos[ib] - pos[ia], dy = pos[ib + 1] - pos[ia + 1], dz = pos[ib + 2] - pos[ia + 2];
			const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
			const wa = pinned[a] ? 0 : 1, wb = pinned[b] ? 0 : 1, ws = wa + wb;
			if (!ws) continue;
			const diff = ((dist - CR[c]) / dist) * CWt[c] / ws;
			pos[ia] += dx * diff * wa; pos[ia + 1] += dy * diff * wa; pos[ia + 2] += dz * diff * wa;
			pos[ib] -= dx * diff * wb; pos[ib + 1] -= dy * diff * wb; pos[ib + 2] -= dz * diff * wb;
		}
	}
}

const post = () => { const out = new Float32Array(pos); (self as unknown as Worker).postMessage(out, [out.buffer]); };

let paused = false, still = false, built = false, last = 0, accT = 0, timer = 0;
const STEP = 1 / 72;
function tick() {
	timer = self.setTimeout(tick, 6);
	const now = performance.now();
	const dt = Math.min(0.05, (now - last) / 1000); last = now;
	if (paused || still || !built) return;
	accT += dt;
	let n = 0;
	while (accT >= STEP && n++ < 2) { clock += STEP; stepWind(STEP); physics(STEP); accT -= STEP; }
	if (accT > STEP * 2) accT = 0;   // too slow to keep up: let the cloth move a little slower, never fast-forward later
	if (n) post();
}

self.onmessage = (e: MessageEvent) => {
	const m = e.data;
	if (m.type === 'pause') { paused = !!m.on; last = performance.now(); accT = 0; return; }
	if (m.type === 'build') {
		side = m.side; still = !!m.reduce;
		build(m.aspect);
		for (let s = 0; s < 60; s++) { clock += 0.014; physics(0.014); }   // let it hang and settle before it is first shown
		built = true; last = performance.now(); accT = 0;
		post();
		if (!timer) tick();
	}
};
