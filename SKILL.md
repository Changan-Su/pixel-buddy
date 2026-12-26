---
name: pixel-buddy
description: 把角色设定图或一句描述做成会动的像素小人：低分辨率、循环播放、有一小段剧情，可以站在输入框、卡片或网页的边沿上。用户说「像素小人」「像素动画」「桌宠」「做一个会动的小角色」「pixel art character」「animated pixel mascot」时使用。产出单文件 HTML、透明 GIF 和可接进页面的 JS。不用于高清插画、3D 或静态头像。
version: 0.1.0
---

# Pixel Buddy

Draw a small animated pixel character entirely in code. Sprites are text grids, every frame is computed by a pure function `render(f)`, and scripts turn the result into contact sheets you can look at. No image model and no packages are needed; the scripts need Node 18+ (`node -v`). Without Node, the Forsion desktop app can run them: on macOS, put `ELECTRON_RUN_AS_NODE=1 /Applications/Forsion.app/Contents/MacOS/Forsion` where a command says `node`; on Windows, set the same variable and call `Forsion.exe`.

Reply in the user's language. `<skill>` below is the folder that contains this file.

## Files

- `assets/buddy.js`: a complete working example (a child in a frog raincoat grows a sunflower). Copy it, then replace character, prop and story.
- `examples/chef-cat.js`: a second, longer example without ground, with mirrored sprites and thrown objects. For reading, not needed for a simple buddy.
- `assets/engine.js`: canvas layer, outline, timing helpers, browser player. Use it as is.
- `scripts/check.cjs`, `scripts/sheet.cjs`, `scripts/build.cjs`: verify, look, deliver.
- `references/drawing.md`: how to turn a reference picture into 20-odd pixels. Read before drawing.
- `references/motion.md`: how to plan the story and make it move well. Read before animating.

## 1. Settle four things first

Look at whatever the user attached, then settle these. Take what is already clear from the request; ask about the rest in one short message, at most once.

1. **Where it stands.** The exact edge: top of the input box, a card, the page footer. If the user sent a screenshot, say back which edge you mean. "Next to the avatar" and "on the input box" are different places.
2. **What it looks like.** Ask for a reference picture if the character already exists. Never invent the outfit of an existing character. For an original character, a sentence is enough.
3. **What it does.** One small story with a result you can see, built from what this character is known for. If the character has a signature object, that object should do the work.
4. **When it shows.** Always, or only in some situation. This decides how it is wired in, so do not guess.

Then list three to five things that make the character recognisable (silhouette, hair, headwear, outfit colours, object) and tell the user which ones you keep.

## 2. Set up

```bash
mkdir -p <work> && cp <skill>/assets/engine.js <skill>/assets/buddy.js <work>/
```

Work on the copies. If the character stands on an input box or a card, delete the example's grass and soil: the edge is the ground. Default size: canvas 96×64 for one character with a small prop, 128×80 when two things stand side by side. One canvas pixel is one CSS pixel; the character is then 30 to 35 px tall, which is right for the edge of an input box. Shown larger, use whole multiples only.

## 3. Draw one standing frame

Read `references/drawing.md`. Draw head, body and object as text grids, put them on the ground at frame `STILL`, and look:

```bash
node <skill>/scripts/sheet.cjs <work>/buddy.js <work>/one.png --frames <STILL> --scale 8 --cols 1
node <skill>/scripts/sheet.cjs <work>/buddy.js <work>/small.png --frames <STILL> --scale 1 --cols 1
```

Open the pictures with your image viewing tool. Compare the large one with the reference, feature by feature. In the small one the character must still be recognisable. Fix the drawing before animating: motion does not rescue a wrong silhouette.

If you cannot view images, say so, and ask the user to judge the sheets.

## 4. Animate

Read `references/motion.md`. Write the story as a table of frame ranges first, then move the parts in `pose(f)` and `render(f)`. Order: arrive, act, result, rest, clear away, return to the start.

After every change:

```bash
node <skill>/scripts/check.cjs <work>/buddy.js
node <skill>/scripts/sheet.cjs <work>/buddy.js <work>/story.png --every 20
```

`check.cjs` catches loops that do not close, undefined colours, frames that depend on time or chance, and parts that run off the canvas. It cannot see whether the drawing is right. For each moment where something changes hands, appears or lands, draw consecutive frames (`--frames 58,60,62,64`) and look at them. Check both `--bg light` and `--bg dark`.

## 5. Deliver a page first

```bash
node <skill>/scripts/build.cjs <work>/buddy.js <work>/out --title "<name>" --lang zh
```

This writes `index.html` (one file: play, pause, scrub, 1× to 3×, light and dark, a text box to try the rest loop), `buddy.gif` (transparent), `still.png`, and `engine.js` with `buddy.js` for step 6. Hand over the page and say in two or three sentences what the character does. Let the user see it before you touch their product.

When the user wants a change, change only that. If they want a different story, keep the current version as its own file (`buddy-v1.js`) so both can be compared. Give the user's own idea a try as they described it; when it will not read at this size, show it next to your alternative.

## 6. Put it into a page or app

```html
<div id="buddy"></div>
<script src="engine.js"></script>
<script src="buddy.js"></script>
<script>const buddy = PixelBuddy.mount(document.getElementById('buddy'), Buddy)</script>
```

- Position the element so that row `GY` of the canvas meets the edge it stands on: `top = edge - GY * scale`.
- Keep one fixed size. Do not scale it with the window; hide it when there is no room.
- It must not cover text or take clicks. The canvas already ignores the pointer.
- While the user is typing, call `buddy.hold(true)`: the buddy finishes what it is doing and stays in its rest loop. `hold(false)` lets it go on.
- `mount` already pauses in background tabs and shows `STILL` when the system asks for reduced motion. Call `destroy()` when the view goes away.
- For a framework or a TypeScript project, port both files as they are and keep `render(f)` pure.

## Before you say it is done

- `check.cjs` passes, and you have looked at the sheets in light and dark, including the seam (last frames next to the first).
- Every recognisable feature you promised is visible at 1×.
- Each object has a reason to be where it is, in every frame.
- Report what you did not check, for example the real app.
