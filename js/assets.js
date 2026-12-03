// Every image the game loads. Literal `new URL(..., import.meta.url)` so the files resolve relative to this file, wherever the page is served.
export const IMG = {
  valley: new URL('../assets/img/valley.webp', import.meta.url).href,
  room: new URL('../assets/img/room.webp', import.meta.url).href,
  grandpa_anim: new URL('../assets/img/props/grandpa_talk.webp', import.meta.url).href,
  pema_anim: new URL('../assets/img/props/pema_talk.webp', import.meta.url).href,
  hand: new URL('../assets/img/props/hand.webp', import.meta.url).href,
};
// Painted part icons (tray cards and story props).
export const ICON = {
  wire: new URL('../assets/img/icons/wire.webp', import.meta.url).href,
  cell: new URL('../assets/img/icons/cell.webp', import.meta.url).href,
  bulb: new URL('../assets/img/icons/bulb.webp', import.meta.url).href,
  switch: new URL('../assets/img/icons/switch.webp', import.meta.url).href,
  key: new URL('../assets/img/icons/key.webp', import.meta.url).href,
  coin: new URL('../assets/img/icons/coin.webp', import.meta.url).href,
  foil: new URL('../assets/img/icons/foil.webp', import.meta.url).href,
  pencil: new URL('../assets/img/icons/pencil.webp', import.meta.url).href,
  bamboo: new URL('../assets/img/icons/bamboo.webp', import.meta.url).href,
  rubber: new URL('../assets/img/icons/rubber.webp', import.meta.url).href,
  comb: new URL('../assets/img/icons/comb.webp', import.meta.url).href,
};
// Talking sprite sheets (cols × rows of frames); `facing` = which way the drawing looks.
export const SHEETS = {
  grandpa: { cols: 4, rows: 2, frames: 8, fw: 343, fh: 700, facing: 'right' },
  pema: { cols: 4, rows: 2, frames: 8, fw: 325, fh: 640, facing: 'left' },
};
