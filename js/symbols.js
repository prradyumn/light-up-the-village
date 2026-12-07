// Circuit symbols (NCERT Class 7 style), drawn as tiny inline SVGs for the "Key words and symbols" row.
const svg = body => `<svg class="sym" viewBox="0 0 56 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const pole = (x, long) => long ? `<path d="M${x} 4V24"/>` : `<path d="M${x} 9V19" stroke-width="5"/>`;
export const SYM = {
  // Electric cell: long thin line = positive terminal, short thick line = negative terminal.
  cell: svg(`<path d="M2 14H24M32 14H54"/>${pole(24, true)}${pole(32, false)}<path d="M16 5V9M14 7H18" stroke-width="1.6"/>`),
  // Battery: two cells joined + to −.
  battery: svg(`<path d="M2 14H14M38 14H54M19 14H33"/>${pole(14, true)}${pole(19, false)}${pole(33, true)}${pole(38, false)}`),
  // Electric bulb: the filament inside a circle.
  bulb: svg(`<path d="M2 14H16M40 14H54"/><circle cx="28" cy="14" r="11"/><path d="M17.5 14H21c1-4 3-4 4 0s3 4 4 0 3-4 4 0h5.5"/>`),
  // Switch ON (closed) and OFF (open).
  swOn: svg(`<path d="M2 14H16M40 14H54M16 14H40"/><circle cx="16" cy="14" r="2.6" fill="currentColor"/><circle cx="40" cy="14" r="2.6" fill="currentColor"/>`),
  swOff: svg(`<path d="M2 14H16M40 14H54M16 14L37 4"/><circle cx="16" cy="14" r="2.6" fill="currentColor"/><circle cx="40" cy="14" r="2.6" fill="currentColor"/>`),
  wire: svg(`<path d="M2 14H54"/>`),
};
