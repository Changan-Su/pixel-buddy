# Drawing the character

## Proportions

- Total height 27 to 36 px; a tall hat or long ears may add up to 8 px. The head takes about 60%: that is where the character is recognised.
- Head 20 to 26 px wide, body 14 to 20 px, legs 4 to 6 px. Realistic proportions leave no room for a face.
- Eyes are 2 px wide and 4 to 5 px tall, 4 to 6 px of skin between them, in the lower half of the face. People get no nose and usually no mouth: eyes and a 2 px blush carry the mood. Animals keep a small muzzle and nose, because that is how they are recognised.
- Turn the face by moving eyes and blush 1 px sideways. Redrawing the head for that is not worth it.

## From a reference picture to pixels

1. Write down the silhouette first: what sticks out, on which side, how far. Hair volume, ears, hats, skirts, wings.
2. Keep three to five features. A pattern on fabric becomes one line or two dots of its colour. Anything under 2 px in the drawing goes away.
3. Take colours from the picture, then push neighbouring areas apart until they differ at 1×. White clothes on white hair need a clearly darker shade between them.
4. Left and right: decide whether you mean the character's side or the viewer's, and stay with it. Asymmetry (a hair ornament, one dark inner layer of hair) is a strong feature.

## Palette

One character per colour. 12 to 20 colours in total. For each main material: base, shade, and light only where it helps. Shade falls on the same side everywhere. Use a dark tinted outline (`#2f3a3a`, `#3b364c`), not black: it holds up on light and dark pages alike.

Do not add glow, soft shadows, half-transparent pixels or anti-aliasing.

## Text grids

```js
const HEAD = sprite(`
  ..gggg........gggg..
  .gWWWgg......gWWWgg.
  .gWeWgg......gWeWgg.`)
```

`.` is transparent. `sprite()` stops with an error when a row has the wrong width. Do not draw outlines in the grid: put related parts on one layer and call `outline()`, which adds one pixel around the whole shape.

Leave one row free under the feet. The outline fills it, so soles drawn down to row `GY - 2` end exactly on the edge at `GY`. Drawn one row lower, the outline cuts into the box below.

Layers decide where outlines run:

- Head, hair and body on one layer: they read as one figure.
- Arms, hair ornament and held object each on their own layer, outlined, drawn afterwards: they stay separate in front of the body.
- Hands are 2 to 3 px of skin at the end of the sleeve, drawn after the object they hold.

Parts that move or rotate (a fan, a ball, a flower) are easier as a function of angle or size than as grids. Small objects with only two or three positions, such as a watering can upright and tilted, look cleaner as separate grids: rotating a grid tears it.

## Common faults

| What you see | Cause |
|---|---|
| Looks like someone else | Outfit or hair colour was guessed; compare with the reference again |
| A blob at 1× | Too many details, or neighbouring colours too close |
| Arm looks broken | Elbow or hand further than 12 px from the shoulder, or sleeve width jumps |
| Object floats beside the hand | Hand and object take their position from different values |
| Features vanish on dark pages | Dark hair or clothes without an outline |
