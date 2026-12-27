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
  N04: { name: 'Two by Two', page: 'The Animals', steps: [
    { id: 'N04.sheep', icon: '🐑', text: c => c.animalStep('sheep').text, at: c => c.animalStep('sheep').at, done: c => c.pairIn('sheep'), hint: c => c.animalStep('sheep').hint },
    { id: 'N04.goat', icon: '🐐', text: c => c.animalStep('goat').text, at: c => c.animalStep('goat').at, done: c => c.pairIn('goat'), hint: c => c.animalStep('goat').hint },
    { id: 'N04.deer', icon: '🦌', text: c => c.animalStep('deer').text, at: c => c.animalStep('deer').at, done: c => c.pairIn('deer'), hint: c => c.animalStep('deer').hint }] }
};
