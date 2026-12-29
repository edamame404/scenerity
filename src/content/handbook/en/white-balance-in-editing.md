## How do you fix white balance after the shot?

Lamps, sun and shade give light of different colours, and the camera decides which to treat as white. That decision is called [white balance](handbook:white-balance). In editing (post-production) you can make it again, for example to fix colours that came out too orange or too blue.

Most programs give two sliders. One goes from blue to orange (temperature), the other from green to pink (tint).

[[sliders]]

## What changes when you change it

**Temperature.** A higher number makes the photo warmer, a lower one cooler. The number is in [kelvin](handbook:kelvin-and-tint) and names the light you want to cancel. High numbers stand for bluish light, so the program adds orange.

**Tint.** This slider is for a green or pink tinge (colour cast) that temperature cannot remove. In NX Studio and darktable higher values add green. For the roofs above it was the other way round.

**Picking a neutral point.** An eyedropper lets you press on something that is grey in real life. The program then shifts the whole photo until that spot has no colour.

[[press]]

## RAW and JPEG

A [RAW file](handbook:raw-and-jpeg) keeps what the sensor recorded, and the white balance is stored beside it as an instruction. Nikon says that changing it while processing RAW leaves the recorded data as it was.

In a JPEG the choice is already mixed into the colours. The camera has also bent the tones and thrown some data away. Small moves are possible, but the tool in NX Studio does not take ordinary JPEGs.

## What it costs

- One colour can reach its limit, and differences in it disappear. In the published swan photo, red is at its limit on about 10 percent of the measured feathers. In a warmer test copy, not shown here, it was about 78 percent.
- The sliders act on the whole photo. With a window and a lamp in one frame, one of them keeps its colour, unless you make a [local edit](handbook:local-edits).
- Making a grey thing neutral also removes evening light or lamp glow you may want to keep.

## One setting for a series

When photos were taken in the same light, you can balance one and copy the setting to the others. If the camera chose the white balance anew for each frame, one fixed value for all RAW files removes those jumps. Where the light itself changed, that change will show.

## What is known about it

[A 2019 study](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html) by Afifi and others used over 65,000 pairs of wrongly and correctly balanced pictures. Finished pictures are hard to correct, its authors say, because the camera changes the colours again after setting the white balance, unevenly and differently from model to model.

[In a 2021 experiment](https://doi.org/10.2352/issn.2169-2629.2021.29.193) with a person under different lights, what people chose depended on the colour of the background ([mixed light](handbook:mixed-light)). [In a 2016 study](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) with eight kinds of light, the shade of white that viewers liked changed with the light and with the subject.

[In a 2009 study](https://doi.org/10.2352/cic.2009.17.1.art00037) people balanced the same photo differently when a second one, taken in other light, was shown beside it. In about 60 percent of 84 responses they then left more of the colour cast in.

Only the abstracts of these four studies were read. The two on preferred white give no number of people.

## Things to try

- Move temperature to both ends, then return slowly. Look away for a minute, then check.
- Press the eyedropper on three things you believe are grey. Compare the three results.
- If your camera can save RAW and JPEG together, make the same strong change to both files and look at the lightest parts.
