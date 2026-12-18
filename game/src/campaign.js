// The Lantern Road campaign: three rival stages, a boon draft before
// every duel, and progress that survives between visits. Boons are the
// roguelite layer of Emberfall Duels — pick one of three, then duel.

export const CAMPAIGN_STAGES = [
  { rival: 'vex', stage: 'Stage I', reward: 'Unlock the Mire Mother' },
  { rival: 'mire', stage: 'Stage II', reward: 'Unlock the Ash King' },
  { rival: 'ash', stage: 'Stage III', reward: 'Light the last lantern' },
];

// Six boons, three offered. Each one bends a different rule of the duel,
// so the draft is a real decision against the rival you picked.
export const BOONS = {
  emberHeart: {
    name: 'Ember Heart', glyph: '\u2764',
    text: 'Start with +4 Life. Outlast the race.',
  },
  deepPockets: {
    name: 'Deep Pockets', glyph: '\u25c6',
    text: 'Start with an extra mana crystal. Play a turn ahead.',
  },
  starSatchel: {
    name: 'Star Satchel', glyph: '\u2726',
    text: 'Draw 2 extra cards. Combo x3 comes easy.',
  },
  thornCloak: {
    name: 'Thorn Cloak', glyph: '\u2740',
    text: 'Your spirits enter with +1 Health and evolve faster.',
  },
  kindledLantern: {
    name: 'Kindled Lantern', glyph: '\u2600',
    text: 'Your Lantern Charge starts full: flare on turn one.',
  },
  shrineBlessing: {
    name: 'Shrine Blessing', glyph: '\u25b2',
    text: 'Your spirits enter with +1 Power on their shrine.',
  },
};

export function draftBoons(rng, count = 3) {
  const pool = Object.keys(BOONS);
  const offered = [];
  while (offered.length < count && pool.length) {
    const index = Math.floor(rng() * pool.length);
    offered.push(pool.splice(index, 1)[0]);
  }
  return offered;
}

// Applies the drafted boon to a fresh game. Returns the log line.
export function applyBoon(game, boonId, drawCard) {
  const boon = BOONS[boonId];
  if (!boon) return '';
  game.boon = boonId;
  const player = game.player;
  if (boonId === 'emberHeart') {
    player.maxLife += 4;
    player.life += 4;
  } else if (boonId === 'deepPockets') {
    player.maxMana += 1;
  } else if (boonId === 'starSatchel') {
    drawCard(game, player);
    drawCard(game, player);
  } else if (boonId === 'kindledLantern') {
    player.charge = player.maxCharge;
  }
  // thornCloak and shrineBlessing are read when a spirit enters play.
  return `Boon drafted: ${boon.name}. ${boon.text}`;
}

const PROGRESS_KEY = 'emberfall-duels-progress';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: progress is a bonus, never a gate */ }
  return { cleared: {}, wins: 0 };
}

export function recordVictory(rival) {
  const progress = loadProgress();
  progress.cleared[rival] = true;
  progress.wins = (progress.wins || 0) + 1;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch { /* see loadProgress */ }
  return progress;
}

export function nextRival(rival) {
  const index = CAMPAIGN_STAGES.findIndex((stage) => stage.rival === rival);
  const next = CAMPAIGN_STAGES[index + 1];
  return next ? next.rival : null;
}
