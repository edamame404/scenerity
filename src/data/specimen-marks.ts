// Hand-placed specimen marks per photo, as 'u,v;u,v' (0..1 across and down the photo). Key: 'series/file'.
// A photo missing here gets automatic marks. To add some: run the preview, open an album, set View to Specimen marks,
// use "Place marks" on a photo, then "Copy specimen marks" and paste the result into this object.
export const SPECIMEN_MARKS: Record<string, string> = {
	// Low Sun on the Water
	'low-sun-on-the-water/01-catamaran': '0.851,0.394;0.260,0.376;0.260,0.765;0.854,0.761',
	'low-sun-on-the-water/02-glass-shadow': '0.054,0.643;0.257,0.317;0.549,0.265;0.552,0.926;0.818,0.060',
	'low-sun-on-the-water/03-bench': '0.510,0.024;0.513,0.641;0.015,0.990',
	'low-sun-on-the-water/04-silhouettes': '0.087,0.940;0.358,0.613;0.531,0.528;0.716,0.412;0.976,0.322',
	'low-sun-on-the-water/05-ferry': '0.121,0.045;0.121,0.886;0.526,0.443;0.932,0.440;0.603,0.875',
	'low-sun-on-the-water/06-boat-at-sunset': '0.023,0.778;0.477,0.599;0.816,0.270',
};
