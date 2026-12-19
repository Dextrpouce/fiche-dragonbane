// Trophées : des compteurs par personnage (c.trophy.stats), mis à jour par les jets, et la liste des trophées gagnés (c.trophy.got : id → date).
// Les événements viennent de app.js (note) ; check() renvoie les trophées tout juste gagnés, à annoncer.
// « Séance » = même jour de jeu (les compteurs du jour repartent de zéro le lendemain).

export const TIERS = {
  bronze: { name: 'Bronze', pts: 10 },
  argent: { name: 'Argent', pts: 25 },
  or: { name: 'Or', pts: 50 },
};

const cuOf = (m) => (+m?.or || 0) * 100 + (+m?.argent || 0) * 10 + (+m?.cuivre || 0);

// test(s, c) : gagné ? · prog(s, c) : [valeur, objectif] pour la barre de progression
const at = (key, goal) => ({ test: (s) => (+s[key] || 0) >= goal, prog: (s) => [Math.min(goal, +s[key] || 0), goal] });
const flag = (key) => ({ test: (s) => !!s[key] });

export const GROUPS = [
  ['dragons', 'Dragons et Démons'],
  ['combat', 'Combat'],
  ['panache', 'Malchance et panache'],
  ['magie', 'Magie'],
  ['prog', 'Progression'],
  ['vie', 'Vie d’aventurier'],
];

export const TROPHIES = [
  { id: 'dragon1', g: 'dragons', icon: '🐉', name: 'Premier souffle', desc: 'Faire ton premier Dragon.', tier: 'bronze', ...at('dragons', 1) },
  { id: 'dragon10', g: 'dragons', icon: '🔥', name: 'Dompteur de dragons', desc: 'Faire 10 Dragons.', tier: 'argent', ...at('dragons', 10) },
  { id: 'dragon50', g: 'dragons', icon: '👑', name: 'Seigneur des dragons', desc: 'Faire 50 Dragons.', tier: 'or', ...at('dragons', 50) },
  { id: 'demon1', g: 'dragons', icon: '👹', name: 'Pacte maudit', desc: 'Faire ton premier Démon.', tier: 'bronze', ...at('demons', 1) },
  { id: 'demon10', g: 'dragons', icon: '😈', name: 'Possédé', desc: 'Faire 10 Démons.', tier: 'argent', ...at('demons', 10) },
  { id: 'double', g: 'dragons', icon: '⚡', name: 'Coup double', desc: 'Deux Dragons d’affilée.', tier: 'argent', ...flag('double') },
  { id: 'yinyang', g: 'dragons', icon: '☯️', name: 'Le yin et le yang', desc: 'Un Dragon et un Démon dans la même séance.', tier: 'bronze', test: (s) => s.dDragons >= 1 && s.dDemons >= 1 },
  { id: 'cursed', g: 'dragons', icon: '💀', name: 'Séance maudite', desc: '3 Démons dans la même séance.', tier: 'argent', ...at('bestDayDemons', 3) },
  { id: 'blessed', g: 'dragons', icon: '🌟', name: 'Béni des dieux', desc: '3 Dragons dans la même séance.', tier: 'or', ...at('bestDayDragons', 3) },
  { id: 'coin', g: 'dragons', icon: '🪙', name: 'Pile ou face', desc: 'Un Dragon juste après un Démon.', tier: 'bronze', ...flag('coin') },

  { id: 'dmg20', g: 'combat', icon: '💥', name: 'Frappe dévastatrice', desc: '20 dégâts ou plus en un seul jet.', tier: 'argent', ...at('maxDmg', 20) },
  { id: 'critmax', g: 'combat', icon: '🎯', name: 'Critique parfait', desc: 'Un critique aux dés doublés où tous les dés font le maximum.', tier: 'or', ...flag('critMax') },
  { id: 'crit5', g: 'combat', icon: '⚔️', name: 'Lame affûtée', desc: '5 coups critiques aux dés doublés.', tier: 'argent', ...at('crits', 5) },
  { id: 'assassin', g: 'combat', icon: '🗡️', name: 'Assassin silencieux', desc: 'Un Dragon sur une attaque sournoise.', tier: 'argent', ...flag('sneakDragon') },
  { id: 'revived', g: 'combat', icon: '⚰️', name: 'Revenu d’entre les morts', desc: 'Trois réussites aux jets de mort.', tier: 'argent', ...at('revived', 1) },
  { id: 'fate', g: 'combat', icon: '🪦', name: 'Coup du sort', desc: 'Rater un jet avec une chance de 18 ou plus.', tier: 'bronze', ...flag('bigFail') },

  { id: 'longshot', g: 'panache', icon: '🍀', name: 'Contre toute attente', desc: 'Réussir un jet avec une chance de 3 ou moins.', tier: 'argent', ...flag('longShot') },
  { id: 'jinx', g: 'panache', icon: '🎲', name: 'Dés maudits', desc: '5 échecs d’affilée.', tier: 'bronze', ...at('bestFails', 5) },
  { id: 'pushok', g: 'panache', icon: '💪', name: 'Quitte ou double', desc: 'Réussir un jet forcé.', tier: 'bronze', ...at('pushedOk', 1) },
  { id: 'glory', g: 'panache', icon: '😵', name: 'Tout pour la gloire', desc: 'Forcer 3 jets dans la même séance.', tier: 'argent', ...at('bestDayPushes', 3) },
  { id: 'wasted', g: 'panache', icon: '⚖️', name: 'Avantage gâché', desc: 'Rater malgré un avantage : tous les dés au-dessus de ta chance.', tier: 'bronze', ...flag('boonWaste') },

  { id: 'spell10', g: 'magie', icon: '🧙', name: 'Apprenti sorcier', desc: 'Lancer 10 sorts (jets de magie).', tier: 'bronze', ...at('spells', 10) },
  { id: 'spell50', g: 'magie', icon: '🔮', name: 'Archimage', desc: 'Lancer 50 sorts.', tier: 'or', ...at('spells', 50) },
  { id: 'mishap', g: 'magie', icon: '🌀', name: 'Incident magique', desc: 'Un Démon sur un jet de magie.', tier: 'bronze', ...flag('magicDemon') },

  { id: 'up1', g: 'prog', icon: '📈', name: 'Premier pas', desc: 'Réussir un jet d’amélioration.', tier: 'bronze', ...at('ups', 1) },
  { id: 'up5', g: 'prog', icon: '🚀', name: 'Montée en flèche', desc: '5 compétences améliorées en une fois.', tier: 'or', ...at('bestUps', 5) },
  { id: 'up25', g: 'prog', icon: '📚', name: 'Studieux', desc: '25 compétences améliorées au total.', tier: 'argent', ...at('ups', 25) },
  { id: 'master', g: 'prog', icon: '🏆', name: 'Maître', desc: 'Une compétence à 18.', tier: 'or', test: (s, c) => (c.skills || []).some((x) => x.value >= 18) },
  { id: 'rolls100', g: 'prog', icon: '🎰', name: 'Habitué des dés', desc: '100 jets de D20.', tier: 'bronze', ...at('rolls', 100) },
  { id: 'rolls500', g: 'prog', icon: '🎖️', name: 'Légende de la table', desc: '500 jets de D20.', tier: 'argent', ...at('rolls', 500) },

  { id: 'rest10', g: 'vie', icon: '🛏️', name: 'Increvable', desc: '10 repos longs.', tier: 'bronze', ...at('rests', 10) },
  { id: 'session10', g: 'vie', icon: '🗓️', name: 'Vétéran', desc: '10 fins de séance.', tier: 'argent', ...at('sessions', 10) },
  { id: 'rich', g: 'vie', icon: '💰', name: 'Riche comme Crésus', desc: 'Avoir 100 pièces d’or dans ta bourse.', tier: 'argent', test: (s, c) => cuOf(c.money) >= 10000, prog: (s, c) => [Math.min(100, Math.floor(cuOf(c.money) / 100)), 100] },
];
export const BY_ID = Object.fromEntries(TROPHIES.map((t) => [t.id, t]));

const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-JJ, heure locale

export function ensure(c) {
  c.trophy ??= { stats: {}, got: {} };
  c.trophy.stats ??= {}; c.trophy.got ??= {};
  const s = c.trophy.stats;
  const d = today();
  if (s.day !== d) { s.day = d; s.dDragons = 0; s.dDemons = 0; s.dPushes = 0; }
  return s;
}
const inc = (s, k, n = 1) => { s[k] = (+s[k] || 0) + n; return s[k]; };
const best = (s, k, v) => { if (v > (+s[k] || 0)) s[k] = v; };

// Un événement de jeu ; renvoie les trophées tout juste gagnés
export function note(c, kind, e = {}) {
  if (!c || c.stub) return [];
  const s = ensure(c);
  if (kind === 'roll') {
    // e : { res (R.rollD20 ou résultat de vrais dés), target, magic, sneak, pushed }
    const r = e.res;
    inc(s, 'rolls');
    if (e.magic) inc(s, 'spells');
    if (r.dragon) {
      inc(s, 'dragons'); best(s, 'bestDayDragons', inc(s, 'dDragons'));
      if (s.last === 'dragon') s.double = true;
      if (s.last === 'demon') s.coin = true;
      if (e.sneak) s.sneakDragon = true;
    }
    if (r.demon) { inc(s, 'demons'); best(s, 'bestDayDemons', inc(s, 'dDemons')); if (e.magic) s.magicDemon = true; }
    s.last = r.dragon ? 'dragon' : r.demon ? 'demon' : r.success ? 'ok' : 'ko';
    if (r.success) { s.fails = 0; if (+e.target <= 3 && !r.dragon) s.longShot = true; if (e.pushed) inc(s, 'pushedOk'); } else {
      best(s, 'bestFails', inc(s, 'fails'));
      if (+e.target >= 18) s.bigFail = true;
      if (r.net > 0 && !r.demon && (r.dice || []).length > 1 && r.dice.every((v) => v > +e.target)) s.boonWaste = true;
    }
  }
  if (kind === 'push') best(s, 'bestDayPushes', inc(s, 'dPushes'));
  if (kind === 'dmg') {
    // e : { res (R.rollExpr), crit }
    best(s, 'maxDmg', +e.res?.total || 0);
    if (e.crit) {
      inc(s, 'crits');
      const dice = e.res?.dice || [];
      if (dice.length >= 2 && dice.every((d) => d.v === d.f)) s.critMax = true;
    }
  }
  if (kind === 'advance') { inc(s, 'ups', e.ups || 0); best(s, 'bestUps', e.ups || 0); }
  if (kind === 'revived') inc(s, 'revived');
  if (kind === 'rest') inc(s, 'rests');
  if (kind === 'session') inc(s, 'sessions');
  return check(c);
}

// Trophées gagnés qui ne l'étaient pas encore (aussi ceux qui viennent de l'état de la fiche : bourse, compétence à 18…)
export function check(c) {
  const s = ensure(c); const fresh = [];
  for (const t of TROPHIES) {
    if (c.trophy.got[t.id]) continue;
    let ok = false; try { ok = t.test(s, c); } catch { ok = false; }
    if (ok) { c.trophy.got[t.id] = Date.now(); fresh.push(t); }
  }
  return fresh;
}

export const points = (c) => Object.keys(c?.trophy?.got || {}).reduce((t, id) => t + (TIERS[BY_ID[id]?.tier]?.pts || 0), 0);
export const count = (c) => Object.keys(c?.trophy?.got || {}).filter((id) => BY_ID[id]).length;

// Résumé publié pour le classement du groupe (lisible par les autres membres)
export function summary(c) {
  const s = c?.trophy?.stats || {};
  return {
    name: c.name || '', points: points(c), count: count(c), got: Object.keys(c?.trophy?.got || {}).filter((id) => BY_ID[id]),
    dragons: +s.dragons || 0, demons: +s.demons || 0, rolls: +s.rolls || 0, maxDmg: +s.maxDmg || 0, ups: +s.ups || 0,
  };
}
