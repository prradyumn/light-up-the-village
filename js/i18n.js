// Language: English is the source text everywhere; t() looks the English up in the Hindi table.
// t('Activity {0} of {1}', 2, 4) fills {0}, {1}. Text that is already Hindi passes through unchanged,
// so translating twice is harmless. Static page text uses data-t (text) and data-ta (aria-label).
import { HI } from './hi.js';

export let lang = 'en';
export function setLang(l) { lang = l === 'hi' ? 'hi' : 'en'; document.documentElement.lang = lang; applyStatic(); }
export function t(s, ...a) {
  if (s == null || s === '') return s;
  const r = lang === 'hi' && HI[s] != null ? HI[s] : s;
  return a.length ? r.replace(/\{(\d)\}/g, (_, i) => a[i]) : r;
}
export function applyStatic(root = document) {
  root.querySelectorAll('[data-t]').forEach(el => { if (el.dataset.en == null) el.dataset.en = el.textContent; el.textContent = t(el.dataset.en); });
  root.querySelectorAll('[data-ta]').forEach(el => { if (el.dataset.aen == null) el.dataset.aen = el.getAttribute('aria-label') || ''; el.setAttribute('aria-label', t(el.dataset.aen)); });
}
