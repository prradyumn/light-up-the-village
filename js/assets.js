// Every image the game loads. Literal `new URL(..., import.meta.url)` so the files resolve relative to this file, wherever the page is served.
export const IMG = {
  hand: new URL('../assets/img/props/hand.webp', import.meta.url).href,
};
// Painted part icons (tray cards and the activity list).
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
