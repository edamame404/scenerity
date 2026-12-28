## What are colour space and bit depth?

A photo file stores every colour as three numbers: red, green and blue. The colour space says which real colours those numbers stand for. It works like a box of paints: a larger box holds stronger colours.

- sRGB is what the web assumes, and screens, printers and programs widely support it.
- Adobe RGB reaches further, mostly in green. Many cameras offer it beside sRGB.
- Display P3 reaches further in both green and red. It is typical of newer screens with a wide range of colour.

By one measure of size, Display P3 holds about 50 percent more colours than sRGB, and Adobe RGB about 60 percent more.

Bit depth is the number of steps from none of a colour to all of it. With 8 bits there are 256 steps for each of the three colours, with 10 bits 1,024, with 12 bits 4,096 and with 14 bits 16,384. An ordinary JPEG has 8. HEIF files from the Sony A7 IV have 10. [RAW files](handbook:raw-and-jpeg) often have 12 or 14.

## What changes when you change it

**The space.** The same numbers mean different colours in different spaces. A small note inside the file (colour profile) tells a program which space was used. A browser treats a photo without that note as sRGB. When an Adobe RGB photo is read that way, its colours look weaker.

[[flower]]

**The bit depth.** On a smooth sky, too few steps turn a gradual change into stripes (banding). Strong edits pull the steps apart, so stripes can appear in a file that looked smooth before. Grain and noise hide the borders between them.

[[bands]]

## What it costs

- A wider space needs a screen, a printer and programs that understand it. Canon and Nikon suggest Adobe RGB for commercial printing. For normal shooting Canon recommends sRGB, and Nikon names it for general printing and display.
- The camera may leave out the profile. Canon's manual says so about Adobe RGB photos, whose file names begin with "_".
- In 8 bits, a wider space spreads the same 256 steps over a longer distance.
- More bits make larger files. The Sony A7 IV saves RAW with 14 bits, but with 12 in continuous shooting with compressed RAW.
- Changing a finished JPEG to a wider space or to 16 bits brings back no colours or steps that were lost.

In a RAW file the space is still open. It is chosen when the photo is [exported](handbook:export).

## What studies found

[In one experiment, 9 people](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) looked at smooth grey and coloured patterns in a virtual reality headset. The darker the pattern, the more bits it needed before the bands disappeared. For grey in sRGB, the paper's chart shows about 7.7 bits for the brightest pattern and about 9.6 for the darkest.

[In another, 23 people](https://arxiv.org/abs/2102.00079) who knew what banding looks like rated 86 short video clips, all in 8 bits. The ratings covered most of the scale between invisible and unwatchable.

Neither experiment used still photos. No study was found that compared the same photos in sRGB and Adobe RGB.

## Things to try

- Look in your camera's menu for the colour space and see which one is set.
- Export one RAW photo of a strong green or red twice, in sRGB and in Adobe RGB. Open both in a browser, in the phone's gallery and in your editing program.
- Take a photo of a clear evening sky as RAW and JPEG. Raise the contrast a lot in both and look for stripes.
