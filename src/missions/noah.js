/* Noah's Valley mission data (M1: N01, N02, N04). Pure data: the game supplies a context object `c` to every function.
   A mission is an ordered list of steps; the current step is the first whose done(c) is false. Each step has
     id     stable checkpoint ID (also what the hint timer and the tests key on)
     icon   one picture for children who do not read yet
     text   what the goal chip says (string or function of c)
     at     where the compass should point (function of c, returns {x,z})
     hint   what the 💡 button says
   Activities reference the reusable systems by name (measure, saw, hammer); the numbers here are the only place they are tuned. */
window.LLM = window.LLM || {};
LLM.talks = {
  noahHello: { start: 'hello', nodes: {
    hello: { who: 'Noah', text: 'Hello, little friend! I am Noah.', choices: [{ icon: '👋', label: 'Hi Noah!', go: 'ark' }] },
    ark: { who: 'Noah', text: 'God asked me to build this great big boat. It is called an ark.', go: 'menu' },
    menu: { who: 'Noah', text: 'What would you like to know?', choices: [{ icon: '❓', label: 'Why?', go: 'why', once: true }, { icon: '📏', label: 'How big?', go: 'big', once: true }, { icon: '🔨', label: 'Can I help?', go: 'help' }], go: 'help' },
    why: { who: 'Noah', text: 'A great flood is coming. The ark will keep my family and the animals safe.', go: 'menu' },
    big: { who: 'Noah', text: 'God said 300 cubits long! A cubit is from your elbow to your fingertips.', go: 'menu' },
    help: { who: 'Noah', text: 'Yes, please! My measuring rope is on the other bench. Bring it here and we will measure a board.', go: null } } }
};
/* N02: what each of the five wall pieces needs before it can be carried. Varied on purpose so no step is done five times in a row. */
LLM.boards = [
  { slot: 0, kind: 'tall', measure: { target: 4, total: 6 }, saw: { at: .66 }, pegs: 2, say: 'First we measure, then we cut.' },
  { slot: 1, kind: 'tall', saw: { at: .66 }, pegs: 2, say: 'This one is marked already. It just needs sawing.' },
  { slot: 2, kind: 'tall', pegs: 3, say: 'I cut this one for you. Take it to the wall.' },
  { slot: 3, kind: 'beam', measure: { target: 3, total: 6 }, saw: { at: .5 }, pegs: 2, say: 'A short beam this time: three cubits.' },
  { slot: 4, kind: 'beam', pegs: 3, say: 'The last beam is ready.' }];
/* N04: how each species comes to trust the child. need = things to do once each; the game reads these, it does not hard-code species. */
LLM.species = {
  sheep: { icon: '🐑', need: ['feed', 'pet'], food: 'clover', followGap: 1.8, calm: 'Sheep trust you once they are fed and petted.' },
  goat: { icon: '🐐', need: ['lure'], food: 'hay', followGap: 2.0, curious: true, calm: 'Goats follow anyone holding hay. They wander off to look at things, then come back.' },
  deer: { icon: '🦌', need: ['calm'], followGap: 5.5, shy: true, calm: 'Deer are shy. Walk up slowly and stay near until the hearts fill.' } };
/* N03: three stalls to get ready. Each task is a thing to carry from beside the door to the stall with the matching picture, and
   (for two of them) a hands-on activity once it is set down. `placed` is what stands in the stall before the activity, `result` after.
   carryScale: the copy in the child's hands is smaller so the child stays in view (set after Mike's v0.15 review; the pack suggested 1.0 / 0.62 / 0.62). The real thing keeps its size.
   The food bin's goal does not name the stall: finding the matching picture is that task's activity. */
LLM.n03 = [
  { id: 'bed', pickup: 'n03_bedding', stall: 'sheep', who: '🐑', whoName: 'sheep', item: 'bedding_bundle', placed: 'bedding_bundle', result: 'bedding_mat', carryScale: 0.5, showStall: true,
    icon: '🛏️', take: 'Pick up the bedding', takeHint: 'The bundle of bedding is beside the door. Press the gold button to pick it up.',
    carry: 'Carry the bedding to the sheep stall 🐑', carryHint: 'Look for the sheep picture 🐑 above a gate. Walk in through the open gate.', wrong: 'The bedding is for the sheep 🐑.',
    mini: 'spread', workIcon: '🧺', work: 'Spread the bedding', workHint: 'Stand by the bundle in the sheep stall and press the gold button. Slide your finger over the floor to rake the straw.',
    miniOpts: { icon: '🧺', title: 'Rake the straw over the floor', done: 'Soft and cosy!' }, later: 'The bundle is waiting in the stall. Spread it when you are ready.', cheer: 'A soft bed for the sheep!' },
  { id: 'water', pickup: 'n03_water', stall: 'goat', who: '🐐', whoName: 'goats', item: 'trough_empty', placed: 'trough_empty', result: 'trough_full', carryScale: 0.5, showStall: true,
    icon: '💧', take: 'Pick up the water trough', takeHint: 'The empty trough is beside the door. Press the gold button to pick it up.',
    carry: 'Carry the trough to the goat stall 🐐', carryHint: 'Look for the goat picture 🐐 above a gate. Walk in through the open gate.', wrong: 'The trough is for the goats 🐐.',
    mini: 'pour', workIcon: '💧', work: 'Fill the trough', workHint: 'Stand by the trough in the goat stall and press the gold button. Press and hold to pour. Let go at the gold line.',
    miniOpts: { icon: '💧', title: 'Hold to pour. Let go at the line.', done: 'Fresh, cool water!', full: 'Full to the top!' }, later: 'The trough is in its stall. Fill it when you are ready.', cheer: 'Fresh water for the goats!' },
  { id: 'food', pickup: 'n03_food', stall: 'deer', who: '🦌', whoName: 'deer', item: 'food_bin_empty', placed: null, result: 'food_bin_empty', carryScale: 0.52, showStall: false,
    icon: '🌾', take: 'Pick up the food bin', takeHint: 'The food bin is beside the door. Press the gold button to pick it up.',
    carry: 'Find the stall that still needs a food bin', carryHint: 'Two stalls are ready. Which animal has nothing yet? Look at the pictures above the gates: the deer 🦌.', wrong: 'Which stall has no food bin yet?',
    mini: null, cheer: 'Now the deer have a place for their food!' }
];
LLM.missions = {
  N01: { name: 'Meet Noah', page: 'Noah', steps: [
    { id: 'N01.clover', icon: '🍀', text: 'Pick some clover', at: c => c.CLOVER, done: c => c.G.n01.friend || c.P.carry === 'clover', hint: 'Walk to the green clover patch just ahead and press the gold button.' },
    { id: 'N01.lamb', icon: '🐑', text: 'Feed the lamb', at: c => c.nearestOf('sheep'), done: c => c.G.n01.friend, hint: 'Carry the clover to a lamb and press the gold button to feed it.' },
    { id: 'N01.road', icon: '🧭', text: c => 'Follow the road to ' + c.nextLandmark().n, at: c => c.nextLandmark(), done: c => c.G.talk || c.G.n01.cp.length >= 3, hint: 'Follow the brown road and the little lights. The 🏃 button runs.' },
    { id: 'N01.noah', icon: '👋', text: 'Say hello to Noah', at: c => c.noah, done: c => c.G.talk, hint: 'Noah is the man in the robe by the wooden wall. Stand next to him and press the gold button.' },
    { id: 'N01.rope', icon: '🪢', text: 'Fetch the measuring rope', at: c => c.ropeSpot(), done: c => c.G.n01.give || c.P.carry === 'rope', hint: 'The rope is on the other workbench, under the striped roof to the left.' },
    { id: 'N01.measure', icon: '📏', text: 'Measure the board with Noah', at: c => c.bench('tall'), done: c => c.G.n01.give, hint: 'Carry the rope to Noah\'s bench and press the gold button. Then pull the rope to the gold flag.' }] },
  N02: { name: 'Builder\'s Helper', page: 'The Ark', steps: [
    { id: 'N02.wood', icon: '🪵', text: c => c.P.carry === 'bundle' ? 'Set the wood down by the wall · ' + c.G.bundles.length + '/3' : 'Bring wood to the yard · ' + c.G.bundles.length + '/3', at: c => c.P.carry === 'bundle' ? c.DROP : c.nearestBundle(), done: c => c.G.bundles.length >= 3, hint: 'Three bundles of wood lie around the yard. Pick one up and carry it to the gold ring.' },
    { id: 'N02.build', icon: c => c.boardStep().icon, text: c => c.boardStep().text + ' · ' + c.G.slots.length + '/5', at: c => c.boardStep().at, done: c => c.G.slots.length >= 5, hint: c => c.boardStep().hint },
    { id: 'N02.show', icon: '⭐', text: 'Show Noah the finished wall', at: c => c.noah, done: c => c.G.insp, hint: 'Talk to Noah. He wants to see what you built.' }] },
  // N03 happens inside the ark. `deck` says which deck a step is on (no deck = out in the valley); the game points the way there.
  N03: { name: 'A Place for Everyone', page: 'A Place for Everyone', steps: [
    { id: 'N03.enter', icon: '🚪', text: 'Go up the ramp and inside the ark', at: c => c.arkDoor(), done: c => c.G.n03.in || c.G.n03.done, hint: 'Walk up the long ramp onto the ark. Two lanterns and a door sign mark the way in.' },
    { id: 'N03.meet', icon: '👋', text: 'Say hello to Shem', deck: 'animals', at: c => c.helper(), done: c => c.G.n03.meet || c.G.n03.done, hint: 'Shem is Noah\'s son. He is waiting just inside.' },
    { id: 'N03.work', icon: c => c.n03Step().icon, text: c => c.n03Step().text, deck: 'animals', at: c => c.n03Step().at, ring: c => c.n03Step().ring, done: c => c.n03Ready() || c.G.n03.done, hint: c => c.n03Step().hint },
    { id: 'N03.tell', icon: '⭐', text: 'Tell Shem the stalls are ready', deck: 'animals', at: c => c.helper(), done: c => c.G.n03.done, hint: 'Talk to Shem. He wants to see what you did.' }] },
  N04: { name: 'Two by Two', page: 'The Animals', steps: [
    { id: 'N04.sheep', icon: '🐑', text: c => c.animalStep('sheep').text, at: c => c.animalStep('sheep').at, done: c => c.pairIn('sheep'), hint: c => c.animalStep('sheep').hint },
    { id: 'N04.goat', icon: '🐐', text: c => c.animalStep('goat').text, at: c => c.animalStep('goat').at, done: c => c.pairIn('goat'), hint: c => c.animalStep('goat').hint },
    { id: 'N04.deer', icon: '🦌', text: c => c.animalStep('deer').text, at: c => c.animalStep('deer').at, done: c => c.pairIn('deer'), hint: c => c.animalStep('deer').hint },
    // v0.17: the six animals go aboard. Without the interior art (very old or broken builds) this step counts as done so nobody is stuck.
    { id: 'N04.board', icon: '🚪', text: 'Lead the animals up the ramp and inside', at: c => c.boardAt(), done: c => c.G.board || !c.canBoard(), hint: 'Walk to the animals beside the ark. They will follow you. Lead them up the long ramp to the door with two lanterns, then press the gold button.' }] },
  // N05 (v0.18): the supplies deck, then the gates on the animal deck
  N05: { name: 'Supplies for the Voyage', page: 'Supplies for the Voyage', steps: [
    { id: 'N05.ledger', icon: '📜', text: 'Look at the supply list', deck: 'supplies', at: c => c.n05Ledger(), ring: 1.4, done: c => c.G.n05.led || c.G.n05.done, hint: 'Go down the stairs to the supplies deck. The list lies on the table in the middle. Stand next to it and press the gold button.' },
    { id: 'N05.carry', icon: c => c.n05Step().icon, text: c => c.n05Step().text, deck: 'supplies', at: c => c.n05Step().at, ring: c => c.n05Step().ring, done: c => c.n05AllIn() || c.G.n05.done, hint: c => c.n05Step().hint },
    { id: 'N05.gates', icon: '🚪', text: c => 'Close the stall gates · ' + c.G.n05.gates.length + '/3', deck: 'animals', at: c => c.n05GateAt(), ring: 1.4, done: c => c.G.n05.gates.length >= 3 || c.G.n05.done, hint: 'Go back up to the animal deck. Stand in the aisle in front of an open gate and press the gold button to close it.' },
    { id: 'N05.tell', icon: '⭐', text: 'Tell Shem everything is ready', deck: 'animals', at: c => c.helper(), done: c => c.G.n05.done, hint: 'Talk to Shem on the animal deck.' }] },
  // N06 (v0.19): the rain, caring for the animals from the aisle, one loose basket, and the family
  N06: { name: 'Safe Inside', page: 'Safe Inside', steps: [
    { id: 'N06.rain', icon: '👋', text: 'Talk to Shem', deck: 'animals', at: c => c.helper(), done: c => c.G.n06.rain || c.G.n06.done, hint: 'Shem is on the animal deck. Stand next to him and press the gold button.' },
    { id: 'N06.care', icon: c => c.n06Step().icon, text: c => c.n06Step().text, deck: 'animals', at: c => c.n06Step().at, ring: c => c.n06Step().ring, done: c => c.G.n06.care.length >= 3 || c.G.n06.done, hint: c => c.n06Step().hint },
    { id: 'N06.basket', icon: '🧺', text: c => c.P.carry === 'item' ? 'Set the basket on the rack' : 'Pick up the loose basket', deck: 'animals', at: c => c.n06BasketAt(), ring: 1.3, done: c => c.G.n06.basket || c.G.n06.done, hint: 'A basket has slid loose near the far stairs. Pick it up and set it on the rack by the wall.' },
    { id: 'N06.family', icon: '👪', text: 'Visit Noah and his family', deck: 'family', at: c => c.n06Noah(), done: c => c.G.n06.done, hint: 'Go up the stairs to the family deck. Noah is there with his family. Stand next to him and press the gold button.' }] },
  // N07 (v0.20): the lookout. The child watches; the birds and the water are never the child's doing.
  N07: { name: 'Looking for Land', page: 'Looking for Land', steps: [
    { id: 'N07.look', icon: c => c.n07Step().icon, text: c => c.n07Step().text, deck: 'observation', at: c => c.n07Step().at, ring: 1.2, done: c => c.G.n07.done, hint: c => c.n07Step().hint }] },
  // N08 (v0.21): dry land. The animals are let go in pairs, a seedling is planted, and the rainbow appears as God's sign.
  N08: { name: 'The Rainbow Promise', page: 'The Rainbow Promise', steps: [
    { id: 'N08.land', icon: c => c.n08Step().icon, text: c => c.n08Step().text, deck: 'dry', at: c => c.n08Step().at, ring: c => c.n08Step().ring, done: c => c.G.n08.done, hint: c => c.n08Step().hint }] }
};
