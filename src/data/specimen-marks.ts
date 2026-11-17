// Hand-placed specimen marks per photo, as 'u,v;u,v' (0..1 across and down the photo). Key: 'series/file'.
// A photo missing here gets automatic marks. To add some: run the preview, open an album, set View to Specimen marks,
// use "Place marks" on a photo, then "Copy specimen marks" and paste the result into this object.
export const SPECIMEN_MARKS: Record<string, string> = {
	// Low Sun on the Water
	'low-sun-on-the-water/01-catamaran': '0.165,0.402;0.433,0.465;0.513,0.491;0.873,0.503;0.871,0.696;0.219,0.716',
	'low-sun-on-the-water/02-glass-shadow': '0.054,0.643;0.257,0.317;0.549,0.265;0.552,0.926;0.818,0.060',
	'low-sun-on-the-water/03-bench': '0.570,0.562;0.737,0.734;0.739,0.374;0.214,0.125;0.214,0.402',
	'low-sun-on-the-water/04-silhouettes': '0.169,0.835;0.362,0.552;0.502,0.457;0.710,0.428;0.988,0.292;0.504,0.108',
	'low-sun-on-the-water/05-ferry': '0.132,0.048;0.614,0.875;0.899,0.414;0.510,0.436;0.631,0.279',
	'low-sun-on-the-water/06-boat-at-sunset': '0.023,0.778;0.477,0.599;0.816,0.270',
};
