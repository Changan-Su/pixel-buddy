# Making it move

## Time

80 ms per frame (12.5 per second) suits this size. 240 frames are 19 seconds; a longer story fits into 384 frames, about 31 seconds. More frames per second makes pixel art look slippery.

## Plan the story as a table

Write it as a comment before writing code. The example:

| Frames | What happens |
|---|---|
| 0–16 | walks to the pot |
| 20–60 | waters; the stem grows from frame 32 |
| 60–80 | bloom, sparkle, two hops |
| 80–180 | rest: stands beside the flower, blinks, smiles; this part loops on its own |
| 182–200 | petals blow away, the stem sinks back |
| 200–240 | walks back, turns round |

- One thing happens at a time, and each action causes the next.
- The result stays in view for at least a third of the loop. This is what the user sees most.
- Clear it away inside the story: it melts, blows off, is carried out. A result that blinks out of existence looks like a fault.
- The last frame leads into the first: same place, same pose, same object in the same hand.

## render(f) is pure

No clocks, no `Math.random()`, no state kept between frames. Then every frame can be drawn alone, sheets show exactly what plays, and the loop closes. For scattered things use the index: `mod(i * 37.7, W)`. Repeating motion must complete whole cycles in `TL`, and inside `REST` whole cycles in the length of `REST`. Effects from the action before must be over when `REST` begins.

## Tools

- `seg(f, a, b)`: progress of a phase. `ease(seg(...))`: the same, slow at both ends.
- `bell(f, a, b)`: up and down again, for hops and gusts.
- `track(rows, f)`: hand positions as a table of key frames. The object follows the hand.
- Falling is `u * u`, landing adds one or two frames 1 px too low, then the final height.

## What makes it feel alive

- **Anticipation**: 3 to 5 frames in the opposite direction before a swing or jump.
- **Hold**: 4 to 10 frames still after an important pose. Without holds everything looks rushed.
- **Follow-through**: hair, hem and tassels arrive 2 to 4 frames later. Shift lower rows sideways with the `shift` option.
- **Walking**: change legs every 2 frames, raise the body 1 px on every other step, about 1 px forward per frame.
- **Blinking**: 2 frames shut, sometimes twice in a row, every 3 to 5 seconds.
- **Effects** (sparkles, dust, water): 5 to 12 frames, few pixels, in two or three colours of the palette. They mark a moment; they should not hide it.

At rest only two or three things move: blinking, sway, one small detail. If everything moves, it distracts from the page it lives on.

## Objects must make sense

Trace every object through the whole loop: who holds it, where it is put, how it comes back. Check in sheets that

- it never jumps from one place to another without being carried or thrown;
- it is not shown twice, once in the hand and once where it was put;
- where it ends up has a reason the viewer understands. A fan stuck on top of a snowman looks accidental; closed and pushed in as the nose, it completes the snowman.

## Depth and ground

Draw in this order: ground, things behind, result, character, things in front. When the buddy stands on an input box or a card, that edge is the ground: draw no grass or floor unless the story needs it. Cut everything at `GY` with `add(layer, 0, 0, GY)`, so objects can sink into or grow out of the surface. Something circling an object is drawn in two halves, one before the object and one after.
