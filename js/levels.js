// The four activities of the Electric Circuits Lab. Each one is a board layout plus a short script.
// Every script follows Predict (+ a reason) → Do → Observe → Explain, in everyday words while doing; the NCERT
// terms (terminal, closed circuit, conductor, battery…) and circuit symbols appear on the "What we learned" card.
// G.goal(what, how): "what" is the instruction, "how" says exactly what to tap.
// G.predict(q, options, correct, reason): reason = { options, correct } asks "Why do you think so?" right after.
// Board coordinates: x left→right (-4.7..4.7), z back→front (-2.8..2.8).

const loop = { P: [0.95, 1.85], N: [-0.95, 1.85], B1: [-0.75, -1.55], B2: [0.75, -1.55] };
const PLACE = 'Tap the part in the tray, then tap the glowing + on the board.';
const GLOW = ['Yes, it will glow', 'No, it will stay dark'];

// Activity 2, second layout: the switch moves to the other side of the bulb (same parts, real solve).
const SWITCH_MOVED = {
  posts: { N: [-3.75, -1.3], P: [-1.85, -1.3], S1: [-0.85, -1.3], S2: [0.85, -1.3], B1: [2.9, 1.6], B2: [1.4, 1.6] },
  parts: [
    { id: 'cell', type: 'cell', a: 'N', b: 'P' },
    { id: 'bulb', type: 'bulb', a: 'B1', b: 'B2' },
    { id: 'w1', type: 'wire', a: 'P', b: 'S1', bow: [0, -0.15], color: 0xc8352b },
    { id: 'w2', type: 'wire', a: 'S2', b: 'B1', bow: [1.3, -0.2], color: 0xc8352b },
    { id: 'w3', type: 'wire', a: 'B2', b: 'N', bow: [-1.4, 1.0], color: 0x26262b },
    { id: 'sw', slot: true, accepts: ['switch'], a: 'S1', b: 'S2' },
  ],
};

export const LEVELS = [
  {
    id: 1, title: 'Make the bulb glow', learn: 'When does a bulb glow? Closed and open circuits.', grade: 'Class 6',
    hook: 'When you switch on a torch, its bulb glows. What has to be joined inside it to make that happen?',
    aim: 'Find out how to join a cell, a bulb and wires so that the bulb glows.',
    safety: true,
    skill: 'SC06B03_L01_S02', science: 'A closed electric circuit',
    posts: loop,
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B2', b: 'B1' },
      { id: 'w1', slot: true, accepts: ['wire'], a: 'P', b: 'B2', bow: [2.3, 0.1], color: 0xc8352b },
      { id: 'w2', slot: true, accepts: ['wire'], a: 'B1', b: 'N', bow: [-2.3, 0.1], color: 0x26262b },
    ],
    async run(G) {
      G.tray([{ type: 'wire' }]);
      await G.predict('If one wire joins the cell to the bulb, will the bulb glow?', GLOW, 1,
        { options: ['Current needs a path from the cell, through the bulb, and back to the cell', 'One wire can carry enough current to the bulb', 'The bulb only needs to touch the + end'], correct: 0 });
      G.goal('Place one wire on the board.', PLACE);
      await G.until(() => G.count('wire') >= 1); await G.wait(1200);
      await G.observe(!G.lit('bulb'), 'It stays dark. Current needs a complete path: from the cell, through the bulb, and back to the cell.');
      G.tray([{ type: 'wire' }]);
      await G.predict('Now add a second wire from the bulb back to the – end of the cell. Will the bulb glow?', GLOW, 0,
        { options: ['Now there is a complete path for the current', 'Two wires carry twice as much electricity', 'The – end gives the bulb its own current'], correct: 0 });
      G.goal('Place the second wire.', PLACE);
      await G.until(() => G.count('wire') >= 2); await G.wait(900);
      G.cheer();
      await G.observe(G.lit('bulb'), 'It glows! Now there is a complete path: from the + end, through the bulb, back to the – end. The moving dots show the current flowing around it.');
      G.showDots();
      await G.ask('Look at the dots before the bulb and after it. Is there less current after the bulb?', ['No, the current is the same all the way round', 'Yes, the bulb uses up some of the current'], 0,
        ['Right. The dots move at the same speed everywhere in the loop. The bulb uses energy, not current.', 'Look again: the dots move at the same speed on both sides of the bulb. The current is not used up.']);
      await G.info('Now change only the bulb. This bulb looks the same, but its filament, the thin wire inside, may be broken.');
      await G.predict('If the filament inside the bulb is broken, will the bulb glow?', GLOW, 1,
        { options: ['A broken filament makes a gap in the path', 'The cell can push current across a small gap', 'The glass of the bulb still carries the current'], correct: 0 });
      G.goal('Watch the new bulb.', 'Nothing to tap. Just watch the bulb.'); G.swapBulb('bulb', true); await G.wait(1500);
      await G.focus('bulb', 'Broken filament');
      await G.observe(!G.lit('bulb'), 'It stays dark. Look inside: the filament is broken. That makes a gap in the path, so no current flows.');
      await G.unfocus();
      G.goal('Put the good bulb back.', 'Tap the button below.'); await G.button('Put the good bulb back'); G.swapBulb('bulb', false); await G.wait(1200);
    },
    understand: {
      lines: ['A cell has two ends called terminals: the positive terminal (+) and the negative terminal (–).',
        'Current flows only around a complete path, from the positive terminal, through the bulb, to the negative terminal. This is a closed electric circuit.',
        'A gap anywhere makes an open circuit, and the bulb does not glow. A fused bulb has a broken filament, which is a gap too.',
        'The current is the same all the way round the circuit. The bulb uses energy, not current.',
        'We changed only one thing, the bulb, and kept everything else the same. That is a fair test.'],
      terms: [{ term: 'Electric cell', sym: 'cell' }, { term: 'Electric bulb', sym: 'bulb' }, { term: 'Wire', sym: 'wire' }, { term: 'Closed circuit' }, { term: 'Open circuit' }, { term: 'Filament' }],
      quiz: { q: 'Your torch has a new cell, but it won’t light. What should you check first?', options: ['That the switch, wires and bulb make a complete path', 'That the cell is big enough', 'That the bulb is shiny'], correct: 0,
        why: ['Yes. A gap anywhere (a loose wire, a broken filament, an open switch) stops the current.', 'A bigger cell can’t push current across a gap. Look for a break in the path.', 'Shiny or not, a broken filament leaves a gap. Look for a break in the path.'] },
    },
  },
  {
    id: 2, title: 'Use a switch', learn: 'How a switch turns a bulb on and off.', grade: 'Class 6',
    hook: 'Every lamp and fan at home has a switch. What does a switch really do inside the circuit?',
    aim: 'Find out how a switch turns a bulb on and off without pulling out any wires.',
    skill: 'SC06B03_L01_S02', science: 'A switch opens and closes a circuit',
    posts: { N: [-3.75, -1.3], P: [-1.85, -1.3], B1: [1.3, -1.55], B2: [2.8, -1.55], S1: [-0.85, 1.7], S2: [0.85, 1.7] },
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B1', b: 'B2' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B1', bow: [0, -0.35], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B2', b: 'S2', bow: [1.9, 0.2], color: 0x26262b },
      { id: 'w3', type: 'wire', a: 'S1', b: 'N', bow: [-1.6, 0.6], color: 0x26262b },
      { id: 'sw', slot: true, accepts: ['switch'], a: 'S1', b: 'S2' },
    ],
    async run(G) {
      G.tray([{ type: 'switch' }]);
      G.goal('Fit the switch into the gap in the circuit.', PLACE); await G.until(() => G.has('sw')); await G.wait(800);
      await G.predict('The switch is in, but its lever is up. Will the bulb glow?', GLOW, 1,
        { options: ['With the lever up, there is a gap in the path', 'The switch makes the current stronger', 'A switch lets current pass whether it is up or down'], correct: 0 });
      await G.observe(!G.lit('bulb'), 'Still dark. With the lever up there is a gap inside the switch, so the path is broken.');
      G.goal('Turn the switch ON.', 'Tap the OFF button on the switch to press its lever down.'); await G.until(() => G.lit('bulb')); await G.wait(700); G.cheer();
      await G.ask('The lamp is ON. Is the path through the switch complete or broken?', ['Complete: no gaps', 'Broken: there is a gap'], 0,
        ['Right. ON means the lever closes the gap, so current can flow all the way round.', 'Not this time. When it is ON, the lever closes the gap, so the path is complete.']);
      G.goal('Turn it OFF, then ON again.', 'Tap the ON / OFF button on the switch.'); const t0 = G.toggles(); await G.until(() => G.toggles() >= t0 + 2 && G.lit('bulb'));
      await G.info('Now the switch moves to the other side of the circuit, between the cell and the bulb.');
      G.relayout(SWITCH_MOVED, { sw: 'switch' }); await G.wait(1200);
      await G.predict('In its new place, will the switch still turn the bulb on and off?', ['Yes, it works the same', 'No, it only worked in its old place'], 0,
        { options: ['There is only one path, so a gap anywhere stops the current', 'A switch only works next to the – end of the cell'], correct: 0 });
      G.goal('Turn the switch ON, then OFF.', 'Tap the ON / OFF button on the switch.'); const t1 = G.toggles(); await G.until(() => G.toggles() >= t1 + 2); await G.wait(600);
      await G.observe(true, 'It works just the same. There is only one path for the current, so a gap anywhere in it stops the current.');
      await G.info('Safety tip: always switch OFF before you touch a bulb holder.');
    },
    understand: {
      lines: ['A switch is a simple device that either breaks the circuit or completes it.',
        'Switch ON: the circuit is closed, so current flows and the bulb glows. Switch OFF: the circuit is open.',
        'In a circuit with one path, the switch works wherever it is placed.'],
      terms: [{ term: 'Switch ON (closed)', sym: 'swOn' }, { term: 'Switch OFF (open)', sym: 'swOff' }, { term: 'Electric cell', sym: 'cell' }, { term: 'Electric bulb', sym: 'bulb' }],
      quiz: { q: 'Why should you switch OFF before changing a bulb?', options: ['OFF opens the circuit, so no current flows to the holder', 'OFF makes the bulb cool down faster', 'OFF stores the electricity inside the switch'], correct: 0,
        why: ['Yes. With the circuit open, no current flows through the holder, so it is safer.', 'Cooling is nice, but the real reason is that OFF opens the circuit.', 'A switch can’t store electricity. It only opens or closes the path.'] },
    },
  },
  {
    id: 3, title: 'Conductors and insulators', learn: 'Which materials let current pass through them.', grade: 'Class 6',
    hook: 'Why are electric wires made of copper inside, but covered with plastic outside?',
    aim: 'Test seven everyday things. Find out which ones let current pass and make the bulb glow.',
    skill: 'SC06B03_L01_S02', science: 'Conductors and insulators',
    posts: { N: [-3.75, -1.3], P: [-1.85, -1.3], B1: [1.3, -1.55], B2: [2.8, -1.55], G1: [-0.8, 1.75], G2: [0.8, 1.75] },
    parts: [
      { id: 'cell', type: 'cell', a: 'N', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B1', b: 'B2' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B1', bow: [0, -0.35], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B2', b: 'G2', bow: [1.9, 0.2], color: 0x26262b },
      { id: 'w3', type: 'wire', a: 'G1', b: 'N', bow: [-1.6, 0.6], color: 0x26262b },
      { id: 'gap', slot: true, accepts: ['key', 'coin', 'foil', 'pencil', 'bamboo', 'rubber', 'comb'], a: 'G1', b: 'G2', tester: true },
    ],
    crocs: [{ at: [-0.82, 1.75], dir: 1 }, { at: [0.82, 1.75], dir: -1 }],
    async run(G) {
      G.tray(['key', 'coin', 'foil', 'pencil', 'bamboo', 'rubber', 'comb'].map(type => ({ type, test: true })));
      G.goal('Test all seven things across the gap.', 'Tap a thing in the tray, make a guess, then watch the bulb.'); G.showResults(true);
      await G.until(() => G.tested() >= 7);
      await G.wait(600);
      await G.info('Look at your results. All the metal things made the bulb glow. The pencil lead did too, a little.');
      await G.ask('Pencil lead is not a metal. Did it let current pass?', ['Yes, a little: the bulb glowed dimly', 'No, only metals let current pass'], 0,
        ['Right. Pencil lead is made of graphite. It is not a metal, but it still lets current pass.', 'Look at your results: the bulb glowed dimly with the pencil lead. Graphite is not a metal, but it still lets current pass.']);
      G.goal('Now close the gap with something that lets current pass.', 'Tap a thing from the “Bulb glows” list.');
      await G.until(() => G.lit('bulb')); await G.wait(600); G.cheer();
    },
    understand: {
      sort: true,
      lines: ['Materials that let current pass through them are conductors: metals like iron, copper and aluminium, and also graphite (pencil lead).',
        'Materials that do not let current pass are insulators: rubber, plastic, dry wood and bamboo.',
        'We tested every object in the same circuit and changed only the object. That made it a fair test.',
        'Our body and tap water also conduct electricity. Never experiment with plug points at home.'],
      terms: [{ term: 'Conductor' }, { term: 'Insulator' }, { term: 'Fair test' }],
      quiz: { q: 'Why are electric wires covered with plastic?', options: ['Plastic is an insulator, so it stops current reaching our hands', 'Plastic makes the current flow faster', 'Plastic makes the wire conduct better'], correct: 0,
        why: ['Yes. The copper inside carries the current; the plastic insulator keeps it from flowing into us.', 'Plastic doesn’t carry current at all. It is there to stop it reaching us.', 'Plastic is an insulator. The copper inside does the conducting.'] },
    },
  },
  {
    id: 4, title: 'Two cells together', learn: 'Joining two cells to make a battery.', grade: 'Class 6 · 7',
    hook: 'Why does a torch hold two cells, and why does it show which way they must go?',
    aim: 'Find out how to make the bulb brighter by adding a second cell.',
    skill: 'SC07B03_L04_S01', science: 'Cells joined together: a battery',
    posts: { P: [2.15, 1.85], M: [0.0, 1.85], N: [-2.15, 1.85], B1: [-0.75, -1.55], B2: [0.75, -1.55] },
    parts: [
      { id: 'c1', type: 'cell', a: 'M', b: 'P' },
      { id: 'bulb', type: 'bulb', a: 'B2', b: 'B1' },
      { id: 'w1', type: 'wire', a: 'P', b: 'B2', bow: [1.5, 0.1], color: 0xc8352b },
      { id: 'w2', type: 'wire', a: 'B1', b: 'N', bow: [-1.5, 0.1], color: 0x26262b },
      { id: 'c2', slot: true, accepts: ['cell', 'wire'], a: 'N', b: 'M', bow: [0, 0.8] },
    ],
    meter: true, removable: ['c2'],
    async run(G) {
      G.tray([{ type: 'wire' }]);
      G.goal('First, light the bulb with one cell: fill the empty space with a wire.', PLACE); await G.until(() => G.lit('bulb')); await G.wait(900); G.mark('1 cell');
      await G.predict('What happens if a second cell, joined the right way, takes the wire’s place?', ['The bulb gets brighter', 'It stays the same', 'It gets dimmer'], 0,
        { options: ['Two cells give a bigger push to the current', 'The bulb gets an extra wire', 'Two cells always push against each other'], correct: 0 });
      G.tray([{ type: 'cell', flip: true }]);
      G.goal('Take out the wire, then put the second cell in.', 'Tap ↩ next to the wire, then tap the cell in the tray.'); await G.until(() => G.has('c2', 'cell')); await G.wait(1200);
      // This cell went in the wrong way round. Not the test of the prediction yet, so the verdict waits (hold = true).
      await G.observe(!G.lit('bulb'), 'It stays dark! This cell went in the wrong way round. Look at the middle: two – ends are touching, so the cells push against each other and no current flows.', true);
      G.goal('Turn the new cell around.', 'Tap ⟲ Turn on the cell you just added.'); await G.until(() => G.lit('bulb') && G.bright('bulb') > 0.8); await G.wait(900); G.mark('2 cells'); G.cheer();
      await G.observe(true, 'Much brighter! Now + joins –, so both cells push the same way. More push gives more current, and more light.');
    },
    understand: {
      lines: ['Two or more cells joined together make a battery. The positive terminal of one cell joins the negative terminal of the next.',
        'Joined this way, the cells push current the same way, so more current flows and the bulb glows brighter.',
        'If one cell is turned around, the cells push against each other and the bulb stays dark. That is why torches show which way the cells go.'],
      terms: [{ term: 'Electric cell', sym: 'cell' }, { term: 'Battery', sym: 'battery' }, { term: 'Positive terminal (+)' }, { term: 'Negative terminal (–)' }],
      quiz: { q: 'A torch takes two cells. One is put in upside down. What happens?', options: ['The bulb stays dark or very dim', 'The bulb is twice as bright', 'Nothing changes'], correct: 0,
        why: ['Yes. One cell pushes against the other, so (almost) no current flows.', 'Only when they are joined + to – do they add up.', 'It does change: the cells now push against each other.'] },
    },
  },
];
