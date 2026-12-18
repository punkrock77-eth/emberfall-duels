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
    marks: 0, evolved: false,
    aegis: (def.keywords || []).includes('Aegis'),
    echoed: false,
  };
}

// Evolution: a spirit that kills or survives a strike earns an Ember
// Mark. Two marks and it evolves: +1 Power, +2 Health, golden frame.
export function gainMark(game, spirit, events) {
  if (!spirit || spirit.evolved) return;
  spirit.marks += 1;
  if (spirit.marks >= 2) {
    spirit.evolved = true;
    spirit.power += 1;
    spirit.health += 2;
    spirit.maxHealth += 2;
    logLine(game, `${CARDS[spirit.cardId].name} EVOLVES! +1 Power, +2 Health.`, 'good');
    if (spirit.owner === 'player') game.stats.evolutions = (game.stats.evolutions || 0) + 1;
    events.push({ type: 'evolve', spirit });
  }
}

// Lantern Charge: your lantern fills when your spirits fall or your hero
// bleeds. At three pips you may flare it (see flareLantern).
export function gainCharge(game, side, amount = 1) {
  const before = side.charge;
  side.charge = Math.min(side.maxCharge, side.charge + amount);
  if (side.charge === side.maxCharge && before < side.maxCharge) {
    logLine(game, side === game.player
      ? 'Your Lantern Charge is full — flare it!'
      : 'The rival\u2019s Lantern Charge is full. Brace.', side === game.player ? 'good' : 'bad');
  }
}

export function canFlare(side) {
  return side.charge >= side.maxCharge;
}

// The hero power both duelists share: burn the strongest enemy spirit
// for 3 and mend your hero for 3. Costs the whole charge.
export function flareLantern(game, side) {
  if (!canFlare(side) || game.winner) return [];
  const foe = otherSide(game, side);
  side.charge = 0;
  if (side === game.player) game.stats.flares = (game.stats.flares || 0) + 1;
  logLine(game, side === game.player
    ? 'You flare the lantern! The strongest enemy burns for 3.'
    : 'The rival flares their lantern! Your strongest spirit burns for 3.',
  side === game.player ? 'good' : 'bad');
  const events = [{ type: 'flare', side }];
  let best = null;
  foe.board.forEach((spirit, lane) => {
    if (spirit && (!best || spirit.health > best.spirit.health)) best = { spirit, lane };
  });
  if (best) damageSpirit(game, foe, best.lane, 3, events);
  else {
    damageHero(game, foe, 3, 'The lantern flare');
    events.push({ type: 'heroHit', side: foe, amount: 3 });
  }
  healHero(game, side, 3);
  events.push({ type: 'heal', side, amount: 3 });
  return events;
}

function makeSide(name, deckIds, rng, life) {
  return {
    name, life, maxLife: life,
    mana: 0, maxMana: 0,
    deck: shuffled(deckIds, rng), hand: [],
    board: [null, null, null],
    fatigue: 0, suitsPlayed: [], resonanceUsed: false, cardsThisTurn: 0,
    charge: 0, maxCharge: 3, echoUsed: false,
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
    boon: null, boonOffer: [], bossPhase: false,
    log: [], stats: { damageDealt: 0, cardsPlayed: 0, resonance: 0, combo: 0, evolutions: 0, flares: 0, rallies: 0, bossPhase: 0 },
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

export function actorName(game, side) {
  return side === game.player ? 'You' : side.name;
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
    logLine(game, `${side === game.player ? 'Your' : 'The rival\u2019s'} hand is full: ${CARDS[id].name} burns away.`, 'bad');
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
  if (side === game.player && game.boon === 'thornCloak') {
    spirit.health += 1; spirit.maxHealth += 1; spirit.marks = 1;
  }
  if (side === game.player && game.boon === 'shrineBlessing'
      && (def.suit === 'star' || def.suit === LANES[lane].suit)) {
    spirit.power += 1;
  }
  side.board[lane] = spirit;
  logLine(game, `${actorName(game, side)} play${side === game.player ? '' : 's'} ${def.name} at the ${LANES[lane].name}.`);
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
  if (def.keywords.includes('Chill')) {
    let best = null;
    foe.board.forEach((enemy, i) => {
      if (enemy && !enemy.frozen && (!best || enemy.power > best.enemy.power)) best = { enemy, lane: i };
    });
    if (best) {
      best.enemy.frozen = true;
      logLine(game, `Chill! ${def.name} freezes ${CARDS[best.enemy.cardId].name}.`, 'good');
      events.push({ type: 'chill', spirit: best.enemy });
    }
  }
  if (def.keywords.includes('Kindle')) {
    side.mana += 1;
    logLine(game, `Kindle! ${def.name} feeds the flame: +1 mana.`, 'good');
  }
  // Rally (or the Rally Banner relic): every other friendly spirit
  // gains +1 Power permanently when this spirit enters.
  const rallies = def.keywords.includes('Rally')
    || (side === game.player && game.boon === 'rallyBanner');
  if (rallies) {
    let lifted = 0;
    side.board.forEach((ally, i) => {
      if (ally && i !== lane) { ally.power += 1; lifted += 1; events.push({ type: 'buff', spirit: ally, lane: i }); }
    });
    if (lifted) {
      logLine(game, `Rally! ${def.name} lifts ${lifted === 1 ? 'an ally' : `${lifted} allies`} for +1 Power.`, 'good');
      if (side === game.player) game.stats.rallies = (game.stats.rallies || 0) + 1;
    }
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
  logLine(game, `${actorName(game, side)} cast${side === game.player ? '' : 's'} ${def.name}.`);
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
  } else if (cardId === 'lanternNova') {
    [0, 1, 2].forEach((lane) => { if (foe.board[lane]) damageSpirit(game, foe, lane, 3, events); });
    healHero(game, side, 2);
    events.push({ type: 'heal', side, amount: 2 });
    logLine(game, 'Lantern Nova! Every enemy spirit burns for 3.', 'good');
  } else if (cardId === 'rootSnare' && target) {
    const spirit = foe.board[target.lane];
    if (spirit) {
      spirit.frozen = true;
      logLine(game, `Root Snare! ${CARDS[spirit.cardId].name} is rooted and frozen.`, 'good');
      damageSpirit(game, foe, target.lane, 2, events);
    }
  }
  return events;
}

export function healHero(game, side, amount) {
  const before = side.life;
  side.life = Math.min(side.maxLife, side.life + amount);
  if (side.life > before) {
    logLine(game, `${actorName(game, side)} heal${side === game.player ? '' : 's'} for ${side.life - before}.`, 'good');
  }
}

export function damageHero(game, side, amount, source) {
  side.life -= amount;
  gainCharge(game, side);
  if (side === game.foe) game.stats.damageDealt += amount;
  logLine(game, `${source}: ${side === game.player ? 'you take' : `${side.name} takes`} ${amount}.`, side === game.player ? 'bad' : 'good');
  checkWinner(game);
  // Boss phase: every rival enrages once at half Life — their spirits
  // gain +1 Power and they draw a card. The duel turns here.
  if (side === game.foe && !game.winner && !game.bossPhase
      && side.life > 0 && side.life <= side.maxLife / 2) {
    game.bossPhase = true;
    game.stats.bossPhase = 1;
    side.board.forEach((spirit) => { if (spirit) spirit.power += 1; });
    logLine(game, `BOSS PHASE! ${side.name} enrages at half Life: spirits +1 Power, draws a card.`, 'bad');
    drawCard(game, side);
  }
}

export function damageSpirit(game, side, lane, amount, events) {
  const spirit = side.board[lane];
  if (!spirit) return;
  if (spirit.aegis && amount > 0) {
    spirit.aegis = false;
    logLine(game, `Aegis! ${CARDS[spirit.cardId].name} shrugs off the damage.`, 'good');
    events.push({ type: 'aegis', spirit, lane });
    return;
  }
  spirit.health -= amount;
  events.push({ type: 'spiritHit', spirit, lane, amount });
  if (spirit.health <= 0) {
    side.board[lane] = null;
    gainCharge(game, side);
    if ((CARDS[spirit.cardId].keywords || []).includes('Echo') && !side.echoUsed
        && side.hand.length < 7) {
      side.echoUsed = true;
      side.hand.push(spirit.cardId);
      logLine(game, `Echo! ${CARDS[spirit.cardId].name} returns to ${side === game.player ? 'your' : 'the rival\u2019s'} hand.`, 'good');
      events.push({ type: 'echo', spirit, lane });
    } else {
      logLine(game, `${CARDS[spirit.cardId].name} shatters into embers.`);
      events.push({ type: 'death', spirit, lane });
      // Harvest (or the Harvest Moon relic): death feeds the hand.
      const harvests = (CARDS[spirit.cardId].keywords || []).includes('Harvest')
        || (side === game.player && game.boon === 'harvestMoon');
      if (harvests && !game.winner) {
        logLine(game, `Harvest! ${side === game.player ? 'You draw' : `${side.name} draws`} a card from the ashes.`, 'good');
        drawCard(game, side);
      }
    }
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
  const defenderWasAegis = defender.aegis;
  damageSpirit(game, foe, targetLane, strike, events);
  if (!defenderWasAegis && foe.board[targetLane] !== defender) gainMark(game, spirit, events);
  else if (!defenderWasAegis && foe.board[targetLane] === defender) gainMark(game, defender, events);
  // Venom (or the Venom Vial relic): a struck spirit that survived
  // the blow takes 1 more as the poison bites.
  const venomous = CARDS[spirit.cardId].keywords.includes('Venom')
    || (side === game.player && game.boon === 'venomVial');
  if (venomous && !defenderWasAegis && foe.board[targetLane] === defender && !game.winner) {
    logLine(game, `Venom! ${CARDS[defender.cardId].name} takes 1 more.`, 'good');
    damageSpirit(game, foe, targetLane, 1, events);
    if (foe.board[targetLane] !== defender) gainMark(game, spirit, events);
  }
  if (excess > 0 && CARDS[spirit.cardId].keywords.includes('Pierce') && !game.winner) {
    damageHero(game, foe, excess, `${CARDS[spirit.cardId].name} pierces through`);
    events.push({ type: 'heroHit', side: foe, amount: excess });
  }
  if (CARDS[spirit.cardId].keywords.includes('Drain')) healHero(game, side, power);
  // The defender strikes back, and Thorns bite on top.
  const back = effectivePower(defender, targetLane, game)
    + (CARDS[defender.cardId].keywords.includes('Thorns') ? 1 : 0);
  if (side.board[lane] === spirit) {
    const attackerWasAegis = spirit.aegis;
    damageSpirit(game, side, lane, back, events);
    if (!attackerWasAegis && side.board[lane] === spirit) gainMark(game, spirit, events);
  }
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
