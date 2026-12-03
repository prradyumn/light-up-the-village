# Light Up the Village

A Class 6–7 science game about electric circuits (NCERT). You're in Lachung, North Sikkim, the night before Losar. A landslide has cut the power line, so Pema and her grandfather build real circuits on his workbench and relight the valley, one house at a time.

- **Skills:** SC06B03_L01_S02 (parts of a circuit and their uses) and SC07B03_L04_S01 (cells, battery, circuit symbols and diagrams). Houses 5–7 will add symbols, the heating effect and fuses (SC07B03_L01_S02), and the magnetic effect.
- **Stack:** plain HTML, CSS and JavaScript ES modules. Three.js and GSAP are in `js/lib/`. No build step and no install needed to play.

## Run

Serve this folder with any static server and open `index.html` (ES modules don't load from `file://`):

- `npm start` → http://localhost:8080 (zero-dependency server in `tools/serve.mjs`), or
- VS Code Live Server, or
- `python3 -m http.server 8080`

## Folder layout

```
index.html          the page (all screens are sections in here)
css/style.css       all UI styles (16:9 stage, container queries, phone layout)
js/
  main.js           flow, script API G, tray, handles, cards, tutorial hand, map, finale
  levels.js         the 4 houses: story beat, board layout, Predict→Do→Observe→Explain script, quiz
  board.js          Three.js workbench: slots, current dots, bulb light, sparks, camera focus
  parts.js          procedural 3D parts (cell, bulb, switch, wires, clips, test objects)
  circuit.js        real circuit solver (modified nodal analysis)
  story.js          opening hook + story beats (sprite-sheet characters)
  fx.js             sky, dust, fireflies, light-circle transition
  lines.js          fixed spoken lines
  voice.js          voice-over player (baked clip, else device TTS)
  vo-clips.js       generated map: line key → assets/vo/*.mp3
  audio.js          synthesized UI sounds (Web Audio)
  assets.js         image paths and sprite-sheet sizes
  lib/              three.min.js, gsap.min.js (vendored ES modules)
assets/
  img/              backgrounds, character sheets, tray icons (WebP)
  fonts/            Lilita One, Nunito (woff2)
  vo/               baked voice clips (mp3)
tools/              serve.mjs, playtest.mjs, vo-lines.mjs, vo-make.py
```

## Playtest

`npm i` once (installs Playwright only) and `npx playwright install chromium`. Then with `npm start` running: `npm run playtest -- 1` (houses 1–4). It should print `COMPLETED → map` with `errors: []`. The bot answers by trial, so a rare `STUCK` can be timing; re-run before chasing it.

## Voice-over

The voices are Grandpa (`hm_omega`), Pema (`hf_alpha`, pitched slightly up) and a narrator (`hf_beta`). To regenerate after changing any line:

```
pip install kokoro-onnx soundfile        # once; also needs ffmpeg
# model files (once): kokoro-v1.0.int8.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases → tools/kokoro-model/
node tools/vo-lines.mjs                  # collects every spoken line → tools/vo-lines.json
python3 tools/vo-make.py                 # makes only the missing clips in assets/vo/ + js/vo-clips.js
```
Clips are keyed by speaker + exact text, so editing a line just needs a re-run. Old clips can be deleted.
