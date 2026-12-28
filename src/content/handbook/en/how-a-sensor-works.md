## How does a camera sensor work?

A camera sensor is a chip behind the lens. Its surface is a grid of tiny light detectors (photodiodes). While the photo is being taken, each detector gathers electric charge, and more light gives more charge. The charge is turned into a voltage, which is made stronger, and the camera writes the result down as numbers. The Fujifilm X-T3 has about 26 million of these points (pixels).

A detector only says how much light arrived. It does not know whether the light was red or green.

[[grey]]

## Where does the colour come from?

**A filter over every point.** Each detector sits under a tiny filter that lets through mostly red, green or blue light. The most common arrangement is the Bayer pattern. It repeats a square of four: two green filters, one red and one blue. Green gets two because our eyes are most sensitive to that part of the light.

[[mosaic]]

**The missing two.** A photo needs all three colours at every point, and only one was measured. The other two are worked out from the points around it (demosaicing). So in an ordinary colour photo, two thirds of the colour values are calculated.

For a JPEG the camera does this. A [RAW file](handbook:raw-and-jpeg) usually keeps the measurements, and the program that opens it fills in the rest. [Colour film](handbook:how-film-works) takes another way: its layers lie one above another, so every spot meets all three colours.

## What changes with another pattern?

**X-Trans.** The X-T3 and many other Fujifilm cameras use a pattern of six by six points, with 20 green, 8 red and 8 blue. Every row and every column has all three colours. The idea is that a less regular pattern clashes less often with fine patterns in the scene. This description comes from a magazine article. Fujifilm's own pages on it could not be opened.

**No colour filters.** A few cameras are made only for black and white. They have no colours to work out.

**Three layers.** Foveon sensors, used by Sigma, have three layers. According to the same article they catch all three colours at each point. Sigma's data for the sd Quattro camera give the two lower layers a quarter as many points as the top one.

## What does it cost?

- The calculation can be wrong. Then thin edges get coloured specks or become a little soft.
- [Fine regular patterns](handbook:patterns) can produce coloured waves that were not there (moiré). Many cameras have a layer over the sensor that blurs the light very slightly to prevent this, at the cost of a little sharpness.
- X-Trans is harder to calculate. According to the magazine, early programs smeared leaves and grass, and newer ones have mostly solved this.
- No two detectors are exactly alike, and the differences show as [noise](handbook:noise-reduction-and-grain). Canon describes a way to record this noise before the photo and subtract it.
- A detector can only hold so much. What happens above that limit is in [bright and dark on film and on a sensor](handbook:bright-and-dark-on-film).

## What studies found

A survey of more than seventy papers compared eleven ways of working out the missing colours. On a well-known set of Kodak pictures most of them did well. On a second set, with strong colours that change quickly, most did clearly worse. The authors compared the results with the original pictures by calculation and showed enlarged pieces. They report no test with viewers. The survey dates from the time of 8 to 12 megapixel cameras, so today's programs are missing.

## Things to try

- Photograph a finely woven shirt from several distances. Enlarge each photo and look for coloured waves.
- Enlarge a photo until you see single squares. Each has a full colour, though the sensor may have measured only one part of it there.
- If you have a RAW file, open it in two programs and compare thin twigs against the sky.
