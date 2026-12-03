# Light Up the Village — project rules

A browser game about electric circuits for NCERT Classes 6–7, set in Lachung, Sikkim. Plain HTML + CSS + JavaScript ES modules, with Three.js r187 and GSAP vendored in `js/lib/`. No bundler, no build, no runtime npm packages.

## Run / test
- No build step. Serve the folder: `npm start` (zero-dependency `tools/serve.mjs`, http://localhost:8080), VS Code Live Server, or `python3 -m http.server 8080`. ES modules don't load from `file://`.
- Playtest: with the server running, `npm run playtest -- 1` (houses 1–4). It must print `COMPLETED → map` with `errors: []`. Run all four after any gameplay change. The bot answers by trial; re-run a lone `STUCK` before chasing it.
- Teacher shortcuts in the game: press **T** (or hold the title 2 s) to jump to story, map, any house, finale, or reset progress. `window.__luv` exposes `startLevel(n)`, `openMap`, `board`, `progress`, `voice` for debugging.

## Code map
- `js/main.js` — flow, script API `G` (say, goal, predict, observe, ask, until, focus…), tray, board handles, cards, tutorial hand, idle nudges, map, finale.
- `js/levels.js` — the 4 houses: story beat, posts/parts/slots, async `run(G)` script, understand card + quiz.
- `js/board.js` — Three.js workbench, slots, current dots (+ → − outside the cell), bulb lights, sparks, focus camera, icon renderer.
- `js/parts.js` — procedural 3D parts. Static pieces are merged per material with `bake()`; shared shapes go through `geo(key, …)`; posts are one merged set + instanced nuts (`posts()`). `js/circuit.js` — real nodal solver (MNA).
- `js/story.js` — hook + beats (DOM + GSAP, 8-frame sprite sheets). `js/fx.js` — sky, dust, fireflies, light-circle transition.
- `js/lines.js` — fixed lines. `js/voice.js` + `js/vo-clips.js` (generated) + `assets/vo/` — baked voice clips. `js/assets.js` — image paths (files in `assets/img/`), sprite sheets.
- `css/style.css` — all UI. The stage is 16:9 with container queries (`cqw/cqh`); phone layout under 900px.

## Rules to keep
- Pedagogy: Predict → Do → Observe → Explain. Everyday words while playing; the science term appears only on the understand card.
- Physics stays real (`circuit.js`). Never fake a result.
- Everything interactive must look tappable: "+" slot ring, Turn pill, ON/OFF toggle, ↩ take-out, paper tray cards.
- Story: only the speaking character animates; the listener holds frame 0.
- Characters: Grandpa left facing right, Pema right facing left (`SHEETS` in `assets.js`).
- Keep it light: procedural 3D, WebP art, no new libraries. Don't use ElevenLabs.
- Any new spoken line goes through `speak(text, who)`, then `node tools/vo-lines.mjs` and `python3 tools/vo-make.py` (Kokoro, model in `tools/kokoro-model/`) to bake its clip. Without a clip, device TTS reads it.

- Rendering is on demand: `board.frame` only draws while something moves, and shadows only redraw while parts move. Any new board animation must call `board.wake(seconds)` (add `false` if nothing casts a new shadow), or it will look frozen.
- Draw-call budget: keep each house under ~50 draw calls (check `board.renderer.info.render.calls`).

## Known issue
- House 4: the ↩ "take out" button also shows on the new cell; tapping it sends the cell back while the goal says "turn it around". Not a dead end, but could hide ↩ on the cell once the wire is out.

## Next
- House 5: symbols ("diagram view" that turns the board into a circuit diagram, then build from a drawing).
- House 6: heating effect + fuse, parallel appliances.
- House 7: magnetic effect (compass, electromagnet, school bell finale; all 7 houses + the school light up).
- Test on a low-end Android phone.
