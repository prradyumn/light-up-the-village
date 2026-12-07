// Every fixed line the simulation speaks outside the activity scripts, in one place, so the voice-over can be
// generated from it (tools/vo-lines.mjs) and the game can find the matching audio clip. One narrator voice.
export const SAY = {
  right: 'That’s right!',
  wrong: 'Let’s see what really happened.',
  glows: 'The bulb glows!', dim: 'It glows, but only dimly.', dark: 'The bulb stays dark.',
  testRight: 'You predicted right!', testSurprise: 'Surprise!',
  // Nudges: said when the learner waits, with a hand pointing at the thing to tap.
  tapPart: 'Tap the part in the tray.',
  tapPlus: 'Now tap the glowing plus on the board.',
  tapSwitch: 'Tap the button on the switch.',
  tapTurn: 'Tap Turn to flip the cell around.',
  tapRemove: 'Tap the arrow to take the wire out.',
  tapTest: 'Pick something from the tray to test it.',
  tapCard: 'Tap the button to carry on.',
  done: 'Activity complete. Here is what we learned.',
  // Reasons (second half of every prediction)
  why: 'Why do you think so?',
  reasonRight: 'Your reason was right too.',
  reasonWrong: 'Here is the best reason.',
  // Safety, said at the start of activity 1 and shown on the home screen
  safety: 'Safety first: this lab uses small 1.5 volt cells. Never experiment with plug points or the electricity supply at home. It is very dangerous.',
  // Sorting the results of activity 3
  sortQ: 'Which things are conductors, and which are insulators?',
  sortHow: 'Tap a thing, then tap its group.',
  sortWrong: 'Not quite. Look at your results: did the bulb glow with it?',
  sortDone: 'Well sorted!',
  allDone: 'You have finished all four activities. Well done!',
};
export const TEST_NAMES = { key: 'iron key', coin: 'coin', foil: 'aluminium foil', pencil: 'pencil lead', bamboo: 'dry bamboo', rubber: 'rubber band', comb: 'plastic comb' };
export const testQ = t => `Across the gap: the ${TEST_NAMES[t]}. Will the bulb glow?`;
