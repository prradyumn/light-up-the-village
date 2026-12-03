// Every fixed line the game speaks outside the house scripts, in one place, so the voice-over can be
// generated from it (tools/vo-lines.mjs) and the game can find the matching audio clip.
export const HOOK = {
  valley: { kicker: 'Lachung, North Sikkim · the night before Losar', title: 'Light Up the Village', text: 'A landslide has cut the power line. Every window in the valley is dark.' },
  lines: [
    ['pema', 'Grandpa, the whole valley is dark! And tomorrow is our school’s Losar show.'],
    ['grandpa', 'When I was a boy, there was no power line here at all. We made our own light.'],
    ['pema', 'With the things in this old tin box?', 'prop'],
    ['grandpa', 'Cells, bulbs and wires. House by house, we can light this valley again.'],
  ],
  prop: ['cell', 'bulb', 'wire'], label: 'Grandpa’s old tin box',
};

export const SAY = {
  right: 'Well guessed!',
  wrong: 'Good guess. Lots of people think that!',
  glows: 'The bulb glows!', dim: 'It glows, but only dimly.', dark: 'The bulb stays dark.',
  testRight: 'You guessed right!', testSurprise: 'Surprise!',
  // Tutorial and nudges (Grandpa)
  tapPart: 'Tap the part in the tray first.',
  tapPlus: 'Now tap the glowing plus on the board.',
  tapSwitch: 'Tap the switch.',
  tapTurn: 'Tap Turn to flip the cell around.',
  tapRemove: 'Tap the little arrow to take the wire out.',
  tapTest: 'Pick something from the tray to test it.',
  tapCard: 'Tap the button to carry on.',
  lit: 'Look! The house is lit.',
  finale: ['The whole valley is glowing again.', 'We did it, Grandpa! The school show can go on!', 'Happy Losar, Lachung.'],
};
export const TEST_NAMES = { key: 'iron key', coin: 'coin', foil: 'momo foil', pencil: 'pencil lead', bamboo: 'dry bamboo', rubber: 'rubber band', comb: 'plastic comb' };
export const testQ = t => `Across the gap: the ${TEST_NAMES[t]}. Will the bulb glow?`;
