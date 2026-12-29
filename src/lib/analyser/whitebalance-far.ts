// Asks the white balance worker for its steps. The worker starts with the first question, so nothing runs for a visitor who never opens that part.
import { WORK, type AnswerWork, type AskWork, type Work } from './whitebalance-work.ts';

let worker: Worker | null = null, count = 0, broken = false;
/** The open questions: how to answer each, and how to do it here should the worker fail. `pass` turns down a question whose answer nobody waits for any more. */
const open = new Map<number, { good: (answer: unknown) => void; here: () => void; needed: () => boolean; pass: () => void }>();
const take = (id: number) => { const q = open.get(id); open.delete(id); return q; };
/** The worker did not start, for example because the connection is gone. From here on the page does the work itself. */
function stop() { broken = true; worker?.terminate(); worker = null; const left = [...open.values()]; open.clear(); for (const q of left) setTimeout(() => (q.needed() ? q.here() : q.pass())); }       // one at a time, so the page can answer in between

export const far = <K extends keyof Work>(name: K, ...args: Parameters<Work[K]>) => farWhile(() => true, name, ...args);
/** The same for an answer that can become outdated: should the worker fail, the page does the work only while the answer is still `needed`, and otherwise the promise is rejected. */
export function farWhile<K extends keyof Work>(needed: () => boolean, name: K, ...args: Parameters<Work[K]>): Promise<ReturnType<Work[K]>> {
	return new Promise((good, bad) => {
		const here = () => { try { good((WORK[name] as (...a: Parameters<Work[K]>) => ReturnType<Work[K]>)(...args)); } catch (e) { bad(e); } };
		if (broken) return here();
		const id = ++count; open.set(id, { good: good as (answer: unknown) => void, here, needed, pass: () => bad(new Error('passed')) });
		if (!worker) {
			worker = new Worker(new URL('./whitebalance-worker.ts', import.meta.url), { type: 'module' });
			worker.onmessage = ({ data }: MessageEvent<AnswerWork>) => { const q = take(data.id); if ('failed' in data) q?.here(); else q?.good(data.answer); };
			worker.onerror = stop;
		}
		worker.postMessage({ id, name, with: args } satisfies AskWork);       // the pixels are copied on the way there, so they are still here should the worker fail
	});
}
