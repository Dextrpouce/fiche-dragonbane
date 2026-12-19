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
  ['fin', 'Fins de séance'],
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
  { id: 'alchemist', g: 'magie', icon: '⚗️', name: 'Alchimiste', desc: 'Boire 10 potions.', tier: 'argent', ...at('potions', 10) },
  { id: 'mishap', g: 'magie', icon: '🌀', name: 'Incident magique', desc: 'Un Démon sur un jet de magie.', tier: 'bronze', ...flag('magicDemon') },

  { id: 'up1', g: 'prog', icon: '📈', name: 'Premier pas', desc: 'Réussir un jet d’amélioration.', tier: 'bronze', ...at('ups', 1) },
  { id: 'up5', g: 'prog', icon: '🚀', name: 'Montée en flèche', desc: '5 compétences améliorées en une fois.', tier: 'or', ...at('bestUps', 5) },
  { id: 'up25', g: 'prog', icon: '📚', name: 'Studieux', desc: '25 compétences améliorées au total.', tier: 'argent', ...at('ups', 25) },
  { id: 'up50', g: 'prog', icon: '🎓', name: 'Érudit', desc: '50 compétences améliorées au total.', tier: 'or', ...at('ups', 50) },
  { id: 'master', g: 'prog', icon: '🏆', name: 'Maître', desc: 'Une compétence à 18.', tier: 'or', test: (s, c) => (c.skills || []).some((x) => x.value >= 18) },
  { id: 'rolls100', g: 'prog', icon: '🎰', name: 'Habitué des dés', desc: '100 jets de D20.', tier: 'bronze', ...at('rolls', 100) },
  { id: 'rolls500', g: 'prog', icon: '🎖️', name: 'Légende de la table', desc: '500 jets de D20.', tier: 'argent', ...at('rolls', 500) },

  { id: 'rest10', g: 'vie', icon: '🛏️', name: 'Increvable', desc: '10 repos longs.', tier: 'bronze', ...at('rests', 10) },
  { id: 'present5', g: 'fin', icon: '🪑', name: 'Fidèle au poste', desc: 'Présent à 5 séances.', tier: 'bronze', ...at('sPresent', 5) },
  { id: 'present20', g: 'fin', icon: '🏛️', name: 'Pilier de la table', desc: 'Présent à 20 séances.', tier: 'argent', ...at('sPresent', 20) },
  { id: 'explore5', g: 'fin', icon: '🧭', name: 'Explorateur', desc: 'Explorer 5 nouveaux lieux.', tier: 'bronze', ...at('sExplore', 5) },
  { id: 'explore15', g: 'fin', icon: '🗺️', name: 'Cartographe', desc: 'Explorer 15 nouveaux lieux.', tier: 'argent', ...at('sExplore', 15) },
  { id: 'foes5', g: 'fin', icon: '🗡️', name: 'Tueur de monstres', desc: 'Vaincre des adversaires dangereux à 5 séances.', tier: 'bronze', ...at('sFoes', 5) },
  { id: 'foes15', g: 'fin', icon: '🐲', name: 'Fléau des ténèbres', desc: 'Vaincre des adversaires dangereux à 15 séances.', tier: 'argent', ...at('sFoes', 15) },
  { id: 'clever5', g: 'fin', icon: '🦊', name: 'Fine mouche', desc: 'Surmonter un obstacle sans la force à 5 séances.', tier: 'bronze', ...at('sClever', 5) },
  { id: 'clever15', g: 'fin', icon: '🕊️', name: 'Diplomate', desc: 'Surmonter un obstacle sans la force à 15 séances.', tier: 'argent', ...at('sClever', 15) },
  { id: 'weak5', g: 'fin', icon: '🍷', name: 'Faible chair', desc: 'Céder à ta faiblesse à 5 séances.', tier: 'bronze', ...at('sWeak', 5) },
  { id: 'redeem', g: 'fin', icon: '😇', name: 'Rédemption', desc: 'Surmonter ta faiblesse.', tier: 'or', ...at('sOvercome', 1) },
  { id: 'slam', g: 'fin', icon: '🌟', name: 'Séance parfaite', desc: 'Présent, nouveau lieu, adversaire vaincu et obstacle surmonté sans la force : tout en une séance.', tier: 'argent', ...flag('slam') },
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
  // Compteurs de la séance (du jour) : remis à zéro le premier jet du jour
  if (s.day !== d) { archiveDay(s); s.day = d; s.dDragons = 0; s.dDemons = 0; s.dPushes = 0; s.dRolls = 0; s.dOk = 0; s.dFails = 0; s.dRun = 0; s.dBestRun = 0; s.dMaxDmg = 0; s.dDmg = 0; s.dCrits = 0; s.dPotions = 0; s.dUps = 0; s.dPresent = 0; s.dWeak = 0; s.dHurt = 0; s.dDown = 0; }
  return s;
}
// Les compteurs d'une séance (mêmes noms que dans les stats) ; l'historique garde les 120 dernières séances jouées
// Une séance compte dès qu'il s'y est passé quelque chose (jet, dégâts, potion, amélioration, blessure)
export const active = (x) => (+x.dRolls || 0) + (+x.dDmg || 0) + (+x.dPotions || 0) + (+x.dUps || 0) + (+x.dPresent || 0) + (+x.dWeak || 0) + (+x.dHurt || 0) > 0;
const DAY_KEYS = ['dRolls', 'dOk', 'dFails', 'dDragons', 'dDemons', 'dPushes', 'dMaxDmg', 'dDmg', 'dCrits', 'dBestRun', 'dPotions', 'dUps', 'dPresent', 'dWeak', 'dHurt', 'dDown'];
const dayOf = (s) => Object.fromEntries(DAY_KEYS.map((k) => [k, +s[k] || 0]));
function archiveDay(s) {
  if (!s.day || !active(s)) return;
  s.days ??= {}; s.days[s.day] = dayOf(s);
  const keys = Object.keys(s.days).sort(); while (keys.length > 120) delete s.days[keys.shift()];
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
    inc(s, 'rolls'); inc(s, 'dRolls');
    if (e.magic) inc(s, 'spells');
    if (r.dragon) {
      inc(s, 'dragons'); best(s, 'bestDayDragons', inc(s, 'dDragons'));
      if (s.last === 'dragon') s.double = true;
      if (s.last === 'demon') s.coin = true;
      if (e.sneak) s.sneakDragon = true;
    }
    if (r.demon) { inc(s, 'demons'); best(s, 'bestDayDemons', inc(s, 'dDemons')); if (e.magic) s.magicDemon = true; }
    s.last = r.dragon ? 'dragon' : r.demon ? 'demon' : r.success ? 'ok' : 'ko';
    if (r.success) { s.fails = 0; s.dRun = 0; inc(s, 'dOk'); if (+e.target <= 3 && !r.dragon) s.longShot = true; if (e.pushed) inc(s, 'pushedOk'); } else {
      best(s, 'bestFails', inc(s, 'fails')); inc(s, 'dFails'); best(s, 'dBestRun', inc(s, 'dRun'));
      if (+e.target >= 18) s.bigFail = true;
      if (r.net > 0 && !r.demon && (r.dice || []).length > 1 && r.dice.every((v) => v > +e.target)) s.boonWaste = true;
    }
  }
  if (kind === 'push') best(s, 'bestDayPushes', inc(s, 'dPushes'));
  if (kind === 'dmg') {
    // e : { res (R.rollExpr), crit }
    best(s, 'maxDmg', +e.res?.total || 0); best(s, 'dMaxDmg', +e.res?.total || 0); inc(s, 'dDmg', +e.res?.total || 0);
    if (e.crit) {
      inc(s, 'crits'); inc(s, 'dCrits');
      const dice = e.res?.dice || [];
      if (dice.length >= 2 && dice.every((d) => d.v === d.f)) s.critMax = true;
    }
  }
  if (kind === 'advance') {
    // e : { ups, byDay: { 'AAAA-MM-JJ': n } } : chaque amélioration compte pour la séance où sa coche a été gagnée
    inc(s, 'ups', e.ups || 0); best(s, 'bestUps', e.ups || 0);
    for (const [d, n] of Object.entries(e.byDay || { [s.day]: e.ups || 0 })) {
      if (d === s.day) inc(s, 'dUps', n);
      else { s.days ??= {}; s.days[d] ??= Object.fromEntries(DAY_KEYS.map((k) => [k, 0])); s.days[d].dUps = (+s.days[d].dUps || 0) + n; }
    }
  }
  if (kind === 'hurt') {
    // e : { lost (PV perdus), down (vient de tomber à 0 PV) }
    inc(s, 'dHurt', +e.lost || 0);
    if (e.down) { inc(s, 'downs'); inc(s, 'dDown'); }
  }
  if (kind === 'revived') inc(s, 'revived');
  if (kind === 'rest') inc(s, 'rests');
  if (kind === 'potion') { inc(s, 'potions'); inc(s, 'dPotions'); }
  if (kind === 'session') {
    // e : { ans: [participé, exploré, adversaires, sans la force, faiblesse], overcome }
    inc(s, 'sessions');
    const a = e.ans || [];
    ['sPresent', 'sExplore', 'sFoes', 'sClever', 'sWeak'].forEach((k, i) => { if (a[i]) inc(s, k); });
    if (e.overcome) inc(s, 'sOvercome');
    if (a[0]) s.dPresent = 1; // pour les trophées tournants : présent / a cédé à sa faiblesse à cette séance
    if (a[4]) s.dWeak = 1;
    if (a[0] && a[1] && a[2] && a[3]) s.slam = true;
  }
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
    // la séance (le jour) : pour le classement de la séance
    days: { ...(s.days || {}), ...(s.day && active(s) ? { [s.day]: dayOf(s) } : {}) },
    day: s.day || '', dRolls: +s.dRolls || 0, dOk: +s.dOk || 0, dFails: +s.dFails || 0, dDragons: +s.dDragons || 0, dDemons: +s.dDemons || 0,
    dPushes: +s.dPushes || 0, dMaxDmg: +s.dMaxDmg || 0, dDmg: +s.dDmg || 0, dCrits: +s.dCrits || 0, dBestRun: +s.dBestRun || 0, dPotions: +s.dPotions || 0, dUps: +s.dUps || 0, dPresent: +s.dPresent || 0, dWeak: +s.dWeak || 0, dHurt: +s.dHurt || 0, dDown: +s.dDown || 0,
  };
}
export const todayKey = today;

// Titres de la séance : [icône, titre, valeur(x) (0 = pas de titre), texte de la valeur]
export const SESSION_TITLES = [
  ['🍀', 'Le plus chanceux', (x) => (x.dDragons ? x.dDragons * 3 + x.dOk * 0.01 : 0), (x) => `${x.dDragons} Dragon${x.dDragons > 1 ? 's' : ''}`],
  ['🐈‍⬛', 'Le pire malchanceux', (x) => x.dDemons * 3 + x.dFails * 0.5, (x) => [x.dDemons ? `${x.dDemons} Démon${x.dDemons > 1 ? 's' : ''}` : '', `${x.dFails} échec${x.dFails > 1 ? 's' : ''}`].filter(Boolean).join(', ')],
  ['🪓', 'Le gros bill', (x) => x.dMaxDmg, (x) => `${x.dMaxDmg} dégâts d’un coup`],
  ['🩸', 'Le boucher', (x) => x.dDmg, (x) => `${x.dDmg} dégâts en tout`],
  ['💥', 'Le roi du critique', (x) => x.dCrits, (x) => `${x.dCrits} critique${x.dCrits > 1 ? 's' : ''}`],
  ['🎯', 'La main sûre', (x) => (x.dRolls >= 5 ? x.dOk / x.dRolls + x.dRolls * 0.0001 : 0), (x) => `${Math.round(x.dOk / x.dRolls * 100)} % de réussites`],
  ['🧱', 'L’abonné aux échecs', (x) => (x.dBestRun >= 3 ? x.dBestRun : 0), (x) => `${x.dBestRun} échecs d’affilée`],
  ['😵', 'Le casse-cou', (x) => x.dPushes, (x) => `${x.dPushes} jet${x.dPushes > 1 ? 's' : ''} forcé${x.dPushes > 1 ? 's' : ''}`],
  ['🎲', 'Le moulin à dés', (x) => x.dRolls, (x) => `${x.dRolls} jets`],
  ['🧪', 'Le plus assoiffé', (x) => +x.dPotions || 0, (x) => `${x.dPotions} potion${x.dPotions > 1 ? 's' : ''} bue${x.dPotions > 1 ? 's' : ''}`],
  ['🎓', 'Le plus studieux', (x) => +x.dUps || 0, (x) => `${x.dUps} amélioration${x.dUps > 1 ? 's' : ''}`],
  ['🤕', 'Le plus blessé', (x) => +x.dHurt || 0, (x) => `${x.dHurt} PV perdu${x.dHurt > 1 ? 's' : ''}`],
  ['🛌', 'Le plus à terre', (x) => +x.dDown || 0, (x) => `${x.dDown} fois à 0 PV`],
  // Cases de fin de séance (oui ou non) : seulement pour les trophées tournants, pas dans « Séance du jour »
  ['🕯️', 'Le plus présent', (x) => +x.dPresent || 0, () => 'présent', true],
  ['🍷', 'Le plus faible', (x) => +x.dWeak || 0, () => 'a cédé à sa faiblesse', true],
];

// Trophées tournants : un par titre de séance. Il revient au personnage qui a gagné ce titre le plus de séances ;
// il change de mains dès qu'un autre le dépasse (à égalité, le détenteur le garde). Tant que personne n'a été
// seul en tête, le trophée va, parmi les premiers à égalité, au meilleur score cumulé du titre (recalculé à chaque séance ;
// à égalité parfaite, le détenteur du moment le garde, sinon l'ordre du groupe). Chaque appli fait le même calcul
// à partir de l'historique des séances que chaque personnage publie (summary().days).
export const ROTATING = [
  ['🍀', 'Trèfle d’or'], ['🐈‍⬛', 'Chat noir'], ['🪓', 'Hache du gros bill'], ['🩸', 'Tablier du boucher'], ['👑', 'Couronne du critique'],
  ['🦅', 'Œil de faucon'], ['⛓️', 'Boulet d’or'], ['🪖', 'Casque cabossé'], ['🏺', 'Gobelet des dés'], ['🍺', 'Chope du soiffard'], ['📜', 'Parchemin du sage'],
  ['🩹', 'Bandage d’or'], ['⚰️', 'Cercueil en sursis'],
  ['🕯️', 'Chandelier de l’assidu'], ['🍷', 'Coupe du tentateur'],
];
// rows : [{ cid, name, days: { 'AAAA-MM-JJ': { dRolls, … } } }] → par titre : { holder, wins: { cid: n } }
export function rotating(rows) {
  const days = [...new Set(rows.flatMap((x) => Object.keys(x.days || {})))].sort();
  return SESSION_TITLES.map(([, , val], ti) => {
    const wins = {}; const cum = {}; let holder = null; let settled = false; const history = []; // history : [{ day, winners: [cid], holder }]
    for (const d of days) {
      const scored = rows.map((x) => ({ cid: x.cid, v: x.days?.[d] ? val(x.days[d]) : 0 })).filter((o) => o.v > 0);
      if (!scored.length) continue;
      const top = Math.max(...scored.map((o) => o.v));
      const winners = scored.filter((o) => o.v === top).map((o) => o.cid);
      scored.forEach((o) => { cum[o.cid] = (cum[o.cid] || 0) + o.v; });
      winners.forEach((cid) => { wins[cid] = (wins[cid] || 0) + 1; }); // ex æquo : chacun gagne
      if (!settled) {
        const maxW = Math.max(...Object.values(wins)); const leaders = rows.map((x) => x.cid).filter((cid) => wins[cid] === maxW);
        const bestCum = Math.max(...leaders.map((cid) => cum[cid] || 0)); const tied = leaders.filter((cid) => (cum[cid] || 0) === bestCum);
        holder = tied.includes(holder) ? holder : tied[0];
        settled = leaders.length === 1;
      } else for (const [cid, n] of Object.entries(wins)) if (cid !== holder && n > (wins[holder] || 0)) holder = cid;
      history.push({ day: d, winners, holder });
    }
    return { ti, holder, wins, history };
  });
}
