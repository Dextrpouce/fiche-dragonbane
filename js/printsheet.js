// Fiche à imprimer : la feuille de personnage officielle (img/fiche-dragonbane.jpg) remplie avec les données du personnage.
// Toutes les positions sont en points de la feuille d'origine (612 × 791, origine en haut à gauche) :
// on les convertit en pourcentages, et les tailles de texte en cqw, pour que la fiche garde ses proportions à toutes les tailles.
import * as R from './rules.js';

const W = 612.283;
const H = 790.866;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const px = (x) => `${(x / W) * 100}%`;
const py = (y) => `${(y / H) * 100}%`;
const fs = (pt) => `${(pt / W) * 100}cqw`;
// L'écriture manuscrite (Caveat) est petite à taille égale : on l'agrandit d'autant
const K = 1.32;

// Lignes réglées (y de chaque trait)
const ROW = (y0, i) => y0 + i * 14.18;
const SKILL_LINE = (i) => ROW(294.5, i); // compétences, capacités, inventaire

// Ordre des compétences imprimé sur la feuille française (ids de l'appli)
const GEN_ORDER = ['acrobatie', 'artisanat', 'bluff', 'chasse', 'betes', 'escamotage', 'discretion', 'equitation', 'esquive',
  'vigilance', 'langues', 'marchandage', 'mythes', 'natation', 'navigation', 'fouille', 'persuasion', 'representation', 'soins', 'survie'];
const WPN_ORDER = ['arbaletes', 'arcs', 'bagarre', 'batons', 'couteaux', 'epees', 'frondes', 'haches', 'lances', 'marteaux'];

// Cercles d'attributs, losanges d'états
const ATTR_X = { FOR: 160, CON: 218, AGI: 276.2, INT: 334.8, VOL: 393, CHA: 450.5 };
const COND_POS = { FOR: [160.1, 187.6], CON: [217.4, 187.6], AGI: [276.5, 187.8], INT: [335.9, 187.6], VOL: [393.7, 187.4], CHA: [451.1, 187.3] };
const DOT_X = [464.1, 474.8, 485.6, 496.3, 507, 519.5, 530.2, 540.9, 551.7, 562.4];

// Texte sur une ligne : le bas du bloc est posé sur le trait. fit : la taille baisse si le texte déborde.
function text(x1, x2, yLine, value, { size = 9, cls = '', align = 'left', indent = 0 } = {}) {
  if (value === '' || value == null) return '';
  size *= K; const h = size * 1.5;
  return `<div class="ps-t fit ${cls}" data-fs="${size}" style="left:${px(x1)};width:${px(x2 - x1)};top:${py(yLine + 1.2 - h)};height:${py(h)};font-size:${fs(size)};text-align:${align};${indent ? `text-indent:${fs(indent)};` : ''}">${esc(value)}</div>`;
}
// Texte sur plusieurs lignes réglées (espacement gap) : le texte suit les traits
function lines(x1, x2, yFirst, gap, n, value, { size = 9, indent = 0 } = {}) {
  if (!String(value || '').trim()) return '';
  size *= K;
  const top = yFirst - gap + Math.max(1, (gap - size * 1.15) / 2 + size * 0.22 - 0.8);
  return `<div class="ps-t ps-multi fitv" data-fs="${size}" data-gap="${gap}" style="left:${px(x1)};width:${px(x2 - x1)};top:${py(top)};height:${py(gap * n)};font-size:${fs(size)};line-height:${fs(gap)};${indent ? `text-indent:${fs(indent)};` : ''}">${esc(String(value).trim())}</div>`;
}
// Valeur centrée sur un point (cercles, cases)
function center(x, y, value, { size = 12, w = 40, cls = '' } = {}) {
  if (value === '' || value == null) return '';
  size *= K; const h = size * 1.4;
  return `<div class="ps-t ps-c fit ${cls}" data-fs="${size}" style="left:${px(x - w / 2)};width:${px(w)};top:${py(y - h / 2)};height:${py(h)};font-size:${fs(size)};line-height:${fs(h)}">${esc(value)}</div>`;
}
// Nom dans un parchemin : une ligne, ou deux en plus petit si le nom est long
function scroll(x1, x2, y1, y2, value, size = 9) {
  if (!value) return '';
  size *= K;
  return `<div class="ps-t ps-scroll fitv" data-fs="${size}" style="left:${px(x1)};width:${px(x2 - x1)};top:${py(y1)};height:${py(y2 - y1)};font-size:${fs(size)}"><span>${esc(value)}</span></div>`;
}
// Losange coché
const diamond = (x, y, on, s = 5.4, cls = '') => (on ? `<i class="ps-dia ${cls}" style="left:${px(x - s / 2)};top:${py(y - s / 2)};width:${px(s)};height:${py(s)}"></i>` : '');
// Points de volonté / de santé : 20 ronds ; dépensés noircis, au-delà du maximum grisés
function dots(y1, y2, cur, max) {
  let out = '';
  for (let i = 0; i < 20; i++) {
    const x = DOT_X[i % 10]; const y = i < 10 ? y1 : y2;
    const st = i >= max ? 'off' : i >= cur ? 'spent' : '';
    if (st) out += `<i class="ps-dot ${st}" style="left:${px(x - 3.6)};top:${py(y - 3.6)};width:${px(7.2)};height:${py(7.2)}"></i>`;
  }
  return out;
}

const rangeTxt = (c, r) => (!r ? '' : r === 'FOR' ? `${c.attrs.FOR} m` : r === 'FOR×2' ? `${c.attrs.FOR * 2} m` : /^\d+$/.test(r) ? `${r} m` : r);
const has = (list, name) => (list || '').split(/[,;]/).map(R.norm).filter(Boolean).includes(R.norm(name));

// state : inclure l'état du moment (PV et PVol actuels, états, jets contre la mort, repos)
export function sheetHTML(c, { player = '', state = true } = {}) {
  const sk = Object.fromEntries((c.skills || []).map((s) => [s.id, s]));
  const out = [];
  const add = (s) => { if (s) out.push(s); };

  // ---- En-tête
  add(center(306, 93.5, c.name, { size: 12.5, w: 166, cls: 'ps-name' }));
  add(text(68, 205, 39.5, player));
  add(text(68, 136, 56, R.kinName(c)));
  add(text(156, 205, 56, R.AGE[c.age]?.name || ''));
  add(text(84, 205, 73.5, R.profName(c)));
  add(lines(34, 205, 90.5, 17, 2, c.weakness, { size: 9, indent: 42 }));
  add(lines(408, 578, 39.5, 17, 5, c.appearance, { size: 9, indent: 48 }));

  // ---- Attributs et états
  for (const a of R.ATTRS) {
    add(center(ATTR_X[a.key], 163.5, c.attrs[a.key], { size: 15, w: 24, cls: 'ps-big' }));
    if (state) add(diamond(...COND_POS[a.key], !!c.conditions?.[a.key], 6.4, 'red'));
  }

  // ---- Valeurs dérivées
  add(center(168, 234, R.damageBonus(c.attrs.FOR) || '—', { size: 11, w: 30 }));
  add(center(357, 234, R.damageBonus(c.attrs.AGI) || '—', { size: 11, w: 30 }));
  add(center(537, 234, R.movement(c), { size: 11, w: 30 }));
  add(center(543, 268, R.encLimit(c), { size: 11, w: 30 }));

  // ---- Compétences (valeur sur le trait devant le nom, coche d'amélioration dans le losange)
  GEN_ORDER.forEach((id, i) => {
    const s = sk[id]; if (!s) return;
    add(text(196, 220, SKILL_LINE(i), s.value, { size: 9, align: 'center', cls: s.trained ? 'ps-tr' : '' }));
    add(diamond(192, 290.6 + i * 14.17, !!s.mark));
  });
  WPN_ORDER.forEach((id, i) => {
    const s = sk[id]; if (!s) return;
    add(text(323, 347, SKILL_LINE(i + 1), s.value, { size: 9, align: 'center', cls: s.trained ? 'ps-tr' : '' }));
    add(diamond(318.8, 304.7 + i * 14.17, !!s.mark));
  });
  // Compétences secondaires : écoles de magie connues et compétences ajoutées
  const secondary = (c.skills || []).filter((s) => (s.kind === 'magie' && R.knowsMagic(s)) || (!R.SKILL[s.id] && s.name));
  secondary.slice(0, 7).forEach((s, i) => {
    add(text(323, 347, ROW(479, i), s.value, { size: 9, align: 'center', cls: s.trained ? 'ps-tr' : '' }));
    add(text(350, 430, ROW(479, i), `${s.name}${s.attr ? ` (${s.attr})` : ''}`, { size: 8 }));
    add(diamond(318.2, 474.8 + i * 14.17, !!s.mark));
  });

  // ---- Capacités et sorts (15 lignes)
  const abil = [
    ...(c.abilities || []).map((a) => `${a.name}${a.wp ? ` (${/^\d+$/.test(a.wp) ? `${a.wp} PV` : a.wp})` : ''}`),
    ...(c.tricks || []).map((t) => `Tour : ${t.name || t}`),
    // Le livre : marque d'un X les sorts préparés
    ...(c.spells || []).map((s) => `${s.prepared ? '✕ ' : ''}Sort : ${s.name} (rang ${s.rank || 1})`),
  ].filter(Boolean);
  if (abil.length <= 15) abil.forEach((t, i) => add(text(36, 160, SKILL_LINE(i), t, { size: 8.5 })));
  else add(`<div class="ps-t ps-list fitv" data-fs="10" style="left:${px(36)};width:${px(124)};top:${py(282)};height:${py(214)};font-size:${fs(10)}">${abil.map(esc).join('<br>')}</div>`);

  // ---- Argent
  add(center(119, 513, +c.money?.or || 0, { size: 11, w: 56 }));
  add(center(119, 543, +c.money?.argent || 0, { size: 11, w: 56 }));
  add(center(119, 573, +c.money?.cuivre || 0, { size: 11, w: 56 }));

  // ---- Inventaire (10 lignes ; au-delà, regroupé sur la dernière)
  const inv = (c.items || []).filter((it) => !it.worn && it.name)
    .map((it) => `${it.name}${+it.qty > 1 ? ` ×${it.qty}` : ''}`);
  const invLines = inv.length > 10 ? [...inv.slice(0, 9), inv.slice(9).join(', ')] : inv;
  invLines.forEach((t, i) => add(text(463, 578, SKILL_LINE(i), t, { size: 8.5 })));
  add(lines(452, 578, 450.5, 14.1, 3, c.memento, { size: 8.5, indent: 42 }));
  if ((c.tiny || '').trim()) add(`<div class="ps-t ps-multi fitv" data-fs="11" style="left:${px(457)};width:${px(118)};top:${py(507)};height:${py(77)};font-size:${fs(11)};line-height:1.25">${esc(c.tiny.trim())}</div>`);

  // ---- Armure et heaume
  const banes = (a) => a?.banes || '';
  if (c.armor?.name || +c.armor?.rating) {
    add(center(61, 634, +c.armor.rating || 0, { size: 15, w: 20, cls: 'ps-big' }));
    add(scroll(97, 200, 620, 640, c.armor.name));
  }
  add(diamond(90.4, 659.2, has(banes(c.armor), 'Acrobatie')));
  add(diamond(148.5, 659.2, has(banes(c.armor), 'Discrétion')));
  add(diamond(90.4, 667.7, has(banes(c.armor), 'Esquive')));
  if (c.helmet?.name || +c.helmet?.rating) {
    add(center(238, 630, +c.helmet.rating || 0, { size: 13, w: 18, cls: 'ps-big' }));
    add(scroll(264, 388, 620, 640, c.helmet.name));
  }
  const hb = banes(c.helmet);
  add(diamond(268.5, 659.2, ['Attaques à distance', 'Arcs', 'Arbalètes', 'Frondes'].some((n) => has(hb, n))));
  add(diamond(268.5, 667.7, has(hb, 'Vigilance') || has(hb, 'Intuition')));

  // ---- Armes à portée de main (3 lignes)
  (c.weapons || []).slice(0, 3).forEach((w, i) => {
    const y = [724, 741, 758][i];
    add(text(36, 133, y, w.name, { size: 8.5 }));
    add(text(135, 168, y, w.grip === '—' ? '' : w.grip, { size: 7.5, align: 'center' }));
    add(text(170, 210, y, rangeTxt(c, w.range), { size: 8, align: 'center' }));
    add(text(212, 256, y, w.damage, { size: 8.5, align: 'center' }));
    add(text(258, 290, y, w.durability, { size: 8.5, align: 'center' }));
    add(text(292, 382, y, [w.broken && 'abîmée', w.features].filter(Boolean).join(', '), { size: 7.5 }));
  });

  // ---- Points de volonté, de santé, jets contre la mort, repos
  const mwp = R.maxWP(c); const mhp = R.maxHP(c);
  const cwp = state ? Math.max(0, +c.wp?.cur || 0) : mwp;
  const chp = state ? Math.max(0, +c.hp?.cur || 0) : mhp;
  const pool = (x, y, cur, max) => `<div class="ps-t ps-c ps-pool" style="left:${px(x - 18)};width:${px(36)};top:${py(y - 8.5)};height:${py(17)};font-size:${fs(16)};line-height:${fs(17)}">${cur}<small style="font-size:${fs(10.5)}">/${max}</small></div>`;
  add(pool(435.6, 645.5, cwp, mwp)); add(dots(638.4, 652.8, cwp, mwp));
  add(pool(435.9, 712.6, chp, mhp)); add(dots(705.7, 720, chp, mhp));
  if (state) {
    [484.3, 498.5, 512.7].forEach((x, i) => add(diamond(x, 749.5, (+c.death?.succ || 0) > i)));
    [533.9, 548.1, 562.3].forEach((x, i) => add(diamond(x, 749.5, (+c.death?.fail || 0) > i, 5.4, 'red')));
    add(diamond(419.2, 602.7, !!c.rests?.round));
    add(diamond(500, 602.7, !!c.rests?.stretch));
  }

  return `<div class="ps-sheet"><img class="ps-bg" src="img/fiche-dragonbane.jpg" alt="">${out.join('')}</div>`;
}

// Réduit le texte qui déborde de sa case (le rapport est gardé en cqw : il vaut à l'écran comme à l'impression)
export function fitSheet(root) {
  root.querySelectorAll('.fit').forEach((el) => {
    const base = +el.dataset.fs; let f = 1;
    while (el.scrollWidth > el.clientWidth + 0.5 && f > 0.45) { f -= 0.05; el.style.fontSize = fs(base * f); }
  });
  root.querySelectorAll('.fitv').forEach((el) => {
    const base = +el.dataset.fs; const gap = +el.dataset.gap; let f = 1;
    while (el.scrollHeight > el.clientHeight + 0.5 && f > 0.4) {
      f -= 0.05; el.style.fontSize = fs(base * f);
      if (gap) el.style.lineHeight = fs(gap * Math.max(f, 0.5)); // trop long pour les traits : on resserre les lignes
    }
  });
}
