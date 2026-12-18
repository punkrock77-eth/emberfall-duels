// Rendering: builds the table, lanes, hands, hero bars and log from game
// state. Card faces are drawn with inline SVG spirit portraits, one per
// card, tinted by suit so suits read by colour and shape at a glance.

import { CARDS, LANES, SUITS, RIVALS } from './cards.js';
import { BOONS, CAMPAIGN_STAGES, loadProgress } from './campaign.js';
import { effectivePower, shrineBonus } from './state.js';
import { foeIntentText } from './ai.js';

const ART = {
  imp: '<path d="M30 18 L42 34 L58 34 L70 18 L64 44 Q50 56 36 44 Z"/><circle cx="43" cy="42" r="3.4" class="eye"/><circle cx="57" cy="42" r="3.4" class="eye"/><path d="M42 52 Q50 57 58 52" class="mouth"/>',
  sprite: '<path d="M50 10 C50 10 28 36 28 50 a22 20 0 0 0 44 0 C72 36 50 10 50 10 Z"/><circle cx="42" cy="50" r="3.4" class="eye"/><circle cx="58" cy="50" r="3.4" class="eye"/><path d="M44 60 Q50 64 56 60" class="mouth"/>',
  fox: '<path d="M24 14 L42 30 L58 30 L76 14 L72 46 L50 70 L28 46 Z"/><circle cx="41" cy="42" r="3.4" class="eye"/><circle cx="59" cy="42" r="3.4" class="eye"/><path d="M46 60 L54 60 L50 66 Z" class="eye"/>',
  cub: '<circle cx="30" cy="24" r="11"/><circle cx="70" cy="24" r="11"/><circle cx="50" cy="46" r="27"/><circle cx="41" cy="44" r="3.6" class="eye"/><circle cx="59" cy="44" r="3.6" class="eye"/><ellipse cx="50" cy="56" rx="8" ry="6" class="muzzle"/><circle cx="50" cy="53" r="2.6" class="eye"/>',
  moth: '<ellipse cx="26" cy="36" rx="22" ry="14" transform="rotate(-28 26 36)"/><ellipse cx="74" cy="36" rx="22" ry="14" transform="rotate(28 74 36)"/><ellipse cx="50" cy="48" rx="9" ry="24"/><circle cx="50" cy="24" r="8"/><path d="M45 18 Q36 6 28 8 M55 18 Q64 6 72 8" class="mouth"/>',
  serpent: '<path d="M14 62 Q34 30 52 46 Q68 60 84 30 L90 18 L76 20 Q70 44 54 34 Q34 22 20 52 Z"/><circle cx="82" cy="26" r="3" class="eye"/><path d="M28 66 Q50 74 74 66" class="mouth"/>',
  turtle: '<path d="M16 58 a34 28 0 0 1 68 0 Z"/><path d="M34 40 L50 30 L66 40 L60 56 L40 56 Z" class="shell"/><circle cx="86" cy="52" r="9"/><circle cx="88" cy="50" r="2.4" class="eye"/><path d="M24 62 L20 72 M76 62 L80 72" class="mouth"/>',
  wisp: '<rect x="34" y="22" width="32" height="42" rx="9"/><path d="M42 22 Q50 8 58 22 M38 64 L62 64 L58 74 L42 74 Z"/><circle cx="50" cy="43" r="11" class="flame"/><circle cx="46" cy="42" r="2.2" class="eye"/><circle cx="54" cy="42" r="2.2" class="eye"/>',
  golem: '<path d="M28 26 L44 14 L62 18 L76 34 L72 70 L30 70 L22 42 Z"/><path d="M30 44 L48 38 L66 46" class="mouth"/><circle cx="42" cy="32" r="3.4" class="eye"/><circle cx="60" cy="32" r="3.4" class="eye"/><path d="M44 56 L58 56" class="mouth"/>',
  guardian: '<path d="M50 8 L80 18 L80 44 Q80 66 50 76 Q20 66 20 44 L20 18 Z"/><path d="M50 20 L68 26 L68 44 Q68 58 50 65 Q32 58 32 44 L32 26 Z" class="shell"/><circle cx="42" cy="40" r="3.4" class="eye"/><circle cx="58" cy="40" r="3.4" class="eye"/>',
  stag: '<path d="M34 34 Q22 16 12 14 M34 34 Q30 14 38 6 M66 34 Q78 16 88 14 M66 34 Q70 14 62 6" class="mouth"/><path d="M34 32 L66 32 L60 62 L50 74 L40 62 Z"/><circle cx="43" cy="46" r="3.4" class="eye"/><circle cx="57" cy="46" r="3.4" class="eye"/><circle cx="50" cy="66" r="2.8" class="eye"/>',
  phoenix: '<path d="M50 26 Q22 4 8 16 Q24 30 34 44 Q20 40 14 50 Q34 56 44 50 L50 74 L56 50 Q66 56 86 50 Q80 40 66 44 Q76 30 92 16 Q78 4 50 26 Z"/><circle cx="50" cy="34" r="9"/><circle cx="50" cy="33" r="2.6" class="eye"/>',
  drake: '<path d="M38 38 Q12 22 6 34 Q20 44 32 50 L40 72 L50 58 L60 72 L68 50 Q80 44 94 34 Q88 22 62 38 L58 22 L50 32 L42 22 Z"/><circle cx="44" cy="46" r="3" class="eye"/><circle cx="56" cy="46" r="3" class="eye"/>',
  leviathan: '<path d="M8 54 Q30 24 58 30 Q84 36 92 18 L94 44 Q78 66 44 66 Q18 66 8 54 Z"/><path d="M40 30 Q48 12 62 14 Q54 24 52 32 Z"/><circle cx="78" cy="42" r="3.4" class="eye"/><path d="M62 56 Q76 58 88 50" class="mouth"/>',
  titan: '<path d="M50 6 L64 30 L78 30 L66 48 L80 48 L58 74 L58 80 L42 80 L42 74 L20 48 L34 48 L22 30 L36 30 Z"/><circle cx="43" cy="52" r="3.2" class="eye"/><circle cx="57" cy="52" r="3.2" class="eye"/>',
  dart: '<path d="M18 66 L66 18 L58 44 L84 34 L44 74 L50 50 Z"/><circle cx="70" cy="24" r="7" class="flame"/>',
  mend: '<path d="M50 12 L58 38 L84 38 L62 54 L70 80 L50 63 L30 80 L38 54 L16 38 L42 38 Z"/>',
  surge: '<path d="M54 4 L22 46 L44 46 L36 78 L78 34 L54 34 Z"/>',
  frost: '<path d="M50 6 L50 78 M18 24 L82 60 M82 24 L18 60 M50 6 L38 20 M50 6 L62 20 M50 78 L38 64 M50 78 L62 64" class="mouth"/>',
  fall: '<path d="M28 8 L36 30 L58 30 L40 44 L46 66 L28 52 L10 66 L16 44 L0 30 L20 30 Z" transform="translate(14 2)"/><path d="M70 40 L76 56 L92 56 L79 66 L84 82 L70 72 L56 82 L61 66 L48 56 L64 56 Z"/>',
  renewal: '<path d="M50 78 L50 40 M50 52 Q30 52 24 30 Q46 32 50 52 M50 44 Q70 44 76 22 Q54 24 50 44"/><circle cx="50" cy="18" r="9" class="flame"/>',
  kindle: '<path d="M50 8 C58 24 74 32 74 52 a24 22 0 1 1 -48 0 C26 32 42 24 50 8 Z"/><circle cx="42" cy="54" r="3.4" class="eye"/><circle cx="58" cy="54" r="3.4" class="eye"/><path d="M44 64 Q50 68 56 64" class="mouth"/>',
  archer: '<path d="M30 10 Q66 42 30 76" class="mouth"/><path d="M30 10 L30 76" class="mouth"/><path d="M30 43 L84 43 M84 43 L70 34 M84 43 L70 52" class="mouth"/><circle cx="52" cy="43" r="6" class="flame"/>',
  witch: '<path d="M50 4 L78 38 L22 38 Z"/><rect x="14" y="38" width="72" height="8" rx="4"/><circle cx="50" cy="60" r="17"/><circle cx="44" cy="58" r="3" class="eye"/><circle cx="56" cy="58" r="3" class="eye"/><path d="M44 68 Q50 64 56 68" class="mouth"/>',
  knight: '<path d="M50 6 L72 18 L72 46 Q72 66 50 78 Q28 66 28 46 L28 18 Z"/><path d="M50 6 L50 78 M32 34 L68 34" class="mouth"/><circle cx="42" cy="26" r="3" class="eye"/><circle cx="58" cy="26" r="3" class="eye"/><path d="M78 12 L92 6 L84 20 Z" class="flame"/>',
  paladin: '<circle cx="50" cy="16" r="10" class="flame"/><path d="M50 28 L76 38 L72 66 Q50 80 28 66 L24 38 Z"/><path d="M50 34 L50 70 M36 48 L64 48" class="mouth"/><circle cx="42" cy="44" r="3" class="eye"/><circle cx="58" cy="44" r="3" class="eye"/>',
  oracle: '<path d="M50 6 L62 30 L50 24 L38 30 Z"/><circle cx="50" cy="42" r="18"/><path d="M28 78 Q50 58 72 78 L72 84 L28 84 Z"/><circle cx="50" cy="42" r="6" class="flame"/><path d="M20 30 L28 42 M80 30 L72 42" class="mouth"/>',
  revenant: '<path d="M50 8 C60 22 76 30 74 50 a24 22 0 1 1 -48 0 C24 30 40 22 50 8 Z"/><path d="M36 44 L46 50 M64 44 L54 50" class="mouth"/><circle cx="42" cy="56" r="3.4" class="eye"/><circle cx="58" cy="56" r="3.4" class="eye"/><path d="M42 68 Q50 63 58 68" class="mouth"/>',
  hound: '<path d="M22 30 L40 22 L62 24 L82 38 L74 52 L56 50 L40 62 L30 48 Z"/><path d="M26 30 L18 12 L36 20 M62 24 L66 8 L76 22"/><circle cx="48" cy="38" r="3.4" class="eye"/><circle cx="72" cy="44" r="3" class="eye"/><path d="M30 48 Q20 58 12 56" class="mouth"/>',
  sage: '<path d="M50 4 L76 40 L24 40 Z"/><rect x="16" y="40" width="68" height="7" rx="3"/><circle cx="50" cy="62" r="16"/><path d="M38 72 Q50 84 62 72 L58 60 L42 60 Z"/><circle cx="44" cy="58" r="3" class="eye"/><circle cx="56" cy="58" r="3" class="eye"/>',
  caller: '<path d="M50 12 C50 12 30 34 30 48 a20 18 0 0 0 40 0 C70 34 50 12 50 12 Z"/><path d="M14 66 Q28 56 42 66 Q56 76 70 66 Q80 59 88 64" class="mouth"/><circle cx="43" cy="48" r="3.2" class="eye"/><circle cx="57" cy="48" r="3.2" class="eye"/><path d="M44 58 Q50 62 56 58" class="mouth"/>',
  shark: '<path d="M8 48 Q34 20 66 26 L92 14 L84 38 Q92 48 84 60 L64 50 Q34 62 8 48 Z"/><path d="M40 28 L50 10 L58 28 Z"/><circle cx="72" cy="38" r="3.2" class="eye"/><path d="M58 50 L64 58 L70 50 L76 58" class="mouth"/>',
  wolf: '<path d="M28 12 L42 28 L58 28 L74 12 L78 42 L62 68 L50 76 L38 68 L22 42 Z"/><circle cx="42" cy="42" r="3.4" class="eye"/><circle cx="58" cy="42" r="3.4" class="eye"/><path d="M44 60 L50 66 L56 60 M50 66 L50 72" class="mouth"/><path d="M30 30 L22 44 M70 30 L78 44" class="mouth"/>',
  ent: '<path d="M38 84 L42 44 L30 26 L44 34 L46 14 L54 32 L68 20 L60 42 L64 84 Z"/><circle cx="46" cy="52" r="3.2" class="eye"/><circle cx="58" cy="52" r="3.2" class="eye"/><path d="M44 66 Q52 70 60 66" class="mouth"/><path d="M42 44 L24 52 M60 42 L78 34" class="mouth"/>',
  starbow: '<path d="M34 8 Q72 42 34 78" class="mouth"/><path d="M34 8 L34 78" class="mouth"/><path d="M34 43 L86 43 M86 43 L72 34 M86 43 L72 52" class="mouth"/><path d="M50 22 L54 32 L64 32 L56 38 L59 48 L50 42 L41 48 L44 38 L36 32 L46 32 Z" class="flame"/>',
  voidlamp: '<rect x="32" y="20" width="36" height="46" rx="10"/><path d="M40 20 Q50 4 60 20 M36 66 L64 66 L60 78 L40 78 Z"/><circle cx="50" cy="43" r="12" class="flame"/><path d="M42 38 L58 48 M58 38 L42 48" class="mouth"/>',
  nova: '<circle cx="50" cy="42" r="13" class="flame"/><path d="M50 6 L54 26 M50 58 L54 78 M14 42 L34 42 M66 42 L86 42 M25 17 L38 30 M62 54 L75 67 M75 17 L62 30 M38 54 L25 67" class="mouth"/>',
  snare: '<path d="M20 78 Q30 44 50 40 Q72 44 80 78 M50 40 L50 14 M50 28 Q34 28 28 12 Q46 14 50 28 M50 22 Q66 22 72 6 Q54 8 50 22"/><circle cx="50" cy="52" r="9" class="flame"/>',
};

export function suitIcon(suit, size = 18) {
  const s = SUITS[suit];
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${s.glyph}" fill="${s.color}" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>`;
}

export function spiritArt(cardId) {
  const def = CARDS[cardId];
  return `<svg class="spirit-art" viewBox="0 9 100 60" aria-hidden="true">${ART[def.art] || ART.wisp}</svg>`;
}

export function cardFace(cardId, { mini = false } = {}) {
  const def = CARDS[cardId];
  const stats = def.kind === 'spirit'
    ? `<div class="card-stats"><span class="stat power" title="Power">${def.power}</span><span class="stat health" title="Health">${def.health}</span></div>`
    : `<div class="card-stats spell-tag">SPELL</div>`;
  const keywords = def.keywords && def.keywords.length
    ? `<div class="card-keywords">${def.keywords.join(' &middot; ')}</div>` : '';
  return `
    <div class="card-top">
      <span class="cost-gem" title="Mana cost"><span class="cost-num">${def.cost}</span></span>
      <span class="card-name">${def.name}</span>
      ${suitIcon(def.suit, mini ? 16 : 20)}
    </div>
    <div class="card-art suit-${def.suit}">${spiritArt(cardId)}</div>
    ${keywords}
    <p class="card-text">${def.text}</p>
    ${stats}`;
}

export function makeHandCard(cardId, index, state) {
  const def = CARDS[cardId];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `card hand-card suit-frame-${def.suit}`
    + (state.playable ? ' playable' : ' unplayable')
    + (state.selected ? ' selected' : '');
  el.dataset.handIndex = String(index);
  el.innerHTML = cardFace(cardId) + `<span class="key-badge">${index + 1}</span>`;
  el.setAttribute('aria-label', `${def.name}, cost ${def.cost}, ${def.text}`);
  return el;
}

export function makeBoardSpirit(spirit, lane, sideName, targetable, game = null) {
  const def = CARDS[spirit.cardId];
  const bonus = shrineBonus(spirit, lane);
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `card board-card suit-frame-${def.suit}`
    + (spirit.frozen ? ' frozen' : '')
    + (spirit.evolved ? ' evolved' : '')
    + (targetable ? ' targetable' : '');
  el.dataset.side = sideName;
  el.dataset.lane = String(lane);
  el.dataset.uid = String(spirit.uid);
  const hurt = spirit.health < spirit.maxHealth ? ' hurt' : '';
  el.innerHTML = `
    <div class="card-top">
      <span class="cost-gem small"><span class="cost-num">${def.cost}</span></span>
      <span class="card-name">${def.name}</span>
      ${suitIcon(def.suit, 17)}
    </div>
    <div class="card-art suit-${def.suit}">${spiritArt(spirit.cardId)}${spirit.frozen ? '<span class="frozen-tag">FROZEN</span>' : ''}${spirit.aegis ? '<span class="aegis-badge" title="Aegis: shrugs off the first damage">&#128737; AEGIS</span>' : ''}${spirit.evolved ? '<span class="evolved-badge">&#9733; EVOLVED</span>' : ''}</div>
    <div class="card-keywords">${(def.keywords || []).join(' &middot; ') || SUITS[def.suit].label}${spirit.marks && !spirit.evolved ? ` <span class="mark-pip" title="Ember Marks: two marks evolve this spirit">${'&#9679;'.repeat(spirit.marks)}${'&#9675;'.repeat(2 - spirit.marks)}</span>` : ''}</div>
    <div class="card-stats">
      <span class="stat power${bonus ? ' boosted' : ''}" title="Power${bonus ? ' (shrine +1)' : ''}">${effectivePower(spirit, lane, game)}${bonus ? '<i>+1</i>' : ''}</span>
      <span class="stat health${hurt}" title="Health">${spirit.health}</span>
    </div>`;
  el.setAttribute('aria-label', `${def.name}, power ${effectivePower(spirit, lane, game)}, health ${spirit.health}`);
  return el;
}

export function chargePips(side) {
  let pips = '';
  for (let i = 0; i < side.maxCharge; i++) {
    pips += `<span class="charge-pip${i < side.charge ? ' lit' : ''}"></span>`;
  }
  const full = side.charge >= side.maxCharge;
  return `<div class="charge${full ? ' full' : ''}" title="Lantern Charge ${side.charge}/${side.maxCharge}: flare burns the strongest enemy for 3 and mends you for 3"><span class="charge-label">&#127982; Lantern</span>${pips}<b>${full ? 'READY' : `${side.charge}/${side.maxCharge}`}</b></div>`;
}

function manaGems(side) {
  let gems = '';
  for (let i = 0; i < 7; i++) {
    gems += `<span class="gem${i < side.mana ? ' lit' : ''}${i >= side.maxMana ? ' locked' : ''}"></span>`;
  }
  return `<span class="mana" title="Mana ${side.mana} of ${side.maxMana}">${gems}<b>${side.mana}/${side.maxMana}</b></span>`;
}

function heroPortrait(who) {
  if (who === 'foe') {
    return `<svg viewBox="0 0 100 84" class="portrait-svg" aria-hidden="true">
      <path d="M50 4 L78 26 L72 66 Q50 82 28 66 L22 26 Z" fill="#2a2138"/>
      <path d="M28 20 L42 34 M72 20 L58 34" stroke="#ffb84d" stroke-width="4" stroke-linecap="round"/>
      <circle cx="40" cy="42" r="4" fill="#ffb84d"/><circle cx="60" cy="42" r="4" fill="#ffb84d"/>
      <path d="M40 62 Q50 56 60 62" stroke="#ffb84d" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M50 4 L44 20 L56 20 Z" fill="#ffb84d"/></svg>`;
  }
  return `<svg viewBox="0 0 100 84" class="portrait-svg" aria-hidden="true">
    <rect x="30" y="18" width="40" height="48" rx="10" fill="#173a3a"/>
    <path d="M40 18 Q50 2 60 18" stroke="#ffd84d" stroke-width="4" fill="none"/>
    <circle cx="50" cy="42" r="14" fill="#ffd84d"/>
    <circle cx="45" cy="41" r="2.6" fill="#173a3a"/><circle cx="55" cy="41" r="2.6" fill="#173a3a"/>
    <path d="M44 49 Q50 53 56 49" stroke="#173a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M36 66 L64 66 L60 76 L40 76 Z" fill="#ffd84d"/></svg>`;
}

export function renderHeroBar(el, game, who, targetable) {
  const side = who === 'foe' ? game.foe : game.player;
  const title = who === 'foe' ? (RIVALS[game.rival]?.name || 'Warden Vex') : 'You &middot; Lantern Keeper';
  const sub = who === 'foe' ? foeIntentText(game) : 'Bring his lantern down.';
  el.className = `hero-bar ${who}${targetable ? ' targetable' : ''}`;
  el.dataset.hero = who;
  el.innerHTML = `
    <div class="portrait">${heroPortrait(who)}</div>
    <div class="hero-info">
      <div class="hero-name">${title}</div>
      <div class="hero-sub">${sub}</div>
    </div>
    <div class="life" title="Life"><span class="heart">&#10084;</span><b>${side.life}</b><small>/${side.maxLife}</small></div>
    ${manaGems(side)}
    ${chargePips(side)}
    <div class="deck-count" title="Cards left in deck">Deck <b>${side.deck.length}</b></div>
    <div class="hand-count" title="Cards in hand">Hand <b>${side.hand.length}</b></div>`;
}

export function renderFoeHand(el, game) {
  el.innerHTML = '';
  game.foe.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.innerHTML = '<span>&#10022;</span>';
    el.appendChild(back);
  });
  if (game.foe.hand.length === 0) {
    el.innerHTML = '<div class="empty-hand">Vex holds no cards</div>';
  }
}

export function renderLanes(el, game, ui) {
  el.innerHTML = '';
  LANES.forEach((laneDef, lane) => {
    const column = document.createElement('div');
    column.className = `lane${ui.cursorLane === lane ? ' cursor' : ''}`;
    const foeSpirit = game.foe.board[lane];
    const playerSpirit = game.player.board[lane];
    const foeSlot = document.createElement('div');
    foeSlot.className = 'slot foe-slot';
    if (foeSpirit) {
      foeSlot.appendChild(makeBoardSpirit(foeSpirit, lane, 'foe', ui.targetLanes.foe.includes(lane), game));
    } else {
      foeSlot.innerHTML = '<div class="slot-ghost">empty</div>';
    }
    const shrine = document.createElement('button');
    shrine.type = 'button';
    shrine.className = `shrine suit-${laneDef.suit}${ui.legalLanes.includes(lane) ? ' legal' : ''}`;
    shrine.dataset.lane = String(lane);
    shrine.innerHTML = `${suitIcon(laneDef.suit, 22)}<span>${laneDef.name}<small>+1 Power to ${SUITS[laneDef.suit].label} &amp; Star spirits</small></span>`;
    const playerSlot = document.createElement('div');
    playerSlot.className = `slot player-slot${ui.legalLanes.includes(lane) ? ' legal' : ''}`;
    playerSlot.dataset.lane = String(lane);
    if (playerSpirit) {
      playerSlot.appendChild(makeBoardSpirit(playerSpirit, lane, 'player', ui.targetLanes.player.includes(lane), game));
    } else {
      playerSlot.innerHTML = `<div class="slot-ghost">${ui.legalLanes.includes(lane) ? 'play here' : 'empty'}</div>`;
    }
    column.append(foeSlot, shrine, playerSlot);
    el.appendChild(column);
  });
}

export function renderPlayerHand(el, game, ui) {
  el.innerHTML = '';
  const count = game.player.hand.length;
  game.player.hand.forEach((cardId, index) => {
    const playable = ui.phase === 'player' && CARDS[cardId].cost <= game.player.mana
      && (CARDS[cardId].kind !== 'spirit' || game.player.board.some((s) => !s));
    const card = makeHandCard(cardId, index, {
      playable, selected: ui.selected === index,
    });
    const spread = count > 1 ? (index - (count - 1) / 2) : 0;
    card.style.setProperty('--tilt', `${spread * 3.2}deg`);
    card.style.setProperty('--lift', `${Math.abs(spread) * 7}px`);
    el.appendChild(card);
  });
  if (count === 0) el.innerHTML = '<div class="empty-hand">Your hand is empty</div>';
}

export function renderLog(el, game) {
  el.innerHTML = game.log.slice(-6)
    .map((line) => `<div class="log-line ${line.tone}">${line.text}</div>`)
    .join('');
  el.scrollTop = el.scrollHeight;
}

export function renderOmen(el, game) {
  if (!el || !game.omen) return;
  el.className = `omen suit-${game.omen.suit}`;
  el.innerHTML = `${suitIcon(game.omen.suit, 20)}<span><b>Omen: ${game.omen.name}</b><small>${game.omen.text}</small></span>`;
}

export function renderRivals(el, chosen) {
  el.innerHTML = '';
  const progress = loadProgress();
  Object.entries(RIVALS).forEach(([id, rival]) => {
    const stage = CAMPAIGN_STAGES.find((entry) => entry.rival === id);
    const cleared = progress.cleared && progress.cleared[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rival-card${id === chosen ? ' chosen' : ''}${cleared ? ' cleared' : ''}`;
    btn.dataset.rival = id;
    btn.innerHTML = `<em>${stage ? stage.stage : ''}${cleared ? ' &middot; &#9733; cleared' : ''}</em><b>${rival.name}</b><small>${rival.title}</small><span>${rival.life} Life &middot; ${rival.style}</span><small class="rival-reward">${stage ? stage.reward : ''}</small>`;
    el.appendChild(btn);
  });
}

// The boon draft: three face-up boons, pick one to bend the duel.
export function renderBoonDraft(el, offered, rivalName) {
  el.innerHTML = offered.map((boonId) => {
    const boon = BOONS[boonId];
    return `<button type="button" class="boon-card" data-boon="${boonId}">
      <span class="boon-glyph">${boon.glyph}</span>
      <b>${boon.name}</b>
      <small>${boon.text}</small>
      <em>Draft vs ${rivalName}</em>
    </button>`;
  }).join('');
}

export function renderBoonChip(el, game) {
  if (!el) return;
  if (!game.boon || !BOONS[game.boon]) {
    el.className = 'boon-chip hidden';
    el.innerHTML = '';
    return;
  }
  const boon = BOONS[game.boon];
  el.className = 'boon-chip';
  el.innerHTML = `<span>${boon.glyph}</span><span><b>Boon: ${boon.name}</b><small>${boon.text}</small></span>`;
}

export function renderTitleCards(el) {
  el.innerHTML = '';
  ['voidLantern', 'ancientEnt', 'riptideShark'].forEach((cardId, i) => {
    const card = document.createElement('div');
    card.className = `card title-card suit-frame-${CARDS[cardId].suit} tilt-${i}`;
    card.innerHTML = cardFace(cardId);
    el.appendChild(card);
  });
}
