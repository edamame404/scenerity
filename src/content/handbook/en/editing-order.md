## What is non-destructive editing?

Many photo programs leave the original file alone. They save a list of changes, such as "brighter by this much, cropped here", and show you the photo with the list applied (non-destructive editing). With this workflow you can take one change out a year later.

Other programs write the changes into the picture itself. Then a copy made before the first change keeps the way back open.

[[steps]]

## Copies and versions

- **A copy of the file** works in every program and takes its full space again.
- **A second version** inside a program is often just another list for the same original. The darktable program works this way.
- **Going back.** Photos on a Mac keeps the original and has a command that returns to it (Revert to Original).

## What changes when you change the order

**In programs with a list**, the program often decides in which order the changes are applied. A guide to Lightroom Classic says that the result is the same whichever slider you move first, with a small exception for spot removal. In darktable you can move the steps, and the photo changes. Its manual advises most users against that.

**In programs that change the picture directly**, each step works on what the one before left behind. A later step cannot bring detail back to clouds that have become pure white.

[[swapped]]

One photo editing workflow goes from large to small: the [crop](handbook:cropping), the [brightness](handbook:tone-sliders), the [colour of the light](handbook:white-balance-in-editing), then single colours, single parts and [sharpness](handbook:sharpening). You can also start with colour, or crop at the very end.

## One edit for a series

Many programs can copy the list from one photo to others. This keeps photos from one place and one hour close to each other. The same list can act differently on a darker or brighter photo.

[[series]]

Some changes may stay behind. Photos on a Mac does not copy the crop or the work of the retouch tool, and darktable leaves out white balance unless you choose it.

## What it costs

- The list often lives beside the photo or in the program's own library. If it is lost, the original remains and the work is gone.
- Another program may not understand the list. To show the result elsewhere you [save a finished picture](handbook:export).

## Writing down the reason

A program remembers what you changed. It does not know why. A few words are enough: "darker sky, so that the boats come first". Later you can check whether the change did that.

## What is known about it

An online textbook on an MIT site puts noise removal before sharpening, because sharpening strengthens any noise that is left.

[Researchers have compared orders](https://arxiv.org/abs/1905.02538v3) for three jobs a computer does with camera data: removing noise, adding pixels and working out the colours. When the jobs ran one after another, the order changed the quality. In one network that did everything together, it mattered much less. Only the summary was read.

No study was found that asked whether people prefer photos edited in one order over another.

## Things to try

- Edit a photo, then switch the changes off one at a time. Which one do you miss?
- Make two versions of one photo with different reasons, and write each reason down first.
- Copy the changes from one photo to five others from the same day. Note which ones need something else.
