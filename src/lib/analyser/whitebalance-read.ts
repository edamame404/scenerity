// What the page may use. Opening a photo works nothing out: every reading starts when the visitor presses a place or a button.
// Looking for two lights by itself is left out on purpose, because it gave too many false alarms (README, section D).
import { automaticCards, between, pressCards, pressGrey, readLight, ready, whereIsTheColour, type Cards, type LeanReading, type LightReading, type Press, type PressRead, type Ready, type Rgb } from './whitebalance.ts';
export { balancePixels, balanceQuick, quickTable, settingsOf, UNCHANGED, type BalanceSettings } from './shared/balance.ts';
export type { Card, Cards, Cost, LeanReading, LightReading, Method, NoReading, Press, PressEmpty, PressNote, PressRead, Range, Rgb, Sliders, Source } from './whitebalance.ts';

export interface Automatic { light: LightReading; where: LeanReading | null; cards: Cards }
export interface WhiteBalance {
	/** The visitor pressed a place. `x` and `y` are shares of the photo, from 0 to 1. */
	press(x: number, y: number): Press;
	/** The photo as opened beside the photo with that place turned grey. */
	cards(pressed: PressRead, strength?: number): Cards;
	/** The visitor pressed two places. */
	compare(a: PressRead, b: PressRead): ReturnType<typeof between>;
	/** The visitor pressed the button for the automatic readings. Null when the photo has no colour or too few usable pixels. */
	automatic(strength?: number): Automatic | null;
}
/** `photo` is a copy with a long side of about 480 px and 3 numbers a pixel. */
export function whiteBalance(photo: Rgb): WhiteBalance {
	let made: Ready | null = null; const R = () => made ??= ready(photo);
	return {
		press: (x, y) => pressGrey(R(), x, y),
		cards: (pressed, strength = 1) => pressCards(photo, pressed, strength),
		compare: between,
		automatic: (strength = 1) => { const light = readLight(R()); return light && { light, where: whereIsTheColour(R()), cards: automaticCards(photo, R(), strength) }; },
	};
}
