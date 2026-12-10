# Electric Circuits Lab — project rules

A browser science simulation about electric circuits for NCERT Classes 6–7. No story: a home list of activities, then a 3D circuit board with a clear instruction panel. Plain HTML + CSS + JavaScript ES modules, with Three.js r187 and GSAP vendored in `js/lib/`. No bundler, no build, no runtime npm packages.

## Run / test
- No build step. Serve the folder: `npm start` (zero-dependency `tools/serve.mjs`, http://localhost:8080), VS Code Live Server, or `python3 -m http.server 8080`. ES modules don't load from `file://`.
- Playtest: with the server running, `npm run playtest -- 1` (activities 1–4). It must print `COMPLETED → next` with `errors: []`. Run all four after any change to the flow. The bot answers by trial; re-run a lone `STUCK` before chasing it. Hindi run: `GAME_URL='http://localhost:8080/?lang=hi' npm run playtest -- 1` (the bot reads the English goal from `#panel[data-goal]`).
- Teacher shortcuts: press **Q** or **T**, hold the title 2 s, or open with `?teacher=1` to show the QA button (hidden for students) to jump to any activity, see this device's scores, or reset progress. `window.__luv` exposes `startLevel(n)`, `openHome`, `board`, `progress`, `voice` for debugging.

## Code map
- `js/main.js` — flow (home list → activity → "What we learned" + quiz), the instruction panel (`step(phase, text, how)`), script API `G` (goal, predict, observe, ask, info, until, focus, relayout, showDots…), tray, board handles, cards, tutorial hand, idle nudges.
- `js/levels.js` — the 4 activities: title, hook (real-life question), aim, posts/parts/slots, async `run(G)` script, understand card (lines, NCERT terms + symbols, quiz, optional sort). `G.goal(what, how)`: "how" says exactly what to tap. `G.predict(q, options, correct, reason)`: `reason = {options, correct}` asks "Why?" right after.
- `js/board.js` — Three.js lab bench + circuit board, slots, current dots (+ → − outside the cell), bulb lights, sparks, focus camera. Camera is framed low so the instruction panel owns the top band.
- `js/lab.js` — the room: procedural environment map (window + ceiling strips, for reflections), window key light (the only shadow caster, frustum hugs the board) + fill, epoxy bench, tiled wall, contact-shadow decals. Tone mapping is Khronos Neutral, set as `THREE.NeutralToneMapping ?? 7` because the vendored bundle doesn't export the constant (check any other THREE constant you use is really exported).
- `js/parts.js` — procedural 3D parts. Board = bevelled plywood (`roundedBoard`, `boardWood`: canvas grain + bump). Bulb glass uses `glassify()` (Fresnel alpha), so it stays clear and the filament is what glows. Static pieces are merged per material with `bake()`; shared shapes go through `geo(key, …)`; posts are one merged set + instanced nuts (`posts()`). `js/circuit.js` — real nodal solver (MNA).
- `js/i18n.js` + `js/hi.js` — English is the source; `t(text)` returns Hindi when chosen (`?lang=hi` or the home button). Static HTML uses `data-t`/`data-ta`. `js/symbols.js` — circuit symbol SVGs.
- `js/lines.js` — fixed lines (feedback, nudges, safety, sort). `js/voice.js` + `js/vo-clips.js` (generated) + `assets/vo/` — baked narrator clips. `js/assets.js` — icon paths.
- `css/style.css` — all UI (light lab theme; one colour per step: Predict purple, Do blue, Observe teal, Explain green). The stage is 16:9 with container queries (`cqw/cqh`); phone layout under 900px.

## Rules to keep
- Pedagogy: Predict (+ reason) → Do → Observe → Explain, shown in the panel's stepper. Everyday words while doing; the science term (NCERT wording) appears only on the "What we learned" card. Never show "That's right" while the board shows otherwise (`observe(…, hold)`).
- Every "Do" step has a plain instruction and a "How:" line. Idle nudges point at the exact thing to tap.
- Physics stays real (`circuit.js`). Never fake a result.
- Home stays quiet: picture, title, one short line, a Next / ✓ Done badge, one Start button. Scores live in the teacher panel only. One speaker button = voice + sound effects.
- Everything interactive must look tappable: "+" slot ring, Turn pill, ON/OFF toggle, ↩ take-out, tray cards.
- No story or characters (removed after review feedback). One narrator voice per language.
- Every new English string needs a Hindi entry: `node tools/i18n-strings.mjs` must report `missing in Hindi: 0`. Wrap UI text in `t()`; `speak()` translates by itself.
- Keep it light: procedural 3D, WebP icons, no new libraries. Don't use ElevenLabs.
- Any new spoken line goes through `speak(text)`, then `node tools/vo-lines.mjs` (English + Hindi) and `python3.11 tools/vo-make.py <model dir>` (Kokoro; model files are in `~/.cache/kokoro-onnx`, the script wants `kokoro-v1.0.int8.onnx` + `voices-v1.0.bin` in the dir). Without a clip, device TTS reads it. Delete mp3s in `assets/vo/` that `js/vo-clips.js` no longer lists.
- Rendering is on demand: `board.frame` only draws while something moves, and shadows only redraw while parts move. Any new board animation must call `board.wake(seconds)` (add `false` if nothing casts a new shadow), or it will look frozen.
- Draw-call budget: keep each activity under ~50 draw calls (check `board.renderer.info.render.calls`).

## Next
- Activity 5: symbols ("diagram view" that turns the board into a circuit diagram, then build from a drawing).
- Activity 6: heating effect + fuse, parallel appliances.
- Activity 7: magnetic effect (compass, electromagnet).
- Test on a low-end Android phone.
- Hindi text and voice: review by a Hindi-medium science teacher. Nunito has no Devanagari, so Hindi uses the system font.
