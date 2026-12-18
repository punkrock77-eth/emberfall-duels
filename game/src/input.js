// Mouse and keyboard input. Everything is delegated to callbacks owned
// by main.js, so this module never touches game state directly.

export function bindInput(handlers) {
  document.getElementById('player-hand').addEventListener('click', (event) => {
    const card = event.target.closest('[data-hand-index]');
    if (card) handlers.onHandCard(Number(card.dataset.handIndex));
  });

  document.getElementById('lanes').addEventListener('click', (event) => {
    const spirit = event.target.closest('[data-side]');
    if (spirit) {
      handlers.onBoardSpirit(spirit.dataset.side, Number(spirit.dataset.lane));
      return;
    }
    const shrine = event.target.closest('.shrine');
    if (shrine) { handlers.onLane(Number(shrine.dataset.lane)); return; }
    const slot = event.target.closest('.player-slot');
    if (slot) handlers.onLane(Number(slot.dataset.lane));
  });

  document.getElementById('foe-bar').addEventListener('click', () => handlers.onFoeHero());
  document.getElementById('end-turn').addEventListener('click', () => handlers.onEndTurn());
  document.getElementById('flare-btn').addEventListener('click', () => handlers.onFlare());
  document.getElementById('boon-row').addEventListener('click', (event) => {
    const boon = event.target.closest('[data-boon]');
    if (boon) handlers.onBoon(boon.dataset.boon);
  });
  document.getElementById('help-btn').addEventListener('click', () => handlers.onHelp(true));
  document.getElementById('help-close').addEventListener('click', () => handlers.onHelp(false));
  document.getElementById('sound-btn').addEventListener('click', () => handlers.onSound());
  document.getElementById('restart-btn').addEventListener('click', () => handlers.onRestart());
  document.getElementById('play-story').addEventListener('click', () => handlers.onPlay('story'));
  document.getElementById('play-challenge').addEventListener('click', () => handlers.onPlay('challenge'));
  document.getElementById('rival-row').addEventListener('click', (event) => {
    const rival = event.target.closest('[data-rival]');
    if (rival) handlers.onRival(rival.dataset.rival);
  });
  document.getElementById('again-btn').addEventListener('click', () => handlers.onPlay(null));
  document.getElementById('title-btn').addEventListener('click', () => handlers.onTitle());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') handlers.onHandCard(Number(key) - 1);
    else if (key === 'arrowleft') { handlers.onCursor(-1); event.preventDefault(); }
    else if (key === 'arrowright') { handlers.onCursor(1); event.preventDefault(); }
    else if (key === 'enter') handlers.onConfirmLane();
    else if (key === 'e') handlers.onEndTurn();
    else if (key === 'f') handlers.onFlare();
    else if (key === 'h') handlers.onHelp(null);
    else if (key === 'm') handlers.onSound();
    else if (key === 'escape') handlers.onCancel();
  });
}
