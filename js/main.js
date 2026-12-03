// Light Up the Village: build real circuits on Grandpa's workbench to bring light back to Lachung.
// Plain JavaScript + CSS, Three.js and GSAP vendored. No other libraries.
import { gsap } from './lib/gsap.min.js';
import { Board, PART, isTest } from './board.js';
import { LEVELS } from './levels.js';
import { IMG, ICON } from './assets.js';
import { Sound } from './audio.js';
import { Voice } from './voice.js';
import { HOOK, SAY, testQ, TEST_NAMES } from './lines.js';
import { playValley, playScene, face } from './story.js';
import { sky, fireflies, lightCut } from './fx.js';

const $ = s => document.querySelector(s);
const sound = new Sound(), voice = new Voice();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let progress = { done: {}, story: false, tut: false, voice: true, sfx: true };
try { const p = JSON.parse(localStorage.getItem('luv-progress') || 'null'); if (p) progress = { ...progress, ...p }; } catch (e) {}
const save = () => { try { localStorage.setItem('luv-progress', JSON.stringify(progress)); } catch (e) {} };
voice.on = progress.voice !== false; sound.on = progress.sfx !== false;
function sendGameEvent(functionName, args = {}) { const msg = { functionName, args }; try { if (window.AndroidBridge && window.AndroidBridge.postMessage) window.AndroidBridge.postMessage(JSON.stringify(msg)); } catch (e) {} try { window.parent !== window && window.parent.postMessage(msg, '*'); } catch (e) {} }

// Houses in the valley painting (window centres, % of the image). One per house, in order.
const HOUSES = [[27.5, 50.4], [43.8, 51.5], [64.2, 51.5], [37.1, 41.2]];
const EXTRA = [[49.2, 40.2], [66.7, 39.4], [82.1, 41.8], [43.0, 31.2], [57.8, 29.8], [71.5, 27.9], [89.5, 41.5], [86.0, 41.5]]; // the rest of the valley + the school, at the end

// ---------- voice + captions ----------
// speak(text, who) plays the line and resolves when it ends. speak('') stops whatever is playing.
function speak(text, who = 'grandpa') { if (!text) { voice.stop(); return Promise.resolve(); } $('#live').textContent = text; return voice.play(text, who); }

// ---------- board ----------
const stage = $('#stage');
let board;
try { board = new Board(stage); } catch (e) { noGL(); throw e; }
function noGL() { $('#splash').innerHTML = '<b>Light Up the Village</b><span>This device can’t show 3D graphics. Try a newer browser, or turn on hardware acceleration.</span>'; }
stage.prepend($('#backdrop'));
const ICONS = {}; const icon = t => ICONS[t] || (ICONS[t] = ICON[t]);
let dprCap = 1.75;
function size() { const r = stage.getBoundingClientRect(); if (!r.width) return; board.size(r.width, r.height, Math.min(dprCap, devicePixelRatio || 1)); }
new ResizeObserver(size).observe(stage);
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); board.par.tx = (e.clientX - r.left) / r.width - 0.5; board.par.ty = (e.clientY - r.top) / r.height - 0.5; });
board.onLight = () => { sound.on_(); flashBulbs(); };

// ---------- play state ----------
let L = null, tray = [], selected = null, toggles = 0, tested = new Map(), playing = false, waits = [], lastPred = null, run = 0, busy = 0, idle = 0, nudges = 0;
const screens = () => document.querySelectorAll('.screen');
function show(id) { screens().forEach(s => s.hidden = s.id !== id); playing = id === 's-play'; hideHand(); stage.classList.toggle('in-play', id === 's-play'); stage.dataset.screen = id; }
// Change screen through the circle of light.
const cut = (fn, at) => lightCut(stage, fn, at);

function startLevel(id) {
  run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; voice.stop();
  L = LEVELS.find(l => l.id === id); show('s-play'); $('#understand').hidden = true; closeCard();
  board.load(L); tray = []; selected = null; toggles = 0; tested = new Map(); lastPred = null; idle = 0; nudges = 0;
  $('#lv-n').textContent = `House ${L.id} of ${LEVELS.length}`; $('#lv-title').textContent = L.title; $('#lv-quest').textContent = L.quest;
  $('#results').hidden = true; $('#results').innerHTML = ''; $('#meter').hidden = !L.meter; $('#meter .marks').innerHTML = '';
  $('#pred-chip').hidden = true; setGoal(''); renderTray(); hideSay(); backGlows();
  gsap.fromTo('#s-play .hud, #s-play .tools', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 });
  sendGameEvent('levelStarted', { level: id });
  const my = run, G = makeG(my);
  L.run(G).then(() => { if (my === run) complete(); }).catch(e => { if (e !== 'cancel') console.error(e); });
}

// ---------- the script API each house uses ----------
function makeG(my) {
  const live = () => { if (my !== run) throw 'cancel'; };
  const wait = ms => new Promise((res, rej) => { const w = { reject: rej }; waits.push(w); setTimeout(() => { waits = waits.filter(x => x !== w); my === run ? res() : rej('cancel'); }, ms); });
  const until = fn => new Promise((res, rej) => { const w = { fn, res, reject: rej }; waits.push(w); });
  return {
    wait, until,
    async say(who, text) { live(); await sayLine(who, text); live(); },
    goal(t) { live(); setGoal(t, true); },
    tray(items) { live(); for (const it of items) tray.push({ ...it, uid: Math.random().toString(36).slice(2), fresh: true }); renderTray(); },
    count: type => [...board.slots.values()].filter(s => s.item && s.item.type === type && !s.item.drawing).length,
    has: (slot, type) => { const s = board.slots.get(slot); return !!(s && s.item && (!type || s.item.type === type)); },
    lit: id => board.brightness(id) > 0.15,
    bright: id => board.brightness(id),
    toggles: () => toggles,
    tested: () => tested.size,
    swapBulb(id, fused) { live(); board.swapBulb(id, fused); sound.clack(); },
    focus: async (id, label) => { live(); busy++; await board.focus(id); live(); if (label) { const c = document.createElement('div'); c.className = 'callout'; c.textContent = label; c.id = 'callout'; $('#s-play').appendChild(c); const it = board.items.get(id); const q = board.partScreen(id, (it.obj.userData.lampTop || 1) + 0.02); c.style.left = q.x + '%'; c.style.top = (q.y - 6) + '%'; gsap.from(c, { opacity: 0, y: 10, scale: 0.8, duration: 0.45, ease: 'back.out(2)' }); } },
    unfocus: async () => { const c = $('#callout'); if (c) c.remove(); await board.unfocus(); busy = Math.max(0, busy - 1); live(); },
    cheer() { flashBulbs(); },
    showResults(on) { const r = $('#results'); r.hidden = !on; renderResults(); if (on) gsap.from(r, { opacity: 0, x: -20, duration: 0.4 }); },
    mark(label) { const b = Math.min(1, board.brightness('bulb') / 1.15); const m = document.createElement('i'); m.style.bottom = (b * 100) + '%'; m.textContent = label; $('#meter .marks').appendChild(m); gsap.from(m, { opacity: 0, x: -10, duration: 0.4 }); },
    async predict(q, options, correct) { live(); const i = await card({ kind: 'predict', q, options }); live(); lastPred = { q, options, i, correct }; const c = $('#pred-chip'); c.innerHTML = `<b>Your guess</b> ${options[i]}`; c.hidden = false; gsap.fromTo(c, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.3 }); sendGameEvent('prediction', { level: L.id, correct: i === correct }); return i; },
    async observe(_, text) { live(); const p = lastPred; $('#pred-chip').hidden = true;
      const head = p ? (p.i === p.correct ? `<p class="verdict good">You guessed “${p.options[p.i]}”. Well guessed!</p>` : `<p class="verdict meh">You guessed “${p.options[p.i]}”. Lots of people think that!</p>`) : '';
      if (p) (p.i === p.correct ? sound.right() : sound.wrong());
      await card({ kind: 'observe', html: head + `<p>${text}</p>`, ok: 'Got it', say: [p ? [p.i === p.correct ? SAY.right : SAY.wrong, 'grandpa'] : null, [text, 'grandpa']].filter(Boolean) }); lastPred = null; live(); },
    async ask(q, options, correct, whys) { live(); await card({ kind: 'ask', q, options, correct, whys }); live(); },
    async button(label) { live(); await card({ kind: 'button', ok: label }); live(); },
  };
}
function checkWaits() { for (const w of waits.slice()) if (w.fn) { let ok = false; try { ok = w.fn(); } catch (e) {} if (ok) { waits = waits.filter(x => x !== w); w.res(); } } }

function setGoal(t, say) {
  const g = $('#goal'); g.hidden = !t; if (!t) return; g.querySelector('span').textContent = t; idle = 0;
  if (!progress.tut && L && L.id === 1 && tray.some(x => !x.used)) setTimeout(() => { if (!progress.tut && !selected && $('#card').hidden && playing) tutorialStep1(); }, 1600);
  gsap.fromTo(g, { opacity: 0, y: -10, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(2)' });
  if (say) speak(t, 'grandpa');
}

// ---------- speech bubble (waits for the voice, then fades) ----------
let sayRes = null;
async function sayLine(who, text) {
  const el = $('#say'); el.hidden = false; el.dataset.who = who; el.querySelector('img').src = await face(who); el.querySelector('b').textContent = who === 'grandpa' ? 'Grandpa' : 'Pema'; el.querySelector('p').textContent = text;
  gsap.fromTo(el, { opacity: 0, y: 14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(1.8)' });
  return new Promise(res => { sayRes = res; const t0 = performance.now(); speak(text, who).then(() => setTimeout(() => { if (sayRes === res) hideSay(); }, Math.max(500, (voice.on ? 1600 : text.split(' ').length * 320 + 1200) - (performance.now() - t0)))); });
}
function hideSay() { const el = $('#say'); if (!el.hidden) gsap.to(el, { opacity: 0, y: 8, duration: 0.2, onComplete: () => { el.hidden = true; } }); const r = sayRes; sayRes = null; r && r(); }
$('#say').addEventListener('click', () => { sound.tap(); voice.stop(); hideSay(); });

// ---------- cards (predict / observe / ask) ----------
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
function card(c) {
  const el = $('#card'); el.className = 'card ' + c.kind; el.hidden = false; hideSay(); hideHand(); idle = 0;
  if (c.kind === 'predict') el.innerHTML = `<p class="kicker"><i class="ic q"></i>Predict</p><h3>${c.q}</h3><div class="opts">${c.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${o}</button>`).join('')}</div>`;
  if (c.kind === 'observe') el.innerHTML = `<p class="kicker"><i class="ic eye"></i>What happened</p>${c.html}<button class="btn primary ok">${c.ok}</button>`;
  if (c.kind === 'button') el.innerHTML = `<button class="btn primary ok">${c.ok}</button>`;
  if (c.kind === 'ask') el.innerHTML = `<p class="kicker"><i class="ic q"></i>Think</p><h3>${c.q}</h3><div class="opts">${c.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${o}</button>`).join('')}</div><p class="why" hidden></p><button class="btn primary ok" hidden>Next ›</button>`;
  const lines = c.say || ((c.kind === 'predict' || c.kind === 'ask') ? [[c.q, 'pema']] : []);
  if (lines.length) { const k = el.querySelector('.kicker'); const rb = document.createElement('button'); rb.className = 'replay'; rb.setAttribute('aria-label', 'Hear it again'); rb.innerHTML = SPK; rb.addEventListener('click', async () => { sound.tap(); for (const [t, w] of lines) { if (el.hidden) return; await speak(t, w); } }); k.appendChild(rb); }
  gsap.fromTo(el, { opacity: 0, x: 40, rotate: 1.5 }, { opacity: 1, x: 0, rotate: 0, duration: 0.45, ease: 'power3.out' });
  gsap.from(el.querySelectorAll('.opt, .verdict, p:not(.kicker), .ok:not([hidden])'), { opacity: 0, y: 10, duration: 0.3, stagger: 0.06, delay: 0.15 });
  if (c.kind === 'predict' || c.kind === 'ask') speak(c.q, 'pema');
  if (c.say) (async () => { for (const [t, w] of c.say) { if (el.hidden) return; await speak(t, w); } })();
  return new Promise(res => {
    el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i; sound.tap(); idle = 0;
      if (c.kind === 'predict') { b.classList.add('picked'); el.querySelectorAll('.opt').forEach(x => x.disabled = true); gsap.to(b, { scale: 1.03, duration: 0.12, yoyo: true, repeat: 1 }); voice.stop(); setTimeout(() => { closeCard(); res(i); }, 380); return; }
      const ok = i === c.correct; b.classList.add(ok ? 'right' : 'wrong'); const w = el.querySelector('.why'); w.hidden = false; w.textContent = c.whys[i]; w.className = 'why ' + (ok ? 'good' : 'meh'); speak(c.whys[i], 'grandpa');
      ok ? sound.right() : (sound.wrong(), gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }));
      gsap.from(w, { opacity: 0, y: 6, duration: 0.3 });
      if (ok) { el.querySelectorAll('.opt').forEach(x => x.disabled = true); const n = el.querySelector('.ok'); n.hidden = false; gsap.from(n, { scale: 0.8, opacity: 0, duration: 0.35, ease: 'back.out(2)' }); } else b.disabled = true;
    }));
    const ok = el.querySelector('.ok'); if (ok) ok.addEventListener('click', () => { sound.tap(); voice.stop(); closeCard(); res(); });
  });
}
function closeCard() { const el = $('#card'); el.hidden = true; el.innerHTML = ''; }

// ---------- tray ----------
function renderTray() {
  const box = $('#tray'); box.innerHTML = '';
  for (const it of tray) {
    if (it.used) continue;
    const b = document.createElement('button'); b.className = 'part' + (selected === it.uid ? ' on' : '') + (it.result != null ? (it.result ? ' yes' : ' no') : ''); b.dataset.uid = it.uid;
    b.innerHTML = `<i class="plate"><img alt="" src="${icon(it.type)}"></i><span>${PART[it.type].name}</span>${it.result != null ? `<em>${it.result ? 'glows' : 'dark'}</em>` : ''}`; b.setAttribute('aria-label', PART[it.type].name + (it.result != null ? (it.result ? ', bulb glows' : ', bulb stays dark') : ''));
    b.setAttribute('aria-pressed', selected === it.uid);
    b.addEventListener('click', () => { sound.unlock(); sound.tap(); pick(it); });
    box.appendChild(b);
    if (it.fresh) { it.fresh = false; b.classList.add('deal'); b.style.animationDelay = (0.06 * box.children.length) + 's'; b.addEventListener('animationend', () => b.classList.remove('deal'), { once: true }); }
  }
  box.hidden = !box.children.length;
}
function compatible(it) { return [...board.slots.values()].filter(s => s.accepts.includes(it.type) && (!s.item || (s.tester && isTest(s.item.type)))); }
function pick(it) {
  idle = 0; hideHand();
  if (selected === it.uid) { selected = null; renderTray(); return; }
  selected = it.uid; renderTray();
  const slots = compatible(it);
  if (slots.length === 1) placeInto(slots[0].id);
  else if (!progress.tut) tutorialStep2();
}
// The part flies from its tray card to the board, then drops into place.
function fly(uid, slotId) {
  return new Promise(res => {
    const card = $(`.part[data-uid="${uid}"] img`), st = stage.getBoundingClientRect(); const p = board.slotScreen(slotId);
    if (!card || reduceMotion) { res(); return; }
    const r = card.getBoundingClientRect(), g = card.cloneNode(); g.className = 'flyer'; Object.assign(g.style, { left: (r.left - st.left) + 'px', top: (r.top - st.top) + 'px', width: r.width + 'px', height: r.height + 'px' }); stage.appendChild(g);
    const tx = p.x / 100 * st.width - r.width / 2, ty = p.y / 100 * st.height - r.height / 2;
    gsap.timeline({ onComplete: () => { g.remove(); res(); } })
      .to(g, { left: tx, duration: 0.45, ease: 'power1.inOut' }, 0)
      .to(g, { top: Math.min(r.top - st.top, ty) - st.height * 0.12, duration: 0.22, ease: 'power2.out' }, 0).to(g, { top: ty, duration: 0.23, ease: 'power2.in' }, 0.22)
      .to(g, { scale: 0.55, opacity: 0.2, duration: 0.45 }, 0);
  });
}
async function placeInto(slotId) {
  const it = tray.find(t => t.uid === selected); if (!it) return; const s = board.slots.get(slotId);
  if (!s.accepts.includes(it.type)) return;
  selected = null; idle = 0; hideHand(); if (!progress.tut) { progress.tut = true; save(); }
  if (isTest(it.type)) {
    renderTray(); const known = tested.get(it.type);
    const g = known ? (known.glows ? 0 : 1) : await card({ kind: 'predict', q: testQ(it.type), options: ['It will glow', 'It will stay dark'] });
    if (s.item) board.remove(slotId);
    await fly(it.uid, slotId); board.place(slotId, it.type); sound.clack(); busy++; await new Promise(r => setTimeout(r, 900)); busy--;
    const b = board.brightness('bulb'), glows = b > 0.15, right = (g === 0) === glows; it.result = glows;
    renderTray(); if (known) return;
    tested.set(it.type, { glows, right }); right ? sound.right() : sound.wrong();
    const res = glows ? (b < 0.4 ? SAY.dim : SAY.glows) : SAY.dark;
    toast(`${PART[it.type].name}: ${res.charAt(0).toLowerCase() + res.slice(1).replace(/[.!]$/, '')}. ${right ? SAY.testRight : SAY.testSurprise}`, right);
    (async () => { await speak(res, 'narrator'); await speak(right ? SAY.testRight : SAY.testSurprise, 'narrator'); })();
    renderResults(); gsap.from(`#results li:last-child`, { scale: 0.6, opacity: 0, duration: 0.4, ease: 'back.out(2)' }); return;
  }
  it.used = true; await fly(it.uid, slotId); renderTray(); board.place(slotId, it.type, { flip: it.flip, open: true }); sound.clack();
}
function returnToTray(slotId) {
  const s = board.slots.get(slotId); if (!s || !s.item) return; const type = s.item.type; board.remove(slotId); sound.tap(); idle = 0;
  const t = tray.find(x => x.type === type && x.used); if (t) { t.used = false; t.fresh = true; } else tray.push({ type, uid: Math.random().toString(36).slice(2), fresh: true }); renderTray();
}
function renderResults() {
  const box = $('#results'); const yes = [], no = [];
  for (const [t, r] of tested) (r.glows ? yes : no).push(`<li><img alt="" src="${icon(t)}"><span>${PART[t].name}</span>${r.right ? '' : '<i title="Surprise">!</i>'}</li>`);
  box.innerHTML = `<div><h4>Bulb glows</h4><ul>${yes.join('') || '<li class="empty">Test something</li>'}</ul></div><div><h4>Bulb stays dark</h4><ul>${no.join('') || '<li class="empty">Test something</li>'}</ul></div>`;
}
let toastT = null;
function toast(t, ok) { const el = $('#toast'); el.textContent = t; el.className = 'toast ' + (ok ? 'ok' : 'no'); el.hidden = false; gsap.fromTo(el, { opacity: 0, y: 14, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' }); clearTimeout(toastT); toastT = setTimeout(() => gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => el.hidden = true }), 3800); }
function flashBulbs() { if (reduceMotion) return; gsap.fromTo('#flash', { opacity: 0.4 }, { opacity: 0, duration: 1 }); }

// ---------- DOM handles over the 3D board ----------
const handles = $('#handles'); const H = new Map();
function handle(key, cls, html, onClick, label) {
  let b = H.get(key); if (!b) { b = document.createElement('button'); b.addEventListener('click', e => { e.stopPropagation(); idle = 0; hideHand(); b._fn && b._fn(); }); handles.appendChild(b); H.set(key, b); gsap.from(b, { scale: 0, duration: 0.35, ease: 'back.out(2.5)' }); }
  b._fn = onClick; if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; } b.className = 'hd ' + cls; b.dataset.seen = '1'; if (label) b.setAttribute('aria-label', label); return b;
}
function updateHandles() {
  for (const b of H.values()) b.dataset.seen = '';
  if (playing && L && $('#understand').hidden && !busy) {
    const sel = tray.find(t => t.uid === selected);
    for (const s of board.slots.values()) {
      if (!s.item || (s.tester && sel && isTest(sel.type))) {
        const ok = sel && s.accepts.includes(sel.type); const p = board.slotScreen(s.id);
        const b = handle('slot:' + s.id, 'slot' + (ok ? ' ready' : '') + (s.item ? ' swap' : ''), ok ? '+' : '', () => { if (ok) { sound.tap(); placeInto(s.id); } else hint(s); }, ok ? 'Place it here' : 'Empty place');
        b.style.left = p.x + '%'; b.style.top = p.y + '%';
      }
      if (s.item && !s.item.drawing) {
        const it = s.item, p = board.partScreen(s.id, it.type === 'switch' ? 0.75 : it.type === 'cell' ? 0.95 : 0.55);
        if (!p) continue;
        if (it.type === 'switch') { const b = handle('sw:' + s.id, 'tog' + (it.open ? '' : ' on'), it.open ? '<i></i>OFF' : '<i></i>ON', () => toggleSwitch(s.id), 'Switch'); b.style.left = p.x + '%'; b.style.top = p.y + '%'; }
        else if (it.type === 'cell') { const b = handle('fl:' + s.id, 'flip', '⟲&nbsp; Turn', () => { sound.tap(); board.flip(s.id); }, 'Turn the cell around'); b.style.left = p.x + '%'; b.style.top = p.y + '%';
          if ((L.removable || []).includes(s.id)) { const q = board.partScreen(s.id, 0.2); const r = handle('rm:' + s.id, 'rm', '↩', () => returnToTray(s.id), 'Take it out'); r.style.left = (q.x + 4.2) + '%'; r.style.top = (q.y + 3) + '%'; } }
        else if (!s.tester && (L.removable || []).includes(s.id)) { const b = handle('rm:' + s.id, 'rm', '↩', () => returnToTray(s.id), 'Take it out'); b.style.left = p.x + '%'; b.style.top = p.y + '%'; }
      }
    }
  }
  for (const [k, b] of H) if (!b.dataset.seen) { b.remove(); H.delete(k); }
}
function toggleSwitch(id) { const it = board.items.get(id); if (!it) return; board.toggle(id); toggles++; it.open ? sound.on_() : sound.off(); }
function hint(s) { const t = tray.filter(x => !x.used && s.accepts.includes(x.type)); if (t.length) { selected = t[0].uid; renderTray(); toast(SAY.tapPlus, true); speak(SAY.tapPlus, 'grandpa'); } }

// ---------- tutorial hand + idle nudges ----------
const hand = $('#hand');
let handTl = null;
function hideHand() { if (handTl) { handTl.kill(); handTl = null; } hand.hidden = true; $('#tip').hidden = true; }
function at(el) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left + r.width / 2 - s.left) / s.width * 100, y: (r.top + r.height / 2 - s.top) / s.height * 100 }; }
function tip(text, p) { const t = $('#tip'); t.textContent = text; t.hidden = false; t.style.left = Math.min(80, Math.max(20, p.x)) + '%'; t.style.top = Math.max(8, p.y - 13) + '%'; gsap.fromTo(t, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3 }); }
// Point at a spot (percent of the stage) and tap it, again and again.
function pointAt(p, from) {
  hideHand(); hand.hidden = false; const set = q => { hand.style.left = q.x + '%'; hand.style.top = q.y + '%'; };
  handTl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
  if (from) { set(from); handTl.set(hand, { opacity: 0, scale: 1 }).to(hand, { opacity: 1, duration: 0.2 }).to(hand, { left: p.x + '%', top: p.y + '%', duration: 0.9, ease: 'power2.inOut' }); }
  else { set(p); handTl.set(hand, { opacity: 1 }); }
  handTl.to(hand, { scale: 0.82, duration: 0.14, ease: 'power2.in' }).to(hand.querySelector('.ring'), { scale: 1.6, opacity: 0, duration: 0.5, startAt: { scale: 0.4, opacity: 1 } }, '<').to(hand, { scale: 1, duration: 0.2 }).to(hand, { opacity: from ? 0 : 1, duration: 0.25, delay: 0.5 });
}
// First time only: show "tap the part, then tap the place".
function tutorialStep1() {
  const card = $('.tray .part:not(.yes):not(.no)'); if (!card) return; const p = at(card); pointAt(p); tip(SAY.tapPart, p); speak(SAY.tapPart, 'grandpa');
}
function tutorialStep2() {
  const b = $('.hd.slot.ready'); if (!b) { setTimeout(tutorialStep2, 120); return; } const p = at(b), c = $('.part.on'); pointAt(p, c ? at(c) : null); tip(SAY.tapPlus, p); speak(SAY.tapPlus, 'grandpa');
}
// What should the child do next? Used by idle nudges.
function nextAction() {
  const goal = ($('#goal span').textContent || '').toLowerCase();
  if (!$('#card').hidden) { const b = $('#card .ok:not([hidden])'); return b ? { el: b, text: SAY.tapCard } : null; }
  if (/switch/.test(goal) || /off, then on/.test(goal)) { const b = $('.hd.tog'); if (b) return { el: b, text: SAY.tapSwitch }; }
  if (/turn it around/.test(goal)) { const b = $('.hd.flip:last-of-type') || $('.hd.flip'); if (b) return { el: [...document.querySelectorAll('.hd.flip')].pop(), text: SAY.tapTurn }; }
  if (/take out/.test(goal)) { const b = $('.hd.rm'); if (b) return { el: b, text: SAY.tapRemove }; }
  const sel = tray.find(t => t.uid === selected);
  if (sel) { const b = $('.hd.slot.ready'); if (b) return { el: b, text: SAY.tapPlus }; }
  const parts = [...document.querySelectorAll('.tray .part')].filter(p => !p.classList.contains('yes') && !p.classList.contains('no'));
  if (parts.length) return { el: parts[parts.length - 1], text: L && L.id === 3 ? SAY.tapTest : SAY.tapPart };
  if (L && L.id === 3) { const y = $('.tray .part.yes'); if (y) return { el: y, text: SAY.tapPart }; }
  return null;
}
function nudge() {
  const n = nextAction(); if (!n || !n.el) return; nudges++; const p = at(n.el); pointAt(p); tip(n.text, p); speak(n.text, 'grandpa');
  sendGameEvent('nudgeShown', { level: L && L.id, count: nudges });
}
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { idle = 0; if (!hand.hidden && !handTl?.vars?.keep) { if (progress.tut) hideHand(); } }, true));

// ---------- house complete → what we found out → light the house ----------
async function complete() {
  setGoal(''); hideHand(); progress.done[L.id] = 1; save(); sendGameEvent('levelCompleted', { level: L.id }); sound.win(); flashBulbs();
  backGlows(L.id);
  await new Promise(r => setTimeout(r, 2200));
  const U = L.understand, box = $('#understand'); box.hidden = false; const my = run;
  box.innerHTML = `<div class="un-card"><div class="un-left"><div class="un-head"><span class="badge">${L.id}</span><div><p class="kicker">You discovered · ${L.grade}</p><h2>${L.science}</h2></div></div><ol>${U.lines.map(l => `<li>${l}</li>`).join('')}</ol></div><div class="un-right"><div class="un-quiz" hidden></div><div class="un-foot"><button class="chip un-skip">Skip ›</button><button class="btn primary un-next" hidden>Light up house ${L.id} ›</button></div></div></div>`;
  gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.4 }); gsap.fromTo(box.querySelector('.un-card'), { y: 40, scale: 0.96 }, { y: 0, scale: 1, duration: 0.6, ease: 'power3.out' });
  gsap.from(box.querySelector('.badge'), { scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(2)', delay: 0.2 });
  let skip = false; box.querySelector('.un-skip').addEventListener('click', () => { skip = true; voice.stop(); box.querySelectorAll('li').forEach(l => l.classList.add('on')); });
  const lis = box.querySelectorAll('li');
  for (let i = 0; i < lis.length && !skip; i++) { if (my !== run || box.hidden) return; lis[i].classList.add('on'); gsap.from(lis[i], { x: -14, duration: 0.4 }); await speak(U.lines[i], 'grandpa'); await new Promise(r => setTimeout(r, 450)); }
  box.querySelectorAll('li').forEach(l => l.classList.add('on')); box.querySelector('.un-skip').remove();
  const Q = U.quiz, qb = box.querySelector('.un-quiz'); qb.hidden = false; const uc = box.querySelector('.un-card'); const st = uc.getBoundingClientRect(); uc.classList.add('two'); gsap.from(uc, { width: st.width, duration: 0.5, ease: 'power2.inOut', clearProps: 'width' });
  qb.innerHTML = `<p class="kicker">In real life</p><h3>${Q.q}</h3><div class="opts">${Q.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${o}</button>`).join('')}</div><p class="why" hidden></p>`;
  gsap.fromTo(qb, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4 }); gsap.from(qb.querySelectorAll('.opt'), { opacity: 0, y: 10, stagger: 0.07, delay: 0.2 }); speak(Q.q, 'pema');
  qb.scrollIntoView && qb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  let tries = 0;
  qb.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, ok = i === Q.correct; tries++; b.classList.add(ok ? 'right' : 'wrong'); const w = qb.querySelector('.why'); w.hidden = false; w.textContent = Q.why[i]; w.className = 'why ' + (ok ? 'good' : 'meh'); speak(Q.why[i], 'grandpa'); ok ? sound.right() : sound.wrong();
    if (!ok) gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
    if (ok) { sendGameEvent('quizAnswered', { level: L.id, firstTry: tries === 1 }); qb.querySelectorAll('.opt').forEach(x => x.disabled = true); const n = box.querySelector('.un-next'); n.hidden = false; gsap.fromTo(n, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }); n.scrollIntoView && n.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } else b.disabled = true; }));
  box.querySelector('.un-next').addEventListener('click', () => { sound.tap(); voice.stop(); const id = L.id; cut(() => { box.hidden = true; openMap(id); }, bulbAt()); });
}

let mapFx = false;
// ---------- the payoff behind the board ----------
// During play the valley painting is shifted so its houses sit just above the table; their windows glow
// for every house already lit, and the house you just finished lights up behind the board.
const PLAY_BG = { scale: 1.2, top: -36 }; // background-size 120%, offset −36% of the stage height
const toPlay = ([x, y]) => ({ x: (x - 50) * PLAY_BG.scale + 50, y: PLAY_BG.top + y * PLAY_BG.scale });
function backGlows(justLit) {
  const host = $('#back-glows'); host.innerHTML = '';
  HOUSES.forEach((h, i) => { const lv = LEVELS[i]; if (!lv || !progress.done[lv.id]) return; const p = toPlay(h), g = document.createElement('i'); g.className = 'glow on'; g.style.left = p.x + '%'; g.style.top = p.y + '%'; host.appendChild(g);
    if (lv.id === justLit) { g.classList.remove('on'); const r = document.createElement('i'); r.className = 'rays'; r.style.left = p.x + '%'; r.style.top = p.y + '%'; host.appendChild(r);
      setTimeout(() => { g.classList.add('on'); sound.on_(); gsap.fromTo(r, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, rotate: 20, duration: 1, ease: 'power2.out', onComplete: () => gsap.to(r, { opacity: 0, duration: 0.8, onComplete: () => r.remove() }) }); }, 500); } });
}
function bulbAt() { const p = board.items.has('bulb') ? board.partScreen('bulb', 1.2) : null; return p || { x: 50, y: 40 }; }

// ---------- the village (level select + the payoff) ----------
function openMap(justLit) {
  show('s-map'); if (!mapFx) { mapFx = true; sky($('#map .layer'), 15); fireflies($('#map .layer')); } const m = $('#map .layer'); m.querySelectorAll('.house, .glow, .rays').forEach(x => x.remove()); $('#finale').hidden = true;
  const doneN = LEVELS.filter(l => progress.done[l.id]).length, all = doneN === LEVELS.length;
  HOUSES.forEach(([x, y], i) => {
    const lv = LEVELS[i], lit = lv && progress.done[lv.id], open = lv && (i === 0 || progress.done[LEVELS[i - 1].id] || lit);
    const g = document.createElement('i'); g.className = 'glow' + (lit ? ' on' : ''); g.style.left = x + '%'; g.style.top = y + '%'; m.appendChild(g);
    if (!lv) return;
    const b = document.createElement('button'); b.className = 'house' + (lit ? ' lit' : '') + (open ? '' : ' locked') + (open && !lit ? ' next' : ''); b.disabled = !open; b.style.left = x + '%'; b.style.top = (y - 7) + '%';
    b.innerHTML = `<span>${lit ? '✓' : lv.id}</span><b>${lv.title}</b>`; b.setAttribute('aria-label', `House ${lv.id}: ${lv.title}${lit ? ', lit' : open ? '' : ', locked'}`);
    b.addEventListener('click', () => { sound.unlock(); sound.tap(); cut(() => beat(lv.id), { x, y }); }); m.appendChild(b);
    if (lit && lv.id === justLit) { g.classList.remove('on'); b.classList.remove('lit'); b.querySelector('span').textContent = lv.id; lightUp(g, b, x, y, lv.id); }
  });
  $('#map-count').textContent = `${doneN} of ${LEVELS.length} houses lit`;
  const nxt = LEVELS.find(l => !progress.done[l.id]); const btn = $('#map-next');
  btn.textContent = nxt ? (doneN ? `Next: ${nxt.title} ›` : `Start: ${nxt.title} ›`) : 'Play again ›'; btn.onclick = () => { sound.unlock(); sound.tap(); const i = LEVELS.indexOf(nxt || LEVELS[0]); cut(() => beat((nxt || LEVELS[0]).id), { x: HOUSES[i][0], y: HOUSES[i][1] }); };
  if (!justLit) gsap.fromTo('#map .layer', { scale: 1.06 }, { scale: 1, duration: 2.4, ease: 'power2.out' }); else gsap.set('#map .layer', { scale: 1 });
  gsap.fromTo('#s-map .map-bar > *', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.4, delay: 0.3, overwrite: true, clearProps: 'transform,opacity' });
  if (all && justLit) setTimeout(finale, 2600);
}
// The camera leans in, the window glows, rays and a ring of light.
function lightUp(g, b, x, y, n) {
  const m = $('#map .layer'), rays = document.createElement('i'); rays.className = 'rays'; rays.style.left = x + '%'; rays.style.top = y + '%'; m.appendChild(rays);
  gsap.set(m, { transformOrigin: `${x}% ${y}%` });
  gsap.timeline({ delay: 0.6 })
    .to(m, { scale: 1.6, duration: 1.3, ease: 'power2.inOut' }, 0)
    .add(() => { g.classList.add('on'); sound.on_(); }, 1.1)
    .fromTo(rays, { opacity: 0, scale: 0.3, rotate: 0 }, { opacity: 1, scale: 1, rotate: 25, duration: 1.2, ease: 'power2.out' }, 1.1).to(rays, { opacity: 0, duration: 0.8 }, 2.5)
    .add(() => { speak(SAY.lit, 'pema'); b.classList.add('lit'); b.querySelector('span').textContent = '✓'; gsap.fromTo(b.querySelector('span'), { scale: 0.4 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }); }, 1.4)
    .to(m, { scale: 1, duration: 1.4, ease: 'power2.inOut' }, 2.8)
    .add(() => rays.remove());
}
// All houses lit: the rest of the valley and the school come on, then a little celebration.
async function finale() {
  const m = $('#map .layer'); EXTRA.forEach(([x, y], k) => { const g = document.createElement('i'); g.className = 'glow'; g.style.left = x + '%'; g.style.top = y + '%'; m.appendChild(g); setTimeout(() => { g.classList.add('on'); sound.tone && sound.tone(520 + k * 60, 0.4, 'sine', 0.04); }, 300 + k * 280); });
  sound.win(); const f = $('#finale'); f.hidden = false; gsap.fromTo(f, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 2.6 });
  gsap.from('#finale h2, #finale p, #finale .row', { y: 20, opacity: 0, stagger: 0.15, delay: 2.9 });
  sendGameEvent('explorationActivityCompleted', {});
  await new Promise(r => setTimeout(r, 3000)); await speak(SAY.finale[0], 'narrator'); await speak(SAY.finale[1], 'pema'); await speak(SAY.finale[2], 'grandpa');
}

// ---------- story ----------
let scene = null;
function hook() {
  show('s-story'); const root = $('#s-story'); if (scene) scene.stop();
  scene = playValley({ root, speak, onDone: () => { scene = playScene({ root, place: 'Grandpa’s room', lines: HOOK.lines, props: HOOK.prop, label: HOOK.label, icon, speak, sound, last: 'Open the box ›',
    onDone: () => { progress.story = true; save(); beat(1); } }); } });
}
function beat(id) {
  const lv = LEVELS.find(l => l.id === id); if (!lv.beat) return startLevel(id);
  show('s-story'); const root = $('#s-story'); if (scene) scene.stop();
  voice.prefetch(lv.beat.lines.map(([w, t]) => [w, t]));
  scene = playScene({ root, place: lv.beat.place, lines: lv.beat.lines, props: lv.beat.prop, label: lv.beat.label, icon, speak, sound, onDone: () => cut(() => startLevel(id), { x: 50, y: 40 }) });
}

// ---------- buttons ----------
function go() { sound.unlock(); sound.tap(); sendGameEvent('explorationActivityStarted', {}); cut(() => (progress.story ? openMap() : hook()), { x: 50, y: 72 }); }
// Unlock voice + sounds on the first tap or key press anywhere (Safari/iOS block audio started later otherwise).
const unlockAudio = () => { voice.unlock(); sound.unlock(); };
['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
$('#btn-play').addEventListener('click', go);
$('#btn-story').addEventListener('click', () => { sound.unlock(); sound.tap(); hook(); });
$('#btn-back').addEventListener('click', back);
$('#btn-reset').addEventListener('click', () => { sound.tap(); startLevel(L.id); });
$('#btn-current').addEventListener('click', e => { sound.tap(); board.showCurrent = !board.showCurrent; e.currentTarget.setAttribute('aria-pressed', board.showCurrent); });
$('#map-home').addEventListener('click', () => { sound.tap(); voice.stop(); show('s-title'); });
$('#finale-again').addEventListener('click', () => { sound.tap(); progress.done = {}; save(); $('#finale').hidden = true; openMap(); });
$('#finale-close').addEventListener('click', () => { sound.tap(); $('#finale').hidden = true; });
document.querySelectorAll('.btn-voice').forEach(b => b.addEventListener('click', () => { voice.on = !voice.on; progress.voice = voice.on; save(); if (!voice.on) voice.stop(); syncToggles(); sound.tap(); }));
document.querySelectorAll('.btn-sfx').forEach(b => b.addEventListener('click', () => { sound.on = !sound.on; progress.sfx = sound.on; save(); syncToggles(); sound.tap(); }));
function syncToggles() { document.querySelectorAll('.btn-voice').forEach(b => { b.setAttribute('aria-pressed', voice.on); b.title = voice.on ? 'Voice on' : 'Voice off'; }); document.querySelectorAll('.btn-sfx').forEach(b => { b.setAttribute('aria-pressed', sound.on); b.title = sound.on ? 'Sounds on' : 'Sounds off'; }); }
syncToggles();
// Back: from a house to the village; from the village to the title. Hosts can call window.__luv.back().
function back() { sound.tap(); voice.stop(); run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; closeCard(); if (scene) { scene.stop(); scene = null; }
  if (!$('#s-play').hidden || !$('#s-story').hidden) openMap(); else if (!$('#s-map').hidden) show('s-title'); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#teacher').hidden) $('#teacher').hidden = true; else back(); } if ((e.key === 't' || e.key === 'T') && !e.target.closest('input')) teacher();
  if ((e.key === 'q' || e.key === 'Q') && !e.target.closest('input')) { if ($('#teacher').hidden) teacher(); else $('#teacher').hidden = true; } });
// QA: corner button (and the Q key) opens the jump panel on any screen.
$('#qa-btn').addEventListener('click', e => { e.stopPropagation(); if ($('#teacher').hidden) teacher(); else $('#teacher').hidden = true; });
// ---------- full screen ----------
const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
document.querySelectorAll('.btn-fs').forEach(b => { if (!fsOK) b.hidden = true; b.addEventListener('click', () => { sound.tap(); const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => {}); }); });
// ---------- teacher shortcuts (press T, or hold the title for 2 s) ----------
function teacher() { const t = $('#teacher'); t.hidden = false; gsap.fromTo(t.querySelector('.t-card'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }); }
$('#teacher .t-close').addEventListener('click', () => { $('#teacher').hidden = true; });
$('#teacher').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go; $('#teacher').hidden = true; sound.unlock(); voice.stop(); run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; closeCard(); $('#understand').hidden = true; if (scene) { scene.stop(); scene = null; }
  if (g === 'story') hook(); else if (g === 'map') openMap(); else if (g === 'finale') { LEVELS.forEach(l => progress.done[l.id] = 1); save(); openMap(LEVELS[LEVELS.length - 1].id); } else if (g === 'reset') { progress.done = {}; progress.story = false; progress.tut = false; save(); show('s-title'); } else startLevel(+g); });
{ let holdT = null; const h1 = $('.title-box h1'); h1.addEventListener('pointerdown', () => { holdT = setTimeout(teacher, 2000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h1.addEventListener(ev, () => clearTimeout(holdT))); }
// Tapping the 3D switch or a cell works too, not only their buttons.
stage.addEventListener('click', e => {
  if (!playing || busy || e.target.closest('button, .card, .un-card')) return; const r = stage.getBoundingClientRect();
  const hit = board.pickPart((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); if (!hit) return;
  const s = board.slots.get(hit.id); if (!s) return; idle = 0; hideHand();
  if (hit.type === 'switch') toggleSwitch(hit.id); else if (hit.type === 'cell') { sound.tap(); board.flip(hit.id); }
});

// ---------- loop (pauses when the tab is hidden; drops quality on slow devices) ----------
let last = 0, slow = 0, frames = 0, paused = false, drew = false;
document.addEventListener('visibilitychange', () => { paused = document.hidden; if (paused) voice.stop(); });
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
  if (!playing || paused) { drew = false; return; }
  board.frame(dt); updateHandles(); checkWaits();
  if (L && L.meter) { const b = Math.min(1, board.brightness('bulb') / 1.15); $('#meter .fill').style.height = (b * 100) + '%'; }
  // Idle nudge: 8 s without a touch while something needs doing.
  if ($('#understand').hidden && !busy && $('#say').hidden) { idle += dt; if (idle > (nudges ? 10 : 8) && hand.hidden) { idle = 0; nudge(); } }
  // Adaptive quality: if the first few seconds run slowly, turn off shadows and lower the resolution.
  // dt measures the frame before, so only count it when that frame actually drew (idle frames are free).
  if (drew && !board.low && frames < 60) { frames++; if (dt > 1 / 35) slow++; if (frames === 60 && slow > 30) { board.setQuality(true); dprCap = 1; size(); } }
  drew = board.drew;
}

// ---------- boot: preload art with a progress bar ----------
const pre = [IMG.valley, IMG.room, IMG.grandpa_anim, IMG.pema_anim, IMG.hand, ...Object.values(ICON)];
let loaded = 0; const bar = $('#splash i');
Promise.all(pre.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { loaded++; if (bar) bar.style.width = (loaded / pre.length * 100) + '%'; r(); }; i.src = u; }))).then(() => {
  size();
  document.documentElement.style.setProperty('--valley', `url(${IMG.valley})`); hand.querySelector('.f').style.backgroundImage = `url(${IMG.hand})`;
  const sp = $('#splash'); gsap.to(sp, { opacity: 0, duration: 0.4, onComplete: () => sp.remove() }); show('s-title'); sky($('#s-title'), 16); setTimeout(() => board.warm(), 600);
  gsap.from('.title-box > *', { y: 24, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out' });
  requestAnimationFrame(frame);
});
addEventListener('error', e => console.warn('LUV error', e.message));
window.__luv = { startLevel, openMap, beat, hook, back, board, get L() { return L; }, progress, voice };
