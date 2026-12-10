# Electric Circuits Lab

A Class 6–7 science simulation about electric circuits (NCERT). Four short activities on a 3D circuit board, each one Predict → Do → Observe → Explain, with a clear instruction panel, nudges, and a "What we learned" card with a check question at the end.

Teaching features (from a senior-teacher review):
- Each activity opens with a real-life question and its aim; Activity 1 adds a mains-safety note (also on the home screen).
- Every prediction is followed by "Why do you think so?" (a reason to pick); the Observe step marks both the prediction and the reason.
- NCERT terms appear only on the "What we learned" card (positive/negative terminal, filament, fused bulb, closed/open circuit, conductor, insulator, battery), with circuit symbols beside them. The card names the fair test where there was one.
- Misconceptions are tackled directly: "is the current used up by the bulb?" (Activity 1), "does the switch only work in one place?" (Activity 2 moves it), "only metals conduct" (pencil lead is graphite, Activity 3).
- Activity 3 ends with learners sorting their own results into conductors and insulators.
- A key explains the moving dots (current, + to – outside the cell).
- Scores per activity (predictions, reasons, check question first try) show in the teacher panel only (Q / T key, hold the title 2 s, or open with `?teacher=1` for a QA button). The home screen stays quiet: a Next / ✓ Done badge per activity.
- English and Hindi (EN | हिं switch on the home screen, or `?lang=hi`). The Hindi text is in `js/hi.js` and needs a review by a Hindi-medium science teacher.

- **Skills:** SC06B03_L01_S02 (parts of a circuit and their uses) and SC07B03_L04_S01 (cells, battery, circuit symbols and diagrams). Activities 5–7 will add symbols, the heating effect and fuses (SC07B03_L01_S02), and the magnetic effect.
- **Stack:** plain HTML, CSS and JavaScript ES modules. Three.js and GSAP are in `js/lib/`. No build step and no install needed to play.

## Run

Serve this folder with any static server and open `index.html` (ES modules don't load from `file://`):

- `npm start` → http://localhost:8080 (zero-dependency server in `tools/serve.mjs`), or
- VS Code Live Server, or
- `python3 -m http.server 8080`

## Folder layout

```
index.html          the page (home list + simulation screen)
css/style.css       all UI styles (16:9 stage, container queries, phone layout)
js/
  main.js           flow, instruction panel, script API G, tray, handles, cards, tutorial hand, nudges
  levels.js         the 4 activities: aim, board layout, Predict→Do→Observe→Explain script, quiz
  board.js          Three.js workbench: slots, current dots, bulb light, sparks, camera focus
  lab.js            the room: lighting, reflections (procedural environment map), bench, tiled wall
  parts.js          procedural 3D parts (cell, bulb, switch, wires, clips, test objects)
  circuit.js        real circuit solver (modified nodal analysis)
  lines.js          fixed spoken lines (feedback, nudges, safety, sort)
  i18n.js           t(text) → Hindi when chosen; data-t attributes in index.html
  hi.js             Hindi text keyed by the English source string
  symbols.js        circuit symbols (inline SVG) for the "What we learned" card
  voice.js          voice-over player (baked clip, else device TTS)
  vo-clips.js       generated map: line key → assets/vo/*.mp3
  audio.js          synthesized UI sounds (Web Audio)
  assets.js         icon paths
  lib/              three.min.js, gsap.min.js (vendored ES modules)
assets/
  img/              part icons, tutorial hand (WebP)
  fonts/            Nunito (woff2)
  vo/               baked narrator clips (mp3)
tools/              serve.mjs, playtest.mjs, i18n-strings.mjs, vo-lines.mjs, vo-make.py
```

## Playtest

`npm i` once (installs Playwright only) and `npx playwright install chromium`. Then with `npm start` running: `npm run playtest -- 1` (activities 1–4). It should print `COMPLETED → next` with `errors: []`. The bot answers by trial, so a rare `STUCK` can be timing; re-run before chasing it. Hindi: `GAME_URL='http://localhost:8080/?lang=hi' npm run playtest -- 1`.

## Hindi

All text is written in English in the code and translated by `t()` at display time. After adding or changing any text, run `node tools/i18n-strings.mjs`: it lists every string that has no entry in `js/hi.js`. Add the Hindi there (keep `{0}` placeholders).

## Voice-over

One narrator voice (Kokoro `hf_beta`), in English (`narrator`) and Hindi (`hindi`). To regenerate after changing any line or its Hindi:

```
pip install kokoro-onnx soundfile        # once; also needs ffmpeg
# model files (once): kokoro-v1.0.int8.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases → tools/kokoro-model/
node tools/vo-lines.mjs                  # collects every spoken line (English + Hindi) → tools/vo-lines.json
python3.11 tools/vo-make.py <model dir>     # makes only the missing clips in assets/vo/ + js/vo-clips.js
```
Clips are keyed by speaker + exact text, so editing a line just needs a re-run. Old clips can be deleted.
