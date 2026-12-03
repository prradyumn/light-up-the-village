// Small visual effects built from code (no image files): night sky, dust in lamp light, fireflies,
// and the circle-of-light screen transition.
import { gsap } from './lib/gsap.min.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let starURL = null;
// Stars drawn once into a small transparent image; two layers twinkle out of step.
function stars() {
  if (starURL) return starURL; const c = document.createElement('canvas'); c.width = 800; c.height = 200; const g = c.getContext('2d'); let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 90; i++) { const x = rnd() * 800, y = Math.pow(rnd(), 1.6) * 190, r = 0.4 + rnd() * 1.1, a = 0.35 + rnd() * 0.6;
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 3); gr.addColorStop(0, `rgba(255,250,235,${a})`); gr.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3, 0, 7); g.fill(); }
  return (starURL = c.toDataURL());
}
// Night sky over a valley painting: twinkling stars + two slow clouds. `top` = how much of the box is sky (%).
export function sky(host, top = 16) {
  const d = document.createElement('div'); d.className = 'skyfx'; d.style.height = top + '%';
  d.innerHTML = `<i class="st a" style="background-image:url(${stars()})"></i><i class="st b" style="background-image:url(${stars()})"></i><i class="cl c1"></i><i class="cl c2"></i>`;
  host.appendChild(d); return d;
}
// Dust motes floating in warm light (story room).
export function dust(host, n = 22) {
  const d = document.createElement('div'); d.className = 'dustfx';
  for (let i = 0; i < n; i++) { const m = document.createElement('i'); m.style.left = (55 + Math.random() * 40) + '%'; m.style.top = (10 + Math.random() * 70) + '%'; m.style.setProperty('--s', (0.5 + Math.random() * 1.1).toFixed(2)); m.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's'; m.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's'; d.appendChild(m); }
  host.appendChild(d); return d;
}
// Fireflies drifting over the lower hillside (village map).
export function fireflies(host, n = 14) {
  const d = document.createElement('div'); d.className = 'flyfx';
  for (let i = 0; i < n; i++) { const m = document.createElement('i'); m.style.left = (8 + Math.random() * 84) + '%'; m.style.top = (38 + Math.random() * 22) + '%'; m.style.animationDuration = (5 + Math.random() * 6).toFixed(1) + 's, ' + (1.4 + Math.random() * 2).toFixed(1) + 's'; m.style.animationDelay = (-Math.random() * 8).toFixed(1) + 's, ' + (-Math.random() * 3).toFixed(1) + 's'; d.appendChild(m); }
  host.appendChild(d); return d;
}
// Screen change through light: the screen dims to night, the next screen is swapped in, then a warm
// circle of light opens from `at` (percent of the stage) to reveal it.
export function lightCut(stage, swap, at = { x: 50, y: 50 }) {
  if (reduce) { swap(); return Promise.resolve(); }
  let o = stage.querySelector('.iris'); if (!o) { o = document.createElement('div'); o.className = 'iris'; stage.appendChild(o); }
  const st = { r: 0 }, paint = () => { const m = `radial-gradient(circle at ${at.x}% ${at.y}%, transparent ${st.r}%, #000 ${st.r + 6}%)`; o.style.webkitMaskImage = m; o.style.maskImage = m; o.style.setProperty('--x', at.x + '%'); o.style.setProperty('--y', at.y + '%'); o.style.setProperty('--r', st.r + '%'); };
  o.hidden = false; st.r = 0; paint();
  return new Promise(res => {
    gsap.timeline({ onComplete: () => { o.hidden = true; res(); } })
      .fromTo(o, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: 'power2.in' })
      .add(() => swap())
      .to(st, { r: 150, duration: 0.9, ease: 'power2.in', onUpdate: paint }, '+=0.12');
  });
}
