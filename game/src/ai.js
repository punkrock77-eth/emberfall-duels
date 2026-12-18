// Warden Vex: a readable, greedy opponent. Every choice is scored in the
// open here, so his plays can be read and countered: he blocks the lane
// that threatens him most, matches shrines, and saves removal for the
// biggest spirit he can kill.

import { CARDS, LANES } from './cards.js';
import { canAfford, effectivePower, legalLanes } from './state.js';

function spiritScore(game, cardId, lane) {
  const def = CARDS[cardId];
  const player = game.player;
  const foe = game.foe;
  let score = def.power * 2 + def.health + def.cost;
  if (def.suit === 'star' || def.suit === LANES[lane].suit) score += 3; // shrine match
  const opposite = player.board[lane];
  if (opposite) {
    const threat = effectivePower(opposite, lane);
    score += threat; // blocking a heavy lane matters
    if (def.health > threat) score += 4; // survives the trade
    if (def.power >= opposite.health) score += 4; // wins the trade
  } else {
    score += 5; // open lane: straight at the hero
  }
  if (def.keywords.includes('Guard')) {
    const incoming = player.board.reduce(
      (sum, s, i) => sum + (s && !foe.board[i] ? effectivePower(s, i) : 0), 0,
    );
    score += Math.min(8, incoming);
  }
  if (def.keywords.includes('Swift')) score += 3;
  if (def.keywords.includes('Aegis')) score += 4;
  if (def.keywords.includes('Echo')) score += 3;
  if (def.keywords.includes('Chill')) score += 3;
  if (def.keywords.includes('Pierce')) score += 2;
  if (def.keywords.includes('Kindle')) score += 2;
  if (def.keywords.includes('Rally')) score += foe.board.filter(Boolean).length * 2;
  if (def.keywords.includes('Venom')) score += 3;
  if (def.keywords.includes('Harvest')) score += 3;
  if (def.keywords.includes('Foresight')) score += 2;
  if (def.keywords.includes('Drain') && foe.life <= 10) score += 3;
  if (foe.suitsPlayed.includes(def.suit) && !foe.resonanceUsed) score += 2;
  return score;
}

function bestSpiritPlay(game) {
  const foe = game.foe;
  let best = null;
  foe.hand.forEach((cardId, handIndex) => {
    if (CARDS[cardId].kind !== 'spirit' || !canAfford(foe, cardId)) return;
    for (const lane of legalLanes(game, foe, cardId)) {
      const score = spiritScore(game, cardId, lane);
      if (!best || score > best.score) best = { handIndex, lane, score, kind: 'spirit' };
    }
  });
  return best;
}

function strongestPlayerSpirit(game) {
  let best = null;
  game.player.board.forEach((spirit, lane) => {
    if (!spirit) return;
    const value = effectivePower(spirit, lane) + spirit.health;
    if (!best || value > best.value) best = { spirit, lane, value };
  });
  return best;
}

function spellPlay(game) {
  const foe = game.foe;
  const player = game.player;
  const target = strongestPlayerSpirit(game);
  for (let handIndex = 0; handIndex < foe.hand.length; handIndex++) {
    const cardId = foe.hand[handIndex];
    const def = CARDS[cardId];
    if (def.kind !== 'spell' || !canAfford(foe, cardId)) continue;
    if (cardId === 'sparkDart') {
      if (player.life <= 2) return { handIndex, target: { hero: true }, kind: 'spell' };
      if (target && target.spirit.health <= 2 && target.value >= 6) {
        return { handIndex, target: { lane: target.lane }, kind: 'spell' };
      }
    }
    if (cardId === 'frostbind' && target && effectivePower(target.spirit, target.lane) >= 5) {
      return { handIndex, target: { lane: target.lane }, kind: 'spell' };
    }
    if (cardId === 'starfall') {
      const count = player.board.filter(Boolean).length;
      const kills = player.board.filter((s) => s && s.health <= 2).length;
      if (count >= 2 && kills >= 1) return { handIndex, target: null, kind: 'spell' };
    }
    if (cardId === 'mendlight' && foe.life <= 12) {
      return { handIndex, target: null, kind: 'spell' };
    }
    if (cardId === 'renewal' && foe.life <= 10) {
      return { handIndex, target: null, kind: 'spell' };
    }
    if (cardId === 'kindleFlame') {
      if (player.life <= 3) return { handIndex, target: { hero: true }, kind: 'spell' };
      if (target && target.spirit.health <= 3 && target.value >= 7) {
        return { handIndex, target: { lane: target.lane }, kind: 'spell' };
      }
    }
    if (cardId === 'tideWard') {
      let lane = -1; let missing = 0;
      foe.board.forEach((spirit, i) => {
        if (spirit && spirit.maxHealth - spirit.health > missing) {
          missing = spirit.maxHealth - spirit.health; lane = i;
        }
      });
      if (lane >= 0 && missing >= 3) return { handIndex, target: { lane }, kind: 'spell' };
    }
    if (cardId === 'lanternNova') {
      const count = player.board.filter(Boolean).length;
      const kills = player.board.filter((s) => s && s.health <= 3).length;
      if (count >= 2 && kills >= 1) return { handIndex, target: null, kind: 'spell' };
    }
    if (cardId === 'rootSnare' && target && effectivePower(target.spirit, target.lane) >= 4) {
      return { handIndex, target: { lane: target.lane }, kind: 'spell' };
    }
    if (cardId === 'emberSurge') {
      let lane = -1; let power = 0;
      foe.board.forEach((spirit, i) => {
        if (spirit && effectivePower(spirit, i) > power) { power = effectivePower(spirit, i); lane = i; }
      });
      if (lane >= 0 && power >= 4) return { handIndex, target: { lane }, kind: 'spell' };
    }
  }
  return null;
}

// One decision at a time; main.js asks again after each play resolves,
// so Resonance mana and fresh draws are always accounted for.
export function chooseFoePlay(game) {
  const spell = spellPlay(game);
  const spirit = bestSpiritPlay(game);
  // Removal first when it kills something real; otherwise build the board.
  if (spell && CARDS[game.foe.hand[spell.handIndex]].target !== 'none') return spell;
  if (spirit) return spirit;
  return spell;
}

export function foeIntentText(game) {
  const foe = game.foe;
  const name = foe.name.replace(/^The /, '');
  const playable = foe.hand.filter((id) => canAfford(foe, id)).length;
  if (foe.mana >= 5 && foe.hand.length >= 3) return `${name} is holding something heavy\u2026`;
  if (playable === 0) return `${name} has nothing affordable.`;
  return `${name} can afford ${playable} of ${foe.hand.length} cards.`;
}
