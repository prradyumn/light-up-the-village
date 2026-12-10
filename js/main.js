// Electric Circuits Lab: a circuit simulation for NCERT Classes 6–7. Predict (+ reason) → Do → Observe → Explain.
// Plain JavaScript + CSS, Three.js and GSAP vendored. No other libraries.
import { gsap } from './lib/gsap.min.js';
import { Board, PART, isTest } from './board.js';
import { LEVELS } from './levels.js';
import { IMG, ICON } from './assets.js';
import { Sound } from './audio.js';
import { Voice } from './voice.js';
import { SAY, testQ } from './lines.js';
import { t, setLang, lang, applyStatic } from './i18n.js';
import { SYM } from './symbols.js';

const $ = s => document.querySelector(s);
const sound = new Sound(), voice = new Voice();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let progress = { done: {}, tut: false, voice: true, sfx: true, lang: 'en', stats: {} };
try { const p = JSON.parse(localStorage.getItem('luv-progress') || 'null'); if (p) progress = { ...progress, ...p }; } catch (e) {}
if (!progress.stats) progress.stats = {};
const save = () => { try { localStorage.setItem('luv-progress', JSON.stringify(progress)); } catch (e) {} };
voice.on = progress.voice !== false; sound.on = progress.sfx !== false;
setLang(new URLSearchParams(location.search).get('lang') || progress.lang);
function sendGameEvent(functionName, args = {}) { const msg = { functionName, args }; try { if (window.AndroidBridge && window.AndroidBridge.postMessage) window.AndroidBridge.postMessage(JSON.stringify(msg)); } catch (e) {} try { window.parent !== window && window.parent.postMessage(msg, '*'); } catch (e) {} }

// ---------- voice + captions ----------
// speak(text) plays the line (English source text, translated here) and resolves when it ends. speak('') stops.
function speak(text) { if (!text) { voice.stop(); return Promise.resolve(); } const s = t(text); $('#live').textContent = s; return voice.play(s, lang === 'hi' ? 'hindi' : 'narrator'); }

// ---------- board ----------
const stage = $('#stage');
let board;
try { board = new Board(stage); } catch (e) { noGL(); throw e; }
function noGL() { $('#splash').innerHTML = `<b>${t('Electric Circuits Lab')}</b><span>${t('This device can’t show 3D graphics. Try a newer browser, or turn on hardware acceleration.')}</span>`; }
stage.prepend($('#backdrop'));
const ICONS = {}; const icon = k => ICONS[k] || (ICONS[k] = ICON[k]);
const pname = type => t(PART[type].name);
let dprCap = 1.75;
function size() { const r = stage.getBoundingClientRect(); if (!r.width) return; board.size(r.width, r.height, Math.min(dprCap, devicePixelRatio || 1)); }
new ResizeObserver(size).observe(stage);
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); board.par.tx = (e.clientX - r.left) / r.width - 0.5; board.par.ty = (e.clientY - r.top) / r.height - 0.5; });
board.onLight = () => { sound.on_(); flashBulbs(); };

// ---------- play state ----------
let L = null, tray = [], selected = null, toggles = 0, tested = new Map(), playing = false, waits = [], lastPred = null, run = 0, busy = 0, idle = 0, nudges = 0;
// This attempt's scores (saved when the activity's check question is answered).
let S = null;
const screens = () => document.querySelectorAll('.screen');
function show(id) {
  screens().forEach(s => s.hidden = s.id !== id); playing = id === 's-play'; hideHand(); stage.classList.toggle('in-play', id === 's-play'); stage.dataset.screen = id;
  if (!reduceMotion) gsap.fromTo('#' + id, { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: 'opacity' });
}

function startLevel(id) {
  run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; voice.stop();
  L = LEVELS.find(l => l.id === id); show('s-play'); $('#understand').hidden = true; closeCard();
  board.load(L); tray = []; selected = null; toggles = 0; tested = new Map(); lastPred = null; idle = 0; nudges = 0;
  S = { p: 0, pn: 0, r: 0, rn: 0 };
  $('#lv-n').textContent = t('Activity {0} of {1}', L.id, LEVELS.length); $('#lv-title').textContent = t(L.title);
  $('#results').hidden = true; $('#results').innerHTML = ''; $('#meter').hidden = !L.meter; $('#meter .marks').innerHTML = '';
  $('#pred-chip').hidden = true; renderTray(); syncLegend();
  gsap.fromTo('#s-play .hud, #s-play .tools, #panel', { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 });
  sendGameEvent('levelStarted', { level: id });
  const my = run, G = makeG(my);
  // Engage first: a real-life question, the aim, and (activity 1) safety. Then the activity itself.
  step('hook', L.hook);
  G.wait(250).then(() => G.info(L.hook, 'hook')).then(() => G.info(L.aim, 'aim')).then(() => L.safety && G.info(SAY.safety, 'safety'))
    .then(() => L.run(G)).then(() => { if (my === run) complete(); }).catch(e => { if (e !== 'cancel') console.error(e); });
}

// ---------- the script API each activity uses ----------
function makeG(my) {
  const live = () => { if (my !== run) throw 'cancel'; };
  const wait = ms => new Promise((res, rej) => { const w = { reject: rej }; waits.push(w); setTimeout(() => { waits = waits.filter(x => x !== w); my === run ? res() : rej('cancel'); }, ms); });
  const until = fn => new Promise((res, rej) => { const w = { fn, res, reject: rej }; waits.push(w); });
  return {
    wait, until,
    // A short note in the panel, read aloud; carries on when the voice ends.
    async info(text, kind = 'observe') { live(); await note(text, kind); live(); },
    goal(text, how) { live(); setGoal(text, how); },
    tray(items) { live(); for (const it of items) tray.push({ ...it, uid: Math.random().toString(36).slice(2), fresh: true }); renderTray(); },
    count: type => [...board.slots.values()].filter(s => s.item && s.item.type === type && !s.item.drawing).length,
    has: (slot, type) => { const s = board.slots.get(slot); return !!(s && s.item && (!type || s.item.type === type)); },
    lit: id => board.brightness(id) > 0.15,
    bright: id => board.brightness(id),
    toggles: () => toggles,
    tested: () => tested.size,
    swapBulb(id, fused) { live(); board.swapBulb(id, fused); sound.clack(); },
    // Swap the board for a new layout (same physics), with some slots already filled: { slotId: type }.
    relayout(def, placed = {}) { live(); hideHand(); board.load({ ...def, crocs: def.crocs || [] }); for (const [slot, type] of Object.entries(placed)) board.place(slot, type, { open: true }); sound.clack(); },
    showDots() { board.showCurrent = true; $('#btn-current').setAttribute('aria-pressed', true); syncLegend(); },
    focus: async (id, label) => { live(); busy++; await board.focus(id); live(); if (label) { const c = document.createElement('div'); c.className = 'callout'; c.textContent = t(label); c.id = 'callout'; $('#s-play').appendChild(c); const it = board.items.get(id); const q = board.partScreen(id, (it.obj.userData.lampTop || 1) + 0.02); c.style.left = q.x + '%'; c.style.top = (q.y - 6) + '%'; gsap.from(c, { opacity: 0, y: 10, scale: 0.8, duration: 0.45, ease: 'back.out(2)' }); } },
    unfocus: async () => { const c = $('#callout'); if (c) c.remove(); await board.unfocus(); busy = Math.max(0, busy - 1); live(); },
    cheer() { flashBulbs(); },
    showResults(on) { const r = $('#results'); r.hidden = !on; renderResults(); if (on) gsap.from(r, { opacity: 0, x: -20, duration: 0.4 }); },
    mark(label) { const b = Math.min(1, board.brightness('bulb') / 1.15); const m = document.createElement('i'); m.style.bottom = (b * 100) + '%'; m.textContent = t(label); $('#meter .marks').appendChild(m); gsap.from(m, { opacity: 0, x: -10, duration: 0.4 }); },
    // Predict, then (if given) choose a reason. Neither is marked until the learner has seen what happens.
    async predict(q, options, correct, reason) {
      live(); step('predict', 'What do you think will happen? Choose your answer.');
      const i = await card({ kind: 'predict', q, options }); live();
      let ri = null;
      if (reason) { step('predict', 'Now choose the reason for your answer.'); ri = await card({ kind: 'reason', q: SAY.why, pre: options[i], options: reason.options }); live(); }
      lastPred = { q, options, i, correct, reason, ri };
      S.pn++; if (i === correct) S.p++; if (reason) { S.rn++; if (ri === reason.correct) S.r++; }
      const c = $('#pred-chip'); c.innerHTML = `<b>${t('Your prediction:')}</b> ${t(options[i])}`; c.hidden = false; gsap.fromTo(c, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.3 });
      sendGameEvent('prediction', { level: L.id, correct: i === correct, reasonCorrect: reason ? ri === reason.correct : null }); return i;
    },
    // hold = true: this observation is not the test of the prediction yet, so the verdict waits for the next one.
    async observe(_, text, hold) {
      live(); const p = hold ? null : lastPred; if (!hold) $('#pred-chip').hidden = true; step('observe', 'Look at the board and read what happened.');
      let head = '', say = [];
      if (p) {
        const ok = p.i === p.correct;
        head += ok ? `<p class="verdict good">✓ ${t('You predicted “{0}”.', t(p.options[p.i]))} ${t(SAY.right)}</p>` : `<p class="verdict meh">${t('You predicted “{0}”.', t(p.options[p.i]))} ${t(SAY.wrong)}</p>`;
        say.push(ok ? SAY.right : SAY.wrong); ok ? sound.right() : sound.wrong();
        if (p.reason) {
          const rok = p.ri === p.reason.correct, best = p.reason.options[p.reason.correct];
          head += rok ? `<p class="verdict reason good">✓ ${t(SAY.reasonRight)}</p>` : `<p class="verdict reason meh"><b>${t('Best reason:')}</b> ${t(best)}</p>`;
          say.push(...(rok ? [SAY.reasonRight] : [SAY.reasonWrong, best]));
        }
      }
      await card({ kind: 'observe', html: head + `<p>${t(text)}</p>`, ok: 'Got it ›', say: [...say, text] }); if (!hold) lastPred = null; live();
    },
    async ask(q, options, correct, whys) { live(); step('explain', 'Think about it, then choose the best answer.'); await card({ kind: 'ask', q, options, correct, whys }); live(); },
    async button(label) { live(); await card({ kind: 'button', ok: label }); live(); },
  };
}
function checkWaits() { for (const w of waits.slice()) if (w.fn) { let ok = false; try { ok = w.fn(); } catch (e) {} if (ok) { waits = waits.filter(x => x !== w); w.res(); } } }

// ---------- the instruction panel: which stage we are at, what to do, and how ----------
const STEP_KICK = { hook: 'Think about this', aim: 'Aim of this activity', safety: 'Safety first', predict: 'Step: Predict', do: 'Step: Do', observe: 'Step: Observe', explain: 'Step: Explain' };
function step(phase, text, how) {
  const panel = $('#panel'); panel.dataset.phase = phase; panel.dataset.goal = phase === 'do' ? text : ''; idle = 0;
  panel.querySelectorAll('#steps li').forEach(li => { li.classList.toggle('on', li.dataset.p === phase); });
  $('#step-kick').textContent = t(STEP_KICK[phase] || ''); $('#step-text').textContent = t(text || '');
  const h = $('#step-how'); h.hidden = !how; h.querySelector('span').textContent = t(how || ''); h.classList.remove('nudge');
  gsap.fromTo('#step-text, #step-how', { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06 });
}
function setGoal(text, how) {
  if (!text) return; step('do', text, how);
  if (!progress.tut && L && L.id === 1 && tray.some(x => !x.used)) setTimeout(() => { if (!progress.tut && !selected && $('#card').hidden && playing) tutorialStep1(); }, 1600);
  speak(text);
}
// A note in the panel, read aloud. Waits for the voice (or reading time when the voice is off).
let noteRes = null;
function note(text, kind) {
  step(['hook', 'aim', 'safety'].includes(kind) ? kind : 'observe', text);
  return new Promise(res => { noteRes = res; const t0 = performance.now(); const min = voice.on ? 700 : t(text).split(' ').length * 300 + 1200;
    speak(text).then(() => setTimeout(() => { if (noteRes === res) { noteRes = null; res(); } }, Math.max(300, min - (performance.now() - t0)))); });
}

// ---------- cards (predict / reason / observe / ask) ----------
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const opts = list => `<div class="opts">${list.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'ABC'[i]}</span>${t(o)}</button>`).join('')}</div>`;
function card(c) {
  const el = $('#card'); el.className = 'card ' + c.kind; el.hidden = false; hideHand(); idle = 0;
  if (c.kind === 'predict') el.innerHTML = `<p class="kicker"><i class="ic q"></i>${t('Predict')}</p><h3>${t(c.q)}</h3>${opts(c.options)}`;
  if (c.kind === 'reason') el.innerHTML = `<p class="kicker"><i class="ic q"></i>${t('Predict: your reason')}</p><p class="pre"><b>${t('Your prediction:')}</b> ${t(c.pre)}</p><h3>${t(c.q)}</h3>${opts(c.options)}`;
  if (c.kind === 'observe') el.innerHTML = `<p class="kicker"><i class="ic eye"></i>${t('Observe')}</p>${c.html}<button class="btn primary ok">${t(c.ok)}</button>`;
  if (c.kind === 'button') el.innerHTML = `<button class="btn primary ok">${t(c.ok)}</button>`;
  if (c.kind === 'ask') el.innerHTML = `<p class="kicker"><i class="ic q"></i>${t('Explain')}</p><h3>${t(c.q)}</h3>${opts(c.options)}<p class="why" hidden></p><button class="btn primary ok" hidden>${t('Next ›')}</button>`;
  const lines = c.say || (['predict', 'reason', 'ask'].includes(c.kind) ? [c.q] : []);
  if (lines.length) { const k = el.querySelector('.kicker'); const rb = document.createElement('button'); rb.className = 'replay'; rb.setAttribute('aria-label', t('Hear it again')); rb.innerHTML = SPK; rb.addEventListener('click', async () => { sound.tap(); for (const s of lines) { if (el.hidden) return; await speak(s); } }); k.appendChild(rb); }
  gsap.fromTo(el, { opacity: 0, x: 40, rotate: 1.5 }, { opacity: 1, x: 0, rotate: 0, duration: 0.45, ease: 'power3.out' });
  gsap.from(el.querySelectorAll('.opt, .verdict, p:not(.kicker), .ok:not([hidden])'), { opacity: 0, y: 10, duration: 0.3, stagger: 0.06, delay: 0.15 });
  if (['predict', 'reason', 'ask'].includes(c.kind)) speak(c.q);
  if (c.say) (async () => { for (const s of c.say) { if (el.hidden) return; await speak(s); } })();
  return new Promise(res => {
    el.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i; sound.tap(); idle = 0;
      if (c.kind === 'predict' || c.kind === 'reason') { b.classList.add('picked'); el.querySelectorAll('.opt').forEach(x => x.disabled = true); gsap.to(b, { scale: 1.03, duration: 0.12, yoyo: true, repeat: 1 }); voice.stop(); setTimeout(() => { closeCard(); res(i); }, 380); return; }
      const ok = i === c.correct; b.classList.add(ok ? 'right' : 'wrong'); const w = el.querySelector('.why'); w.hidden = false; w.textContent = t(c.whys[i]); w.className = 'why ' + (ok ? 'good' : 'meh'); speak(c.whys[i]);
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
    b.innerHTML = `<i class="plate"><img alt="" src="${icon(it.type)}"></i><span>${pname(it.type)}</span>${it.result != null ? `<em>${t(it.result ? 'glows' : 'dark')}</em>` : ''}`; b.setAttribute('aria-label', pname(it.type) + (it.result != null ? ', ' + t(it.result ? 'bulb glows' : 'bulb stays dark') : ''));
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
  const it = tray.find(x => x.uid === selected); if (!it) return; const s = board.slots.get(slotId);
  if (!s.accepts.includes(it.type)) return;
  selected = null; idle = 0; hideHand(); if (!progress.tut) { progress.tut = true; save(); }
  if (isTest(it.type)) {
    renderTray(); const known = tested.get(it.type);
    const g = known ? (known.glows ? 0 : 1) : await card({ kind: 'predict', q: testQ(it.type), options: ['It will glow', 'It will stay dark'] });
    if (s.item) board.remove(slotId);
    await fly(it.uid, slotId); board.place(slotId, it.type); sound.clack(); busy++; await new Promise(r => setTimeout(r, 900)); busy--;
    const b = board.brightness('bulb'), glows = b > 0.15, right = (g === 0) === glows; it.result = glows;
    renderTray(); if (known) return;
    tested.set(it.type, { glows, right }); right ? sound.right() : sound.wrong(); S.pn++; if (right) S.p++;
    const res = glows ? (b < 0.4 ? SAY.dim : SAY.glows) : SAY.dark;
    toast(`${pname(it.type)}: ${t(res)} ${t(right ? SAY.testRight : SAY.testSurprise)}`, right);
    (async () => { await speak(res); await speak(right ? SAY.testRight : SAY.testSurprise); })();
    renderResults(); gsap.from(`#results li:last-child`, { scale: 0.6, opacity: 0, duration: 0.4, ease: 'back.out(2)' }); return;
  }
  it.used = true; await fly(it.uid, slotId); renderTray(); board.place(slotId, it.type, { flip: it.flip, open: true }); sound.clack();
}
function returnToTray(slotId) {
  const s = board.slots.get(slotId); if (!s || !s.item) return; const type = s.item.type; board.remove(slotId); sound.tap(); idle = 0;
  const x = tray.find(y => y.type === type && y.used); if (x) { x.used = false; x.fresh = true; } else tray.push({ type, uid: Math.random().toString(36).slice(2), fresh: true }); renderTray();
}
function renderResults() {
  const box = $('#results'); const yes = [], no = [];
  for (const [k, r] of tested) (r.glows ? yes : no).push(`<li title="${pname(k)}"><img alt="${pname(k)}" src="${icon(k)}"><span>${pname(k)}</span>${r.right ? '' : `<i title="${t('Surprise!')}">!</i>`}</li>`);
  const empty = `<li class="empty">${t('Test something')}</li>`;
  box.innerHTML = `<div><h4>${t('Bulb glows')}</h4><ul>${yes.join('') || empty}</ul></div><div><h4>${t('Bulb stays dark')}</h4><ul>${no.join('') || empty}</ul></div>`;
}
let toastT = null;
function toast(text, ok) { const el = $('#toast'); el.textContent = text; el.className = 'toast ' + (ok ? 'ok' : 'no'); el.hidden = false; gsap.fromTo(el, { opacity: 0, y: 14, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' }); clearTimeout(toastT); toastT = setTimeout(() => gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => el.hidden = true }), 3800); }
function flashBulbs() { if (reduceMotion) return; gsap.fromTo('#flash', { opacity: 0.4 }, { opacity: 0, duration: 1 }); }

// ---------- DOM handles over the 3D board ----------
const handles = $('#handles'); const H = new Map();
function handle(key, cls, html, onClick, label) {
  let b = H.get(key); if (!b) { b = document.createElement('button'); b.addEventListener('click', e => { e.stopPropagation(); idle = 0; hideHand(); b._fn && b._fn(); }); handles.appendChild(b); H.set(key, b); gsap.from(b, { scale: 0, duration: 0.35, ease: 'back.out(2.5)' }); }
  b._fn = onClick; if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; } b.className = 'hd ' + cls; b.dataset.seen = '1'; if (label) b.setAttribute('aria-label', t(label)); return b;
}
function updateHandles() {
  for (const b of H.values()) b.dataset.seen = '';
  if (playing && L && $('#understand').hidden && !busy) {
    const sel = tray.find(x => x.uid === selected);
    for (const s of board.slots.values()) {
      if (!s.item || (s.tester && sel && isTest(sel.type))) {
        const ok = sel && s.accepts.includes(sel.type); const p = board.slotScreen(s.id);
        const b = handle('slot:' + s.id, 'slot' + (ok ? ' ready' : '') + (s.item ? ' swap' : ''), ok ? '+' : '', () => { if (ok) { sound.tap(); placeInto(s.id); } else hint(s); }, ok ? 'Place it here' : 'Empty place');
        b.style.left = p.x + '%'; b.style.top = p.y + '%';
      }
      if (s.item && !s.item.drawing) {
        const it = s.item, p = board.partScreen(s.id, it.type === 'switch' ? 0.75 : it.type === 'cell' ? 0.95 : 0.55);
        if (!p) continue;
        if (it.type === 'switch') { const b = handle('sw:' + s.id, 'tog' + (it.open ? '' : ' on'), `<i></i>${t(it.open ? 'OFF' : 'ON')}`, () => toggleSwitch(s.id), 'Switch'); b.style.left = p.x + '%'; b.style.top = p.y + '%'; }
        else if (it.type === 'cell') { const b = handle('fl:' + s.id, 'flip', `⟲&nbsp; ${t('Turn')}`, () => { sound.tap(); board.flip(s.id); }, 'Turn the cell around'); b.style.left = p.x + '%'; b.style.top = p.y + '%'; }
        else if (!s.tester && (L.removable || []).includes(s.id)) { const b = handle('rm:' + s.id, 'rm', '↩', () => returnToTray(s.id), 'Take it out'); b.style.left = p.x + '%'; b.style.top = p.y + '%'; }
      }
    }
  }
  for (const [k, b] of H) if (!b.dataset.seen) { b.remove(); H.delete(k); }
}
function toggleSwitch(id) { const it = board.items.get(id); if (!it) return; board.toggle(id); toggles++; it.open ? sound.on_() : sound.off(); }
function hint(s) { const x = tray.filter(y => !y.used && s.accepts.includes(y.type)); if (x.length) { selected = x[0].uid; renderTray(); toast(t(SAY.tapPlus), true); speak(SAY.tapPlus); } }

// ---------- the current-dots key ----------
function syncLegend() { $('#legend').hidden = !board.showCurrent; }

// ---------- tutorial hand + idle nudges ----------
const hand = $('#hand');
let handTl = null;
function hideHand() { if (handTl) { handTl.kill(); handTl = null; } hand.hidden = true; $('#tip').hidden = true; }
function at(el) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: (r.left + r.width / 2 - s.left) / s.width * 100, y: (r.top + r.height / 2 - s.top) / s.height * 100 }; }
function tip(text, p) { const el = $('#tip'); el.textContent = t(text); el.hidden = false; el.style.left = Math.min(80, Math.max(20, p.x)) + '%'; el.style.top = Math.max(8, p.y - 13) + '%'; gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3 }); }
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
  const c = $('.tray .part:not(.yes):not(.no)'); if (!c) return; const p = at(c); pointAt(p); tip(SAY.tapPart, p); speak(SAY.tapPart);
}
function tutorialStep2() {
  const b = $('.hd.slot.ready'); if (!b) { setTimeout(tutorialStep2, 120); return; } const p = at(b), c = $('.part.on'); pointAt(p, c ? at(c) : null); tip(SAY.tapPlus, p); speak(SAY.tapPlus);
}
// What should the learner do next? Used by idle nudges. Reads the English goal, whatever the language on screen.
function nextAction() {
  const goal = ($('#panel').dataset.goal || '').toLowerCase();
  if (!$('#card').hidden) { const b = $('#card .ok:not([hidden])'); return b ? { el: b, text: SAY.tapCard } : null; }
  if (/switch on/.test(goal) || /off, then on/.test(goal)) { const b = $('.hd.tog'); if (b) return { el: b, text: SAY.tapSwitch }; }
  if (/around/.test(goal)) { const b = [...document.querySelectorAll('.hd.flip')].pop(); if (b) return { el: b, text: SAY.tapTurn }; }
  if (/take out/.test(goal)) { const b = $('.hd.rm'); if (b) return { el: b, text: SAY.tapRemove }; }
  const sel = tray.find(x => x.uid === selected);
  if (sel) { const b = $('.hd.slot.ready'); if (b) return { el: b, text: SAY.tapPlus }; }
  const parts = [...document.querySelectorAll('.tray .part')].filter(p => !p.classList.contains('yes') && !p.classList.contains('no'));
  if (parts.length) return { el: parts[parts.length - 1], text: L && L.id === 3 ? SAY.tapTest : SAY.tapPart };
  if (L && L.id === 3) { const y = $('.tray .part.yes'); if (y) return { el: y, text: SAY.tapPart }; }
  return null;
}
function nudge() {
  const n = nextAction(); if (!n || !n.el) return; nudges++; const p = at(n.el); pointAt(p); tip(n.text, p); speak(n.text);
  const h = $('#step-how'); if (!h.hidden) { h.classList.remove('nudge'); void h.offsetWidth; h.classList.add('nudge'); }
  sendGameEvent('nudgeShown', { level: L && L.id, count: nudges });
}
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { idle = 0; if (!hand.hidden && !handTl?.vars?.keep) { if (progress.tut) hideHand(); } }, true));

// ---------- activity complete → (sort) → what we learned → check your understanding ----------
async function complete() {
  hideHand(); progress.done[L.id] = 1; save(); sendGameEvent('levelCompleted', { level: L.id }); sound.win(); flashBulbs();
  step('explain', 'Activity complete. Read what we learned.');
  await new Promise(r => setTimeout(r, 1400));
  const U = L.understand, box = $('#understand'); box.hidden = false; const my = run;
  if (U.sort) { await sortResults(box); if (my !== run || box.hidden) return; }
  const last = L.id === LEVELS.length, nextLabel = last ? 'Finish ›' : 'Next activity ›';
  const score = S.pn ? `<p class="un-score">${t('Your predictions: {0} of {1} right', S.p, S.pn)}${S.rn ? ` · ${t('Your reasons: {0} of {1} right', S.r, S.rn)}` : ''}</p>` : '';
  const terms = U.terms ? `<div class="terms"><p class="kicker">${t('Key words and symbols')}</p><div>${U.terms.map(x => `<span class="term">${x.sym ? SYM[x.sym] : ''}<b>${t(x.term)}</b></span>`).join('')}</div></div>` : '';
  box.innerHTML = `<div class="un-card"><div class="un-left"><div class="un-head"><span class="badge">✓</span><div><p class="kicker">${t('Activity {0} complete · What we learned', L.id)}</p><h2>${t(L.science)}</h2></div></div>${score}<ol>${U.lines.map(l => `<li>${t(l)}</li>`).join('')}</ol></div><div class="un-right">${terms}<div class="un-quiz" hidden></div><div class="un-foot"><button class="chip un-skip">${t('Show all ›')}</button><button class="chip un-list" hidden>${t('All activities')}</button><button class="btn primary un-next" hidden>${t(nextLabel)}</button></div></div></div>`;
  gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.4 }); gsap.fromTo(box.querySelector('.un-card'), { y: 30 }, { y: 0, duration: 0.5, ease: 'power3.out' });
  let skip = false; box.querySelector('.un-skip').addEventListener('click', () => { skip = true; voice.stop(); box.querySelectorAll('li').forEach(l => l.classList.add('on')); });
  const lis = box.querySelectorAll('li');
  await speak(SAY.done);
  for (let i = 0; i < lis.length && !skip; i++) { if (my !== run || box.hidden) return; lis[i].classList.add('on'); gsap.from(lis[i], { x: -10, duration: 0.4 }); await speak(U.lines[i]); await new Promise(r => setTimeout(r, 350)); }
  if (my !== run || box.hidden) return;
  box.querySelectorAll('li').forEach(l => l.classList.add('on')); box.querySelector('.un-skip')?.remove();
  const Q = U.quiz, qb = box.querySelector('.un-quiz'); qb.hidden = false; const uc = box.querySelector('.un-card'); uc.classList.add('two');
  qb.innerHTML = `<p class="kicker">${t('Check your understanding')}</p><h3>${t(Q.q)}</h3>${opts(Q.options)}<p class="why" hidden></p>`;
  gsap.fromTo(qb, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4 }); speak(Q.q);
  let tries = 0;
  qb.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i, ok = i === Q.correct; tries++; b.classList.add(ok ? 'right' : 'wrong'); const w = qb.querySelector('.why'); w.hidden = false; w.textContent = t(Q.why[i]); w.className = 'why ' + (ok ? 'good' : 'meh'); speak(Q.why[i]); ok ? sound.right() : sound.wrong();
    if (!ok) gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' });
    if (ok) { progress.stats[L.id] = { ...S, q: tries === 1 }; save();
      sendGameEvent('quizAnswered', { level: L.id, firstTry: tries === 1 }); qb.querySelectorAll('.opt').forEach(x => x.disabled = true); const n = box.querySelector('.un-next'), l = box.querySelector('.un-list'); n.hidden = false; l.hidden = last; gsap.fromTo(n, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)' }); n.scrollIntoView && n.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } else b.disabled = true; }));
  box.querySelector('.un-next').addEventListener('click', () => { sound.tap(); voice.stop(); box.hidden = true; if (last) openHome(true); else startLevel(L.id + 1); });
  box.querySelector('.un-list').addEventListener('click', () => { sound.tap(); voice.stop(); box.hidden = true; openHome(); });
}
// Activity 3: the learner sorts their own test results into conductors and insulators (tap a thing, then its group).
function sortResults(box) {
  const items = [...tested.keys()];
  box.innerHTML = `<div class="un-card sort-card"><p class="kicker">${t('Explain · Sort your results')}</p><h2>${t(SAY.sortQ)}</h2>
    <p class="sort-help">${t('Conductors let current pass, so the bulb glows. Insulators do not let current pass, so the bulb stays dark.')} <b>${t(SAY.sortHow)}</b></p>
    <div class="sort-chips">${items.map(k => `<button class="sort-chip" data-k="${k}" title="${pname(k)}"><img alt="" src="${icon(k)}">${pname(k)}</button>`).join('')}</div>
    <div class="sort-boxes"><div class="sort-box" data-c="1" role="button" tabindex="0"><b>${t('Conductors')}</b><span>${t('let current pass')}</span><div class="in"></div></div><div class="sort-box" data-c="0" role="button" tabindex="0"><b>${t('Insulators')}</b><span>${t('do not let current pass')}</span><div class="in"></div></div></div>
    <p class="why" hidden></p></div>`;
  gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.4 });
  (async () => { await speak(SAY.sortQ); await speak(SAY.sortHow); })();
  let sel = null;
  return new Promise(res => {
    const why = box.querySelector('.why');
    box.querySelectorAll('.sort-chip').forEach(c => c.addEventListener('click', () => { sound.tap(); box.querySelectorAll('.sort-chip').forEach(x => x.classList.toggle('on', x === c && sel !== c)); sel = sel === c ? null : c; box.querySelectorAll('.sort-box').forEach(b => b.classList.toggle('ready', !!sel)); }));
    box.querySelectorAll('.sort-box').forEach(bx => bx.addEventListener('click', () => {
      if (!sel) { speak(SAY.sortHow); return; }
      const k = sel.dataset.k, isC = !!PART[k].conducts, ok = (bx.dataset.c === '1') === isC;
      if (!ok) { sound.wrong(); why.hidden = false; why.className = 'why meh'; why.textContent = t(SAY.sortWrong); speak(SAY.sortWrong); gsap.fromTo(sel, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); return; }
      sound.right(); why.hidden = true; sel.classList.remove('on'); sel.tabIndex = -1; sel.setAttribute('aria-disabled', 'true'); bx.querySelector('.in').appendChild(sel); gsap.from(sel, { scale: 0.6, duration: 0.35, ease: 'back.out(2)' }); sel = null;
      box.querySelectorAll('.sort-box').forEach(b => b.classList.remove('ready'));
      if (!box.querySelector('.sort-chips .sort-chip')) { why.hidden = false; why.className = 'why good'; why.textContent = t(SAY.sortDone); speak(SAY.sortDone).then(() => setTimeout(res, 500)); }
    }));
  });
}

// ---------- home: the list of activities ----------
const ACT_ICON = ['bulb', 'switch', 'coin', 'cell'];
// Home stays quiet: picture, title, one line, and a "Next" or "✓ Done" badge. Scores are for the teacher panel only.
const STEP_COL = ['predict', 'do', 'observe', 'explain'];
function openHome(finished) {
  show('s-home'); applyStatic();
  const doneN = LEVELS.filter(l => progress.done[l.id]).length, all = doneN === LEVELS.length;
  const nxt = LEVELS.find(l => !progress.done[l.id]);
  $('#method-line').innerHTML = `${t('Each activity:')} ` + ['Predict', 'Do', 'Observe', 'Explain'].map((k, i) => `<b class="m-${STEP_COL[i]}">${t(k)}</b>`).join(' <i>→</i> ');
  $('#acts').innerHTML = LEVELS.map(l => { const d = !!progress.done[l.id], isNext = nxt && nxt.id === l.id;
    return `<button class="act${d ? ' done' : ''}${isNext ? ' next' : ''}" data-id="${l.id}" aria-label="${t('Activity {0}', l.id)}: ${t(l.title)}${d ? ', ' + t('Done') : ''}">
      <img alt="" src="${icon(ACT_ICON[l.id - 1])}">${d ? `<span class="a-badge done">✓ ${t('Done')}</span>` : isNext ? `<span class="a-badge next">${t('Next')}</span>` : ''}
      <b>${t(l.title)}</b><span class="a-learn">${t(l.learn)}</span></button>`; }).join('');
  $('#acts').querySelectorAll('.act').forEach(b => b.addEventListener('click', () => { sound.unlock(); sound.tap(); startLevel(+b.dataset.id); }));
  $('#home-count').textContent = all ? t('All 4 activities complete. Well done!') : doneN ? t('{0} of {1} activities done', doneN, LEVELS.length) : ''; // nothing to count yet: say nothing
  const btn = $('#home-start'); btn.textContent = all ? t('Start again from 1 ›') : doneN ? t('Continue: Activity {0} ›', nxt.id) : t('Start Activity 1 ›');
  btn.onclick = () => { sound.unlock(); sound.tap(); sendGameEvent('explorationActivityStarted', {}); startLevel((nxt || LEVELS[0]).id); };
  $('#btn-lang').dataset.on = lang;
  gsap.from('#acts .act', { y: 16, opacity: 0, stagger: 0.06, duration: 0.4, clearProps: 'transform,opacity' });
  if (finished) { sendGameEvent('explorationActivityCompleted', {}); speak(SAY.allDone); }
}

// ---------- buttons ----------
// Unlock voice + sounds on the first tap or key press anywhere (Safari/iOS block audio started later otherwise).
const unlockAudio = () => { voice.unlock(); sound.unlock(); };
['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
$('#btn-back').addEventListener('click', back);
$('#btn-reset').addEventListener('click', () => { sound.tap(); startLevel(L.id); });
$('#btn-current').addEventListener('click', e => { sound.tap(); board.showCurrent = !board.showCurrent; e.currentTarget.setAttribute('aria-pressed', board.showCurrent); syncLegend(); });
$('#btn-lang').addEventListener('click', () => { sound.tap(); voice.stop(); progress.lang = lang === 'hi' ? 'en' : 'hi'; save(); setLang(progress.lang); syncToggles(); openHome(); });
// One speaker button: voice and sound effects together.
document.querySelectorAll('.btn-voice').forEach(b => b.addEventListener('click', () => { voice.on = !voice.on; sound.on = voice.on; progress.voice = voice.on; progress.sfx = sound.on; save(); if (!voice.on) voice.stop(); syncToggles(); sound.tap(); }));
function syncToggles() { document.querySelectorAll('.btn-voice').forEach(b => { b.setAttribute('aria-pressed', voice.on); b.title = t(voice.on ? 'Sound on' : 'Sound off'); }); }
syncToggles();
// Back: from an activity to the list of activities. Hosts can call window.__luv.back().
function back() { sound.tap(); voice.stop(); run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; closeCard(); $('#understand').hidden = true; if (!$('#s-play').hidden) openHome(); }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#teacher').hidden) $('#teacher').hidden = true; else back(); } if ((e.key === 't' || e.key === 'T') && !e.target.closest('input')) teacher();
  if ((e.key === 'q' || e.key === 'Q') && !e.target.closest('input')) { if ($('#teacher').hidden) teacher(); else $('#teacher').hidden = true; } });
// QA: the corner button shows only for teachers (?teacher=1 in the link); the Q/T keys and holding the title always work.
if (new URLSearchParams(location.search).has('teacher')) $('#qa-btn').hidden = false;
$('#qa-btn').addEventListener('click', e => { e.stopPropagation(); if ($('#teacher').hidden) teacher(); else $('#teacher').hidden = true; });
// ---------- full screen ----------
const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
document.querySelectorAll('.btn-fs').forEach(b => { if (!fsOK) b.hidden = true; b.addEventListener('click', () => { sound.tap(); const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => {}); }); });
// ---------- teacher panel: shortcuts + a report of this device's results (press T or Q, or hold the title 2 s) ----------
function teacher() {
  const el = $('#teacher'); el.hidden = false; applyStatic(el);
  const yes = t('Yes'), no = t('No'), dash = '–';
  $('#t-report').innerHTML = `<table><thead><tr><th>${t('Activity')}</th><th>${t('Done')}</th><th>${t('Predictions right')}</th><th>${t('Reasons right')}</th><th>${t('Check question, first try')}</th></tr></thead><tbody>${LEVELS.map(l => { const st = progress.stats[l.id];
    return `<tr><td>${l.id} · ${t(l.title)}</td><td>${progress.done[l.id] ? yes : no}</td><td>${st ? `${st.p} / ${st.pn}` : dash}</td><td>${st && st.rn ? `${st.r} / ${st.rn}` : dash}</td><td>${st ? (st.q ? yes : no) : dash}</td></tr>`; }).join('')}</tbody></table>`;
  gsap.fromTo(el.querySelector('.t-card'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 });
}
$('#teacher .t-close').addEventListener('click', () => { $('#teacher').hidden = true; });
$('#teacher').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go; $('#teacher').hidden = true; sound.unlock(); voice.stop(); run++; waits.forEach(w => w.reject && w.reject('cancel')); waits = []; closeCard(); $('#understand').hidden = true;
  if (g === 'home') openHome(); else if (g === 'reset') { progress.done = {}; progress.stats = {}; progress.tut = false; save(); openHome(); } else startLevel(+g); });
{ let holdT = null; const h1 = $('.home-head h1'); h1.addEventListener('pointerdown', () => { holdT = setTimeout(teacher, 2000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => h1.addEventListener(ev, () => clearTimeout(holdT))); }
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
  if ($('#understand').hidden && !busy && !noteRes) { idle += dt; if (idle > (nudges ? 10 : 8) && hand.hidden) { idle = 0; nudge(); } }
  // Adaptive quality: if the first few seconds run slowly, turn off shadows and lower the resolution.
  // dt measures the frame before, so only count it when that frame actually drew (idle frames are free).
  if (drew && !board.low && frames < 60) { frames++; if (dt > 1 / 35) slow++; if (frames === 60 && slow > 30) { board.setQuality(true); dprCap = 1; size(); } }
  drew = board.drew;
}

// ---------- boot: preload art with a progress bar ----------
const pre = [IMG.hand, ...Object.values(ICON)];
let loaded = 0; const bar = $('#splash i');
Promise.all(pre.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { loaded++; if (bar) bar.style.width = (loaded / pre.length * 100) + '%'; r(); }; i.src = u; }))).then(() => {
  size();
  hand.querySelector('.f').style.backgroundImage = `url(${IMG.hand})`;
  const sp = $('#splash'); gsap.to(sp, { opacity: 0, duration: 0.4, onComplete: () => sp.remove() }); openHome(); setTimeout(() => board.warm(), 600);
  requestAnimationFrame(frame);
});
addEventListener('error', e => console.warn('LUV error', e.message));
window.__luv = { startLevel, openHome, back, board, get L() { return L; }, progress, voice, setLang: l => { progress.lang = l; save(); setLang(l); openHome(); } };
