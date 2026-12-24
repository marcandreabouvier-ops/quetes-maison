// Effets de récompense : confettis en pixels, feux d'artifice, textes qui montent, bandeaux.
// Tout passe par un canvas plein écran posé au-dessus de la page, qui ne capte pas les clics.
// Sous « réduire les animations », rien ne bouge : seuls les bandeaux s'affichent, sans mouvement.

// Niveau d'effets : 'full', 'soft' (moins de particules, pas de fusées ni de vibration), 'off'.
// 'auto' = complet, ou doux si le téléphone demande de réduire les animations.
let mode = 'auto';
export function setMode(m) { mode = ['full', 'soft', 'off'].includes(m) ? m : 'auto'; }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const level = () => (mode === 'off' ? 0 : mode === 'soft' ? 1 : mode === 'full' ? 2 : reduced() ? 1 : 2);
const calm = () => level() === 0;
const soft = () => level() === 1;
const PAL = ['#ff7a59', '#ffc94a', '#5fcf8a', '#4f8fff', '#ff8fc6', '#b26bff', '#ffffff'];

let cv, ctx, parts = [], texts = [], raf = 0, dpr = 1;

function ensure() {
  if (cv) return;
  cv = document.createElement('canvas');
  cv.className = 'fx';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  ctx = cv.getContext('2d');
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
  };
  size();
  addEventListener('resize', size);
}

function loop() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx; p.y += p.vy; p.life--;
    if (p.trail && p.life === 0 && p.boom) burstAt(p.x, p.y, p.boom);
    ctx.globalAlpha = Math.min(1, p.life / 18);
    ctx.fillStyle = p.c;
    const s = p.s * (p.tw ? (p.life % 6 < 3 ? 1 : 0.5) : 1);
    ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
  }
  texts = texts.filter((t) => t.life > 0);
  for (const t of texts) {
    t.y -= 0.7; t.life--;
    ctx.globalAlpha = Math.min(1, t.life / 25);
    ctx.font = `700 ${t.size}px "Pixelify Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#2b2540';
    ctx.strokeText(t.txt, t.x, t.y);
    ctx.fillStyle = t.c;
    ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  if (parts.length || texts.length) raf = requestAnimationFrame(loop);
  else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

function burstAt(x, y, o = {}) {
  const n = o.n ?? 40, pow = o.pow ?? 6, cols = o.colors || PAL;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = pow * (0.35 + Math.random() * 0.75);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 2), g: o.g ?? 0.16, drag: 0.975,
      s: o.s ?? (3 + (Math.random() * 3 | 0)), c: cols[i % cols.length], life: (o.life ?? 55) + (Math.random() * 25 | 0), tw: Math.random() < 0.3 });
  }
}

/** Gerbe de confettis depuis un point (un bouton coché). power : 1 petite quête, 4 quête épique. */
export function burst(x, y, power = 1, colors) {
  if (calm()) return;
  ensure();
  const k = soft() ? 0.45 : 1;
  burstAt(x, y, { n: Math.round((18 + power * 16) * k), pow: (3.5 + power * 1.3) * (soft() ? 0.7 : 1), colors });
  kick();
}

/** Feu d'artifice : des fusées montent puis explosent. */
export function fireworks(count = 3, colors) {
  if (calm()) return;
  ensure();
  if (soft()) { // pas de fusées : quelques gerbes douces au centre
    for (let i = 0; i < Math.min(2, count); i++) burstAt(innerWidth * (0.35 + 0.3 * i), innerHeight * 0.35, { n: 26, pow: 4, colors, up: 0, g: 0.08 });
    kick();
    return;
  }
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const x = innerWidth * (0.15 + Math.random() * 0.7), h = innerHeight;
      const col = colors ? colors[i % colors.length] : PAL[(Math.random() * 6) | 0];
      parts.push({ x, y: h + 5, vx: (Math.random() - 0.5) * 1.5, vy: -(h / 55 + Math.random() * 3), g: 0.18, drag: 0.99,
        s: 4, c: '#fff6c8', life: 38 + (Math.random() * 10 | 0), trail: true,
        boom: { n: 46, pow: 5.5, colors: [col, '#ffffff', '#ffc94a'], up: 0, g: 0.07, life: 50 } });
      kick();
    }, i * 260);
  }
}

/** Texte qui monte et s'efface (« +25 XP »). */
export function floatText(x, y, txt, color = '#ffc94a', size = 22) {
  if (calm()) return;
  ensure();
  const half = Math.min(innerWidth / 2 - 8, txt.length * size * 0.32);
  x = Math.max(half + 8, Math.min(innerWidth - half - 8, x));
  texts.push({ x, y, txt, c: color, size, life: 70 });
  kick();
}

/** Petite vibration sur les téléphones qui le permettent (Android). */
export function buzz(pattern = 18) {
  try { if (level() === 2 && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* refusé : rien */ }
}

/** Grand bandeau au centre de l'écran (niveau, journée parfaite…). Se ferme seul ou au clic. */
export function banner(title, sub = '', color = '#ffc94a', ms = 2600) {
  const el = document.createElement('div');
  el.className = 'banner';
  el.setAttribute('role', 'status');
  const t = document.createElement('b'); t.textContent = title; t.style.color = color;
  const s = document.createElement('span'); s.textContent = sub;
  el.append(t, s);
  document.body.appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('click', close);
  setTimeout(close, ms);
}
