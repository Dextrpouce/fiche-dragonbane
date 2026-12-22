// Règles de Dragonbane : attributs, compétences, peuples, professions et calculs.
import { ARMORS as LIB_ARMORS, WEAPONS as LIB_WEAPONS } from './library.js';
// Les listes servent de suggestions : tout reste modifiable dans l'appli (mode libre).

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// ----- Attributs et états -----
export const ATTRS = [
  { key: 'FOR', name: 'Force', cond: 'Épuisé' },
  { key: 'CON', name: 'Constitution', cond: 'Malade' },
  { key: 'AGI', name: 'Agilité', cond: 'Étourdi' },
  { key: 'INT', name: 'Intelligence', cond: 'Furieux' },
  { key: 'VOL', name: 'Volonté', cond: 'Effrayé' },
  { key: 'CHA', name: 'Charisme', cond: 'Découragé' },
];
export const ATTR = Object.fromEntries(ATTRS.map((a) => [a.key, a]));

// Chance de base d'une compétence selon l'attribut (doublée si la compétence est entraînée)
export function baseChance(v) {
  v = +v || 0;
  if (v <= 5) return 3;
  if (v <= 8) return 4;
  if (v <= 12) return 5;
  if (v <= 15) return 6;
  return 7;
}

// Bonus aux dégâts (FOR au contact, AGI à distance)
export function damageBonus(v) {
  v = +v || 0;
  if (v >= 17) return 'D6';
  if (v >= 13) return 'D4';
  return '';
}

// Modificateur de déplacement selon l'AGI
export function moveMod(agi) {
  agi = +agi || 0;
  if (agi <= 6) return -4;
  if (agi <= 9) return -2;
  if (agi <= 12) return 0;
  if (agi <= 15) return 2;
  return 4;
}

// ----- Compétences -----
export const SKILLS = [
  // Compétences générales
  ['acrobatie', 'Acrobatie', 'AGI', 'gen'],
  ['artisanat', 'Artisanat', 'FOR', 'gen'],
  ['bluff', 'Bluff', 'CHA', 'gen'],
  ['chasse', 'Chasse et pêche', 'AGI', 'gen'],
  ['betes', 'Connaissance des bêtes', 'INT', 'gen'],
  ['discretion', 'Discrétion', 'AGI', 'gen'],
  ['equitation', 'Équitation', 'AGI', 'gen'],
  ['escamotage', 'Escamotage', 'AGI', 'gen'],
  ['esquive', 'Esquive', 'AGI', 'gen'],
  ['fouille', 'Fouille', 'INT', 'gen'],
  ['langues', 'Langues', 'INT', 'gen'],
  ['marchandage', 'Marchandage', 'CHA', 'gen'],
  ['mythes', 'Mythes et légendes', 'INT', 'gen'],
  ['natation', 'Natation', 'AGI', 'gen'],
  ['navigation', 'Navigation', 'INT', 'gen'],
  ['persuasion', 'Persuasion', 'CHA', 'gen'],
  ['representation', 'Représentation', 'CHA', 'gen'],
  ['soins', 'Soins', 'INT', 'gen'],
  ['survie', 'Survie', 'INT', 'gen'],
  ['vigilance', 'Vigilance', 'INT', 'gen'],
  // Compétences d'armes
  ['arbaletes', 'Arbalètes', 'AGI', 'arme'],
  ['arcs', 'Arcs', 'AGI', 'arme'],
  ['bagarre', 'Bagarre', 'FOR', 'arme'],
  ['batons', 'Bâtons', 'AGI', 'arme'],
  ['couteaux', 'Couteaux', 'AGI', 'arme'],
  ['epees', 'Épées', 'FOR', 'arme'],
  ['frondes', 'Frondes', 'AGI', 'arme'],
  ['haches', 'Haches', 'FOR', 'arme'],
  ['lances', 'Lances', 'FOR', 'arme'],
  ['marteaux', 'Marteaux', 'FOR', 'arme'],
  // Compétences secondaires (écoles de magie)
  ['animisme', 'Animisme', 'VOL', 'magie'],
  ['elementalisme', 'Élémentalisme', 'VOL', 'magie'],
  ['mentalisme', 'Mentalisme', 'VOL', 'magie'],
].map(([id, name, attr, kind]) => ({ id, name, attr, kind }));
export const SKILL = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const SKILL_KINDS = { gen: 'Générales', arme: 'Armes', magie: 'Magie', autre: 'Autres' };
export const MAGIC_SKILLS = ['animisme', 'elementalisme', 'mentalisme'];

// ----- Peuples -----
// Capacités innées : [nom, coût en PVol]
export const KINS = [
  { key: 'humain', name: 'Humain', move: 10, abilities: [['Adaptable', '3']] },
  { key: 'halfelin', name: 'Halfelin', move: 8, abilities: [['Insaisissable', '3']] },
  { key: 'nain', name: 'Nain', move: 8, abilities: [['Rancunier', '3']] },
  { key: 'elfe', name: 'Elfe', move: 10, abilities: [['Paix intérieure', '']] },
  { key: 'canardin', name: 'Canardin', move: 8, abilities: [['Colérique', ''], ['Pattes palmées', '']] },
  { key: 'loup', name: 'Homme-loup', move: 12, abilities: [['Instinct de chasseur', '3']] },
  { key: 'autre', name: 'Autre', move: 10, abilities: [] },
];
// Ordre alphabétique dans les listes de choix, « Autre » en dernier
export const byName = (a, b) => (a.key === 'autre') - (b.key === 'autre') || a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
KINS.sort(byName);
export const KIN = Object.fromEntries(KINS.map((k) => [k.key, k]));

// ----- Professions -----
export const PROFESSIONS = [
  { key: 'artisan', name: 'Artisan', attr: 'FOR', ability: 'Maître forgeron', skills: ['artisanat', 'haches', 'bagarre', 'marteaux', 'couteaux', 'escamotage', 'fouille', 'epees'] },
  { key: 'barde', name: 'Barde', attr: 'CHA', ability: 'Musicien', skills: ['acrobatie', 'bluff', 'esquive', 'couteaux', 'langues', 'mythes', 'representation', 'persuasion'] },
  { key: 'guerrier', name: 'Guerrier', attr: 'FOR', ability: 'Vétéran', skills: ['haches', 'arcs', 'bagarre', 'arbaletes', 'esquive', 'marteaux', 'lances', 'epees'] },
  { key: 'chasseur', name: 'Chasseur', attr: 'AGI', ability: 'Compagnon', skills: ['acrobatie', 'vigilance', 'arcs', 'survie', 'chasse', 'couteaux', 'frondes', 'discretion'] },
  { key: 'chevalier', name: 'Chevalier', attr: 'FOR', ability: 'Gardien', skills: ['betes', 'marteaux', 'mythes', 'representation', 'persuasion', 'equitation', 'lances', 'epees'] },
  { key: 'mage', name: 'Mage', attr: 'VOL', ability: '', skills: [] },
  { key: 'marin', name: 'Marin', attr: 'AGI', ability: 'Pied marin', skills: ['acrobatie', 'vigilance', 'chasse', 'couteaux', 'langues', 'navigation', 'natation', 'epees'] },
  { key: 'marchand', name: 'Marchand', attr: 'CHA', ability: 'Chasseur de trésors', skills: ['vigilance', 'marchandage', 'bluff', 'esquive', 'couteaux', 'persuasion', 'escamotage', 'fouille'] },
  { key: 'erudit', name: 'Érudit', attr: 'INT', ability: 'Intuition', skills: ['vigilance', 'betes', 'survie', 'esquive', 'soins', 'langues', 'mythes', 'fouille'] },
  { key: 'voleur', name: 'Voleur', attr: 'AGI', ability: 'Poignarder', skills: ['acrobatie', 'vigilance', 'bluff', 'esquive', 'couteaux', 'escamotage', 'discretion', 'fouille'] },
  { key: 'autre', name: 'Autre', attr: '', ability: '', skills: [] },
];
PROFESSIONS.sort(byName);
export const PROF = Object.fromEntries(PROFESSIONS.map((p) => [p.key, p]));

// Écoles de magie du Mage : compétence d'école + compétences proposées
export const SCHOOLS = {
  animisme: { name: 'Animiste', skills: ['animisme', 'betes', 'survie', 'esquive', 'soins', 'chasse', 'discretion', 'batons'] },
  elementalisme: { name: 'Élémentaliste', skills: ['elementalisme', 'vigilance', 'esquive', 'soins', 'langues', 'mythes', 'fouille', 'batons'] },
  mentalisme: { name: 'Mentaliste', skills: ['mentalisme', 'acrobatie', 'vigilance', 'bagarre', 'esquive', 'soins', 'langues', 'mythes'] },
};

// Âge : compétences libres en plus des 6 de profession, et effet sur les attributs (maximum 18)
export const AGES = [
  { key: 'jeune', name: 'Jeune', free: 2, mods: { AGI: 1, CON: 1 } },
  { key: 'adulte', name: 'Adulte', free: 4, mods: {} },
  { key: 'vieux', name: 'Âgé', free: 6, mods: { FOR: -2, AGI: -2, CON: -2, INT: 1, VOL: 1 } },
];
export const AGE = Object.fromEntries(AGES.map((a) => [a.key, a]));

export function professionSkills(prof, school) {
  if (prof === 'mage') return SCHOOLS[school]?.skills || [];
  return PROF[prof]?.skills || [];
}

// ----- Questions de fin de séance (une coche d'amélioration par « oui ») -----
export const SESSION_QUESTIONS = [
  'As-tu participé à la séance ?',
  'As-tu exploré un nouveau lieu ?',
  'As-tu vaincu un ou plusieurs adversaires dangereux ?',
  'As-tu surmonté un obstacle sans recourir à la force ?',
  'As-tu cédé à ta faiblesse ?',
];
export const WEAKNESS_OVERCOME = 'As-tu agi clairement contre ta faiblesse ? (2 coches ; la faiblesse est surmontée)';

// ----- Capacités héroïques : nom, prérequis, coût en PVol, effet résumé, utile en combat -----
const H = (name, req, wp, combat, desc) => ({ name, req, wp, combat, desc });
export const HEROIC = [
  H('Ambidextre', 'Arme de contact 12', '3', true, 'Avec une arme à une main dans chaque main : une attaque supplémentaire avec la seconde, avec désavantage (FOR requise de l’arme secondaire +3).'),
  H('Assassin', 'Couteaux 12', '3', true, 'Ton attaque sournoise fait +D8 dégâts. À activer après le jet pour toucher, avant les dégâts ; cumulable avec Poignarder.'),
  H('Belette', 'Esquive 12', '3', true, 'Attaqué avec un autre personnage à 2 m : l’attaque le vise à ta place (avant toute esquive ou parade ; pas contre les attaques de zone).'),
  H('Berserker', 'Arme de contact 12', '3', true, 'Tu deviens Furieux et attaques l’ennemi le plus proche jusqu’à la fin du combat ou 0 PV : avantage au contact, mais ni parade ni esquive. Épuisé ensuite.'),
  H('Blocage au bouclier', 'Arme de contact (FOR) 12', '2', true, 'Parade au bouclier avec avantage ; permet aussi de parer les attaques physiques de monstres normalement imparables.'),
  H('Bras de lanceur', 'Arme de contact 12', '2', true, 'Lance une arme de contact à une main jusqu’à FOR mètres ; attaque normale, l’arme tombe aux pieds de l’ennemi.'),
  H('Chasseur de monstres', 'Connaissance des bêtes 12', '3', false, 'À une croisée des chemins, tu sais où se trouvent les ennemis les plus dangereux.'),
  H('Chasseur de trésors', 'Marchandage 12', '3', false, 'À une croisée des chemins, tu sais où se trouvent les plus grands trésors.'),
  H('Compagnon', 'Chasse et pêche 12', '3', true, 'Un intervalle pour faire d’un animal ton compagnon (un seul à la fois) ; il éclaire pour toi. +3 PVol pour lui ordonner d’attaquer.'),
  H('Contorsionniste', 'Esquive 12', '1', false, 'Tu te libères de liens ou te faufiles dans un passage étroit sans jet.'),
  H('Coup double', 'Haches ou Épées 12', '3', true, 'Arme tranchante : un seul jet pour frapper deux ennemis à 2 m ; dégâts lancés séparément.'),
  H('Coup puissant', 'Arme de contact (FOR) 12', '3', true, 'Arme à deux mains : +D8 dégâts, mais pas de déplacement ce round. Après le jet pour toucher, si tu n’as pas bougé.'),
  H('Cri de guerre', '—', '3', true, 'Action en combat : tous les autres personnages qui t’entendent guérissent un état de leur choix.'),
  H('Défensif', 'Arme de contact 12', '3', true, 'Une parade de plus sans utiliser ton action, à tout moment du round ; répétable tant que tu as des PVol.'),
  H('Déguisement', 'Bluff 12', '2', false, 'Après un intervalle, tu prends l’apparence d’une personne de ton peuple ; un proche à 10 m peut te démasquer (Vigilance).'),
  H('Dévier les flèches', 'Arme de contact 12', '1', true, 'Tu peux parer une attaque à distance avec une arme de contact, sans bouclier.'),
  H('Éclaireur', 'Survie 12', '1', false, 'Avantage en Survie pour trouver ton chemin en pleine nature.'),
  H('Félin', 'Acrobatie 12', 'Variable', false, 'Chaque PVol dépensé retire un D6 aux dégâts de chute ; activable après le jet d’Acrobatie.'),
  H('Focalisé', '—', '', false, 'PVol maximum +2, définitivement. Cumulable.'),
  H('Gardien', 'Haches, Marteaux ou Épées 12', '2', true, 'Un ennemi à 2 m de toi et d’un allié attaque l’allié : il doit t’attaquer toi. Hors de ton tour, sans action.'),
  H('Guérison rapide', '—', '2', false, '+D6 PV pendant un repos court.'),
  H('Intendant', 'Survie 12', '1', false, 'Tu réussis toujours à monter le camp en voyage.'),
  H('Intrépide', '—', '2', true, 'Tu résistes automatiquement à la peur, sans jet de VOL.'),
  H('Intuition', 'Mythes et légendes 12', '3', false, 'Face à une décision difficile, pose une question au MJ et reçois une réponse utile.'),
  H('Jeu de jambes', 'Esquive 12', '3', true, 'Une esquive de plus sans utiliser ton action, à tout moment du round ; répétable tant que tu as des PVol.'),
  H('Loup solitaire', 'Survie 12', '', false, 'Repos long en pleine nature sans jet de Survie pour le camp (pour toi seul).'),
  H('Maître charpentier', 'Artisanat 12', 'Variable', false, 'D12 dégâts par PVol à une porte ou un objet (armure ignorée) ; fabrique en un quart un objet en bois (PVol = prix en or).'),
  H('Maître cuisinier', '—', '1', false, 'Tu réussis la cuisine sans jet de Survie.'),
  H('Maître forgeron', 'Artisanat 12', 'Variable', false, 'Aiguise une arme (3 PVol : l’armure adverse compte un cran de moins) ; forge en un quart une arme ou armure métallique (PVol = prix en or).'),
  H('Maître sorcier', 'École de magie 12', '3', true, 'En combat, lance deux sorts différents en une seule action.'),
  H('Maître tanneur', 'Artisanat 12', 'Variable', false, 'Fabrique une armure de cuir avec la peau d’une bête (moitié de son armure, 1 au moins) ; PVol = valeur d’armure.'),
  H('Musicien', 'Représentation 12', '3', true, 'Action : avantage à tous les jets des alliés à 10 m, ou désavantage aux ennemis, jusqu’à ton tour suivant. Un instrument réduit le coût ou augmente la portée.'),
  H('Œil d’aigle', 'Vigilance 12', '2', true, 'Vois en détail jusqu’à 200 m pendant un intervalle ; tir au-delà de la portée sans désavantage (par cible).'),
  H('Perspicacité', 'Persuasion 12', '2', false, 'Après une conversation, jet de Vigilance pour savoir si la personne dit la vérité.'),
  H('Pied marin', 'Natation 12', '1', false, 'Pendant un round dans l’eau, tu ignores tous ses effets négatifs, noyade comprise.'),
  H('Poignarder', 'Couteaux 12', '3', true, 'Attaque au contact avec une arme discrète sur un ennemi à 2 m d’un allié : attaque sournoise (ni esquive ni parade, avantage, +1 dé de dégâts). Sans action.'),
  H('Poigne de fer', 'Bagarre 12', '1', true, 'Avantage en Bagarre pour agripper ou empêcher l’ennemi de se libérer.'),
  H('Poing de fer', 'Bagarre 12', '1', true, 'Attaque à mains nues : +D6 dégâts, à activer après le jet.'),
  H('Rapide comme l’éclair', 'Esquive 12', '2', true, 'À l’initiative, pioche deux cartes et garde celle de ton choix (une fois par round).'),
  H('Robuste', '—', '', false, 'PV maximum +2, définitivement. Cumulable.'),
  H('Talent magique', '—', '', false, 'Tu peux apprendre une nouvelle école de magie (les sorts s’apprennent à part).'),
  H('Tir double', 'Arcs 12', '3', true, 'À l’arc (pas l’arbalète) : deux flèches, un seul jet avec désavantage, dégâts séparés.'),
  H('Tueur de dragons', 'Arme 12', '3', true, 'Contre un monstre : +D8 dégâts, après le jet pour toucher.'),
  H('Vétéran', 'Arme 12', '1', true, 'Au début du round, garde ta carte d’initiative du round précédent. Sans action.'),
];
// Capacités innées des peuples (pour l'effet et le repère combat)
export const KIN_ABILITIES = [
  H('Adaptable', 'Humain', '3', true, 'Fais un jet avec une autre compétence que celle demandée, si tu peux justifier comment.'),
  H('Insaisissable', 'Halfelin', '3', true, 'Avantage à ton jet d’Esquive.'),
  H('Rancunier', 'Nain', '3', true, 'Avantage pour attaquer quelqu’un qui t’a déjà blessé.'),
  H('Paix intérieure', 'Elfe', '', false, 'Méditation pendant un repos court : +D6 PV, +D6 PVol et un état de plus guéri (tu ne peux pas être réveillé).'),
  H('Colérique', 'Canardin', '', true, 'Avantage à un jet (sauf INT et compétences d’INT), mais tu deviens Furieux.'),
  H('Pattes palmées', 'Canardin', '', false, 'Avantage en Natation ; pleine vitesse dans et sous l’eau.'),
  H('Instinct de chasseur', 'Homme-loup', '3', true, 'Désigne une proie (action) et suis sa piste un jour ; 1 PVol de plus pour un avantage à une attaque contre elle.'),
];
HEROIC.sort(byName);
export const findHeroic = (name) => HEROIC.find((h) => norm(h.name) === norm(name)) || null;
// Effet et repère combat d'une capacité du personnage (capacité héroïque ou innée)
export const abilityInfo = (name) => findHeroic(name) || KIN_ABILITIES.find((h) => norm(h.name) === norm(name)) || null;
// Capacités qui augmentent un maximum (+2, cumulables)
export const POOL_ABILITIES = { robuste: 'hp', focalise: 'wp' };

// ----- Personnage -----
// Niveau de départ : chance de base, doublée si entraînée. Les écoles de magie n'ont pas de chance de base.
export function startValue(kind, attrValue, trained) {
  const b = baseChance(attrValue);
  if (kind === 'magie') return trained ? b * 2 : 0;
  return trained ? b * 2 : b;
}

export function newCharacter({ name = '', kin = 'humain', profession = 'guerrier', school = '', age = 'adulte', attrs, trained = [] } = {}) {
  const a = { FOR: 10, CON: 10, AGI: 10, INT: 10, VOL: 10, CHA: 10, ...(attrs || {}) };
  const set = new Set(trained);
  if (profession === 'mage' && SCHOOLS[school]) set.add(school);
  const skills = SKILLS.map((s) => ({
    id: s.id, name: s.name, attr: s.attr, kind: s.kind,
    trained: set.has(s.id),
    value: startValue(s.kind, a[s.attr], set.has(s.id)),
    mark: false,
  }));
  const pa = PROF[profession]?.ability;
  const abilities = [
    ...(KIN[kin]?.abilities || []).map(([n, wp]) => ({ id: uid(), name: n, wp, desc: abilityInfo(n)?.desc || '', source: 'Peuple' })),
    ...(pa ? [{ id: uid(), name: pa, wp: findHeroic(pa)?.wp || '', req: findHeroic(pa)?.req || '', desc: findHeroic(pa)?.desc || '', source: 'Profession' }] : []),
  ];
  return upgradeCharacter({
    id: uid(), name, kin, kinName: '', profession, professionName: '', school, age,
    attrs: a,
    hp: { cur: a.CON, bonus: 0 },
    wp: { cur: a.VOL, bonus: 0 },
    conditions: {},
    death: { succ: 0, fail: 0 },
    skills, abilities,
    weapons: [], armor: { name: '', rating: 0, banes: '' }, helmet: { name: '', rating: 0, banes: '' },
    items: [], tiny: '', backpack: true,
    money: { or: 0, argent: 0, cuivre: 0 },
    spells: [], tricks: [],
    appearance: '', weakness: '', memento: '', notes: '', companions: '',
    pendingMarks: 0,
    log: [],
    createdAt: Date.now(),
  });
}

// Complète les anciennes fiches (champs ajoutés au fil des versions)
export function upgradeCharacter(c) {
  c.attrs ??= { FOR: 10, CON: 10, AGI: 10, INT: 10, VOL: 10, CHA: 10 };
  c.hp ??= { cur: c.attrs.CON, bonus: 0 };
  c.wp ??= { cur: c.attrs.VOL, bonus: 0 };
  c.conditions ??= {};
  c.death ??= { succ: 0, fail: 0 };
  c.skills ??= [];
  for (const s of SKILLS) if (!c.skills.some((x) => x.id === s.id)) c.skills.push({ ...s, trained: false, value: startValue(s.kind, c.attrs[s.attr], false), mark: false });
  c.abilities ??= [];
  c.weapons ??= [];
  c.armor ??= { name: '', rating: 0, banes: '' };
  c.helmet ??= { name: '', rating: 0, banes: '' };
  c.items ??= [];
  c.wish ??= [];
  c.money ??= { or: 0, argent: 0, cuivre: 0 };
  c.spells ??= [];
  c.tricks ??= [];
  c.log ??= [];
  c.journal ??= []; // journal de campagne : une page par session
  c.npcs ??= []; // PNJ rencontrés (fiches reliées aux sessions)
  // Notes secrètes sur le journal partagé : restent dans la fiche (jamais envoyées au groupe)
  c.lieux ??= []; // lieux importants du journal
  c.secret ??= {}; c.secret.s ??= {}; c.secret.n ??= {}; c.secret.l ??= {};
  c.pendingMarks ??= 0;
  c.backpack ??= true;
  c.outfits ??= []; // tenues : jeux d'équipement enregistrés (voir app.js)
  // Armure du livre enregistrée avant les bonus par type de dégâts : on ajoute ceux du livre
  // (vs absent seulement : une armure enregistrée depuis sa fenêtre garde ce qui a été saisi, même vide)
  const libVs = (a) => { if (a && a.vs === undefined) { const x = LIB_ARMORS.find((y) => norm(y.name) === norm(a.name)); if (x?.vs) a.vs = { ...x.vs }; } };
  libVs(c.armor); libVs(c.helmet);
  c.items.forEach((it) => { if (it.gear && it.gear.kind !== 'w') libVs(it.gear.data); });
  return c;
}

export const kinName = (c) => (c.kin === 'autre' ? c.kinName : KIN[c.kin]?.name) || c.kinName || '';
export const profName = (c) => {
  if (c.profession === 'autre') return c.professionName || '';
  const p = PROF[c.profession]?.name || c.professionName || '';
  return c.profession === 'mage' && SCHOOLS[c.school] ? `${p} ${SCHOOLS[c.school].name.toLowerCase()}` : p;
};

// ----- Objets magiques -----
// magic : { effect, boons (compétences avec avantage, séparées par des virgules), skills (« Esquive +2, Arcs +1 »),
//           hp, wp, armor (bonus aux maximums / à l'armure), dmg (arme : « D4 », « +2 »), on (objet du sac : effet actif) }
// Rangé dans l'objet lui-même : arme (w.magic), armure / casque (a.magic), objet du sac (it.magic, ou it.gear.data.magic).
// Actif quand l'arme est à portée de main, l'armure portée, ou l'objet du sac marqué actif.
export function activeMagic(c) {
  const out = [];
  (c.weapons || []).forEach((w) => { if (w.magic) out.push({ src: w.name || 'Arme', m: w.magic }); });
  ['armor', 'helmet'].forEach((k) => { const a = c[k]; if (a?.magic && (a.name || a.rating)) out.push({ src: a.name || 'Armure', m: a.magic }); });
  (c.items || []).forEach((it) => { if (!it.gear && it.magic && it.magic.on !== false) out.push({ src: it.name || 'Objet', m: it.magic }); });
  return out;
}
const magicSum = (c, k) => activeMagic(c).reduce((n, x) => n + (+x.m[k] || 0), 0);
const splitList = (txt) => (txt || '').split(/[,;]/).map(norm).filter(Boolean);
// « Esquive +2, Arcs -1 » → [{ name: 'esquive', n: 2 }, …]
export const parseSkillMods = (txt) => (txt || '').split(/[,;]/).map((s) => s.trim().match(/^(.+?)\s*([+\-−])\s*(\d+)$/)).filter(Boolean)
  .map((m) => ({ name: norm(m[1]), n: (m[2] === '+' ? 1 : -1) * +m[3] }));
// Effet des objets magiques actifs sur une compétence : modificateur et sources d'avantage
export function magicSkill(c, skill) {
  const n = norm(skill.name); let mod = 0; const boons = []; const mods = [];
  for (const { src, m } of activeMagic(c)) {
    if (splitList(m.boons).includes(n)) boons.push(src);
    for (const x of parseSkillMods(m.skills)) if (x.name === n) { mod += x.n; mods.push(`${src} ${x.n > 0 ? '+' : ''}${x.n}`); }
  }
  return { mod, boons, mods };
}
// Désavantages possibles d'une armure ou d'un casque, comme sur la feuille de personnage du livre :
// [libellé, compétences] (« Attaques à distance » = Arcs, Arbalètes, Frondes)
export const ARMOR_BANES = {
  armor: [['Acrobatie', ['Acrobatie']], ['Discrétion', ['Discrétion']], ['Esquive', ['Esquive']]],
  helmet: [['Vigilance', ['Vigilance']], ['Attaques à distance', ['Arcs', 'Arbalètes', 'Frondes']]],
};
// Armure vide (retirée, rangée, donnée)
// tid : marque d'une tenue (voir app.js, Tenues) ; effacée avec l'armure
export const emptyArmor = () => ({ name: '', rating: 0, banes: '', vs: {}, magic: null, tid: undefined });
// Bonus d'armure contre un type de dégâts (cotte de mailles +2 contre tranchant…)
export const DMG_TYPES = [['tranchant', 'Tranchante'], ['perforant', 'Perforante'], ['contondant', 'Contondante']];
export const vsText = (a) => DMG_TYPES.filter(([k]) => +a?.vs?.[k]).map(([k]) => `${+a.vs[k] > 0 ? '+' : ''}${+a.vs[k]} contre ${k}`).join(', ');

export const maxHP = (c) => (+c.attrs.CON || 0) + (+c.hp.bonus || 0) + magicSum(c, 'hp');
export const maxWP = (c) => (+c.attrs.VOL || 0) + (+c.wp.bonus || 0) + magicSum(c, 'wp');
export function movement(c) {
  const base = c.kin === 'autre' ? (+c.kinMove || 10) : (KIN[c.kin]?.move ?? 10);
  return Math.max(0, base + moveMod(c.attrs.AGI));
}
export const encLimit = (c) => Math.ceil((+c.attrs.FOR || 0) / 2) + (c.backpack ? 2 : 0);
// Seul l'inventaire compte : armes à portée de main (3 max), armure et casque portés ne comptent pas
export function encUsed(c) {
  return c.items.reduce((n, it) => n + (it.worn ? 0 : (+it.weight || 0) * (+it.qty || 1)), 0);
}
export const knowsMagic = (s) => s.kind === 'magie' && (s.trained || +s.value > 0);
export const isCaster = (c) => c.profession === 'mage' || c.spells.length > 0 || c.tricks.length > 0 || c.skills.some(knowsMagic);
export const preparedMax = (c) => baseChance(c.attrs.INT);
export const hasCondition = (c, attr) => !!c.conditions[attr];

// Total d'armure (armure + casque)
export const armorTotal = (c) => (+c.armor.rating || 0) + (+c.helmet.rating || 0) + magicSum(c, 'armor');
// Armure contre une attaque d'un type donné (tranchant, perforant, contondant)
export const armorVs = (c, type) => armorTotal(c) + (+c.armor.vs?.[type] || 0) + (+c.helmet.vs?.[type] || 0);

// Désavantages imposés par l'armure/le casque à une compétence (liste séparée par des virgules)
export function armorBanes(c, skill) {
  const n = norm(skill.name);
  const hit = (txt) => (txt || '').split(/[,;]/).map(norm).filter(Boolean).some((x) => x === n);
  return [c.armor, c.helmet].filter((a) => hit(a.banes)).map((a) => a.name || 'Armure');
}

// ----- Dés -----
export const d = (n) => 1 + Math.floor(Math.random() * n);

// Lance une expression de dés : « 2D6 », « D8+D4 », « D10+2 »
export function rollExpr(expr) {
  const parts = String(expr || '').toUpperCase().replace(/\s+/g, '').match(/[+-]?[^+-]+/g) || [];
  let total = 0; let detail = ''; let max = 0; // max : plus grand total possible (pour l'animation)
  const dice = []; let flat = 0; // chaque dé tiré { f: faces, v: valeur, neg } et la partie fixe (+2…)
  for (const p of parts) {
    const sign = p.startsWith('-') ? -1 : 1;
    const t = p.replace(/^[+-]/, '');
    const m = t.match(/^(\d*)D(\d+)$/);
    let txt = null;
    if (m) {
      const n = +(m[1] || 1); const f = +m[2];
      const rolls = Array.from({ length: n }, () => d(f));
      total += sign * rolls.reduce((a, b) => a + b, 0);
      if (sign > 0) max += n * f;
      rolls.forEach((v) => dice.push({ f, v, neg: sign < 0 }));
      txt = `${n > 1 ? n : ''}D${f} [${rolls.join(', ')}]`;
    } else if (/^\d+$/.test(t)) { total += sign * +t; flat += sign * +t; if (sign > 0) max += +t; txt = t; }
    if (txt) detail += `${detail ? (sign < 0 ? ' − ' : ' + ') : (sign < 0 ? '−' : '')}${txt}`;
  }
  return { total: Math.max(0, total), detail, max, dice, flat };
}

// Total entré à la main (vrais dés) : plus petit et plus grand totaux possibles, et les dés à leur meilleure valeur.
// null si l'expression n'est pas entièrement comprise (dégâts écrits librement) : on ne peut alors rien vérifier.
export function exprRange(expr) {
  const parts = String(expr || '').toUpperCase().replace(/\s+/g, '').match(/[+-]?[^+-]+/g) || [];
  let min = 0; let max = 0; const best = [];
  for (const p of parts) {
    const neg = p.startsWith('-');
    const m = p.replace(/^[+-]/, '').match(/^(?:(\d*)D)?(\d+)$/);
    if (!m) return null;
    const die = m[1] !== undefined; const n = die ? +(m[1] || 1) : 1; const f = +m[2];
    const lo = die ? n : f; const hi = n * f;
    min += neg ? -hi : lo; max += neg ? -lo : hi;
    if (die) for (let i = 0; i < n; i++) best.push({ f, v: neg ? 1 : f, neg });
  }
  return parts.length ? { min: Math.max(0, min), max: Math.max(0, max), best } : null;
}

// Jet de D20 sous une valeur, avec avantages (boons) et désavantages (banes) qui s'annulent
export function rollD20(target, boons = 0, banes = 0) {
  // Un D20, plus un par avantage (ou désavantage) net : on garde le plus petit (ou le plus grand)
  const net = boons - banes;
  const dice = Array.from({ length: 1 + Math.abs(net) }, () => d(20));
  const kept = net > 0 ? Math.min(...dice) : net < 0 ? Math.max(...dice) : dice[0];
  const dragon = kept === 1;
  const demon = kept === 20;
  const success = dragon || (!demon && kept <= target);
  return { dice, kept, net, dragon, demon, success, target };
}

// ----- Groupe : caisse commune et montures / véhicules -----
// capacity : encombrement transporté · people : passagers · animal : peut être harnaché ou porter des sacoches
export const CARRIER_TYPES = {
  ane: { name: 'Âne', capacity: 10, animal: true, note: 'Ne peut pas être monté.' },
  cheval: { name: 'Cheval de selle', capacity: 10, animal: true, note: 'Porte un cavalier et 10, ou deux cavaliers.' },
  destrier: { name: 'Cheval de guerre', capacity: 10, animal: true, note: 'Porte un cavalier et 10, ou deux cavaliers.' },
  char: { name: 'Charrette', capacity: 50, people: 2, pulls: 1, note: 'Tirée par un cheval ou un âne. Deux passagers.' },
  chariot: { name: 'Chariot', capacity: 100, people: 4, pulls: 2, note: 'Tiré par deux chevaux ou ânes. Quatre passagers.' },
  barque: { name: 'Barque', capacity: 50, people: 4, note: 'Quatre passagers.' },
  coffre: { name: 'Coffre', capacity: 20, note: 'Contenant (armure 5, 25 points de dégâts).' },
  autre: { name: 'Autre', capacity: 10 },
  // Personnage d'un joueur qui ne tient pas sa fiche dans l'appli : le groupe garde son matériel
  perso: { name: 'Personnage sans fiche', capacity: 7, person: true, note: 'Encombrement : FOR ÷ 2, arrondi au supérieur.' },
};
export const newCarrier = (type, name) => ({ id: uid(), type, name: name || CARRIER_TYPES[type]?.name || 'Transport', capacity: CARRIER_TYPES[type]?.capacity ?? 10, saddlebags: 0, harness: false, pulledBy: [], items: [], notes: '' });
export function newGroup() {
  const a1 = newCarrier('ane', 'Âne 1'); const a2 = newCarrier('ane', 'Âne 2');
  const cart = newCarrier('char', 'Char');
  return { money: { or: 0, argent: 0, cuivre: 0 }, log: [], carriers: [a1, a2, cart], accounts: [], notes: '', updatedAt: 0 };
}
export function upgradeGroup(g) {
  g.money ??= { or: 0, argent: 0, cuivre: 0 };
  g.log ??= [];
  g.carriers ??= [];
  g.accounts ??= [];
  g.requests ??= [];
  g.roster ??= {};
  g.gifts ??= [];
  g.carriers.forEach((k) => { k.id ||= uid(); k.items ??= []; k.pulledBy ??= []; k.saddlebags ??= 0; k.items.forEach((it) => { it.id ||= uid(); }); });
  return g;
}
// Capacité réelle : base + 2 par sacoche de selle (2 au plus, animaux seulement)
export const carrierCapacity = (k) => (+k.capacity || 0) + (CARRIER_TYPES[k.type]?.animal ? Math.min(2, +k.saddlebags || 0) * 2 : 0);
export const carrierLoad = (k) => k.items.reduce((n, it) => n + (+it.weight || 0) * (+it.qty || 1), 0);

// ----- Conseil d'amélioration (fin de séance) -----
// Prérequis d'une capacité héroïque (« Couteaux 12 », « Arme de contact (FOR) 12 », « Haches ou Épées 12 »…) :
// { test(compétence), level } ou null si la capacité n'a pas de prérequis de compétence
const RANGED = ['arcs', 'arbaletes', 'frondes'];
export function parseReq(req) {
  const m = /^(.+?)\s+(\d+)$/.exec((req || '').trim());
  if (!m) return null;
  const what = norm(m[1]); const level = +m[2];
  let test;
  if (what === 'arme') test = (s) => s.kind === 'arme';
  else if (what === 'arme de contact') test = (s) => s.kind === 'arme' && !RANGED.includes(s.id);
  else if (what === 'arme de contact (for)') test = (s) => s.kind === 'arme' && !RANGED.includes(s.id) && s.attr === 'FOR';
  else if (what === 'ecole de magie') test = (s) => s.kind === 'magie';
  else { const names = what.split(/\s*,\s*|\s+ou\s+/).filter(Boolean); test = (s) => names.includes(norm(s.name)); }
  return { test, level };
}
const CUMUL = ['robuste', 'focalise'];
const ownedHeroic = (c, h) => !CUMUL.includes(norm(h.name)) && (c.abilities || []).some((a) => norm(a.name) === norm(h.name));
const reqMet = (c, req, val = (s) => s.value) => { const r = parseReq(req); return !r || c.skills.some((s) => r.test(s) && val(s) >= r.level); };
// Capacités héroïques à la portée du personnage (prérequis remplis, pas déjà acquises sauf Robuste et Focalisé)
export const eligibleHeroic = (c) => HEROIC.filter((h) => !ownedHeroic(c, h) && reqMet(c, h.req));
// Capacités dont le prérequis serait rempli si la compétence passait à value (et ne l'est pas encore)
export function heroicUnlockedBy(c, skill, value) {
  return HEROIC.filter((h) => {
    const r = parseReq(h.req);
    if (!r || !r.test(skill) || value < r.level || ownedHeroic(c, h)) return false;
    return !reqMet(c, h.req);
  });
}
// Chance qu'un jet d'amélioration réussisse : D20 strictement au-dessus du niveau
export const advanceChance = (v) => (v >= 18 ? 0 : Math.max(0, Math.min(20, 20 - (+v || 0))) / 20);
// Note chaque compétence qu'on peut encore cocher : chance de réussite × intérêt.
// Renvoie { list: [{ s, p, score, reasons }] du meilleur au moins bon, picks : les n premières, expected : gain moyen, already }
// Voies d'évolution : le joueur les classe (c.paths : clés gardées, dans l'ordre ; les autres sont laissées de côté).
// Sans classement, seul le Métier compte, avec un petit bonus (comportement d'origine).
const PATH_SKILLS = {
  combat: (s) => s.kind === 'arme' || s.id === 'esquive',
  exploration: (s) => ['survie', 'chasse', 'vigilance', 'natation', 'equitation', 'navigation', 'acrobatie'].includes(s.id),
  social: (s) => ['persuasion', 'bluff', 'marchandage', 'representation', 'langues'].includes(s.id),
  ombre: (s) => ['discretion', 'escamotage', 'couteaux', 'fouille', 'acrobatie'].includes(s.id),
  savoir: (s) => ['mythes', 'betes', 'soins', 'langues', 'fouille', 'artisanat'].includes(s.id),
  magie: (s) => s.kind === 'magie' || s.id === 'mythes',
};
export const PATHS = [
  { key: 'metier', icon: '🧰', name: 'Métier', desc: 'les compétences de ta profession' },
  { key: 'combat', icon: '⚔️', name: 'Combat', desc: 'armes, Bagarre, Esquive' },
  { key: 'exploration', icon: '🌲', name: 'Exploration', desc: 'Survie, Chasse et pêche, Vigilance, Natation, Équitation, Navigation, Acrobatie' },
  { key: 'social', icon: '🗣️', name: 'Social', desc: 'Persuasion, Bluff, Marchandage, Représentation, Langues' },
  { key: 'ombre', icon: '🗝️', name: 'Ombre', desc: 'Discrétion, Escamotage, Couteaux, Fouille, Acrobatie' },
  { key: 'savoir', icon: '📜', name: 'Savoir', desc: 'Mythes et légendes, Connaissance des bêtes, Soins, Langues, Fouille, Artisanat' },
  { key: 'magie', icon: '✨', name: 'Magie', desc: 'écoles de magie, Mythes et légendes' },
];
export const PATH = Object.fromEntries(PATHS.map((p) => [p.key, p]));
export const PATH_BONUS = [1, 0.6, 0.3, 0.15];
const metierSkills = (c) => new Set([...(PROF[c.profession]?.skills || []), ...(c.profession === 'mage' ? SCHOOLS[c.school]?.skills || [] : [])]);
// Voies proposées au personnage (Magie seulement pour qui la pratique) et voies classées
export const pathsFor = (c) => PATHS.filter((p) => p.key !== 'magie' || isCaster(c) || (c.paths || []).includes('magie'));
export const rankedPaths = (c) => (Array.isArray(c.paths) ? c.paths : ['metier']).filter((k) => PATH[k]);
// Meilleur rang (0 = 1re voie) d'une compétence parmi les voies classées, ou -1
export function pathRank(c, s, metier = metierSkills(c)) {
  return rankedPaths(c).findIndex((k) => (k === 'metier' ? metier.has(s.id) : PATH_SKILLS[k](s)));
}
// Attribut du bonus aux dégâts d'une compétence d'arme : celui de l'arme en main de cette compétence,
// sinon celui des armes du livre (Haches, Épées… FOR ; Couteaux, Arcs… AGI ; Arbalètes : aucun)
const SKILL_DMG_ATTR = (() => {
  const n = {};
  for (const w of LIB_WEAPONS) { const m = (n[w.skill] ??= {}); m[w.bonus || ''] = (m[w.bonus || ''] || 0) + 1; }
  return Object.fromEntries(Object.entries(n).map(([k, m]) => [k, Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]]));
})();
export const damageProfile = (c) => ({ FOR: damageBonus(c.attrs.FOR), AGI: damageBonus(c.attrs.AGI) });
// Moyenne d'une expression de dés (« 2D8 », « D10+1 »)
export function avgDice(expr) {
  let t = 0; const e = String(expr || '').toUpperCase().replace(/\s/g, '');
  for (const m of e.matchAll(/([+-]?)(\d*)D(\d+)/g)) t += (m[1] === '-' ? -1 : 1) * (+m[2] || 1) * (+m[3] + 1) / 2;
  for (const m of e.replace(/[+-]?\d*D\d+/g, '').matchAll(/([+-]?\d+)/g)) t += +m[1];
  return t;
}
// Meilleure arme d'une compétence pour le personnage : ses armes en main, sinon celles du livre
// qu'il manie sans désavantage (FOR suffisante ; boucliers exclus). Dégâts moyens = dés de l'arme + bonus aux dégâts.
export function weaponDamage(c, s) {
  const str = +c.attrs.FOR || 0;
  const rate = (w, held) => {
    const attr = w.bonus || ''; const bonus = attr ? damageBonus(c.attrs[attr]) : '';
    const req = +(held ? w.strReq : w.str) || 0;
    const weak = req > str; // FOR trop faible : désavantage (arme inutilisable sous la moitié)
    const avg = (avgDice(w.damage) + (bonus ? avgDice(bonus) : 0)) * (req && str < req / 2 ? 0 : weak ? 0.6 : 1);
    return { name: w.name, damage: w.damage, attr, bonus, avg, weak, held };
  };
  // Arme en main sans dégâts saisis : on se rabat sur le livre
  const held = (c.weapons || []).filter((w) => w.skill === s.id && !w.broken && avgDice(w.damage) > 0).map((w) => rate(w, true));
  const lib = LIB_WEAPONS.filter((w) => w.skill === s.id && !/bouclier/i.test(w.name) && (+w.str || 0) <= str).map((w) => rate(w, false));
  const best = (l) => l.sort((a, b) => b.avg - a.avg)[0] || null;
  return best(held) || best(lib) || { name: '', damage: '', attr: SKILL_DMG_ATTR[s.id] || '', bonus: '', avg: 0, weak: false, held: false };
}
export function advanceAdvice(c, n = 0) {
  const use = c.sessionUse || {};
  const dmg = Object.fromEntries(c.skills.filter((s) => s.kind === 'arme').map((s) => [s.id, weaponDamage(c, s)]));
  const dmgRef = Math.max(0, ...Object.values(dmg).map((d) => d.avg));
  const metier = metierSkills(c);
  const custom = Array.isArray(c.paths); const ranked = rankedPaths(c);
  const pathBonus = (r) => (r < 0 ? 0 : custom ? PATH_BONUS[Math.min(r, PATH_BONUS.length - 1)] : 0.3);
  const list = c.skills.filter((s) => !s.mark && s.value < 18 && !(s.kind === 'magie' && !knowsMagic(s))).map((s) => {
    const p = advanceChance(s.value);
    const reasons = []; let bonus = 0; let weak = 0;
    const u = +use[s.id] || 0;
    const rank = pathRank(c, s, metier);
    if (u) { bonus += Math.min(1.2, 0.4 * u); reasons.push(`lancée ${u}× cette séance`); }
    const opens = heroicUnlockedBy(c, s, s.value + 1);
    if (opens.length) {
      // Avec des voies classées, le seuil pèse selon la voie des capacités ouvertes (combat ou voie de la compétence)
      let f = 1;
      if (custom) {
        const ci = ranked.indexOf('combat');
        const rk = opens.map((h) => (h.combat && ci >= 0 ? (rank < 0 ? ci : Math.min(ci, rank)) : rank)).filter((r) => r >= 0);
        f = rk.length ? [1, 0.8, 0.6, 0.5][Math.min(Math.min(...rk), 3)] : 0.3;
      }
      bonus += 1.5 * f; reasons.push(`→ ${s.value + 1} : ouvre ${opens.slice(0, 2).map((h) => h.name).join(', ')}${opens.length > 2 ? '…' : ''}`);
    }
    if (s.value === 17) { bonus += 1; reasons.push('→ 18 : nouvelle capacité héroïque'); }
    if (s.kind === 'arme' && (c.weapons || []).some((w) => w.skill === s.id)) { bonus += 0.5; reasons.push('arme en main'); }
    if (s.kind === 'magie') { bonus += 0.5; reasons.push('école connue'); }
    // Compétence jamais pratiquée (ni entraînée, ni lancée, ni arme en main) : ses bonus restent faibles,
    // sinon la voie Combat ou le bonus aux dégâts proposeraient toutes les armes du livre
    const held = s.kind === 'arme' && (c.weapons || []).some((w) => w.skill === s.id);
    const practiced = s.trained || u || s.goal || held;
    // Armes : on en favorise une ou deux. Seules comptent celles en main, lancées pendant la séance ou marquées ★ ;
    // les autres n'ont ni bonus de voie ni bonus de dégâts (même entraînées : un guerrier en a six au départ)
    const offWeapon = s.kind === 'arme' && !(held || u || s.goal);
    // Dégâts : dégâts moyens de la meilleure arme de la compétence (dés + bonus aux dégâts) comparés à la meilleure
    // arme du personnage, toutes compétences confondues. Les plus fortes valent plus, les plus faibles moins.
    let factor = 1;
    if (s.kind === 'arme' && dmgRef > 0 && !offWeapon) {
      const d = dmg[s.id]; const r = d.avg / dmgRef;
      factor = 0.6 + 0.4 * r;
      if (r >= 0.95) { if (practiced) bonus += 0.3; else weak += 0.3; }
      if (d.name) reasons.push(`dégâts ≈ ${String(Math.round(d.avg * 10) / 10).replace('.', ',')} (${d.held ? 'en main : ' : ''}${d.name}, ${d.damage}${d.bonus ? ` +${d.bonus} ${d.attr}` : ''}${d.weak ? ', FOR trop faible' : ''})${r >= 0.95 ? ' : tes meilleurs' : r < 0.75 ? ' : faibles' : ''}`);
    }
    if (offWeapon) { reasons.push('arme ni en main, ni utilisée : ★ pour la favoriser'); } else if (rank >= 0) {
      if (custom && !practiced) weak += pathBonus(rank) * 0.5; else bonus += pathBonus(rank);
      const pth = PATH[ranked[rank]];
      reasons.push(custom ? `${pth.icon} ${pth.name.toLowerCase()}${ranked.length > 1 ? ` (voie n° ${rank + 1})` : ''}${practiced ? '' : ', jamais pratiquée'}` : 'métier');
    }
    if (s.goal) { bonus += 1; reasons.unshift('☆ objectif'); }
    // Un intérêt réel fait passer au-dessus de 1 ; une compétence de la voie jamais pratiquée reste dans le bas (0,5 + un peu)
    const weight = (bonus ? 1 + bonus + weak : 0.5 + weak) * factor;
    return { s, p, score: p * weight, reasons };
  }).sort((a, b) => b.score - a.score || b.p - a.p || a.s.name.localeCompare(b.s.name, 'fr'));
  const picks = list.slice(0, Math.max(0, n));
  return { list, picks, expected: picks.reduce((t, x) => t + x.p, 0), already: c.skills.filter((s) => s.mark) };
}
