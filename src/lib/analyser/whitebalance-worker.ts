// Does the slower steps of white balance off the main thread. The pixels come from the page and go back to it; there are no requests here.
import { WORK, type AnswerWork, type AskWork } from './whitebalance-work.ts';

const send = (a: AnswerWork, over: Transferable[] = []) => (self as unknown as Worker).postMessage(a, over);
self.onmessage = ({ data: { id, name, with: args } }: MessageEvent<AskWork>) => {
	try { const answer = (WORK[name] as (...a: unknown[]) => { px?: Uint8ClampedArray<ArrayBuffer> } | null)(...args); send({ id, answer }, answer?.px ? [answer.px.buffer] : []); } catch (e) { send({ id, failed: String(e) }); }
};
