// Card catalog for Emberfall Duels: suits, shrines, every card definition
// and the two deck lists. Pure data, no game state.

export const SUITS = {
  ember: { label: 'Ember', glyph: 'M12 2 C15 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 9 9 7 12 2 Z', color: '#ff7a3c' },
  tide: { label: 'Tide', glyph: 'M12 2 C12 2 5 10 5 15 a7 7 0 0 0 14 0 C19 10 12 2 12 2 Z', color: '#38b6ff' },
  grove: { label: 'Grove', glyph: 'M20 4 C11 4 4 9 4 18 C4 19 4 20 4 20 C13 20 20 14 20 4 Z M4 20 C7 14 12 9 18 6', color: '#5fd35f' },
  star: { label: 'Star', glyph: 'M12 2 L14.5 9 L22 9.5 L16 14 L18 21.5 L12 17.5 L6 21.5 L8 14 L2 9.5 L9.5 9 Z', color: '#ffd84d' },
};

export const LANES = [
  { id: 'ember', name: 'Ember Shrine', suit: 'ember' },
  { id: 'tide', name: 'Tide Shrine', suit: 'tide' },
  { id: 'grove', name: 'Grove Shrine', suit: 'grove' },
];

// art: which drawn spirit portrait render.js paints on the card face.
export const CARDS = {
  cinderImp:   { name: 'Cinder Imp',    cost: 1, suit: 'ember', kind: 'spirit', power: 2, health: 1, keywords: ['Swift'], art: 'imp', text: 'Swift. Strikes the moment it lands.' },
  puddleSprite:{ name: 'Puddle Sprite', cost: 1, suit: 'tide',  kind: 'spirit', power: 1, health: 3, keywords: ['Guard'], art: 'sprite', text: 'Guard. Small, brave, very damp.' },
  emberFox:    { name: 'Ember Fox',     cost: 2, suit: 'ember', kind: 'spirit', power: 3, health: 2, keywords: [], art: 'fox', text: 'It steals warmth and keeps the change.' },
  groveCub:    { name: 'Grove Cub',     cost: 2, suit: 'grove', kind: 'spirit', power: 2, health: 4, keywords: ['Bloom'], art: 'cub', text: 'Bloom: heal your hero for 2.' },
  starMoth:    { name: 'Star Moth',     cost: 2, suit: 'star',  kind: 'spirit', power: 2, health: 2, keywords: ['Foresight'], art: 'moth', text: 'Foresight: draw a card. Matches every shrine.' },
  tideSerpent: { name: 'Tide Serpent',  cost: 3, suit: 'tide',  kind: 'spirit', power: 3, health: 5, keywords: [], art: 'serpent', text: 'The river remembers every duel.' },
  thornback:   { name: 'Thornback',     cost: 3, suit: 'grove', kind: 'spirit', power: 2, health: 6, keywords: ['Guard', 'Thorns'], art: 'turtle', text: 'Guard. Thorns: attackers take 1.' },
  lanternWisp: { name: 'Lantern Wisp',  cost: 3, suit: 'star',  kind: 'spirit', power: 4, health: 3, keywords: ['Swift'], art: 'wisp', text: 'Swift. Matches every shrine.' },
  magmaGolem:  { name: 'Magma Golem',   cost: 4, suit: 'ember', kind: 'spirit', power: 5, health: 5, keywords: [], art: 'golem', text: 'Built from a mountain that lost its temper.' },
  reefGuardian:{ name: 'Reef Guardian', cost: 4, suit: 'tide',  kind: 'spirit', power: 3, health: 8, keywords: ['Guard'], art: 'guardian', text: 'Guard. The tide wall holds.' },
  elderStag:   { name: 'Elder Stag',    cost: 4, suit: 'grove', kind: 'spirit', power: 5, health: 6, keywords: ['Bloom'], art: 'stag', text: 'Bloom: heal your hero for 3.' },
  ashPhoenix:  { name: 'Ash Phoenix',   cost: 5, suit: 'ember', kind: 'spirit', power: 5, health: 4, keywords: ['Swift', 'Drain'], art: 'phoenix', text: 'Swift. Drain: its damage heals you.' },
  starDrake:   { name: 'Starfall Drake',cost: 5, suit: 'star',  kind: 'spirit', power: 6, health: 5, keywords: ['Spark'], art: 'drake', text: 'Spark: deal 2 to the strongest enemy. Matches every shrine.' },
  deepLeviathan:{ name: 'Deep Leviathan',cost: 6, suit: 'tide', kind: 'spirit', power: 8, health: 7, keywords: [], art: 'leviathan', text: 'When it surfaces, the table tilts.' },
  worldrootTitan:{ name: 'Worldroot Titan',cost: 6, suit: 'grove',kind: 'spirit', power: 7, health: 9, keywords: ['Guard', 'Bloom'], art: 'titan', text: 'Guard. Bloom: heal your hero for 3.' },

  sparkDart:   { name: 'Spark Dart',    cost: 1, suit: 'ember', kind: 'spell', target: 'enemy', art: 'dart', text: 'Deal 2 damage to an enemy spirit or Vex.' },
  mendlight:   { name: 'Mendlight',     cost: 2, suit: 'star',  kind: 'spell', target: 'none', art: 'mend', text: 'Heal your hero for 4. Draw a card.' },
  emberSurge:  { name: 'Ember Surge',   cost: 2, suit: 'ember', kind: 'spell', target: 'ally', art: 'surge', text: 'Give a friendly spirit +2 Power and +1 Health.' },
  frostbind:   { name: 'Frostbind',     cost: 3, suit: 'tide',  kind: 'spell', target: 'enemySpirit', art: 'frost', text: 'Deal 1 to an enemy spirit and freeze it: it skips its next attack.' },
  starfall:    { name: 'Starfall',      cost: 3, suit: 'star',  kind: 'spell', target: 'none', art: 'fall', text: 'Deal 2 damage to every enemy spirit.' },
  renewal:     { name: 'Renewal',       cost: 4, suit: 'grove', kind: 'spell', target: 'none', art: 'renewal', text: 'Heal your hero for 6. Your spirits gain +2 Health.' },
  kindleSprite:{ name: 'Kindle Sprite', cost: 2, suit: 'ember', kind: 'spirit', power: 2, health: 2, keywords: ['Kindle'], art: 'kindle', text: 'Kindle: gain 1 mana when played.' },
  mistArcher:  { name: 'Mist Archer',   cost: 3, suit: 'tide',  kind: 'spirit', power: 4, health: 2, keywords: ['Pierce'], art: 'archer', text: 'Pierce: excess damage hits the enemy hero.' },
  briarWitch:  { name: 'Briar Witch',   cost: 4, suit: 'grove', kind: 'spirit', power: 3, health: 5, keywords: ['Thorns', 'Bloom'], art: 'witch', text: 'Thorns. Bloom: heal your hero for 3.' },
  cometKnight: { name: 'Comet Knight',  cost: 5, suit: 'star',  kind: 'spirit', power: 5, health: 4, keywords: ['Swift', 'Pierce'], art: 'knight', text: 'Swift. Pierce. Matches every shrine.' },
  kindleFlame: { name: 'Kindle Flame',  cost: 2, suit: 'ember', kind: 'spell', target: 'enemy', art: 'dart', text: 'Deal 3 damage. Kindle: gain 1 mana.' },
  tideWard:    { name: 'Tide Ward',     cost: 2, suit: 'tide',  kind: 'spell', target: 'ally', art: 'mend', text: 'Heal a friendly spirit for 4. It gains +1 Power.' },
  dawnPaladin: { name: 'Dawn Paladin',  cost: 4, suit: 'star',  kind: 'spirit', power: 3, health: 5, keywords: ['Guard', 'Aegis'], art: 'paladin', text: 'Guard. Aegis: shrugs off the first damage. Matches every shrine.' },
  rimeOracle:  { name: 'Rime Oracle',   cost: 3, suit: 'tide',  kind: 'spirit', power: 2, health: 4, keywords: ['Foresight', 'Chill'], art: 'oracle', text: 'Foresight: draw a card. Chill: freeze the strongest enemy.' },
  cinderRevenant:{ name: 'Cinder Revenant', cost: 4, suit: 'ember', kind: 'spirit', power: 4, health: 3, keywords: ['Swift', 'Echo'], art: 'revenant', text: 'Swift. Echo: when it dies, it returns to your hand once.' },

  // Rev5 expansion: Rally, Venom and Harvest join the keyword set, and
  // the catalog grows to 40 cards across all four suits.
  cinderHound: { name: 'Cinder Hound',  cost: 2, suit: 'ember', kind: 'spirit', power: 3, health: 2, keywords: ['Swift', 'Rally'], art: 'hound', text: 'Swift. Rally: your other spirits gain +1 Power.' },
  pyreSage:    { name: 'Pyre Sage',     cost: 3, suit: 'ember', kind: 'spirit', power: 2, health: 4, keywords: ['Kindle', 'Foresight'], art: 'sage', text: 'Kindle: gain 1 mana. Foresight: draw a card.' },
  tideCaller:  { name: 'Tide Caller',   cost: 3, suit: 'tide',  kind: 'spirit', power: 2, health: 5, keywords: ['Rally'], art: 'caller', text: 'Rally: your other spirits gain +1 Power. The tide answers.' },
  riptideShark:{ name: 'Riptide Shark', cost: 4, suit: 'tide',  kind: 'spirit', power: 5, health: 3, keywords: ['Pierce', 'Venom'], art: 'shark', text: 'Pierce. Venom: spirits it strikes take 1 more.' },
  briarWolf:   { name: 'Briar Wolf',    cost: 3, suit: 'grove', kind: 'spirit', power: 4, health: 3, keywords: ['Venom'], art: 'wolf', text: 'Venom: spirits it strikes take 1 more. Thorns in its teeth.' },
  ancientEnt:  { name: 'Ancient Ent',   cost: 5, suit: 'grove', kind: 'spirit', power: 4, health: 9, keywords: ['Guard', 'Harvest'], art: 'ent', text: 'Guard. Harvest: when it dies, draw a card.' },
  starArcher:  { name: 'Star Archer',   cost: 3, suit: 'star',  kind: 'spirit', power: 3, health: 3, keywords: ['Pierce', 'Foresight'], art: 'starbow', text: 'Pierce. Foresight: draw a card. Matches every shrine.' },
  voidLantern: { name: 'Void Lantern',  cost: 4, suit: 'star',  kind: 'spirit', power: 4, health: 4, keywords: ['Aegis', 'Echo'], art: 'voidlamp', text: 'Aegis. Echo: returns to your hand once. Matches every shrine.' },
  lanternNova: { name: 'Lantern Nova',  cost: 4, suit: 'star',  kind: 'spell', target: 'none', art: 'nova', text: 'Deal 3 damage to every enemy spirit. Heal your hero for 2.' },
  rootSnare:   { name: 'Root Snare',    cost: 2, suit: 'grove', kind: 'spell', target: 'enemySpirit', art: 'snare', text: 'Deal 2 to an enemy spirit and freeze it: it skips its next attack.' },
};

// Five rivals on the lantern road. Each reads differently: Vex guards,
// the Mire Mother heals and thorns, Sable freezes and draws, the Ash King
// races face damage, and the Ninth Lantern itself waits at the road's end.
// Every rival has a boss phase: at half Life they enrage, their spirits
// gain +1 Power, and they draw a card (see damageHero in state.js).
export const RIVALS = {
  vex:   { name: 'Warden Vex',        title: 'Keeper of the Ninth Lantern', life: 20, hand: 4, style: 'Guards & removal' },
  mire:  { name: 'Mire Mother',       title: 'She Who Roots the Dark',      life: 23, hand: 4, style: 'Thorns & healing' },
  sable: { name: 'Sable Cartographer', title: 'She Maps the Drowned Roads', life: 22, hand: 5, style: 'Freeze & draw' },
  ash:   { name: 'The Ash King',      title: 'Last Flame of Emberfall',     life: 24, hand: 5, style: 'Swift & Pierce race' },
  ninth: { name: 'The Ninth Lantern', title: 'The Light That Eats Lights',  life: 27, hand: 5, style: 'Boss: enrages at half Life' },
};

// The counter wheel: Ember burns Grove, Grove drinks Tide, Tide douses
// Ember. A spirit striking a countered suit hits for +1 Power. Star is
// outside the wheel and is never countered.
export const COUNTERS = { ember: 'grove', grove: 'tide', tide: 'ember' };

// One omen rules each round: spirits of its suit strike for +1 Power,
// on top of any shrine bonus. Star omens bless Star spirits only.
export const OMENS = [
  { suit: 'ember', name: 'Ember Rising', text: 'Ember spirits +1 Power this round.' },
  { suit: 'tide',  name: 'Tide Turning', text: 'Tide spirits +1 Power this round.' },
  { suit: 'grove', name: 'Grove Waking', text: 'Grove spirits +1 Power this round.' },
  { suit: 'star',  name: 'Starfall Hour', text: 'Star spirits +1 Power this round.' },
];

export const PLAYER_DECK = [
  'cinderImp', 'cinderImp', 'puddleSprite', 'emberFox', 'emberFox', 'groveCub',
  'starMoth', 'starMoth', 'tideSerpent', 'thornback', 'lanternWisp', 'magmaGolem',
  'reefGuardian', 'elderStag', 'ashPhoenix', 'starDrake', 'deepLeviathan', 'worldrootTitan',
  'sparkDart', 'sparkDart', 'mendlight', 'emberSurge', 'emberSurge', 'frostbind',
  'starfall', 'renewal', 'groveCub', 'tideSerpent',
  'kindleSprite', 'mistArcher', 'briarWitch', 'cometKnight', 'kindleFlame', 'tideWard',
  'dawnPaladin', 'rimeOracle', 'cinderRevenant',
  'cinderHound', 'pyreSage', 'tideCaller', 'riptideShark', 'briarWolf',
  'ancientEnt', 'starArcher', 'voidLantern', 'lanternNova', 'rootSnare',
];

export const FOE_DECK = [
  'cinderImp', 'puddleSprite', 'puddleSprite', 'emberFox', 'groveCub', 'groveCub',
  'starMoth', 'tideSerpent', 'tideSerpent', 'thornback', 'thornback', 'lanternWisp',
  'magmaGolem', 'reefGuardian', 'elderStag', 'ashPhoenix', 'starDrake', 'deepLeviathan',
  'worldrootTitan', 'sparkDart', 'mendlight', 'emberSurge', 'frostbind', 'frostbind',
  'starfall', 'renewal', 'emberFox', 'magmaGolem',
  'kindleSprite', 'mistArcher', 'briarWitch', 'cometKnight', 'kindleFlame', 'tideWard',
  'dawnPaladin', 'rimeOracle', 'cinderRevenant',
  'cinderHound', 'pyreSage', 'tideCaller', 'riptideShark', 'briarWolf',
  'ancientEnt', 'starArcher', 'voidLantern', 'lanternNova', 'rootSnare',
];

export function cardDef(id) {
  return CARDS[id];
}

export function suitLabel(suit) {
  return SUITS[suit].label;
}
