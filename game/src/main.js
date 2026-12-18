// Emberfall Duels: boot, screens and turn flow. Rules live in state.js,
// Vex's brain in ai.js, painting in render.js, input in input.js.

import { CARDS, RIVALS } from './cards.js';
import { draftBoons, applyBoon, recordVictory, nextRival, BOONS } from './campaign.js';
import {
  createGame, startTurn, playSpirit, playSpell, attackWith,
  legalLanes, logLine, makeSpirit, checkWinner, rotateOmen,
  flareLantern, canFlare, drawCard,
} from './state.js';
import { chooseFoePlay } from './ai.js';
import {
  renderHeroBar, renderFoeHand, renderLanes, renderPlayerHand,
  renderLog, renderTitleCards, renderOmen, renderRivals,
  renderBoonDraft, renderBoonChip,
} from './render.js';
import { bindInput } from './input.js';
import { sounds, toggleMute, isMuted } from './audio.js';
import { startEmbers, floatText, shakeStage, showToast } from './effects.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let difficulty = 'story';
let rival = 'vex';
let game = createGame({ seed, difficulty, rival });
let selected = null;
let cursorLane = 1;
let busy = false;

function uiState() {
  const ui = { phase: game.phase, selected, cursorLane, legalLanes: [], targetLanes: { foe: [], player: [] } };
  if (selected !== null && game.phase === 'player') {
    const cardId = game.player.hand[selected];
    if (cardId) {
      const def = CARDS[cardId];
      if (def.kind === 'spirit') ui.legalLanes = legalLanes(game, game.player, cardId);
      else if (def.target === 'enemy' || def.target === 'enemySpirit') {
        ui.targetLanes.foe = [0, 1, 2].filter((lane) => game.foe.board[lane]);
      } else if (def.target === 'ally') {
        ui.targetLanes.player = [0, 1, 2].filter((lane) => game.player.board[lane]);
      }
    }
  }
  return ui;
}

function hintText() {
  if (game.winner) return 'The duel is decided.';
  if (game.phase === 'foe') return `${RIVALS[rival].name} is taking a turn\u2026`;
  if (canFlare(game.player)) return 'Lantern Charge full! Flare the Lantern (F): burn the strongest enemy for 3, mend 3.';
  if (game.phase !== 'player') return 'The lanterns are lit.';
  if (selected === null) {
    const playable = game.player.hand.some((id) => CARDS[id].cost <= game.player.mana);
    return playable
      ? 'Pick a glowing card, then a glowing lane or target.'
      : 'Nothing left to play. End your turn and attack.';
  }
  const def = CARDS[game.player.hand[selected]];
  if (!def) return '';
  if (def.kind === 'spirit') return `Place ${def.name} on a glowing shrine lane. Matching shrine: +1 Power.`;
  if (def.target === 'none') return `Click ${def.name} again (or press Enter) to cast it.`;
  if (def.target === 'ally') return `Choose one of your spirits for ${def.name}.`;
  return `Choose an enemy spirit${def.target === 'enemy' ? ' or the rival hero' : ''} for ${def.name}.`;
}

function render() {
  const ui = uiState();
  const foeTargetable = selected !== null && game.phase === 'player'
    && CARDS[game.player.hand[selected]]?.target === 'enemy';
  renderHeroBar($('foe-bar'), game, 'foe', foeTargetable);
  renderHeroBar($('player-bar'), game, 'player', false);
  renderFoeHand($('foe-hand'), game);
  renderLanes($('lanes'), game, ui);
  renderPlayerHand($('player-hand'), game, ui);
  renderLog($('log'), game);
  renderOmen($('omen'), game);
  renderBoonChip($('boon-chip'), game);
  $('flare-btn').disabled = !(game.phase === 'player' && canFlare(game.player) && !busy && !game.winner);
  $('flare-btn').innerHTML = canFlare(game.player)
    ? '&#127982; Flare the Lantern! <span>F</span><small>burn strongest enemy 3 &middot; mend 3</small>'
    : `&#127982; Lantern Charge ${game.player.charge}/${game.player.maxCharge} <span>F</span><small>fallen spirits fill the lantern</small>`;
  $('round-label').textContent = `Round ${Math.max(1, game.round)} \u00b7 ${difficulty === 'challenge' ? 'Challenge' : 'Story'} duel`;
  $('turn-banner').textContent = game.winner
    ? (game.winner === 'player' ? 'Victory!' : 'Defeat')
    : game.phase === 'player' ? 'Your turn'
    : game.phase === 'foe' ? `${RIVALS[rival].name}\u2019s turn` : 'Emberfall Duels';
  $('turn-banner').className = game.phase === 'foe' ? 'foe-turn' : '';
  $('hint').textContent = hintText();
  $('end-turn').disabled = game.phase !== 'player' || busy;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, shot ? 0 : ms));

function spiritElement(uid) {
  return document.querySelector(`[data-uid="${uid}"]`);
}

async function playEvents(events) {
  for (const event of events) {
    if (event.type === 'lunge') {
      const el = spiritElement(event.spirit.uid);
      if (el) {
        el.classList.add(event.spirit.owner === 'player' ? 'lunge-up' : 'lunge-down');
        sounds.hit();
        await wait(420);
        el.classList.remove('lunge-up', 'lunge-down');
      }
    } else if (event.type === 'spiritHit') {
      const el = spiritElement(event.spirit.uid);
      floatText(el, `-${event.amount}`, 'damage');
      if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 450); }
    } else if (event.type === 'heroHit') {
      const bar = event.side === game.foe ? $('foe-bar') : $('player-bar');
      floatText(bar, `-${event.amount}`, 'damage big');
      shakeStage();
      sounds.heroHit();
    } else if (event.type === 'heal') {
      const bar = event.side === game.foe ? $('foe-bar') : $('player-bar');
      floatText(bar, `+${event.amount}`, 'heal');
      sounds.heal();
    } else if (event.type === 'death') {
      sounds.death();
    } else if (event.type === 'spell') {
      sounds.spell();
    } else if (event.type === 'play') {
      sounds.play();
      const el = spiritElement(event.spirit.uid);
      if (el) el.classList.add('just-played');
    } else if (event.type === 'evolve') {
      const el = spiritElement(event.spirit.uid);
      floatText(el, 'EVOLVED!', 'heal');
      sounds.victory();
    } else if (event.type === 'flare') {
      shakeStage();
      sounds.spell();
    } else if (event.type === 'aegis') {
      floatText(spiritElement(event.spirit.uid), 'AEGIS', 'heal');
      sounds.select();
    } else if (event.type === 'echo' || event.type === 'chill') {
      sounds.spell();
    } else if (event.type === 'buff') {
      floatText(spiritElement(event.spirit.uid), '+2/+1', 'heal');
      sounds.heal();
    }
  }
}

async function resolveEvents(events) {
  render();
  await playEvents(events);
  render();
  if (checkWinner(game)) showEnd();
}

function showEnd() {
  game.phase = 'over';
  const won = game.winner === 'player';
  $('end-eyebrow').textContent = won ? 'THE LAST LANTERN FALLS' : 'YOUR LANTERN GOES DARK';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-title').className = won ? 'won' : 'lost';
  const next = won ? nextRival(rival) : null;
  if (won && !shot) recordVictory(rival);
  $('end-text').textContent = won
    ? `${RIVALS[rival].name} bows over a shattered lantern.${game.boon ? ` Boon: ${BOONS[game.boon].name}.` : ''}${next ? ` The Lantern Road opens: ${RIVALS[next].name} awaits.` : ' The last lantern is lit. The road is yours.'}`
    : `${RIVALS[rival].name} hangs your lantern beside the others. Draft a new boon and take it back.`;
  $('end-stats').innerHTML = `
    <div><b>${game.round}</b><span>rounds</span></div>
    <div><b>${game.stats.damageDealt}</b><span>damage to rival</span></div>
    <div><b>${game.stats.cardsPlayed}</b><span>cards played</span></div>
    <div><b>${game.stats.resonance}</b><span>Resonances</span></div>
    <div><b>${game.stats.combo || 0}</b><span>Combo x3</span></div>
    <div><b>${game.stats.evolutions || 0}</b><span>Evolutions</span></div>
    <div><b>${game.stats.flares || 0}</b><span>Lantern flares</span></div>
    <div><b>${game.stats.rallies || 0}</b><span>Rallies</span></div>
    <div><b>${game.stats.bossPhase ? 'Yes' : 'No'}</b><span>Boss phase</span></div>`;
  $('end-screen').classList.remove('hidden');
  if (won) sounds.victory(); else sounds.defeat();
  render();
}

function newGame(nextDifficulty) {
  if (nextDifficulty) difficulty = nextDifficulty;
  seed = Math.floor(Math.random() * 1e9);
  game = createGame({ seed, difficulty, rival });
  selected = null;
  busy = false;
  game.boonOffer = draftBoons(game.rng);
  game.phase = 'boon';
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('boon-subtitle').textContent = `One boon bends this duel against ${RIVALS[rival].name}. Pick the rule you want to break.`;
  renderBoonDraft($('boon-row'), game.boonOffer, RIVALS[rival].name);
  $('boon-screen').classList.remove('hidden');
  sounds.select();
  render();
}

function chooseBoon(boonId) {
  if (game.phase !== 'boon') return;
  const line = applyBoon(game, boonId, drawCard);
  game.round = 1;
  game.phase = 'player';
  startTurn(game, game.player);
  if (line) logLine(game, line, 'good');
  logLine(game, `The duel begins. You draw first blood or ${RIVALS[rival].name} does.`, 'good');
  $('boon-screen').classList.add('hidden');
  sounds.turn();
  showToast(`Boon: ${BOONS[boonId].name} — your turn`);
  render();
}

async function flare() {
  if (game.phase !== 'player' || busy || game.winner || !canFlare(game.player)) return;
  busy = true;
  selected = null;
  const events = flareLantern(game, game.player);
  await resolveEvents(events);
  busy = false;
  render();
}

async function castSelected(target) {
  if (selected === null || busy) return;
  busy = true;
  const index = selected;
  selected = null;
  const events = playSpell(game, game.player, index, target);
  await resolveEvents(events);
  busy = false;
  render();
}

async function placeSelected(lane) {
  if (selected === null || busy) return;
  const cardId = game.player.hand[selected];
  if (!cardId || CARDS[cardId].kind !== 'spirit') return;
  if (!legalLanes(game, game.player, cardId).includes(lane)) {
    showToast('That lane is taken. Pick a glowing lane.');
    return;
  }
  busy = true;
  const index = selected;
  selected = null;
  const events = playSpirit(game, game.player, index, lane);
  await resolveEvents(events);
  busy = false;
  render();
}

async function attackPhase(side) {
  for (let lane = 0; lane < 3; lane++) {
    if (game.winner) return;
    if (!side.board[lane]) continue;
    const events = attackWith(game, side, lane);
    await resolveEvents(events);
    await wait(260);
  }
}

async function foeTurn() {
  game.phase = 'foe';
  selected = null;
  render();
  await wait(700);
  startTurn(game, game.foe);
  logLine(game, `${RIVALS[rival].name} draws and the lanterns lean closer.`);
  if (canFlare(game.foe) && !game.winner) {
    await resolveEvents(flareLantern(game, game.foe));
    await wait(620);
  }
  render();
  await wait(650);
  for (let step = 0; step < 10 && !game.winner; step++) {
    const play = chooseFoePlay(game);
    if (!play) break;
    const events = play.kind === 'spirit'
      ? playSpirit(game, game.foe, play.handIndex, play.lane)
      : playSpell(game, game.foe, play.handIndex, play.target);
    await resolveEvents(events);
    await wait(620);
  }
  if (!game.winner) {
    logLine(game, `${RIVALS[rival].name} signals the attack.`);
    render();
    await wait(450);
    await attackPhase(game.foe);
  }
  if (game.winner) return;
  game.round += 1;
  rotateOmen(game);
  game.phase = 'player';
  startTurn(game, game.player);
  logLine(game, `Round ${game.round}: your mana rises to ${game.player.maxMana}.`, 'good');
  sounds.turn();
  showToast(`Round ${game.round} \u2014 your turn`);
  render();
}

async function endTurn() {
  if (game.phase !== 'player' || busy || game.winner) return;
  busy = true;
  selected = null;
  game.phase = 'animating';
  logLine(game, 'Your spirits attack!');
  render();
  await wait(400);
  await attackPhase(game.player);
  busy = false;
  if (!game.winner) await foeTurn();
  render();
}

function onHandCard(index) {
  if (game.phase !== 'player' || busy) return;
  const cardId = game.player.hand[index];
  if (!cardId) return;
  const def = CARDS[cardId];
  if (def.cost > game.player.mana) {
    showToast(`${def.name} costs ${def.cost} mana. You have ${game.player.mana}.`);
    return;
  }
  if (def.kind === 'spirit' && !game.player.board.some((s) => !s)) {
    showToast('All three lanes are full.');
    return;
  }
  if (selected === index && def.kind === 'spell' && def.target === 'none') {
    castSelected(null);
    return;
  }
  selected = selected === index ? null : index;
  sounds.select();
  render();
}

function onBoardSpirit(sideName, lane) {
  if (game.phase !== 'player' || busy || selected === null) return;
  const def = CARDS[game.player.hand[selected]];
  if (!def || def.kind !== 'spell') return;
  if (sideName === 'foe' && (def.target === 'enemy' || def.target === 'enemySpirit')) {
    castSelected({ lane });
  } else if (sideName === 'player' && def.target === 'ally') {
    castSelected({ lane });
  }
}

function setupShotScene() {
  rival = 'ninth';
  game = createGame({ seed, difficulty: 'story', rival });
  game.omen = { suit: 'ember', name: 'Ember Rising', text: 'Ember spirits +1 Power this round.' };
  game.round = 6;
  game.phase = 'player';
  game.bossPhase = true;
  game.player.life = 14;
  game.foe.life = 13;
  game.player.mana = 5; game.player.maxMana = 6;
  game.foe.mana = 1; game.foe.maxMana = 6;
  game.player.hand = ['cinderHound', 'briarWolf', 'voidLantern', 'lanternNova', 'rootSnare'];
  game.boon = 'venomVial';
  game.player.charge = 3;
  game.foe.charge = 2;
  game.foe.hand = ['magmaGolem', 'sparkDart', 'groveCub', 'starfall'];
  game.player.deck = game.player.deck.slice(0, 22);
  game.foe.deck = game.foe.deck.slice(0, 23);
  const caller = makeSpirit('tideCaller', 'player');
  caller.evolved = true; caller.marks = 2; caller.power += 1; caller.health = 6; caller.maxHealth = 7;
  const wolf = makeSpirit('briarWolf', 'player'); wolf.marks = 1;
  game.player.board = [wolf, caller, makeSpirit('ancientEnt', 'player')];
  const shark = makeSpirit('riptideShark', 'foe'); shark.health = 2; shark.marks = 1; shark.power += 1;
  const lamp = makeSpirit('voidLantern', 'foe'); lamp.power += 1;
  const archer = makeSpirit('starArcher', 'foe'); archer.power += 1;
  game.foe.board = [shark, lamp, archer];
  game.stats = { damageDealt: 14, cardsPlayed: 11, resonance: 2, combo: 1, evolutions: 1, flares: 0, rallies: 2, bossPhase: 1 };
  logLine(game, 'Combo x3! Your third card draws another.', 'good');
  logLine(game, 'Rally! Tide Caller lifts 2 allies for +1 Power.', 'good');
  logLine(game, 'Venom! Riptide Shark takes 1 more.', 'good');
  logLine(game, 'Tide Caller EVOLVES! +1 Power, +2 Health.', 'good');
  logLine(game, 'BOSS PHASE! The Ninth Lantern enrages at half Life: spirits +1 Power, draws a card.', 'bad');
  logLine(game, 'Boon drafted: Venom Vial. Your spirits gain Venom.', 'good');
  logLine(game, 'Your Lantern Charge is full — flare it!', 'good');
  selected = 0;
  cursorLane = 0;
  $('title-screen').classList.add('hidden');
  if (shot === 'victory' || shot === 'defeat') {
    game.round = 8;
    game.stats = shot === 'victory'
      ? { damageDealt: 27, cardsPlayed: 18, resonance: 3, combo: 2, evolutions: 2, flares: 1, rallies: 3, bossPhase: 1 }
      : { damageDealt: 11, cardsPlayed: 13, resonance: 2, combo: 1, evolutions: 1, flares: 1, rallies: 1, bossPhase: 1 };
    game.winner = shot === 'victory' ? 'player' : 'foe';
    if (shot === 'victory') game.foe.life = 0; else game.player.life = 0;
    selected = null;
    render();
    showEnd();
    return;
  }
  render();
}

function boot() {
  startEmbers($('embers'));
  renderTitleCards($('title-cards'));
  renderRivals($('rival-row'), rival);
  bindInput({
    onHandCard,
    onBoardSpirit,
    onLane: (lane) => { cursorLane = lane; placeSelected(lane); },
    onFoeHero: () => {
      if (selected === null) return;
      const def = CARDS[game.player.hand[selected]];
      if (def && def.target === 'enemy') castSelected({ hero: true });
    },
    onEndTurn: endTurn,
    onFlare: flare,
    onBoon: chooseBoon,
    onHelp: (show) => {
      const el = $('help-screen');
      const next = show === null ? el.classList.contains('hidden') : show;
      el.classList.toggle('hidden', !next);
    },
    onSound: () => {
      const muted = toggleMute();
      $('sound-btn').innerHTML = `Sound ${muted ? 'off' : 'on'} <span>M</span>`;
      if (!isMuted()) sounds.select();
    },
    onRestart: () => newGame(difficulty),
    onPlay: (next) => newGame(next || difficulty),
    onRival: (next) => { rival = next; renderRivals($('rival-row'), rival); sounds.select(); },
    onTitle: () => {
      $('end-screen').classList.add('hidden');
      $('title-screen').classList.remove('hidden');
      game.phase = 'title';
      render();
    },
    onCursor: (delta) => {
      cursorLane = (cursorLane + delta + 3) % 3;
      render();
    },
    onConfirmLane: () => {
      if (selected === null) return;
      const def = CARDS[game.player.hand[selected]];
      if (def && def.kind === 'spell' && def.target === 'none') castSelected(null);
      else placeSelected(cursorLane);
    },
    onCancel: () => { selected = null; render(); },
  });
  if (shot === 'table' || shot === 'victory' || shot === 'defeat') setupShotScene();
  else if (shot === 'boon') {
    rival = 'ninth';
    game = createGame({ seed, difficulty: 'story', rival });
    game.phase = 'boon';
    game.boonOffer = ['venomVial', 'rallyBanner', 'harvestMoon'];
    $('title-screen').classList.add('hidden');
    $('boon-subtitle').textContent = 'One boon bends this duel against The Ninth Lantern. Pick the rule you want to break.';
    renderBoonDraft($('boon-row'), game.boonOffer, RIVALS[rival].name);
    $('boon-screen').classList.remove('hidden');
    render();
  } else render();
}

boot();
