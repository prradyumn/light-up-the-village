// Voice-over: every line has a pre-made clip (neural TTS, baked offline), so the voice is the same on
// every device and never stutters. If a clip is missing (or the browser blocks audio), the device's
// own speech voice reads the line instead, with one fixed voice per language so it stays steady.
import { VO } from './vo-clips.js';

// 0.1 s of silence as a WAV blob (used only to unlock audio on the first tap).
let _silent;
function silentWav() {
  if (_silent) return _silent;
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return (_silent = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
}

export function voKey(who, text) { let h = 0x811c9dc5; const s = who + '|' + text; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }

export class Voice {
  constructor() { this.on = true; this.audio = new Audio(); this.audio.preload = 'auto'; this.token = 0; this.pending = null; this.ttsVoices = {}; this.cache = new Map(); }
  // Safari / iOS only let an <audio> element play later (after a transition, from a timer) if it has
  // already played once inside a tap. Call this from the first tap or key press: it plays a blip of silence.
  unlock() {
    if (this.unlocked) return; this.unlocked = true;
    const a = this.audio, my = this.token;
    try {
      a.src = silentWav(); const p = a.play();
      if (p && p.then) p.then(() => { if (my === this.token) a.pause(); }).catch(() => { this.unlocked = false; });
    } catch (e) { this.unlocked = false; }
    try { if (window.speechSynthesis) window.speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) {}
  }
  has(who, text) { return !!VO[voKey(who, text)]; }
  // Warm the browser cache for the lines coming up next.
  prefetch(list) { for (const [who, text] of list) { const u = VO[voKey(who, text)]; if (u && !this.cache.has(u)) { const a = new Audio(); a.preload = 'auto'; a.src = u; this.cache.set(u, a); } } }
  stop() { this.token++; try { this.audio.pause(); } catch (e) {} try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} if (this.pending) { const p = this.pending; this.pending = null; p(); } }
  // Plays a line and resolves when it has finished (or was stopped). Never rejects.
  play(text, who = 'narrator') {
    this.stop(); if (!text || !this.on) return Promise.resolve();
    const my = ++this.token, url = VO[voKey(who, text)];
    return new Promise(res => {
      let done = false; const finish = () => { if (done) return; done = true; if (this.pending === finish) this.pending = null; res(); };
      this.pending = finish;
      const guard = setTimeout(finish, 2500 + text.split(' ').length * 520); // never hang the game on audio
      const end = () => { clearTimeout(guard); finish(); };
      if (url) {
        const a = this.audio; a.src = url; a.currentTime = 0; a.onended = end; a.onerror = () => { if (my === this.token) this.tts(text, who, end); };
        const p = a.play(); if (p && p.catch) p.catch(() => { if (my === this.token) this.tts(text, who, end); });
      } else this.tts(text, who, end);
    });
  }
  // Fallback: device speech with one fixed voice per language ('hindi' reads Hindi text, 'narrator' English).
  tts(text, who, end) {
    const s = window.speechSynthesis; if (!s) { end(); return; }
    try {
      const hi = who === 'hindi', vs = s.getVoices();
      if (!this.ttsVoices[who] && vs.length) {
        const list = vs.filter(v => (hi ? /^hi/i : /^en/i).test(v.lang)), inn = list.filter(v => /IN/i.test(v.lang));
        const fem = /female|veena|neerja|heera|swara|lekha|kalpana|samantha|google/i;
        this.ttsVoices[who] = inn.find(v => fem.test(v.name)) || list.find(v => fem.test(v.name)) || inn[0] || list[0] || null;
      }
      const clean = text.replace(/\s*\([+–]\)/g, '').replace(/–/g, hi ? ' ऋण ' : ' minus ').replace(/\+/g, hi ? ' धन ' : ' plus ');
      // Short sentences avoid the long-utterance cut-off some browsers have.
      const parts = clean.split(/([.!?।]\s+)/).reduce((a, x, i) => (i % 2 ? (a[a.length - 1] += x) : a.push(x), a), []).filter(x => x.trim()); // keeps "1.5" whole
      let i = 0; const next = () => { if (i >= parts.length) { end(); return; } const u = new SpeechSynthesisUtterance(parts[i++].trim()); u.lang = hi ? 'hi-IN' : 'en-IN'; if (this.ttsVoices[who]) u.voice = this.ttsVoices[who]; u.rate = 0.95; u.onend = next; u.onerror = next; s.speak(u); };
      s.cancel(); next();
    } catch (e) { end(); }
  }
}
