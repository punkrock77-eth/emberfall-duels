// Game state and rules for Emberfall Duels. No DOM in here: main.js drives
// the turn flow and render.js paints whatever this module computes.

import { CARDS, LANES, PLAYER_DECK, FOE_DECK, RIVALS, OMENS, COUNTERS } from './cards.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let nextUid = 1;

export function makeSpirit(cardId, owner) {
  const def = CARDS[cardId];
  return {
    uid: nextUid++, cardId, owner,
    power: def.power, health: def.health, maxHealth: def.health,
    frozen: false, justPlayed: true,
  };
}

function makeSide(name, deckIds, rng, life) {
  return {
    name, life, maxLife: life,
    mana: 0, maxMana: 0,
    deck: shuffled(deckIds, rng), hand: [],
    board: [null, null, null],
    fatigue: 0, suitsPlayed: [], resonanceUsed: false, cardsThisTurn: 0,
  };
}

export function createGame({ seed = 1, difficulty = 'story', rival = 'vex' } = {}) {
  const rng = makeRng(seed);
  const foeDef = RIVALS[rival] || RIVALS.vex;
  const foeLife = difficulty === 'challenge' ? foeDef.life + 6 : foeDef.life;
  const game = {
    rng, difficulty, rival, round: 0, phase: 'title',
    omen: OMENS[Math.floor(rng() * OMENS.length)],
    player: makeSide('You, the Lantern Keeper', PLAYER_DECK, rng, 20),
    foe: makeSide(foeDef.name, FOE_DECK, rng, foeLife),
    log: [], stats: { damageDealt: 0, cardsPlayed: 0, resonance: 0 },
    winner: null,
  };
  for (let i = 0; i < 4; i++) drawCard(game, game.player);
  for (let i = 0; i < (difficulty === 'challenge' ? foeDef.hand + 1 : foeDef.hand); i++) drawCard(game, game.foe);
  return game;
}

export function rotateOmen(game) {
  const next = OMENS.filter((omen) => omen.suit !== game.omen.suit);
  game.omen = next[Math.floor(game.rng() * next.length)];
  logLine(game, `Omen: ${game.omen.name}. ${game.omen.text}`, 'good');
  return game.omen;
}

export function otherSide(game, side) {
  return side === game.player ? game.foe : game.player;
}

export function logLine(game, text, tone = '') {
  game.log.push({ text, tone });
  if (game.log.length > 40) game.log.shift();
}

export function drawCard(game, side) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(game, side, side.fatigue, 'The empty deck bites');
    return null;
  }
  const id = side.deck.pop();
  if (side.hand.length >= 7) {
    logLine(game, `${side === game.player ? 'Your' : 'Vex\u2019s'} hand is full: ${CARDS[id].name} burns away.`, 'bad');
    return null;
  }
  side.hand.push(id);
  return id;
}

export function startTurn(game, side) {
  side.maxMana = Math.min(7, side.maxMana + 1);
  side.mana = side.maxMana;
  side.suitsPlayed = [];
  side.resonanceUsed = false;
  side.cardsThisTurn = 0;
  for (const spirit of side.board) if (spirit) spirit.justPlayed = false;
  drawCard(game, side);
}

export function shrineBonus(spirit, laneIndex) {
  const def = CARDS[spirit.cardId];
  return def.suit === 'star' || def.suit === LANES[laneIndex].suit ? 1 : 0;
}

export function effectivePower(spirit, laneIndex, game = null) {
  const omenBonus = game && game.omen && CARDS[spirit.cardId].suit === game.omen.suit ? 1 : 0;
  return spirit.power + shrineBonus(spirit, laneIndex) + omenBonus;
}

export function canAfford(side, cardId) {
  return CARDS[cardId].cost <= side.mana;
}

export function legalLanes(game, side, cardId) {
  if (CARDS[cardId].kind !== 'spirit') return [];
  return [0, 1, 2].filter((lane) => !side.board[lane]);
}

// Spend mana, remove from hand, apply Resonance. Returns the definition.
function payForCard(game, side, handIndex) {
  const cardId = side.hand[handIndex];
  const def = CARDS[cardId];
  side.hand.splice(handIndex, 1);
  side.mana -= def.cost;
  if (side === game.player) game.stats.cardsPlayed += 1;
  if (side.suitsPlayed.includes(def.suit) && !side.resonanceUsed) {
    side.resonanceUsed = true;
    side.mana += 1;
    if (side === game.player) game.stats.resonance += 1;
    logLine(game, `Resonance! ${def.suit} answers ${def.suit}: +1 mana.`, 'good');
  }
  side.suitsPlayed.push(def.suit);
  side.cardsThisTurn += 1;
  if (side.cardsThisTurn === 3) {
    logLine(game, `Combo x3! ${side === game.player ? 'Your' : 'The rival\u2019s'} third card draws another.`, 'good');
    if (side === game.player) game.stats.combo = (game.stats.combo || 0) + 1;
    drawCard(game, side);
  }
  return { cardId, def };
}

export function playSpirit(game, side, handIndex, lane) {
  const { cardId, def } = payForCard(game, side, handIndex);
  const spirit = makeSpirit(cardId, side === game.player ? 'player' : 'foe');
  side.board[lane] = spirit;
  logLine(game, `${side === game.player ? 'You play' : 'Vex plays'} ${def.name} at the ${LANES[lane].name}.`);
  const events = [{ type: 'play', spirit, lane }];
  applyOnPlay(game, side, spirit, lane, events);
  return events;
}

function applyOnPlay(game, side, spirit, lane, events) {
  const def = CARDS[spirit.cardId];
  const foe = otherSide(game, side);
  if (def.keywords.includes('Bloom')) {
    const amount = spirit.cardId === 'groveCub' ? 2 : 3;
    healHero(game, side, amount);
    events.push({ type: 'heal', side, amount });
  }
  if (def.keywords.includes('Foresight')) {
    drawCard(game, side);
    logLine(game, 'Star Moth shows a glimpse: draw a card.', 'good');
  }
  if (def.keywords.includes('Spark')) {
    let best = null;
    foe.board.forEach((enemy, i) => {
      if (enemy && (!best || enemy.health > best.enemy.health)) best = { enemy, lane: i };
    });
    if (best) {
      damageSpirit(game, foe, best.lane, 2, events);
      logLine(game, `Starfall Drake sparks ${CARDS[best.enemy.cardId].name} for 2.`, 'good');
    } else {
      damageHero(game, foe, 2, 'Starfall Drake sparks');
      events.push({ type: 'heroHit', side: foe, amount: 2 });
    }
  }
  if (def.keywords.includes('Kindle')) {
    side.mana += 1;
    logLine(game, `Kindle! ${def.name} feeds the flame: +1 mana.`, 'good');
  }
  if (def.keywords.includes('Swift')) {
    events.push(...attackWith(game, side, lane));
  }
}

// target: {lane} for a spirit, {hero:true} for the hero, null for no target.
export function playSpell(game, side, handIndex, target) {
  const { cardId, def } = payForCard(game, side, handIndex);
  const foe = otherSide(game, side);
  const events = [{ type: 'spell', cardId }];
  logLine(game, `${side === game.player ? 'You cast' : 'Vex casts'} ${def.name}.`);
  if (cardId === 'sparkDart') {
    if (target && target.hero) {
      damageHero(game, foe, 2, 'Spark Dart');
      events.push({ type: 'heroHit', side: foe, amount: 2 });
    } else if (target) damageSpirit(game, foe, target.lane, 2, events);
  } else if (cardId === 'mendlight') {
    healHero(game, side, 4);
    drawCard(game, side);
    events.push({ type: 'heal', side, amount: 4 });
  } else if (cardId === 'emberSurge' && target) {
    const spirit = side.board[target.lane];
    if (spirit) {
      spirit.power += 2; spirit.health += 1; spirit.maxHealth += 1;
      logLine(game, `${CARDS[spirit.cardId].name} surges to ${effectivePower(spirit, target.lane)} Power.`, 'good');
      events.push({ type: 'buff', spirit, lane: target.lane });
    }
  } else if (cardId === 'frostbind' && target) {
    const spirit = foe.board[target.lane];
    if (spirit) {
      spirit.frozen = true;
      logLine(game, `${CARDS[spirit.cardId].name} is frozen solid.`, 'good');
      damageSpirit(game, foe, target.lane, 1, events);
    }
  } else if (cardId === 'starfall') {
    [0, 1, 2].forEach((lane) => { if (foe.board[lane]) damageSpirit(game, foe, lane, 2, events); });
  } else if (cardId === 'kindleFlame') {
    if (target && target.hero) {
      damageHero(game, foe, 3, 'Kindle Flame');
      events.push({ type: 'heroHit', side: foe, amount: 3 });
    } else if (target) damageSpirit(game, foe, target.lane, 3, events);
    side.mana += 1;
    logLine(game, 'Kindle! The flame feeds back: +1 mana.', 'good');
  } else if (cardId === 'tideWard' && target) {
    const spirit = side.board[target.lane];
    if (spirit) {
      spirit.power += 1;
      spirit.health = Math.min(spirit.maxHealth, spirit.health + 4);
      logLine(game, `Tide Ward mends ${CARDS[spirit.cardId].name}.`, 'good');
      events.push({ type: 'buff', spirit, lane: target.lane });
    }
  } else if (cardId === 'renewal') {
    healHero(game, side, 6);
    side.board.forEach((spirit) => {
      if (spirit) { spirit.health += 2; spirit.maxHealth += 2; }
    });
    events.push({ type: 'heal', side, amount: 6 });
  }
  return events;
}

export function healHero(game, side, amount) {
  const before = side.life;
  side.life = Math.min(side.maxLife, side.life + amount);
  if (side.life > before) {
    logLine(game, `${side === game.player ? 'You heal' : 'Vex heals'} for ${side.life - before}.`, 'good');
  }
}

export function damageHero(game, side, amount, source) {
  side.life -= amount;
  if (side === game.foe) game.stats.damageDealt += amount;
  logLine(game, `${source}: ${side === game.player ? 'you take' : 'Vex takes'} ${amount}.`, side === game.player ? 'bad' : 'good');
  checkWinner(game);
}

export function damageSpirit(game, side, lane, amount, events) {
  const spirit = side.board[lane];
  if (!spirit) return;
  spirit.health -= amount;
  events.push({ type: 'spiritHit', spirit, lane, amount });
  if (spirit.health <= 0) {
    side.board[lane] = null;
    logLine(game, `${CARDS[spirit.cardId].name} shatters into embers.`);
    events.push({ type: 'death', spirit, lane });
  }
}

function guardLane(side) {
  return side.board.findIndex(
    (spirit) => spirit && CARDS[spirit.cardId].keywords.includes('Guard'),
  );
}

// One spirit strikes down its lane. Returns animation events.
export function attackWith(game, side, lane) {
  const spirit = side.board[lane];
  const foe = otherSide(game, side);
  const events = [];
  if (!spirit || game.winner) return events;
  if (spirit.frozen) {
    spirit.frozen = false;
    logLine(game, `${CARDS[spirit.cardId].name} thaws out and cannot attack.`);
    events.push({ type: 'thaw', spirit, lane });
    return events;
  }
  const power = effectivePower(spirit, lane, game);
  let targetLane = foe.board[lane] ? lane : guardLane(foe);
  if (targetLane === -1) {
    events.push({ type: 'lunge', spirit, lane, toLane: lane, hero: true });
    damageHero(game, foe, power, CARDS[spirit.cardId].name);
    events.push({ type: 'heroHit', side: foe, amount: power });
    if (CARDS[spirit.cardId].keywords.includes('Drain')) healHero(game, side, power);
    return events;
  }
  const defender = foe.board[targetLane];
  const countered = COUNTERS[CARDS[spirit.cardId].suit] === CARDS[defender.cardId].suit;
  const strike = power + (countered ? 1 : 0);
  events.push({ type: 'lunge', spirit, lane, toLane: targetLane, hero: false });
  logLine(game, `${CARDS[spirit.cardId].name} (${strike}) strikes ${CARDS[defender.cardId].name}${countered ? ' — counter wheel +1!' : '.'}`);
  const excess = strike - defender.health;
  damageSpirit(game, foe, targetLane, strike, events);
  if (excess > 0 && CARDS[spirit.cardId].keywords.includes('Pierce') && !game.winner) {
    damageHero(game, foe, excess, `${CARDS[spirit.cardId].name} pierces through`);
    events.push({ type: 'heroHit', side: foe, amount: excess });
  }
  if (CARDS[spirit.cardId].keywords.includes('Drain')) healHero(game, side, power);
  // The defender strikes back, and Thorns bite on top.
  const back = effectivePower(defender, targetLane, game)
    + (CARDS[defender.cardId].keywords.includes('Thorns') ? 1 : 0);
  if (side.board[lane] === spirit) damageSpirit(game, side, lane, back, events);
  return events;
}

export function checkWinner(game) {
  if (game.winner) return game.winner;
  if (game.foe.life <= 0) game.winner = 'player';
  else if (game.player.life <= 0) game.winner = 'foe';
  return game.winner;
}

export function boardPower(side) {
  return side.board.reduce(
    (sum, spirit, lane) => sum + (spirit ? effectivePower(spirit, lane) : 0), 0,
  );
}
