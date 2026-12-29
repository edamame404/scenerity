// Static assets do not answer byte-range requests, and Safari will not play a
// video without them. This Worker runs only for /portfolio/video/* (see
// run_worker_first in wrangler.jsonc) and cuts the requested range from the
// asset. A request for a file that does not exist comes here too: its answer must
// not be kept by a browser, or a page opened during an upload stays without its
// style for a year. Every other request is served straight from the assets.

const NOINDEX = 'noindex, nofollow, noarchive';

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const res = await env.ASSETS.fetch(request);
		if (res.status === 404) {
			const headers = new Headers(res.headers);
			headers.set('Cache-Control', 'no-store');
			return new Response(res.body, { status: 404, headers });
		}
		if (!url.pathname.startsWith('/portfolio/video/') || res.status !== 200) return res;

		const headers = new Headers(res.headers);
		headers.set('Accept-Ranges', 'bytes');
		headers.set('X-Robots-Tag', NOINDEX);

		const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') || '').trim());
		if (!m || (m[1] === '' && m[2] === '')) return new Response(res.body, { status: 200, headers });

		const buf = await res.arrayBuffer();
		const size = buf.byteLength;
		let start;
		let end;
		if (m[1] === '') {
			start = Math.max(0, size - Number(m[2]));
			end = size - 1;
		} else {
			start = Number(m[1]);
			end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
		}
		if (start >= size || start > end) {
			headers.set('Content-Range', `bytes */${size}`);
			headers.delete('Content-Length');
			return new Response(null, { status: 416, headers });
		}
		headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
		headers.set('Content-Length', String(end - start + 1));
		return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers });
	},
};
