// Visual effects: drifting embers behind the table, floating damage
// numbers, screen shake and the toast banner.

export function startEmbers(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const motes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  for (let i = 0; i < 70; i++) {
    motes.push({
      x: Math.random(), y: Math.random(),
      r: 0.8 + Math.random() * 2.2,
      speed: 0.008 + Math.random() * 0.03,
      sway: Math.random() * Math.PI * 2,
      hue: 24 + Math.random() * 26,
    });
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const mote of motes) {
      mote.y -= mote.speed * dt;
      mote.sway += dt * 1.4;
      if (mote.y < -0.02) { mote.y = 1.02; mote.x = Math.random(); }
      const x = (mote.x + Math.sin(mote.sway) * 0.008) * width;
      const y = mote.y * height;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, mote.r * 5);
      glow.addColorStop(0, `hsla(${mote.hue}, 95%, 68%, 0.85)`);
      glow.addColorStop(1, `hsla(${mote.hue}, 95%, 55%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, mote.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function floatText(element, text, className) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = `float-text ${className}`;
  node.textContent = text;
  node.style.left = `${rect.left + rect.width / 2}px`;
  node.style.top = `${rect.top + rect.height / 3}px`;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1150);
}

export function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
}

let toastTimer = null;
export function showToast(text) {
  const toast = document.getElementById('toast');
  toast.textContent = text;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toast.classList.add('hidden');
  }, 1600);
}
