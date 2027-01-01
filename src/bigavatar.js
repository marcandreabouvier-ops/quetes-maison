// Grand avatar « Mon perso » : pixel art détaillé, dessiné par le code (pas d'image à charger).
// L'état de soin change l'allure : cheveux qui poussent, barbe qui repousse, fraîcheur du jour.
// care = { hair: 0..3, beard: 0..3, fresh: 0..1, fit: 0..2 }

export const BIG_W = 64;
export const BIG_H = 104;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const tone = (h, k) => toHex(hex(h).map((v) => (k < 0 ? v * (1 + k) : v + (255 - v) * k)));
const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));

const ellipse = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const rrect = (x0, y0, x1, y1, r) => (x, y) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const dx = Math.max(x0 + r - x, 0, x - (x1 - r)), dy = Math.max(y0 + r - y, 0, y - (y1 - r));
  return dx * dx + dy * dy <= r * r + 0.5;
};
const or = (...f) => (x, y) => f.some((g) => g(x, y));
const and = (...f) => (x, y) => f.every((g) => g(x, y));
const not = (f) => (x, y) => !f(x, y);

function canvasGrid() {
  const px = new Map(), tag = new Map();
  const put = (x, y, c, t = 1) => { if (x < 0 || y < 0 || x >= BIG_W || y >= BIG_H || !c) return; px.set(x + ',' + y, c); tag.set(x + ',' + y, t); };
  // Remplit une forme avec un éclairage venant du haut à gauche.
  const shape = (m, base, t = 1, o = {}) => {
    const dk = o.dark || tone(base, -0.18), lt = o.light || tone(base, 0.16);
    for (let y = 0; y < BIG_H; y++) for (let x = 0; x < BIG_W; x++) {
      if (!m(x, y)) continue;
      let c = base;
      if (!m(x + 1, y) || !m(x + 2, y) || !m(x, y + 2)) c = dk;
      else if (!m(x - 1, y) || !m(x, y - 1)) c = lt;
      put(x, y, c, t);
    }
  };
  return { px, tag, put, shape };
}

const OUT = '#2b2540';

export function drawBig(cv, look, eq, color, care = {}, items = []) {
  const it = (id) => items.find((i) => i.id === id);
  const SK = ['#ffe3cc', '#f5c7a1', '#d9a074', '#a8704b', '#6b4430'];
  const HC = ['#3b2a20', '#6e4b2e', '#b9783f', '#e6c36d', '#2a2a35', '#b5483d', '#d8d8d8'];
  const hair = Math.max(0, Math.min(3, care.hair ?? 1)), beard = Math.max(0, Math.min(3, care.beard ?? 0));
  const fresh = Math.max(0, Math.min(1, care.fresh ?? 0.6)), fit = Math.max(0, Math.min(2, care.fit ?? 0));
  const female = look.hair === 'long' || look.hair === 'bun';
  let skin = SK[look.skin ?? 1] || SK[1];
  if (fresh < 0.3) skin = mix(skin, '#c9b8a8', 0.18); // un peu terne, jamais laid
  const hc = HC[look.hc ?? 0] || HC[0];
  const out = it(eq.outfit), hat = it(eq.hat);
  const top = out ? (out.id === 'o_cape' ? color : out.c) : color;
  const pants = out && out.id === 'o_overall' ? out.c : '#4a4e69';
  const G = canvasGrid(), { put, shape } = G;

  // --- corps ---
  const sw = fit; // épaules
  const legL = rrect(24, 66, 31, 90, 2), legR = rrect(33, 66, 40, 90, 2);
  shape(or(legL, legR), pants);
  for (let y = 67; y < 90; y++) put(32, y, tone(pants, -0.3)); // entrejambe
  const shoeC = '#3b2f2f';
  shape(rrect(22, 88, 31, 94, 2), shoeC); shape(rrect(33, 88, 42, 94, 2), shoeC);
  for (let x = 23; x <= 30; x++) put(x, 94, '#f4ede4'); for (let x = 34; x <= 41; x++) put(x, 94, '#f4ede4');
  // bras puis torse
  const armL = rrect(14 - sw, 43, 20 - sw, 63, 3), armR = rrect(44 + sw, 43, 50 + sw, 63, 3);
  const sleeve = out && out.id === 'o_apron' ? color : top;
  shape(or(armL, armR), sleeve);
  shape(ellipse(17 - sw, 65, 3.4, 3.2), skin); shape(ellipse(47 + sw, 65, 3.4, 3.2), skin);
  const torso = or(rrect(19 - sw, 41, 45 + sw, 68, 5), rrect(21, 60, 43, 69, 2));
  shape(torso, top);
  if (out && out.id === 'o_marin') for (let y = 44; y < 69; y += 3) for (let x = 12; x < 52; x++) if (torso(x, y) || or(armL, armR)(x, y)) put(x, y, out.c2);
  if (out && out.id === 'o_apron') { shape(rrect(24, 47, 40, 69, 2), out.c); for (let x = 26; x <= 38; x++) put(x, 56, tone(out.c, -0.2)); }
  if (out && out.id === 'o_overall') { shape(rrect(24, 52, 40, 69, 2), out.c); put(26, 45, out.c); put(38, 45, out.c); for (let y = 42; y < 53; y++) { put(26, y, out.c); put(38, y, out.c); } put(26, 53, '#ffc94a'); put(38, 53, '#ffc94a'); }
  if (out && out.id === 'o_gold') { for (let y = 43; y < 68; y += 6) for (let x = 20; x < 45; x++) if (torso(x, y)) put(x, y, '#c9962e'); put(32, 50, '#fff3b0'); put(31, 51, '#fff3b0'); put(33, 51, '#fff3b0'); put(32, 52, '#fff3b0'); }
  if (out && out.id === 'o_cape') { shape(or(rrect(12 - sw, 42, 16 - sw, 84, 2), rrect(48 + sw, 42, 52 + sw, 84, 2)), out.c, 1); for (let x = 26; x <= 38; x++) put(x, 42, '#ffc94a'); }
  if (out && out.id === 'o_mustard') { for (let x = 20; x < 45; x++) put(x, 67, tone(out.c, -0.25)); shape(rrect(26, 56, 38, 62, 2), tone(out.c, -0.1)); }
  // plis : bras détachés du torse, ceinture, col
  for (let y = 47; y < 62; y++) { put(20 - sw, y, tone(sleeve, -0.28)); put(44 + sw, y, tone(sleeve, -0.28)); }
  if (!out || out.id === 'o_mustard' || out.id === 'o_marin') for (let x = 21; x <= 43; x++) put(x, 66, tone(pants, -0.15));
  if (!out) { shape(ellipse(32, 41, 5, 2.6), tone(skin, -0.08)); for (let x = 28; x <= 36; x++) put(x, 43, tone(top, -0.3)); put(38, 50, tone(top, 0.3)); put(38, 51, tone(top, 0.3)); }
  for (let x = 24; x <= 26; x++) { put(x, 89, tone(shoeC, 0.3)); put(x + 11, 89, tone(shoeC, 0.3)); }
  // cou
  shape(rrect(28, 35, 36, 43, 2), tone(skin, -0.12));

  // --- tête ---
  const head = or(ellipse(32, 24, 12.5, 13.5), rrect(22, 24, 42, 34, 6));
  shape(head, skin);
  shape(ellipse(19.5, 27, 2.4, 3.6), skin); shape(ellipse(44.5, 27, 2.4, 3.6), skin);
  put(19, 27, tone(skin, -0.2)); put(45, 27, tone(skin, -0.2));
  // yeux
  const eye = (x) => {
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) put(x + dx, 24 + dy, '#ffffff');
    const lid = fresh < 0.3 ? 1 : 0; // paupières un peu lourdes
    for (let dy = lid; dy < 4; dy++) { put(x + 1, 24 + dy, '#3a2e5c'); put(x + 2, 24 + dy, '#3a2e5c'); }
    for (let dy = 0; dy < 4; dy++) put(x + 3, 24 + dy, '#3a2e5c');
    put(x + 1, 24 + lid, '#ffffff');
    if (lid) for (let dx = 0; dx < 4; dx++) put(x + dx, 24, tone(skin, -0.15));
    for (let dx = 0; dx < 4; dx++) put(x + dx, 23, OUT);
  };
  eye(24); eye(36);
  // sourcils
  for (let dx = 0; dx < 5; dx++) { put(23 + dx, 20 + (dx === 0 ? 1 : 0), tone(hc, -0.1)); put(36 + dx, 20 + (dx === 4 ? 1 : 0), tone(hc, -0.1)); }
  // cernes si pas frais
  if (fresh < 0.3) for (let dx = 0; dx < 4; dx++) { put(24 + dx, 28, mix(skin, '#8b6fa8', 0.35)); put(36 + dx, 28, mix(skin, '#8b6fa8', 0.35)); }
  // nez, joues, bouche
  put(31, 29, tone(skin, -0.2)); put(32, 30, tone(skin, -0.22)); put(31, 30, tone(skin, -0.12));
  if (fresh >= 0.3) { for (let dx = 0; dx < 3; dx++) { put(22 + dx, 30, '#ff9aa2'); put(39 + dx, 30, '#ff9aa2'); } }
  const smile = fresh >= 0.6;
  for (let x = 29; x <= 35; x++) put(x, 33, '#b5434f');
  if (smile) { put(28, 32, '#b5434f'); put(36, 32, '#b5434f'); for (let x = 30; x <= 34; x++) put(x, 34, '#e98a94'); }

  // --- barbe ---
  const jaw = and(head, (x, y) => y >= 29 && (y >= 31 || x <= 24 || x >= 40));
  const bc = tone(hc, beard === 1 ? 0.35 : 0);
  if (beard === 1) for (let y = 29; y < 38; y++) for (let x = 20; x < 45; x++) if (jaw(x, y) && (x + y) % 2 && !(y >= 32 && y <= 34 && x >= 28 && x <= 36)) put(x, y, mix(skin, hc, 0.45));
  if (beard >= 2) {
    const full = beard === 3;
    const m = or(and(jaw, (x, y) => !(y >= 32 && y <= 34 && x >= 29 && x <= 35)), full ? ellipse(32, 37, 8, 5) : () => false);
    for (let y = 28; y < 43; y++) for (let x = 18; x < 46; x++) if (m(x, y)) put(x, y, (x + y) % 3 === 0 ? tone(bc, 0.12) : bc);
    for (let x = 28; x <= 36; x++) put(x, 31, bc); // moustache
    for (let x = 29; x <= 35; x++) put(x, 33, '#b5434f');
  }

  // --- cheveux ---
  const top0 = ellipse(32, 17, 13.2, 8.5);
  const cap = and(top0, (x, y) => y <= 19 - (x > 27 && x < 40 ? 2 : 0));
  const lens = [0, 2, 5, 9][hair];
  let hm = or(cap, rrect(20, 14, 23, 20 + Math.min(lens, 4), 2), rrect(41, 14, 44, 20 + Math.min(lens, 4), 2));
  if (hair >= 2) hm = or(hm, rrect(19, 16, 22, 26 + lens, 2), rrect(42, 16, 45, 26 + lens, 2), and(ellipse(28, 19, 7, 3.5), (x, y) => y >= 17));
  if (hair >= 3) hm = or(hm, rrect(20, 26, 23, 40, 2), rrect(41, 26, 44, 40, 2));
  if (female) hm = or(hm, rrect(18, 16, 22, 52, 3), rrect(42, 16, 46, 52, 3));
  if (look.hair === 'bun') hm = or(hm, ellipse(32, 5.5, 5, 4));
  if (look.hair === 'buzz' && hair === 0) hm = and(top0, (x, y) => y <= 14);
  shape(hm, hc, 2, { light: tone(hc, 0.25) });
  // mèches qui rebiquent quand ça pousse
  if (hair >= 2) [[22, 7], [27, 5], [35, 5], [40, 7]].slice(0, hair === 2 ? 2 : 4).forEach(([x, y]) => { put(x, y, hc, 2); put(x + 1, y + 1, hc, 2); });
  if (hair === 0 && !female) { for (let x = 24; x <= 30; x++) put(x, 11, tone(hc, 0.35), 2); } // reflet coupe fraîche
  if (fresh >= 0.6) { put(26, 10, '#ffffff', 2); put(27, 10, tone(hc, 0.5), 2); }

  // --- chapeau ---
  if (hat) {
    const hcol = hat.c;
    if (hat.id === 'h_bonnet') { shape(ellipse(32, 14, 13.5, 9), hcol, 3); shape(rrect(19, 14, 45, 18, 2), '#f4e9dc', 3); shape(ellipse(32, 4, 3.5, 3), '#f4e9dc', 3); for (let x = 22; x < 43; x += 3) for (let y = 7; y < 14; y++) if (ellipse(32, 14, 13.5, 9)(x, y)) put(x, y, tone(hcol, -0.15), 3); }
    else if (hat.id === 'h_cap') { shape(ellipse(32, 14, 13, 7.5), hcol, 3); shape(rrect(34, 15, 52, 18, 2), tone(hcol, -0.1), 3); put(32, 7, '#ffffff', 3); }
    else if (hat.id === 'h_chef') { shape(rrect(21, 12, 43, 17, 2), '#ffffff', 3); shape(or(ellipse(25, 7, 5, 5), ellipse(32, 5, 6, 5.5), ellipse(39, 7, 5, 5)), '#ffffff', 3, { dark: '#dcd6cc' }); }
    else if (hat.id === 'h_flowers') { for (let x = 20; x <= 44; x += 4) { const c = ['#ff9fc4', '#ffc94a', '#ffffff', '#b89cff'][(x / 4) % 4 | 0]; shape(ellipse(x, 12 + ((x / 4) % 2), 2.2, 2.2), c, 3); put(x, 12 + ((x / 4) % 2), '#ffc94a', 3); } for (let x = 19; x <= 45; x++) if (x % 4) put(x, 14, '#6fbf73', 3); }
    else if (hat.id === 'h_wizard') { shape((x, y) => y >= -2 && y <= 15 && Math.abs(x - 32 - (15 - y) * 0.25) <= (y + 2) * 0.55, hcol, 3); shape(rrect(16, 13, 48, 17, 2), tone(hcol, -0.1), 3); put(30, 6, '#ffc94a', 3); put(34, 10, '#ffc94a', 3); put(29, 12, '#ffffff', 3); }
    else if (hat.id === 'h_crown') { shape(or(rrect(22, 8, 42, 14, 1), (x, y) => y >= 3 && y < 8 && [22, 27, 32, 37, 42].some((p) => Math.abs(x - p) <= 7 - y + 1 - 2)), hcol, 3); put(27, 11, '#e0405a', 3); put(32, 11, '#4fa3ff', 3); put(37, 11, '#5fcf8a', 3); }
  }

  // --- compagnon ---
  const pet = eq.pet;
  if (pet) {
    const P = { p_cat: ['#f08a3c', '#ffd8b0'], p_dog: ['#c99b6b', '#f4e3cc'], p_bunny: ['#f4efe9', '#ffc7d1'], p_fox: ['#ef7b2d', '#ffffff'], p_axo: ['#ffb3c8', '#ff6f9a'], p_dragon: ['#5fcf8a', '#ffc94a'] }[pet] || ['#f08a3c', '#ffd8b0'];
    const bx = 50, by = 84;
    shape(ellipse(bx + 4, by + 5, 6, 4.5), P[0], 4);
    shape(ellipse(bx + 1, by - 1, 5, 4.5), P[0], 4);
    if (pet === 'p_bunny') { shape(rrect(bx - 2, by - 12, bx, by - 4, 1), P[0], 4); shape(rrect(bx + 2, by - 12, bx + 4, by - 4, 1), P[0], 4); }
    else if (pet === 'p_dog') { shape(rrect(bx - 5, by - 4, bx - 3, by + 2, 1), tone(P[0], -0.2), 4); shape(rrect(bx + 5, by - 4, bx + 7, by + 2, 1), tone(P[0], -0.2), 4); }
    else if (pet === 'p_axo') { for (let k = 0; k < 3; k++) { put(bx - 5, by - 3 + k * 2, P[1], 4); put(bx + 7, by - 3 + k * 2, P[1], 4); } }
    else { put(bx - 3, by - 5, P[0], 4); put(bx - 2, by - 6, P[0], 4); put(bx + 4, by - 5, P[0], 4); put(bx + 5, by - 6, P[0], 4); }
    if (pet === 'p_dragon') { shape(ellipse(bx + 8, by + 1, 3, 2), P[1], 4); }
    put(bx - 1, by - 1, OUT, 4); put(bx + 3, by - 1, OUT, 4); put(bx + 1, by + 1, '#ff8fa3', 4);
    for (let k = 0; k < 4; k++) put(bx + 10, by + 4 - k, P[pet === 'p_fox' ? 0 : 0], 4);
    if (pet === 'p_fox') { put(bx + 10, by + 1, '#ffffff', 4); put(bx + 10, by, '#ffffff', 4); }
    if (pet === 'p_cat') for (let x = bx; x < bx + 9; x += 3) { put(x, by + 3, tone(P[0], -0.25), 4); put(x, by + 4, tone(P[0], -0.25), 4); }
  }

  // --- contour automatique ---
  const { px, tag } = G;
  const outline = [];
  for (const k of px.keys()) {
    const [x, y] = k.split(',').map(Number), t = tag.get(k);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (x + dx) + ',' + (y + dy);
      if (!px.has(n)) outline.push([x + dx, y + dy]);
      else if (tag.get(n) !== t && tag.get(n) < t && (t >= 3)) outline.push([x + dx, y + dy]);
    }
  }
  outline.forEach(([x, y]) => { if (x >= 0 && y >= 0 && x < BIG_W && y < BIG_H) px.set(x + ',' + y, OUT); });

  // --- rendu ---
  const ctx = cv.getContext('2d'), s = Math.floor(Math.min(cv.width / BIG_W, cv.height / BIG_H));
  const ox = Math.floor((cv.width - BIG_W * s) / 2), oy = Math.floor((cv.height - BIG_H * s) / 2);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = 'rgba(43,37,64,.16)';
  for (let x = 16; x < 50; x++) { const w = 1 - ((x - 33) / 17) ** 2; if (w > 0) ctx.fillRect(ox + x * s, oy + 95 * s, s, s * (w > 0.5 ? 2 : 1)); }
  for (const [k, c] of px) { const [x, y] = k.split(',').map(Number); ctx.fillStyle = c; ctx.fillRect(ox + x * s, oy + y * s, s, s); }
  // éclat : petites étoiles autour quand on est frais
  if (fresh >= 0.6) {
    ctx.fillStyle = '#ffd34d';
    [[8, 18], [55, 12], [57, 40], [6, 48], [52, 60]].forEach(([x, y], i) => {
      if (i >= Math.round(fresh * 5)) return;
      const st = (a, b) => ctx.fillRect(ox + a * s, oy + b * s, s, s);
      st(x, y); st(x - 1, y + 1); st(x + 1, y + 1); st(x, y + 1); st(x, y + 2);
    });
  }
  // mouches de fatigue ? non : juste une petite goutte de sueur quand on n'est pas frais
  if (fresh < 0.3) { ctx.fillStyle = '#8fd3ff'; ctx.fillRect(ox + 46 * s, oy + 18 * s, s, s * 2); ctx.fillRect(ox + 45 * s, oy + 20 * s, s * 3, s * 2); }
}
