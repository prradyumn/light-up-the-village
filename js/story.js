// Story scenes: the opening hook and a short beat before every house. Plain DOM + GSAP.
// Grandpa (left, facing right) and Pema (right, facing left) are animated sprite sheets; the prop card
// shows the real 3D parts (rendered from the same models the board uses).
import { gsap } from './lib/gsap.min.js';
import { IMG, SHEETS } from './assets.js';
import { HOOK } from './lines.js';
import { sky, dust } from './fx.js';

export { HOOK };

// Opening part 1: the dark valley, title, one line of narration.
export function playValley({ root, speak, onDone }) {
  const H = HOOK.valley;
  root.innerHTML = `<div class="sv-bg" style="background-image:url(${IMG.valley})"></div><div class="sv-shade"></div>
    <div class="sv-text"><p class="kick">${H.kicker}</p><h1>${H.title}</h1><p class="line">${H.text}</p></div>
    <div class="st-bar"><span></span><button class="chip st-skip">Skip</button><button class="btn primary st-next">Next ›</button></div>`;
  const $ = s => root.querySelector(s); let done = false; sky(root, 18);
  const tl = gsap.timeline();
  tl.fromTo($('.sv-bg'), { scale: 1.18, opacity: 0 }, { scale: 1.04, opacity: 1, duration: 5, ease: 'power2.out' }, 0)
    .fromTo($('.kick'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8 }, 0.6)
    .fromTo($('h1'), { opacity: 0, y: 20, letterSpacing: '0.12em' }, { opacity: 1, y: 0, letterSpacing: '0em', duration: 1.4, ease: 'power3.out' }, 1.0)
    .fromTo($('.line'), { opacity: 0 }, { opacity: 1, duration: 0.8, onStart: () => speak(H.text, 'narrator').then(() => { if (!done) gsap.fromTo($('.st-next'), { scale: 1 }, { scale: 1.08, duration: 0.5, yoyo: true, repeat: 3 }); }) }, 2.4);
  const finish = () => { if (done) return; done = true; tl.kill(); speak(''); gsap.to(root, { opacity: 0, duration: 0.4, onComplete: () => { root.style.opacity = ''; onDone(); } }); };
  $('.st-next').addEventListener('click', finish); $('.st-skip').addEventListener('click', finish);
  return { stop() { done = true; tl.kill(); } };
}

// A room scene with the two characters, a few lines, and a prop card.
export function playScene({ root, place, lines, props = [], label = '', icon, speak, sound, onDone, last = 'Let’s try ›' }) {
  root.innerHTML = `
    <div class="bt-cam"><div class="bt-bg" style="background-image:url(${IMG.room})"></div><div class="bt-lamp"></div></div><div class="bt-shade"></div><div class="bt-warm"></div>
    <div class="bt-title"><h2>${place}</h2></div>
    <figure class="bt-prop"><div class="bt-glow"></div><div class="bp-row">${props.map(t => `<img alt="" src="${icon(t)}">`).join('')}</div><figcaption>${label}</figcaption></figure>
    <div class="bt-kid grandpa"><div class="spr"></div><i class="sh"></i></div>
    <div class="bt-kid pema"><div class="spr"></div><i class="sh"></i></div>
    <div class="st-bubble" hidden><b></b><p></p></div>
    <div class="st-bar"><span class="st-place">${place}</span><span class="st-dots">${lines.map(() => '<i></i>').join('')}</span><button class="chip st-skip">Skip</button><button class="btn primary st-next" disabled>Next ›</button></div>`;
  const $ = s => root.querySelector(s), bubble = $('.st-bubble'), next = $('.st-next');
  dust(root);
  // A slow camera drift: the room moves a little more than the people, so the scene has depth.
  const drift = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  drift.to($('.bt-cam'), { xPercent: -1.2, yPercent: -0.6, scale: 1.035, duration: 9 }, 0).to(root.querySelectorAll('.bt-kid'), { x: '-0.5cqw', duration: 9 }, 0);
  const kids = { grandpa: $('.bt-kid.grandpa'), pema: $('.bt-kid.pema') };
  const sprites = Object.entries(kids).map(([k, el]) => { const s = SHEETS[k], d = el.querySelector('.spr');
    d.style.backgroundImage = `url(${IMG[k + '_anim']})`; d.style.backgroundSize = `${s.cols * 100}% ${s.rows * 100}%`; d.style.aspectRatio = `${s.fw} / ${s.fh}`;
    d.style.backgroundPosition = '0% 0%'; return { k, d, s, f: 0, t: 0 }; });
  let line = -1, alive = true, raf = 0, lastT = performance.now(), speaker = null, said = 0, autoT = null;
  const tick = now => { if (!alive) return; raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    // Only the one speaking moves; the listener finishes its gesture, then holds still and listens.
    for (const sp of sprites) { sp.t += dt; const talking = speaker === sp.k; if ((talking || sp.f !== 0) && sp.t > 1 / 6) { sp.t = 0; sp.f = (sp.f + 1) % sp.s.frames; sp.d.style.backgroundPosition = `${(sp.f % sp.s.cols) / (sp.s.cols - 1) * 100}% ${Math.floor(sp.f / sp.s.cols) / (sp.s.rows - 1) * 100}%`; } } };
  raf = requestAnimationFrame(tick);
  function show(i) {
    line = i; const [who, text, cue] = lines[i]; speaker = who;
    bubble.hidden = false; bubble.dataset.who = who; bubble.querySelector('b').textContent = who === 'grandpa' ? 'Grandpa' : 'Pema'; bubble.querySelector('p').textContent = text;
    gsap.fromTo(bubble, { opacity: 0, y: 14, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' });
    const mine = ++said, t0 = performance.now(); speak(text, who).then(() => { if (!alive || mine !== said) return; speaker = null; const wait = Math.max(900, text.split(' ').length * 300 + 900 - (performance.now() - t0)); if (i < lines.length - 1) autoT = setTimeout(() => { if (alive && mine === said) show(i + 1); }, wait); else gsap.fromTo(next, { scale: 1 }, { scale: 1.08, duration: 0.5, yoyo: true, repeat: 3 }); });
    root.querySelectorAll('.st-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    for (const [k, el] of Object.entries(kids)) gsap.to(el, { y: k === who ? -6 : 0, scale: k === who ? 1.03 : 1, filter: k === who ? 'brightness(1)' : 'brightness(.8)', duration: 0.45, ease: 'power2.out' });
    if (cue === 'prop' && props.length) showProp();
    next.textContent = i === lines.length - 1 ? last : 'Next ›'; next.disabled = false;
  }
  function showProp() { const p = $('.bt-prop'); if (p.classList.contains('on')) return; p.classList.add('on'); sound && sound.right();
    gsap.fromTo(p, { opacity: 0, y: 30, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.6)' });
    gsap.fromTo(p.querySelectorAll('.bp-row img'), { opacity: 0, y: 20, rotate: -6 }, { opacity: 1, y: 0, rotate: 0, duration: 0.5, stagger: 0.12, delay: 0.15, ease: 'power2.out' }); }
  function finish() { if (!alive) return; alive = false; clearTimeout(autoT); cancelAnimationFrame(raf); drift.kill(); speak(''); gsap.to(root, { opacity: 0, duration: 0.35, onComplete: () => { root.style.opacity = ''; onDone(); } }); }
  next.addEventListener('click', () => { sound && sound.tap(); clearTimeout(autoT); line < lines.length - 1 ? show(line + 1) : finish(); });
  $('.st-skip').addEventListener('click', () => { sound && sound.tap(); finish(); });
  gsap.set($('.bt-prop'), { opacity: 0 });
  const tl = gsap.timeline();
  tl.fromTo($('.bt-bg'), { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1.02, duration: 2.2, ease: 'power2.out' }, 0)
    .fromTo($('.bt-title'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6 }, 0.2).to($('.bt-title'), { opacity: 0, y: -10, duration: 0.5 }, 1.6)
    .fromTo(kids.grandpa, { xPercent: -240, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }, 1.1)
    .fromTo(kids.pema, { xPercent: 240, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }, 1.3)
    .add(() => show(0), 2.3);
  return { stop() { alive = false; clearTimeout(autoT); cancelAnimationFrame(raf); tl.kill(); drift.kill(); } };
}

// A little round face cut from the first frame of a talking sheet (for speech bubbles during play).
const faces = {};
export function face(who) {
  if (faces[who]) return Promise.resolve(faces[who]);
  return new Promise(res => { const im = new Image(); im.onload = () => { const s = SHEETS[who], fw = im.width / s.cols, fh = im.height / s.rows, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const hx = who === 'grandpa' ? fw * 0.62 : fw * 0.5, hy = fh * 0.13, r = fw * 0.3; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.clip(); g.fillStyle = '#efe2c8'; g.fillRect(0, 0, 128, 128); g.drawImage(im, hx - r, Math.max(0, hy - r * 0.9), r * 2, r * 2, 0, 0, 128, 128);
    res(faces[who] = c.toDataURL()); }; im.src = IMG[who + '_anim']; });
}
