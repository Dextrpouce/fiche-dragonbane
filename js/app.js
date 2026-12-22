import * as R from './rules.js';
import { store } from './store.js';
import * as cloud from './cloud.js';
import * as snd from './sound.js';
import * as D3 from './dice3d.js';
import * as TR from './trophies.js';
import * as SK from './sketch.js';
import * as media from './media.js';
import { applyJournalOp } from './journal-ops.js';
import * as L from './library.js';
import * as CD from './creation-data.js';
import * as MAP from './mapstore.js';
import { MANUAL } from './manual.js';
import { RULES } from './combat-rules.js';
import { group, ACCOUNT_KINDS, fortune } from './group.js';
import { sheetHTML, fitSheet } from './printsheet.js';

// ================= Utilitaires =================
const $app = document.getElementById('app');
const dlg = document.getElementById('dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
// Personnage affiché : le tien, ou celui d'un joueur absent que tu joues (ui.guest, voir « Personnages prêtés »)
let mjStubObj = null;
// Le personnage affiché (le mien, pas un prêté ni la fiche du MJ) rejoint un groupe
function linkChar(gid) {
  const c = C();
  if (!gid || !c || c.stub || ui.guest || ui.mjView) return;
  c.groupId = gid; c.updatedAt = Date.now(); store.save();
}
function setMjActive(on) { ui.mjActive = !!on; localStorage.setItem('dragonbane.mjActive', on ? '1' : '0'); }
// MJ sans personnage à lui : une fiche vide en mémoire (jamais enregistrée), pour que l'appli fonctionne
const mjStub = () => { mjStubObj ||= Object.assign(R.upgradeCharacter(R.newCharacter({ name: 'Meneur de jeu' })), { id: '__mj', stub: true }); mjStubObj.name = isMJ() ? 'Meneur de jeu' : 'Sans personnage'; return mjStubObj; };
// ui.mjActive : dans le groupe affiché sans personnage (MJ, ou ancien MJ qui y reste membre)
const C = () => ui.mjView || ui.guest || (ui.mjActive && group.shared ? mjStub() : null) || store.current() || (isMJ() ? mjStub() : null);
const num = (v) => (v === '' || v == null || isNaN(+v) ? 0 : +v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const fmtDate = (t) => new Date(t).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' });

const ICONS = {
  print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  charrette: '<path d="M2 7.5h13v5H2z"/><path d="M2 10h13"/><path d="M15 11.5l7-2.5"/><circle cx="8.5" cy="16.5" r="4"/><circle cx="8.5" cy="16.5" r="1"/><path d="M8.5 12.5v3M8.5 17.5v3M4.5 16.5h3M9.5 16.5h3"/>',
  chariot: '<path d="M4 12V8.5C4 6 6 4.5 8 4.5h5c2 0 4 1.5 4 4V12"/><path d="M8.5 4.5V12M12.5 4.5V12"/><path d="M2.5 12h16v3h-16z"/><path d="M18.5 13.5l3.5-1"/><circle cx="6.5" cy="18.3" r="2.7"/><circle cx="15" cy="18.3" r="2.7"/><path d="M6.5 15.6v5.4M3.8 18.3h5.4M15 15.6v5.4M12.3 18.3h5.4"/>',
  coffre: '<path d="M3 10h18v10H3z"/><path d="M3 10V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2"/><path d="M7 4.3V20M17 4.3V20"/><path d="M10.5 9h3v4h-3z"/>',
  barque: '<path d="M2 12.5h20c-1.2 3-3.5 5-6 5H8c-2.5 0-4.8-2-6-5z"/><path d="M5 5l11 15"/><path d="M15.5 17.5l2 3.2"/><path d="M7 12.5v-1.5h10v1.5"/>',
  monture: '<path d="M8.5 21v-5.5c0-3.5 1-5.5 2.5-7L9.5 3l3 3.5L13.5 2.5l1.5 5.5c2.5 1.5 4.5 4 5 6.5l-1.5 2-2.5-.7-2 1.7V21"/><path d="M11 8.5c-1.5 1.5-2.5 3.5-2.5 5"/><circle cx="15.3" cy="11" r=".8" fill="currentColor"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>',
  sheet: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7M9 9h3"/>',
  sword: '<path d="M20 4l-.6 3.4L10 16.8 7.2 14 16.6 4.6z"/><path d="M5.2 12.4l6.4 6.4"/><path d="M8.4 15.6 4.2 19.8"/><circle cx="3.6" cy="20.4" r=".9"/>',
  wand: '<path d="M4 20L15 9"/><path d="M17 3v3M15.5 4.5h3M20 8v2M19 9h2M13 4v1.5M12.2 4.8h1.6"/>',
  bag: '<path d="M9 7.5h6"/><path d="M9.2 7.5C5.5 9.5 4 12.6 4 15.5 4 19 6.8 21 12 21s8-2 8-5.5c0-2.9-1.5-6-5.2-8"/><path d="M9.2 7.5 7.5 3.8c1.6.7 3 .9 4.5.9s2.9-.2 4.5-.9l-1.7 3.7"/><circle cx="12" cy="14.5" r="2.2"/>',
  up: '<path d="M12 3l7 7h-4v6H9v-6H5z"/><path d="M8 21h8"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  google: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 12H12.5"/>',
  dots: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  quill: '<path d="M20 3C11 4 6 10 5 19"/><path d="M20 3c-1 6-5 10-11 11"/><path d="M4 21l2-3"/>',
  eraser: '<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8z"/><path d="M9 11l5 5"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4"/><path d="M12 7.5V12l3 2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 16h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  userPlus: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>',
  crownPlus: '<path d="M2 10l3.6 3.2L9 8l3.4 5.2L16 10l-1.6 10H3.6z"/><path d="M19.5 2.5v6M16.5 5.5h6"/>',
  logout: '<path d="M14 4H6v16h8"/><path d="M11 12h10M17.5 8.5 21 12l-3.5 3.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  d20: '<path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4z"/><path d="M12 2.5 7.6 15.2h8.8zM3.5 7.4l4.1 7.8M20.5 7.4l-4.1 7.8M7.6 15.2 12 21.5l4.4-6.3M3.5 16.6l4.1-1.4M20.5 16.6l-4.1-1.4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 7.9-8 9-4.6-1.1-8-4.5-8-9V6z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6.2 0-3.9 3.4-5.6 3.7-9.8 2.3 1.4 3.6 3.5 3.8 5.6.9-.8 1.5-2 1.6-3.3 2.4 2 3.9 4.7 3.9 7.5 0 3.6-2.5 6.2-6.5 6.2z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  library: '<path d="M4 4h3v16H4zM9 4h3v16H9z"/><path d="M14.5 5.2l2.9-.8 3.6 14.6-2.9.7z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1-1.6 2.5-1.6s2.5.7 2.5 1.6c0 2.2-5 1-5 3.2 0 1 1.1 1.6 2.5 1.6s2.5-.6 2.5-1.6"/>',
};
Object.assign(ICONS, {
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  copy: '<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>',
  send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 21v-5h-5"/>',
  login: '<path d="M10 4h8v16h-8"/><path d="M3 12h11M10.5 8.5 14 12l-3.5 3.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  flask: '<path d="M9.5 3h5M10.5 3v5.5L5 18.5A1.8 1.8 0 0 0 6.6 21h10.8a1.8 1.8 0 0 0 1.6-2.5L13.5 8.5V3"/><path d="M7.5 15h9"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6L20.5 8H6.7"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  image: '<path d="M3.5 5h17v14h-17z"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-9 8"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  lock: '<path d="M5 11h14v10H5z"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><path d="M12 15v2.5"/>',
  mask: '<path d="M3 6c3 1.2 6 1.2 9 0s6-1.2 9 0c0 7-3.5 12-9 12S3 13 3 6z"/><path d="M7 10.5c.8-.7 2.2-.7 3 0M14 10.5c.8-.7 2.2-.7 3 0M9 14.5c1.8 1.2 4.2 1.2 6 0"/>',
  map: '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5V18M15 6v14.5"/>',
  burst: '<path d="M12 2.5l2 5.5 5.5-2-2.5 5 4.5 3-5.5 1 1 5.5-5-3.5-5 3.5 1-5.5-5.5-1L7 11 4.5 6l5.5 2z"/>',
  chart: '<path d="M4 20h16"/><path d="M6.5 20v-6h3v6M10.5 20V8h3v12M14.5 20v-9h3v9"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 14v3M8.5 21h7l-1-4h-5z"/>',
  thumbUp: '<path d="M7 10.5V20H4v-9.5z"/><path d="M7 10.5l4-7.5c1.4 0 2.3 1.1 2 2.5L12.3 9H19a1.8 1.8 0 0 1 1.8 2.1l-1.3 7.2A2 2 0 0 1 17.5 20H7"/>',
  thumbDown: '<path d="M7 13.5V4H4v9.5z"/><path d="M7 13.5l4 7.5c1.4 0 2.3-1.1 2-2.5L12.3 15H19a1.8 1.8 0 0 0 1.8-2.1l-1.3-7.2A2 2 0 0 0 17.5 4H7"/>',
  hammer: '<path d="M13 7.5 4 16.5a2 2 0 0 0 2.8 2.8l9-9"/><path d="M11 5.5l3.5-3 7 7-3 3.5z"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  helmet: '<path d="M4 15a8 8 0 0 1 16 0v3H4z"/><path d="M12 7v8M8.5 18v2.5M15.5 18v2.5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.2-.5-1.4.4-2.8 1.9-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
  hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
});
// Emojis des boutons remplacés par l'icône dessinée équivalente (les autres emojis restent tels quels)
const EMOJI_ICONS = {
  '👑': 'crown', '🗡': 'sword', '⚔': 'sword', '↪': 'login', '🎲': 'd20', '🔒': 'lock', '🎭': 'mask', '🗺': 'map',
  '📍': 'pin', '📌': 'pin', '✕': 'x', '✗': 'x', '✓': 'check', '💥': 'burst', '📊': 'chart', '🏆': 'trophy', '📨': 'send',
  '👍': 'thumbUp', '👎': 'thumbDown', '🎒': 'bag', '🔨': 'hammer', '🛡': 'shield', '📦': 'box', '🪖': 'helmet', '🎨': 'palette',
  '✦': 'star', '✨': 'wand', '⏳': 'hourglass',
};
const EMOJI_HEAD = new RegExp(`^\\s*(${Object.keys(EMOJI_ICONS).join('|')})\\uFE0F?\\s*`, 'u');
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Une icône pour chaque bouton : un bouton .btn dont le libellé n'a ni pictogramme ni emoji reçoit celle de son libellé
// (même libellé, même icône partout). Règles dans l'ordre : la première qui correspond au début du libellé l'emporte.
const BTN_ICONS = [
  [/^(annuler|fermer|plus tard)/, 'x'],
  [/^(retour|précédent)/, 'back'],
  [/^suivant/, 'next'],
  [/^(se connecter|rejoindre|entrer)/, 'login'],
  [/^(se déconnecter|quitter|ne plus)/, 'logout'],
  [/^synchroniser/, 'cloud'],
  [/^(relancer|recommencer|remettre|nouveau code|par défaut|automatique)/, 'refresh'],
  [/^(enregistrer|valider|appliquer|terminer|vendu|commencer|choisir|ok\b)/, 'check'],
  [/^(supprimer|effacer)/, 'trash'],
  [/^(ajouter|recette|nouveau|nouvelle|créer)/, 'plus'],
  [/^(dépense|retirer)/, 'minus'],
  [/^(acheter|récupérer)/, 'cart'],
  [/^(payer|verser|vendre|rendre|utiliser)/, 'coin'],
  [/^copier/, 'copy'],
  [/^(envoyer|renvoyer)/, 'send'],
  [/^changer l.image/, 'image'],
  [/^cadrer/, 'expand'],
  [/^changer de tenue/, 'shield'],
  [/^(mode libre|modifier|changer)/, 'edit'],
  [/^(lancer|essayer|dégâts|jet)/, 'd20'],
  [/^se reposer/, 'moon'],
  [/^boire/, 'flask'],
  [/^placer/, 'pin'],
  [/^afficher plus/, 'chevron'],
  [/^(configuration|priorités)/, 'gear'],
  [/^prêter/, 'users'],
  [/^jouer/, 'd20'],
  [/^(\d+ )?pvol/, 'bolt'],
  [/^questions/, 'help'],
];
// Le libellé commence ou finit déjà par un pictogramme (emoji, flèche, ✓ ✗ ✦…)
const HAS_GLYPH = /^[\p{Extended_Pictographic}\p{So}\u2190-\u21ff\u2700-\u27bf]|[\p{Extended_Pictographic}\u2190-\u21ff]$/u;
const BTN_SEL = 'button, .btn';
function iconizeButtons(root) {
  const list = root.matches?.(BTN_SEL) ? [root] : [...(root.querySelectorAll?.(BTN_SEL) || [])];
  list.forEach((b) => {
    if (b.querySelector('svg, .crest, img') || b.dataset.noIcon != null) return;
    const head = [...b.childNodes].find((n) => n.nodeType !== 3 || n.textContent.trim());
    const emo = head?.nodeType === 3 && head.textContent.match(EMOJI_HEAD);
    if (emo) { // emoji en tête du libellé → icône
      head.textContent = head.textContent.slice(emo[0].length);
      if (head.textContent && !head.textContent.startsWith(' ')) head.textContent = ` ${head.textContent}`;
      head.before(document.createRange().createContextualFragment(icon(EMOJI_ICONS[emo[1]])));
      return;
    }
    if (!b.matches('.btn')) return;
    const text = (head?.nodeType === 3 ? head.textContent : b.textContent).trim();
    if (!text || HAS_GLYPH.test(text)) return;
    const rule = BTN_ICONS.find(([re]) => re.test(text.toLowerCase()));
    if (rule) b.insertAdjacentHTML('afterbegin', icon(rule[1]));
  });
}
new MutationObserver((muts) => muts.forEach((m) => {
  if (m.target.matches?.(BTN_SEL)) iconizeButtons(m.target); // libellé d'un bouton réécrit
  else m.addedNodes.forEach((n) => n.nodeType === 1 && iconizeButtons(n));
}))
  .observe(document.body, { childList: true, subtree: true });

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

function commit(rerender = true) {
  C().updatedAt = Date.now();
  if (ui.mjView || C().stub) return void (rerender && render()); // fiche vue par le MJ ou MJ sans personnage : rien à enregistrer
  hold(TR.check(C())); flushTrophies(); // trophées liés à l'état de la fiche (bourse, compétence à 18…)
  if (ui.guest) pushGuest(); else { store.save(); pushLent(C()); pushMJ(C()); pushPlay(C()); pushStats(C()); }
  if (rerender) render();
}

// ================= État de l'interface =================
const ui = {
  tab: localStorage.getItem('dragonbane.tab') || 'fiche',
  // Mode MJ choisi dans la bannière (partie où je suis MJ), retenu d'un lancement à l'autre
  mjActive: localStorage.getItem('dragonbane.mjActive') === '1',
  // Mode de la fiche : 'normal' (toucher = jet), 'prog' (coches et amélioration), 'libre' (saisie)
  mode: 'normal',
  skillFilter: localStorage.getItem('dragonbane.skillFilter') || 'all',
};
const isFree = () => ui.mode === 'libre';
const isProg = () => ui.mode === 'prog';
const MODES = {
  normal: { label: 'Jeu', icon: 'd20', desc: 'Pour jouer : toucher un attribut ou une compétence lance le D20. Un Dragon (1) ou un Démon (20) coche automatiquement la compétence.' },
  prog: { label: 'Progression', icon: 'star', desc: 'Fin de séance : coche les compétences à améliorer, puis lance les jets d’amélioration (D20 au-dessus du niveau = +1).' },
  libre: { label: 'Libre', icon: 'edit', desc: 'Créer ou corriger un personnage : attributs, compétences et capacités se modifient directement.' },
};

const TABS = [
  ['fiche', 'Fiche', 'sheet'], ['combat', 'Combat', 'sword'], ['magie', 'Magie', 'wand'], ['sac', 'Sac', 'bag'],
  ['prog', 'Progrès', 'up'], ['carnet', 'Carnet', 'book'], ['journal', 'Journal', 'quill'], ['groupe', 'Groupe', 'users'], ['biblio', 'Biblio', 'library'],
];

// ================= Champs de formulaire =================
const F = {
  text: (name, label, val, cls = '', attrs = '') => `<div class="field ${cls}"><label>${label}</label><input name="${name}" value="${esc(val)}" ${attrs}></div>`,
  num: (name, label, val, cls = '', attrs = '') => `<div class="field ${cls}"><label>${label}</label><input type="number" inputmode="numeric" name="${name}" value="${esc(val)}" ${attrs}></div>`,
  area: (name, label, val, cls = 'full') => `<div class="field ${cls}"><label>${label}</label><textarea name="${name}">${esc(val)}</textarea></div>`,
  select: (name, label, val, opts, cls = '', attrs = '') => `<div class="field ${cls}"><label>${label}</label><select name="${name}" ${attrs}>${opts.map((o) => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('')}</select></div>`,
  check: (name, label, on, cls = '') => `<label class="check ${cls}"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span>${label}</span></label>`,
};

// Options [valeur, libellé] triées par ordre alphabétique (accents et majuscules ignorés ; les emojis de tête aussi)
const azKey = (o) => String(Array.isArray(o) ? o[1] : o).replace(/^[^\p{L}\p{N}]+/u, '');
const az = (opts) => [...opts].sort((a, b) => azKey(a).localeCompare(azKey(b), 'fr', { sensitivity: 'base', numeric: true }));

// Champ lié directement au personnage (enregistré à la frappe)
const bind = (path, val, type = 'text', attrs = '') => type === 'area'
  ? `<textarea data-bind="${path}" ${attrs}>${esc(val)}</textarea>`
  : `<input data-bind="${path}" ${type === 'number' ? 'type="number" inputmode="numeric" data-num' : ''} value="${esc(val)}" ${attrs}>`;

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
  o[keys.at(-1)] = value;
}
function getPath(obj, path) { return path.split('.').reduce((o, k) => o?.[k], obj); }

// ================= Dialogues =================
function openDialog({ title, body, actions = [], onOpen, cls = '' }) {
  dlg.onclick = null;
  dlg.innerHTML = `<form class="card ${cls}" autocomplete="off"><h2>${esc(title)}</h2><div class="dlg-body">${body}</div><div class="dlg-actions">${actions.map((a, i) => a === 'spacer'
    ? '<span class="spacer"></span>'
    : `<button type="${a.primary ? 'submit' : 'button'}" class="btn ${a.cls || ''}" data-i="${i}">${a.label}</button>`).join('')}</div></form>`;
  const form = dlg.querySelector('form');
  const run = (a) => { const r = a.onClick ? a.onClick(form) : undefined; if (r !== false) dlg.close(); };
  dlg.querySelectorAll('.dlg-actions button').forEach((b) => {
    if (b.type === 'button') b.onclick = () => run(actions[b.dataset.i]);
  });
  form.onsubmit = (e) => { e.preventDefault(); const a = actions.find((x) => x.primary); if (a) run(a); };
  if (!dlg.open) dlg.showModal();
  onOpen?.(form);
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
// Sections repliables qui gardent leur état (comptes, classement…) : <details data-keep="clé localStorage">
document.addEventListener('toggle', (e) => { const k = e.target?.dataset?.keep; if (k) localStorage.setItem(k, e.target.open ? '1' : '0'); }, true);
const cancel = { label: 'Annuler', cls: 'ghost' };
const closeBtn = { label: 'Fermer', cls: 'ghost' };

// ----- Connexion : compte Google ou e-mail + mot de passe (comme INS/MV ; utile sur iPad ou sans compte Google) -----
const authErr = (e) => ({
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect',
  'auth/user-not-found': 'Aucun compte avec cet e-mail',
  'auth/invalid-email': 'Adresse e-mail invalide',
  'auth/missing-email': 'Saisis ton e-mail',
  'auth/missing-password': 'Mot de passe manquant',
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail : connecte-toi',
  'auth/weak-password': 'Mot de passe trop court (6 caractères minimum)',
  'auth/too-many-requests': 'Trop d’essais : réessaie dans quelques minutes',
  'auth/network-request-failed': 'Pas de connexion internet',
  'auth/operation-not-allowed': 'Connexion par e-mail non activée dans Firebase (voir README)',
  'auth/popup-blocked': 'Fenêtre Google bloquée par le navigateur',
  'auth/popup-closed-by-user': 'Fenêtre Google fermée',
  'auth/unauthorized-domain': 'Domaine non autorisé dans Firebase (voir README)',
}[e?.code] || e?.message || 'Erreur de connexion');

function loginDialog() {
  return new Promise((resolve, reject) => {
    let mode = 'login'; let done = false;
    const st = { email: '', pw: '', pw2: '' };
    const draw = (msg = '', info = '') => {
      const isNew = mode === 'new';
      openDialog({
        title: isNew ? 'Créer un compte' : 'Connexion',
        cls: 'login',
        body: `<p class="small muted">Le compte sauvegarde tes personnages et ton groupe en ligne, pour les retrouver sur tous tes appareils et partager le groupe. C’est le même compte que pour le Grimoire et INS/MV.</p>
          ${isNew ? '' : `<button type="button" class="btn full google" data-lg="google">${icon('google')} Continuer avec Google</button>
          <p class="small muted center or">ou avec ton e-mail (iCloud, Gmail, Outlook…)</p>`}
          <div class="fields">
            ${F.text('email', 'E-mail', st.email, 'full', 'type="email" autocomplete="email" autocapitalize="off" spellcheck="false"')}
            ${F.text('pw', `Mot de passe${isNew ? ' (6 caractères minimum)' : ''}`, st.pw, 'full', `type="password" autocomplete="${isNew ? 'new-password' : 'current-password'}"`)}
            ${isNew ? F.text('pw2', 'Confirme le mot de passe', st.pw2, 'full', 'type="password" autocomplete="new-password"') : ''}
          </div>
          ${msg ? `<p class="small bad">${esc(msg)}</p>` : ''}${info ? `<p class="small good">${esc(info)}</p>` : ''}
          <p class="small center">${isNew
            ? '<a href="#" data-lg="mode">J’ai déjà un compte</a>'
            : '<a href="#" data-lg="mode">Créer un compte</a> · <a href="#" data-lg="reset">Mot de passe oublié</a>'}</p>`,
        actions: [cancel, { label: isNew ? 'Créer le compte' : 'Se connecter', primary: true, onClick: (f) => { submit(f); return false; } }],
        onOpen: (f) => {
          const keep = () => { st.email = f.email.value; st.pw = f.pw.value; if (f.pw2) st.pw2 = f.pw2.value; };
          const busy = (on) => f.querySelectorAll('button, input').forEach((el) => { el.disabled = on; });
          const run = async (fn) => {
            keep(); busy(true);
            try { await fn(); done = true; dlg.close(); resolve(); } catch (e) { busy(false); draw(authErr(e)); }
          };
          submit = () => {
            keep();
            if (isNew && st.pw !== st.pw2) return draw('Les deux mots de passe ne sont pas identiques');
            run(() => (isNew ? cloud.signUpEmail(st.email, st.pw) : cloud.signInEmail(st.email, st.pw)));
          };
          f.querySelector('[data-lg="google"]')?.addEventListener('click', () => run(() => cloud.signInGoogle()));
          f.querySelector('[data-lg="mode"]').onclick = (e) => { e.preventDefault(); keep(); mode = isNew ? 'login' : 'new'; draw(); };
          const reset = f.querySelector('[data-lg="reset"]');
          if (reset) reset.onclick = async (e) => {
            e.preventDefault(); keep();
            if (!st.email.trim()) return draw('Saisis d’abord ton e-mail');
            try { await cloud.resetPassword(st.email); draw('', 'E-mail de réinitialisation envoyé (regarde aussi dans les spams).'); } catch (err) { draw(authErr(err)); }
          };
          setTimeout(() => (st.email ? f.pw : f.email).focus(), 50);
        },
      });
    };
    let submit = () => {};
    // Fermer la fenêtre sans s'être connecté = connexion annulée
    const onClose = () => { dlg.removeEventListener('close', onClose); if (!done) reject(Object.assign(new Error('Connexion annulée'), { code: 'auth/popup-closed-by-user' })); };
    draw();
    dlg.addEventListener('close', onClose);
  });
}
cloud.setLoginUI(loginDialog);

function confirmDialog(title, text, okLabel, onOk) {
  openDialog({ title, body: `<p>${text}</p>`, actions: [cancel, { label: okLabel, primary: true, onClick: onOk }] });
}

// PV perdus (et chute à 0 PV) : pour les titres « le plus blessé » et « le plus à terre »
function noteHurt(c, before) {
  const lost = before - c.hp.cur;
  if (lost > 0 && !ui.mjView) hold(TR.note(c, 'hurt', { lost, down: before > 0 && c.hp.cur <= 0 }));
}

// Jet de mort : un Dragon compte deux réussites, un Démon deux échecs ; trois réussites rendent h PV (D6)
function deathApply(c, r, h) {
  const n = r.dragon || r.demon ? 2 : 1;
  if (r.success) c.death.succ = Math.min(3, c.death.succ + n); else c.death.fail = Math.min(3, c.death.fail + n);
  if (c.death.succ >= 3 && c.death.fail < 3) {
    if (!ui.mjView) hold(TR.note(c, 'revived'));
    c.hp.cur = Math.min(R.maxHP(c), h);
    c.death = { succ: 0, fail: 0 };
    return `<b>Trois réussites : tu récupères ${h} PV (D6).</b>`;
  }
  return c.death.fail >= 3 ? '<b class="bad">Trois échecs : ton personnage meurt.</b>' : `Réussites ${c.death.succ}/3 · Échecs ${c.death.fail}/3`;
}

// ================= Journal =================
function logEntry(c, label, undo = null) {
  c.log.unshift({ id: R.uid(), date: Date.now(), label, undo });
  c.log = c.log.slice(0, 200);
}

// ================= Rendu =================
let welcomeOpened = false;
function syncButton() {
  const st = store.status;
  return `<button id="syncBtn" class="icon-btn sync-${st.state}" data-act="syncNow" title="${esc(st.message)}" aria-label="Synchronisation">${icon('cloud')}<span class="sync-dot"></span></button>`;
}

function renderWelcome() {
  $app.innerHTML = `<div class="shell">
    <header class="topbar">
      <div class="who"><span class="crest">?</span><span class="who-txt"><div class="who-name">Aucun personnage</div><div class="who-sub">Crée ton premier aventurier</div></span></div>
      <button class="icon-btn" data-act="manual" aria-label="Manuel d’utilisation">${icon('help')}</button>
      ${syncButton()}
      <button class="icon-btn" data-act="menu" aria-label="Menu">${icon('dots')}</button>
    </header>
    <main><section class="card welcome">
      <div class="welcome-art">${icon('d20')}</div>
      <h2>Bienvenue, aventurier</h2>
      <p>Commence par créer ton personnage : peuple, profession, âge, attributs et compétences entraînées.</p>
      <button class="btn block" data-act="newCharacter">${icon('plus')} Créer un personnage</button>
      <button class="btn ghost block mj-entry" data-act="mjJoin">👑 Je suis le meneur de jeu</button>
      <p class="small muted" style="margin:14px 0 0">Tu as déjà un personnage sur un autre appareil ? Touche le <b>nuage</b> pour te connecter : il reviendra tout seul. Tu as un fichier ? Menu <b>⋮</b> › Importer.</p>
    </section></main>
  </div>`;
  // Création proposée d'office… sauf sur un appareil relié à un groupe (sans doute le MJ, reconnu dès la connexion)
  if (!welcomeOpened && !dlg.open && !group.shared) { welcomeOpened = true; setTimeout(() => { if (!C() && !dlg.open) A.newCharacter(); }, 300); }
}

function render() {
  const c = C();
  if (!c) { renderWelcome(); return; }
  store.list().forEach((ch) => ch.portrait && rosterThumb(ch)); // miniatures prêtes avant d'ouvrir une liste (les fenêtres ne se redessinent pas)
  if (ui.tab === 'magie' && !R.isCaster(c)) ui.tab = 'fiche';
  if ((ui.guest || ui.mjView) && ui.mode !== 'normal') ui.mode = 'normal'; // personnage prêté ou vu par le MJ : ni mode libre ni progression
  if (ui.tab === 'mj' && !isMJ()) ui.tab = 'fiche';
  if (c.stub && !['mj', 'journal', 'groupe', 'biblio'].includes(ui.tab)) ui.tab = isMJ() ? 'mj' : 'groupe';
  watchLent(); mjSync(); playSync(); mjWatch(); statsWatch();
  const y = window.scrollY;
  const marked = c.skills.filter((s) => s.mark).length;
  $app.innerHTML = `<div class="shell mode-${ui.mode}">
    ${topbar(c)}
    ${ui.mjView ? `<div class="banner guest-banner mj-banner">👑<span>Fiche de <b>${esc(ui.mjView.name)}</b> (${esc(ui.mjViewPlayer || 'joueur')}) — lecture seule : rien n’est enregistré.</span><button class="btn small ghost-dark" data-act="mjClose">Retour au MJ</button></div>` : ''}
    ${ui.guest ? `<div class="banner guest-banner">🎭<span>Tu joues <b>${esc(ui.guest.name)}</b> à la place de ${esc(ui.guestOwner || 'son joueur')} — mode Jeu uniquement, tout est enregistré sur sa fiche.</span><button class="btn small ghost-dark" data-act="guestEnd">Rendre</button></div>` : ''}
    ${isFree() ? `<div class="banner free-banner">${icon('edit')}<span><b>Mode libre</b> — touche une valeur pour la changer, sans jet ni contrainte.</span><button class="btn small ghost-dark" data-act="setMode" data-m="normal">Terminer</button></div>` : ''}
    ${isProg() ? `<div class="banner prog-banner">${icon('star')}<span><b>Progression</b> — ${marked} compétence${marked > 1 ? 's' : ''} cochée${marked > 1 ? 's' : ''}${c.pendingMarks ? `, <b>${c.pendingMarks}</b> coche${c.pendingMarks > 1 ? 's' : ''} de fin de séance à placer` : ''}${marked ? ` (en moyenne <b>${c.skills.filter((s) => s.mark).reduce((t, s) => t + R.advanceChance(s.value), 0).toLocaleString('fr', { maximumFractionDigits: 1 })}</b> améliorée${marked > 1 ? 's' : ''})` : ''}. ${c.pendingMarks ? 'Touche une compétence pour la cocher.' : 'Plus de coche en réserve.'}</span>
      ${c.pendingMarks && !ui.guest ? `<button class="btn small ghost-dark" data-act="advice">${icon('star')} Conseil</button>` : ''}
      <button class="btn small gold" data-act="advanceRolls" ${marked ? '' : 'disabled'}>${icon('d20')} Jets d’amélioration</button></div>` : ''}
    <main>${VIEWS[ui.tab](c)}</main>
    <nav class="tabs">${[...(c.stub ? [] : TABS), ...(isMJ() && !ui.mjView ? [['mj', 'MJ', 'crown']] : []), ...(c.stub ? TABS.filter(([k]) => ['journal', 'groupe', 'biblio'].includes(k)) : [])].filter(([k]) => k !== 'magie' || R.isCaster(c)).map(([k, l, i]) => `<button class="${ui.tab === k ? 'active' : ''}" data-act="tab" data-tab="${k}">${icon(i)}<span>${l}</span></button>`).join('')}</nav>
  </div>`;
  window.scrollTo(0, y);
  if (ui.tab === 'biblio' && ui.libSearch) filterLib();
  if (ui.tab === 'journal') { afterJournal(); if (ui.jSearch) filterJournal(); } else { sketchCtl = null; stopSketchWatch(); }
  presWatch(); presShow();
  rotWatch(); // trophées tournants et titres du jour : annoncer ce qui vient de changer
}

function topbar(c) {
  if (c.stub) {
    return `<header class="topbar">
    <button class="who" data-act="characters" aria-label="Mes personnages"><span class="crest">${isMJ() ? "👑" : "?"}</span><span class="who-txt"><div class="who-name">${isMJ() ? "Meneur de jeu" : "Sans personnage"}</div><div class="who-sub">${esc(group.shared?.name || '')}</div></span></button>
    <button class="icon-btn" data-act="manual" aria-label="Manuel d’utilisation">${icon('help')}</button>
    ${syncButton()}
    <button class="icon-btn" data-act="menu" aria-label="Menu">${icon('dots')}</button>
  </header>`;
  }
  const sub = [R.kinName(c), R.profName(c), R.AGE[c.age]?.name, !ui.mjView && !ui.guest && outfitBadge(c)].filter(Boolean).join(' · ');
  return `<header class="topbar">
    <button class="who" data-act="characters" aria-label="Changer de personnage">
      ${c.portrait ? `<span class="crest photo" style="background-image:url('${rosterThumb(c) || c.portrait}')"></span>` : `<span class="crest">${esc((c.name || '?').trim().charAt(0).toUpperCase())}</span>`}
      <span class="who-txt"><div class="who-name">${esc(c.name || 'Sans nom')}</div><div class="who-sub">${esc(sub || 'Touche pour gérer tes personnages')}</div></span>
    </button>
    <button class="mode-toggle mode-${ui.mode}" data-act="modeMenu" aria-label="Mode : ${MODES[ui.mode].label}">${icon(MODES[ui.mode].icon)}<span>${MODES[ui.mode].label}</span></button>
    <button class="icon-btn" data-act="manual" aria-label="Manuel d’utilisation">${icon('help')}</button>
    ${syncButton()}
    <button class="icon-btn" data-act="menu" aria-label="Menu">${icon('dots')}</button>
  </header>`;
}

// Petite barre PV / PVol / états, en tête de Fiche et Combat
function vitals(c) {
  const hpMax = R.maxHP(c); const wpMax = R.maxWP(c);
  const conds = R.ATTRS.filter((a) => c.conditions[a.key]);
  return `<div class="vitals">
    <div class="vital hp" data-act="tab" data-tab="combat"><span class="vk">PV</span><span class="vv">${c.hp.cur}<small>/${hpMax}</small></span><span class="vbar"><i style="width:${hpMax ? clamp(c.hp.cur / hpMax * 100, 0, 100) : 0}%"></i></span></div>
    <div class="vital wp" data-act="tab" data-tab="combat"><span class="vk">PVol</span><span class="vv">${c.wp.cur}<small>/${wpMax}</small></span><span class="vbar"><i style="width:${wpMax ? clamp(c.wp.cur / wpMax * 100, 0, 100) : 0}%"></i></span></div>
    <div class="vital conds" data-act="tab" data-tab="combat">${c.music ? '<span class="cond-pill music">♪ Barde</span>' : ''}${conds.length ? conds.map((a) => `<span class="cond-pill">${a.cond}</span>`).join('') : c.music ? '' : '<span class="vk">Aucun état</span>'}</div>
  </div>`;
}

// ----- Portrait du personnage -----
// L'image est réduite (600 × 800 au plus) et enregistrée en JPEG dans la fiche (c.portrait) :
// elle suit la sauvegarde, l'export et la synchro. On vise moins de ~200 Ko.
function readPortrait(file, maxW = 600, maxH = 800, maxLen = 270000) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, maxW / img.width, maxH / img.height);
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const g = cv.getContext('2d');
      g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, cv.width, cv.height); // fond pour les images transparentes
      g.drawImage(img, 0, 0, cv.width, cv.height);
      let q = 0.85; let data = cv.toDataURL('image/jpeg', q);
      while (data.length > maxLen && q > 0.45) { q -= 0.1; data = cv.toDataURL('image/jpeg', q); }
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
    img.src = url;
  });
}
// Cadrage de la miniature d'un portrait : carré centré en (x, y) (fractions de la largeur et de la hauteur),
// de côté s (fraction du petit côté). Par défaut on vise la tête : le haut d'un portrait en hauteur, en zoomant.
const autoCrop = (w, h) => (h > w ? { x: 0.5, y: 0.28, s: 0.62 } : { x: 0.5, y: 0.42, s: 0.8 });
function cropBox(w, h, crop) {
  const k = crop || autoCrop(w, h);
  const side = Math.max(8, Math.min(w, h) * clamp(+k.s || 1, 0.15, 1));
  return { sx: clamp(k.x * w - side / 2, 0, w - side), sy: clamp(k.y * h - side / 2, 0, h - side), side };
}
// Vignette carrée (128 px, JPEG léger) pour la liste des personnages du groupe : elle va dans le document du groupe.
// crop : cadrage du portrait ('auto' = sur la tête) ; sans crop, le plus grand carré (images des PNJ)
function shrinkImage(src, revoke = false, size = 128, crop) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (revoke) URL.revokeObjectURL(src);
      const s = Math.min(img.width, img.height);
      const cv = document.createElement('canvas'); cv.width = cv.height = size;
      const g = cv.getContext('2d');
      g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, size, size);
      if (crop) {
        const b = cropBox(img.width, img.height, crop === 'auto' ? null : crop);
        g.drawImage(img, b.sx, b.sy, b.side, b.side, 0, 0, size, size);
      } else {
        // Recadrage centré (un peu vers le haut pour un portrait en hauteur : le visage)
        g.drawImage(img, (img.width - s) / 2, img.height > img.width ? (img.height - s) * 0.2 : (img.height - s) / 2, s, s, 0, 0, size, size);
      }
      resolve(cv.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { if (revoke) URL.revokeObjectURL(src); reject(new Error('Image illisible')); };
    img.src = src;
  });
}
// Téléphone ou tablette : on propose aussi l'appareil photo (sur ordinateur, seulement le choix de fichier)
const canCamera = () => matchMedia('(pointer: coarse)').matches;
// Ouvre l'appareil photo (camera = true) ou la galerie / les fichiers, et rend le fichier choisi
function chooseImage(camera, onFile) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  if (camera) inp.setAttribute('capture', 'environment');
  inp.onchange = () => { const f = inp.files[0]; if (f) onFile(f); };
  inp.click();
}
function pickPortrait(camera = false) {
  const c = C(); if (!c) return;
  chooseImage(camera, async (f) => {
    try { c.portrait = await readPortrait(f); delete c.portraitCrop; commit(); toast('Portrait ajouté'); cropDialog(c); } catch (e) { toast(e.message || 'Image illisible'); }
  });
}
// Cadrer la miniature : on fait glisser le cadre sur la tête (ou on touche l'endroit), la réglette règle sa taille
function cropDialog(c) {
  if (!c?.portrait) return;
  let k = null; let auto = !c.portraitCrop; let w = 0; let h = 0; let draw = () => {};
  const P = 72; // taille de l'aperçu
  openDialog({
    title: 'Cadrer la miniature',
    cls: 'crop-dlg',
    body: `<p class="small muted">Fais glisser le cadre sur la tête de ton personnage, puis règle sa taille. La miniature sert dans le groupe, le classement et la course aux trophées.</p>
      <div class="crop-wrap">
        <div class="crop-stage"><img src="${c.portrait}" alt="Portrait de ${esc(c.name || 'ton personnage')}" draggable="false"><span class="crop-box"></span></div>
        <div class="crop-prev"><span class="crest photo crop-crest"></span><small class="muted">Aperçu</small></div>
      </div>
      <label class="crop-zoom"><span>Taille du cadre</span><input type="range" name="s" min="15" max="100" step="1" aria-label="Taille du cadre"></label>`,
    actions: [
      { label: 'Automatique', cls: 'ghost', onClick: () => { k = autoCrop(w, h); auto = true; draw(); return false; } },
      'spacer', cancel,
      { label: 'Enregistrer', primary: true, onClick: () => {
        if (!w) return;
        if (auto) delete c.portraitCrop;
        else c.portraitCrop = { x: +k.x.toFixed(3), y: +k.y.toFixed(3), s: +k.s.toFixed(3) };
        commit(); toast('Miniature cadrée');
      } },
    ],
    onOpen(form) {
      const img = form.querySelector('.crop-stage img'); const box = form.querySelector('.crop-box');
      const prev = form.querySelector('.crop-crest'); const range = form.querySelector('[name=s]');
      prev.style.backgroundImage = `url('${c.portrait}')`;
      draw = () => {
        const b = cropBox(w, h, k);
        k = { x: (b.sx + b.side / 2) / w, y: (b.sy + b.side / 2) / h, s: b.side / Math.min(w, h) }; // reste dans l'image
        const r = img.clientWidth / w;
        Object.assign(box.style, { left: `${b.sx * r}px`, top: `${b.sy * r}px`, width: `${b.side * r}px`, height: `${b.side * r}px` });
        const z = P / b.side;
        Object.assign(prev.style, { backgroundSize: `${w * z}px ${h * z}px`, backgroundPosition: `${-b.sx * z}px ${-b.sy * z}px` });
        range.value = Math.round(k.s * 100);
      };
      const ready = () => { w = img.naturalWidth; h = img.naturalHeight; k = c.portraitCrop ? { ...c.portraitCrop } : autoCrop(w, h); draw(); };
      if (img.complete && img.naturalWidth) ready(); else img.onload = ready;
      const stage = form.querySelector('.crop-stage');
      const moveTo = (e) => { const rc = img.getBoundingClientRect(); k = { ...k, x: (e.clientX - rc.left) / rc.width, y: (e.clientY - rc.top) / rc.height }; auto = false; draw(); };
      stage.onpointerdown = (e) => { if (!w) return; e.preventDefault(); stage.setPointerCapture(e.pointerId); moveTo(e); };
      stage.onpointermove = (e) => { if (stage.hasPointerCapture(e.pointerId)) moveTo(e); };
      range.oninput = () => { if (!w) return; k = { ...k, s: range.value / 100 }; auto = false; draw(); };
    },
  });
}
function portraitCard(c) {
  if (!c.portrait) {
    return `<section class="card portrait-card empty-portrait">
      ${canCamera() ? `<button class="btn ghost small" data-act="portraitPick" data-cam="1">${icon('camera')} Prendre une photo</button>` : ''}
      <button class="btn ghost small" data-act="portraitPick">${icon('plus')} ${canCamera() ? 'Choisir une image' : 'Ajouter un portrait'}</button>
    </section>`;
  }
  return `<section class="card portrait-card">
    <button class="portrait" data-act="portraitView" aria-label="Voir le portrait"><img src="${c.portrait}" alt="Portrait de ${esc(c.name || 'ton personnage')}"></button>
  </section>`;
}

// ---------- Fiche ----------
function viewFiche(c) {
  const attrs = R.ATTRS.map(({ key, name, cond }) => {
    const v = c.attrs[key];
    const on = c.conditions[key];
    return `<button class="attr ${on ? 'cond' : ''}" data-act="attr" data-k="${key}" title="${name}${on ? ` — ${cond} : désavantage` : ''}">
      <span class="ak">${key}</span><span class="av">${v}</span><span class="an">${name}</span>
      ${isFree() ? `<span class="ac">Base ${R.baseChance(v)}</span>`
        // En jeu : la ligne du bas est l'interrupteur de l'état lié (le reste de la case lance le dé)
        : `<span class="ac cond-tog ${on ? 'on' : ''}" data-act="cond" data-k="${key}" role="button" title="${on ? `Retirer l’état ${cond}` : `Mettre l’état ${cond} (désavantage aux jets de ${name})`}">${on ? `⚠ ${cond}` : cond}</span>`}
    </button>`;
  }).join('');

  const fb = R.damageBonus(c.attrs.FOR); const ab = R.damageBonus(c.attrs.AGI);
  const used = R.encUsed(c); const lim = R.encLimit(c);

  let skills = [...c.skills];
  if (ui.skillFilter === 'trained') skills = skills.filter((s) => s.trained);
  if (ui.skillFilter === 'arme') skills = skills.filter((s) => s.kind === 'arme');
  if (ui.skillFilter === 'marked') skills = skills.filter((s) => s.mark);
  if (ui.skillFilter === 'all') skills = skills.filter((s) => s.kind !== 'magie' || R.knowsMagic(s) || isFree());
  const groups = ['gen', 'arme', 'magie', 'autre'].map((k) => {
    const list = skills.filter((s) => (s.kind || 'autre') === k).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    if (!list.length) return '';
    // Sur deux colonnes, l'ordre alphabétique se lit de haut en bas, colonne par colonne
    return `<h3>${R.SKILL_KINDS[k]}</h3><div class="skills" style="--rows:${Math.ceil(list.length / 2)}">${list.map((s) => skillRow(c, s)).join('')}</div>`;
  }).join('') || '<div class="empty">Aucune compétence ici.</div>';

  const abilities = c.abilities.map((a, i) => `<button class="list-item" data-act="ability" data-i="${i}">
      <span class="badge ${a.wp ? '' : 'soft'}" title="Coût en points de Volonté">${a.wp ? `${esc(a.wp)}` : '—'}</span>
      <span class="li-main"><div class="li-title">${esc(a.name)}${a.source ? ` <span class="tag">${esc(a.source)}</span>` : ''}</div>${abilityDesc(a) ? `<div class="li-sub">${esc(abilityDesc(a))}</div>` : ''}</span>
    </button>`).join('') || '<div class="empty">Aucune capacité.</div>';

  return `${vitals(c)}
  <div class="grid fiche">
    <section class="card attrs-card">
      <h2>Attributs</h2>
      <div class="attrs">${attrs}</div>
      <div class="stats-row">
        <div class="stat"><div class="sk">Déplacement</div><div class="sv">${R.movement(c)}</div></div>
        <div class="stat"><div class="sk">Bonus FOR</div><div class="sv">${fb ? `+${fb}` : '—'}</div></div>
        <div class="stat"><div class="sk">Bonus AGI</div><div class="sv">${ab ? `+${ab}` : '—'}</div></div>
        <div class="stat ${used > lim ? 'over' : ''}"><div class="sk">Charge</div><div class="sv">${used}<small>/${lim}</small></div></div>
      </div>
      <p class="small muted hint">${isFree() ? 'Touche un attribut pour modifier sa valeur.' : 'Touche un attribut pour lancer le D20 (réussite si ≤ valeur), ou l’étiquette du bas pour mettre ou retirer son état.'}</p>
    </section>
    ${portraitCard(c)}
    <section class="card skills-card">
      <h2>Compétences</h2>
      <div class="filters">
        ${[['all', 'Toutes'], ['trained', 'Entraînées'], ['arme', 'Armes'], ['marked', 'Cochées ✦']].map(([k, l]) => `<button class="chip ${ui.skillFilter === k ? 'on' : ''}" data-act="skillFilter" data-f="${k}">${l}</button>`).join('')}
      </div>
      ${groups}
      ${isFree() ? `<div class="add-row"><button class="btn ghost small" data-act="addSkill">${icon('plus')} Autre compétence</button></div>` : ''}
      <p class="small muted hint">● entraînée · ✦ cochée pour l’amélioration · ${isProg() ? 'touche une compétence pour la cocher' : isFree() ? 'touche pour modifier' : 'touche pour lancer le D20'}</p>
    </section>
    <section class="card">
      <h2>Capacités héroïques</h2>
      ${abilities}
      ${isFree() || isProg() ? `<div class="add-row"><button class="btn ${isProg() ? 'gold' : 'ghost'} small" data-act="addAbility">${icon('plus')} ${isProg() ? 'Nouvelle capacité héroïque' : 'Ajouter une capacité'}</button></div>` : ''}
    </section>
  </div>`;
}

// Mode Progression : compétences conseillées pour les coches en réserve (calculé une fois par état de la fiche)
let advCache = null;
function advisedIds(c) {
  const key = `${c.id}/${c.updatedAt}/${c.pendingMarks}`;
  if (advCache?.key !== key) advCache = { key, ids: new Set(c.pendingMarks > 0 ? R.advanceAdvice(c, c.pendingMarks).picks.map((x) => x.s.id) : []) };
  return advCache.ids;
}
// Chance du jet d'amélioration, conseil et ☆ objectif (mode Progression seulement)
const progShown = (s) => isProg() && !ui.guest && s.value < 18 && !(s.kind === 'magie' && !R.knowsMagic(s));
// ☆ objectif, après le nom
const progGoal = (s) => (progShown(s) ? `<span class="sgoal ${s.goal ? 'on' : ''}" data-act="goalSkill" data-id="${s.id}" title="${s.goal ? 'Objectif (toucher pour retirer)' : 'Marquer comme objectif'}">${s.goal ? '★' : '☆'}</span>` : '');
// Chance de l'améliorer, sous le niveau (dorée si conseillée)
function progChance(c, s) {
  if (!progShown(s)) return '';
  const adv = !s.mark && advisedIds(c).has(s.id);
  return `<small class="schance ${adv ? 'adv' : ''}" title="${adv ? 'Conseillée · ' : ''}Chance de l’améliorer : D20 de ${s.value + 1} à 20">${Math.round(R.advanceChance(s.value) * 100)} %</small>`;
}
function skillRow(c, s) {
  const cond = c.conditions[s.attr];
  const banes = R.armorBanes(c, s);
  const mg = R.magicSkill(c, s);
  const max = s.value >= 18;
  return `<button class="skill ${s.trained ? 'trained' : ''} ${s.mark ? 'marked' : ''}" data-act="skill" data-id="${s.id}">
    <span class="sdot">${s.trained ? '●' : ''}</span>
    <span class="sn">${esc(s.name)}${banes.length ? ` <small class="bane" title="Désavantage : ${esc(banes.join(', '))}">▼</small>` : ''}${mg.boons.length || mg.mod ? ` <small class="magic-mark" title="✨ ${esc([...mg.boons.map((n) => `avantage (${n})`), ...mg.mods].join(', '))}">✨${mg.mod ? sgn(mg.mod) : ''}</small>` : ''}${progGoal(s)}</span>
    <span class="sa ${cond ? 'cond' : ''}" title="${cond ? `${R.ATTR[s.attr].cond} : désavantage` : ''}">${s.attr}</span>
    <span class="sv ${max ? 'max' : ''}">${s.value}${progChance(c, s)}</span>
    ${max && !s.mark ? '<span class="smark"></span>' : `<span class="smark ${s.mark ? 'on' : ''}" data-act="markSkill" data-id="${s.id}" title="${s.mark ? 'Cochée pour l’amélioration' : 'Cocher après un Dragon ou un Démon'}">${s.mark ? '✦' : '✧'}</span>`}
  </button>`;
}

// ---------- Combat ----------
// ----- Potions et remèdes : ce qui, dans le sac, se boit ou s'utilise en combat -----
// heal : potion de soins (dés lancés) · drink : autre potion · poison · remede (herbes, antidote…) · bandage
function consumeKind(it) {
  const n = `${it.name} ${it.notes || ''}`;
  if (/bandage/i.test(it.name)) return 'bandage';
  if (/poison|venin/i.test(it.name)) return 'poison';
  if (/potion|élixir|elixir|philtre|fiole/i.test(it.name)) return /soin|guéri|vie\b|\d*D\d+/i.test(n) ? 'heal' : 'drink';
  if (/décoction|herbe|remède|antidote|onguent|baume/i.test(it.name)) return 'remede';
  return '';
}
// Dés de soin d'une potion : ceux écrits dans son nom ou sa note (« Potion de soins 4D6 »), sinon 2D6
const healExpr = (it) => (`${it.name} ${it.notes || ''}`.match(/\b\d*D\d+(?:\s*\+\s*\d+)?/i)?.[0].replace(/\s+/g, '') || '2D6').toUpperCase();
// Doses : « Bandages (10) » = 10 par lot ; sinon la quantité
const packOf = (it) => +(it.name.match(/\((\d+)\)\s*$/)?.[1] || 0);
const dosesOf = (it) => (it.doses != null ? +it.doses : packOf(it) > 1 ? packOf(it) * (+it.qty || 1) : +it.qty || 1);
function useDose(c, it) {
  if (packOf(it) > 1 || it.doses != null) {
    it.doses = dosesOf(it) - 1;
    it.qty = Math.max(0, Math.ceil(it.doses / (packOf(it) || 1)));
    if (it.doses <= 0) c.items = c.items.filter((x) => x !== it);
  } else if ((+it.qty || 1) > 1) it.qty = (+it.qty || 1) - 1;
  else c.items = c.items.filter((x) => x !== it);
}
function potionsCard(c) {
  const list = (c.items || []).map((it, i) => ({ it, i, kind: consumeKind(it) })).filter((x) => x.kind);
  if (!list.length) return '';
  const ICON = { heal: '🧪', drink: '🧪', poison: '☠️', remede: '🌿', bandage: '🩹' };
  const BTN = { heal: 'Boire', drink: 'Boire', poison: 'Enduire l’arme', remede: 'Utiliser', bandage: 'Utiliser' };
  const order = { heal: 0, drink: 1, remede: 2, bandage: 3, poison: 4 };
  const rows = list.sort((a, b) => order[a.kind] - order[b.kind] || a.it.name.localeCompare(b.it.name, 'fr')).map(({ it, i, kind }) => {
    const n = dosesOf(it);
    const sub = kind === 'heal' ? `Soigne ${healExpr(it)} PV` : kind === 'poison' ? 'Sur ton arme : la cible touchée fait un jet de CON contre sa puissance' : L.GEAR.find((g) => g.name === it.name)?.desc || it.notes || '';
    return `<div class="potion ${kind}"><span class="pot-ico">${ICON[kind]}</span>
      <span class="pot-main"><b>${esc(it.name.replace(/\s*\((?:dose|\d+)\)\s*$/i, ''))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
      <span class="pot-n" title="Doses">×${n}</span>
      <button class="btn small ${kind === 'heal' ? 'gold' : 'ghost'}" data-act="consume" data-i="${i}" ${kind === 'heal' && c.hp.cur >= R.maxHP(c) ? 'title="Tes PV sont déjà au maximum"' : ''}>${BTN[kind]}</button></div>`;
  }).join('');
  return `<section class="card potions"><h2>Potions et remèdes</h2>${rows}<p class="small muted hint">Pris dans ton sac : une dose de moins à chaque usage (annulable dans Progrès › Historique).</p></section>`;
}

function viewCombat(c) {
  const hpMax = R.maxHP(c); const wpMax = R.maxWP(c);
  const pool = (k, label, cur, max, cls) => `<section class="card pool ${cls}">
    <h2>${label}</h2>
    <div class="pool-row">
      <button class="round-btn" data-act="pool" data-k="${k}" data-d="-1" aria-label="Retirer 1">${icon('minus')}</button>
      <button class="big" data-act="poolSet" data-k="${k}">${cur}<small>/${max}</small></button>
      <button class="round-btn" data-act="pool" data-k="${k}" data-d="1" aria-label="Ajouter 1">${icon('plus')}</button>
    </div>
    <div class="bar"><i style="width:${max ? clamp(cur / max * 100, 0, 100) : 0}%"></i></div>
  </section>`;

  const death = c.hp.cur <= 0 ? `<section class="card death span-all">
      <h2>Jets de mort</h2>
      <p class="small">À 0 PV, lance un jet de <b>CON</b> à chaque tour. Trois réussites : tu es hors de danger. Trois échecs : ton personnage meurt.</p>
      ${(() => {
        // Avec ses propres dés : le résultat se note directement à côté des cases
        const open = c.death.fail < 3 && c.death.succ < 3;
        const btn = (r, label, cls = '', name = '') => (open ? `<button class="btn small dd-btn ${cls}" data-act="deathReal" data-r="${r}" title="${name}" aria-label="${name}">${label}</button>` : '');
        return `<div class="death-grid">
          <span class="death-lbl">Réussites</span><span class="death-pips">${[0, 1, 2].map((i) => `<i class="pip ok ${i < c.death.succ ? 'on' : ''}"></i>`).join('')}</span>${btn('ok', '✓<span class="dd-txt"> Réussite</span>', 'dd-ok', 'Réussite')}${btn('dragon', `${ddIcon('dragon')}<span class="dd-txt"> Dragon (1)</span>`, 'dd-dragon', 'Dragon (1)')}
          <span class="death-lbl">Échecs</span><span class="death-pips">${[0, 1, 2].map((i) => `<i class="pip ko ${i < c.death.fail ? 'on' : ''}"></i>`).join('')}</span>${btn('ko', '✗<span class="dd-txt"> Échec</span>', 'dd-ko', 'Échec')}${btn('demon', `${ddIcon('demon')}<span class="dd-txt"> Démon (20)</span>`, 'dd-demon', 'Démon (20)')}
        </div>`;
      })()}
      ${c.death.fail >= 3 ? '<p class="verdict demon">Ton personnage est mort.</p>' : c.death.succ >= 3 ? '<p class="verdict dragon">Hors de danger.</p>' : ''}
      <div class="add-row"><button class="btn" data-act="deathRoll" ${c.death.fail >= 3 || c.death.succ >= 3 ? 'disabled' : ''}>${icon('d20')} Jet de mort (CON ${c.attrs.CON})</button><button class="btn ghost small" data-act="deathReset">Remettre à zéro</button></div>
    </section>` : '';

  const conds = R.ATTRS.map((a) => `<button class="cond-chip ${c.conditions[a.key] ? 'on' : ''}" data-act="cond" data-k="${a.key}"><b>${a.cond}</b><small>${a.key}</small></button>`).join('');

  const weapons = c.weapons.map((w, i) => {
    const sk = c.skills.find((s) => s.id === w.skill);
    const bonus = w.bonus ? R.damageBonus(c.attrs[w.bonus]) : '';
    return `<div class="weapon ${w.broken ? 'broken' : ''}">
      <div class="w-head"><b>${esc(w.name || 'Arme')}</b>${magicMark(w.magic)}${w.broken ? ' <span class="tag bad">brisée</span>' : ''}</div>
      <div class="w-stats">
        <span><small>Compétence</small>${esc(sk?.name || '—')} <b>${sk?.value ?? '—'}</b></span>
        <span><small>Dégâts</small><b>${esc(w.damage || '—')}${magicDmg(w.magic) ? ` + ${esc(magicDmg(w.magic))}✨` : ''}${bonus ? ` + ${bonus}` : ''}</b></span>
        ${w.range ? `<span><small>Portée</small>${esc(rangeTxt(c, w.range))}</span>` : ''}
        ${+w.strReq ? `<span class="${+c.attrs.FOR < +w.strReq ? 'bad' : ''}"><small>FOR min.</small>${w.strReq}</span>` : ''}
        ${w.durability ? `<span><small>Solidité</small>${esc(w.durability)}</span>` : ''}
        ${w.grip ? `<span><small>Prise</small>${esc(w.grip)}</span>` : ''}
      </div>
      ${w.features ? `<div class="small muted">${esc(w.features)}</div>` : ''}
      ${w.magic && magicSummary(w.magic) ? `<div class="small magic-sum">✨ ${esc(magicSummary(w.magic))}</div>` : ''}
      <div class="w-actions">
        <button class="btn small" data-act="attack" data-i="${i}" ${sk ? '' : 'disabled'}>${icon('d20')} Attaquer</button>
        <button class="btn small ghost" data-act="parry" data-i="${i}" ${sk ? '' : 'disabled'}>${icon('shield')} Parer</button>
        <button class="btn small gold" data-act="damage" data-i="${i}" ${w.damage ? '' : 'disabled'}>Dégâts</button>
        <button class="btn small ghost" data-act="sneak" data-i="${i}" ${sk ? '' : 'disabled'} title="Attaque sournoise">🗡 Sournoise</button>
      </div>
    </div>`;
  }).join('') || '<div class="empty">Aucune arme.</div>';

  // Lecture seule : armes et armures se gèrent dans le Sac
  const armor = (k, label) => {
    const a = c[k];
    if (!a.name && !a.rating) return '';
    return `<div class="list-item">
      <span class="badge ${a.rating ? '' : 'soft'}">${a.rating || 0}</span>
      <span class="li-main"><div class="li-title">${esc(a.name || label)}${magicMark(a.magic)}</div><div class="li-sub">${esc(armorSub(a))}</div></span>
    </div>`;
  };
  const toSac = (label) => `<button class="btn ghost small" data-act="tab" data-tab="sac">${icon('bag')} ${label}</button>`;
  const armorRows = armor('armor', 'Armure') + armor('helmet', 'Casque');

  const esquive = c.skills.find((s) => s.id === 'esquive');
  return `<div class="grid combat">
    <section class="card span-all">
      <h2>États</h2>
      <div class="conds">${conds}</div>
      <div class="cond-foot">
        <p class="small muted hint">Un état donne un désavantage aux jets de l’attribut indiqué et des compétences qui en dépendent.</p>
        <!-- Barde : petite pastille sur la même ligne que l'aide -->
        <button class="music-toggle compact ${c.music ? 'on' : ''}" data-act="music" aria-pressed="${c.music ? 'true' : 'false'}" title="${c.music ? 'Le barde joue : avantage à tous tes jets. Touche pour arrêter.' : 'Touche quand le barde joue : avantage à tous tes jets.'}">
          <span class="mt-icon">♪</span><span class="mt-txt">${c.music ? '<b>Le barde joue</b> · avantage' : 'Musique du barde'}</span><span class="mt-switch"><i></i></span>
        </button>
      </div>
    </section>
    ${pool('hp', 'Points de vie', c.hp.cur, hpMax, 'hp')}
    ${pool('wp', 'Points de volonté', c.wp.cur, wpMax, 'wp')}
    ${death}
    ${potionsCard(c)}
    <section class="card">
      <h2>Armes</h2>
      ${weapons}
      <div class="add-row">${c.weapons.length ? '' : toSac('Ajouter des armes dans le Sac')}
      ${esquive ? `<button class="btn ghost small" data-act="skill" data-id="esquive" data-roll="1">${icon('d20')} Esquiver (${esquive.value})</button>` : ''}</div>
    </section>
    <section class="card">
      <h2>Armure</h2>
      <div class="armor-total"><span>Valeur d’armure</span><b>${R.armorTotal(c)}</b></div>
      ${armorRows || `<div class="empty">Ni armure ni casque.</div><div class="add-row">${toSac('Équiper dans le Sac')}</div>`}
    </section>
    ${combatAbilities(c)}
    <section class="card">
      <h2>Repos</h2>
      <div class="rests">
        <button class="btn ghost ${c.rests?.round ? 'used' : ''}" data-act="rest" data-r="round">${icon('moon')} Repos de round<small>+D6 PVol${c.rests?.round ? ' · déjà pris' : ''}</small></button>
        <button class="btn ghost ${c.rests?.stretch ? 'used' : ''}" data-act="rest" data-r="stretch">${icon('moon')} Repos court<small>+D6 PV, +D6 PVol, 1 état${c.rests?.stretch ? ' · déjà pris' : ''}</small></button>
        <button class="btn ghost" data-act="rest" data-r="shift">${icon('moon')} Repos long<small>Tout récupéré</small></button>
      </div>
    </section>
    <section class="card">
      <h2>Dés</h2>
      <div class="dice-btns">${[4, 6, 8, 10, 12, 20].map((n) => `<button class="die-btn" data-act="freeRoll" data-e="D${n}">${dieSvg(n, 'mini')}D${n}</button>`).join('')}
        <button class="die-btn wide" data-act="freeRoll" data-e="">Autre…</button></div>
    </section>
  </div>`;
}

// Capacités utiles en combat (repère de la bibliothèque ; les capacités inconnues avec un coût sont gardées)
function combatAbilities(c) {
  const list = c.abilities.map((a, i) => ({ a, i, info: R.abilityInfo(a.name) }))
    .filter(({ a, info }) => (info ? info.combat : parseInt(a.wp, 10) > 0));
  if (!list.length) return '';
  return `<section class="card span-all">
    <h2>Capacités de combat</h2>
    <div class="cab-list">${list.map(({ a, i }) => {
      const cost = parseInt(a.wp, 10);
      const variable = /variable/i.test(a.wp || '');
      const can = !cost || c.wp.cur >= cost;
      return `<div class="cab">
        <div class="cab-main" data-act="ability" data-i="${i}"><b>${esc(a.name)}</b><small>${esc(abilityDesc(a))}</small></div>
        ${cost || variable ? `<button class="btn small ${can ? '' : 'ghost'}" data-act="useAbility" data-i="${i}" ${can ? '' : 'disabled'}>${cost ? `${cost} PVol` : 'PVol…'}</button>` : '<span class="tag">passive</span>'}
      </div>`;
    }).join('')}</div>
    <p class="small muted hint">Le bouton dépense les PVol (tu en as ${c.wp.cur}). Touche le nom pour le détail.</p>
  </section>`;
}

// ---------- Groupe : caisse commune et matériel par monture / véhicule ----------
// Les données passent par group.js : chaque modification est une opération notée au journal (qui, quoi),
// partagée en direct si le groupe est partagé.
const G = () => group.state;
const author = () => (C()?.stub ? (isMJ() ? `MJ (${group.shared?.mjName || 'MJ'})` : ownerName()) : ui.guest ? `${ui.guest.name} (joué par ${store.current()?.name || 'un joueur'})` : C()?.name || store.userEmail || 'Joueur');
// Applique une opération du groupe ; false (et message) si elle est impossible
function gApply(op, okMsg = '') {
  try {
    const e = group.apply(op, author());
    render();
    if (okMsg) toast(okMsg);
    return e || true;
  } catch (err) { toast(err.message); return false; }
}
// Retire un montant (en cuivre) d'une bourse en rendant la monnaie ; false s'il manque de l'argent
function purseTake(m, amount) {
  const total = totalCopper(m);
  if (amount > total) return false;
  let rest = total - amount;
  const or = Math.min(+m.or || 0, Math.floor(rest / 100)); rest -= or * 100;
  const argent = Math.floor(rest / 10); rest -= argent * 10;
  Object.assign(m, { or, argent, cuivre: rest });
  return true;
}
const purseAdd = (m, coins) => { for (const k of ['or', 'argent', 'cuivre']) m[k] = (+m[k] || 0) + (+coins[k] || 0); };
// Corrige la bourse d'un personnage de cet appareil (versement vers / depuis la caisse, ou son annulation)
function purseFix(p) {
  const ch = p && store.list().find((x) => x.id === p.cid);
  if (!ch) return;
  if (p.sign > 0) purseAdd(ch.money, cuToCoins(p.cu)); else if (!purseTake(ch.money, p.cu)) ch.money = { or: 0, argent: 0, cuivre: 0 };
  ch.updatedAt = Date.now(); store.save();
}
// Icône dessinée (cartes) et emoji (listes déroulantes, qui n'affichent que du texte)
const carrierKind = (k) => (R.CARRIER_TYPES[k.type]?.animal ? 'monture' : k.type === 'perso' ? 'perso' : k.type === 'coffre' ? 'coffre' : k.type === 'barque' ? 'barque' : k.type === 'chariot' ? 'chariot' : 'charrette');
// Dragon et Démon : icônes fournies (icons/dragon.png, icons/demon.png), teintées par la couleur du texte (masque CSS)
const ddIcon = (k) => `<span class="dd-ico dd-ico-${k}" aria-hidden="true"></span>`;
// Pictogrammes des transports : icônes de game-icons.net (licence CC BY 3.0 — Skoll, Delapouite, Lorc ; crédits dans le manuel),
// tracés d'origine (viewBox 0 0 512 512), remplis de la couleur du texte.
const CARRIER_SVG = {
  ane: 'M363.426 18.516s-43.17 34.89-62 89.74c-7.55 22.02-12.52 43.05-14.77 60.69-25 5.23-70.76 33.85-70.76 33.85l-35-3.79 12.08 18.29-36.08 5.71 15.83 14.89-30.37-1.35 3.37 12.82-27-.68 2.7 20.798-23.63-4.548 2.7 23.62-18.9-3.77-.67 19.288-29.7-4.72 2.7 22.27L18 332.085V494h178.46l67.597-115.734-36-45.782 12.63-9.82 44.43 56.53c4.5 4.47 9.25 8.63 12.5 10 17.69 7.47 53.25 8.35 69.69 18.21 9.25 5.52 20.38 26.832 30.52 30.522 1.76.516 3.595.742 5.43.67 8.88 0 22.65-3.112 22.65-3.112l12.49 12.16 11.66-10-30.59-31.32 11.44-11.19 32.38 33.09 2.19-1.548s9.76-54.132 3.2-70.512c-7.79-19.47-45.732-43.81-57.232-61.35-9.47-14.4-16.998-49.51-27.468-63.18-10.17-13.32-31.17-33.618-52.17-47.618 8.99-15.24 17.91-34.76 25.41-56.62 18.83-54.88 6.21-108.88 6.21-108.88zm65.79 21.7s-22 11.37-45.94 33.8a214.075 214.075 0 0 1-10.92 58.61c-5.43 16.018-12.002 31.63-19.66 46.71 3.28 2.51 6.47 5.1 9.58 7.71a357.567 357.567 0 0 0 32.94-43.892c31.32-48.77 34-102.94 34-102.94zm-86.43 214.01c13.597 0 20.403 16.437 10.79 26.05-9.613 9.612-26.05 2.805-26.05-10.792 0-8.427 6.833-15.26 15.26-15.26zm106.98 101.92c2.69 0 4.88 7 4.88 15.7s-2.19 15.7-4.88 15.7-4.88-7.03-4.88-15.7c0-8.67 2.19-15.7 4.88-15.7z', // Âne : tête d’âne, par Skoll
  cheval: 'M400 16c-21.335 9.73-58.244 17.34-73.086 48.232-22.36 1.948-72.753 10.673-122.22 40.25-58.098 34.74-116.017 97.417-131.776 213.702l-.48 3.537-2.774 2.25c-30.87 25.002-40.657 38.937-44.416 61.153-3.536 20.9-.72 51.46-.363 101.877H328.36c3.455-16.892 10.44-29.245 12.472-41.568 2.337-14.176.19-29.938-20.812-58.547-43.078-58.683-46.853-129.458-12.916-171.28-8.654-2.765-15.09-6.887-19.458-12.546-6.115-7.924-7.4-17.006-8.57-25.884l17.848-2.352c1.112 8.446 2.38 13.88 4.97 17.237 2.59 3.356 7.31 6.472 19.55 8.46l-.022.128.172-.17 5.998 9.424c19.957 31.358 42.84 51.292 73.332 54.44l6.51.672 1.367 6.4c2.74 12.828 8.626 19.095 15.116 22.238 6.49 3.143 14.225 2.944 20.47.205 9.316-4.086 14.518-11.35 16.7-22.712 2.122-11.05.546-25.834-5.137-42.106-33.538-38.248-44.475-87.277-63.903-128.772-6.055-9.947-12.448-18.518-20.385-24.856C376.808 55.126 386.456 34.852 400 16zM214.068 34.97C179.55 35.06 146.075 43.06 96 58.58c31.146 9.92 70.397 18.9 86.037 39.01 4.463-3.017 8.94-5.88 13.418-8.56 40.51-24.22 80.387-35.286 108.23-40.04-35.854-9.477-63.047-14.094-89.617-14.023zM157.16 96.712c-1.13-.01-2.265-.01-3.402.004-30.353.37-63.1 9.745-96.647 31.283 27.186 3.672 54.67 3.724 72.58 15.398 15.9-17.92 33.144-32.634 50.677-44.668-7.548-1.244-15.292-1.938-23.207-2.017zM368 128a13.214 13.215 0 0 1 13.213 13.215A13.214 13.215 0 0 1 368 154.432a13.214 13.215 0 0 1-13.213-13.217A13.214 13.215 0 0 1 368 128zm-238.906 16.068c-36.395 1.495-68.903 6.53-104.76 24.766 33.236 7.095 50.913 13.507 65.025 33.83 11.522-22.53 25.045-41.93 39.734-58.596zM74.518 201.46C53.53 201.65 36.614 213.14 16 224c27.854 0 46.067 3.862 58.71 12.055 4.33-11.652 9.16-22.615 14.41-32.924-5.12-1.19-9.963-1.71-14.602-1.67zm-.623 36.82c-17.933 5.845-35.452 7.15-54.23 22.284 17.62 4.638 34.79 9.596 41.398 22.034 3.496-15.77 7.814-30.523 12.832-44.32zm370.142 8.57c1.617-.035 3.222.044 4.783.187l-1.64 17.926c-3.928-.36-5.513.416-5.57.465-.058.048-1.035.656-.635 5.886l-17.95 1.372c-.638-8.35 1.297-16.207 6.955-20.997 4.245-3.593 9.206-4.735 14.057-4.84zM52.215 290.723c-10.352.13-23.76 5.646-34.656 12.334 12.173 6.83 12.357 23.472 8.938 37.668 7.3-9.105 16.855-18.323 29.158-28.48 1.016-7.043 2.19-13.9 3.506-20.585-2.082-.67-4.42-.97-6.947-.937z', // Cheval : tête de cheval, par Delapouite
  destrier: 'M222.776 64.76a16.1 16.1 0 0 1 4.22.56c8.45 2.29 13.88 11.15 14.57 22l-25.78 6 21.89 13.86c-4.93 10.47-13.67 17.3-22.34 17.3a16.1 16.1 0 0 1-4.22-.56c-11.68-3.16-17.59-18.85-13.2-35 3.87-14.26 14.43-24.16 24.86-24.16zm-20.29-9.44a38.78 38.78 0 0 1 9.18-4.65c-5.47-4.23-12.06-8.82-15.9-9.73-27.8-6.55-28.34 34.41-49.08 15.35 16.77 30.56 35.36-12.18 55.8-.96zm54 115.56c-6.437-14.24-23.208-20.557-37.44-14.1l23.34 51.55c14.246-6.438 20.57-23.21 14.12-37.45zm-69.52 35l-21.72-6.66-60.94 31 7.16 14.07zm29.88-65.41h-1.53c-2.836.002-5.66-.37-8.4-1.11a32.64 32.64 0 0 1-14.27-8.23l-19.49 53.78 47.69 14.63-10.68-23.59-14-2.64 9.69-7-8.01-17.51s17.52-7.83 19-8.33zm-132.65 143c-64.72-46.18 42-97.32-47.05-105.87 59.27 26.57-49.43 44.81-10.25 97.71 7.49 10.11 34.76 24.95 49.64 32.56a78.51 78.51 0 0 1 7.7-24.38zm132.79-63.26l2.31-4.42-10.29-3.15-49.91 25.39 68.65 26.47-48.34 40.09 40.63 26.55-6.5-23.93 45.41-49zm13.73-82c4.898.003 9.76.82 14.39 2.42l41.79-21.22a184.67 184.67 0 0 0-35.66-3.51c-5.68 11-14.35 19-24.17 22.51 1.21-.09 2.43-.16 3.65-.16zm182 124.37h-4.15c-5.37 0-11.36-.21-17.77-.63l12.66 18 25-7.33s-1.13-4.55-2.74-11.23a82.78 82.78 0 0 1-13.04 1.23zm-138.97-46.37c13.84-22.89 46.76-66.73 96-66.73 16.79 0 35.49 5.1 56 17.86l-11 19.83.21 21.93c-.43 3.25 3.4 21 7.08 36.9-6.65 1.15-23 1-43.18-1l-5.68-8.1c-16.16-9.55-28.75-15.76-28.75-15.76s.91 7.77 1.22 19.23c-23.06-4.18-46.85-10.67-64.84-20.13a81.992 81.992 0 0 1-7.06-4.03zm120.1-18.38c0 4.678 5.655 7.02 8.963 3.712 3.306-3.307.964-8.962-3.714-8.962a5.25 5.25 0 0 0-5.25 5.25zm-132.64-47.42a44.15 44.15 0 0 1 9.43 12.91l223.21-123.4v-9.4zm76.17 154.12c5.64-14.72 7.68-32.58 8.2-48a325.89 325.89 0 0 1-49-12.25 151.31 151.31 0 0 1-30.12-13.81l13.78 96.66-129 17.14-10.39-87.05c-4.26 1.77-8.45 3.64-12.54 5.64-58.81 28.68-29.46 96.18-29.46 96.18l-25 49.21 30.11 54.35v18.81h33.9l-15.74-22.83-14.48-52.57 48.87-46.4c27.89 1.26 102.44-11.49 134.52-17l83 4.55 22.88 29.29-16.85 12.55 29.55 13.9 9.37-18.45-19.23-49.28zm-51.22-131.12l-11.31 5.72a44.08 44.08 0 0 1-.07 7.38c3.46-4.32 7.23-8.75 11.38-13.1zm31.69 231.92l-5-45.44-20.89-1.14c-6.2 1.06-13.11 2.22-20.44 3.43l21.46 47.74 17.68 54.56-.63 17h31.67l-9.65-17.83zm-140.38 19.45l36.79-53.82c-21.33 2.95-51.31 5.07-51.47 5.07l2.93 7.61-19.1 41.87 47 44.07v11.75h28.65l-11.35-12.92z', // Cheval de guerre : chevalier monté, par Skoll
  char: 'M253.75 18.72C150.05 19.84 55.67 89.402 27.5 194.53-6.415 321.106 68.582 451.023 195.156 484.94c126.574 33.915 256.49-41.083 290.406-167.657C519.478 190.708 444.48 60.79 317.906 26.876c-19.777-5.3-39.657-7.957-59.22-8.156-1.65-.018-3.29-.02-4.936 0zm2.313 53.81c12.822-.048 25.848 1.247 38.843 4.032 1.034.222 2.06.48 3.094.72.488.115.98.223 1.47.343.51.123 1.018.247 1.53.375 1.004.255 1.994.512 3 .78 3.028.812 6.018 1.674 8.97 2.626 41.44 13.382 75.138 40.527 97.374 74.906.1.158.21.312.312.47.742 1.153 1.473 2.33 2.188 3.5.812 1.33 1.596 2.65 2.375 4 .733 1.27 1.452 2.555 2.155 3.843.594 1.09 1.177 2.18 1.75 3.28.107.207.206.42.313.626.08.16.17.312.25.47 18.66 36.453 25.32 79.192 16.187 121.78-.323 1.508-.7 3.026-1.063 4.533-.374 1.525-.747 3.037-1.156 4.562-.81 3.028-1.672 6.018-2.625 8.97-13.38 41.44-40.526 75.138-74.905 97.374-.157.1-.31.21-.47.31-1.153.743-2.33 1.474-3.5 2.19-1.328.81-2.65 1.595-4 2.374-1.27.734-2.554 1.453-3.842 2.156-1.09.594-2.18 1.177-3.282 1.75-.205.107-.417.206-.624.313-.157.08-.31.17-.47.25-36.452 18.66-79.19 25.32-121.78 16.187-1.507-.323-3.025-.693-4.53-1.063-.01-.002-.022.003-.032 0-1.516-.37-3.016-.75-4.53-1.156-3.03-.81-6.02-1.67-8.97-2.624-41.49-13.398-75.107-40.577-97.22-75-.068-.107-.15-.205-.218-.312-.773-1.21-1.505-2.43-2.25-3.656-.015-.025-.047-.04-.062-.063-.34-.56-.666-1.124-1-1.688-1.16-1.956-2.29-3.938-3.375-5.937-.7-1.287-1.395-2.57-2.064-3.875-.113-.22-.232-.436-.344-.656-18.464-36.382-24.94-79.035-15.812-121.533.324-1.506.693-3.025 1.063-4.53.002-.01-.003-.022 0-.032.37-1.516.75-3.017 1.156-4.53.33-1.242.672-2.463 1.03-3.69.08-.272.17-.54.25-.81.437-1.473.875-2.952 1.344-4.407.007-.022.024-.04.03-.063 13.345-41.36 40.262-75.04 74.44-97.313 1.284-.837 2.567-1.662 3.874-2.468.02-.012.042-.02.062-.03.99-.612 1.998-1.222 3-1.814.342-.202.688-.394 1.03-.594.687-.4 1.373-.797 2.064-1.187.485-.275.98-.544 1.47-.814.23-.13.453-.278.686-.406 1.314-.72 2.638-1.407 3.97-2.094 23.324-12.032 49.244-19.11 76.093-20.22 2.247-.09 4.49-.146 6.75-.155zm33.968 22.157l-25.75 96.188c3.07.368 6.15.96 9.22 1.78 3.062.822 6.01 1.85 8.844 3.064l25.78-96.22c-2.947-.97-5.933-1.874-8.968-2.688-3.038-.814-6.083-1.49-9.125-2.124zM182.5 109c-5.56 2.83-10.95 5.965-16.156 9.406l49.72 86.094c4.922-3.863 10.38-7.01 16.186-9.344L182.5 109zm211.72 56.594l-86.25 49.812c3.865 4.92 7.037 10.383 9.374 16.188l86.25-49.813c-2.812-5.572-5.953-10.965-9.375-16.186zM100.686 204.47c-.97 2.948-1.873 5.93-2.687 8.968-.81 3.025-1.522 6.065-2.156 9.093l95.687 25.626c.367-3.058.932-6.13 1.75-9.187.825-3.074 1.875-6.033 3.095-8.876l-95.688-25.625zM255.25 209c-20.188.584-38.553 14.304-44.03 34.75-6.68 24.925 8.23 50.79 33.155 57.47 24.925 6.677 50.79-8.233 57.47-33.158 6.677-24.924-8.233-50.79-33.158-57.468-3.115-.835-6.27-1.35-9.375-1.53-1.358-.08-2.716-.103-4.062-.064zm1.688 18.625c.408.008.807.037 1.218.063 1.88.117 3.792.43 5.688.937 15.17 4.065 24.033 19.424 19.97 34.594-4.066 15.17-19.425 24.032-34.595 19.967-15.17-4.064-24.035-19.423-19.97-34.593 3.446-12.86 15.01-21.206 27.688-20.97zm64.656 36.03c-.365 3.07-.928 6.152-1.75 9.22-.822 3.066-1.877 6.006-3.094 8.844l96.188 25.78c.97-2.948 1.874-5.934 2.687-8.97.81-3.025 1.524-6.063 2.156-9.092l-96.186-25.782zM195.78 280.22l-86.093 49.686c2.787 5.577 5.884 10.995 9.282 16.22l86.124-49.72c-3.857-4.922-6.983-10.384-9.313-16.187zm101.25 27.155c-4.92 3.86-10.383 7.01-16.186 9.344l49.812 86.25c5.566-2.81 10.942-5.96 16.156-9.376l-49.78-86.22zm-66.31 8.75l-25.782 96.188c2.947.97 5.933 1.874 8.968 2.687 3.026.81 6.065 1.524 9.094 2.156l25.78-96.187c-3.057-.367-6.128-.932-9.186-1.75-3.076-.825-6.03-1.873-8.875-3.095z', // Charrette : roue de charrette, par Lorc
  chariot: 'M425.208 118.428c-9.115.04-17.29 2.663-25.45 5.927-9.33 3.732-18.268 8.75-27.847 12.13-6.67 2.356-14.156 3.768-21.694 2.615-22.832 71.052-27.844 149.083-28.654 219.9h68.322c-1.45-5.723-1.952-12.17-1.916-19.543.09-18.73 3.936-43.15 10.523-69.63 12.235-49.176 33.65-104.615 60.876-139.776-11.49-7.335-21.364-10.784-30.19-11.476-1.345-.105-2.666-.152-3.968-.146zM330.95 140.39c-12.268 3.536-23.886 8.28-38.29 10.81-17.517 3.073-38.528 1.747-67.245-9.64V359h78.14c.756-69.366 5.42-146.51 27.395-218.61zm-123.535 4.823c-17.95 11.885-33.58 18.606-50.568 18.578-16.442-.026-33.08-6.19-53.598-17.17 18.834 69.4 24.842 144.742 25.946 212.38h78.22V145.213zM84.7 147.055c-11.136 11.845-23.253 18.937-35.195 22.353-9.05 2.59-17.778 3.007-25.92 2.363 12.242 29.09 21.534 63.203 25.182 96.45 3.63 33.078 1.834 65.296-9.413 90.78h71.834c-1.15-68.14-7.4-143.78-26.488-211.945zM408.823 309c-.05.322-.105.65-.154.97l-2.667 27.608c-.014.66-.032 1.328-.035 1.965-.04 8.135.928 14.47 2.107 17.578.41 1.086.744 1.595.953 1.88h40.387v16h18v-34h-44v-32h-14.592zM33.415 377v46H47.99c2.265-18.264 11.31-34.465 24.538-46H33.415zm134.887 0c13.227 11.535 22.273 27.736 24.537 46h47.15c2.265-18.264 11.31-34.465 24.538-46h-96.226zm192 0c13.227 11.535 22.273 27.736 24.537 46h46.575v-14h57v-18h-57v-14h-71.113zm-248.887.738c-8.502 1.388-16.332 4.71-23.033 9.502l23.033 23.033v-32.535zm18 0v32.535l23.033-23.033c-6.7-4.793-14.53-8.114-23.033-9.502zm174 0c-8.502 1.388-16.332 4.71-23.033 9.502l23.033 23.033v-32.535zm18 0v32.535l23.033-23.033c-6.7-4.793-14.53-8.114-23.033-9.502zm-245.76 22.23c-4.793 6.7-8.114 14.53-9.502 23.032h32.535l-23.033-23.033zm89.52 0L142.142 423h32.535c-1.388-8.502-4.71-16.332-9.502-23.033zm102.48 0c-4.793 6.7-8.114 14.53-9.502 23.032h32.535l-23.033-23.033zm89.52 0L334.142 423h32.535c-1.388-8.502-4.71-16.332-9.502-23.033zM66.153 441c1.388 8.502 4.71 16.332 9.502 23.033L98.688 441H66.153zm75.99 0l23.032 23.033c4.793-6.7 8.114-14.53 9.502-23.033h-32.535zm116.01 0c1.388 8.502 4.71 16.332 9.502 23.033L290.688 441h-32.535zm75.99 0l23.032 23.033c4.793-6.7 8.114-14.53 9.502-23.033h-32.535zm-222.728 12.727L88.382 476.76c6.7 4.793 14.53 8.114 23.033 9.502v-32.535zm18 0v32.535c8.502-1.388 16.332-4.71 23.033-9.502l-23.033-23.033zm174 0l-23.033 23.033c6.7 4.793 14.53 8.114 23.033 9.502v-32.535zm18 0v32.535c8.502-1.388 16.332-4.71 23.033-9.502l-23.033-23.033z', // Chariot : chariot bâché, par Delapouite
  barque: 'M482.2 66.37c-62.8 22.61-139.5 57.53-219.3 96.03H408c31.3-31.8 55-66.02 74.2-96.03zm9.1 18.91C462.4 129.7 423 182.1 363.8 223.3c-67.2 46.8-159.8 78.3-288.82 66.9 2.19 55.4 28.92 97.4 67.92 143.7 184.6-62.2 266.8-127.6 306-191.2 32.4-52.7 35.9-105.4 42.4-157.42zM226 180.4c-9.5 4.7-19.1 9.4-28.6 14.1h175c5.8-4.6 11.3-9.3 16.7-14.1zm-64.8 32.1c-33.3 16.7-66.19 33.2-98.25 49.4.26.1.52.3.77.4 4.1 2.4 7.87 5.7 10.24 9.9 123.04 11.6 209.84-17 273.84-59.7zm-121.63 62c-6.3 0-11.89 1.6-15.22 3.5s-3.62 3.3-3.62 3.4c0 .1.29 1.5 3.62 3.4s8.92 3.5 15.22 3.5c6.3 0 11.89-1.6 15.22-3.5s3.62-3.3 3.62-3.4c0-.1-.29-1.5-3.62-3.4s-8.92-3.5-15.22-3.5zm18.34 28.7c-5.5 2-11.72 3.1-18.34 3.1-4.33 0-8.48-.5-12.38-1.4 2.45 28.1 12.83 60.1 26.72 86.3 9.54 18.1 20.63 33.5 30.85 43.1 10.22 9.7 18.54 12.4 22.94 11 5.7-1.8 11.3-3.6 16.8-5.4-34.9-42.2-61.13-84.1-66.59-136.7z', // Barque : barque en bois, par Delapouite
  coffre: 'M146.857 20.842c-12.535-.036-24.268 2.86-37.285 9.424h.004C61.356 54.6 19.966 120.734 17.982 175.91l41.848 14.236c4.33-61.89 47.057-128.37 101.527-155.86h.002c4.423-2.23 8.822-4.162 13.185-5.8l-22.26-7.45c-1.83-.123-3.637-.19-5.428-.194zm59.34 20.19c-10.478-.09-22.832 3.093-36.424 9.943l.004-.004c-48.23 24.34-89.625 90.513-91.548 145.436l156.485 53.24c3.865-62.22 46.797-129.372 101.613-157.035h.002l.002-.003c4.303-2.168 8.584-4.056 12.832-5.666l-134.54-45.036c-2.652-.542-5.458-.847-8.427-.873zm174.97 58.323c-10.476-.09-22.83 3.092-36.42 9.94l-.005.002c-48.577 24.518-90.225 91.473-91.586 146.623l46.205 15.72c3.914-62.188 46.825-129.274 101.607-156.92 4.522-2.283 9.04-4.258 13.53-5.91l-26.544-8.884c-2.164-.35-4.423-.55-6.785-.57zm63.554 22.014c-10.267.093-22.094 3.353-35.333 10.034-47.158 23.8-87.777 87.587-91.362 141.75l174.55-73.726c-.404-39.01-10.754-61.304-24.415-71.082-2.347-1.68-4.867-3.057-7.55-4.137l-.01.034-4.735-1.584c-3.48-.887-7.195-1.327-11.144-1.29zM17.9 195.622l-.035 187.484L59.46 397.58V209.764L17.9 195.624zM78.15 216.12v187.962l156.282 54.37V269.288l-29.053-9.886v119.43l-101.054-34.082V225.025L78.15 216.12zm414.22 3.683L318.433 293.27v189.236l173.935-73.504v-189.2zm-369.354 11.582v99.947l63.675 21.477v-99.763l-63.674-21.662zm31.306 28.797c9.705 0 17.573 7.867 17.573 17.572 0 6.34-3.37 11.88-8.407 14.97v28.53h-18.69v-28.746c-4.838-3.13-8.048-8.562-8.048-14.754 0-9.705 7.867-17.572 17.572-17.572zm98.797 15.464v189.307l46.626 16.22V291.51l-46.627-15.864z', // Coffre : coffre fermé, par Lorc
  autre: 'M230.125 18.156V247h49.313V18.156h-49.313zM78.812 21.438l-16 136.906c48.707 30.112 97.637 47.843 148.625 53.094V33.125c-44.244-1.822-88.46-5.89-132.625-11.688zm349.438.28c-43.398 6.814-86.784 10.647-130.125 11.97v175c46.732-7.458 95.816-24.375 148.438-50.844L428.25 21.72zm-1.938 166.532c-44.474 19.847-87.06 32.836-128.187 38.97V247h37.031v143.188h-37.031v8.718c0 34.41-20.516 56.084-43.25 56.28-22.734.2-43.438-21.34-43.438-56.28v-8.72l-27.656.002h-9.343V247h37.001v-17.188c-43.774-4.164-86.14-16.857-127.687-38.062 5.04 92.69 3.66 185.37-5.063 278.063 117.402 32.047 234.788 31.002 352.188 0-6.853-93.858-9.223-187.706-4.563-281.563zm-233.187 77.438V371.5H316.47V265.687H193.124zm20.47 18.156H296v67.5H213.594v-67.5zm18.686 18.687v30.126h45.032V302.53h-45.03zm-2.155 87.658v8.718c0 28.23 13.32 37.692 24.594 37.594 11.27-.098 24.718-10.018 24.718-37.594v-8.72l-49.313.002z', // Autre : sac, par Lorc
};
const carrierSvg = (type) => `<svg class="i gi" viewBox="0 0 512 512" aria-hidden="true"><path d="${CARRIER_SVG[type] || CARRIER_SVG.autre}"/></svg>`;
const carrierIcon = (k) => (k.type === 'perso' ? '<span class="perso-ico" aria-hidden="true">🧑</span>' : carrierSvg(k.type));
const carrierEmoji = (k) => ({ monture: '🐴', coffre: '🧰', barque: '🛶', perso: '🧑' })[carrierKind(k)] || '🛞';
const isPerso = (k) => k?.type === 'perso';
const pullers = (g, v) => v.pulledBy.map((id) => g.carriers.find((k) => k.id === id)).filter(Boolean);
const attachedTo = (g, a) => g.carriers.find((v) => v.pulledBy.includes(a.id));
const fmtWhen = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

// Groupe partagé : une ligne en haut de l'onglet (nom, synchro) ; joueurs et réglages tout en bas
function groupBanner() {
  const sh = group.shared; const err = group.error; const pend = group.pending;
  const n = Object.keys(sh.members || {}).length;
  const sync = pend ? `<span class="g-sync ${err ? 'bad' : 'wait'}">⏳ ${pend} en attente</span>` : err ? `<span class="g-sync bad">⚠ ${esc(err)}</span>` : '<span class="g-sync good">✓ À jour</span>';
  return `<section class="card span-all g-banner">
    <span class="share-name"><b>${esc(sh.name)}</b><small>Groupe partagé · ${n} joueur${n > 1 ? 's' : ''}${sh.mjName ? ` · 👑 ${esc(sh.mjName)}` : ''}</small></span>
    ${sync}
    <button class="btn small ghost" data-act="gShareGo">${icon('users')} Joueurs et réglages</button>
  </section>`;
}
function shareCard() {
  const sh = group.shared;
  if (!sh) {
    const c = C(); const known = group.list.filter((r) => r.role !== 'mj');
    return `<section class="card span-all share">
      <h2>Groupe partagé</h2>
      <p class="small">${c && !c.stub ? `<b>${esc(c.name)}</b> ne fait partie d’aucun groupe partagé.` : 'Aucun groupe partagé.'} Crée un groupe et donne son code aux autres joueurs, ou rejoins celui de ta table : chacun verra et modifiera la même caisse, le même matériel et le même journal.</p>
      <div class="add-row center-row"><button class="btn" data-act="gShareCreate">${icon('users')} Créer un groupe</button><button class="btn ghost" data-act="gShareJoin">Rejoindre avec un code</button></div>
      ${known.length ? `<p class="small muted">Ou rejoindre un de tes groupes :</p><div class="add-row center-row">${known.map((r) => `<button class="btn small ghost" data-act="gJoinKnown" data-id="${r.id}">↪ ${esc(r.name)}</button>`).join('')}</div>` : ''}
    </section>`;
  }
  const err = group.error; const pend = group.pending;
  const status = pend ? `<p class="small ${err ? 'bad' : 'muted'}">⏳ ${pend} modification${pend > 1 ? 's' : ''} en attente d’envoi${err ? ` : ${esc(err)}` : ''}</p>`
    : err ? `<p class="small bad">${esc(err)}</p>` : '<p class="small good">À jour : tout le groupe voit la même chose.</p>';
  const inviteMJ = isAdmin() ? `<button class="btn small ghost" data-act="mjCode"><span class="ico-gold">${icon('crownPlus')}</span> Inviter MJ</button>` : '';
  return `<section class="card span-all share" id="g-share">
    <div class="share-head"><span class="share-name"><b>${esc(sh.name)}</b><small>Groupe partagé</small></span></div>
    ${status}
    ${C()?.stub && !isMJ() ? `<p class="small">Tu es dans ce groupe <b>sans personnage</b>.<button class="btn small" data-act="gNewHere">${icon('plus')} Créer mon personnage dans ce groupe</button></p>` : ''}
    ${partyList()}
    <div class="add-row party-add"><button class="btn small ghost dashed" data-act="gAddPerso">${icon('plus')} Ajouter un personnage sans fiche</button><button class="btn small ghost" data-act="gShareCode">${icon('userPlus')} Inviter un joueur</button></div>
    <div class="mj-share">
      ${!sh.mj ? `<div class="mj-row"><span class="small">Pas encore de meneur de jeu.${isAdmin() ? '' : ' L’administrateur du groupe peut inviter un MJ.'}</span><span class="share-btns">${isAdmin() ? '<button class="btn small ghost" data-act="mjClaim">👑 Je serai le MJ</button>' : ''}${inviteMJ}</span></div>`
        : isMJ() ? `<div class="mj-row"><span class="small">👑 <b>Tu es le MJ</b> : tu vois toutes les fiches (onglet MJ).</span><span class="share-btns"><button class="btn small ghost" data-act="mjLeave">Ne plus être MJ</button>${inviteMJ}</span></div>`
        : `<div class="mj-row"><span class="small">👑 MJ : <b>${esc(sh.mjName || '?')}</b>. Il voit vos fiches complètes, notes secrètes et journal perso compris.</span><span class="share-btns">${inviteMJ}</span></div>
          <p class="small mj-state ${mjError || !cloud.user() ? 'bad' : 'good'}">${!cloud.user() ? 'Connecte-toi (le nuage en haut) pour que le MJ reçoive ta fiche.'
            : mjError ? esc(mjError) : mjOkAt ? `✓ Tes fiches sont à jour chez le MJ (${new Date(mjOkAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})` : 'Envoi de tes fiches au MJ…'}
            ${cloud.user() ? '<button class="btn small ghost" data-act="mjResend">Renvoyer mes fiches au MJ</button>' : ''}</p>`}
      <div class="mj-row share-foot"><span class="small">${isAdmin() ? '🔑 Tu es l’administrateur du groupe.' : ''}</span><button class="btn small ghost danger" data-act="gLeave">${icon('logout')} Quitter le groupe</button></div>
    </div>
  </section>`;
}
// Une ligne « Fiche en ligne » peut être retirée par son joueur, l'administrateur ou le MJ (personnage parti, supprimé…)
const canDropRoster = (x) => !!cloud.uid() && (x.owner === cloud.uid() || isAdmin() || isMJ());
// L'administrateur peut aussi prêter le personnage d'un autre joueur (menu sur sa ligne)
const canLendRoster = (x) => isAdmin() && !!x.owner && x.owner !== cloud.uid();
// Personnages du groupe : ceux qui ont une fiche dans l'appli (annoncés par leur appareil) et ceux sans fiche (tenus sur papier)
function partyList() {
  const g = G();
  const face = (img, name) => (img ? `<span class="party-face" style="background-image:url('${img}')"></span>` : `<span class="party-face initial">${esc((name || '?').trim().charAt(0).toUpperCase())}</span>`);
  const online = Object.entries(g.roster || {}).map(([cid, x]) => ({ cid, ...x })).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr'));
  const paper = g.carriers.filter(isPerso);
  const kinProf = (x) => [x.kin, x.prof].filter(Boolean).join(' · ') || x.role || '';
  const rows = [
    ...online.map((x) => { const del = canDropRoster(x); return `<${del ? `button data-act="gRosterDel" data-id="${esc(x.cid)}" aria-label="${canLendRoster(x) ? `${esc(x.name)} : prêter ou retirer de la liste` : `Retirer ${esc(x.name)} de la liste`}"` : 'div'} class="party-pc online">${face(x.thumb, x.name)}<span class="party-main"><b>${esc(x.name)}</b>${kinProf(x) ? `<small>${esc(kinProf(x))}</small>` : ''}
      <span class="party-tag"><span class="pill online">${icon('sheet')} Fiche en ligne</span>${(g.persos || []).some((p) => p.id === x.cid) ? '<span class="pill lent">🎭 Prêté</span>' : ''}${x.player ? `<small>joué par ${esc(x.player)}</small>` : ''}</span>${canLendRoster(x) ? `<span class="btn small ghost party-lend" data-act="gLendNow" data-id="${esc(x.cid)}" aria-hidden="true">${(g.persos || []).some((p) => p.id === x.cid) ? 'Ne plus prêter' : '🎭 Prêter'}</span>` : ''}</span></${del ? 'button' : 'div'}>`; }),
    ...paper.map((k) => `<button class="party-pc paper" data-act="gEditCarrier" data-k="${k.id}" aria-label="Modifier ${esc(k.name)}">${face(k.image, k.name)}<span class="party-main"><b>${esc(k.name)}</b>${kinProf(k) ? `<small>${esc(kinProf(k))}</small>` : ''}
      <span class="party-tag"><span class="pill paper">Sans fiche</span>${k.player ? `<small>joué par ${esc(k.player)}</small>` : ''}</span></span></button>`),
  ];
  return `<h3 class="party-title">Les personnages</h3>
    ${rows.length ? `<div class="party">${rows.join('')}</div>` : '<p class="empty">Aucun personnage pour l’instant.</p>'}`;
}

function viewGroupe(c) {
  const g = G();

  const vehicles = g.carriers.filter((v) => R.CARRIER_TYPES[v.type]?.pulls);
  // Du plus petit au plus grand (capacité, sacoches comprises) ; à égalité, l'ordre d'ajout
  const carriers = g.carriers.map((k, i) => ({ k, i })).filter(({ k }) => !isPerso(k)).sort((a, b) => R.carrierCapacity(a.k) - R.carrierCapacity(b.k) || a.i - b.i).map(({ k }) => {
    const t = R.CARRIER_TYPES[k.type] || R.CARRIER_TYPES.autre;
    const cap = R.carrierCapacity(k); const load = R.carrierLoad(k);
    const items = k.items.map((it) => `<button class="list-item" data-act="gItem" data-k="${k.id}" data-id="${it.id}">
        <span class="badge soft" title="Encombrement">${+((+it.weight || 0) * (+it.qty || 1)).toFixed(2)}</span>
        <span class="li-main"><div class="li-title">${esc(it.name)}${+it.qty > 1 ? ` <span class="muted">×${it.qty}</span>` : ''}${gearTag(it)}${it.sell ? ` <span class="tag sell">à vendre${+it.value ? ` · ${fmtMoney(+it.value * (+it.qty || 1))}` : ''}</span>` : ''}</div>${it.notes || it.gear || magicOf(it) ? `<div class="li-sub">${esc([it.gear && gearSummary(it.gear), magicSummary(magicOf(it)), it.notes].filter(Boolean).join(' · '))}</div>` : ''}</span>
      </button>`).join('') || '<p class="small muted carrier-empty">Rien pour l’instant.</p>';
    let rig = '';
    if (t.animal) {
      const att = attachedTo(g, k);
      rig = `<div class="rig">
        <div class="rig-row"><span>Sacoches de selle <small>(+2 chacune, 2 au plus)</small></span>
          <div class="step"><button data-act="gSaddle" data-k="${k.id}" data-d="-1">−</button><span class="val">${k.saddlebags || 0}</span><button data-act="gSaddle" data-k="${k.id}" data-d="1">+</button></div></div>
        ${vehicles.length ? `<div class="rig-row"><span>Harnais</span><select data-gharness="${k.id}">
          <option value="">Non attelé</option>${vehicles.map((v) => `<option value="${v.id}" ${att?.id === v.id ? 'selected' : ''}>Attelé : ${esc(v.name)}</option>`).join('')}
        </select></div>` : ''}
      </div>`;
    } else if (t.pulls) {
      const p = pullers(g, k);
      rig = `<p class="small ${p.length < t.pulls ? 'bad' : ''}">${p.length ? `Tiré par : <b>${p.map((a) => esc(a.name)).join(', ')}</b>` : '<b>Personne n’est attelé :</b> choisis un harnais sur une monture.'}${p.length && p.length < t.pulls ? ` (il en faut ${t.pulls})` : ''}</p>`;
    }
    return carrierCard(k, t, cap, load, rig, items);
  }).join('');
  function carrierCard(k, t, cap, load, rig, items) {
    const sub = isPerso(k) ? [k.role, k.player ? `joué par ${k.player}` : ''].filter(Boolean).join(' · ') || 'Personnage sans fiche' : `${t.name}${t.people ? ` · ${t.people} passagers` : ''}`;
    return `<section class="card carrier${isPerso(k) ? ' perso' : ''}">
      <div class="carrier-head"><span class="carrier-ico">${carrierIcon(k)}</span><span class="carrier-name"><b>${esc(k.name)}</b><small>${esc(sub)}</small></span>
        <span class="carrier-load ${load > cap ? 'over' : ''}" title="Encombrement"><b>${+load.toFixed(2)}</b>/${cap}</span>
        <button class="icon-btn small" data-act="gEditCarrier" data-k="${k.id}" aria-label="Modifier">${icon('edit')}</button></div>
      <div class="bar"><i style="width:${cap ? clamp(load / cap * 100, 0, 100) : 0}%"></i></div>
      ${load > cap ? '<p class="small bad">Surchargé !</p>' : ''}
      ${k.notes ? `<p class="small muted carrier-notes">${esc(k.notes)}</p>` : ''}
      ${rig}
      <div class="carrier-items">${items}</div>
      <form class="quick-add" data-form="gItem" data-k="${k.id}"><input name="item" placeholder="Ajouter (ex. Tente, Rations ×4…)"><button class="btn small" type="submit" aria-label="Ajouter">${icon('plus')}</button><button class="btn small ghost" type="button" data-act="gAddItem" data-k="${k.id}" title="Choisir dans la liste de matériel" aria-label="Choisir dans la liste de matériel">${icon('bag')}</button></form>
    </section>`;
  }

  // Ordre selon l'usage : bandeau du groupe, caisse, montures et coffres (en partie), au marché, classement, puis réglages
  return `<div class="grid two groupe">
    ${group.shared ? groupBanner() : shareCard()}
    ${caisseCard(g)}
    ${accountsCard(g)}
    <div class="span-all carriers-grid">${carriers}<button class="carrier-add" data-act="gAddCarrier">${icon('plus')}<span>Monture, véhicule ou coffre</span></button></div>
    ${requestsCard(g)}
    ${saleCard(g)}
    ${raceCard()}
    ${rankCard()}
    ${group.shared ? shareCard() : ''}
    <div class="span-all hist-link"><button class="btn ghost small" data-act="history">${icon('history')} Historique des modifications</button></div>
  </div>`;
}

// Recette / dépense de la caisse, avec transfert possible vers ou depuis la bourse du personnage
function groupMoneyDialog(sign) {
  const c = C(); const g = G();
  openDialog({
    title: sign > 0 ? 'Recette' : 'Dépense',
    body: `<div class="fields three">${F.num('or', 'Or', '', '', 'autofocus')}${F.num('argent', 'Argent', '')}${F.num('cuivre', 'Cuivre', '')}</div>
      <div class="fields">${F.text('label', 'Motif', '', 'full', `placeholder="${sign > 0 ? 'Butin, vente, récompense…' : 'Auberge, fourrage, réparation…'}"`)}</div>
      ${c.stub ? '' : F.check('transfer', sign > 0 ? `Pris dans la bourse de ${esc(c.name)} (${fmtMoney(totalCopper(c.money))})` : `Donné à ${esc(c.name)} (va dans sa bourse)`, false)}
      ${sign < 0 ? `<p class="small muted">La caisse contient ${fmtMoney(totalCopper(g.money))}. La monnaie est rendue automatiquement si besoin.</p>` : ''}`,
    actions: [cancel, { label: sign > 0 ? 'Ajouter à la caisse' : 'Retirer de la caisse', primary: true, onClick: (f) => {
      const coins = { or: num(f.or.value), argent: num(f.argent.value), cuivre: num(f.cuivre.value) };
      const amount = totalCopper(coins);
      if (!amount) { toast('Indique un montant'); return false; }
      const tr = !!f.transfer?.checked;
      if (tr && sign > 0 && totalCopper(c.money) < amount) { toast(`${c.name} n’a pas assez (il manque ${fmtMoney(amount - totalCopper(c.money))})`); return false; }
      const motif = f.label.value.trim();
      const label = tr ? (sign > 0 ? `${c.name} verse dans la caisse` : `Donné à ${c.name}`) + (motif ? ` : ${motif}` : '') : (motif || (sign > 0 ? 'Recette' : 'Dépense'));
      const purse = tr ? { cid: c.id, cu: amount, sign: -sign } : undefined;
      if (!gApply({ t: 'money', sign, coins, label, purse }, `${sign > 0 ? 'Caisse +' : 'Caisse −'}${fmtMoney(amount)}`)) return false;
      if (tr) { purseFix(purse); render(); }
    } }],
  });
}

// ----- Comptes : dépôts, dettes, ce qu'on nous doit, projets -----
// Mouvements possibles selon le type : [libellé, sens (+ / −) du solde, via ('caisse' | '' | 'dep'), texte du journal]
const ACCOUNT_MOVES = {
  depot: [
    ['Déposer (pris dans la caisse)', 1, 'caisse', (a) => `Dépôt chez ${a.name}`],
    ['Retirer (va dans la caisse)', -1, 'caisse', (a) => `Retrait chez ${a.name}`],
    ['Dépensé sur place (ne passe pas par la caisse)', -1, '', (a) => `${a.name} : dépense sur place`],
    ['Ajouté sans passer par la caisse (intérêts…)', 1, '', (a) => `${a.name} : ajout`],
  ],
  creance: [
    ['Encaisser (va dans la caisse)', -1, 'caisse', (a) => `${a.name} nous rembourse`],
    ['Prêter encore (pris dans la caisse)', 1, 'caisse', (a) => `Prêt à ${a.name}`],
    ['On ne sera pas payé (effacer)', -1, '', (a) => `${a.name} : dette effacée`],
  ],
  dette: [
    ['Rembourser (pris dans la caisse)', -1, 'caisse', (a) => `Remboursement à ${a.name}`],
    ['Rembourser avec un dépôt', -1, 'dep', (a, x) => `Remboursement à ${a.name} (payé par ${x.name})`],
    ['Emprunter encore (va dans la caisse)', 1, 'caisse', (a) => `Emprunt à ${a.name}`],
    ['La dette augmente (intérêts, pénalité…)', 1, '', (a) => `${a.name} : la dette augmente`],
    ['Dette effacée', -1, '', (a) => `${a.name} : dette effacée`],
  ],
  projet: [
    ['Payer (pris dans la caisse)', 1, 'caisse', (a) => `Paiement : ${a.name}`],
    ['Payer avec un dépôt', 1, 'dep', (a, x) => `Paiement : ${a.name} (payé par ${x.name})`],
    ['Payé autrement (bourse d’un joueur…)', 1, '', (a) => `Paiement : ${a.name} (hors caisse)`],
  ],
};
const accountIcon = { depot: '🏦', creance: '📜', dette: '⚖️', projet: '🏗️' };

// Boutons principaux de chaque type de compte : [n° du mouvement dans ACCOUNT_MOVES, libellé, bouton plein ?]
const ACCOUNT_BUTTONS = {
  depot: [[0, 'Déposer', true], [1, 'Retirer']],
  creance: [[0, 'Encaisser', true], [1, 'Prêter']],
  dette: [[0, 'Rembourser', true], [2, 'Emprunter']],
  projet: [[0, 'Payer', true]],
};

// Chaque compte se présente comme la caisse (en plus petit) : pièces, total, boutons
function accountsCard(g) {
  const rows = g.accounts.map((a) => {
    const kind = ACCOUNT_KINDS[a.kind] || ACCOUNT_KINDS.depot;
    const bal = +a.bal || 0; const m = cuToCoins(bal);
    let total;
    if (a.kind === 'projet') {
      const goal = +a.goal || 0;
      total = goal ? `<div class="bar acct-bar ${bal >= goal ? 'full' : ''}"><i style="width:${clamp(bal / goal * 100, 0, 100)}%"></i></div>
        <p class="small center ${bal >= goal ? 'good' : 'muted'}">Payé : ${fmtMoney(bal)} sur ${fmtMoney(goal)}${bal >= goal ? ' · payé en entier' : ` · <b>reste ${fmtMoney(goal - bal)}</b>`}</p>`
        : `<p class="small muted center">Payé : ${fmtMoney(bal)}</p>`;
    } else {
      total = `<p class="small center ${a.kind === 'dette' ? 'bad' : a.kind === 'creance' ? 'good' : 'muted'}">${kind.name} : ${a.kind === 'dette' && bal ? '−' : ''}${fmtMoney(bal)}</p>`;
    }
    const buttons = (ACCOUNT_BUTTONS[a.kind] || []).map(([i, label, main]) => `<button class="btn small ${main ? '' : 'ghost'}" data-act="gAcct" data-id="${a.id}" data-m="${i}">${label}</button>`).join('');
    return `<div class="purse-acct ${a.kind}">
      <div class="acct-head"><span class="acct-ico">${accountIcon[a.kind] || '💰'}</span>
        <span class="acct-name"><b>${esc(a.name)}</b><small>${esc(kind.name)}${a.notes ? ` · ${esc(a.notes)}` : ''}</small></span>
        <button class="icon-btn small" data-act="gEditAcct" data-id="${a.id}" aria-label="Modifier">${icon('edit')}</button></div>
      <div class="caisse small"><span class="coin-big gold"><b>${m.or}</b> or</span><span class="coin-big silver"><b>${m.argent}</b> argent</span><span class="coin-big copper"><b>${m.cuivre}</b> cuivre</span></div>
      ${total}
      <div class="add-row center-row">${buttons}<button class="btn small ghost" data-act="gAcct" data-id="${a.id}" aria-label="Autres opérations">…</button></div>
    </div>`;
  }).join('');
  // La caisse : première petite carte, dorée pour ressortir
  const caisse = `<div class="purse-acct main">
      <div class="acct-head"><span class="acct-ico coin-ico">${icon('coin')}</span>
        <span class="acct-name"><b>Caisse du groupe</b><small>L’argent qu’on a sur nous</small></span></div>
      <div class="caisse small"><span class="coin-big gold"><b>${+g.money.or || 0}</b> or</span><span class="coin-big silver"><b>${+g.money.argent || 0}</b> argent</span><span class="coin-big copper"><b>${+g.money.cuivre || 0}</b> cuivre</span></div>
      <p class="small muted center">Total : ${fmtMoney(totalCopper(g.money))}</p>
      <div class="add-row center-row"><button class="btn small" data-act="gMoney" data-s="1">${icon('plus')} Recette</button><button class="btn small ghost" data-act="gMoney" data-s="-1">Dépense</button></div>
    </div>`;
  // Dernière petite carte : fortune du groupe et notes
  const f = fortune(g);
  const summary = `<div class="purse-acct summary">
      <div class="acct-head"><span class="acct-ico">⚜️</span><span class="acct-name"><b>Fortune du groupe</b><small>Caisse + dépôts + ce qu’on nous doit − ce qu’on doit</small></span></div>
      ${(() => { const fm = cuToCoins(Math.abs(f)); const neg = f < 0 ? '−' : '';
        // Comme la caisse et les comptes : les trois pièces puis le total (en rouge si le groupe doit plus qu'il n'a)
        return `<div class="caisse small ${f < 0 ? 'neg' : ''}"><span class="coin-big gold"><b>${neg}${fm.or}</b> or</span><span class="coin-big silver"><b>${fm.argent}</b> argent</span><span class="coin-big copper"><b>${fm.cuivre}</b> cuivre</span></div>
          <p class="small center ${f < 0 ? 'bad' : 'muted'}">Total : ${neg}${fmtMoney(Math.abs(f))}</p>`; })()}
    </div>`;
  void caisse;
  const nA = g.accounts.length; const neg = f < 0 ? '−' : '';
  const open = localStorage.getItem('dragonbane.acctOpen') === '1';
  return `<section class="card g-accts">
    <details class="accts" data-keep="dragonbane.acctOpen" ${open ? 'open' : ''}>
      <summary><span class="sum-title">Comptes</span><span class="small muted">${nA ? `${nA} compte${nA > 1 ? 's' : ''} · ` : ''}fortune <b class="${f < 0 ? 'bad' : ''}">${neg}${fmtMoney(Math.abs(f))}</b></span></summary>
      <div class="acct-grid">${rows}${summary}</div>
      ${rows ? '' : '<p class="small muted center">Pas encore de compte : ajoute un dépôt chez un banquier, une dette, ce qu’on vous doit, ou un projet à payer en plusieurs fois.</p>'}
      <div class="add-row center-row"><button class="btn ghost small" data-act="gEditAcct">${icon('plus')} Nouveau compte</button></div>
    </details>
  </section>`;
}
// La caisse du groupe, toujours sous la main, avec les notes du groupe
function caisseCard(g) {
  return `<section class="card g-caisse">
    <div class="acct-head"><span class="acct-ico coin-ico">${icon('coin')}</span><span class="acct-name"><b>Caisse du groupe</b><small>L’argent qu’on a sur nous · ${fmtMoney(totalCopper(g.money))}</small></span></div>
    <div class="caisse small"><span class="coin-big gold"><b>${+g.money.or || 0}</b> or</span><span class="coin-big silver"><b>${+g.money.argent || 0}</b> argent</span><span class="coin-big copper"><b>${+g.money.cuivre || 0}</b> cuivre</span></div>
    <div class="add-row center-row"><button class="btn small" data-act="gMoney" data-s="1">${icon('plus')} Recette</button><button class="btn small ghost" data-act="gMoney" data-s="-1">Dépense</button></div>
    <div class="group-notes" data-pres="gnotes"><h3>Notes du groupe <button class="icon-btn small" data-act="gNotes" aria-label="Modifier les notes">${icon('edit')}</button></h3>
      ${g.notes ? `<p class="small pre">${esc(g.notes)}</p>` : '<p class="small muted">Rendez-vous, promesses, rumeurs… touche le crayon.</p>'}</div>
  </section>`;
}

// Création / modification d'un compte (le montant de départ ne passe pas par la caisse)
function groupAccountDialog(a) {
  const isNew = !a;
  const cur = a || { kind: 'depot', name: '', bal: 0, goal: 0, notes: '' };
  const balLabel = (k) => (k === 'projet' ? 'Déjà payé' : k === 'dette' ? 'Montant dû' : k === 'creance' ? 'Montant qu’on nous doit' : 'Montant déposé');
  openDialog({
    title: isNew ? 'Nouveau compte' : cur.name,
    body: `<div class="fields">
      ${isNew ? F.select('kind', 'Type', cur.kind, Object.entries(ACCOUNT_KINDS).map(([k, v]) => [k, `${accountIcon[k]} ${v.name}`]), 'full') : ''}
      ${F.text('name', 'Nom', cur.name, 'full', 'autofocus placeholder="Ex. Maître Ulwar, Construction de la maison…"')}
    </div>
    <p class="small muted kind-note">${esc(ACCOUNT_KINDS[cur.kind].long)}</p>
    ${isNew ? `<div class="bal-fields">${coinFields('b_', 0, balLabel(cur.kind))}</div>` : `<p class="small">Solde : <b>${fmtMoney(+cur.bal || 0)}</b> <span class="muted">(pour le changer, touche le compte : ce sera noté au journal)</span></p>`}
    <div class="goal-fields" ${cur.kind === 'projet' ? '' : 'hidden'}>${coinFields('g_', cur.goal, 'Coût total')}</div>
    <div class="fields">${F.area('notes', 'Notes', cur.notes)}</div>
    ${isNew ? '<p class="small muted">Le montant de départ ne sort pas de la caisse : c’est pour un compte qui existe déjà. Pour y mettre de l’argent de la caisse, crée-le vide puis touche-le.</p>' : ''}`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        if (+a.bal && !confirm(`${a.name} a encore ${fmtMoney(+a.bal)}. Le supprimer quand même ? (annulable depuis le journal)`)) return false;
        gApply({ t: 'acctDel', id: a.id });
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const kind = isNew ? f.kind.value : cur.kind;
        const name = f.name.value.trim();
        if (!name) { toast('Donne un nom au compte'); return false; }
        const v = { name, notes: f.notes.value.trim(), goal: kind === 'projet' ? totalCopper(readCoins(f, 'g_')) : 0 };
        if (isNew) return gApply({ t: 'acctAdd', acct: { id: R.uid(), kind, bal: totalCopper(readCoins(f, 'b_')), ...v } }) && undefined;
        return gApply({ t: 'acctEdit', id: a.id, v }) && undefined;
      } },
    ],
    onOpen: (f) => {
      if (!isNew) return;
      f.kind.onchange = () => {
        const k = f.kind.value;
        f.querySelector('.kind-note').textContent = ACCOUNT_KINDS[k].long;
        f.querySelector('.goal-fields').hidden = k !== 'projet';
        f.querySelector('.bal-fields .coins-label').textContent = balLabel(k);
      };
    },
  });
}

// Mouvement sur un compte : dépôt, retrait, remboursement, paiement…
function groupAccountMoveDialog(a, pick) {
  const g = G();
  const deposits = g.accounts.filter((x) => x.kind === 'depot' && x.id !== a.id);
  const opts = [];
  (ACCOUNT_MOVES[a.kind] || []).forEach(([label, , via], i) => {
    if (via === 'dep') deposits.forEach((x) => opts.push([`${i}:${x.id}`, `${label} : ${x.name} (${fmtMoney(+x.bal || 0)})`]));
    else opts.push([`${i}:`, label]);
  });
  const bal = +a.bal || 0;
  const state = a.kind === 'projet' ? `Déjà payé : <b>${fmtMoney(bal)}</b>${+a.goal ? ` sur ${fmtMoney(+a.goal)} (reste ${fmtMoney(Math.max(0, +a.goal - bal))})` : ''}`
    : `${ACCOUNT_KINDS[a.kind].name} : <b>${fmtMoney(bal)}</b>`;
  openDialog({
    title: a.name,
    body: `<p class="small">${state} · caisse : ${fmtMoney(totalCopper(g.money))}</p>
      <div class="fields">${F.select('move', 'Opération', (opts.find(([v]) => pick != null && v.startsWith(`${pick}:`)) || opts[0])?.[0] || '', opts, 'full')}</div>
      <div class="fields three">${F.num('or', 'Or', '', '', 'autofocus')}${F.num('argent', 'Argent', '')}${F.num('cuivre', 'Cuivre', '')}</div>
      <div class="fields">${F.text('label', 'Motif (facultatif)', '', 'full', 'placeholder="Ex. avance pour les fondations"')}</div>`,
    actions: [cancel, { label: 'Valider', primary: true, onClick: (f) => {
      const coins = { or: num(f.or.value), argent: num(f.argent.value), cuivre: num(f.cuivre.value) };
      const amount = totalCopper(coins);
      if (!amount) { toast('Indique un montant'); return false; }
      const [i, depId] = f.move.value.split(':');
      const [, sign, via, text] = ACCOUNT_MOVES[a.kind][+i];
      const dep = depId ? g.accounts.find((x) => x.id === depId) : null;
      const motif = f.label.value.trim();
      const op = { t: 'acct', id: a.id, d: sign * amount, via: via === 'dep' ? depId : via, coins, label: text(a, dep) + (motif ? ` : ${motif}` : '') };
      return gApply(op, `${a.name} : ${sign > 0 ? '+' : '−'}${fmtMoney(amount)}`) && undefined;
    } }],
  });
}

// Cuivre → pièces (pour pré-remplir les montants)
const cuToCoins = (cu) => ({ or: Math.floor(cu / 100), argent: Math.floor((cu % 100) / 10), cuivre: cu % 10 });
const coinFields = (prefix, cu, label = '') => {
  const m = cuToCoins(+cu || 0);
  return `${label ? `<label class="coins-label">${label}</label>` : ''}<div class="fields three">${F.num(`${prefix}or`, 'Or', m.or || '')}${F.num(`${prefix}argent`, 'Argent', m.argent || '')}${F.num(`${prefix}cuivre`, 'Cuivre', m.cuivre || '')}</div>`;
};
const readCoins = (f, prefix) => ({ or: num(f[`${prefix}or`].value), argent: num(f[`${prefix}argent`].value), cuivre: num(f[`${prefix}cuivre`].value) });

// Objets à vendre : tous les transports, avec valeur estimée et bouton « Vendu »
function saleCard(g) {
  const list = g.carriers.flatMap((k) => k.items.filter((it) => it.sell).map((it) => ({ k, it })));
  const total = list.reduce((n, { it }) => n + (+it.value || 0) * (+it.qty || 1), 0);
  const unknown = list.filter(({ it }) => !+it.value).length;
  return `<section class="card sale">
    <h2>À vendre</h2>
    ${list.length ? list.map(({ k, it }) => `<div class="sale-row">
        <span class="sale-main" data-act="gItem" data-k="${k.id}" data-id="${it.id}"><b>${esc(it.name)}${+it.qty > 1 ? ` ×${it.qty}` : ''}</b>${gearTag(it)}<small>${carrierIcon(k)} ${esc(k.name)}${+it.value && +it.qty > 1 ? ` · ${fmtMoney(+it.value)} pièce` : ''}</small></span>
        <span class="sale-val">${+it.value ? fmtMoney(+it.value * (+it.qty || 1)) : '<span class="muted">à estimer</span>'}</span>
        <button class="btn small gold" data-act="gSell" data-k="${k.id}" data-id="${it.id}">Vendu</button>
      </div>`).join('')
      : '<div class="empty">Rien à vendre. Touche un objet d’une monture ou du char et coche « À vendre ».</div>'}
    ${list.length ? `<div class="sale-total"><span>Valeur estimée</span><b>${fmtMoney(total)}</b></div>${unknown ? `<p class="small muted">${unknown} objet${unknown > 1 ? 's' : ''} sans estimation.</p>` : ''}` : ''}
    ${list.length && canBarter() ? `<div class="add-row"><button class="btn small ghost" data-act="gBarter">🎲 Jet de Marchandage</button></div>` : ''}
  </section>`;
}
const canBarter = () => { const c = C(); return !!c && !c.stub && !ui.mjView && !!c.skills.find((x) => x.id === 'marchandage'); };
// Jet de Marchandage (règle du livre : réussite ±20 %, Dragon prix doublé ou divisé par deux, Démon le marchand refuse)
function barterRoll() {
  const c = C(); const sk = c.skills.find((x) => x.id === 'marchandage'); if (!sk) return;
  openRoll({ title: 'Marchandage', target: sk.value, attr: sk.attr, skill: sk,
    note: 'Réussite : le prix monte de 20 % · Dragon : prix doublé · Démon : le marchand refuse l’affaire.' });
}

// Vente : le prix obtenu entre dans la caisse, l'objet sort du transport (annulable)
function groupSellDialog(k, it) {
  const qty = +it.qty || 1;
  openDialog({
    title: `Vendre : ${it.name}`,
    body: `<div class="fields">${F.num('qty', `Quantité vendue (sur ${qty})`, qty, 'full', `min="1" max="${qty}"`)}</div>
      ${coinFields('p_', (+it.value || 0) * qty, 'Prix obtenu')}
      <p class="small muted">${+it.value ? `Estimation : ${fmtMoney(+it.value)} pièce. ` : ''}Le prix va dans la caisse du groupe.</p>`,
    actions: [cancel, { label: 'Vendre', primary: true, onClick: (f) => {
      const n = clamp(Math.round(num(f.qty.value)), 1, qty);
      const coins = readCoins(f, 'p_'); const amount = totalCopper(coins);
      return gApply({ t: 'sell', k: k.id, id: it.id, qty: n, coins }, `${it.name} vendu${amount ? ` : +${fmtMoney(amount)}` : ''}`) && undefined;
    } }],
    onOpen: (f) => {
      // Changer la quantité recalcule le prix d'après l'estimation
      f.qty.oninput = () => {
        if (!+it.value) return;
        const m = cuToCoins(+it.value * clamp(Math.round(num(f.qty.value)), 1, qty));
        f.p_or.value = m.or || ''; f.p_argent.value = m.argent || ''; f.p_cuivre.value = m.cuivre || '';
      };
    },
  });
}

function groupItemDialog(k, it) {
  const c = C(); const g = G();
  const dests = [['', '— Ne pas déplacer —'], ...g.carriers.filter((x) => x.id !== k.id).map((x) => [`k:${x.id}`, `${carrierEmoji(x)} ${x.name}`]), ...(c.stub ? [] : [[`c:${c.id}`, `🎒 Sac de ${c.name}`]])];
  openDialog({
    title: it.name,
    body: `<div class="fields">
      ${F.text('name', 'Nom', it.name, 'full')}
      ${F.num('qty', 'Quantité', it.qty)}
      ${F.num('weight', 'Encombrement (par unité)', it.weight)}
      ${F.area('notes', 'Notes', it.notes)}
      ${F.select('dest', 'Déplacer vers', '', dests, 'full')}
      ${F.check('sell', '<b>À vendre</b> (on ne le garde pas)', !!it.sell, 'full')}
    </div>
    <div class="sell-value" ${it.sell ? '' : 'hidden'}>${coinFields('v_', it.value, 'Valeur estimée (par pièce)')}</div>`,
    actions: [{ label: icon('trash'), cls: 'ghost', onClick: () => { gApply({ t: 'itemDel', k: k.id, id: it.id }); } }, 'spacer', cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const v = { name: f.name.value.trim() || 'Objet', qty: Math.max(1, num(f.qty.value)), weight: num(f.weight.value), notes: f.notes.value.trim(), sell: f.sell.checked, value: f.sell.checked ? totalCopper(readCoins(f, 'v_')) : (+it.value || 0) };
        if (!gApply({ t: 'itemEdit', k: k.id, id: it.id, v })) return false;
        const d = f.dest.value;
        if (d.startsWith('k:')) gApply({ t: 'itemMove', k: k.id, id: it.id, to: d.slice(2) }, `${v.name} déplacé`);
        if (d.startsWith('c:') && gApply({ t: 'itemTake', k: k.id, id: it.id, who: c.name }, `${v.name} est dans ton sac`)) {
          c.items.push({ id: R.uid(), name: v.name, qty: v.qty, weight: v.weight, notes: v.notes, worn: false, ...(it.gear ? { gear: it.gear } : {}), ...(it.magic ? { magic: it.magic } : {}), ...(it.tid ? { tid: it.tid } : {}) });
          commit();
        }
      } }],
    onOpen: (f) => { f.sell.onchange = () => { f.querySelector('.sell-value').hidden = !f.sell.checked; }; },
  });
}

// Personnage sans fiche (son joueur n'utilise pas l'appli) : juste son nom, son peuple, son métier et une image,
// pour la liste des personnages du groupe. Rangé dans les « porteurs » du groupe (type perso) pour l'historique.
function groupPersoDialog(k) {
  const isNew = !k;
  const cur = k || { name: '', player: '', kin: '', prof: '', image: '' };
  let image = cur.image || '';
  const facePrev = () => (image ? `<span class="party-face" style="background-image:url('${image}')"></span>` : `<span class="party-face initial">?</span>`);
  openDialog({
    title: isNew ? 'Personnage sans fiche' : cur.name,
    body: `<p class="small muted">Son joueur ne tient pas sa fiche dans l’appli : il apparaît dans la liste des personnages du groupe.</p>
      <div class="fields">
      ${F.text('name', 'Nom du personnage', cur.name, 'full', 'autofocus')}
      ${F.text('kin', 'Peuple', cur.kin || (!cur.prof ? cur.role || '' : ''), '', `placeholder="Nain" list="dl-kins"`)}
      ${F.text('prof', 'Métier', cur.prof || '', '', `placeholder="Artisan" list="dl-profs"`)}
      ${F.text('player', 'Joueur', cur.player || '', 'full', 'placeholder="Prénom"')}
      </div>
      <datalist id="dl-kins">${R.KINS.filter((x) => x.key !== 'autre').map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <datalist id="dl-profs">${R.PROFESSIONS.filter((x) => x.key !== 'autre').map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <div class="party-img-row"><span class="party-img-prev">${facePrev()}</span>
        <button type="button" class="btn small ghost" data-pimg="pick">${icon('camera')} Image…</button>
        <button type="button" class="btn small ghost" data-pimg="del" ${image ? '' : 'style="display:none"'}>${icon('trash')} Retirer</button></div>`,
    onOpen: (f) => {
      const refresh = () => { f.querySelector('.party-img-prev').innerHTML = facePrev(); f.querySelector('[data-pimg="del"]').style.display = image ? '' : 'none'; };
      f.querySelector('[data-pimg="pick"]').onclick = () => chooseImage(false, async (file) => {
        try { image = await shrinkImage(URL.createObjectURL(file), true); refresh(); } catch (e) { toast(e.message || 'Image illisible'); }
      });
      f.querySelector('[data-pimg="del"]').onclick = () => { image = ''; refresh(); };
    },
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        if (!confirm(`Retirer ${k.name} du groupe ? (annulable dans l’historique)`)) return false;
        gApply({ t: 'carrierDel', id: k.id });
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim(); if (!name) { toast('Donne un nom'); return false; }
        const v = { name, player: f.player.value.trim(), kin: f.kin.value.trim(), prof: f.prof.value.trim(), role: '', image };
        if (isNew) return gApply({ t: 'carrierAdd', carrier: { ...R.newCarrier('perso'), ...v } }, `${name} ajouté au groupe`) && undefined;
        return gApply({ t: 'carrierEdit', id: k.id, v }) && undefined;
      } },
    ],
  });
}
function groupCarrierDialog(k) {
  if (isPerso(k)) return groupPersoDialog(k);
  const isNew = !k;
  const cur = k || { type: 'ane', name: '', capacity: R.CARRIER_TYPES.ane.capacity, notes: '' };
  openDialog({
    title: isNew ? 'Nouveau transport' : cur.name,
    body: `${isNew ? '<p class="small muted">Âne : 10 · cheval : 10 (plus son cavalier) · charrette : 50, tirée par un âne ou un cheval · chariot : 100, tiré par deux. Chaque sacoche de selle ajoute 2 à une monture.</p>' : ''}<div class="fields">
      ${F.select('type', 'Type', cur.type, Object.entries(R.CARRIER_TYPES).filter(([key]) => key !== 'perso').map(([key, t]) => [key, `${t.name}${t.capacity ? ` (${t.capacity})` : ''}`]))}
      ${F.text('name', 'Nom', cur.name, '', 'placeholder="Ex. Caramel"')}
      ${F.num('capacity', 'Capacité de base', cur.capacity)}
      ${F.area('notes', 'Notes (déplacement, PV, compétences…)', cur.notes)}
    </div><p class="small muted type-note">${esc(R.CARRIER_TYPES[cur.type]?.note || '')}</p>`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        if (k.items.length && !confirm(`${k.name} transporte encore ${k.items.length} objet(s). Le supprimer quand même ?`)) return false;
        gApply({ t: 'carrierDel', id: k.id });
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const v = { type: f.type.value, name: f.name.value.trim() || R.CARRIER_TYPES[f.type.value].name, capacity: num(f.capacity.value), notes: f.notes.value.trim() };
        if (isNew) return gApply({ t: 'carrierAdd', carrier: { ...R.newCarrier(v.type), ...v } }) && undefined;
        return gApply({ t: 'carrierEdit', id: k.id, v }) && undefined;
      } },
    ],
    onOpen: (f) => {
      f.type.onchange = () => {
        const t = R.CARRIER_TYPES[f.type.value];
        f.capacity.value = t.capacity ?? 10;
        f.querySelector('.type-note').textContent = t.note || '';
      };
    },
  });
}

// ----- Partage du groupe -----
function needCloud() {
  if (group.online) return false;
  if (!navigator.onLine) { toast('Il faut du réseau pour partager le groupe'); return true; }
  toast('Connecte-toi d’abord (le nuage en haut)');
  store.sync({ interactive: true });
  return true;
}
function shareCreateDialog() {
  if (needCloud()) return;
  openDialog({
    title: 'Partager le groupe',
    body: `<div class="fields">${F.text('name', 'Nom du groupe', 'Les aventuriers', 'full', 'autofocus')}</div>
      ${F.check('seed', 'Partir de mon groupe actuel (caisse, montures et matériel)', true)}
      <p class="small muted">Tu obtiendras un code à donner aux autres joueurs. Ils le saisissent dans « Rejoindre avec un code » sur leur téléphone (connectés avec leur propre compte : Google ou e-mail).</p>`,
    actions: [cancel, { label: 'Créer le groupe', primary: true, onClick: (f) => {
      const name = f.name.value.trim() || 'Les aventuriers';
      const seed = f.seed.checked ? store.group : { carriers: R.newGroup().carriers };
      (async () => {
        try { await group.create(name, seed, author()); linkChar(group.shared?.id); dlg.close(); render(); shareCodeDialog(); } catch (e) { toast(e.message || 'Création impossible'); }
      })();
      return false;
    } }],
  });
}
function shareJoinDialog() {
  if (needCloud()) return;
  openDialog({
    title: 'Rejoindre un groupe',
    body: `<div class="fields">${F.text('code', 'Code du groupe', '', 'full', 'autofocus autocapitalize="characters" placeholder="Ex. K7MP2QXA"')}</div>
      <p class="small muted">L’onglet Groupe affichera le groupe partagé. Ton groupe personnel reste de côté sur ton compte : tu le retrouves si tu quittes le groupe.</p>`,
    actions: [cancel, { label: 'Rejoindre', primary: true, onClick: (f) => {
      (async () => {
        try { const name = await group.join(f.code.value); linkChar(group.shared?.id); dlg.close(); render(); toast(`Bienvenue dans « ${name} »`); } catch (e) { toast(e.message || 'Code refusé'); }
      })();
      return false;
    } }],
  });
}
// Invitation (joueur ou MJ) : même écran pour les deux. Deux étapes pour rejoindre, le code, une remarque,
// et en bas « Nouveau code » (administrateur), Copier, Envoyer.
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = (prefix = '') => prefix + Array.from({ length: 8 - prefix.length }, () => CODE_ABC[Math.floor(Math.random() * 32)]).join('');
function inviteDialog({ mj, code, onRenew }) {
  const sh = group.shared; if (!sh) return;
  const text = mj ? `Code MJ du groupe Dragonbane « ${sh.name} » : sur la première page de l’appli, « Je suis le meneur de jeu » › ${code}`
    : `Rejoins notre groupe Dragonbane « ${sh.name} » : onglet Groupe › Rejoindre avec un code › ${code}`;
  openDialog({
    title: mj ? 'Inviter le MJ' : 'Inviter un joueur', cls: 'invite',
    body: `<p class="small muted invite-group">Groupe ${esc(sh.name)}</p>
      <ol class="invite-steps">${mj ? '<li>Sur la première page de l’appli (ou menu ⋮), touche <b>Je suis le meneur de jeu</b>.</li><li>Saisis le code : il entre comme MJ, sans créer de personnage.</li>'
        : '<li>Dans l’appli, ouvre l’onglet <b>Groupe</b> › <b>Rejoindre avec un code</b>.</li><li>Saisis le code, puis crée ou choisis ton personnage.</li>'}</ol>
      <div class="invite-code"><small>${mj ? 'Code MJ' : 'Code joueur'}</small><span class="share-code">${esc(code)}</span></div>
      <p class="small invite-note ${mj ? 'warn' : ''}">${mj ? '⚠️ Le MJ voit toutes les fiches, notes privées comprises : ne donne pas ce code aux joueurs.'
        : 'Tous les joueurs voient la même caisse et le même matériel ; le journal indique qui a fait quoi.'}</p>`,
    actions: [
      ...(onRenew ? [{ label: 'Nouveau code', cls: 'ghost linkish', onClick: () => {
        if (!confirm('Créer un nouveau code ? L’ancien ne marchera plus (ceux qui sont déjà dans le groupe y restent).')) return false;
        onRenew(code); return false;
      } }] : []),
      'spacer',
      { label: 'Copier', cls: 'ghost', onClick: () => { navigator.clipboard?.writeText(text).then(() => toast('Invitation copiée')).catch(() => toast(code)); return false; } },
      ...(navigator.share ? [{ label: 'Envoyer', primary: true, onClick: () => { navigator.share({ text }).catch(() => {}); } }] : [closeBtn]),
    ],
  });
}
// Code joueur : celui du groupe tant que l'administrateur n'en a pas créé un autre (s'il a fuité)
function shareCodeDialog() {
  const sh = group.shared; if (!sh) return;
  inviteDialog({
    mj: false, code: sh.invite || sh.id,
    onRenew: isAdmin() ? async (old) => {
      const code = newCode();
      try {
        await cloud.createPlayerInvite(code, sh.id);
        if (old !== sh.id) cloud.revokePlayerInvite(old).catch(() => {});
        sh.invite = code; toast('Nouveau code joueur : l’ancien ne marche plus');
        shareCodeDialog();
      } catch (e) { toast(e.message || 'Création du code impossible'); }
    } : null,
  });
}

// ---------- Bibliothèque (consultation) ----------
const LIB_SECTIONS = [['armes', 'Armes'], ['armures', 'Armures'], ['materiel', 'Matériel'], ['sorts', 'Sorts'], ['tours', 'Tours'], ['capacites', 'Capacités'], ['regles', 'Règles']];
function viewBiblio() {
  const sec = ui.libSection || 'armes';
  const row = (title, meta, body, search) => `<details class="lib-item" data-search="${esc(R.norm(search))}">
      <summary><b>${esc(title)}</b><span class="lib-meta">${meta}</span></summary>
      <div class="lib-body">${body}</div>
    </details>`;
  const stats = (pairs) => `<div class="w-stats">${pairs.filter(([, v]) => v !== '' && v != null).map(([k, v]) => `<span><small>${k}</small>${esc(v)}</span>`).join('')}</div>`;
  let content = '';
  if (sec === 'armes') {
    content = [['Armes de contact', 'contact'], ['Armes à distance', 'distance']].map(([g, k]) => `<h3>${g}</h3>${L.WEAPONS.filter((w) => w.kind === k).map((w) => row(w.name, `${esc(w.damage)} · ${esc(R.SKILL[w.skill]?.name || '')}`,
      `${stats([['Compétence', R.SKILL[w.skill]?.name], ['Dégâts', w.damage], ['Bonus', w.bonus || 'aucun'], ['FOR min.', w.str || '—'], ['Prise', w.grip], ['Portée', w.range === 'FOR' ? 'FOR m' : w.range === 'FOR×2' ? 'FOR×2 m' : `${w.range} m`], ['Solidité', w.dur || '—'], ['Prix', w.cost]])}<p class="small">${esc(w.features)}</p>`,
      `${w.name} ${w.features} ${R.SKILL[w.skill]?.name}`)).join('')}`).join('');
  }
  if (sec === 'materiel') {
    content = L.GEAR_CATS.map((cat) => `<h3>${cat}</h3>${L.GEAR.filter((x) => x.cat === cat).map((x) => row(x.name,
      `${fmtMoney(x.cu)}${x.item ? ` · enc. ${x.w === 0.25 ? '¼' : x.w || '—'}` : ''}`,
      `${stats([['Prix', fmtMoney(x.cu)], ...(x.item ? [['Encombrement', x.w === 0.25 ? '¼' : x.w || 'ne compte pas']] : [])])}<p class="small">${esc(x.desc)}</p>`,
      `${x.name} ${x.desc} ${cat}`)).join('')}`).join('');
  }
  if (sec === 'armures') {
    content = [['Armures', 'armor'], ['Casques', 'helmet']].map(([g, k]) => `<h3>${g}</h3>${L.ARMORS.filter((a) => a.slot === k).map((a) => row(a.name, `Armure ${a.rating}${R.vsText(a) ? ` (${R.vsText(a)})` : ''} · ${esc(a.cost)}`,
      `${stats([['Valeur', a.rating], ['Prix', a.cost]])}<p class="small">${a.banes ? `Désavantage : ${esc(a.banes)}` : 'Aucun désavantage.'}${R.vsText(a) ? `<br>Règle optionnelle des types de dégâts : ${esc(R.vsText(a))}.` : ''}</p>`, `${a.name} ${a.banes}`)).join('')}`).join('');
  }
  if (sec === 'sorts' || sec === 'tours') {
    const src = sec === 'sorts' ? L.SPELLS : L.TRICKS;
    content = Object.entries(L.SCHOOL_LABEL).map(([k, g]) => {
      const items = src.filter((s) => s.school === k).sort((a, b) => (a.rank || 0) - (b.rank || 0));
      if (!items.length) return '';
      return `<h3>${g}</h3>${items.map((s) => sec === 'tours'
        ? row(s.name, '1 PVol', `<p class="small">${esc(s.desc)}</p>`, `${s.name} ${s.desc}`)
        : row(s.name, `Rang ${s.rank}`, `${stats([['Prérequis', s.prereq], ['Composantes', s.req], ['Incantation', s.time], ['Portée', s.range], ['Durée', s.duration]])}<p class="small">${esc(s.desc)}</p>`, `${s.name} ${s.desc} ${s.prereq}`)).join('')}`;
    }).join('');
  }
  if (sec === 'capacites') {
    content = `<h3>Capacités héroïques</h3>${R.HEROIC.map((h) => row(h.name, `${h.wp ? `${esc(h.wp)} PVol` : 'passive'}${h.combat ? ' · combat' : ''}`,
      `${stats([['Prérequis', h.req], ['Coût', h.wp ? `${h.wp} PVol` : '—']])}<p class="small">${esc(h.desc)}</p>`, `${h.name} ${h.desc} ${h.req}`)).join('')}
      <h3>Capacités innées des peuples</h3>${R.KIN_ABILITIES.map((h) => row(h.name, esc(h.req), `${stats([['Peuple', h.req], ['Coût', h.wp ? `${h.wp} PVol` : '—']])}<p class="small">${esc(h.desc)}</p>`, `${h.name} ${h.desc} ${h.req}`)).join('')}`;
  }
  if (sec === 'regles') {
    // Deux sous-rubriques : combat (chapitre 4) et magie (chapitre 5)
    const sub = ui.ruleSub || 'combat';
    const themes = [...new Set(RULES.map(([t]) => t))].filter((t) => t.startsWith('Magie') === (sub === 'magie'));
    content = `<div class="filters sub">${[['combat', '⚔️ Combat'], ['magie', '✨ Magie']].map(([k, l]) => `<button class="chip ${sub === k ? 'on' : ''}" data-act="ruleSub" data-s="${k}">${l}</button>`).join('')}</div>`
      + themes.map((t) => `<h3>${t.replace(/^Magie : /, '')}</h3>${RULES.filter(([x]) => x === t).map(([, title, meta, html]) => row(title, esc(meta),
      `<div class="small rule">${html}</div>`, `${title} ${meta} ${t} ${html.replace(/<[^>]+>/g, ' ')}`)).join('')}`).join('');
  }
  return `<section class="card biblio">
    <h2>Bibliothèque</h2>
    <div class="filters">${LIB_SECTIONS.map(([k, l]) => `<button class="chip ${sec === k ? 'on' : ''}" data-act="libSection" data-s="${k}">${l}</button>`).join('')}</div>
    <input class="lib-search" id="libSearch" type="search" placeholder="Rechercher…" value="${esc(ui.libSearch || '')}">
    <div class="lib-list">${content}</div>
    <p class="empty lib-none" hidden>Rien ne correspond.</p>
    <p class="small muted hint">${sec === 'regles' ? 'Rappels résumés des chapitres combat et magie : le livre fait foi, et le MJ a le dernier mot.' : 'Noms traduits librement, effets résumés : le livre fait foi. Pour équiper ou apprendre, utilise le Sac ou la Magie.'}</p>
  </section>`;
}
// Filtre la liste sans tout redessiner (garde le clavier ouvert)
function filterLib() {
  const q = R.norm(ui.libSearch || '');
  let shown = 0;
  document.querySelectorAll('.lib-list h3').forEach((h) => {
    let el = h.nextElementSibling; let any = false;
    while (el && el.tagName !== 'H3') { const ok = !q || el.dataset.search.includes(q); el.hidden = !ok; if (ok) { any = true; shown++; } el = el.nextElementSibling; }
    h.hidden = !any;
  });
  const none = document.querySelector('.lib-none'); if (none) none.hidden = shown > 0;
}

// ---------- Magie ----------
function viewMagie(c) {
  const schools = c.skills.filter(R.knowsMagic);
  const prepared = c.spells.filter((s) => s.prepared).length;
  const pmax = R.preparedMax(c);
  const tricks = c.tricks.map((t, i) => `<div class="spell trick">
      <div class="w-head"><b>${esc(t.name)}</b><span class="tag">${esc(schoolName(t.school))}</span><button class="icon-btn small" data-act="editTrick" data-i="${i}" aria-label="Modifier">${icon('edit')}</button></div>
      ${t.desc ? `<div class="small">${esc(t.desc)}</div>` : ''}
      <div class="w-actions"><button class="btn small" data-act="castTrick" data-i="${i}">${icon('bolt')} Lancer (1 PVol)</button></div>
    </div>`).join('') || '<div class="empty">Aucun tour de magie.</div>';
  const spells = c.spells.map((s, i) => `<div class="spell ${s.prepared ? 'prepared' : ''}">
      <div class="w-head"><b>${esc(s.name)}</b><span class="tag">Rang ${esc(s.rank || 1)}</span><span class="tag">${esc(schoolName(s.school))}</span><button class="icon-btn small" data-act="editSpell" data-i="${i}" aria-label="Modifier">${icon('edit')}</button></div>
      <div class="w-stats">
        ${s.time ? `<span><small>Incantation</small>${esc(s.time)}</span>` : ''}
        ${s.range ? `<span><small>Portée</small>${esc(s.range)}</span>` : ''}
        ${s.duration ? `<span><small>Durée</small>${esc(s.duration)}</span>` : ''}
        ${s.req ? `<span><small>Composantes</small>${esc(s.req)}</span>` : ''}
        ${s.prereq ? `<span><small>Prérequis</small>${esc(s.prereq)}</span>` : ''}
        ${s.power ? '' : '<span><small>Niveau de puissance</small>non</span>'}
      </div>
      ${s.desc ? `<div class="small spell-desc">${esc(s.desc)}</div>` : ''}
      <div class="w-actions">
        <button class="btn small" data-act="castSpell" data-i="${i}">${icon('wand')} Lancer</button>
        <button class="chip ${s.prepared ? 'on' : ''}" data-act="prepSpell" data-i="${i}">${s.prepared ? '✓ Préparé' : 'Préparer'}</button>
      </div>
    </div>`).join('') || '<div class="empty">Aucun sort.</div>';

  return `${vitals(c)}
  <div class="grid two">
    <section class="card span-all">
      <h2>Écoles de magie</h2>
      ${schools.length ? `<div class="skills">${schools.map((s) => skillRow(c, s)).join('')}</div>` : '<p class="small muted">Aucune école entraînée. Passe en mode libre et entraîne Animisme, Élémentalisme ou Mentalisme dans la Fiche.</p>'}
      <div class="stats-row two">
        <div class="stat"><div class="sk">PVol</div><div class="sv">${c.wp.cur}<small>/${R.maxWP(c)}</small></div></div>
        <div class="stat ${prepared > pmax ? 'over' : ''}"><div class="sk">Sorts préparés</div><div class="sv">${prepared}<small>/${pmax}</small></div></div>
      </div>
      <p class="small muted hint">Un sort coûte 2 PVol par niveau de puissance. Le nombre de sorts préparés est limité à la chance de base de l’INT.</p>
    </section>
    <section class="card">
      <h2>Tours de magie</h2>
      ${tricks}
      <div class="add-row"><button class="btn ghost small" data-act="editTrick" data-i="-1">${icon('plus')} Ajouter un tour</button></div>
    </section>
    <section class="card">
      <h2>Sorts</h2>
      ${spells}
      <div class="add-row"><button class="btn ghost small" data-act="editSpell" data-i="-1">${icon('plus')} Ajouter un sort</button></div>
    </section>
  </div>`;
}
const schoolName = (id) => R.SKILL[id]?.name || (id === 'general' ? 'Générale' : id || 'Générale');
const schoolOpts = [['general', 'Magie générale'], ...R.MAGIC_SKILLS.map((id) => [id, R.SKILL[id].name])];

// ---------- Sac ----------
const totalCopper = (m) => (+m.or || 0) * 100 + (+m.argent || 0) * 10 + (+m.cuivre || 0);
function viewSac(c) {
  const used = R.encUsed(c); const lim = R.encLimit(c);
  const coin = (k, label, cls) => `<div class="coin ${cls}"><span class="ck">${label}</span>
    <div class="step"><button data-act="money" data-k="${k}" data-d="-1">−</button>${bind(`money.${k}`, c.money[k], 'number')}<button data-act="money" data-k="${k}" data-d="1">+</button></div></div>`;
  const itemRow = (it, i) => `<button class="list-item ${it.worn ? 'worn' : ''}" data-act="editItem" data-i="${i}">
      <span class="badge soft" title="Encombrement">${it.worn ? '—' : (+it.weight || 0) * (+it.qty || 1)}</span>
      <span class="li-main"><div class="li-title">${it.base ? '<span class="base-pin" title="Équipement de base : reste dans le sac">📌</span> ' : ''}${esc(it.name)}${it.worn ? ' <span class="tag worn-tag" title="Porté sur soi : ne compte pas dans l’encombrement">👕 porté</span>' : ''}${+it.qty > 1 ? ` <span class="muted">×${it.qty}</span>` : ''}${gearTag(it)}</div>${it.notes || it.gear || magicOf(it) ? `<div class="li-sub">${esc([it.gear && gearSummary(it.gear), magicSummary(magicOf(it)), it.notes].filter(Boolean).join(' · '))}</div>` : ''}</span>
    </button>`;
  // Équipement par groupes : base 📌, armes et armures, le reste ; dans chaque groupe, ordre alphabétique, ce qui est porté sur soi 👕 à la fin
  const groups = [['base', '📌 Équipement de base'], ['gear', '⚔️ Armes et armures'], ['other', '🎒 Matériel']];
  const groupOf = (it) => (it.base ? 'base' : it.gear || gearOf(it) ? 'gear' : 'other');
  const byGroup = Object.fromEntries(groups.map(([k]) => [k, []]));
  c.items.forEach((it, i) => byGroup[groupOf(it)].push([it, i]));
  const byName = ([a], [b]) => (!!a.worn - !!b.worn) || azKey(a.name || '').localeCompare(azKey(b.name || ''), 'fr', { sensitivity: 'base', numeric: true });
  Object.values(byGroup).forEach((list) => list.sort(byName));
  const items = groups.filter(([k]) => byGroup[k].length).map(([k, label]) => {
    const enc = byGroup[k].reduce((n, [it]) => n + (it.worn ? 0 : (+it.weight || 0) * (+it.qty || 1)), 0);
    return `<div class="inv-group"><h3 class="inv-head"><span>${label}</span><small>encombrement ${+enc.toFixed(2)}</small></h3>${byGroup[k].map(([it, i]) => itemRow(it, i)).join('')}</div>`;
  }).join('') || '<div class="empty">Sac vide.</div>';
  const weapons = c.weapons.map((w, i) => {
    const sk = c.skills.find((s) => s.id === w.skill);
    const bonus = w.bonus ? R.damageBonus(c.attrs[w.bonus]) : '';
    const info = [sk?.name, w.grip, w.range && `portée ${rangeTxt(c, w.range)}`, +w.strReq && `FOR ${w.strReq}`, w.durability && `solidité ${w.durability}`, w.features].filter(Boolean).join(' · ');
    return `<button class="list-item ${w.broken ? 'worn' : ''}" data-act="editWeapon" data-i="${i}">
      <span class="badge dmg-badge" title="Dégâts${bonus ? ` + bonus ${bonus}` : ''}"><b>${esc(w.damage || '—')}</b>${bonus ? `<small>+${bonus}</small>` : ''}</span>
      <span class="li-main"><div class="li-title">${esc(w.name || 'Arme')}${magicMark(w.magic)}${w.broken ? ' <span class="tag bad">brisée</span>' : ''}</div>${info || w.magic ? `<div class="li-sub">${esc([info, magicSummary(w.magic)].filter(Boolean).join(' · '))}</div>` : ''}</span>
    </button>`;
  }).join('') || '<div class="empty">Aucune arme.</div>';
  const armorRow = (k, label) => {
    const a = c[k];
    return `<button class="list-item" data-act="editArmor" data-k="${k}">
      <span class="badge ${a.rating ? '' : 'soft'}" title="Valeur d’armure">${a.rating || 0}</span>
      <span class="li-main"><div class="li-title">${esc(a.name || `${label} : aucun${k === 'armor' ? 'e' : ''}`)}${a.name ? magicMark(a.magic) : ''}</div><div class="li-sub">${esc(armorSub(a))}</div></span>
    </button>`;
  };
  return `<div class="grid two">
    ${outfitsCard(c)}
    <section class="card">
      <h2>Armes à portée de main</h2>
      ${weapons}
      ${c.weapons.length > 3 ? '<p class="small bad">3 armes au plus à portée de main : range les autres dans l’équipement.</p>' : ''}
      <div class="add-row"><button class="btn ghost small" data-act="editWeapon" data-i="-1">${icon('plus')} Ajouter une arme</button></div>
    </section>
    <section class="card">
      <h2>Armure et casque</h2>
      <div class="armor-total"><span>Valeur d’armure</span><b>${R.armorTotal(c)}</b></div>
      ${armorRow('armor', 'Armure')}
      ${armorRow('helmet', 'Casque')}
      <p class="small muted hint">Touche pour changer. Les compétences gênées reçoivent un désavantage automatique.</p>
    </section>
    <section class="card">
      <h2>Bourse</h2>
      <div class="coins">${coin('or', 'Or', 'gold')}${coin('argent', 'Argent', 'silver')}${coin('cuivre', 'Cuivre', 'copper')}</div>
      <p class="small muted hint">1 or = 10 argent = 100 cuivre · total : ${fmtMoney(totalCopper(c.money))}</p>
      <div class="add-row"><button class="btn small" data-act="pay">${icon('coin')} Payer</button><button class="btn small ghost" data-act="earn">${icon('plus')} Recevoir</button></div>
    </section>
    <section class="card">
      <h2>Encombrement</h2>
      <div class="enc ${used > lim ? 'over' : ''}"><b>${used}</b> / ${lim}</div>
      <div class="bar"><i style="width:${lim ? clamp(used / lim * 100, 0, 100) : 0}%"></i></div>
      <p class="small muted">Limite : FOR ÷ 2 (arrondi au supérieur)${c.backpack ? ' + 2 (sac à dos)' : ''}. Les armes à portée de main (3 au plus), l’armure et le casque portés ne comptent pas. 4 rations = 1 objet.${used > lim ? ' <b class="bad">Surchargé : jet de FOR pour avancer.</b>' : ''}</p>
      <label class="check"><input type="checkbox" data-act="toggleBackpack" ${c.backpack ? 'checked' : ''}><span>Sac à dos (+2)</span></label>
    </section>
    <section class="card span-all">
      <h2>Équipement</h2>
      ${items}
      ${unloadButton(c)}
      <div class="add-row"><button class="btn ghost small" data-act="editItem" data-i="-1">${icon('bag')} Choisir dans la liste de matériel</button></div>
      <form class="quick-add" data-form="quickItem"><input name="item" placeholder="Ajouter un objet (ex. Corde, Torche…)"><button class="btn small" type="submit">${icon('plus')}</button></form>
    </section>
    ${wishCard(c)}
    <section class="card">
      <h2>Objets minuscules</h2>
      ${bind('tiny', c.tiny, 'area', 'placeholder="Objets qui ne comptent pas dans l’encombrement (bague, clé, dé…)"')}
    </section>
    <section class="card">
      <h2>Souvenir</h2>
      ${bind('memento', c.memento, 'text', 'placeholder="Un objet chargé de sens"')}
    </section>
  </div>`;
}
function fmtMoney(cu) {
  const o = Math.floor(cu / 100); const a = Math.floor((cu % 100) / 10); const k = cu % 10;
  return [o && `${o} or`, a && `${a} arg.`, k && `${k} cu.`].filter(Boolean).join(' ') || '0';
}

// ---------- Progrès ----------
function viewProg(c) {
  const marked = c.skills.filter((s) => s.mark).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const at18 = c.skills.filter((s) => s.value >= 18);
  const lastUndo = c.log.find((e) => e.undo && !e.undone);
  const log = c.log.slice(0, 60).map((e) => `<div class="log-row ${e.undone ? 'undone' : ''}">
      <span class="log-date">${fmtDate(e.date)}</span><span class="log-txt">${esc(e.label)}</span>
      ${e === lastUndo ? `<button class="icon-btn small" data-act="undo" title="Annuler">${icon('undo')}</button>` : ''}
    </div>`).join('') || '<div class="empty">Rien pour l’instant.</div>';
  return `<div class="grid two">
    <section class="card">
      <h2>Fin de séance</h2>
      <ol class="steps">
        <li>Pendant la partie, chaque <b>Dragon</b> ou <b>Démon</b> coche la compétence utilisée (automatique avec le lanceur de dés).</li>
        <li>Réponds aux questions de fin de séance : chaque « oui » donne une coche à placer.</li>
        <li>Lance les jets d’amélioration : D20 <b>supérieur</b> au niveau de la compétence = +1 (maximum 18).</li>
      </ol>
      <div class="add-row">
        <button class="btn" data-act="endSession">${icon('check')} Questions de fin de séance</button>
        ${ui.guest ? '' : `<button class="btn gold" data-act="advanceRolls" ${marked.length ? '' : 'disabled'}>${icon('d20')} Jets d’amélioration</button>`}
      </div>
      ${ui.guest ? `<p class="small muted">🎭 Tu joues ce personnage à la place de son joueur : réponds aux questions pour lui. C’est <b>son joueur</b> qui placera les coches et fera les jets d’amélioration.</p>${c.pendingMarks ? `<p class="small"><b>${c.pendingMarks}</b> coche${c.pendingMarks > 1 ? 's' : ''} en attente de son joueur.</p>` : ''}`
        : c.pendingMarks ? `<p class="small"><b>${c.pendingMarks}</b> coche${c.pendingMarks > 1 ? 's' : ''} à placer : passe en mode <b>Progression</b> et touche les compétences dans la Fiche. <button class="btn small gold" data-act="setMode" data-m="prog">Placer</button> <button class="btn small" data-act="advice">${icon('star')} Conseil</button></p>` : ''}
      ${ui.guest || ui.mjView ? '' : `<p class="small paths-line">Priorités d’évolution : <b>${esc(pathsLine(c))}</b> <button class="btn small ghost" data-act="paths">Modifier</button></p>`}
      ${isFree() && !ui.guest ? `<div class="marks-adjust"><span class="small">Coches en réserve <small class="muted">(correction en mode libre)</small></span><div class="step"><button data-act="marksAdjust" data-d="-1" ${c.pendingMarks ? '' : 'disabled'} aria-label="Retirer une coche">−</button><span class="val">${+c.pendingMarks || 0}</span><button data-act="marksAdjust" data-d="1" aria-label="Ajouter une coche">+</button></div></div>` : ''}
    </section>
    <section class="card">
      <h2>Compétences cochées</h2>
      ${marked.length ? `<div class="skills">${marked.map((s) => skillRow(c, s)).join('')}</div>` : '<div class="empty">Aucune coche pour l’instant.</div>'}
      ${at18.length ? `<p class="small"><b>Compétence${at18.length > 1 ? 's' : ''} à 18 :</b> ${at18.map((s) => esc(s.name)).join(', ')}. Atteindre 18 donne immédiatement une nouvelle capacité héroïque (dont tu remplis le prérequis).</p>` : ''}
    </section>
    ${trophyCard(c)}
    <section class="card span-all">
      <h2>Historique</h2>
      ${log}
    </section>
  </div>`;
}

// ---------- Carnet ----------
function viewCarnet(c) {
  const free = isFree();
  const ro = (label, val) => `<div class="field"><label>${label}</label><div class="ro">${esc(val || '—')}</div></div>`;
  const identity = free ? `
      <div class="field"><label>Nom</label>${bind('name', c.name)}</div>
      ${F.select('kin', 'Peuple', c.kin, R.KINS.map((k) => [k.key, k.name]), '', 'data-ident')}
      ${c.kin === 'autre' ? `<div class="field"><label>Nom du peuple</label>${bind('kinName', c.kinName)}</div><div class="field"><label>Déplacement de base</label>${bind('kinMove', c.kinMove ?? 10, 'number', 'data-rerender')}</div>` : ''}
      ${F.select('profession', 'Profession', c.profession, R.PROFESSIONS.map((p) => [p.key, p.name]), '', 'data-ident')}
      ${c.profession === 'mage' ? F.select('school', 'École', c.school, [['', '—'], ...Object.entries(R.SCHOOLS).map(([k, s]) => [k, s.name])], '', 'data-ident') : ''}
      ${c.profession === 'autre' ? `<div class="field"><label>Nom de la profession</label>${bind('professionName', c.professionName)}</div>` : ''}
      ${F.select('age', 'Âge', c.age, R.AGES.map((a) => [a.key, a.name]), '', 'data-ident')}
      <div class="field"><label>Bonus PV max</label>${bind('hp.bonus', c.hp.bonus, 'number', 'data-rerender')}</div>
      <div class="field"><label>Bonus PVol max</label>${bind('wp.bonus', c.wp.bonus, 'number', 'data-rerender')}</div>`
    : `${ro('Nom', c.name)}${ro('Peuple', R.kinName(c))}${ro('Profession', R.profName(c))}${ro('Âge', R.AGE[c.age]?.name)}`;
  return `<div class="grid two">
    <section class="card">
      <h2>Identité</h2>
      <div class="fields">${identity}</div>
      ${free ? '' : `<p class="small muted hint">Passe en mode <b>Libre</b> pour changer le nom, le peuple, la profession ou l’âge. <button class="btn small ghost" data-act="setMode" data-m="libre">Mode libre</button></p>`}
    </section>
    <section class="card">
      <h2>Personnalité</h2>
      ${ui.mode === 'normal' ? `<div class="fields">
        <div class="field full"><label>Faiblesse</label><div class="ro ro-text">${esc(c.weakness || '—')}</div></div>
        <div class="field full"><label>Apparence</label><div class="ro ro-text">${esc(c.appearance || '—')}</div></div>
        <div class="field full"><label>Souvenir</label><div class="ro ro-text">${esc(c.memento || '—')}</div></div>
      </div>
      ${ui.guest || ui.mjView ? '' : `<p class="small muted hint">Passe en mode <b>Libre</b> ou <b>Progression</b> pour modifier la personnalité. <button class="btn small ghost" data-act="setMode" data-m="libre">Mode libre</button></p>`}` : `<div class="fields">
        <div class="field full"><label>Faiblesse</label>${bind('weakness', c.weakness, 'area', 'rows="2"')}</div>
        <div class="field full"><label>Apparence</label>${bind('appearance', c.appearance, 'area', 'rows="2"')}</div>
        <div class="field full"><label>Souvenir</label>${bind('memento', c.memento)}</div>
      </div>`}
      <div class="field full paths-field"><label>Priorités d’évolution</label><div class="ro ro-text">${esc(pathsLine(c))}${ui.guest || ui.mjView ? '' : ' <button class="btn small ghost" data-act="paths">Modifier</button>'}</div></div>
    </section>
    <section class="card">
      <h2>Compagnons et relations</h2>
      ${bind('companions', c.companions, 'area', 'placeholder="Compagnons d’aventure, alliés, ennemis…"')}
    </section>
    <section class="card">
      <h2>Notes</h2>
      ${bind('notes', c.notes, 'area', 'rows="8" placeholder="Journal de campagne, indices, dettes…"')}
    </section>
    <section class="card span-all">
      <h2>Personnage</h2>
      <div class="add-row">
        <button class="btn ghost small" data-act="printSheet">${icon('print')} Fiche à imprimer (PDF)</button>
        <button class="btn ghost small" data-act="exportOne">${icon('down')} Exporter ce personnage</button>
        <button class="btn ghost small" data-act="deleteCharacter">${icon('trash')} Supprimer</button>
      </div>
    </section>
  </div>`;
}

// ---------- Meneur de jeu ----------
// Le MJ est un compte désigné dans le groupe partagé (champ « mj » du document du groupe).
// Chaque joueur envoie automatiquement ses fiches COMPLÈTES (notes secrètes, journal perso, PNJ, lieux, croquis)
// dans groups/{code}/mj/{son uid}/… ; la règle Firestore réserve leur lecture au joueur lui-même et au MJ.
const isMJ = () => !!(group.shared?.mj && cloud.uid() === group.shared.mj);
// Administrateur du groupe : son créateur (premier membre pour les groupes créés avant cette version)
const isAdmin = () => !!(group.shared && cloud.uid() && cloud.uid() === group.shared.owner);
const mjSent = new Map();    // id → updatedAt déjà envoyé au MJ
let mjTimer = null; let mjError = ''; let mjFullKey = '';
const mjErrText = (e) => (e?.code === 'permission-denied' ? 'Envoi au MJ refusé par Firebase : ajoute la règle « mj » (voir le manuel)' : e?.message || 'Erreur');
// Images et croquis de mon journal perso (fiche) référencés par un personnage
const mjMediaIds = (c) => [...(c.journal || []).map((s) => s.sketch), ...(c.npcs || []).map((n) => n.photo), ...(c.lieux || []).map((l) => l.photo)].filter(Boolean);
let mjOkAt = 0; let mjRetry = null;
// Personnage de la partie active ? (un personnage sans partie n'est envoyé que si je ne suis pas le MJ de celle-ci)
const inActiveGroup = (c) => !!c.groupId && c.groupId === group.shared?.id;
async function mjSend(c) {
  const g = group.shared?.id;
  if (!g || !group.shared.mj || !cloud.user() || !c) return false;
  if (!inActiveGroup(c)) return true; // personnage d'une autre partie : pas pour ce MJ
  try {
    if (mjSent.get(c.id) !== c.updatedAt) { await cloud.putMJPerso(g, c); mjSent.set(c.id, c.updatedAt); }
    for (const id of mjMediaIds(c)) {
      const m = store.sketch(id);
      if (m && mjSent.get(id) !== m.updatedAt) { await cloud.putMJMedia(g, m); mjSent.set(id, m.updatedAt); }
    }
    mjError = ''; mjOkAt = Date.now();
    return true;
  } catch (e) { mjError = mjErrText(e); return false; }
}
function pushMJ(c) { clearTimeout(mjTimer); mjTimer = setTimeout(async () => { if (!(await mjSend(c))) mjSync(true); }, 3000); }
// Une fois par session (et à chaque changement de groupe ou de MJ) : toutes mes fiches
// En cas d'échec (hors ligne, règle Firebase pas encore en place…), on réessaie toutes les minutes.
function mjSync(force = false) {
  const key = group.shared?.mj && cloud.user() ? `${group.shared.id}/${group.shared.mj}/${cloud.uid()}` : '';
  if (!key || (key === mjFullKey && !force)) return;
  mjFullKey = key;
  (async () => {
    let ok = true;
    for (const c of store.list()) ok = (await mjSend(c)) && ok;
    clearTimeout(mjRetry);
    if (!ok) { mjFullKey = ''; mjRetry = setTimeout(() => mjSync(), 60000); }
    if (ui.tab === 'groupe' && !dlg.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) render();
  })();
}

// ----- Côté MJ : suivi en direct des fiches de chaque joueur -----
const mjData = {};             // uid du joueur → personnages
const mjLive = {};             // id → copie prêtée en cours de jeu (plus récente que la fiche reçue du joueur)
const mjLiveWatches = new Map();
const mjWatches = new Map();   // uid → arrêt du suivi
const mjErrBy = {};            // uid → dernière erreur de lecture
let mjErr = '';
function mjWatch() {
  if (!isMJ()) { mjWatches.forEach((stop) => stop()); mjWatches.clear(); mjLiveWatches.forEach((stop) => stop()); mjLiveWatches.clear(); return; }
  const g = group.shared.id;
  // Personnages prêtés : on suit la copie jouée pour voir PV et états en direct pendant la séance
  const lentIds = new Set((G().persos || []).map((x) => x.id));
  mjLiveWatches.forEach((stop, id) => { if (!lentIds.has(id)) { stop(); mjLiveWatches.delete(id); delete mjLive[id]; } });
  lentIds.forEach((id) => {
    if (mjLiveWatches.has(id)) return;
    mjLiveWatches.set(id, cloud.watchPerso(g, id, (c) => {
      mjLive[id] = c;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (ui.tab === 'mj' && !typing && !dlg.open) render();
    }, () => { delete mjLive[id]; }));
  });
  for (const owner of Object.keys(group.shared.members || {})) {
    if (mjWatches.has(owner)) continue;
    mjWatches.set(owner, cloud.watchMJPersos(g, owner, (list) => {
      mjData[owner] = list; mjErr = ''; delete mjErrBy[owner];
      if (ui.mjView) { const fresh = list.find((x) => x.id === ui.mjView.id); if (fresh) ui.mjView = R.upgradeCharacter(fresh); }
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (['mj'].includes(ui.tab) && !typing && !dlg.open) render();
    }, (e) => {
      // Un suivi refusé s'arrête définitivement : on l'oublie pour le relancer dans 30 s
      mjWatches.delete(owner);
      mjErrBy[owner] = e?.code === 'permission-denied' ? 'lecture refusée par Firebase' : (e?.message || 'erreur');
      setTimeout(() => { if (isMJ()) mjWatch(); }, 30000);
      mjErr = e?.code === 'permission-denied' ? 'Lecture refusée par Firebase : ajoute la règle « mj » (voir le manuel)' : e.message;
      if (ui.tab === 'mj') render();
    }));
  }
}
// Notes secrètes des joueurs sur une session (s), un PNJ (n) ou un lieu (l) : visibles par le MJ seulement
function mjSecrets(kind, id) {
  if (!isMJ()) return [];
  const members = group.shared.members || {};
  return Object.entries(mjData).flatMap(([owner, list]) => (list || []).map((ch) => ({ ch, player: members[owner] || '', t: ch.secret?.[kind]?.[id] })).filter((x) => x.t));
}
// Champ privé du MJ (sessions, PNJ, lieux) : rangé dans son compte, jamais envoyé au groupe
const mjNoteField = (kind, id, ro = '') => (isMJ() && id ? `<div class="field full j-secret mj-own"><label>👑 Notes du MJ <small>visibles par toi seul</small></label><textarea data-mjn="${kind}|${id}" rows="3"${ro} placeholder="Ce que les joueurs ne savent pas…">${esc(store.mjNote(group.shared.id, kind, id))}</textarea></div>` : '');
const mjNoteLine = (kind, id) => { const t = isMJ() ? store.mjNote(group.shared.id, kind, id) : ''; return t ? `<p class="small npc-notes mj-note-line">👑 ${esc(t)}</p>` : ''; };
function mjSecretBlock(kind, id) {
  const list = mjSecrets(kind, id);
  if (!list.length) return '';
  return `<div class="mj-secrets full"><p class="small"><b>👑 Secrets des joueurs</b> <span class="muted">(visibles par toi seul)</span></p>
    ${list.map(({ ch, player, t }) => `<p class="small mj-secret">${charFace(ch.id, ch.name, 'inline', ch)}<b>${esc(ch.name)}</b>${player ? ` <span class="muted">(${esc(player)})</span>` : ''} : ${esc(t)}</p>`).join('')}</div>`;
}
const MJ_SKILLS = ['vigilance', 'esquive', 'discretion', 'fouille', 'persuasion', 'bluff', 'soins'];
function mjCard(ch, player, owner) {
  const hpMax = R.maxHP(ch); const wpMax = R.maxWP(ch);
  const conds = R.ATTRS.filter((a) => ch.conditions?.[a.key]);
  const bar = (cur, max, cls) => `<span class="vbar ${cls}"><i style="width:${max ? clamp(cur / max * 100, 0, 100) : 0}%"></i></span>`;
  const skills = MJ_SKILLS.map((id) => ch.skills.find((s) => s.id === id)).filter(Boolean);
  const weapons = (ch.weapons || []).filter((w) => w.name);
  return `<article class="card mj-card ${ch.hp.cur <= 0 ? 'down' : ''}">
    <div class="mj-head">
      ${ch.portrait ? `<span class="crest photo" style="background-image:url('${rosterThumb(ch) || ch.portrait}')"></span>` : `<span class="crest">${esc((ch.name || '?').charAt(0).toUpperCase())}</span>`}
      <span class="mj-name"><b>${esc(ch.name || 'Sans nom')}</b><small>${esc([R.kinName(ch), R.profName(ch)].filter(Boolean).join(' · '))} · joueur : ${esc(player)}</small></span>
    </div>
    <div class="mj-pools">
      <div><span>PV</span><b class="${ch.hp.cur <= 0 ? 'bad' : ''}">${ch.hp.cur}<small>/${hpMax}</small></b>${bar(ch.hp.cur, hpMax, 'hp')}</div>
      <div><span>PVol</span><b>${ch.wp.cur}<small>/${wpMax}</small></b>${bar(ch.wp.cur, wpMax, 'wp')}</div>
      <div><span>Armure</span><b>${R.armorTotal(ch)}</b></div>
      <div><span>Dépl.</span><b>${R.movement(ch)}</b></div>
    </div>
    ${ch.hp.cur <= 0 ? `<p class="small bad">À 0 PV — jets de mort : ${ch.death?.succ || 0} réussite(s), ${ch.death?.fail || 0} échec(s)</p>` : ''}
    <div class="mj-conds">${ch.music ? '<span class="cond-pill music">♪ Barde</span>' : ''}${conds.map((a) => `<span class="cond-pill">${a.cond}</span>`).join('') || '<span class="small muted">Aucun état</span>'}</div>
    ${weapons.length ? `<p class="small mj-line"><b>Armes</b> ${weapons.map((w) => `${esc(w.name)} (${esc(w.damage || '')})`).join(' · ')}</p>` : ''}
    <p class="small mj-line"><b>Compétences</b> ${skills.map((s) => `${esc(s.name)} ${s.value}`).join(' · ')}</p>
    ${(G().persos || []).some((p) => p.id === ch.id) ? `<p class="small mj-lent">🎭 Prêté au groupe${mjLive[ch.id] && (mjLive[ch.id].updatedAt || 0) > 0 ? ' : les PV et états affichés suivent la partie' : ''}</p>` : ''}
    <div class="add-row"><button class="btn small" data-act="mjOpen" data-u="${owner}" data-id="${ch.id}">${icon('book')} Fiche complète</button><button class="btn small ghost" data-act="mjPrivate" data-u="${owner}" data-id="${ch.id}">🔒 Notes privées</button>
      ${(G().persos || []).some((p) => p.id === ch.id) ? `<button class="btn small ghost" data-act="mjUnlend" data-id="${ch.id}">Ne plus prêter</button>` : `<button class="btn small ghost" data-act="mjLend" data-u="${owner}" data-id="${ch.id}" title="Le joueur est absent : les autres pourront jouer son personnage (mode Jeu)">🎭 Prêter au groupe</button>`}</div>
  </article>`;
}
// Personnage sans fiche (tenu sur papier) : pour info, avec ce que le groupe sait de lui
function mjPersoCard(k) {
  return `<article class="card mj-card mj-paper">
    <div class="mj-head">${k.image ? `<span class="crest photo" style="background-image:url('${k.image}')"></span>` : `<span class="crest">${esc((k.name || '?').charAt(0).toUpperCase())}</span>`}
      <span class="mj-name"><b>${esc(k.name)}</b><small>${esc([[k.kin, k.prof].filter(Boolean).join(', ') || k.role, k.player ? `joueur : ${k.player}` : ''].filter(Boolean).join(' · '))}</small></span></div>
    <p class="small"><span class="tag">📄 Fiche papier</span> <span class="muted">pas de fiche dans l’appli : PV, états et compétences sont chez son joueur</span></p>
    <div class="add-row"><button class="btn small ghost" data-act="gEditCarrier" data-k="${k.id}">${icon('edit')} Modifier</button></div>
  </article>`;
}
function viewMJ() {
  if (!isMJ()) return '<section class="card"><h2>Meneur de jeu</h2><p>Réservé au MJ du groupe.</p></section>';
  const sh = group.shared; const members = sh.members || {};
  const cards = Object.entries(members).flatMap(([owner, name]) => (mjData[owner] || []).map((ch) => mjCard(mjMerged(ch), name, owner))).join('')
    + G().carriers.filter(isPerso).map(mjPersoCard).join('');
  const waiting = Object.entries(members).filter(([owner]) => owner !== cloud.uid() && !(mjData[owner] || []).length).map(([, name]) => name);
  return `<div class="grid mj">
    <section class="card span-all">
      <h2>Meneur de jeu</h2>
      <p class="small muted">Toutes les fiches du groupe « ${esc(sh.name)} », mises à jour en direct, notes privées comprises. Touche « Fiche complète » pour tout voir (lecture seule).</p>
      ${mjErr ? `<p class="small bad">${esc(mjErr)}</p>` : ''}
      <details class="mj-link" ${cards ? '' : 'open'}><summary class="small">État de la liaison : groupe « ${esc(sh.name)} » · code ${esc(sh.id)} · ${Object.keys(members).length} membre(s)</summary>
        ${Object.entries(members).map(([owner, name]) => {
          const list = mjData[owner] || [];
          const last = list.reduce((m, x) => Math.max(m, x.updatedAt || 0), 0);
          const state = owner === cloud.uid() ? '<span class="muted">toi (MJ)</span>'
            : list.length ? `<span class="good">${list.length} fiche${list.length > 1 ? 's' : ''} reçue${list.length > 1 ? 's' : ''}${last ? ` · mise à jour ${fmtWhen(last)}` : ''}</span>`
            : mjErrBy[owner] ? `<span class="bad">${esc(mjErrBy[owner])}</span>`
            : '<span class="muted">aucune fiche reçue : il doit ouvrir l’appli (version à jour), connecté, et voir « ✓ Tes fiches sont à jour chez le MJ » dans l’onglet Groupe</span>';
          return `<p class="small mj-member"><b>${esc(name)}</b> — ${state}</p>`;
        }).join('')}
      </details>
    </section>
    <div class="mj-grid span-all">${cards || '<p class="empty">Aucune fiche reçue pour l’instant.</p>'}</div>
  </div>`;
}
const mjMerged = (ch) => {
  const live = mjLive[ch.id];
  if (!live || (live.updatedAt || 0) <= (ch.updatedAt || 0)) return ch;
  const m = { ...live }; PRIVATE_KEYS.forEach((k) => { if (ch[k] !== undefined) m[k] = ch[k]; });
  return m;
};
const mjChar = (owner, id) => { const ch = (mjData[owner] || []).find((x) => x.id === id); return ch && mjMerged(ch); };
// Notes privées d'un personnage : notes secrètes, journal perso, carnet
function mjPrivateDialog(owner, id) {
  const ch = mjChar(owner, id); if (!ch) return;
  const gj = group.state; const sec = ch.secret || {};
  const line = (label, text) => (text ? `<div class="mj-note"><b>${label}</b><p class="small pre">${esc(text)}</p></div>` : '');
  const secS = Object.entries(sec.s || {}).filter(([, t]) => t).map(([sid, t]) => { const s = gj.journal?.find((x) => x.id === sid); return line(`Session ${s ? `${s.n}${s.title ? ` « ${esc(s.title)} »` : ''}` : '(supprimée)'}`, t); }).join('');
  const secN = Object.entries(sec.n || {}).filter(([, t]) => t).map(([nid, t]) => line(`PNJ ${esc(gj.npcs?.find((x) => x.id === nid)?.name || '?')}`, t)).join('');
  const secL = Object.entries(sec.l || {}).filter(([, t]) => t).map(([pid, t]) => line(`Lieu ${esc(gj.lieux?.find((x) => x.id === pid)?.name || '?')}`, t)).join('');
  const perso = (ch.journal || []).map((s) => line(`Session ${s.n}${s.title ? ` « ${esc(s.title)} »` : ''} (${fmtDay(s.date)})`, [s.summary, s.loot && `Butin : ${s.loot}`, (s.todos || []).filter((t) => !t.done).map((t) => `☐ ${t.t}`).join('\n')].filter(Boolean).join('\n'))).join('');
  openDialog({
    title: `${ch.name} — notes privées`,
    cls: 'history',
    body: `<h3>🔒 Notes secrètes</h3>${secS + secN + secL || '<p class="small muted">Aucune.</p>'}
      <h3>Carnet</h3>${line('Faiblesse', ch.weakness) + line('Notes', ch.notes) + line('Compagnons et relations', ch.companions) || '<p class="small muted">Rien.</p>'}
      <h3>Journal personnel</h3>${perso || '<p class="small muted">Aucune session.</p>'}
      ${(ch.npcs || []).length || (ch.lieux || []).length ? `<p class="small">PNJ perso : ${(ch.npcs || []).map((n) => esc(n.name)).join(', ') || '—'} · Lieux perso : ${(ch.lieux || []).map((l) => esc(l.name)).join(', ') || '—'}</p>` : ''}`,
    actions: [closeBtn],
  });
}

// ----- Personnages prêtés au groupe : jouer le personnage d'un joueur absent -----
// Le joueur coche « Prêter au groupe » : une copie de sa fiche de jeu (sans notes secrètes, journal perso,
// PNJ ni lieux) va dans groups/{code}/media/perso_{id}, tenue à jour à chaque modification.
// Un autre membre peut la jouer en mode Jeu seulement (ui.guest) : ses changements vont dans cette copie,
// et le propriétaire les reprend dès que son appli la voit (PV, objets, compétences cochées…).
const PRIVATE_KEYS = ['secret', 'journal', 'npcs', 'lieux', 'jImportHide', 'party'];
const lendCopy = (c) => { const x = { ...c }; PRIVATE_KEYS.forEach((k) => delete x[k]); return x; };
const ownerName = () => cloud.user()?.displayName || store.userEmail || 'un joueur';
const lentHere = (c) => !!(group.shared && c?.lentTo === group.shared.id);
let lendTimer = null;
let lendWatch = null; let lendWatchId = null;
let guestWatch = null;
const lentDocs = new Set(); // mes personnages dont une copie prêtée existe dans le groupe (prêtés par moi ou par le MJ)
function pushLent(c, now = false) {
  if (!(lentHere(c) || lentDocs.has(c?.id)) || !cloud.user()) return;
  clearTimeout(lendTimer);
  const send = () => cloud.putPerso(group.shared.id, lendCopy(c), ownerName()).catch((e) => toast(media.error() || e.message));
  if (now) send(); else lendTimer = setTimeout(send, 2500);
}
function pushGuest() {
  if (!ui.guest || !group.shared) return;
  clearTimeout(lendTimer);
  const g = ui.guest; const owner = ui.guestOwner;
  lendTimer = setTimeout(() => cloud.putPerso(group.shared.id, lendCopy(g), owner).catch((e) => toast(e.message)), 1500);
}
// Le propriétaire reprend la fiche jouée en son absence (en gardant ses notes privées)
function adoptLent(remote) {
  const local = store.list().find((x) => x.id === remote.id);
  if (!local || (remote.updatedAt || 0) <= (local.updatedAt || 0)) return false;
  const merged = { ...remote };
  PRIVATE_KEYS.forEach((k) => { if (local[k] !== undefined) merged[k] = local[k]; });
  merged.lentTo = local.lentTo;
  store.replaceCharacter(merged);
  return true;
}
// Suivi en direct de mes personnages prêtés (appelé à chaque affichage ; ne fait rien si rien n'a changé)
// Suit la copie prêtée de mon personnage affiché (si le MJ l'a prêtée sans moi, je reprends quand même les changements)
let lentCheckKey = '';
function watchLent() {
  const c = store.current();
  const want = !ui.guest && group.shared && cloud.user() && c ? `${group.shared.id}/${c.id}` : null;
  if (want !== lendWatchId) {
    lendWatch?.(); lendWatch = null; lendWatchId = want;
    if (want) {
      lendWatch = cloud.watchPerso(group.shared.id, c.id, (remote) => {
        lentDocs.add(remote.id);
        if (!adoptLent(remote)) return;
        toast(`${remote.name} a été joué en ton absence : fiche mise à jour`);
        marksReminded = false; setTimeout(remindMarks, 600); // coches gagnées pendant la séance jouée par un autre
        const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
        if (!typing && !dlg.open) render();
      }, () => { lentDocs.delete(c.id); });
    }
  }
  // Une fois par session : mes autres personnages ont-ils été prêtés et joués ?
  const key = group.shared && cloud.user() ? `${group.shared.id}/${cloud.uid()}` : '';
  if (key && key !== lentCheckKey) {
    lentCheckKey = key;
    (async () => {
      for (const x of store.list()) {
        try {
          const got = await cloud.getPerso(group.shared.id, x.id);
          if (got) { lentDocs.add(x.id); if (adoptLent(got.c)) toast(`${got.c.name} a été joué en ton absence : fiche mise à jour`); }
        } catch { /* hors ligne ou règle absente : on réessaiera au prochain lancement */ }
      }
    })();
  }
}
async function lendToggle(c, on) {
  const g = group.shared; if (!g) return;
  if (!cloud.user()) { toast('Connecte-toi d’abord (le nuage en haut)'); return; }
  if (on) {
    c.lentTo = g.id; c.updatedAt = Date.now(); store.save();
    try { await cloud.putPerso(g.id, lendCopy(c), ownerName()); } catch (e) { delete c.lentTo; store.save(); toast(media.error() || e.message); render(); return; }
    group.apply({ t: 'p:lend', perso: { id: c.id, name: c.name, owner: ownerName(), sub: [R.kinName(c), R.profName(c)].filter(Boolean).join(' · ') } }, c.name);
    toast(`${c.name} est prêté au groupe`);
  } else {
    delete c.lentTo; c.updatedAt = Date.now(); store.save();
    cloud.deletePerso(g.id, c.id).catch(() => {});
    group.apply({ t: 'p:unlend', id: c.id }, c.name);
    toast(`${c.name} n’est plus prêté`);
  }
  render();
}
async function guestStart(id) {
  const g = group.shared; if (!g) return;
  try {
    const got = await cloud.getPerso(g.id, id);
    if (!got) { toast('Ce personnage n’est plus prêté'); return; }
    ui.guest = R.upgradeCharacter(got.c); ui.guestOwner = got.owner; ui.mode = 'normal';
    guestWatch?.();
    // Le propriétaire revient et modifie sa fiche, ou arrête de la prêter
    guestWatch = cloud.watchPerso(g.id, id, (remote) => {
      if (!ui.guest || ui.guest.id !== remote.id || (remote.updatedAt || 0) <= (ui.guest.updatedAt || 0)) return;
      ui.guest = R.upgradeCharacter(remote);
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (!typing && !dlg.open) render();
    }, () => { if (ui.guest?.id === id) { guestEnd(); toast('Ce personnage n’est plus prêté'); } });
    render(); window.scrollTo(0, 0);
    toast(`Tu joues ${ui.guest.name} à la place de ${got.owner || 'son joueur'}`);
  } catch (e) { toast(media.error() || e.message); }
}
function guestEnd() {
  if (ui.guest) { clearTimeout(lendTimer); cloud.putPerso(group.shared.id, lendCopy(ui.guest), ui.guestOwner).catch(() => {}); }
  guestWatch?.(); guestWatch = null;
  ui.guest = null; ui.guestOwner = '';
  render();
}

// ----- Prêt par l'administrateur : il lui faut la fiche de jeu du joueur absent -----
// Chaque joueur envoie une copie de jeu (lendCopy) de ses personnages du groupe dans groups/{code}/play/{son uid}/…,
// lisible par lui, l'administrateur et le MJ seulement (règle « play », voir le README).
// Inutile si je suis moi-même l'administrateur, ou si l'administrateur est aussi le MJ (il a déjà les fiches complètes).
const playSent = new Map(); // id → updatedAt déjà envoyé
let playTimer = null; let playRetry = null; let playKey = '';
const playNeeded = () => { const sh = group.shared; return !!(sh?.owner && cloud.user() && sh.owner !== cloud.uid() && sh.owner !== sh.mj); };
async function playSend(c) {
  if (!playNeeded() || !c || c.stub || !inActiveGroup(c)) return true;
  if (playSent.get(c.id) === c.updatedAt) return true;
  try { await cloud.putPlayPerso(group.shared.id, lendCopy(c)); playSent.set(c.id, c.updatedAt); return true; } catch { return false; }
}
function pushPlay(c) { clearTimeout(playTimer); playTimer = setTimeout(async () => { if (!(await playSend(c))) playSync(true); }, 3000); }
// Une fois par session (et à chaque changement de groupe, d'administrateur ou de MJ) : toutes mes fiches du groupe ;
// en cas d'échec (hors ligne, règle pas encore en place), on réessaie toutes les minutes
// Groupes anciens : l'administrateur (le premier membre) n'est pas écrit dans le document du groupe.
// La règle « play » lit ce champ « owner » : l'appli de l'administrateur l'enregistre une fois.
const ownerFixed = new Set();
function saveOwner() {
  const sh = group.shared;
  if (!sh || !('ownerSaved' in sh) || !isAdmin() || sh.ownerSaved === cloud.uid() || ownerFixed.has(sh.id)) return;
  ownerFixed.add(sh.id);
  cloud.setGroupOwner(sh.id, cloud.uid()).catch(() => ownerFixed.delete(sh.id));
}
function playSync(force = false) {
  saveOwner();
  const sh = group.shared;
  const key = playNeeded() ? `${sh.id}/${sh.owner}/${sh.mj || ''}/${cloud.uid()}` : '';
  if (!key || (key === playKey && !force)) return;
  playKey = key;
  (async () => {
    let ok = true;
    for (const c of store.list()) ok = (await playSend(c)) && ok;
    clearTimeout(playRetry);
    if (!ok) { playKey = ''; playRetry = setTimeout(() => playSync(), 60000); }
  })();
}
const adminAuthor = () => `${store.current()?.name || ownerName()} (administrateur)`;
// L'administrateur prête le personnage d'un joueur absent (annoncé dans la liste du groupe)
async function adminLend(cid) {
  const sh = group.shared; const x = G().roster?.[cid]; if (!sh || !x) return;
  if (!cloud.user()) { toast('Connecte-toi d’abord (le nuage en haut)'); return; }
  let ch = null;
  try {
    ch = (isMJ() && mjChar(x.owner, cid)) || await cloud.getPlayPerso(sh.id, x.owner, cid);
  } catch (e) {
    toast(e?.code === 'permission-denied' ? 'Lecture refusée par Firebase : ajoute la règle « play » (voir le README)' : (media.error() || e.message)); return;
  }
  if (!ch) { toast(`La fiche de ${x.name} n’est pas encore arrivée : ${x.player || 'son joueur'} doit ouvrir l’appli une fois`); return; }
  const player = x.player || sh.members?.[x.owner] || 'son joueur';
  try {
    await cloud.putPerso(sh.id, lendCopy(ch), player);
    group.apply({ t: 'p:lend', perso: { id: cid, name: ch.name, owner: player, sub: [R.kinName(ch), R.profName(ch)].filter(Boolean).join(' · ') } }, adminAuthor());
    toast(`${ch.name} est prêté au groupe`); render();
  } catch (e) { toast(media.error() || e.message); }
}

// ----- Historique des modifications (à la demande : menu ⋮ ou bouton discret) -----
const LOG_CATS = {
  caisse: ['Caisse', '🪙'], comptes: ['Comptes', '🏦'], materiel: ['Matériel', '🎒'], vente: ['Ventes', '🏷️'], achats: ['Achats', '🛒'], notes: ['Notes', '📝'],
  session: ['Sessions', '📖'], pnj: ['PNJ', '👤'], lieu: ['Lieux', '📍'], piste: ['Pistes', '☑️'], persos: ['Personnages prêtés', '🎭'], autre: ['Autre', '•'],
};
const JOURNAL_CATS = ['session', 'pnj', 'lieu', 'piste'];
// Type d'une ligne (les plus anciennes n'en avaient pas : on le devine d'après le texte)
function logCat(e) {
  if (e.cat && e.cat !== 'j' && LOG_CATS[e.cat]) return e.cat;
  const t = e.text ?? e.label ?? '';
  if (/^(Nouveau PNJ|PNJ)/.test(t)) return 'pnj';
  if (/^(Nouveau lieu|Lieu )/.test(t)) return 'lieu';
  if (/^Piste/.test(t)) return 'piste';
  if (e.cat === 'j' || /^(Journal|Session)/.test(t)) return 'session';
  if (/^(Vente|Annulé : Vente)/.test(t)) return 'vente';
  if (/compte|Dépôt|Retrait|Remboursement|Paiement|Emprunt|Prêt|nous rembourse|dette/i.test(t)) return 'comptes';
  if (/^Notes du groupe/.test(t)) return 'notes';
  if (e.amount) return 'caisse';
  return 'materiel';
}
function historyDialog(filter = 'all') {
  let f = filter; let limit = 100;
  const draw = () => {
    const g = G();
    const sorted = [...g.log].sort((a, b) => b.date - a.date); // du plus récent au plus ancien
    const all = sorted.map((e) => ({ e, cat: logCat(e) }));
    const present = new Set(all.map((x) => x.cat));
    const chips = [['all', 'Tout'], ...Object.entries(LOG_CATS).filter(([k]) => present.has(k)).map(([k, [l, i]]) => [k, `${i} ${l}`])];
    if (JOURNAL_CATS.some((k) => present.has(k))) chips.splice(1, 0, ['journal', '📖 Tout le journal']);
    const keep = (x) => f === 'all' || x.cat === f || (f === 'journal' && JOURNAL_CATS.includes(x.cat));
    const list = all.filter(keep);
    const lastUndo = sorted.find((e) => e.undo && !e.undone);
    const rows = list.slice(0, limit).map(({ e, cat }) => {
      const [label, ico] = LOG_CATS[cat];
      return `<div class="log-row hist-row ${e.undone ? 'undone' : ''} ${e.pending ? 'pending' : ''}">
        <span class="log-date">${fmtWhen(e.date)}</span>
        <span class="hist-tag" title="${label}">${ico}</span>
        <span class="log-txt">${e.pending ? '⏳ ' : ''}${esc(e.text ?? e.label ?? '')}${e.who ? ` <span class="muted">· ${esc(e.who)}</span>` : ''}</span>
        <span class="log-amt ${e.sign === 0 ? 'muted' : e.sign < 0 ? 'bad' : 'good'}">${e.amount ? `${e.sign === 0 ? '' : e.sign < 0 ? '−' : '+'}${fmtMoney(e.amount)}` : ''}</span>
        ${e === lastUndo ? `<button type="button" class="icon-btn small" data-undo="${e.id}" title="Annuler cette modification">${icon('undo')}</button>` : '<span></span>'}
      </div>`;
    }).join('') || '<div class="empty">Aucune modification de ce type.</div>';
    openDialog({
      title: 'Historique des modifications',
      cls: 'history',
      body: `<div class="filters hist-filters">${chips.map(([k, l]) => `<button type="button" class="chip ${f === k ? 'on' : ''}" data-hf="${k}">${l}</button>`).join('')}</div>
        <p class="small muted">${group.shared ? `Groupe « ${esc(group.shared.name)} » : qui a modifié quoi, du plus récent au plus ancien.` : 'Ton groupe personnel, du plus récent au plus ancien.'} Seule la dernière action annulable peut être annulée (↶). Les notes secrètes n’y figurent jamais.</p>
        <div class="hist-list">${rows}</div>
        ${list.length > limit ? '<div class="add-row center-row"><button type="button" class="btn ghost small" data-hmore>Afficher plus</button></div>' : ''}`,
      actions: [closeBtn],
      onOpen: (form) => {
        form.querySelectorAll('[data-hf]').forEach((b) => { b.onclick = () => { f = b.dataset.hf; limit = 100; draw(); }; });
        form.querySelector('[data-hmore]')?.addEventListener('click', () => { limit += 200; draw(); });
        form.querySelector('[data-undo]')?.addEventListener('click', (ev) => { A.gUndo({ dataset: { id: ev.currentTarget.dataset.undo } }); draw(); });
      },
    });
  };
  draw();
}

// ---------- Journal : une page par session (rubriques, pistes, PNJ, croquis au stylet) ----------
// Deux sources, même code : le journal personnel (dans la fiche) ou celui du groupe partagé (tout le monde
// le lit et le complète). Toute modification est une opération (journal-ops.js) : appliquée à la fiche,
// ou envoyée au groupe comme la caisse (avec son auteur, en attente hors ligne).
// Images et croquis : media.js (sur l'appareil, ou groups/{code}/media pour le groupe).
const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDay = (iso) => { const d = iso ? new Date(`${iso}T12:00`) : null; return d && !isNaN(d) ? d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
const jShared = () => !!group.shared;
// « ✎ Jorunda · 25 nov., 14:02 » : dernier auteur d'un champ (journal partagé)
const jEd = (o, f) => (group.shared && o?.ed?.[f] ? `<small class="j-ed" title="Dernière modification">✎ ${esc(o.ed[f].by)} · ${fmtWhen(o.ed[f].at)}</small>` : '');
const J = () => (jShared() ? group.state : C());
// Session passée : en lecture seule, sauf si on demande à la modifier (bouton « Modifier »)
const jLocked = (s) => !!s?.date && s.date < todayISO() && ui.jUnlock !== s.id;
function jApply(op, rerender = true) {
  try {
    if (jShared()) { group.apply({ ...op, by: author(), at: Date.now() }, author()); if (rerender) render(); } else { applyJournalOp(C(), op); commit(rerender); }
    return true;
  } catch (e) { toast(e.message); return false; }
}
// Champ de texte du journal : enregistré après une pause de frappe, et à la sortie du champ
const jField = (sid, field, val, attrs = '', area = false) => (area
  ? `<textarea data-jf="${sid}|${field}" ${attrs}>${esc(val || '')}</textarea>`
  : `<input data-jf="${sid}|${field}" value="${esc(val || '')}" ${attrs}>`);
const jTimers = new Map();
function jSave(el, now) {
  clearTimeout(jTimers.get(el)); jTimers.delete(el);
  const save = () => {
    const value = jGuard(el); if (value === null) return;
    if (el.dataset.jf) { const [sid, field] = el.dataset.jf.split('|'); if (field === 'date') ui.jUnlock = sid; jApply({ t: 'j:set', sid, field, value }, now && ['title', 'date'].includes(field)); }
    if (el.dataset.jt) { const [sid, tid] = el.dataset.jt.split('|'); jApply({ t: 'j:todoSet', sid, tid, v: { t: value } }, false); }
  };
  if (now) save(); else jTimers.set(el, setTimeout(save, 1200));
}

// ---------- Édition partagée (journal du groupe, notes du groupe) ----------
// 1. Mise à jour en direct sans toucher au champ en cours de saisie ; 2. présence « ✎ Léa écrit… » ;
// 3. protection : un texte modifié par un autre pendant que j'écrivais n'est pas écrasé (les deux versions sont gardées).
const jKey = (el) => (el?.dataset?.jf ? `jf:${el.dataset.jf}` : el?.dataset?.jt ? `jt:${el.dataset.jt}` : '');
function jRemote(el) {
  const s = group.state; if (!s?.journal) return null;
  if (el.dataset.jf) { const [sid, f] = el.dataset.jf.split('|'); const x = s.journal.find((y) => y.id === sid); return x ? (x[f] ?? '') : null; }
  if (el.dataset.jt) { const [sid, tid] = el.dataset.jt.split('|'); const t = s.journal.find((y) => y.id === sid)?.todos?.find((y) => y.id === tid); return t ? (t.t ?? '') : null; }
  return null;
}
function jRemoteBy(el) {
  if (!el.dataset.jf) return '';
  const [sid, f] = el.dataset.jf.split('|');
  return group.state?.journal?.find((y) => y.id === sid)?.ed?.[f]?.by || '';
}
// Deux versions d'un texte : la sienne d'abord, puis la mienne
function mergeText(theirs, mine, line = false) {
  const t = (theirs || '').trim(); const m = (mine || '').trim();
  if (!t || t === m || m.includes(t)) return mine;
  if (!m || t.includes(m)) return theirs;
  return line ? `${t} / ${m}` : `${t}\n\n— Version de ${author()} :\n${m}`;
}
// Fiche (PNJ, lieu) enregistrée : seuls les champs que j'ai changés partent ; un champ changé aussi par un autre garde les deux versions
function protectEdit(orig, now, v, edKey) {
  const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
  const out = {}; let clash = false;
  for (const k of Object.keys(v)) {
    if (same(v[k], orig[k])) continue; // je n'y ai pas touché : on garde la version actuelle (peut-être celle d'un autre)
    let val = v[k];
    if (jShared() && now && !same(now[k], orig[k]) && !same(now[k], val)) {
      clash = true;
      if (typeof val === 'string' && typeof now[k] === 'string' && !['attitude', 'kind', 'photo', 'portrait'].includes(k)) val = mergeText(now[k], val, k !== 'notes');
    }
    out[k] = val;
  }
  if (clash) toast(`${now?.ed?.[edKey]?.by || 'Un autre membre'} a modifié cette fiche pendant que tu écrivais : les deux versions sont gardées`);
  return out;
}
const jBase = new Map(); // champ → valeur du groupe au début de ma saisie (ou à mon dernier envoi)
// Valeur à envoyer (null : rien à envoyer) ; fusionne si quelqu'un a changé le champ pendant que j'écrivais
function jGuard(el) {
  if (!jShared()) return el.value;
  const k = jKey(el); const base = jBase.get(k); const remote = jRemote(el);
  if (remote === null) return el.value;
  if (base !== undefined && el.value === base) return null; // rien changé depuis mon dernier envoi
  let value = el.value;
  if (base !== undefined && remote !== base && remote !== value) {
    const date = el.dataset.jf?.endsWith('|date');
    value = date ? value : mergeText(remote, value, el.tagName === 'INPUT');
    const by = jRemoteBy(el) || 'Un autre membre';
    toast(date ? `${by} avait aussi changé la date : la tienne est gardée` : `${by} a modifié ce champ pendant que tu écrivais : les deux versions sont gardées`);
    if (el.isConnected && value !== el.value) { el.value = value; if (document.activeElement === el) el.setSelectionRange?.(value.length, value.length); }
  }
  jBase.set(k, value);
  return value;
}
// Le groupe a changé pendant que j'écris : on met à jour les autres champs du journal, pas le mien
let renderLater = false;
function liveJournalUpdate() {
  const act = document.activeElement;
  $app.querySelectorAll('[data-jf], [data-jt]').forEach((el) => {
    if (el === act) return;
    const v = jRemote(el);
    if (v !== null && el.value !== v && !jTimers.has(el)) el.value = v;
  });
  renderLater = true; // nouveaux éléments (pistes, PNJ…) : redessinés quand je quitte le champ
}
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
document.addEventListener('pointerup', () => { pointerDown = false; }, true);
document.addEventListener('pointercancel', () => { pointerDown = false; }, true);
function renderWhenIdle() {
  setTimeout(() => {
    if (!renderLater) return;
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if (typing || dlg.open || document.querySelector('.sketch.full')) return;
    if (pointerDown) { renderWhenIdle(); return; } // un clic est en cours : ne pas remplacer le bouton sous le doigt
    renderLater = false; render();
  }, 300);
}
// Présence : qui écrit où
let presList = []; let presStop = null; let presGid = null; let presMine = null;
function presWatch() {
  const g = group.shared?.id || null;
  if (g === presGid || (g && !cloud.user())) return;
  presStop?.(); presStop = null; presGid = g; presList = [];
  if (g) presStop = cloud.watchPresence(g, (l) => { presList = l; presShow(); }, () => {});
}
function presSet(key, force = false) {
  const g = group.shared?.id; if (!g || !key || !cloud.user()) return;
  if (!force && presMine?.key === key && Date.now() - presMine.at < 8000) return;
  presMine = { key, at: Date.now(), g };
  cloud.setPresence(g, key, author()).catch(() => {});
}
function presClear() {
  if (!presMine) return;
  const { g } = presMine; presMine = null;
  cloud.clearPresence(g).catch(() => {});
}
setInterval(() => { if (presMine) presSet(presMine.key, true); presShow(); }, 10000);
window.addEventListener('pagehide', presClear);
function presShow() {
  document.querySelectorAll('.pres-badge').forEach((b) => b.remove());
  const now = Date.now(); const me = cloud.uid();
  for (const p of presList) {
    if (!p.field || p.uid === me || now - (p.at || 0) > 15000) continue;
    const i = p.field.indexOf(':'); const kind = p.field.slice(0, i); const id = p.field.slice(i + 1);
    const sel = kind === 'jf' ? `[data-jf="${CSS.escape(id)}"]` : kind === 'jt' ? `[data-jt="${CSS.escape(id)}"]` : null;
    const make = () => { const b = document.createElement('span'); b.className = 'pres-badge'; b.textContent = `✎ ${p.name || 'Quelqu’un'} écrit…`; return b; };
    if (sel) document.querySelectorAll(sel).forEach((el) => el.before(make()));
    document.querySelectorAll(`[data-pres="${CSS.escape(p.field)}"]`).forEach((el) => el.append(make()));
  }
}
dlg.addEventListener('close', presClear);

const sessionText = (s, j) => [s.title, s.summary, s.npcs, s.places, s.loot, C()?.secret?.s?.[s.id], ...(s.todos || []).map((t) => t.t), ...(s.npcIds || []).map((id) => npcOf(j, id)?.name), ...(s.placeIds || []).map((id) => placeOf(j, id)?.name)].join(' ');
const J_FIELDS = [['places', 'Lieux', 'Villages, ruines, chemins…', 3], ['loot', 'Butin et récompenses', 'Pièces, objets trouvés, promesses…', 3]];
// PNJ : registre du journal (j.npcs), relié aux sessions (session.npcIds)
const NPC_ATT = { ami: ['Allié', 'good'], neutre: ['Neutre', ''], hostile: ['Hostile', 'bad'], inconnu: ['Inconnu', 'muted'] };
const npcOf = (j, id) => j.npcs.find((n) => n.id === id);
// PNJ mort : 💀 devant son nom, partout où il apparaît
const npcName = (n) => `${n.dead ? '💀 ' : ''}${esc(n.name)}`;
const deathLine = (j, n) => { const x = n.deathSid ? j.journal.find((y) => y.id === n.deathSid) : null; return `💀 Mort${x ? ` (session ${x.n})` : ''}${n.deathNote ? ` : ${esc(n.deathNote)}` : ''}`; };
const npcSessions = (j, id) => j.journal.filter((s) => (s.npcIds || []).includes(id)).sort((a, b) => a.n - b.n);
// Lieux où se trouve un PNJ (la liste est tenue par le lieu : lieu.npcIds)
const npcPlaces = (j, id) => (j.lieux || []).filter((l) => (l.npcIds || []).includes(id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
const placeChip = (l) => `<button class="chip" data-act="placeOpen" data-id="${l.id}">${(PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1]} ${esc(l.name)}</button>`;
// Image d'un PNJ : rangée à part (media) ; les toutes premières vignettes restaient dans la fiche (portrait)
const npcImg = (n) => (n.photo && media.get(n.photo)?.image) || n.portrait || '';
const npcFace = (n, cls = '') => (npcImg(n) ? `<span class="npc-face ${cls}" style="background-image:url('${npcImg(n)}')"></span>`
  : `<span class="npc-face ${cls} initial">${esc((n.name || '?').trim().charAt(0).toUpperCase())}</span>`);
function npcCards(j) {
  if (!j.npcs.length) return '<div class="empty">Aucun PNJ pour l’instant. Crée-les ici ou depuis une session (« PNJ rencontrés »).</div>';
  return `<div class="npc-grid">${[...j.npcs].sort((a, b) => !!a.dead - !!b.dead || a.name.localeCompare(b.name, 'fr')).map((n) => {
    const [att, cls] = NPC_ATT[n.attitude] || NPC_ATT.inconnu;
    const seen = npcSessions(j, n.id); const at = npcPlaces(j, n.id);
    return `<article class="npc-card ${n.dead ? 'dead' : ''}" data-pres="npc:${n.id}" data-search="${esc(R.norm([n.name, n.role, n.place, n.notes, n.dead ? 'mort' : '', n.deathNote, ...at.map((l) => l.name)].join(' ')))}">
      <button class="npc-main" data-act="npcOpen" data-id="${n.id}">
        ${npcFace(n)}
        <span class="npc-txt"><b>${npcName(n)}</b><small>${esc(n.role || '')}</small></span>
        ${n.dead ? '<span class="tag npc-att dead">Mort</span>' : `<span class="tag npc-att ${cls}">${att}</span>`}
      </button>
      ${n.dead ? `<p class="small npc-death">${deathLine(j, n)}</p>` : ''}
      ${at.length ? `<div class="npc-seen"><small class="muted">Se trouve à :</small>${at.map(placeChip).join('')}</div>` : ''}
      ${n.place ? `<p class="small npc-place">📍 ${esc(n.place)}</p>` : ''}
      ${n.notes ? `<p class="small npc-notes">${esc(n.notes)}</p>` : ''}
      ${group.shared && C().secret?.n?.[n.id] ? `<p class="small npc-notes npc-secret">🔒 ${esc(C().secret.n[n.id])}</p>` : ''}
      ${mjNoteLine('n', n.id)}
      ${mjSecretBlock('n', n.id)}
      ${jEd(n, 'fiche')}
      ${seen.length ? `<div class="npc-seen"><small class="muted">Rencontré :</small>${seen.map((s) => `<button class="chip" data-act="jGoSession" data-id="${s.id}" title="${esc(s.title || '')}">S${s.n}</button>`).join('')}</div>` : ''}
    </article>`;
  }).join('')}</div>`;
}
// Fiche d'un PNJ (création si npc est null ; linkTo : identifiant de la session à laquelle le relier)
function npcDialog(npc, linkTo = null) {
  const j = J(); const isNew = !npc;
  const cur = npc ? { ...npc } : { name: '', role: '', place: '', attitude: 'inconnu', notes: '', portrait: '' };
  const img = npc ? npcImg(npc) : '';
  const seen = npc ? npcSessions(j, npc.id) : [];
  if (npc && jShared()) setTimeout(() => { presSet(`npc:${npc.id}`, true); presShow(); });
  openDialog({
    title: isNew ? 'Nouveau PNJ' : cur.name,
    cls: 'npc-dlg',
    body: `${npc ? `<p class="pres-slot" data-pres="npc:${npc.id}"></p>` : ''}<div class="npc-dlg-top">
        <div class="npc-photo-col">
          <button type="button" class="npc-photo" data-npc-photo title="${img ? 'Voir en grand' : 'Ajouter une image'}">${img ? `<img src="${img}" alt="">` : `<span>${icon('plus')}<small>Image</small></span>`}</button>
          <div class="npc-photo-btns">
            ${canCamera() ? `<button type="button" class="btn small ghost" data-npc-pick="cam" title="Prendre une photo">${icon('camera')}</button>` : ''}
            <button type="button" class="btn small ghost" data-npc-pick="file" title="Choisir une image">${icon('plus')}</button>
          </div>
        </div>
        <div class="fields">
          ${F.text('name', 'Nom', cur.name, 'full', 'autofocus placeholder="Ex. Maître Ulwar"')}
          ${F.text('role', 'Rôle, métier', cur.role, 'full', 'placeholder="Ex. Charpentier, chef du village…"')}
        </div>
      </div>
      <div class="fields">
        ${F.select('attitude', 'Attitude envers le groupe', cur.attitude, Object.entries(NPC_ATT).map(([k, [l]]) => [k, l]))}
        ${F.text('place', j.lieux.length ? 'Où le trouver (précision)' : 'Où le trouver', cur.place, '', 'placeholder="Ex. Atelier près du port"')}
        ${F.area('notes', group.shared ? 'Notes (partagées avec le groupe)' : 'Notes', cur.notes)}
        ${group.shared && !C().stub ? `<div class="field full j-secret"><label>🔒 Mes notes secrètes <small>visibles par toi${group.shared?.mj ? " et le MJ" : " seul"}</small></label><textarea name="secret" rows="2">${esc(C().secret.n[npc?.id] || '')}</textarea></div>` : ''}
      </div>
      ${j.lieux.length ? `<p class="small"><b>Se trouve à</b> <span class="muted">(lieux du journal)</span></p><div class="place-npcs">${[...j.lieux].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((l) => `<label class="check"><input type="checkbox" name="pl_${l.id}" ${npc && (l.npcIds || []).includes(npc.id) ? 'checked' : ''}><span>${(PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1]} ${esc(l.name)}</span></label>`).join('')}</div>` : ''}
      ${isMJ() ? `<div class="field full j-secret mj-own"><label>👑 Notes du MJ <small>visibles par toi seul</small></label><textarea name="mjnote" rows="3">${esc(npc ? store.mjNote(group.shared.id, 'n', npc.id) : '')}</textarea></div>` : ''}
      ${npc ? mjSecretBlock('n', npc.id) : ''}
      ${seen.length ? `<p class="small muted">Rencontré : ${seen.map((s) => `Session ${s.n}${s.title ? ` (${esc(s.title)})` : ''}`).join(', ')}</p>` : ''}
      ${npc ? `<label class="check"><input type="checkbox" name="dead" ${cur.dead ? 'checked' : ''}><span>💀 <b>Mort</b>${jShared() ? ' (annoncé dans l’historique du groupe)' : ''}</span></label>
      <div class="fields death-fields" ${cur.dead ? '' : 'hidden'}>
        ${F.text('deathNote', 'Comment, par qui (facultatif)', cur.deathNote || '', '', 'placeholder="Ex. Tué par Fermer au gué"')}
        ${F.select('deathSid', 'Pendant la session', cur.dead ? cur.deathSid || '' : (ui.jSession || [...j.journal].sort((a, b) => b.n - a.n)[0]?.id || ''), [['', '—'], ...[...j.journal].sort((a, b) => b.n - a.n).map((x) => [x.id, `Session ${x.n}${x.title ? ` — ${x.title}` : ''}`])])}
      </div>` : ''}
      ${img ? '<label class="check"><input type="checkbox" name="noPhoto"><span>Retirer l’image</span></label>' : ''}
      <div class="npc-zoom" hidden><img alt=""><small>Touche pour fermer</small></div>`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        setTimeout(() => confirmDialog('Supprimer le PNJ', `Supprimer la fiche de ${esc(npc.name)} ? Il sera retiré des sessions où il apparaît.`, 'Supprimer', () => {
          if (npc.photo) media.remove(npc.photo);
          jApply({ t: 'j:npcDel', nid: npc.id });
        }));
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Donne un nom au PNJ'); return false; }
        const v = { name, role: f.role.value.trim(), place: f.place.value.trim(), attitude: f.attitude.value, notes: f.notes.value.trim() };
        if (f.noPhoto?.checked) {
          if (cur.photo) media.remove(cur.photo);
          Object.assign(v, { photo: null, portrait: '' });
        } else if (f.dataset.photo) {
          // Nouvelle image : rangée à part, le journal ne garde que son identifiant
          const id = cur.photo || R.uid();
          media.put({ id, image: f.dataset.photo }, C().id).catch(() => toast(media.error() || 'Image non envoyée'));
          Object.assign(v, { photo: id, portrait: '' });
        }
        const nid = npc?.id || R.uid();
        if (f.mjnote) store.setMjNote(group.shared.id, 'n', nid, f.mjnote.value.trim());
        // Note secrète : gardée dans ta fiche, jamais envoyée au groupe
        if (f.secret) { const c = C(); const t = f.secret.value.trim(); if (t) c.secret.n[nid] = t; else delete c.secret.n[nid]; c.updatedAt = Date.now(); store.save(); }
        if (isNew) jApply({ t: 'j:npcAdd', npc: { id: nid, ...v }, sid: linkTo });
        else { const p = protectEdit(cur, npcOf(J(), nid), v, 'fiche'); if (Object.keys(p).length) jApply({ t: 'j:npcSet', nid, v: p }); }
        // Mort : une opération à part, pour l'annoncer dans l'historique
        if (npc && f.dead) {
          const d = { dead: f.dead.checked, note: f.dead.checked ? f.deathNote.value.trim() : '', sid: f.dead.checked ? f.deathSid.value : '' };
          if (d.dead !== !!cur.dead || (d.dead && (d.note !== (cur.deathNote || '') || d.sid !== (cur.deathSid || '')))) {
            jApply({ t: 'j:npcDeath', nid, ...d });
            if (d.dead !== !!cur.dead) toast(d.dead ? `💀 ${name} est mort` : `${name} revient à la vie`);
          }
        }
        // Lieux cochés : une opération par changement (même nom déjà connu : le PNJ existant a été repris)
        const jj = J(); const real = npcOf(jj, nid) || jj.npcs.find((x) => R.norm(x.name) === R.norm(name));
        if (real) for (const l of jj.lieux) {
          const box = f[`pl_${l.id}`]; if (!box) continue;
          if (box.checked !== (l.npcIds || []).includes(real.id)) jApply({ t: 'j:npcPlace', nid: real.id, pid: l.id, on: box.checked });
        }
      } },
    ],
    onOpen: (f) => {
      const pick = (camera) => chooseImage(camera, async (file) => {
        try {
          f.dataset.photo = await readPortrait(file, 720, 900, 140000); // assez grande pour voir l'illustration du MJ
          f.querySelector('[data-npc-photo]').innerHTML = `<img src="${f.dataset.photo}" alt="">`;
        } catch (e) { toast(e.message || 'Image illisible'); }
      });
      f.querySelectorAll('[data-npc-pick]').forEach((b) => { b.onclick = () => pick(b.dataset.npcPick === 'cam'); });
      if (f.dead) f.dead.onchange = () => { f.querySelector('.death-fields').hidden = !f.dead.checked; };
      // Toucher l'image : la voir en grand (ou en choisir une s'il n'y en a pas)
      const zoom = f.querySelector('.npc-zoom');
      f.querySelector('[data-npc-photo]').onclick = () => {
        const src = f.dataset.photo || img;
        if (!src) { pick(canCamera()); return; }
        zoom.querySelector('img').src = src; zoom.hidden = false;
      };
      zoom.onclick = () => { zoom.hidden = true; };
    },
  });
}

// Lieux importants : registre du journal (j.lieux), reliés aux sessions (session.placeIds) et aux PNJ (lieu.npcIds)
const PLACE_KINDS = { ville: ['Ville', '🏰'], village: ['Village', '🏘️'], auberge: ['Auberge', '🍺'], donjon: ['Donjon, ruine', '🗝️'], nature: ['Nature', '🌲'], autre: ['Autre', '📍'] };
const placeOf = (j, id) => j.lieux.find((l) => l.id === id);
const placeSessions = (j, id) => j.journal.filter((s) => (s.placeIds || []).includes(id)).sort((a, b) => a.n - b.n);
const placeImg = (l) => (l.photo && media.get(l.photo)?.image) || '';
function placeCards(j) {
  if (!j.lieux.length) return '<div class="empty">Aucun lieu pour l’instant. Crée-les ici ou depuis une session (« Lieux visités »).</div>';
  const sec = group.shared ? (C().secret?.l || {}) : {};
  return `<div class="npc-grid">${[...j.lieux].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((l) => {
    const [kind, ico] = PLACE_KINDS[l.kind] || PLACE_KINDS.autre;
    const seen = placeSessions(j, l.id);
    const img = placeImg(l);
    const npcs = (l.npcIds || []).map((id) => npcOf(j, id)).filter(Boolean);
    return `<article class="npc-card place-card ${l.done ? 'done' : ''}" data-pres="lieu:${l.id}" data-search="${esc(R.norm([l.name, kind, l.where, l.notes, ...npcs.map((n) => n.name)].join(' ')))}">${l.done ? '<span class="done-badge">✓ Terminé</span>' : ''}
      <button class="place-main" data-act="placeOpen" data-id="${l.id}">
        ${img ? `<span class="place-img" style="background-image:url('${img}')"></span>` : ''}
        <span class="npc-txt"><b>${ico} ${esc(l.name)}</b><small>${esc(kind)}${l.where ? ` · ${esc(l.where)}` : ''}</small></span>
      </button>
      ${l.notes ? `<p class="small npc-notes">${esc(l.notes)}</p>` : ''}
      ${sec[l.id] ? `<p class="small npc-notes npc-secret">🔒 ${esc(sec[l.id])}</p>` : ''}
      ${mjNoteLine('l', l.id)}
      ${mjSecretBlock('l', l.id)}
      ${jEd(l, 'fiche')}
      ${J().map ? `<div class="npc-seen">${l.pin ? `<button class="chip" data-act="mapFocus" data-id="${l.id}">🗺️ Voir sur la carte</button><button class="chip" data-act="mapPlaceFor" data-id="${l.id}" title="Toucher ensuite le bon endroit sur la carte">📍 Déplacer</button>` : `<button class="chip pin-add" data-act="mapPlaceFor" data-id="${l.id}">📍 Placer sur la carte</button>`}</div>` : ''}
      ${npcs.length ? `<div class="npc-seen"><small class="muted">PNJ sur place :</small>${npcs.map((n) => `<button class="chip ${n.dead ? 'dead' : ''}" data-act="npcOpen" data-id="${n.id}">${npcName(n)}</button>`).join('')}</div>` : ''}
      ${seen.length ? `<div class="npc-seen"><small class="muted">Visité :</small>${seen.map((s) => `<button class="chip" data-act="jGoSession" data-id="${s.id}" title="${esc(s.title || '')}">S${s.n}</button>`).join('')}</div>` : ''}
    </article>`;
  }).join('')}</div>`;
}
// Fiche d'un lieu (création si lieu est null ; linkTo : session à laquelle le relier)
// Placer un lieu précis : on ouvre la carte, le prochain toucher pose son marqueur
function startPlacing(id) {
  const l = J().lieux.find((x) => x.id === id); if (!l) return;
  if (dlg.open) dlg.close();
  ui.jView = 'carte'; ui.mapPlace = id; render(); window.scrollTo(0, 0);
  toast(l.pin ? `Touche la carte au nouvel endroit de ${l.name}` : `Touche la carte à l’endroit de ${l.name}`);
}
function placeDialog(lieu, linkTo = null) {
  const j = J(); const isNew = !lieu;
  const cur = lieu ? { ...lieu } : { name: '', kind: 'village', where: '', notes: '', npcIds: [] };
  const img = lieu ? placeImg(lieu) : '';
  const seen = lieu ? placeSessions(j, lieu.id) : [];
  if (lieu && jShared()) setTimeout(() => { presSet(`lieu:${lieu.id}`, true); presShow(); });
  openDialog({
    title: isNew ? 'Nouveau lieu' : cur.name,
    cls: 'npc-dlg',
    body: `${lieu ? `<p class="pres-slot" data-pres="lieu:${lieu.id}"></p>` : ''}<div class="npc-dlg-top">
        <div class="npc-photo-col">
          <button type="button" class="npc-photo place-photo" data-npc-photo title="${img ? 'Voir en grand' : 'Ajouter une image (plan, illustration…)'}">${img ? `<img src="${img}" alt="">` : `<span>${icon('plus')}<small>Image</small></span>`}</button>
          <div class="npc-photo-btns">
            ${canCamera() ? `<button type="button" class="btn small ghost" data-npc-pick="cam" title="Prendre une photo">${icon('camera')}</button>` : ''}
            <button type="button" class="btn small ghost" data-npc-pick="file" title="Choisir une image">${icon('plus')}</button>
          </div>
        </div>
        <div class="fields">
          ${F.text('name', 'Nom', cur.name, 'full', 'autofocus placeholder="Ex. Le Gué-aux-Saules"')}
          ${F.select('kind', 'Type', cur.kind, Object.entries(PLACE_KINDS).map(([k, [l, i]]) => [k, `${i} ${l}`]), 'full')}
        </div>
      </div>
      <div class="fields">
        ${F.text('where', 'Où, comment y aller', cur.where, 'full', 'placeholder="Ex. Deux jours au nord, après le pont"')}
        ${F.area('notes', group.shared ? 'Notes (partagées avec le groupe)' : 'Notes', cur.notes)}
        ${group.shared && !C().stub ? `<div class="field full j-secret"><label>🔒 Mes notes secrètes <small>visibles par toi${group.shared?.mj ? " et le MJ" : " seul"}</small></label><textarea name="secret" rows="2">${esc(C().secret.l[lieu?.id] || '')}</textarea></div>` : ''}
      </div>
      ${j.npcs.length ? `<p class="small"><b>PNJ sur place</b></p><div class="place-npcs">${j.npcs.map((n) => `<label class="check"><input type="checkbox" name="npc_${n.id}" ${(cur.npcIds || []).includes(n.id) ? 'checked' : ''}><span>${npcName(n)}</span></label>`).join('')}</div>` : ''}
      ${isMJ() ? `<div class="field full j-secret mj-own"><label>👑 Notes du MJ <small>visibles par toi seul</small></label><textarea name="mjnote" rows="3">${esc(lieu ? store.mjNote(group.shared.id, 'l', lieu.id) : '')}</textarea></div>` : ''}
      ${lieu ? mjSecretBlock('l', lieu.id) : ''}
      <label class="check"><input type="checkbox" name="done" ${lieu?.done ? 'checked' : ''}><span>✓ Lieu terminé : plus rien à y faire (grisé sur la carte)</span></label>
      ${lieu?.pin ? `<p><button type="button" class="btn small ghost" data-place-pin="${lieu.id}">📍 Déplacer l’épingle sur la carte</button></p><label class="check"><input type="checkbox" name="noPin"><span>Retirer l’épingle de la carte</span></label>` : lieu && J().map ? `<p><button type="button" class="btn small ghost" data-place-pin="${lieu.id}">📍 Placer sur la carte</button></p>` : ''}
      ${seen.length ? `<p class="small muted">Visité : ${seen.map((s) => `Session ${s.n}${s.title ? ` (${esc(s.title)})` : ''}`).join(', ')}</p>` : ''}
      ${img ? '<label class="check"><input type="checkbox" name="noPhoto"><span>Retirer l’image</span></label>' : ''}
      <div class="npc-zoom" hidden><img alt=""><small>Touche pour fermer</small></div>`,
    actions: [
      ...(!isNew ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        setTimeout(() => confirmDialog('Supprimer le lieu', `Supprimer la fiche de ${esc(lieu.name)} ? Il sera retiré des sessions où il apparaît.`, 'Supprimer', () => {
          if (lieu.photo) media.remove(lieu.photo);
          jApply({ t: 'j:placeDel', pid: lieu.id });
        }));
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Donne un nom au lieu'); return false; }
        const v = { name, kind: f.kind.value, where: f.where.value.trim(), notes: f.notes.value.trim(), npcIds: j.npcs.filter((n) => f[`npc_${n.id}`]?.checked).map((n) => n.id), done: !!f.done?.checked };
        if (f.noPhoto?.checked) {
          if (cur.photo) media.remove(cur.photo);
          v.photo = null;
        } else if (f.dataset.photo) {
          const id = cur.photo || R.uid();
          media.put({ id, image: f.dataset.photo }, C().id).catch(() => toast(media.error() || 'Image non envoyée'));
          v.photo = id;
        }
        const pid = lieu?.id || R.uid();
        if (lieu?.pin && f.noPin?.checked) jApply({ t: 'j:pin', pid, pin: null });
        if (f.mjnote) store.setMjNote(group.shared.id, 'l', pid, f.mjnote.value.trim());
        if (f.secret) { const c = C(); const t = f.secret.value.trim(); if (t) c.secret.l[pid] = t; else delete c.secret.l[pid]; c.updatedAt = Date.now(); store.save(); }
        if (isNew) jApply({ t: 'j:placeAdd', place: { id: pid, ...v }, sid: linkTo });
        else { const p = protectEdit(cur, placeOf(J(), pid), v, 'fiche'); if (Object.keys(p).length) jApply({ t: 'j:placeSet', pid, v: p }); }
      } },
    ],
    onOpen: (f) => {
      f.querySelector('[data-place-pin]')?.addEventListener('click', (e) => startPlacing(e.currentTarget.dataset.placePin));
      const pick = (camera) => chooseImage(camera, async (file) => {
        try {
          f.dataset.photo = await readPortrait(file, 1000, 1000, 180000); // un plan doit rester lisible
          f.querySelector('[data-npc-photo]').innerHTML = `<img src="${f.dataset.photo}" alt="">`;
        } catch (e) { toast(e.message || 'Image illisible'); }
      });
      f.querySelectorAll('[data-npc-pick]').forEach((b) => { b.onclick = () => pick(b.dataset.npcPick === 'cam'); });
      if (f.dead) f.dead.onchange = () => { f.querySelector('.death-fields').hidden = !f.dead.checked; };
      const zoom = f.querySelector('.npc-zoom');
      f.querySelector('[data-npc-photo]').onclick = () => {
        const src = f.dataset.photo || img;
        if (!src) { pick(canCamera()); return; }
        zoom.querySelector('img').src = src; zoom.hidden = false;
      };
      zoom.onclick = () => { zoom.hidden = true; };
    },
  });
}

let sketchCtl = null; // zone de dessin affichée
let sketchWatch = null; // suivi en direct du croquis (groupe)

function viewJournal(c) {
  const j = J(); const list = j.journal; const sh = group.shared;
  // Journal partagé : bandeau, erreurs d'images, et proposition de verser son journal personnel
  const mine = sh ? { s: c.journal.filter((s) => !list.some((x) => x.id === s.id)).length, n: c.npcs.filter((n) => !j.npcs.some((x) => x.id === n.id)).length + c.lieux.filter((l) => !j.lieux.some((x) => x.id === l.id)).length } : null;
  const shareInfo = sh ? `<p class="small j-shared">${icon('users')} Journal partagé avec le groupe « ${esc(sh.name)} » : tout le monde le voit et le complète.</p>
      ${media.error() ? `<p class="small bad">${esc(media.error())}</p>` : ''}
      ${(mine.s || mine.n) && !(c.jImportHide || []).includes(sh.id) ? `<p class="small j-import">${icon('upload')}<a href="#" data-act="jImport">Verser mon journal perso</a> <span class="muted">(${mine.s} session${mine.s > 1 ? 's' : ''}, ${mine.n} fiche${mine.n > 1 ? 's' : ''})</span><button class="j-import-x" data-act="jImportHide" title="Ne plus proposer pour ce groupe (reste possible depuis le menu ⋮)">✕ Ne plus proposer</button></p>` : ''}` : '';
  if (!list.length && ui.jView !== 'carte') {
    return `<section class="card journal-empty">
      <h2>Journal de campagne</h2>
      ${shareInfo}
      <p>Une page par séance : ce qui s’est passé, les PNJ, les lieux, le butin, les pistes à suivre, et une page de croquis pour dessiner au stylet (plans, cartes, notes griffonnées).</p>
      <div class="add-row center-row"><button class="btn" data-act="jNew">${icon('plus')} Première session</button><button class="btn ghost" data-act="jView" data-v="carte">🗺️ Carte de la campagne</button></div>
      <p class="small muted">Sur iPad avec l’Apple Pencil, tu peux aussi écrire à la main directement dans les champs : l’iPad transforme l’écriture en texte. Sur Android, utilise le mode écriture manuscrite du clavier.</p>
    </section>`;
  }
  const cur = list.find((s) => s.id === (ui.jSession ?? localStorage.getItem('dragonbane.jSession'))) || list[0];
  if (cur) { ui.jSession = cur.id; localStorage.setItem('dragonbane.jSession', cur.id); } // session ouverte retenue d'un lancement à l'autre
  const open = list.flatMap((s) => (s.todos || []).map((t) => ({ s, t }))).filter((x) => !x.t.done);
  const sessions = list.map((s) => `<button class="j-item ${s === cur ? 'on' : ''}" data-act="jOpen" data-id="${s.id}" data-search="${esc(R.norm(sessionText(s, j)))}">
      <b>Session ${s.n}</b><span>${esc(s.title || 'Sans titre')}</span><small>${fmtDay(s.date)}${s.sketch ? ' · ✎' : ''}</small>
    </button>`).join('');
  const jTabs = `<div class="filters j-tabs"><button class="chip ${ui.jView !== 'npcs' ? 'on' : ''}" data-act="jView" data-v="sessions">Sessions (${list.length})</button><button class="chip ${ui.jView === 'npcs' ? 'on' : ''}" data-act="jView" data-v="npcs">PNJ (${j.npcs.length})</button><button class="chip ${ui.jView === 'lieux' ? 'on' : ''}" data-act="jView" data-v="lieux">Lieux (${j.lieux.length})</button><button class="chip ${ui.jView === 'carte' ? 'on' : ''}" data-act="jView" data-v="carte">🗺️ Carte</button></div>${sh ? `<button class="btn ghost small hist-mini" data-act="history" data-f="journal">${icon('history')} Qui a modifié quoi</button>` : ''}`;
  if (ui.jView === 'carte') {
    const placed = j.lieux.filter((l) => l.pin);
    const free = j.lieux.filter((l) => !l.pin).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return `<div class="grid journal">
      <section class="card j-list">
        <h2>Journal</h2>${shareInfo}${jTabs}
        ${j.map ? `<button class="btn block ${ui.mapPlace ? 'gold' : ''}" data-act="mapPlace">📍 ${typeof ui.mapPlace === 'string' ? `Touche la carte pour ${esc(j.lieux.find((l) => l.id === ui.mapPlace)?.name || 'ce lieu')}… (annuler)` : ui.mapPlace ? 'Touche la carte… (annuler)' : 'Placer un lieu'}</button>` : ''}
        <button class="btn ghost small" data-act="mapUpload">${icon('upload')} ${j.map ? 'Changer l’image de la carte' : 'Choisir l’image de la carte'}</button>
        <p class="small muted">${sh ? 'La carte est partagée avec le groupe : chacun peut y placer les lieux du journal.' : 'Carte du journal personnel : l’image reste sur cet appareil.'} Touche une épingle pour ouvrir la fiche du lieu. Glisse pour te déplacer, pince ou molette pour zoomer.</p>
        ${j.map && free.length ? `<p class="small"><b>Pas encore sur la carte</b> <span class="muted">(touche un lieu, puis la carte)</span></p><div class="map-list">${free.map((l) => `<button class="chip pin-add ${ui.mapPlace === l.id ? 'on' : ''}" data-act="mapPlaceFor" data-id="${l.id}">📍 ${esc(l.name)}</button>`).join('')}</div>${placed.length ? '<p class="small"><b>Sur la carte</b></p>' : ''}` : ''}
        ${placed.length ? `<div class="map-list">${[...placed].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((l) => `<button class="chip ${l.done ? 'done' : ''}" data-act="mapFocus" data-id="${l.id}">${(PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1]} ${esc(l.name)}${l.done ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
      </section>
      <section class="card j-map-card">${mapHtml(j)}</section>
    </div>`;
  }
  if (ui.jView === 'lieux') {
    return `<div class="grid journal">
      <section class="card j-list">
        <h2>Journal</h2>${shareInfo}${jTabs}
        <button class="btn block" data-act="placeNew">${icon('plus')} Nouveau lieu</button>
        <input class="lib-search" id="jSearch" type="search" placeholder="Rechercher un lieu…" value="${esc(ui.jSearch || '')}">
        <p class="small muted">Chaque lieu a sa fiche : type, où il se trouve, notes, image (plan, illustration), les PNJ qu’on y trouve et les sessions où vous y êtes passés.</p>
      </section>
      <section class="card j-main-npcs"><h2>Lieux importants</h2>${placeCards(j)}<p class="empty j-none" hidden>Rien ne correspond.</p></section>
    </div>`;
  }
  if (ui.jView === 'npcs') {
    return `<div class="grid journal">
      <section class="card j-list">
        <h2>Journal</h2>${shareInfo}${jTabs}
        <button class="btn block" data-act="npcNew">${icon('plus')} Nouveau PNJ</button>
        <input class="lib-search" id="jSearch" type="search" placeholder="Rechercher un PNJ…" value="${esc(ui.jSearch || '')}">
        <p class="small muted">Chaque PNJ a sa fiche : rôle, attitude, où le trouver, notes, et les sessions où vous l’avez croisé. Relie-les depuis une session (« PNJ rencontrés »).</p>
      </section>
      <section class="card j-main-npcs"><h2>Personnages non joueurs</h2>${npcCards(j)}<p class="empty j-none" hidden>Rien ne correspond.</p></section>
    </div>`;
  }
  const sid = cur.id;
  const lk = jLocked(cur); const ro = lk ? ' readonly' : ''; const ed = (h) => (lk ? '' : h);
  const past = !!cur.date && cur.date < todayISO();
  return `<div class="grid journal">
    <section class="card j-list">
      <h2>Journal</h2>${shareInfo}${jTabs}
      <button class="btn block" data-act="jNew">${icon('plus')} Nouvelle session</button>
      <input class="lib-search" id="jSearch" type="search" placeholder="Rechercher dans le journal…" value="${esc(ui.jSearch || '')}">
      <div class="j-items">${sessions}</div>
      <p class="empty j-none" hidden>Rien ne correspond.</p>
    </section>
    <div class="j-main">
      ${open.length ? `<section class="card j-open">
        <h2>Pistes en cours</h2>
        ${open.map(({ s, t }) => `<label class="j-todo"><input type="checkbox" data-act="jTodo" data-sid="${s.id}" data-tid="${t.id}"><span>${esc(t.t)}</span><small>S${s.n}</small></label>`).join('')}
      </section>` : ''}
      <section class="card j-page ${lk ? 'j-locked' : ''}">
        <div class="j-head">
          <span class="j-num">Session ${cur.n}</span>
          ${jField(sid, 'title', cur.title, `class="j-title" placeholder="Titre de la séance"${ro}`)}
          ${jField(sid, 'date', cur.date, `class="j-date" type="date"${ro}`)}
          ${past ? `<button class="btn small ${lk ? '' : 'gold'} j-lock-btn" data-act="jUnlock">${lk ? `${icon('edit')} Modifier` : '🔒 Terminer'}</button>` : ''}
          ${ed(`<button class="icon-btn small" data-act="jDelete" aria-label="Supprimer cette session">${icon('trash')}</button>`)}
        </div>
        ${lk ? '<p class="small muted j-lock-note">🔒 Session passée, en lecture seule pour éviter les modifications par erreur. Touche « Modifier » pour la compléter.</p>' : ''}
        <div class="j-fields">
          ${jEd(cur, 'title') || jEd(cur, 'date') ? `<div class="full j-ed-row">${jEd(cur, 'title')}</div>` : ''}
          <div class="field full"><label>Résumé ${jEd(cur, 'summary')}</label>${jField(sid, 'summary', cur.summary, `rows="6" placeholder="${lk ? '' : 'Ce qui s’est passé…'}"${ro}`, true)}</div>
          <div class="field j-npcs"><label>PNJ rencontrés</label>
            <div class="npc-chips">${(cur.npcIds || []).map((id) => npcOf(j, id)).filter(Boolean).map((n) => `<span class="npc-chip att-${n.attitude || 'inconnu'}">
                <button data-act="npcOpen" data-id="${n.id}">${npcFace(n, 'mini')}${npcName(n)}</button>${ed(`<button class="x" data-act="jNpcUnlink" data-id="${n.id}" aria-label="Retirer de la session">×</button>`)}</span>`).join('') || (lk ? '<span class="small muted">—</span>' : '')}</div>
            ${ed(`<form class="quick-add" data-form="jNpc"><input name="n" list="npcNames" autocomplete="off" placeholder="Nom du PNJ (déjà croisé ou nouveau)"><button class="btn small" type="submit">${icon('plus')}</button></form>`)}
            <datalist id="npcNames">${j.npcs.filter((n) => !(cur.npcIds || []).includes(n.id)).map((n) => `<option value="${esc(n.name)}">`).join('')}</datalist>
            ${cur.npcs ? `<label class="small muted">Notes</label>${jField(sid, 'npcs', cur.npcs, `rows="2"${ro}`, true)}` : ''}
          </div>
          <div class="field j-npcs j-places"><label>Lieux visités</label>
            <div class="npc-chips">${(cur.placeIds || []).map((id) => placeOf(j, id)).filter(Boolean).map((l) => `<span class="npc-chip">
                <button data-act="placeOpen" data-id="${l.id}">${(PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1]} ${esc(l.name)}</button>${ed(`<button class="x" data-act="jPlaceUnlink" data-id="${l.id}" aria-label="Retirer de la session">×</button>`)}</span>`).join('') || (lk ? '<span class="small muted">—</span>' : '')}</div>
            ${ed(`<form class="quick-add" data-form="jPlace"><input name="n" list="placeNames" autocomplete="off" placeholder="Nom du lieu (déjà connu ou nouveau)"><button class="btn small" type="submit">${icon('plus')}</button></form>`)}
            <datalist id="placeNames">${j.lieux.filter((l) => !(cur.placeIds || []).includes(l.id)).map((l) => `<option value="${esc(l.name)}">`).join('')}</datalist>
            ${cur.places ? `<label class="small muted">Notes</label>${jField(sid, 'places', cur.places, `rows="2"${ro}`, true)}` : ''}
          </div>
          <div class="field"><label>Butin et récompenses ${jEd(cur, 'loot')}</label>${jField(sid, 'loot', cur.loot, `rows="3" placeholder="${lk ? '' : 'Pièces, objets trouvés, promesses…'}"${ro}`, true)}</div>
          ${mjSecretBlock('s', sid)}
          ${mjNoteField('s', sid, ro)}
          ${sh && !c.stub ? `<div class="field full j-secret"><label>🔒 Mes notes secrètes <small>visibles par toi${group.shared?.mj ? " et le MJ" : " seul"}</small></label>${bind(`secret.s.${sid}`, c.secret.s[sid] || '', 'area', `rows="3" placeholder="Ce que tu gardes pour toi : soupçons, plans, secrets de ton personnage…"${ro}`)}</div>` : ''}
        </div>
        <h3>Pistes et choses à faire</h3>
        ${(cur.todos || []).map((t) => `<div class="j-todo-row ${t.done ? 'done' : ''}">
            <input type="checkbox" data-act="jTodo" data-sid="${sid}" data-tid="${t.id}" ${t.done ? 'checked' : ''}${lk ? ' disabled' : ''}>
            <input data-jt="${sid}|${t.id}" value="${esc(t.t)}"${ro}>
            ${ed(`<button class="icon-btn small" data-act="jTodoDel" data-tid="${t.id}" aria-label="Supprimer">${icon('trash')}</button>`)}
          </div>`).join('') || (lk ? '<p class="small muted">Aucune piste.</p>' : '')}
        ${ed(`<form class="quick-add" data-form="jTodo"><input name="t" placeholder="Ajouter une piste (ex. Retourner voir Maître Ulwar)"><button class="btn small" type="submit">${icon('plus')}</button></form>`)}
        <h3>Croquis</h3>
        ${cur.sketch ? `<div class="sketch" data-sketch="${cur.sketch}">
            <div class="sk-tools">
              ${ed(`${SK.COLORS.map((col, ci) => `<button class="sk-btn sk-col" data-act="skColor" data-c="${ci}" title="${col.name}"><i style="background:${col.css}"></i></button>`).join('')}
              <button class="sk-btn" data-act="skErase" title="Gomme">${icon('eraser')}</button>`)}
              <span class="spacer"></span>
              ${ed(`<button class="sk-btn" data-act="skUndo" title="Annuler mon dernier trait">${icon('undo')}</button>
              <button class="sk-btn" data-act="skClear" title="Tout effacer">${icon('trash')}</button>`)}
              <button class="btn small sk-full-btn" data-act="skFull">${icon('expand')}<span class="lbl-open">Plein écran</span><span class="lbl-close">Fermer</span></button>
            </div>
            <canvas class="sk-canvas"></canvas>
            <p class="sk-loading small muted" hidden>Chargement du croquis…</p>
          </div>
          ${ed(`<p class="small muted hint">Stylet, doigt ou souris. Avec un stylet, la paume posée sur l’écran ne dessine pas ; la pression épaissit le trait.${sh ? ' Les traits des autres joueurs apparaissent en direct.' : ''}</p>`)}`
          : ed(`<button class="btn ghost" data-act="jSketch">${icon('edit')} Ajouter une page de croquis</button>`)}
      </section>
    </div>
  </div>`;
}
// Après l'affichage : active la zone de dessin (et son suivi en direct pour le groupe)
function stopSketchWatch() { sketchWatch?.(); sketchWatch = null; }
// ---------- Carte de campagne ----------
function mapHtml(j) {
  if (!j.map) return `<div class="empty map-empty"><p>Pas encore de carte.</p><p class="small muted">Choisis une image (JPEG ou PNG) : la carte de votre campagne, celle du livre ou un plan dessiné. Vous y placerez ensuite les lieux du journal.</p><button class="btn" data-act="mapUpload">${icon('upload')} Choisir l’image</button></div>`;
  const pins = j.lieux.filter((l) => l.pin).map((l) => `<button class="map-pin ${ui.mapFocusId === l.id ? 'focus' : ''} ${l.done ? 'done' : ''}" style="left:${l.pin.x * 100}%;top:${l.pin.y * 100}%" data-pin="${l.id}" title="${esc(l.name)}${l.done ? ' (terminé)' : ''}"><span>${(PLACE_KINDS[l.kind] || PLACE_KINDS.autre)[1]}</span><small>${esc(l.name)}</small></button>`).join('');
  return `<div class="jmap ${ui.mapFull ? 'full' : ''} ${ui.mapPlace ? 'placing' : ''}">
    <div class="jmap-tools"><button class="sk-btn" data-act="mapZoom" data-d="1" title="Zoomer">${icon('plus')}</button><button class="sk-btn" data-act="mapZoom" data-d="-1" title="Dézoomer">−</button><button class="sk-btn" data-act="mapZoom" data-d="0" title="Toute la carte">⤢</button>
      <span class="spacer"></span>${ui.mapFull ? `<button class="btn small ${ui.mapPlace ? 'gold' : 'ghost'}" data-act="mapPlace">📍</button>` : ''}<button class="btn small" data-act="mapFull">${icon('expand')} ${ui.mapFull ? 'Fermer' : 'Plein écran'}</button></div>
    <div class="jmap-view" style="--ratio:${j.map.w}/${j.map.h}"><div class="jmap-inner"><img class="jmap-img" alt="Carte de la campagne" draggable="false"><div class="jmap-pins">${pins}</div></div>
      <p class="jmap-msg small muted">Chargement de la carte…</p></div>
  </div>`;
}
const mapView = { z: 1, x: 0, y: 0 };
function mountMap() {
  const wrap = document.querySelector('.jmap'); if (!wrap) return;
  const j = J(); const view = wrap.querySelector('.jmap-view'); const inner = wrap.querySelector('.jmap-inner'); const img = wrap.querySelector('.jmap-img');
  const msg = wrap.querySelector('.jmap-msg');
  const show = (data) => { if (!data) { msg.textContent = jShared() ? 'Image introuvable : connecte-toi, ou choisis-la à nouveau.' : 'Image absente sur cet appareil : choisis-la à nouveau.'; return; } img.src = data; msg.hidden = true; };
  const now = MAP.cached(j.map.img);
  if (now) show(now); else MAP.load(j.map.img, group.shared?.id).then(show).catch(() => show(null));
  // Zoom et déplacement : la carte remplit la largeur ; z de 1 à 8
  const fit = () => { const vw = view.clientWidth; inner.style.width = `${vw}px`; inner.style.height = `${vw * j.map.h / j.map.w}px`; };
  const clampView = () => {
    const vw = view.clientWidth; const vh = view.clientHeight; const w = vw * mapView.z; const h = (vw * j.map.h / j.map.w) * mapView.z;
    mapView.x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, mapView.x));
    mapView.y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, mapView.y));
  };
  const apply = () => { clampView(); inner.style.transform = `translate(${mapView.x}px, ${mapView.y}px) scale(${mapView.z})`; inner.style.setProperty('--inv', 1 / mapView.z); };
  const zoomAt = (k, cx, cy) => {
    const z = Math.min(8, Math.max(1, mapView.z * k)); const f = z / mapView.z;
    mapView.x = cx - (cx - mapView.x) * f; mapView.y = cy - (cy - mapView.y) * f; mapView.z = z; apply();
  };
  fit(); apply();
  mapCtl = { zoom: (d) => { const r = view.getBoundingClientRect(); if (!d) { mapView.z = 1; apply(); } else zoomAt(d > 0 ? 1.5 : 1 / 1.5, r.width / 2, r.height / 2); },
    focus: (l) => { if (!l?.pin) return; const vw = view.clientWidth; const vh = view.clientHeight; mapView.z = Math.max(mapView.z, 3); mapView.x = vw / 2 - l.pin.x * vw * mapView.z; mapView.y = vh / 2 - l.pin.y * (vw * j.map.h / j.map.w) * mapView.z; apply(); } };
  if (ui.mapFocusId) { const l = j.lieux.find((x) => x.id === ui.mapFocusId); setTimeout(() => mapCtl?.focus(l)); }
  view.onwheel = (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); };
  const pts = new Map(); let start = null; let pinch = null;
  view.onpointerdown = (e) => {
    try { view.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) start = { x: e.clientX, y: e.clientY, vx: mapView.x, vy: mapView.y, t: Date.now(), target: e.target, moved: false };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: mapView.z }; if (start) start.moved = true; }
  };
  view.onpointermove = (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()]; const r = view.getBoundingClientRect();
      zoomAt((pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d) / mapView.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (start) {
      const dx = e.clientX - start.x; const dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) start.moved = true;
      if (start.moved) { mapView.x = start.vx + dx; mapView.y = start.vy + dy; apply(); }
    }
  };
  view.onpointerup = view.onpointercancel = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size || !start) return;
    const s = start; start = null;
    if (s.moved || e.type === 'pointercancel') return;
    // Toucher : une épingle ouvre son lieu ; en mode « Placer », la carte reçoit un lieu
    const pin = s.target.closest?.('[data-pin]');
    if (pin && !ui.mapPlace) { const l = J().lieux.find((x) => x.id === pin.dataset.pin); if (l) placeDialog(l); return; }
    if (ui.mapPlace) {
      const r = inner.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
        const id = ui.mapPlace;
        if (typeof id === 'string' && J().lieux.some((l) => l.id === id)) { jApply({ t: 'j:pin', pid: id, pin: { x, y } }); ui.mapPlace = false; render(); }
        else mapPlaceDialog(x, y);
      }
    }
  };
}
let mapCtl = null;
// Placer un lieu (existant ou nouveau) à l'endroit touché
function mapPlaceDialog(x, y) {
  const j = J();
  const free = j.lieux.filter((l) => !l.pin).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const placed = j.lieux.filter((l) => l.pin).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  openDialog({
    title: 'Placer un lieu ici',
    body: `<div class="fields">
        ${F.select('pid', 'Lieu', free[0]?.id || '', [['', '— Nouveau lieu —'], ...az(free.map((l) => [l.id, l.name])), ...az(placed.map((l) => [l.id, `${l.name} (déplacer ici)`]))], 'full')}
        ${F.text('name', 'Nom du nouveau lieu', '', 'full new-only', 'placeholder="Ex. Le Gué aux Corbeaux"')}
        ${F.select('kind', 'Type', 'village', Object.entries(PLACE_KINDS).map(([k, [l, i]]) => [k, `${i} ${l}`]), 'new-only')}
      </div>`,
    actions: [cancel, { label: '📍 Placer', primary: true, onClick: (f) => {
      const pin = { x, y };
      if (f.pid.value) jApply({ t: 'j:pin', pid: f.pid.value, pin });
      else {
        const name = f.name.value.trim(); if (!name) { toast('Donne un nom au lieu'); return false; }
        jApply({ t: 'j:placeAdd', place: { id: R.uid(), name, kind: f.kind.value, where: '', notes: '', npcIds: [], pin } });
      }
      ui.mapPlace = false; render();
    } }],
    onOpen: (f) => { const sync = () => f.querySelectorAll('.new-only').forEach((el) => { el.style.display = f.pid.value ? 'none' : ''; }); f.pid.onchange = sync; sync(); },
  });
}

function afterJournal() {
  mapCtl = null; if (ui.jView === 'carte') mountMap();
  stopSketchWatch();
  const wrap = document.querySelector('.sketch[data-sketch]');
  if (!wrap) { sketchCtl = null; return; }
  const id = wrap.dataset.sketch;
  const sk = media.get(id);
  if (!sk) { wrap.querySelector('.sk-loading').hidden = false; sketchCtl = null; return; } // il arrive : on redessinera
  sk.strokes ||= [];
  const prev = sketchCtl;
  sketchCtl = SK.mountSketch(wrap, sk, (ev) => media.strokes(sk, ev), { undoAny: !jShared(), readOnly: !!wrap.closest('.j-locked') });
  if (prev) { sketchCtl.setColor(prev.color); sketchCtl.setErase(prev.erase); }
  syncSketchTools();
  if (jShared()) sketchWatch = media.watch(id, (m) => sketchCtl?.setStrokes(m.strokes));
  if (ui.skOpenFull) { ui.skOpenFull = false; A.skFull(); }
}
function syncSketchTools() {
  document.querySelectorAll('.sk-col').forEach((b) => b.classList.toggle('on', !sketchCtl.erase && +b.dataset.c === sketchCtl.color));
  document.querySelector('[data-act="skErase"]')?.classList.toggle('on', sketchCtl.erase);
}
function filterJournal() {
  const q = R.norm(ui.jSearch || ''); let shown = 0;
  document.querySelectorAll('.j-item, .npc-card').forEach((b) => { const ok = !q || b.dataset.search.includes(q); b.hidden = !ok; if (ok) shown++; });
  const none = document.querySelector('.j-none'); if (none) none.hidden = shown > 0;
}
window.addEventListener('resize', () => { if (sketchCtl && document.querySelector('.sketch')) sketchCtl.resize(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.sketch.full') && !dlg.open) A.skFull(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.mapFull && !dlg.open) A.mapFull(); });
// Une image ou un croquis du groupe vient d'arriver : on redessine (sauf pendant la frappe)
media.setOnArrive(() => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (ui.tab === 'journal' && C() && !typing && !dlg.open && !document.querySelector('.sketch.full')) render();
});

const VIEWS = { mj: viewMJ, fiche: viewFiche, combat: viewCombat, magie: viewMagie, sac: viewSac, prog: viewProg, carnet: viewCarnet, journal: viewJournal, groupe: viewGroupe, biblio: viewBiblio };

// ================= Lanceur de dés =================
// Jet de D20 sous une valeur : avantages/désavantages, Dragon (1), Démon (20), forcer le jet.
// FOR minimale d'une arme : désavantage en dessous, inutilisable sous la moitié (renvoie null)
function strBanes(c, w) {
  const req = +w.strReq || 0; const str = +c.attrs.FOR || 0;
  if (req && str * 2 < req) { toast(`${w.name} est trop lourde : FOR ${req} requise (tu as ${str})`); return null; }
  return req && str < req ? [`FOR ${str} < ${req} requise`] : [];
}

const hasAbility = (c, name) => c.abilities.some((a) => R.norm(a.name) === R.norm(name));
const isSubtle = (w) => /discr[eè]te/i.test(w.features || '');
const isRanged = (w) => ['arcs', 'arbaletes', 'frondes'].includes(w.skill);
// Un dé de plus sur le premier terme : D8 → 2D8, 2D6 → 3D6
// Coup critique : les dés de dégâts de l'arme (le premier terme) sont doublés, avant les bonus
const dblDie = (expr) => String(expr || '').replace(/^(\d*)D(\d+)/i, (m, n, f) => `${(+n || 1) * 2}D${f}`);
const critOptions = (opts) => [...opts.map((o) => ({ ...o, crit: true, label: `💥 Critique : dés doublés${o.name ? ` + ${o.name}` : ''} (${dblDie(o.expr)}${o.wp ? `, ${o.wp} PVol` : ''})`, expr: dblDie(o.expr) })),
  ...opts.map((o, i) => ({ ...o, label: i ? o.label : 'Dégâts normaux (autre effet du critique)' }))];
const addDie = (expr) => String(expr || '').replace(/^(\d*)D(\d+)/i, (m, n, f) => `${(+n || 1) + 1}D${f}`);

// Boutons de dégâts d'une arme : dégâts normaux + capacités héroïques qui s'y ajoutent
function damageOptions(c, w, sneak) {
  const base = sneak && isSubtle(w) ? addDie(w.damage) : w.damage;
  const bonus = w.bonus ? R.damageBonus(c.attrs[w.bonus]) : '';
  const md = magicDmg(w.magic);
  const expr = (plus) => `${base}${md ? `+${md}` : ''}${plus ? `+${plus}` : ''}${bonus ? `+${bonus}` : ''}`;
  const opts = [{ label: 'Dégâts', expr: expr() }];
  const add = (name, plus, wp, cond = true, why = '') => { if (cond && hasAbility(c, name)) opts.push({ label: `+ ${name}${why} (+${plus}, ${wp} PVol)`, expr: expr(plus), wp, name }); };
  add('Assassin', 'D8', 3, sneak);
  add('Tueur de dragons', 'D8', 3, true, ' contre un monstre');
  add('Coup puissant', 'D8', 3, w.grip === '2 mains' && !isRanged(w), ' sans t’être déplacé');
  add('Poing de fer', 'D6', 1, w.skill === 'bagarre');
  return opts;
}

// Attaque sournoise : Discrétion (désavantage au contact), puis attaque avec avantage, ni esquive ni parade,
// +1 dé de dégâts avec une arme discrète. Poignarder permet de la faire en plein combat (3 PVol).
function sneakAttack(i) {
  const c = C(); const w = c.weapons[i]; const s = c.skills.find((x) => x.id === w.skill);
  const extra = strBanes(c, w); if (!extra) return;
  const stab = hasAbility(c, 'Poignarder') && isSubtle(w) && !isRanged(w);
  const attack = () => openRoll({
    title: `Attaque sournoise — ${w.name}`, target: s.value, attr: s.attr, skill: s, weapon: w, extra,
    boons: ['attaque sournoise'], dmgOptions: damageOptions(c, w, true),
    note: `La cible ne peut ni esquiver ni parer.${isSubtle(w) ? ' Arme discrète : +1 dé de dégâts.' : ''}`,
  });
  openDialog({
    title: `Attaque sournoise — ${w.name}`,
    body: `<p class="small">Approche-toi sans être vu : jet de <b>Discrétion</b>. Réussi, tu choisis ta carte d’initiative et ton attaque a un <b>avantage</b> ; la cible ne peut <b>ni esquiver ni parer</b>${isSubtle(w) ? ', et ton arme discrète fait <b>+1 dé</b> de dégâts' : ''}. Raté, la cible te repère : tirez l’initiative.</p>
      ${stab ? `<div class="checks one">
        <label class="check"><input type="radio" name="mode" value="sneak" checked><span>Hors combat : jet de Discrétion d’abord</span></label>
        <label class="check"><input type="radio" name="mode" value="stab"><span><b>Poignarder</b> en plein combat (3 PVol, un allié à 2 m de la cible) : pas de jet de Discrétion</span></label>
      </div>` : ''}
      ${F.check('close', 'Je m’approche à 2 m pour frapper au contact (désavantage en Discrétion)', !isRanged(w))}
      <p class="small muted">Pas pendant un combat déjà engagé${stab ? ', sauf avec Poignarder' : ''}. Toujours un seul attaquant contre une seule cible.</p>`,
    actions: [cancel, { label: 'Commencer', primary: true, onClick: (f) => {
      if (f.mode?.value === 'stab') {
        if (c.wp.cur < 3) { toast('Pas assez de points de volonté pour Poignarder'); return false; }
        c.wp.cur -= 3; commit(false); toast('Poignarder : −3 PVol');
        setTimeout(attack);
        return;
      }
      const d = c.skills.find((x) => x.id === 'discretion');
      setTimeout(() => openRoll({
        title: `Discrétion — approche de la cible`, target: d.value, attr: d.attr, skill: d,
        extra: f.close.checked ? ['approche au contact'] : [],
        next: { label: `${icon('sword')} Attaquer`, onClick: attack },
        onResult: (r, st) => { st.msg += r.success ? ' Tu n’es pas repéré : choisis ta carte d’initiative, puis attaque.' : ' <b>Repéré !</b> La cible te remarque : tirez l’initiative.'; },
      }));
    } }],
  });
}

// extra : désavantages en plus · boons : avantages en plus · dmgOptions : boutons de dégâts [{label, expr, wp, name}]
// next : bouton proposé après une réussite ({label, onClick}) pour enchaîner un autre jet
// ----- Dés dessinés selon leur forme (vue de face) : D4 triangle, D6 carré, D8 losange, D10 cerf-volant,
// D12 pentagone, D20 hexagone avec son triangle central. Les autres : rond. -----
const DIE_SHAPES = {
  4: { face: '<polygon points="50,6 96,90 4,90"/>' },
  6: { face: '<rect x="10" y="10" width="80" height="80" rx="12"/>', edge: '<path d="M22 22h56v56H22z"/>' },
  8: { face: '<polygon points="50,4 95,50 50,96 5,50"/>', edge: '<path d="M5 50H95"/>' },
  10: { face: '<polygon points="50,4 95,36 95,54 50,96 5,54 5,36"/>', edge: '<path d="M5 36 50 60 95 36M50 60V96M50 4V22"/>' },
  12: { face: '<polygon points="50,6 94,38 77,91 23,91 6,38"/>', edge: '<polygon points="50,24 74,42 65,72 35,72 26,42"/>' },
  20: { face: '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/>',
    edge: '<path d="M50 26 79 70H21z M50 26V4 M50 26 90 27 M50 26 10 27 M79 70 90 27 M79 70 90 73 M79 70 50 96 M21 70 50 96 M21 70 10 73 M21 70 10 27"/>' },
};
const dieSvg = (f, cls = '') => {
  const s = DIE_SHAPES[f] || { face: '<circle cx="50" cy="50" r="44"/>' };
  return `<svg class="die-shape ${cls}" viewBox="0 0 100 100" aria-hidden="true"><g class="face">${s.face}</g>${s.edge ? `<g class="edge">${s.edge}</g>` : ''}</svg>`;
};
// Un dé : sa forme et sa valeur (data-max sert à l'animation : nombres de 1 à f)
const dieEl = (f, v, cls = '', style = '') => `<span class="die d${f} ${cls}" ${style ? `style="${style}"` : ''}>${dieSvg(f)}<b data-max="${f}">${v}</b></span>`;
// Bloc de dégâts : chaque dé tiré, la partie fixe, puis le total (le détail écrit seulement s'il n'y a aucun dé à montrer)
function dmgBox(res, rolling, label = '', big = false) {
  return `<div class="dmg ${big ? 'big' : ''} ${rolling ? 'rolling' : ''}">${label ? `<span>${label}</span>` : ''}
    <div class="dice dmg-dice">${(res.dice || []).map((d) => dieEl(d.f, rolling ? '?' : d.v, `small ${d.neg ? 'neg' : ''}`)).join('')}${res.flat ? `<span class="dmg-flat">${res.flat > 0 ? '+' : '−'}${Math.abs(res.flat)}</span>` : ''}</div>
    <b class="dmg-total" data-max="${Math.max(res.max || 0, res.total, 2)}">${rolling ? '?' : res.total}</b>${rolling ? '<small>Les dés roulent…</small>' : res.dice?.length || !res.detail ? '' : `<small>${esc(res.detail)}</small>`}</div>`;
}

// ----- Suspense : les dés roulent un instant avant d'afficher le résultat (déjà tiré) -----
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Fait défiler des nombres au hasard (1 à max) dans les éléments, de plus en plus lentement, puis appelle done.
// S'arrête sans rien faire si la fenêtre a été fermée ou remplacée entre-temps.
function spin(els, max, ms, done) {
  els = [...els];
  const n = els.length;
  if (!n || reducedMotion()) { snd.land(n || 1); done(); return; }
  const start = performance.now();
  const tick = () => {
    if (!els[0].isConnected) return;
    const t = performance.now() - start;
    if (t >= ms) { snd.land(n); done(); return; }
    snd.rattle(n);
    els.forEach((e) => { e.textContent = 1 + Math.floor(Math.random() * (+e.dataset.max || max)); });
    setTimeout(tick, 45 + 190 * (t / ms) ** 2);
  };
  tick();
}
const DICE_MS = 1100;
// Lance les dés : en 3D s'ils sont activés (ils roulent sur l'écran puis volent jusqu'à leurs cases, où ils restent en image),
// sinon les nombres défilent (spin). dice : [{ sides, value }] ; nums() : les nombres qui défilent en 2D ;
// finish() : affiche le résultat (déjà tiré) ; slots() : les .die du résultat, dans l'ordre des dés.
// Deux lancers à la suite (jet de mort puis soin) : le second attend la fin du premier.
// keep(images) : à la fin, les images des dés 3D posés (une par case), pour les remettre si la fenêtre est redessinée.
let d3Last = Promise.resolve();
function rollDice({ dice, nums, max, ms, finish, slots, keep }) {
  const flat = () => spin(nums(), max, ms, finish);
  if (!dice?.length || !D3.enabled() || !D3.canRoll(dice)) { flat(); return; }
  const first = nums()[0];
  // pendant le lancer 3D, les dés dessinés (et le total « ? ») sont cachés : leur place reste réservée
  const hidden = [...nums()].map((e) => e.closest('.die') || e);
  hidden.forEach((e) => { e.style.visibility = 'hidden'; });
  const flat3 = () => { hidden.forEach((e) => { e.style.visibility = ''; }); flat(); };
  let landed = false, els = [];
  d3Last = d3Last.then(() => D3.roll(dice, () => {
    landed = true;
    if (first && !first.isConnected) return [];
    navigator.vibrate?.(35);
    finish();
    return (els = [...slots()].slice(0, dice.length));
  }, C()?.dice3d, hidden.filter((e) => e.classList.contains('die')))).then(() => { // les dés 3D sortent des cases des dés dessinés
    const imgs = els.map((e) => e.querySelector(':scope > canvas'));
    if (imgs.length && imgs.every(Boolean)) keep?.(imgs);
  }).catch(() => { if (!landed) flat3(); });
}
// Remet dans les cases (redessinées) les images des dés 3D gardées par keep
function putPhotos(els, imgs) {
  els = [...els];
  if (!imgs || els.length !== imgs.length) return;
  els.forEach((e, i) => { e.classList.add('d3'); e.replaceChildren(imgs[i]); });
}
const d3Of = (res) => (res?.dice || []).map((d) => ({ sides: d.f, value: d.v }));
// « Je lance mes propres dés » : partout, on indique le résultat au lieu de laisser l'appli tirer
const realDice = () => localStorage.getItem('dragonbane.realDice') === '1';
const setRealDice = (on) => localStorage.setItem('dragonbane.realDice', on ? '1' : '0');
// Boutons de résultat d'un D20 lancé à la main (même présentation que les jets de mort)
const realD20Btns = (attr = 'data-r="real"') => `<div class="real-row">
  <button type="button" class="btn small dd-btn dd-ok" ${attr} data-k="ok">✓ Réussite</button><button type="button" class="btn small dd-btn dd-ko" ${attr} data-k="ko">✗ Échec</button>
  <button type="button" class="btn small dd-btn dd-dragon" ${attr} data-k="dragon">${ddIcon('dragon')} Dragon (1)</button><button type="button" class="btn small dd-btn dd-demon" ${attr} data-k="demon">${ddIcon('demon')} Démon (20)</button></div>`;
// Choisir la valeur d'un dé lancé à la main (1 à faces)
function askDie(title, text, faces, onValue) {
  openDialog({
    title,
    body: `<p>${text}</p><div class="die-pick">${Array.from({ length: faces }, (_, i) => `<button type="button" class="btn" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>`,
    actions: [cancel],
    onOpen: (f) => f.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { dlg.close(); onValue(+b.dataset.v); }; }),
  });
}
// Total de dégâts lancé à la main : champ de saisie, puis lecture (null, avec un message, si le total est impossible)
const realDmgField = (expr) => {
  const g = R.exprRange(expr);
  return `<div class="field"><label for="real-dmg">Total de tes dés (${esc(expr)})</label><input type="number" id="real-dmg" name="total" min="${g?.min ?? 0}" ${g ? `max="${g.max}"` : ''} step="1" inputmode="numeric" placeholder="${g ? `${g.min} à ${g.max}` : ''}"></div>`;
};
function readRealDmg(input, expr) {
  const g = R.exprRange(expr); const v = input.value.trim() === '' ? NaN : +input.value;
  if (!Number.isInteger(v) || v < (g?.min ?? 0) || v > (g?.max ?? Infinity)) {
    toast(g ? `Avec ${expr}, le total va de ${g.min} à ${g.max}` : 'Indique le total de tes dés');
    input.focus(); input.select();
    return null;
  }
  return { total: v, dice: [], flat: 0, max: v, detail: 'Résultat de tes dés' };
}
// Trophées : au total maximum, on sait que chaque dé a fait sa meilleure valeur
function noteRealDmg(c, res, expr, crit = false) {
  const g = R.exprRange(expr);
  if (!ui.mjView) hold(TR.note(c, 'dmg', { res: { ...res, dice: g && res.total === g.max ? g.best : [] }, crit }));
  commit(false);
}
const DMG_MS = 850;

function openRoll({ title, target, attr = null, skill = null, weapon = null, onResult = null, note = '', noPush = false, once = false, extra = [], boons = [], dmgOptions = null, next = null, noReal = false }) {
  const c = C();
  const reasons = [];
  if (attr && c.conditions[attr]) reasons.push(`${R.ATTR[attr].cond}`);
  if (skill) R.armorBanes(c, skill).forEach((n) => reasons.push(n));
  reasons.push(...extra);
  const mg = skill ? R.magicSkill(c, skill) : { mod: 0, boons: [], mods: [] };
  const boosts = [...(c.music ? ['Musique du barde'] : []), ...boons, ...mg.boons.map((n) => `✨ ${n}`)];
  if (mg.mod) { target = Math.max(0, +target + mg.mod); note = `${note ? `${note} ` : ''}✨ ${esc(mg.mods.join(', '))}.`; }
  const dmgOpts = weapon ? (dmgOptions || damageOptions(c, weapon, false)) : [];
  const st = { boons: boosts.length ? 1 : 0, banes: reasons.length ? 1 : 0, res: null, pushed: false, dmg: null, msg: '', rolling: false, dmgRolling: false };
  const opts = () => (st.res?.dragon ? critOptions(dmgOpts) : dmgOpts); // Dragon en attaque : dés doublés proposés d'abord

  const asking = () => st.ask && st.res && st.ask.res === st.res; // total de dégâts attendu (vrais dés), pour ce jet seulement

  const draw = () => {
    // Pendant que les dés roulent, on cache le verdict et tout ce qui en dépend
    const r = st.rolling ? null : st.res;
    const rolling = st.rolling ? st.res : null;
    const free = R.ATTRS.filter((a) => !c.conditions[a.key]);
    const canPush = !noPush && r && !r.success && !r.demon && !st.pushed && free.length;
    const verdict = !r ? '' : r.dragon ? '<div class="verdict dragon">Dragon !</div>' : r.demon ? '<div class="verdict demon">Démon !</div>'
      : r.success ? '<div class="verdict ok">Réussite</div>' : '<div class="verdict ko">Échec</div>';
    const lock = (once && st.res) || st.rolling || st.dmgRolling ? 'disabled' : '';
    dlg.innerHTML = `<div class="card roll">
      <h2>${esc(title)}</h2>
      <div class="roll-target">Réussite sur <b>${target}</b> ou moins</div>
      ${note ? `<p class="small muted center">${note}</p>` : ''}
      ${noReal ? '' : `<label class="check real-toggle"><input type="checkbox" data-r="realTog" ${realDice() ? 'checked' : ''} ${lock}><span>🎲 Je lance mes dés</span></label>`}
      <div class="bb">
        <div class="bb-col"><span>Avantages</span><div class="step"><button data-r="boon" data-d="-1" ${lock}>−</button><span class="val">${st.boons}</span><button data-r="boon" data-d="1" ${lock}>+</button></div></div>
        <div class="bb-col"><span>Désavantages</span><div class="step"><button data-r="bane" data-d="-1" ${lock}>−</button><span class="val">${st.banes}</span><button data-r="bane" data-d="1" ${lock}>+</button></div></div>
      </div>
      ${boosts.length ? `<p class="small center boon">Avantage : ${esc(boosts.join(', '))}</p>` : ''}
      ${reasons.length ? `<p class="small center bad">Désavantage : ${esc(reasons.join(', '))}</p>` : ''}
      <div class="roll-zone">
        ${rolling ? `<div class="dice rolling ${rolling.net > 0 ? 'boon' : rolling.net < 0 ? 'bane' : ''}">${rolling.dice.map(() => dieEl(20, '?')).join('')}</div><div class="verdict wait">…</div>`
          : r?.manual ? `${verdict}<p class="small center muted">Résultat de tes dés</p>`
          : r ? `<div class="dice ${r.net > 0 ? 'boon' : r.net < 0 ? 'bane' : ''}">${r.dice.map((v, i) => dieEl(20, v, `${r.dice.length > 1 && v !== r.kept ? 'drop' : ''} ${v === 1 ? 'dragon' : v === 20 ? 'demon' : ''}`, `animation-delay:${i * 80}ms`)).join('')}</div>${verdict}` : (() => {
          // Avant le jet : autant de dés que ceux qui seront lancés, et lequel on gardera
          const net = st.boons - st.banes; const n = 1 + Math.abs(net);
          const kind = net > 0 ? 'boon' : net < 0 ? 'bane' : '';
          return `<div class="dice idle ${kind}">${dieEl(20, '').repeat(n)}</div>
            <p class="small center dice-count ${kind || 'muted'}">${n === 1 ? '1 dé' : `${n} dés : on garde le plus ${net > 0 ? 'petit' : 'grand'}`}</p>`;
        })()}
        ${!r && !rolling && realDice() && !noReal ? realD20Btns() : ''}
        ${st.msg && !st.rolling && !st.dmgRolling ? `<p class="small center">${st.msg}</p>` : ''}
        ${st.dmg ? (st.heal ? `<div class="heal-wrap">${dmgBox(st.dmg, st.dmgRolling, 'PV récupérés')}</div>` : `<div class="${st.dmgCrit ? 'dmg-crit' : ''}">${dmgBox(st.dmg, st.dmgRolling, st.dmgCrit ? '💥 Dégâts critiques' : 'Dégâts')}</div>`) : ''}
        ${asking() ? `<div class="real-dmg">${realDmgField(st.ask.expr)}<button type="button" class="btn gold" data-r="realDmg">Valider</button></div>` : ''}
      </div>
      ${canPush ? `<div class="push"><p class="small"><b>Forcer le jet ?</b> Relance en acceptant un état :</p><div class="conds small">${free.map((a) => `<button class="cond-chip" data-r="push" data-k="${a.key}"><b>${a.cond}</b><small>${a.key}</small></button>`).join('')}</div></div>` : ''}
      ${weapon && r?.success ? `<div class="dmg-opts">${opts().map((o, i) => `<button class="btn gold ${i ? 'small' : ''} ${o.crit ? 'crit' : ''}" data-r="dmg" data-o="${i}" ${(o.wp && c.wp.cur < o.wp) || st.dmgRolling ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>` : ''}
      <div class="dlg-actions">
        <button class="btn ghost" data-r="close">Fermer</button><span class="spacer"></span>
        ${next && r?.success ? `<button class="btn gold" data-r="next">${next.label}</button>` : ''}
        ${once && st.res ? '' : realDice() && !noReal ? (r ? `<button class="btn ${next && r?.success ? 'ghost' : ''}" data-r="again">${icon('d20')} Nouveau jet</button>` : '')
          : `<button class="btn ${next && r?.success ? 'ghost' : ''}" data-r="roll" ${st.rolling || st.dmgRolling ? 'disabled' : ''}>${icon('d20')} ${r ? 'Nouveau jet' : 'Lancer'}</button>`}
      </div>
    </div>`;
    const dmgInput = dlg.querySelector('.real-dmg input');
    if (dmgInput) {
      dmgInput.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); dlg.querySelector('[data-r="realDmg"]').click(); } };
      dmgInput.focus();
    }
    // l'image des dés fait comme le bouton « Lancer » / « Nouveau jet » quand il est là
    const mainBtn = dlg.querySelector('.dlg-actions [data-r="roll"], .dlg-actions [data-r="again"]');
    dlg.querySelector('.roll-zone > .dice')?.classList.toggle('tap', !!mainBtn && !mainBtn.disabled);
    if (st.rolling) rollDice({ dice: st.res.dice.map((v) => ({ sides: 20, value: v })), nums: () => dlg.querySelectorAll('.dice.rolling .die b'), max: 20, ms: DICE_MS,
      finish: () => { st.rolling = false; if (st.then) { const go = st.then; st.then = null; go(); } draw(); },
      slots: () => dlg.querySelectorAll('.roll-zone > .dice .die'), keep: (imgs) => { st.photos = { res: st.res, imgs }; } });
    else if (st.dmgRolling) rollDice({ dice: d3Of(st.dmg), nums: () => dlg.querySelectorAll('.dmg.rolling [data-max]'), max: 6, ms: DMG_MS,
      finish: () => { st.dmgRolling = false; draw(); }, slots: () => dlg.querySelectorAll('.dmg .dmg-dice .die'), keep: (imgs) => { st.dmgPhotos = { res: st.dmg, imgs }; } });
    // la fenêtre est redessinée (dégâts, forcer le jet…) : les dés 3D déjà posés gardent leur image
    if (!st.rolling && st.photos?.res === st.res) putPhotos(dlg.querySelectorAll('.roll-zone > .dice .die'), st.photos.imgs);
    if (!st.dmgRolling && st.dmg && st.dmgPhotos?.res === st.dmg) putPhotos(dlg.querySelectorAll('.dmg .dmg-dice .die'), st.dmgPhotos.imgs);
    // Dragon ou Démon : l'effet part une fois, quand le résultat s'affiche
    if (r && (r.dragon || r.demon) && st.fx !== r) { st.fx = r; critFx(dlg.querySelector('.card.roll'), r.dragon ? 'dragon' : 'demon'); }
    if (!st.rolling && !st.dmgRolling) flushTrophies(r?.dragon || r?.demon ? 1400 : 500); // trophées : une fois les dés posés
  };
  const roll = () => {
    st.res = R.rollD20(target, st.boons, st.banes);
    settle();
    st.rolling = true;
  };
  // Résultat indiqué (vrais dés)
  const real = (k) => {
    st.res = { success: k === 'ok' || k === 'dragon', dragon: k === 'dragon', demon: k === 'demon', dice: [], kept: null, net: st.boons - st.banes, manual: true };
    settle();
  };
  const settle = () => {
    st.dmg = null; st.msg = '';
    // Jets de la séance par compétence (pour le conseil d'amélioration) ; un jet poussé ne compte pas deux fois
    if (skill && !st.counted) { st.counted = true; c.sessionUse ??= {}; c.sessionUse[skill.id] = (+c.sessionUse[skill.id] || 0) + 1; commit(false); }
    if (skill && (st.res.dragon || st.res.demon) && !skill.mark) {
      skill.mark = 'jeu'; skill.markDay = TR.todayKey(); // jour de la coche : l'amélioration comptera pour cette séance
      st.msg = `✦ ${esc(skill.name)} est cochée pour l’amélioration.`;
      commit(false);
    }
    if (st.res.dragon && weapon) st.msg += ` 💥 Coup critique : la cible ne pare ou n’esquive qu’avec un Dragon. Choisis : dés de dégâts doublés${isRanged(weapon) ? '' : ', ou une deuxième attaque gratuite (dégâts normaux)'}.`;
    if (st.res.demon && skill?.kind === 'magie') st.msg += ' Incident magique !';
    onResult?.(st.res, st);
    if (!ui.mjView) hold(TR.note(c, 'roll', { res: st.res, target, magic: skill?.kind === 'magie', sneak: boons.includes('attaque sournoise'), pushed: st.pushed }));
  };
  dlg.onclick = (e) => {
    if (e.target.closest('.roll-zone > .dice.tap') && !st.rolling && !st.dmgRolling) {
      const main = dlg.querySelector('.dlg-actions [data-r="roll"], .dlg-actions [data-r="again"]');
      if (main && !main.disabled) main.click();
      return;
    }
    const b = e.target.closest('[data-r]');
    if (!b) return;
    const k = b.dataset.r;
    if (k === 'close') { dlg.close(); render(); return; }
    if (k === 'realTog' && b.tagName !== 'INPUT') return;
    if (st.rolling || st.dmgRolling) return;
    if (k === 'boon' || k === 'bane') {
      // Jet unique déjà compté (jet de mort) : on ne change plus rien
      if (once && st.res) return;
      if (k === 'boon') st.boons = Math.max(0, st.boons + +b.dataset.d);
      else st.banes = Math.max(0, st.banes + +b.dataset.d);
      // Changer avantages ou désavantages oublie le jet précédent : on revient à l'aperçu des dés
      st.res = null; st.dmg = null; st.msg = ''; st.pushed = false;
    }
    if (k === 'realTog') {
      if (once && st.res) return;
      setRealDice(b.checked); st.res = null; st.dmg = null; st.msg = ''; st.pushed = false;
    }
    if (k === 'roll') { st.pushed = false; roll(); }
    if (k === 'real') real(b.dataset.k);
    if (k === 'again') { st.pushed = false; st.res = null; st.dmg = null; st.msg = ''; }
    if (k === 'push') {
      c.conditions[b.dataset.k] = true; st.pushed = true;
      if (!ui.mjView) hold(TR.note(c, 'push'));
      commit(false);
      if (realDice() && !noReal) { st.res = null; st.dmg = null; st.msg = `Jet forcé : tu es ${R.ATTR[b.dataset.k].cond.toLowerCase()}. Relance tes dés et indique le résultat.`; } else {
        roll();
        st.msg = `Jet forcé : tu es ${R.ATTR[b.dataset.k].cond.toLowerCase()}. ${st.msg}`;
      }
    }
    if (k === 'dmg') {
      const o = opts()[+b.dataset.o]; st.dmgCrit = !!o.crit;
      if (o.wp) {
        if (c.wp.cur < o.wp) { toast('Pas assez de points de volonté'); return; }
        c.wp.cur -= o.wp; commit(false);
      }
      const wpMsg = o.name ? `${esc(o.name)} : −${o.wp} PVol (il t’en reste ${c.wp.cur}). ` : '';
      if (realDice() && !noReal) { st.dmg = null; st.ask = { res: st.res, expr: o.expr }; st.msg = `${wpMsg}Dégâts : lance <b>${esc(o.expr)}</b> avec tes dés et indique le total.`; } else {
        st.dmg = R.rollExpr(o.expr); st.dmgRolling = true;
        if (!ui.mjView) hold(TR.note(c, 'dmg', { res: st.dmg, crit: !!o.crit }));
        st.msg = wpMsg;
      }
    }
    if (k === 'realDmg') {
      if (!asking()) return;
      const res = readRealDmg(dlg.querySelector('.real-dmg input'), st.ask.expr);
      if (!res) return;
      noteRealDmg(c, res, st.ask.expr, st.dmgCrit);
      st.dmg = res; st.ask = null; st.msg = '';
    }
    if (k === 'next') { next.onClick(); return; }
    draw();
  };
  dlg.onclose = () => { dlg.onclose = null; render(); };
  draw();
  if (!dlg.open) dlg.showModal();
}

// ================= Trophées =================
// Les trophées gagnés attendent (hold) que les dés soient posés, puis s'annoncent un par un (bannière façon jeu vidéo).
const trophyHeld = [];
const hold = (list) => { if (list?.length) trophyHeld.push(...list); };
let trophyTimer = null; let trophyBusy = false;
const diceBusy = () => !!(document.querySelector('dialog.dice3d[open]') || dlg.querySelector('.dice.rolling, .dmg.rolling, .adv.wait'));
function flushTrophies(delay = 600) {
  if (!trophyHeld.length) return;
  clearTimeout(trophyTimer);
  trophyTimer = setTimeout(() => {
    if (diceBusy() || trophyBusy) { flushTrophies(500); return; } // des dés roulent encore : on attend
    trophyNext();
  }, delay);
}
function trophyNext() {
  const t = trophyHeld.shift(); if (!t) { trophyBusy = false; return; }
  trophyBusy = true;
  let pop = document.getElementById('trophy-pop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'trophy-pop'; pop.setAttribute('popover', 'manual'); pop.setAttribute('role', 'status'); document.body.append(pop); }
  const tier = TR.TIERS[t.tier];
  const head = t.head || `🏆 Trophée débloqué · ${tier.name} · +${tier.pts} pts`; // head : trophée tournant ou titre du jour
  pop.innerHTML = `<div class="tp-card ${t.tier}"><span class="tp-ico">${t.icon}</span><span class="tp-txt"><small>${esc(head)}</small><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></span></div>`;
  // au premier plan, même au-dessus d'une fenêtre ouverte
  try { if (pop.matches(':popover-open')) pop.hidePopover(); pop.showPopover(); } catch { pop.classList.add('tp-fallback'); }
  pop.classList.remove('tp-out'); void pop.offsetWidth; pop.classList.add('tp-in');
  snd.levelUp(t.tier === 'or' && !t.lead);
  navigator.vibrate?.([20, 30, 20, 30, 60]);
  setTimeout(() => {
    pop.classList.remove('tp-in'); pop.classList.add('tp-out');
    setTimeout(() => { try { pop.hidePopover(); } catch { /* sans popover */ } pop.classList.remove('tp-out', 'tp-fallback'); trophyNext(); }, 450);
  }, 3600);
}

// Trophées tournants et titres du jour : on retient (par appareil) ce que chacun de mes personnages détient, pour
// annoncer quand il prend un trophée (carte), le perd (message) ou prend la tête d'un titre de la séance (carte, une fois par titre et par jour).
// La première fois qu'on voit un personnage, rien n'est annoncé ; groupe partagé : on attend les stats des autres.
const ROT_KEY = 'dragonbane.rotSeen';
let rotTimer = null;
function rotWatch() { clearTimeout(rotTimer); rotTimer = setTimeout(rotCheck, 400); }
function rotCheck() {
  if (ui.mjView || (group.shared?.id && cloud.user() && !statsReady)) return;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(ROT_KEY) || '{}'); } catch { seen = {}; }
  const day = TR.todayKey();
  const rows = rankRows(); const byId = Object.fromEntries(rows.map((x) => [x.cid, x]));
  const rot = TR.rotating(rows);
  const todayRows = rows.filter((x) => x.day === day && TR.active(x));
  const nm = (cid) => byId[cid]?.name || 'quelqu’un';
  const lost = []; let changed = false;
  const oldH = seen._h || {}; // détenteur de chaque trophée au dernier passage (pour dire à qui on l'a pris)
  const newH = Object.fromEntries(rot.filter((o) => o.holder).map((o) => [TR.SESSION_TITLES[o.ti][1], o.holder]));
  if (JSON.stringify(newH) !== JSON.stringify(oldH)) { seen._h = newH; changed = true; }
  for (const me of rows.filter((x) => x.me)) {
    const key = (ti) => TR.SESSION_TITLES[ti][1];
    const held = rot.filter((o) => o.holder === me.cid).map((o) => key(o.ti));
    // tête du titre du jour : seulement s'il y a au moins deux personnages en jeu aujourd'hui
    const leads = []; // [ti, ex æquo avec…]
    if (todayRows.length >= 2) TR.SESSION_TITLES.forEach(([, , val, , rotOnly], ti) => {
      if (rotOnly) return;
      const sc = todayRows.map((x) => ({ cid: x.cid, v: val(x) })).filter((o) => o.v > 0);
      const top = Math.max(0, ...sc.map((o) => o.v));
      const tops = sc.filter((o) => o.v === top).map((o) => o.cid);
      if (top > 0 && tops.includes(me.cid)) leads.push([ti, tops.filter((cid) => cid !== me.cid)]);
    });
    const old = seen[me.cid];
    const lead = old?.day === day ? [...(old.lead || [])] : [];
    const who = me.cid === C()?.id ? '' : `${me.name} · `;
    if (old) {
      for (const o of rot) {
        const k = key(o.ti); const [ic, name] = TR.ROTATING[o.ti];
        const had = (old.hold || []).includes(k);
        if (o.holder === me.cid && !had) {
          const prev = oldH[k] && oldH[k] !== me.cid ? oldH[k] : o.history.slice().reverse().find((h) => h.holder && h.holder !== me.cid)?.holder;
          trophyHeld.push({ tier: 'or', icon: ic, name, head: `${who}🏅 Trophée tournant · tu le prends`, desc: `${TR.SESSION_TITLES[o.ti][1]} : ${o.wins[me.cid]} séance${o.wins[me.cid] > 1 ? 's' : ''}${prev ? ` · pris à ${nm(prev)}` : ''}` });
        } else if (had && o.holder !== me.cid) lost.push(`${ic} ${who}${name} : ${o.holder ? `pris par ${nm(o.holder)}` : 'perdu'}`);
      }
      const fresh = leads.filter(([ti]) => !lead.includes(key(ti)));
      if (fresh.length) {
        const ti0 = fresh[0][0]; const tied = fresh.filter(([, w]) => w.length);
        trophyHeld.push({ tier: 'argent', lead: true, icon: TR.SESSION_TITLES[ti0][0], head: `${who}⚡ Séance du jour · tu prends la tête`,
          name: fresh.map(([ti]) => TR.SESSION_TITLES[ti][1]).join(', '),
          desc: fresh.length === 1 ? `${TR.SESSION_TITLES[ti0][3](byId[me.cid])}${tied.length ? ` · ex æquo avec ${tied[0][1].map(nm).join(', ')}` : ''}` : (tied.length ? `ex æquo pour ${tied.map(([ti]) => TR.SESSION_TITLES[ti][1].toLowerCase()).join(', ')}` : 'personne ne fait mieux aujourd’hui') });
      }
    }
    const next = { hold: held, day, lead: [...new Set([...lead, ...leads.map(([ti]) => key(ti))])] };
    if (JSON.stringify(next) !== JSON.stringify(old)) { seen[me.cid] = next; changed = true; }
  }
  if (changed) localStorage.setItem(ROT_KEY, JSON.stringify(seen));
  if (lost.length) toast(lost.join(' · '));
  flushTrophies();
}

// Onglet Progrès : tous les trophées, gagnés (dorés, avec la date) ou à gagner (grisés, avec la progression)
// Suspens : les trophées pas encore obtenus restent cachés (seul leur nombre est donné)
const secretLine = (n, txt = 'personne ne l’a encore débloqué') => (n ? `<p class="tr-secret">❓ <b>${n}</b> trophée${n > 1 ? 's' : ''} secret${n > 1 ? 's' : ''} : ${txt}.</p>` : '');
// Progrès : seulement les trophées obtenus par ce personnage
function trophyCard(c) {
  if (c.stub) return '';
  const s = TR.ensure(c); const got = c.trophy.got;
  const tile = (t) => `<div class="trophy ${t.tier} got" title="${esc(t.desc)}"><span class="tr-ico">${t.icon}</span><span class="tr-txt"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small><small class="tr-date">${fmtDate(got[t.id])}</small></span></div>`;
  const left = TR.TROPHIES.length - TR.count(c);
  return `<section class="card span-all trophies">
    <h2>Trophées <small class="muted">${TR.count(c)} / ${TR.TROPHIES.length} · ${TR.points(c)} pts</small></h2>
    <p class="small muted">🐉 ${+s.dragons || 0} Dragons · 👹 ${+s.demons || 0} Démons · 🎲 ${+s.rolls || 0} jets · 💥 meilleurs dégâts ${+s.maxDmg || 0}</p>
    ${TR.count(c) ? '' : '<p class="empty">Aucun trophée pour l’instant : lance les dés !</p>'}
    ${TR.GROUPS.map(([g, name]) => { const list = TR.TROPHIES.filter((t) => t.g === g && got[t.id]); return list.length ? `<h3>${name}</h3><div class="trophy-grid">${list.map(tile).join('')}</div>` : ''; }).join('')}
    ${secretLine(left, 'encore à débloquer')}
  </section>`;
}

// Classement du groupe : chaque joueur publie le résumé de ses personnages de la partie (groups/{code}/media/stats_{id})
let statsList = []; let statsStop = null; let statsGid = null; let statsErr = ''; let statsReady = false;
const statsSent = new Map(); let statsTimer = null;
function statsWatch() {
  const g = group.shared?.id || null;
  if (g === statsGid || (g && !cloud.user())) return;
  statsStop?.(); statsStop = null; statsGid = g; statsList = []; statsErr = ''; statsReady = false;
  if (!g) return;
  statsStop = cloud.watchStats(g, (l) => {
    statsList = l; statsErr = ''; statsReady = true; rotWatch();
    if (ui.tab === 'groupe' && !dlg.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) render();
  }, (e) => { statsErr = e?.code === 'permission-denied' ? 'Classement refusé par Firebase (règle « media »)' : ''; });
  store.list().forEach((c) => sendStats(c)); // mes personnages de cette partie
}
async function sendStats(c) {
  const g = group.shared?.id;
  if (!g || !cloud.user() || !c || c.stub || !inActiveGroup(c)) return;
  const sum = TR.summary(c); const key = JSON.stringify(sum);
  if (statsSent.get(c.id) === key) return;
  try { await cloud.putStats(g, c.id, { ...sum, player: group.shared.members?.[cloud.uid()] || '' }); statsSent.set(c.id, key); } catch { /* hors ligne : renvoyé au prochain changement */ }
}
function pushStats(c) { clearTimeout(statsTimer); statsTimer = setTimeout(() => sendStats(c), 2500); }

// Personnages classés : les miens (version locale, à jour) et ceux que les autres joueurs ont publiés
function rankRows() {
  const shared = !!group.shared?.id && !!cloud.user();
  const members = group.shared?.members || {};
  // Mes personnages : la version locale (à jour) ; les autres : ce qu'ils ont publié
  // Groupe partagé : seulement ses personnages, même avant que la connexion Firebase revienne (sinon ceux des autres groupes passent furtivement)
  const mine = store.list().filter((c) => !c.stub && (!group.shared?.id || inActiveGroup(c))).map((c) => ({ ...TR.summary(c), cid: c.id, player: shared ? members[cloud.uid()] || '' : '', me: true }));
  const ids = new Set(mine.map((x) => x.cid));
  const others = shared ? statsList.filter((x) => x.uid !== cloud.uid() && members[x.uid] && !ids.has(x.cid)).map((x) => ({ ...x, player: members[x.uid] || x.player || '' })) : [];
  return [...mine, ...others];
}
// Miniature d'un personnage (cid) : la vignette de mon portrait si c'est l'un des miens, sinon celle publiée dans la liste
// du groupe, sinon son initiale (ch : la fiche, quand on l'a). cls : tiny (28 px), small (32 px), inline (dans une phrase)
function charFace(cid, name, cls = 'tiny', ch = null) {
  const mine = ch?.portrait ? ch : cid ? store.list().find((c) => c.id === cid && !c.stub) : null;
  const src = (mine?.portrait ? rosterThumb(mine) : '') || (group.shared && cid ? G().roster?.[cid]?.thumb : '') || '';
  return src ? `<span class="crest ${cls} photo" style="background-image:url('${src}')" aria-hidden="true"></span>` : `<span class="crest ${cls}" aria-hidden="true">${esc((name || '?').trim().charAt(0).toUpperCase())}</span>`;
}
const faceOf = (x, cls) => charFace(x?.cid, x?.name, cls);
// Course aux trophées : chaque trophée tournant, son détenteur, et qui gagne le titre aujourd'hui (une seule carte)
function raceCard() {
  const day = TR.todayKey();
  const rows = rankRows(); const byId = Object.fromEntries(rows.map((x) => [x.cid, x]));
  const todayRows = rows.filter((x) => x.day === day && TR.active(x));
  const live = todayRows.length > 0;
  const who = (x, sub) => `<span class="race-who">${faceOf(x)}<span class="race-txt"><b>${esc(x.name)}</b><small>${sub}</small></span></span>`;
  const lines = TR.rotating(rows).map(({ ti, holder, wins, history }) => {
    const [, lbl, val, txt, rotOnly] = TR.SESSION_TITLES[ti]; const [, name] = TR.ROTATING[ti];
    const h = holder && byId[holder] ? byId[holder] : null;
    // Gagnants du jour : tous les ex æquo
    const scored = rotOnly ? [] : todayRows.map((x) => ({ x, v: val(x) })).filter((o) => o.v > 0);
    const top = Math.max(0, ...scored.map((o) => o.v));
    const bests = scored.filter((o) => o.v === top).sort((a, b) => (b.x.cid === holder) - (a.x.cid === holder));
    const best = bests[0];
    if (!h && !best) return '';
    // Pastille : ce que la séance d'aujourd'hui change pour ce trophée
    const last = history[history.length - 1];
    const prev = history[history.length - 2]?.holder;
    const chipOf = (w) => {
      if (!h || last?.day !== day) return '';
      if (w === holder) return prev !== holder ? `<span class="race-chip take">le prend</span>` : `<span class="race-chip keep">le garde</span>`;
      return (wins[w] || 0) === (wins[holder] || 0) ? `<span class="race-chip tie">égalise</span>` : '';
    };
    const n = h ? wins[holder] : 0;
    const today = best ? bests.map((o) => { const chip = chipOf(o.x.cid); return who(o.x, `${esc(txt(o.x))}${bests.length > 1 ? ' · ex æquo' : ''}${chip ? ` ${chip}` : ''}`); }).join('') : '<span class="race-none">—</span>';
    return `<div class="race-row ${h?.me ? 'me' : ''}">
      <button class="race-main" data-act="rotDetail" data-t="${ti}" title="Voir le détail du trophée">
        <span class="race-tr"><span class="race-ico">${TR.ROTATING[ti][0]}</span><span class="race-txt"><b>${esc(name)}</b><small>${esc(lbl.toLowerCase())}</small></span></span>
        ${h ? who(h, `${n} séance${n > 1 ? 's' : ''}`) : '<span class="race-none">—</span>'}
      </button>
      ${live ? `<button class="race-today" ${best ? `data-act="sesDetail" data-t="${ti}" title="Voir tout le monde aujourd’hui"` : 'disabled'}><small class="race-lbl">Aujourd’hui</small>${today}</button>` : ''}
    </div>`;
  }).filter(Boolean).join('');
  if (!lines) return '';
  return `<section class="card span-all race ${live ? 'live' : ''}">
    <h2>🏅 La course aux trophées</h2>
    <p class="small muted">Le trophée va à qui a gagné le titre le plus de séances${live ? ', et la dernière colonne dit qui le gagne aujourd’hui' : ''}.</p>
    <div class="race-head" aria-hidden="true"><span>Trophée</span><span>Détenteur</span>${live ? '<span>Aujourd’hui</span>' : ''}</div>
    <div class="race-list">${lines}</div>
    ${live ? '<div class="add-row"><button class="btn ghost small" data-act="sesTable">📊 Tableau de la séance</button></div>' : ''}
  </section>`;
}
// Une ligne des fenêtres de détail du groupe : rang, nom (joueur), valeur
const detRow = (x, i, val, muted = false) => `<div class="gd-row ${x?.me ? 'me' : ''} ${muted ? 'muted' : ''}"><span class="gd-pos">${muted ? '' : ['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="gd-who">${faceOf(x)}<span class="gd-name"><b>${esc(x?.name || '?')}</b>${x?.player ? `<small>${esc(x.player)}</small>` : ''}</span></span><span class="gd-val">${esc(val)}</span></div>`;
function rankCard() {
  const shared = !!group.shared?.id && !!cloud.user();
  const rows = rankRows().sort((a, b) => b.points - a.points || b.count - a.count || b.dragons - a.dragons || a.name.localeCompare(b.name, 'fr'));
  if (!rows.length) return '';
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `<span class="rk-n">${i + 1}</span>`;
  // Liste toujours visible ; les titres (le plus chanceux…) sont portés par les trophées tournants
  return `<section class="card span-all rank">
    <h2>🏆 Classement</h2>
    <div class="rank-list">${rows.map((x, i) => `<button class="rank-row ${x.me ? 'me' : ''} ${i < 3 ? `top${i + 1}` : ''}" data-act="rankDetail" data-cid="${esc(x.cid)}">
      <span class="rk-pos">${medal(i)}</span>
      <span class="rk-face">${faceOf(x, 'small')}</span><span class="rk-name"><b>${esc(x.name)}</b>${x.player ? `<small>${esc(x.player)}</small>` : ''}</span>
      <span class="rk-pts"><b>${x.points}</b><small>pts</small></span>
      <span class="rk-stats"><span title="Trophées">🏆 ${x.count}</span><span title="Dragons">🐉 ${x.dragons}</span><span title="Démons">👹 ${x.demons}</span><span title="Meilleurs dégâts en un jet">💥 ${x.maxDmg}</span></span>
    </button>`).join('')}</div>
    ${rows.length > 1 ? '<div class="add-row"><button class="btn ghost small" data-act="rankDetail">🏆 Comparer les trophées</button></div>' : ''}
    ${shared ? (statsErr ? `<p class="small bad">${esc(statsErr)}</p>` : '') : '<p class="small muted">Partage le groupe pour te comparer aux autres joueurs (onglet Groupe › partage).</p>'}
  </section>`;
}

// Effet Dragon (1) / Démon (20) sur la fenêtre de jet : son, vibration, et (sauf « moins d'animations »)
// Dragon : éclat doré, rayons, étincelles. Démon : flash rouge, la fenêtre tremble, fumée.
function critFx(card, kind) {
  if (!card) return;
  (kind === 'dragon' ? snd.dragon : snd.demon)();
  navigator.vibrate?.(kind === 'dragon' ? [40, 30, 40, 30, 90] : [220]);
  card.classList.remove('fx-dragon', 'fx-demon'); void card.offsetWidth; card.classList.add(`fx-${kind}`);
  if (reducedMotion()) return;
  const zone = card.querySelector('.roll-zone'); if (!zone) return;
  const box = document.createElement('div'); box.className = `crit-fx ${kind}`; box.setAttribute('aria-hidden', 'true');
  const d = zone.querySelector('.dice'); // centré sur les dés
  if (d) box.style.top = `${d.offsetTop + d.offsetHeight / 2}px`;
  box.innerHTML = kind === 'dragon'
    ? `<i class="cf-rays"></i><i class="cf-ring"></i>${Array.from({ length: 22 }, () => { const a = Math.random() * 6.283, r = 60 + Math.random() * 90; return `<i class="cf-spark" style="--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;animation-delay:${Math.random() * 150}ms"></i>`; }).join('')}`
    : `<i class="cf-flash"></i>${Array.from({ length: 9 }, (_, i) => `<i class="cf-smoke" style="--x:${(i - 4) * 22 + (Math.random() - 0.5) * 14}px;--s:${0.7 + Math.random() * 0.8};animation-delay:${i * 50 + Math.random() * 120}ms"></i>`).join('')}`;
  zone.append(box);
  setTimeout(() => { box.remove(); card.classList.remove(`fx-${kind}`); }, 2200);
}

// Récupération (repos, soins) : les dés roulent, puis le résultat. rolls : [{ label, res: R.rollExpr(…) }]
function healRoll(title, rolls, msg = '') {
  const boxes = (rolling) => rolls.map((r) => dmgBox(r.res, rolling, r.label, true)).join('');
  openDialog({
    title,
    body: `<div class="dmg-wrap heal-wrap">${boxes(true)}</div><p class="small center heal-msg" hidden>${msg}</p>`,
    actions: [closeBtn],
    onOpen: (f) => {
      const wrap = f.querySelector('.dmg-wrap');
      rollDice({ dice: rolls.flatMap((r) => d3Of(r.res)), nums: () => wrap.querySelectorAll('[data-max]'), max: 6, ms: DMG_MS,
        finish: () => { wrap.innerHTML = boxes(false); f.querySelector('.heal-msg').hidden = false; }, slots: () => wrap.querySelectorAll('.dmg-dice .die') });
    },
  });
}

// Effet « level up » de jeu vidéo sur une ligne réussie : flash doré, reflet, niveau qui rebondit, étiquette qui monte, étincelles, arpège
function levelUp(row, max) {
  snd.levelUp(max);
  navigator.vibrate?.([30, 40, 70]);
  row.classList.remove('lvlup'); void row.offsetWidth; row.classList.add('lvlup');
  if (reducedMotion()) return;
  const pop = document.createElement('span');
  pop.className = 'lvl-pop'; pop.textContent = max ? 'NIVEAU MAX !' : 'NIVEAU +1 !';
  const sparks = Array.from({ length: 14 }, () => {
    const e = document.createElement('i'); e.className = 'lvl-spark';
    e.style.cssText = `--x:${10 + Math.random() * 80}%;--dx:${(Math.random() - 0.5) * 120}px;--dy:${-15 - Math.random() * 45}px;animation-delay:${Math.random() * 120}ms`;
    return e;
  });
  row.append(pop, ...sparks);
  setTimeout(() => { pop.remove(); sparks.forEach((e) => e.remove()); }, 1800);
}
// Sans dés 3D : les lignes réussies s'allument l'une après l'autre
const levelUpAll = (f, results) => results.forEach((r, i) => { if (r.up) setTimeout(() => { const row = f.querySelectorAll('.adv')[i]; if (row?.isConnected) levelUp(row, r.s.value >= 18); }, 300 + i * 260); });

// Jets d'amélioration en dés 3D : un dé après l'autre, chacun part de sa ligne et s'y pose ; le bilan s'affiche à la fin.
// Fermer la fenêtre arrête la suite (les résultats sont déjà enregistrés).
async function advanceInTurn(f, results, die, gain) {
  const rows = [...f.querySelectorAll('.adv')];
  const show = (r, row) => { // la ligne donne son résultat ; rend la case du dé
    row.classList.remove('wait'); row.classList.toggle('up', r.up);
    row.querySelector('.die').outerHTML = die(r);
    row.querySelector(':scope > b').textContent = gain(r); // la colonne du niveau (le dé a aussi son <b>)
    return row.querySelector('.die');
  };
  for (let i = 0; i < results.length; i++) {
    const r = results[i], row = rows[i];
    if (!row.isConnected) return;
    row.scrollIntoView({ block: 'nearest' });
    const slot = row.querySelector('.die');
    slot.style.visibility = 'hidden';
    let shown = false;
    try {
      await D3.roll([{ sides: 20, value: r.roll }], () => { shown = true; return row.isConnected ? [show(r, row)] : []; }, C()?.dice3d, [slot]);
    } catch { /* dés 3D impossibles : le résultat s'affiche simplement */ }
    if (!shown && row.isConnected) show(r, row);
    if (r.up && row.isConnected) { levelUp(row, r.s.value >= 18); await new Promise((ok) => setTimeout(ok, 750)); } // le temps de voir l'effet avant le dé suivant
  }
  const sum = f.querySelector('.adv-sum');
  if (sum?.isConnected) { sum.hidden = false; sum.scrollIntoView({ block: 'nearest' }); }
}

function freeRoll(expr) {
  const go = (e) => {
    const r = R.rollExpr(e);
    openDialog({ title: e.toUpperCase(), body: `<div class="dmg-wrap">${dmgBox(r, true, '', true)}</div>`,
      actions: [closeBtn, { label: 'Relancer', primary: true, onClick: () => { go(e); return false; } }],
      onOpen: (f) => {
        const wrap = f.querySelector('.dmg-wrap'); const relaunch = f.querySelector('.dlg-actions [type=submit]');
        if (relaunch) relaunch.disabled = true;
        rollDice({ dice: d3Of(r), nums: () => wrap.querySelectorAll('[data-max]'), max: 6, ms: DMG_MS, slots: () => wrap.querySelectorAll('.dmg-dice .die'),
          finish: () => {
            wrap.innerHTML = dmgBox(r, false, '', true);
            if (relaunch) relaunch.disabled = false;
          } });
      } });
  };
  if (expr) return go(expr);
  openDialog({ title: 'Lancer des dés', body: `<div class="fields">${F.text('e', 'Expression', '2D6', 'full', 'autofocus placeholder="ex. 2D6+D4"')}</div>`,
    actions: [cancel, { label: 'Lancer', primary: true, onClick: (f) => { setTimeout(() => go(f.e.value || 'D20')); } }] });
}

// ----- Mes dés : l'apparence des dés 3D du personnage (jeu prêt à l'emploi, matière, couleurs), gardée dans c.dice3d -----
function diceLookDialog(c) {
  if (!c) return;
  const look = { ...(c.dice3d || D3.defaultLook()) };
  delete look.name;
  const swatch = (x) => (x.body ? `linear-gradient(135deg, ${x.body} 58%, ${x.ink} 58%)` : 'conic-gradient(#7d1616 0 25%, #1f1b19 0 50%, #2f5d7c 0 75%, #2f6b46 0)');
  let pv = null;
  openDialog({
    title: 'Mes dés',
    body: `<p class="small muted" style="margin-top:0">Les dés 3D de ${esc(c.name)}, sur tous ses appareils.</p>
      <canvas class="d3-preview" aria-label="Aperçu des dés"></canvas>
      <div class="d3-sets">${D3.SETS.map((x) => `<button type="button" class="d3-set" data-set="${x.set}"><i style="background:${swatch(x)}"></i>${esc(x.name)}</button>`).join('')}</div>
      <div class="d3-opts">
        <div class="field"><label>Matière</label><select name="mat">${Object.entries(D3.MATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <label class="d3-color">Dé <input type="color" name="body"></label>
        <label class="d3-color">Chiffres <input type="color" name="ink"></label>
      </div>
      <label class="check"><input type="checkbox" name="glow"><span>Chiffres lumineux</span></label>`,
    actions: [cancel, 'spacer',
      { label: 'Essayer', cls: 'ghost', onClick: () => {
        if (!D3.enabled()) { toast(D3.setting() ? 'Dés 3D impossibles ici (animations réduites par le système)' : 'Active d’abord les dés 3D dans le menu'); return false; }
        D3.roll([{ sides: 20, value: R.d(20) }, { sides: 6, value: R.d(6) }, { sides: 8, value: R.d(8) }], null, { ...look }).catch(() => toast('Les dés 3D ne se chargent pas'));
        return false;
      } },
      { label: 'Enregistrer', primary: true, onClick: () => {
        c.dice3d = { ...look };
        commit(false);
        toast('Dés enregistrés');
      } }],
    onOpen: (f) => {
      const fill = () => {
        f.querySelectorAll('.d3-set').forEach((b) => b.classList.toggle('on', b.dataset.set === look.set));
        f.mat.value = look.mat;
        f.body.value = look.body || '#1f1b19';
        f.ink.value = look.ink || '#ebc675';
        f.glow.checked = !!look.glow;
      };
      const changed = () => { pv?.set({ ...look }); fill(); };
      const custom = () => { look.set = 'custom'; };
      f.querySelectorAll('.d3-set').forEach((b) => b.addEventListener('click', () => {
        const x = D3.SETS.find((y) => y.set === b.dataset.set);
        Object.keys(look).forEach((k) => delete look[k]);
        Object.assign(look, x); delete look.name;
        changed();
      }));
      f.mat.onchange = () => { look.mat = f.mat.value; custom(); changed(); };
      f.body.oninput = () => { look.body = f.body.value; look.ink ||= f.ink.value; custom(); changed(); };
      f.ink.oninput = () => { look.ink = f.ink.value; custom(); changed(); };
      f.glow.onchange = () => { look.glow = f.glow.checked; custom(); changed(); };
      fill();
      D3.preview(f.querySelector('.d3-preview'), { ...look }).then((x) => {
        pv = x;
        if (!dlg.open || !f.isConnected) pv.stop();
        else dlg.addEventListener('close', () => pv.stop(), { once: true });
      }).catch(() => { f.querySelector('.d3-preview').hidden = true; });
    },
  });
}

// ================= Liste de courses et demandes d'achat =================
// Chaque personnage tient sa liste de courses (c.wish, onglet Sac). Une ligne peut être envoyée au groupe
// comme demande d'achat (g.requests) : le groupe vote, achète tout de suite ou commande (avances, délai).
// L'argent sort toujours de la caisse du groupe. Un achat pour un personnage est rangé dans sa fiche
// par l'appareil de son joueur (deliverPurchases) ; un achat commun va dans une monture ou un véhicule.
const parseCost = (t) => { const m = String(t || '').match(/([\d.,]+)\s*(or|argent|cuivre)/i); return m ? Math.round(parseFloat(m[1].replace(',', '.')) * { or: 100, argent: 10, cuivre: 1 }[m[2].toLowerCase()]) : 0; };
const SHOP_KINDS = [['i', 'Le sac (équipement)'], ['w', 'Les armes'], ['a', 'L’armure portée'], ['h', 'Le casque porté']];
function shopPicker() {
  const w = (k) => L.WEAPONS.map((x, i) => [i, x]).filter(([, x]) => x.kind === k && parseCost(x.cost)).map(([i, x]) => [`w:${i}`, `${x.name} — ${x.cost}`]);
  const a = (slot) => L.ARMORS.map((x, i) => [i, x]).filter(([, x]) => x.slot === slot).map(([i, x]) => [`a:${i}`, `${x.name} — ${x.cost}`]);
  const g = L.GEAR_CATS.map((cat) => [cat, L.GEAR.map((x, i) => [i, x]).filter(([, x]) => x.cat === cat).map(([i, x]) => [`g:${i}`, `${x.name} — ${fmtMoney(x.cu)}`])]);
  return libPicker([['Armes de contact', w('contact')], ['Armes à distance', w('distance')], ['Armures', a('armor')], ['Casques', a('helmet')], ...g].filter(([, o]) => o.length), 'Liste de matériel');
}
function shopLib(v) {
  const [t, i] = String(v || '').split(':');
  if (t === 'w') { const x = L.WEAPONS[i]; return x && { name: x.name, price: parseCost(x.cost), weight: 1, kind: 'w', notes: x.features || '' }; }
  if (t === 'a') { const x = L.ARMORS[i]; return x && { name: x.name, price: parseCost(x.cost), weight: 1, kind: x.slot === 'helmet' ? 'h' : 'a', notes: x.banes ? `Désavantage : ${x.banes}` : '' }; }
  if (t === 'g') { const x = L.GEAR[i]; return x && { name: x.name, price: x.cu, weight: x.w, kind: 'i', notes: x.desc || '' }; }
  return null;
}
// Fiche d'une ligne (liste perso ou demande du groupe) : objet, quantité, prix unitaire, où l'acheter
function shopItemDialog({ it, title, onSave, onDelete, extra = '', saveLabel = 'Enregistrer' }) {
  openDialog({
    title,
    body: `<div class="fields">${it.name ? '' : shopPicker()}
        ${F.text('name', 'Objet', it.name || '', 'full', it.name ? 'autofocus' : '')}
        ${F.num('qty', 'Quantité', it.qty || 1)}
        ${F.num('weight', 'Encombrement (par unité)', it.weight ?? 1)}
        ${F.select('kind', 'Se range dans', it.kind || 'i', SHOP_KINDS, 'full')}
      </div>
      ${coinFields('p_', it.price, 'Prix unitaire')}
      <div class="fields">${F.text('where', 'Où l’acheter', it.where || '', 'full', 'placeholder="Forgeron de Pont-Blanc, marché…"')}${F.area('notes', 'Notes', it.notes || '')}</div>
      ${extra}<p class="small muted shop-total"></p>`,
    actions: [...(onDelete ? [{ label: icon('trash'), cls: 'ghost', onClick: () => onDelete() }, 'spacer'] : []), cancel,
      { label: saveLabel, primary: true, onClick: (f) => {
        const name = f.name.value.trim();
        if (!name) { toast('Choisis un objet ou donne un nom'); return false; }
        return onSave({ name, qty: Math.max(1, num(f.qty.value)), weight: num(f.weight.value), kind: f.kind.value, price: totalCopper(readCoins(f, 'p_')), where: f.where.value.trim(), notes: f.notes.value.trim() }, f);
      } }],
    onOpen: (f) => {
      const tot = () => { f.querySelector('.shop-total').textContent = `Total : ${fmtMoney(totalCopper(readCoins(f, 'p_')) * Math.max(1, num(f.qty.value)))}`; };
      f.addEventListener('input', tot);
      if (f.lib) f.lib.onchange = () => {
        const x = shopLib(f.lib.value); if (!x) return;
        f.name.value = x.name; f.weight.value = x.weight; f.notes.value = x.notes; f.kind.value = x.kind;
        const m = cuToCoins(x.price); f.p_or.value = m.or || ''; f.p_argent.value = m.argent || ''; f.p_cuivre.value = m.cuivre || '';
        tot();
      };
      tot();
    },
  });
}

const reqCost = (r) => (r.status === 'commande' || r.status === 'prete' || (r.status === 'achetee' && r.total) ? +r.total || 0 : (+r.price || 0) * (+r.qty || 1));
const reqVotes = (r, s) => Object.values(r.votes || {}).filter((v) => v.v === s).map((v) => v.name);
const reqScore = (r) => reqVotes(r, 1).length - reqVotes(r, -1).length;
const voterKey = () => cloud.uid() || 'moi';
const voterName = () => (isMJ() && C()?.stub ? 'MJ' : store.current()?.name || author());
const REQ_STATE = { demande: ['📨', 'demandé'], commande: ['⏳', 'commandé'], prete: ['✅', 'prêt à récupérer'], refusee: ['✖', 'refusé'], achetee: ['✓', 'acheté'] };
const reqBadge = (r) => `<span class="tag req-${r.status}">${REQ_STATE[r.status]?.[0] || ''} ${REQ_STATE[r.status]?.[1] || ''}</span>`;
const reqDest = (r) => ({ w: 'ses armes', a: 'son armure', h: 'son casque' })[r.kind] || 'son sac';

// Ordre d'achat : commandes prêtes, commandes en cours, puis demandes dans l'ordre choisi (sinon par votes), refusées à la fin
const REQ_ORDER = { prete: 0, commande: 1, demande: 2, refusee: 3 };
const reqOpenSorted = (reqs) => reqs.filter((r) => r.status !== 'achetee').sort((a, b) => (REQ_ORDER[a.status] ?? 9) - (REQ_ORDER[b.status] ?? 9)
  || (a.status === 'demande' ? (a.rank ?? 1e9) - (b.rank ?? 1e9) : 0) || reqScore(b) - reqScore(a) || (a.at || 0) - (b.at || 0));

// Onglet Sac : ma liste de courses
function wishCard(c) {
  if (ui.guest || ui.mjView || c.stub) return '';
  const g = G(); const reqs = g.requests || [];
  const rows = (c.wish || []).map((w, i) => {
    const r = w.reqId && reqs.find((x) => x.id === w.reqId);
    const cost = (+w.price || 0) * (+w.qty || 1);
    const pos = r?.status === 'demande' ? reqOpenSorted(reqs).filter((x) => x.status === 'demande').indexOf(r) + 1 : 0;
    const st = r ? `${reqBadge(r)}${r.status === 'demande' ? ` <span class="small muted">n° ${pos} · 👍 ${reqVotes(r, 1).length} · 👎 ${reqVotes(r, -1).length}</span>` : ''}` : w.reqId ? '<span class="tag">retiré du groupe</span>' : '';
    const poor = (!r || r.status !== 'achetee') && Math.max(0, (r ? reqCost(r) - (+r.paid || 0) : cost)) > totalCopper(g.money) ? ' <span class="tag bad" title="La caisse du groupe ne suffit pas">💸 trop cher</span>' : '';
    return `<div class="wish-row" data-i="${i}">
      ${c.wish.length > 1 ? `<span class="wish-handle" title="Glisser pour changer la priorité" aria-hidden="true">⠿</span><span class="wish-rank">${i + 1}</span>` : ''}
      <button class="list-item" data-act="wishEdit" data-i="${i}"><span class="li-main"><div class="li-title">${esc(w.name)}${+w.qty > 1 ? ` <span class="muted">×${w.qty}</span>` : ''} ${st}${poor}</div>
        <div class="li-sub">${[cost ? fmtMoney(cost) : '', w.where, w.notes].filter(Boolean).map(esc).join(' · ')}</div></span></button>
      ${r ? '' : `<button class="btn small" data-act="wishSend" data-i="${i}" title="Le groupe pourra voter, puis l’acheter avec la caisse">📨 Demander<span class="wish-send-x"> au groupe</span></button>`}
    </div>`;
  }).join('') || '<div class="empty">Rien pour l’instant : note ici ce que tu aimerais t’acheter chez le marchand.</div>';
  const total = (c.wish || []).reduce((t, w) => t + (+w.price || 0) * (+w.qty || 1), 0);
  return `<section class="card span-all wish">
    <h2>🛒 Ma liste de courses</h2>
    <div class="wish-list">${rows}</div>
    ${total ? `<p class="small muted">Total : <b>${fmtMoney(total)}</b> · caisse du groupe : ${fmtMoney(totalCopper(g.money))}</p>` : ''}
    <div class="add-row"><button class="btn ghost small" data-act="wishEdit" data-i="-1">${icon('plus')} Ajouter à ma liste</button></div>
    <p class="small muted hint">${(c.wish || []).length > 1 ? 'Glisse une ligne par sa poignée ⠿ pour la classer : la plus importante en haut. ' : ''}L’argent sort de la caisse du groupe : envoie une ligne au groupe, il la vote puis l’achète ou la commande (onglet Groupe). L’objet acheté arrive tout seul dans ta fiche.</p>
  </section>`;
}
function wishDialog(i) {
  const c = C(); const w = c.wish[i];
  const r = w?.reqId && (G().requests || []).find((x) => x.id === w.reqId);
  shopItemDialog({
    it: w || {}, title: w ? w.name : 'Ma liste de courses',
    extra: r ? `<p class="small">Envoyé au groupe : ${reqBadge(r)}. Tes changements ici ne modifient pas la demande du groupe.</p>` : '',
    onDelete: w ? () => { c.wish.splice(i, 1); commit(); } : null,
    onSave: (v) => { if (w) Object.assign(w, v); else c.wish.push({ id: R.uid(), ...v }); commit(); },
  });
}
function wishSend(i) {
  const c = C(); const w = c.wish[i]; if (!w) return;
  const req = { id: R.uid(), name: w.name, qty: +w.qty || 1, price: +w.price || 0, weight: +w.weight || 0, kind: w.kind || 'i', where: w.where || '', notes: w.notes || '',
    forId: c.id, forName: c.name, by: author(), at: Date.now(), status: 'demande', paid: 0, votes: { [voterKey()]: { v: 1, name: voterName() } } };
  if (!gApply({ t: 'r:add', req }, `Demande envoyée au groupe : ${w.name}`)) return;
  w.reqId = req.id; commit();
}

// Onglet Groupe : demandes d'achat, votées et classées
function requestsCard(g) {
  const reqs = g.requests || [];
  const open = reqOpenSorted(reqs);
  const bought = reqs.filter((r) => r.status === 'achetee').sort((a, b) => (b.boughtAt || 0) - (a.boughtAt || 0)).slice(0, 10);
  const caisse = totalCopper(g.money);
  // Budget : on descend la liste dans l'ordre d'achat ; un achat est payable s'il tient dans ce qui reste après ceux du dessus
  let left = caisse; let toPay = 0; const budget = {};
  open.filter((r) => r.status !== 'refusee').forEach((r) => {
    const rest = Math.max(0, reqCost(r) - (+r.paid || 0)); toPay += rest;
    const over = rest > left; if (!over) left -= rest;
    budget[r.id] = { rest, over, alone: rest > caisse };
  });
  const okList = open.filter((r) => budget[r.id] && !budget[r.id].over); const koList = open.filter((r) => budget[r.id]?.over);
  const sum = (l) => l.reduce((t, r) => t + budget[r.id].rest, 0);
  const dem = open.filter((r) => r.status === 'demande'); const ranked = dem.some((r) => r.rank != null);
  const me = voterKey();
  const row = (r) => {
    const mine = r.votes?.[me]?.v || 0; const ups = reqVotes(r, 1); const downs = reqVotes(r, -1);
    const cost = reqCost(r); const rest = Math.max(0, cost - (+r.paid || 0));
    const b = budget[r.id];
    const money = !b?.over ? '' : b.alone ? ` <span class="tag bad" title="Même seul, la caisse ne suffit pas">💸 manque ${fmtMoney(b.rest - caisse)}</span>` : ' <span class="tag warn" title="Payable seul, mais la caisse part dans les achats placés au-dessus">⏸ après ceux du dessus</span>';
    const di = dem.indexOf(r);
    const rank = di < 0 ? '<div class="req-rank"></div>' : `<div class="req-rank"><button class="rk" data-act="reqMove" data-id="${r.id}" data-d="-1" ${di ? '' : 'disabled'} title="Acheter plus tôt">▲</button><b>${di + 1}</b><button class="rk" data-act="reqMove" data-id="${r.id}" data-d="1" ${di < dem.length - 1 ? '' : 'disabled'} title="Acheter plus tard">▼</button></div>`;
    const main = r.status === 'demande' ? `<button class="btn small" data-act="reqBuy" data-id="${r.id}">Acheter</button>`
      : r.status === 'commande' || r.status === 'prete' ? `<button class="btn small ${r.status === 'prete' ? 'gold' : 'ghost'}" data-act="reqBuy" data-id="${r.id}">Récupérer</button>` : '';
    return `<div class="req ${r.status}${b?.over ? ' over' : ''}">
      ${rank}
      <div class="req-votes"><button class="vote ${mine > 0 ? 'on' : ''}" data-act="reqVote" data-id="${r.id}" data-v="1" title="${esc(ups.join(', ') || 'Pour')}">👍 ${ups.length}</button><button class="vote down ${mine < 0 ? 'on' : ''}" data-act="reqVote" data-id="${r.id}" data-v="-1" title="${esc(downs.join(', ') || 'Contre')}">👎 ${downs.length}</button></div>
      <button class="req-main" data-act="reqOpen" data-id="${r.id}">
        <span class="req-title"><b>${esc(r.name)}${+r.qty > 1 ? ` ×${r.qty}` : ''}</b> ${reqBadge(r)}${money}</span>
        <small>${r.forName ? `pour ${r.forId ? charFace(r.forId, r.forName, 'inline') : ''}<b>${esc(r.forName)}</b>` : 'pour le groupe'} · ${fmtMoney(cost)}${+r.paid ? ` · versé ${fmtMoney(+r.paid)}, <b>reste ${fmtMoney(rest)}</b>` : ''}${r.where ? ` · ${esc(r.where)}` : ''}${r.eta ? ` · prêt : ${esc(r.eta)}` : ''}</small>
        <small class="muted">demandé par ${esc(r.by)}${r.notes ? ` · ${esc(r.notes)}` : ''}</small>
      </button>
      ${main}
    </div>`;
  };
  return `<section class="card reqs">
    <h2>🛒 Demandes d’achat</h2>
    ${toPay ? `<div class="req-budget"><span class="ok">✔ Payable maintenant : <b>${okList.length}</b>${okList.length ? ` (${fmtMoney(sum(okList))})` : ''}</span>${koList.length ? `<span class="ko">💸 Pas les moyens pour l’instant : <b>${koList.length}</b> · il manque ${fmtMoney(toPay - caisse)} pour tout</span>` : ''}<span class="muted">caisse ${fmtMoney(caisse)}</span></div>` : ''}
    ${dem.length > 1 ? `<p class="small muted">Les chiffres 1, 2, 3… donnent l’ordre d’achat des demandes : ▲▼ pour le changer${ranked ? ` · <button class="linkish" data-act="reqUnrank">revenir au classement par votes</button>` : ' (par défaut : par votes)'}.</p>` : ''}
    ${open.map(row).join('') || '<p class="empty">Aucune demande. Chaque joueur peut envoyer une ligne de sa liste de courses (onglet Sac), ou ajoute ici un achat pour le groupe.</p>'}
    ${toPay ? `<p class="small muted">À prévoir en tout : <b>${fmtMoney(toPay)}</b> · caisse : ${fmtMoney(caisse)}</p>` : ''}
    <div class="add-row"><button class="btn ghost small" data-act="reqNew">${icon('plus')} Demande pour le groupe</button></div>
    ${bought.length ? `<details class="req-done"><summary class="small">Derniers achats (${bought.length})</summary>${bought.map((r) => `<p class="small">✓ ${esc(r.name)}${+r.qty > 1 ? ` ×${r.qty}` : ''} · ${r.forName ? `pour ${esc(r.forName)}${r.delivered || !r.forId ? '' : ' <span class="muted">(arrivera dans sa fiche à la prochaine ouverture de son appli)</span>'}` : 'groupe'} · ${fmtMoney((+r.spent || 0) + (+r.paid || 0))}${r.boughtAt ? ` · ${fmtDate(r.boughtAt)}` : ''}</p>`).join('')}</details>` : ''}
  </section>`;
}
function reqNewDialog() {
  shopItemDialog({
    it: {}, title: 'Nouvelle demande d’achat', saveLabel: 'Envoyer',
    extra: '<p class="small muted">Matériel commun (tente, chariot, provisions…) : une fois acheté, il est rangé sur une monture ou un véhicule du groupe.</p>',
    onSave: (v) => {
      return gApply({ t: 'r:add', req: { id: R.uid(), ...v, forId: null, forName: '', forK: '', by: author(), at: Date.now(), status: 'demande', paid: 0, votes: { [voterKey()]: { v: 1, name: voterName() } } } }, `Demande ajoutée : ${v.name}`) && undefined;
    },
  });
}
function reqDialog(r) {
  const cost = reqCost(r); const rest = Math.max(0, cost - (+r.paid || 0));
  const ups = reqVotes(r, 1); const downs = reqVotes(r, -1);
  const again = () => setTimeout(() => { const x = (G().requests || []).find((y) => y.id === r.id); if (x) reqDialog(x); });
  const act = (label, fn, cls = 'ghost') => ({ label, cls, onClick: () => { setTimeout(fn); } });
  const del = { label: icon('trash'), cls: 'ghost', onClick: () => {
    if (+r.paid && !confirm(`${fmtMoney(+r.paid)} ont déjà été versés pour cette commande. Supprimer quand même ? (annulable dans l’historique)`)) return false;
    gApply({ t: 'r:del', id: r.id });
  } };
  const byStatus = {
    demande: [act('Modifier', () => shopItemDialog({ it: r, title: r.name, onSave: (v) => { gApply({ t: 'r:edit', id: r.id, v }); again(); return false; } })), act('Refuser', () => gApply({ t: 'r:status', id: r.id, status: 'refusee' })), act('⏳ Commander…', () => reqOrderDialog(r))],
    commande: [act('Modifier', () => reqOrderDialog(r)), act('Avance…', () => reqPayDialog(r)), act('✅ Prêt', () => gApply({ t: 'r:status', id: r.id, status: 'prete' }))],
    prete: [act('Pas encore prêt', () => gApply({ t: 'r:status', id: r.id, status: 'commande' })), act('Avance…', () => reqPayDialog(r))],
    refusee: [act('Rouvrir', () => gApply({ t: 'r:status', id: r.id, status: 'demande' }))],
  }[r.status] || [];
  const buy = r.status === 'demande' || r.status === 'commande' || r.status === 'prete' ? [{ label: `${icon('check')} ${r.status === 'demande' ? 'Acheter' : 'Récupérer'}`, primary: true, onClick: () => { setTimeout(() => reqBuyDialog(r)); } }] : [closeBtn];
  openDialog({
    title: `${r.name}${+r.qty > 1 ? ` ×${r.qty}` : ''}`,
    body: `<p>${reqBadge(r)} ${r.forK ? `pour <b>${esc(r.forName)}</b> (personnage sans fiche : noté dans son matériel)` : r.forName ? `pour <b>${esc(r.forName)}</b> (rangé dans ${reqDest(r)})` : 'pour le <b>groupe</b>'}</p>
      <p class="small">${r.status === 'commande' || r.status === 'prete' ? 'Prix convenu' : `Prix : ${fmtMoney(+r.price || 0)} pièce · total`} <b>${fmtMoney(cost)}</b>${+r.paid ? ` · avances versées ${fmtMoney(+r.paid)} · <b>reste ${fmtMoney(rest)}</b>` : ''}</p>
      ${r.where ? `<p class="small">Où : ${esc(r.where)}</p>` : ''}${r.eta ? `<p class="small">Prêt : ${esc(r.eta)}</p>` : ''}${r.notes ? `<p class="small muted">${esc(r.notes)}</p>` : ''}
      <p class="small">👍 ${ups.length ? esc(ups.join(', ')) : 'personne'} · 👎 ${downs.length ? esc(downs.join(', ')) : 'personne'}</p>
      <p class="small muted">Demandé par ${esc(r.by)}${r.at ? ` le ${fmtDate(r.at)}` : ''} · caisse : ${fmtMoney(totalCopper(G().money))}</p>`,
    actions: [del, 'spacer', ...byStatus, ...buy],
  });
}
function reqOrderDialog(r) {
  const first = r.status === 'demande';
  openDialog({
    title: `${first ? 'Commander' : 'Commande'} : ${r.name}`,
    body: `<p class="small muted">Le marchand doit le fabriquer ou le faire venir : le groupe le récupérera plus tard.</p>
      ${coinFields('t_', r.total || reqCost(r), 'Prix total convenu')}
      <div class="fields">${F.text('where', 'Chez qui', r.where || '', 'full', 'placeholder="Hilda la forgeronne…"')}${F.text('eta', 'Prêt quand', r.eta || '', 'full', 'placeholder="Dans 3 jours, à notre retour…"')}</div>
      ${coinFields('a_', 0, `Avance versée maintenant (prise dans la caisse : ${fmtMoney(totalCopper(G().money))})`)}`,
    actions: [cancel, { label: first ? '⏳ Commander' : 'Enregistrer', primary: true, onClick: (f) => {
      const total = totalCopper(readCoins(f, 't_')); const adv = totalCopper(readCoins(f, 'a_'));
      if (!total) { toast('Indique le prix total'); return false; }
      if (adv > totalCopper(G().money)) { toast(`La caisse n’a que ${fmtMoney(totalCopper(G().money))}`); return false; }
      if (!gApply({ t: 'r:order', id: r.id, total, eta: f.eta.value.trim(), where: f.where.value.trim() }, first ? `Commandé : ${r.name}` : 'Commande modifiée')) return false;
      if (adv) gApply({ t: 'r:pay', id: r.id, amount: adv }, `Avance versée : −${fmtMoney(adv)}`);
    } }],
  });
}
function reqPayDialog(r) {
  const rest = Math.max(0, reqCost(r) - (+r.paid || 0));
  openDialog({
    title: `Avance : ${r.name}`,
    body: `${coinFields('a_', 0, `Montant pris dans la caisse (reste à payer ${fmtMoney(rest)})`)}<p class="small muted">La caisse contient ${fmtMoney(totalCopper(G().money))}.</p>`,
    actions: [cancel, { label: 'Verser', primary: true, onClick: (f) => {
      const adv = totalCopper(readCoins(f, 'a_'));
      if (!adv) { toast('Indique un montant'); return false; }
      return gApply({ t: 'r:pay', id: r.id, amount: adv }, `Avance versée : −${fmtMoney(adv)}`) && undefined;
    } }],
  });
}
function reqBuyDialog(r) {
  const g = G(); const cost = Math.max(0, reqCost(r) - (+r.paid || 0));
  const own = r.forId && store.list().some((x) => x.id === r.forId);
  const pk = r.forK && g.carriers.find((x) => x.id === r.forK);
  const dest = pk ? `<p class="small">Sera noté dans le matériel de <b>${esc(pk.name)}</b> (personnage sans fiche, onglet Groupe).</p>`
    : r.forId ? `<p class="small">Sera rangé dans ${reqDest(r)} de <b>${esc(r.forName)}</b>${own ? '' : ', dès que son joueur ouvrira l’appli'}.</p>`
    : g.carriers.length ? `<div class="fields">${F.select('k', 'Ranger dans', g.carriers[0].id, [...g.carriers.map((k) => [k.id, `${carrierEmoji(k)} ${k.name}`]), ['', '— Nulle part (service, consommé…) —']], 'full')}</div>`
    : '<p class="small muted">Le groupe n’a ni monture, ni véhicule, ni coffre : l’achat ne sera rangé nulle part.</p>';
  openDialog({
    title: `${r.status === 'demande' ? 'Acheter' : 'Récupérer'} : ${r.name}${+r.qty > 1 ? ` ×${r.qty}` : ''}`,
    body: `<p>Payé par la caisse : <b>${fmtMoney(cost)}</b>${+r.paid ? ` <span class="muted">(avances déjà versées : ${fmtMoney(+r.paid)})</span>` : ''}</p>
      <p class="small ${cost > totalCopper(g.money) ? 'bad' : 'muted'}">La caisse contient ${fmtMoney(totalCopper(g.money))}.</p>${dest}`,
    actions: [cancel, { label: `${icon('check')} Payer ${fmtMoney(cost)}`, primary: true, onClick: (f) => {
      if (!gApply({ t: 'r:buy', id: r.id, k: pk ? pk.id : f.k?.value || '', date: Date.now() }, `${r.name} acheté${cost ? ` : −${fmtMoney(cost)}` : ''}`)) return false;
      deliverPurchases();
    } }],
  });
}
// Où un objet du sac peut aller : autres personnages du groupe (don), montures et véhicules
function giveTargets(c) {
  const g = G(); const ro = group.shared ? Object.entries(g.roster || {}).filter(([cid]) => cid !== c.id) : [];
  return [
    ...az(ro.map(([cid, x]) => [`g:${cid}`, `🎁 Donner à ${x.name}${x.player ? ` (${x.player})` : ''}`])),
    ...az(g.carriers.filter((k) => !isPerso(k)).map((k) => [k.id, `${carrierEmoji(k)} Ranger : ${k.name}`])),
  ];
}
// Envoie un objet (du sac, ou une arme / armure avec ses caractéristiques dans gear) vers un personnage ou un transport du groupe
function giveTo(c, dest, moved) {
  if (dest.startsWith('g:')) {
    const cid = dest.slice(2); const to = G().roster?.[cid];
    return !!to && gApply({ t: 'g:give', gift: { id: R.uid(), from: c.id, fromName: c.name, to: cid, toName: to.name, item: moved, at: Date.now() } }, `🎁 ${moved.name} donné à ${to.name}`);
  }
  const k = G().carriers.find((x) => x.id === dest); if (!k) return false;
  return gApply({ t: 'itemAdd', k: k.id, from: c.name, item: { id: R.uid(), ...moved } }, isPerso(k) ? `🎁 ${moved.name} donné à ${k.name}` : `${moved.name} rangé : ${k.name}`);
}
// Désavantages d'une armure : cases du livre (ARMOR_BANES) ; un ancien texte hors liste reste en case cochée à part
const baneSplit = (txt) => (txt || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);
function baneChecks(k, banes) {
  const have = new Set(baneSplit(banes).map(R.norm));
  const known = new Set(R.ARMOR_BANES[k].flatMap(([, sk]) => sk.map(R.norm)));
  const extra = baneSplit(banes).filter((x) => !known.has(R.norm(x)));
  return `<p class="small full vs-title">Désavantage sur</p><div class="full place-npcs bane-checks">${R.ARMOR_BANES[k].map(([l, sk], i) => `<label class="check"><input type="checkbox" name="bane_${i}" data-sk="${esc(sk.join(', '))}" ${sk.every((x) => have.has(R.norm(x))) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}${extra.map((x) => `<label class="check"><input type="checkbox" name="bane_x" data-sk="${esc(x)}" checked><span>${esc(x)}</span></label>`).join('')}</div>`;
}
const readBanes = (f) => [...f.querySelectorAll('.bane-checks input:checked')].map((b) => b.dataset.sk).join(', ');
const setBanes = (f, banes) => { const have = new Set(baneSplit(banes).map(R.norm)); f.querySelectorAll('.bane-checks input').forEach((b) => { b.checked = baneSplit(b.dataset.sk).every((x) => have.has(R.norm(x))); }); };
// Ligne d'une armure : bonus par type de dégâts, désavantages, magie
const armorSub = (a) => [R.vsText(a), a.banes ? `Désavantage : ${a.banes}` : 'Aucun désavantage', a.name && magicSummary(a.magic) && `✨ ${magicSummary(a.magic)}`].filter(Boolean).join(' · ');
const gearSummary = (g) => (g.kind === 'w' ? [g.data.damage && `dégâts ${g.data.damage}`, g.data.durability && `solidité ${g.data.durability}`, g.data.features].filter(Boolean).join(', ')
  : [`armure ${g.data.rating || 0}`, R.vsText(g.data), g.data.banes && `désavantage : ${g.data.banes}`].filter(Boolean).join(', '));
const gearTag = (it) => (it.gear ? ` <span class="tag gear">${it.gear.kind === 'w' ? '⚔️ arme' : it.gear.kind === 'armor' ? '🛡️ armure' : '🪖 casque'}</span>${it.gear.data?.broken ? ' <span class="tag bad">💥 abîmée</span>' : ''}` : '')
  + (magicOf(it) ? ' <span class="tag magic">✨ magique</span>' : '');
// ----- Objets magiques (voir R.activeMagic) -----
// Magie d'un objet du sac : dans l'objet, ou dans ses caractéristiques d'arme / d'armure
const magicOf = (it) => (it.gear ? it.gear.data?.magic : it.magic) || null;
const sgn = (n) => `${+n > 0 ? '+' : ''}${+n}`;
const magicDmg = (m) => String(m?.dmg || '').trim().replace(/^\+/, '');
function magicSummary(m) {
  if (!m) return '';
  return [m.effect, m.boons && `avantage : ${m.boons}`, m.skills, +m.hp && `PV max ${sgn(m.hp)}`, +m.wp && `PVol max ${sgn(m.wp)}`,
    +m.armor && `armure ${sgn(m.armor)}`, magicDmg(m) && `dégâts +${magicDmg(m)}`].filter(Boolean).join(' · ');
}
const magicMark = (m) => (m ? ` <span class="magic-mark" title="${esc(magicSummary(m) || 'Objet magique')}">✨</span>` : '');
// Fiche « objet magique » : effet en texte et bonus appliqués automatiquement (kind : 'item' | 'w' | 'armor')
function magicDialog(name, cur, kind, onSave) {
  const m = cur || { on: true };
  openDialog({
    title: `✨ ${name || 'Objet magique'}`,
    body: `<div class="fields">
      ${F.area('effect', 'Effet (texte libre)', m.effect || '')}
      ${F.text('boons', 'Avantage sur', m.boons || '', 'full', 'placeholder="Discrétion, Vigilance" list="dl-skills"')}
      <datalist id="dl-skills">${az((C()?.skills || []).map((x) => [x.name, x.name])).map(([n]) => `<option value="${esc(n)}">`).join('')}</datalist>
      ${F.text('skills', 'Bonus aux compétences', m.skills || '', 'full', 'placeholder="Esquive +2, Arcs +1"')}
      ${F.num('hp', 'PV max', m.hp || '', '', 'placeholder="+0"')}
      ${F.num('wp', 'PVol max', m.wp || '', '', 'placeholder="+0"')}
      ${F.num('armor', 'Valeur d’armure', m.armor || '', '', 'placeholder="+0"')}
      ${kind === 'w' ? F.text('dmg', 'Dégâts en plus', m.dmg || '', '', 'placeholder="D4, +2…"') : ''}
      ${kind === 'item' ? F.check('on', 'Effet actif (porté, tenu…) : les bonus s’appliquent', m.on !== false, 'full') : ''}
    </div><p class="small muted">${kind === 'item' ? 'Les bonus comptent tant que l’effet est actif.' : kind === 'w' ? 'Les bonus comptent tant que l’arme est à portée de main.' : 'Les bonus comptent tant que tu la portes.'} Le lanceur de dés ajoute avantages et bonus tout seul. Sépare les compétences par des virgules.</p>`,
    actions: [
      ...(cur ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { onSave(null); } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const v = { effect: f.effect.value.trim(), boons: f.boons.value.trim(), skills: f.skills.value.trim(), hp: num(f.hp.value), wp: num(f.wp.value), armor: num(f.armor.value) };
        const known = new Set(C().skills.map((x) => R.norm(x.name)));
        const badBoon = baneSplit(v.boons).filter((x) => !known.has(R.norm(x)));
        const badMod = baneSplit(v.skills).filter((x) => { const m = R.parseSkillMods(x)[0]; return !m || !known.has(m.name); });
        if (badBoon.length || badMod.length) {
          toast(badMod.some((x) => !R.parseSkillMods(x).length) ? `Bonus à écrire « Compétence +N » : ${badMod.join(', ')}` : `Compétence inconnue : ${[...badBoon, ...badMod].join(', ')} (écris le nom comme sur la fiche)`);
          return false;
        }
        if (f.dmg) v.dmg = f.dmg.value.trim();
        if (f.on) v.on = f.on.checked;
        onSave(v);
      } },
    ],
  });
}
const magicBtn = (m, open) => ({ label: m ? '✨ Magie' : '✨ Objet magique', cls: 'ghost', onClick: () => { setTimeout(open); } });
// Arme ou armure reconnue : caractéristiques gardées, ou trouvées dans la liste du livre par le nom
function gearOf(it) {
  if (it.gear) return it.gear;
  const w = libWeapon(it.name); if (w) return { kind: 'w', data: w };
  const a = L.ARMORS.find((x) => x.name === it.name); if (a) return { kind: a.slot, data: libArmor(a.name) };
  return null;
}
// Objet du sac pour une arme ou une armure qu'on retire (garde ses caractéristiques pour la rééquiper)
const gearItem = (kind, data) => ({ name: data.name || (kind === 'w' ? 'Arme' : kind === 'armor' ? 'Armure' : 'Casque'), qty: 1, weight: 1, notes: '', worn: false, gear: { kind, data: { ...data } } });
const SLOT_LABEL = { armor: 'armure', helmet: 'casque' };
// Équiper un objet du sac : arme dans la liste des armes, armure ou casque porté (l'ancien retourne dans le sac)
function equipItem(c, i, g, edit) {
  const it = c.items[i]; if (!it) return;
  if (+it.qty > 1) it.qty -= 1; else c.items.splice(i, 1);
  if (g.kind === 'w') {
    c.weapons.push({ name: it.name, skill: 'epees', damage: 'D8', bonus: 'FOR', range: '2', durability: '', grip: '1 main', features: '', strReq: 0, broken: false, ...g.data });
    commit(); toast(`⚔️ ${it.name} équipé`);
    if (edit) setTimeout(() => editWeapon(c.weapons.length - 1));
  } else {
    const old = c[g.kind];
    if (old?.name) c.items.push(gearItem(g.kind, old));
    c[g.kind] = { name: it.name, rating: 0, banes: '', ...g.data };
    commit(); toast(`🛡️ ${it.name} porté${old?.name ? ` (${old.name} rangé dans le sac)` : ''}`);
    if (edit) setTimeout(() => A.editArmor({ dataset: { k: g.kind } }));
  }
}
// ---------- Tenues : jeux d'équipement enregistrés (ex. « Combat lourd », « Discrète ») ----------
// c.outfits = [{ id, name, icon, pieces: [{ tid, slot, name }] }] · c.outfit : id de la tenue portée · c.outfitDest : dernier rangement choisi
// slot : 'armor' / 'helmet' (porté), 'w' (arme à portée de main), 'i' (objet du sac).
// Une tenue désigne les vrais objets, jamais des copies : chacun porte une marque tid (dans l'arme, l'armure,
// gear.data d'un objet du sac ou l'objet lui-même) qui le suit du sac aux transports du groupe et retour.
// Changer de tenue : les pièces d'une autre tenue sont rangées (monture, chariot… ou sac), celles de la tenue sont reprises.
// Les objets d'aucune tenue (communs) ne bougent pas. Un objet 📌 mis dans une tenue suit la tenue (le 📌 ne vaut que pour la sortie de donjon).
const OUTFIT_ICONS = ['⚔️', '🥷', '🏹', '🛡️', '🧭', '🎭', '🏰', '🌲'];
const tidOf = (it) => (it.gear ? it.gear.data?.tid : it.tid);
const tagTid = (x) => (x.tid ||= R.uid());
const outfitOf = (c, id) => (c.outfits || []).find((o) => o.id === id);
const slotWeight = (slot) => (slot === 'armor' ? 2 : 1); // comme « Donner ou ranger » d'une armure / arme
const pieceWeight = (it) => (+it.weight || 0) * (+it.qty || 1);
const pieceEnc = (it) => (it.worn ? 0 : pieceWeight(it)); // un objet porté sur soi ne compte pas
// Vêtement du livre (bottes, cape, habits…) : porté sur soi
const isClothing = (it) => { const n = R.norm(it.name); return L.GEAR.some((x) => x.cat === 'Vêtements' && R.norm(x.name) === n); };
// Objet de tenue à porter sur soi : noté à l'enregistrement (p.worn), sinon d'après l'objet
const wantWorn = (p, it) => (p.worn ?? !!(it.worn || isClothing(it)));
// Où se trouve une pièce : portée, à portée de main, dans le sac ou sur un transport du groupe (null : introuvable)
function findPiece(c, tid) {
  for (const k of ['armor', 'helmet']) if (c[k].name && c[k].tid === tid) return { at: k };
  let i = c.weapons.findIndex((w) => w.tid === tid);
  if (i >= 0) return { at: 'w', w: c.weapons[i] };
  i = c.items.findIndex((it) => tidOf(it) === tid);
  if (i >= 0) return { at: 'bag', it: c.items[i] };
  for (const k of G().carriers) {
    if (isPerso(k)) continue;
    const it = k.items.find((x) => tidOf(x) === tid);
    if (it) return { at: 'k', k, it };
  }
  return null;
}
const pieceWhere = (loc) => (loc.at === 'k' ? `${carrierEmoji(loc.k)} ${loc.k.name}` : loc.at === 'bag' ? '🎒 sac' : loc.at === 'w' ? '✋ à portée de main' : '🛡️ porté');
// Transports où ranger l'équipement retiré : montures et véhicules d'abord, puis le sac
function outfitDests(c) {
  const ks = G().carriers.filter((k) => !isPerso(k));
  const rank = (k) => ({ monture: 0, chariot: 1, charrette: 1 })[carrierKind(k)] ?? 2;
  return [...ks.sort((a, b) => rank(a) - rank(b)).map((k) => [k.id, `${carrierEmoji(k)} ${k.name}`]), ['bag', '🎒 Mon sac']];
}
const outfitDefaultDest = (c) => { const d = outfitDests(c); return d.some(([v]) => v === c.outfitDest) ? c.outfitDest : d[0][0]; };

// Ce que demande le passage à la tenue o : out (à ranger), take (à prendre), missing (introuvable)
function outfitPlan(c, o) {
  const mine = new Set(o.pieces.map((p) => p.tid));
  const others = new Set(c.outfits.filter((x) => x.id !== o.id).flatMap((x) => x.pieces.map((p) => p.tid)).filter((t) => !mine.has(t)));
  const out = []; const take = []; const missing = [];
  for (const slot of ['armor', 'helmet']) {
    const cur = c[slot]; const worn = !!(cur.name || cur.rating);
    const want = o.pieces.find((p) => p.slot === slot);
    if (want) {
      if (cur.name && cur.tid === want.tid) continue;
      const loc = findPiece(c, want.tid);
      if (!loc) { missing.push(want); if (worn && others.has(cur.tid)) out.push({ src: slot, name: cur.name, weight: slotWeight(slot) }); continue; }
      take.push({ p: want, loc });
      if (worn) out.push({ src: slot, name: cur.name || SLOT_LABEL[slot], weight: slotWeight(slot) });
    } else if (worn && cur.tid && others.has(cur.tid)) out.push({ src: slot, name: cur.name, weight: slotWeight(slot) });
  }
  c.weapons.forEach((w) => { if (w.tid && others.has(w.tid)) out.push({ src: 'w', tid: w.tid, name: w.name || 'Arme', weight: 1 }); });
  c.items.forEach((it) => { const t = tidOf(it); if (t && others.has(t)) out.push({ src: 'bag', tid: t, name: it.name, qty: +it.qty || 1, weight: pieceWeight(it), enc: pieceEnc(it), worn: !!it.worn }); });
  const wear = []; // objets de la tenue déjà dans le sac, à porter sur soi
  for (const p of o.pieces.filter((x) => x.slot === 'w' || x.slot === 'i')) {
    const loc = findPiece(c, p.tid);
    if (!loc) { missing.push(p); continue; }
    if (loc.at === 'bag' && p.slot === 'i') { if (wantWorn(p, loc.it) && !loc.it.worn) wear.push({ p, it: loc.it }); continue; }
    if (loc.at === 'w' || loc.at === 'armor' || loc.at === 'helmet') continue;
    take.push({ p, loc });
  }
  return { out, take, missing, wear };
}
// Bilan après le changement, selon le rangement choisi : armes à portée de main, encombrement, charge du transport
function outfitCheck(c, plan, dest) {
  const toBag = dest === 'bag';
  const weapons = c.weapons.length - plan.out.filter((x) => x.src === 'w').length + plan.take.filter((x) => x.p.slot === 'w').length;
  let enc = R.encUsed(c);
  plan.out.forEach((x) => { if (x.src === 'bag' && !toBag) enc -= x.enc; if (x.src !== 'bag' && toBag) enc += x.weight; });
  plan.wear.forEach((x) => { enc -= pieceWeight(x.it); });
  plan.take.forEach((x) => { if (x.p.slot === 'i' && x.loc.at === 'k' && !wantWorn(x.p, x.loc.it)) enc += pieceWeight(x.loc.it); if (x.p.slot === 'w' && x.loc.at === 'bag') enc -= pieceWeight(x.loc.it); if ((x.p.slot === 'armor' || x.p.slot === 'helmet') && x.loc.at === 'bag') enc -= pieceWeight(x.loc.it); });
  const k = toBag ? null : G().carriers.find((y) => y.id === dest);
  let load = k ? R.carrierLoad(k) : 0;
  if (k) {
    plan.out.forEach((x) => { if (!toBag) load += x.weight; });
    plan.take.forEach((x) => { if (x.loc.at === 'k' && x.loc.k.id === k.id) load -= pieceWeight(x.loc.it); });
  }
  return { weapons, enc, lim: R.encLimit(c), k, load, cap: k ? R.carrierCapacity(k) : 0 };
}
const outfitDone = (plan) => !plan.out.length && !plan.take.length && !plan.wear.length;
// Tenue en place : tout est porté / à portée de main / dans le sac (des objets d'une autre tenue restés dans le sac ne comptent pas)
const outfitOn = (plan) => !plan.take.length && !plan.wear.length && plan.out.every((x) => x.src === 'bag');
// Badge de la tenue portée : « modifiée » si l'équipement ne lui correspond plus
function outfitBadge(c) {
  const o = outfitOf(c, c.outfit); if (!o) return '';
  return `${o.icon} ${o.name}${outfitOn(outfitPlan(c, o)) ? '' : ' (modifiée)'}`;
}

function outfitsCard(c) {
  if (c.stub || ui.guest || ui.mjView) return '';
  const list = c.outfits.map((o) => {
    const on = c.outfit === o.id; const done = outfitOn(outfitPlan(c, o));
    return `<div class="outfit ${on ? 'on' : ''}">
      <button class="outfit-wear" data-act="outfitWear" data-id="${o.id}"><span class="outfit-ico">${o.icon}</span><span class="li-main"><div class="li-title">${esc(o.name)}</div><div class="li-sub">${on ? (done ? '✓ portée' : '✎ modifiée depuis') : 'Touche pour t’équiper'} · ${o.pieces.length} pièce${o.pieces.length > 1 ? 's' : ''}</div></span></button>
      <button class="icon-btn small" data-act="outfitEdit" data-id="${o.id}" aria-label="Modifier la tenue ${esc(o.name)}">${icon('edit')}</button>
    </div>`;
  }).join('');
  return `<section class="card span-all outfits">
    <h2>🎽 Tenues</h2>
    ${list ? `<div class="outfit-list">${list}</div>` : '<p class="small muted">Enregistre ton équipement actuel (armure, armes, objets du sac) sous un nom : « Combat lourd », « Discrète »… Pour changer de tenue, un seul bouton : l’équipement de l’autre tenue part sur ta monture ou dans le chariot, celui de la nouvelle revient.</p>'}
    <div class="add-row"><button class="btn ghost small" data-act="outfitEdit" data-id="">${icon('plus')} Enregistrer ma tenue actuelle</button></div>
  </section>`;
}

// Enregistrer (ou mettre à jour) une tenue à partir de l'équipement actuel
function editOutfit(c, o) {
  const isNew = !o;
  const has = new Set((o?.pieces || []).map((p) => p.tid));
  const others = (tid) => c.outfits.filter((x) => x !== o && tid && x.pieces.some((p) => p.tid === tid)).map((x) => x.icon).join(' ');
  const row = (key, label, sub, tid, def) => `<label class="check"><input type="checkbox" name="${key}" ${(isNew ? def : (has.has(tid) || def)) ? 'checked' : ''}><span>${esc(label)}${sub ? ` <small class="muted">${esc(sub)}</small>` : ''}${others(tid) ? ` <small class="muted">· aussi dans ${others(tid)}</small>` : ''}</span></label>`;
  const worn = ['armor', 'helmet'].filter((k) => c[k].name).map((k) => row(`p_${k}`, c[k].name, `${SLOT_LABEL[k]} ${c[k].rating || 0}`, c[k].tid, !others(c[k].tid)));
  const weapons = c.weapons.map((w, i) => row(`p_w${i}`, w.name || 'Arme', w.damage, w.tid, !others(w.tid)));
  // Arme ou armure du sac : peut entrer dans la tenue à portée de main / portée (prise au changement de tenue)
  const items = c.items.map((it, i) => {
    const label = `${it.base ? '📌 ' : ''}${it.name}${+it.qty > 1 ? ` ×${it.qty}` : ''}`; const g = +it.qty > 1 ? null : gearOf(it);
    if (!g) return row(`p_i${i}`, label, '', tidOf(it), false);
    const tid = tidOf(it); const cur = (o?.pieces || []).find((p) => p.tid && p.tid === tid)?.slot || '';
    const opts = [['', '— pas dans la tenue'], ['i', 'Dans le sac'], g.kind === 'w' ? ['w', '✋ À portée de main'] : [g.kind, g.kind === 'armor' ? '🛡️ Portée' : '🪖 Porté']];
    return `<div class="outfit-pick"><span>${esc(label)}${others(tid) ? ` <small class="muted">· aussi dans ${others(tid)}</small>` : ''}</span><select name="s_i${i}">${opts.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  }).filter(Boolean);
  // Pièces de cette tenue rangées ailleurs (transport) : gardées si cochées
  const away = (o?.pieces || []).map((p) => ({ p, loc: findPiece(c, p.tid) })).filter((x) => x.loc?.at === 'k');
  const awayRows = away.map((x, j) => `<label class="check"><input type="checkbox" name="p_k${j}" checked><span>${esc(x.p.name)} <small class="muted">${esc(pieceWhere(x.loc))}</small></span></label>`);
  const sec = (title, rows) => (rows.length ? `<p class="small full vs-title">${title}</p><div class="full">${rows.join('')}</div>` : '');
  openDialog({
    title: isNew ? 'Nouvelle tenue' : `${o.icon} ${o.name}`,
    cls: 'outfit-dlg',
    body: `<div class="fields">
      ${F.text('name', 'Nom', o?.name || '', 'full', 'placeholder="Combat lourd, Discrète…" required')}
      <div class="full outfit-icons">${OUTFIT_ICONS.map((x, n) => `<label class="outfit-icon"><input type="radio" name="icon" value="${x}" ${(o?.icon || (c.outfits.length % 2 ? '🥷' : '⚔️')) === x ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div>
      ${sec('Porté', worn)}${sec('Armes à portée de main', weapons)}${sec('Dans le sac (coche ce qui est propre à cette tenue)', items)}${sec('Rangé ailleurs', awayRows)}
    </div>
    <p class="small muted">Ce qui n’est coché dans aucune tenue (corde, rations…) reste toujours avec toi. Un objet 📌 coché ici suit la tenue : il part avec elle.</p>`,
    actions: [
      ...(isNew ? [] : [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.outfits = c.outfits.filter((x) => x !== o); if (c.outfit === o.id) c.outfit = null; commit(); toast(`Tenue « ${o.name} » supprimée (l’équipement ne bouge pas)`); } }, 'spacer']),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const name = f.name.value.trim(); if (!name) { toast('Donne un nom à la tenue'); return false; }
        const pieces = [];
        ['armor', 'helmet'].forEach((k) => { if (f[`p_${k}`]?.checked) pieces.push({ tid: tagTid(c[k]), slot: k, name: c[k].name }); });
        c.weapons.forEach((w, i) => { if (f[`p_w${i}`]?.checked) pieces.push({ tid: tagTid(w), slot: 'w', name: w.name || 'Arme' }); });
        c.items.forEach((it, i) => {
          const slot = f[`s_i${i}`] ? f[`s_i${i}`].value : f[`p_i${i}`]?.checked ? 'i' : '';
          if (!slot) return;
          if (!it.gear) { const g = gearOf(it); if (g) it.gear = { kind: g.kind, data: { ...g.data, ...(it.tid ? { tid: it.tid } : {}) } }; }
          pieces.push({ tid: tagTid(it.gear ? it.gear.data : it), slot, name: it.name, ...(slot === 'i' && !it.gear && (it.worn || isClothing(it)) ? { worn: true } : {}) });
        });
        for (const k of ['armor', 'helmet']) if (pieces.filter((p) => p.slot === k).length > 1) { toast(`Un${k === 'armor' ? 'e seule armure' : ' seul casque'} par tenue`); return false; }
        if (pieces.filter((p) => p.slot === 'w').length > 3) { toast('3 armes au plus à portée de main'); return false; }
        away.forEach((x, j) => { if (f[`p_k${j}`]?.checked) pieces.push(x.p); });
        if (!pieces.length) { toast('Coche au moins une pièce d’équipement'); return false; }
        const v = { name, icon: f.icon.value || '⚔️', pieces };
        if (isNew) { o = { id: R.uid(), ...v }; c.outfits.push(o); } else Object.assign(o, v);
        // Tenue déjà portée : enregistrée telle quelle ; sinon, proposer de la mettre tout de suite
        if (outfitDone(outfitPlan(c, o))) { c.outfit = o.id; commit(); toast(`${v.icon} Tenue « ${name} » enregistrée`); }
        else { commit(); setTimeout(() => wearOutfit(c, o)); }
      } }],
  });
}

// Passer à une tenue : aperçu de ce qui bouge, choix du rangement, puis changement
function wearOutfit(c, o) {
  const plan = outfitPlan(c, o);
  if (outfitDone(plan)) {
    openDialog({ title: `${o.icon} ${o.name}`, body: `<p>Tu portes déjà cette tenue.</p>${plan.missing.length ? `<p class="small bad">⚠️ Introuvable : ${esc(plan.missing.map((p) => p.name).join(', '))} (vendu, donné ou perdu ?)</p>` : ''}`,
      actions: ['spacer', { ...closeBtn, onClick: () => { if (c.outfit !== o.id) { c.outfit = o.id; commit(); } } }] });
    return;
  }
  const dests = outfitDests(c);
  const li = (txt, sub) => `<li>${esc(txt)}${sub ? ` <small class="muted">${esc(sub)}</small>` : ''}</li>`;
  const banes = (a) => (a?.banes ? `désavantage : ${a.banes}` : '');
  const report = (dest) => {
    const r = outfitCheck(c, plan, dest);
    const newArmor = ['armor', 'helmet'].map((k) => { const t = plan.take.find((x) => x.p.slot === k); const leaves = plan.out.some((x) => x.src === k); return t ? gearOf(t.loc.it || {})?.data || null : leaves ? null : c[k]; });
    const total = newArmor.reduce((n, a) => n + (+a?.rating || 0), 0);
    const bn = newArmor.map((a) => a?.banes).filter(Boolean).join(', ');
    return [
      r.weapons > 3 ? `<p class="small bad">⛔ ${r.weapons} armes à portée de main après le changement : 3 au plus. Range une arme commune dans le sac avant.</p>` : '',
      `<p class="small ${r.enc > r.lim ? 'bad' : 'muted'}">🎒 Encombrement après : <b>${r.enc}</b> / ${r.lim}${r.enc > r.lim ? ' — surchargé' : ''}</p>`,
      r.k ? `<p class="small ${r.load > r.cap ? 'bad' : 'muted'}">${carrierEmoji(r.k)} ${esc(r.k.name)} après : <b>${r.load}</b> / ${r.cap}${r.load > r.cap ? ' — trop chargé' : ''}</p>` : '',
      `<p class="small muted">🛡️ Armure après : <b>${total}</b>${bn ? ` · désavantage sur ${esc(bn)}` : ' · aucun désavantage'}</p>`,
    ].join('');
  };
  openDialog({
    title: `${o.icon} ${o.name}`,
    cls: 'outfit-dlg',
    body: `${plan.out.length ? `<p class="small vs-title">Retirer</p><ul class="outfit-moves">${plan.out.map((x) => li(`${x.name}${x.qty > 1 ? ` ×${x.qty}` : ''}`, x.src === 'armor' || x.src === 'helmet' ? 'porté' : x.src === 'w' ? 'à portée de main' : x.worn ? 'porté sur soi' : 'sac')).join('')}</ul>
      <div class="fields">${F.select('dest', 'Ranger sur', outfitDefaultDest(c), dests, 'full')}</div>` : ''}
      ${plan.take.length ? `<p class="small vs-title">Prendre</p><ul class="outfit-moves">${plan.take.map((x) => li(x.p.name, `${pieceWhere(x.loc)} → ${x.p.slot === 'w' ? 'à portée de main' : x.p.slot === 'i' ? (!x.loc.it?.gear && wantWorn(x.p, x.loc.it || {}) ? 'porté sur soi' : 'sac') : 'porté'}${x.p.slot === 'armor' || x.p.slot === 'helmet' ? ` ${banes(gearOf(x.loc.it || {})?.data) ? `· ${banes(gearOf(x.loc.it || {})?.data)}` : ''}` : ''}`)).join('')}</ul>` : ''}
      ${plan.wear.length ? `<p class="small vs-title">Porter sur soi</p><ul class="outfit-moves">${plan.wear.map((x) => li(x.it.name, 'sac → porté sur soi')).join('')}</ul>` : ''}
      ${plan.missing.length ? `<p class="small bad">⚠️ Introuvable : ${esc(plan.missing.map((p) => p.name).join(', '))} (vendu, donné ou perdu ?). Le reste peut quand même changer.</p>` : ''}
      <div class="outfit-report">${report(plan.out.length ? outfitDefaultDest(c) : 'bag')}</div>
      <p class="small muted">Rien ne change pour les objets qui ne sont dans aucune tenue. Le temps pour se changer reste à l’appréciation du MJ.</p>`,
    actions: ['spacer', cancel, { label: 'Changer de tenue', primary: true, onClick: (f) => {
      const dest = f.dest?.value || 'bag';
      if (outfitCheck(c, plan, dest).weapons > 3) { toast('3 armes au plus à portée de main'); return false; }
      applyOutfit(c, o, dest);
    } }],
    onOpen: (f) => { if (f.dest) f.dest.onchange = () => { f.querySelector('.outfit-report').innerHTML = report(f.dest.value); }; },
  });
}

function applyOutfit(c, o, dest) {
  const plan = outfitPlan(c, o);
  const toBag = dest === 'bag'; let failed = 0;
  // 1. Ranger les pièces des autres tenues
  for (const x of plan.out) {
    if (x.src === 'armor' || x.src === 'helmet') {
      const a = c[x.src];
      if (toBag) c.items.push({ ...gearItem(x.src, a), weight: slotWeight(x.src) });
      else if (!giveTo(c, dest, { name: a.name || SLOT_LABEL[x.src], qty: 1, weight: slotWeight(x.src), notes: '', gear: { kind: x.src, data: { ...a } } })) { failed++; continue; }
      Object.assign(a, R.emptyArmor());
    } else if (x.src === 'w') {
      const i = c.weapons.findIndex((w) => w.tid === x.tid); if (i < 0) continue;
      const w = c.weapons[i];
      if (toBag) c.items.push(gearItem('w', w));
      else if (!giveTo(c, dest, { name: w.name || 'Arme', qty: 1, weight: 1, notes: '', gear: { kind: 'w', data: { ...w } } })) { failed++; continue; }
      c.weapons.splice(i, 1);
    } else if (!toBag) {
      const i = c.items.findIndex((it) => tidOf(it) === x.tid); if (i < 0) continue;
      const { id, ...it } = c.items[i];
      if (!giveTo(c, dest, it)) { failed++; continue; }
      c.items.splice(i, 1);
    }
  }
  // 2. Porter sur soi les vêtements de la tenue déjà dans le sac
  plan.wear.forEach((x) => { x.it.worn = true; });
  // 3. Reprendre les pièces de la tenue (là où elles sont maintenant)
  for (const { p } of plan.take) {
    const loc = findPiece(c, p.tid); if (!loc) { failed++; continue; }
    let i;
    if (loc.at === 'k') {
      const it = loc.it;
      if (!gApply({ t: 'itemTake', k: loc.k.id, id: it.id, who: c.name })) { failed++; continue; }
      c.items.push({ id: R.uid(), name: it.name, qty: +it.qty || 1, weight: +it.weight || 0, notes: it.notes || '', worn: p.slot === 'i' && !it.gear && wantWorn(p, it), ...(it.base ? { base: true } : {}), ...(it.gear ? { gear: it.gear } : {}), ...(it.magic ? { magic: it.magic } : {}), ...(it.tid ? { tid: it.tid } : {}) });
      i = c.items.length - 1;
    } else if (loc.at === 'bag') i = c.items.indexOf(loc.it);
    else continue;
    if (p.slot === 'i') continue;
    // Arme à portée de main, armure ou casque porté
    const it = c.items[i]; const g = gearOf(it); if (!g) continue;
    const data = { ...g.data, tid: p.tid };
    c.items.splice(i, 1);
    if (p.slot === 'w') c.weapons.push({ name: it.name, skill: 'epees', damage: 'D8', bonus: 'FOR', range: '2', durability: '', grip: '1 main', features: '', strReq: 0, broken: false, ...data });
    else {
      const old = c[p.slot];
      if (old?.name) c.items.push({ ...gearItem(p.slot, old), weight: slotWeight(p.slot) }); // armure commune encore portée : dans le sac
      c[p.slot] = { name: it.name, rating: 0, banes: '', ...data };
    }
  }
  c.outfit = o.id;
  if (!toBag) c.outfitDest = dest;
  commit();
  const where = toBag ? 'le sac' : G().carriers.find((k) => k.id === dest)?.name || 'le transport';
  toast(`${o.icon} Tenue « ${o.name} »${plan.out.length ? ` · retiré dans ${where}` : ''}${failed ? ` · ⚠️ ${failed} pièce${failed > 1 ? 's' : ''} n’a pas pu bouger` : ''}`);
}

// Champ « Donner à… » des armes et armures
const giveField = (c) => (C()?.stub || ui.guest || ui.mjView ? '' : (() => { const t = giveTargets(c); return t.length ? F.select('dest', 'Donner ou ranger', '', [['', '— Garder —'], ...t], 'full') : ''; })());

// Vignette du portrait pour le groupe (calculée une fois par portrait ; null tant qu'elle n'est pas prête)
const rosterThumbs = new Map();
function rosterThumb(ch) {
  if (!ch.portrait) return '';
  const crop = ch.portraitCrop || 'auto';
  const key = `${ch.portrait.length}:${ch.portrait.slice(-48)}:${JSON.stringify(crop)}`;
  if (rosterThumbs.has(key)) return rosterThumbs.get(key);
  rosterThumbs.set(key, null);
  shrinkImage(ch.portrait, false, 128, crop).then((t) => {
    rosterThumbs.set(key, t); publishRoster();
    // Blasons et course aux trophées montrent aussi la vignette (même sans groupe partagé)
    if (!dlg.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) render();
  }).catch(() => rosterThumbs.set(key, ''));
  return null;
}
// Chaque appareil annonce au groupe ses personnages (nom, joueur, peuple, métier, vignette) :
// liste des personnages dans la carte du groupe, et dons d'objets
function publishRoster() {
  if (!group.shared || ui.guest) return;
  const ro = G().roster || {};
  for (const ch of store.list()) {
    if (ch.stub || !inActiveGroup(ch)) continue;
    const cur = ro[ch.id];
    const thumb = rosterThumb(ch);
    const v = { name: ch.name || 'Sans nom', player: ownerName(), owner: cloud.uid() || '',
      kin: (ch.kin === 'autre' ? ch.kinName : R.KIN[ch.kin]?.name) || '',
      prof: (ch.profession === 'autre' ? ch.professionName : R.PROF[ch.profession]?.name) || '',
      thumb: thumb ?? cur?.thumb ?? '' };
    if (cur && ['name', 'player', 'kin', 'prof', 'thumb'].every((f) => (cur[f] || '') === v[f])) continue;
    try { group.apply({ t: 'ro:set', cid: ch.id, v }, ch.name); } catch { /* hors ligne : on réessaiera */ }
  }
  // Fantômes : un de mes personnages annoncé dans la liste, mais qui a quitté ce groupe ou a été supprimé
  const me = cloud.uid();
  if (!me) return;
  for (const [cid, x] of Object.entries(ro)) {
    if (x.owner !== me) continue;
    const ch = store.list().find((y) => y.id === cid);
    if (ch ? !inActiveGroup(ch) : store.isDeleted(cid)) { try { group.apply({ t: 'ro:del', cid }, x.name || 'Personnage'); } catch { /* déjà retiré */ } }
  }
}
// Retire un personnage de la liste du groupe (et du prêt) ; envoie tout de suite si possible
async function leaveRoster(c, gid) {
  if (!group.shared || group.shared.id !== gid) return;
  if (lentHere(c)) { try { group.apply({ t: 'p:unlend', id: c.id }, c.name); } catch { /* déjà rendu */ } cloud.deletePerso(gid, c.id).catch(() => {}); }
  if (cloud.user()) { playSent.delete(c.id); cloud.deletePlayPerso(gid, c.id).catch(() => {}); }
  try { group.apply({ t: 'ro:del', cid: c.id }, c.name); } catch { /* déjà retiré */ }
  await group.flush().catch(() => {});
}
// Objets donnés à un de mes personnages : rangés dans son sac
function receiveGifts() {
  let n = 0;
  for (const x of [...(G().gifts || [])]) {
    const ch = store.list().find((y) => y.id === x.to); if (!ch) continue;
    try { group.apply({ t: 'g:recv', id: x.id }, ch.name); } catch { continue; }
    const gear = x.item.gear; const where = 'son sac';
    ch.items.push({ name: x.item.name, qty: +x.item.qty || 1, weight: +x.item.weight || 0, notes: x.item.notes || '', worn: false, ...(gear ? { gear } : {}), ...(x.item.magic ? { magic: x.item.magic } : {}) });
    ch.updatedAt = Date.now(); store.save();
    toast(x.back ? `↩ ${x.item.name} revient à ${ch.name} (don annulé, dans ${where})` : `🎁 ${ch.name} reçoit ${x.item.name}${+x.item.qty > 1 ? ` ×${x.item.qty}` : ''} de ${x.fromName} (dans ${where})`);
    n++;
  }
  return n;
}
function deliverPurchases() {
  publishRoster();
  return deliverBought() + receiveGifts();
}
// Achats du groupe pour un de mes personnages : rangés dans sa fiche (sur l'appareil de son joueur)
function deliverBought() {
  const list = (G().requests || []).filter((r) => r.status === 'achetee' && r.forId && !r.delivered);
  let n = 0;
  for (const r of list) {
    const ch = store.list().find((x) => x.id === r.forId); if (!ch) continue;
    const qty = +r.qty || 1; let where = 'son sac';
    const slot = r.kind === 'a' ? 'armor' : r.kind === 'h' ? 'helmet' : '';
    if (r.kind === 'w') {
      for (let k = 0; k < qty; k++) ch.weapons.push(libWeapon(r.name) || { name: r.name, skill: 'epees', damage: 'D8', bonus: 'FOR', range: '2', durability: '', grip: '1 main', features: r.notes || '', strReq: 0, broken: false });
      where = 'ses armes';
    } else if (slot && !ch[slot]?.name) {
      ch[slot] = libArmor(r.name) || { name: r.name, rating: 0, banes: '' }; where = slot === 'armor' ? 'son armure' : 'son casque';
    } else ch.items.push({ name: r.name, qty, weight: +r.weight || 0, notes: r.notes || '', worn: false });
    ch.wish = (ch.wish || []).filter((w) => w.reqId !== r.id);
    ch.updatedAt = Date.now(); store.save();
    try { group.apply({ t: 'r:deliver', id: r.id }, ch.name); } catch { /* déjà rangé ailleurs */ }
    toast(`🛒 ${ch.name} reçoit ${r.name}${qty > 1 ? ` ×${qty}` : ''} (rangé dans ${where})`);
    n++;
  }
  return n;
}
// À l'ouverture : des demandes attendent mon avis, ou une commande est prête
let shopReminded = false;
function remindShop() {
  if (shopReminded || !C() || ui.guest || ui.mjView) return;
  const reqs = G().requests || []; if (!reqs.length) return;
  shopReminded = true;
  const me = voterKey();
  const toVote = reqs.filter((r) => r.status === 'demande' && !r.votes?.[me]).length;
  const ready = reqs.filter((r) => r.status === 'prete').length;
  const parts = [toVote && `${toVote} demande${toVote > 1 ? 's' : ''} d’achat attend${toVote > 1 ? 'ent' : ''} ton avis`, ready && `${ready} commande${ready > 1 ? 's' : ''} prête${ready > 1 ? 's' : ''} à récupérer`].filter(Boolean);
  if (parts.length) toast(`🛒 ${parts.join(' · ')} (onglet Groupe)`);
}

// ================= Création de personnage =================
// Deux chemins : l'assistant pas à pas (règles du livre, avec tirages) ou la saisie d'une fiche qui existe déjà.
function creationDialog() {
  openDialog({
    title: 'Nouveau personnage',
    body: `<div class="create-choice">
        <button type="button" class="create-opt" data-cc="wizard"><b>🧙 Assistant pas à pas</b><small>Un nouveau personnage selon les règles : peuple, profession, âge, nom, attributs (4D6), compétences, équipement de départ, sorts, faiblesse, souvenir et apparence. Choisis ou laisse les dés décider.</small></button>
        <button type="button" class="create-opt" data-cc="sheet"><b>📄 Recopier une fiche existante</b><small>Ton personnage existe déjà sur papier : saisis directement ses attributs, ses compétences, ses capacités et ses PV, sans tirage ni contrainte.</small></button>
        <button type="button" class="create-opt" data-cc="file"><b>📥 Importer un personnage</b><small>Tu as un fichier de personnage (.json) exporté depuis cette appli, sur un autre appareil ou envoyé par un ami : il est ajouté tel quel, avec son équipement, ses sorts et ses notes.</small></button>
      </div>`,
    actions: [cancel],
    onOpen: (f) => f.querySelectorAll('[data-cc]').forEach((b) => { b.onclick = () => (b.dataset.cc === 'wizard' ? creationWizard() : b.dataset.cc === 'file' ? importCharacter() : existingSheetDialog()); }),
  });
}

// Importe un personnage depuis un fichier exporté (rangé dans le groupe choisi depuis la bannière, s'il y en a un)
function importCharacter() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    let n = 0;
    try { n = store.importAll(await inp.files[0].text()); } catch { toast('Fichier illisible : choisis un fichier exporté depuis la fiche (.json)'); return; }
    if (!n) { toast('Aucun personnage dans ce fichier'); return; }
    const c = store.current();
    if (ui.newInGroup && c) { c.groupId = ui.newInGroup; store.save(); group.switchTo(c.groupId); }
    ui.newInGroup = null; setMjActive(false);
    ui.mode = 'normal'; ui.tab = 'fiche';
    dlg.close(); render(); window.scrollTo(0, 0);
    toast(n > 1 ? `${n} personnages importés` : `${c?.name || 'Personnage'} importé`);
  };
  inp.click();
}

// Enregistre le personnage créé (dans le groupe choisi depuis la bannière, sinon sans groupe)
function finishCreation(c, msg) {
  if (ui.newInGroup) { c.groupId = ui.newInGroup; store.add(c); group.switchTo(c.groupId); } else { store.add(c); group.deactivate(); }
  ui.newInGroup = null; setMjActive(false);
  ui.mode = 'normal'; ui.tab = 'fiche';
  dlg.close(); render(); window.scrollTo(0, 0);
  toast(msg);
}

const pickOne = (arr) => arr[R.d(arr.length) - 1];
const libWeapon = (name) => { const x = L.WEAPONS.find((w) => w.name === name); return x ? { name: x.name, skill: x.skill, damage: x.damage, bonus: x.bonus, strReq: x.str || 0, grip: x.grip, range: x.range, durability: x.dur, features: x.features, broken: false } : null; };
const libArmor = (name) => { const x = L.ARMORS.find((a) => a.name === name); return x ? { name: x.name, rating: x.rating, banes: x.banes, vs: { ...(x.vs || {}) } } : null; };
const libSpell = (x) => ({ name: x.name, school: x.school, rank: x.rank, prereq: x.prereq, req: x.req, time: x.time, range: x.range, duration: x.duration, desc: x.desc, power: x.power, prepared: false });
// Texte d'un lot d'équipement (les armes au choix séparées par « ou »)
const gearSetText = (set) => [...set.items.map((it) => (it.w ? [].concat(it.w).join(' ou ') : it.a || it.h || it.i)), `${set.food} rations`, `${set.silver} argent`].join(', ');

function creationWizard() {
  const st = {
    step: 0, kin: 'humain', prof: 'guerrier', school: 'elementalisme', age: 'adulte', name: '', nick: '', ability: '',
    attrs: Object.fromEntries(R.ATTRS.map((a) => [a.key, null])), pending: null, swapped: false, swapSel: null, manualAttrs: realDice(),
    trained: new Set(), gear: null, weaponPick: {}, food: null, silver: null, tricks: new Set(), spells: new Set(),
    weakness: '', memento: '', appearance: '',
  };
  const isMage = () => st.prof === 'mage';
  const steps = () => ['peuple', 'profession', 'nom', 'attributs', 'competences', 'equipement', ...(isMage() ? ['magie'] : []), 'personnalite', 'recap'];
  const ageOf = () => R.AGE[st.age];
  const finalAttr = (k) => (st.attrs[k] == null ? null : clamp(st.attrs[k] + (ageOf().mods[k] || 0), 1, 18));
  const profSkills = () => (isMage() ? R.SCHOOLS[st.school].skills : R.PROF[st.prof].skills);
  const need = () => 6 + ageOf().free;
  const dice = (expr) => (realDice() ? null : R.rollExpr(expr).total);
  const rollBtn = (what, label) => `<button type="button" class="btn small ghost" data-wz="${what}">${icon('d20')} ${label}</button>${lastRoll(what)}`;
  // Le dernier tirage, à côté de son bouton : les dés tirés (les dés 3D viennent s'y poser), par groupe (lot, rations, argent…)
  const lastRoll = (what) => (st.last?.k === what ? `<span class="wz-last">${st.last.groups.map((g) => `<span class="wz-lg">${g.label ? `<small>${g.label}</small>` : ''}${g.dice.map((d) => dieEl(d.f, d.v, 'small')).join('')}</span>`).join('')}</span>` : '');
  // Tirage : les dés 3D partent du bouton, roulent, puis se posent dans les cases du résultat ; sans dés 3D, le résultat s'affiche tout de suite.
  // apply() : change l'assistant selon le tirage (déjà fait) ; groups : les dés tirés ; slots : où se posent les dés (par défaut à côté du bouton, .wz-last)
  const roll3d = (b, groups, apply, slots = '.wz-last .die') => {
    const dice = groups.flatMap((g) => g.dice.map((d) => ({ sides: d.f, value: d.v })));
    const done = () => { apply(); st.last = slots === '.wz-last .die' && groups.length ? { k: b.dataset.wz, groups } : null; draw(); };
    if (!dice.length || !D3.enabled() || !D3.canRoll(dice)) { done(); return; }
    st.rolling = true;
    let landed = false;
    D3.roll(dice, () => { landed = true; st.rolling = false; done(); return [...dlg.querySelectorAll(slots)]; }, C()?.dice3d, dice.map(() => b))
      .catch(() => { st.rolling = false; if (!landed) done(); });
  };
  const die1 = (f, v) => ({ f, v });
  const exprDice = (res) => (res?.dice || []).map((d) => die1(d.f, d.v));
  const defaultTrained = () => { st.trained = new Set(isMage() ? [st.school] : []); };

  const views = {
    peuple: () => {
      const k = R.KIN[st.kin];
      return `<p class="small muted">Étape 1 : ton peuple. Il donne ta capacité innée et ton déplacement.</p>
        <div class="fields">${F.select('kin', 'Peuple', st.kin, R.KINS.filter((x) => x.key !== 'autre').map((x) => [x.key, x.name]))}</div>
        <div class="add-row">${rollBtn('kin', 'Tirer au D12')}</div>
        <div class="wz-info"><b>${esc(k.name)}</b> · déplacement ${k.move}${k.abilities.map(([n, wp]) => `<p class="small"><b>${esc(n)}</b>${wp ? ` (${wp} PVol)` : ''} : ${esc(R.abilityInfo(n)?.desc || '')}</p>`).join('')}</div>`;
    },
    profession: () => {
      const p = R.PROF[st.prof];
      const choices = CD.ABILITY_CHOICE[st.prof];
      return `<p class="small muted">Étape 2 : ta profession. Elle donne tes compétences de départ, ta capacité héroïque et ton équipement.</p>
        <div class="fields">${F.select('prof', 'Profession', st.prof, R.PROFESSIONS.filter((x) => x.key !== 'autre').map((x) => [x.key, x.name]))}
          ${isMage() ? F.select('school', 'École de magie', st.school, Object.entries(R.SCHOOLS).map(([k, s]) => [k, s.name])) : ''}
          ${choices ? F.select('ability', 'Capacité héroïque', st.ability || choices[0], az(choices.map((n) => [n, n]))) : ''}</div>
        <div class="add-row">${rollBtn('prof', 'Tirer au D10')}</div>
        <div class="wz-info"><p class="small"><b>Attribut clé :</b> ${p.attr || '—'}</p>
          <p class="small"><b>Compétences :</b> ${profSkills().map((id) => esc(R.SKILL[id].name)).join(', ')}</p>
          <p class="small"><b>Capacité héroïque :</b> ${isMage() ? 'aucune au départ : tu as ta magie (3 tours et 3 sorts de rang 1).' : esc(choices ? (st.ability || choices[0]) : p.ability)}${!isMage() ? ` — ${esc(R.findHeroic(choices ? (st.ability || choices[0]) : p.ability)?.desc || '')}` : ''}</p></div>`;
    },
    nom: () => `<p class="small muted">Étape 3 : ton âge et ton nom.</p>
        <div class="fields">${F.select('age', 'Âge', st.age, R.AGES.map((a) => [a.key, a.name]))}</div>
        <div class="add-row">${rollBtn('age', 'Tirer l’âge au D6')}</div>
        <p class="small wz-info">${esc(ageOf().name)} : ${6 + ageOf().free} compétences entraînées${Object.keys(ageOf().mods).length ? ` · attributs ${Object.entries(ageOf().mods).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ')}` : ''}.</p>
        <div class="fields">${F.text('name', 'Nom', st.name, 'full', 'placeholder="Choisis-en un, ou tire-le dans la liste de ton peuple"')}
          ${F.text('nick', 'Surnom (facultatif)', st.nick, 'full')}</div>
        <div class="add-row">${rollBtn('name', `Nom ${esc(R.KIN[st.kin].name.toLowerCase())} au hasard`)}${rollBtn('nick', `Surnom de ${esc(R.PROF[st.prof].name.toLowerCase())}`)}</div>
        <p class="small muted">Noms typiques : ${CD.NAMES[st.kin].join(', ')}.</p>`,
    attributs: () => {
      const done = R.ATTRS.every((a) => st.attrs[a.key] != null);
      const cells = R.ATTRS.map((a) => {
        const v = st.attrs[a.key]; const fv = finalAttr(a.key); const mod = ageOf().mods[a.key];
        if (st.manualAttrs) return `<div class="field wz-attr"><label>${a.key}</label><input type="number" name="at_${a.key}" min="3" max="18" inputmode="numeric" value="${v ?? ''}"><small>${mod ? `âge ${mod > 0 ? '+' : ''}${mod}` : ''}</small></div>`;
        const cls = v == null ? (st.pending ? 'open' : '') : st.swapSel === a.key ? 'sel' : '';
        return `<button type="button" class="wz-attr ${cls}" data-at="${a.key}" ${v == null && !st.pending ? 'disabled' : ''}><span>${a.key}</span><b>${fv ?? '—'}</b><small>${v != null && mod ? `${v} ${mod > 0 ? '+' : ''}${mod} (âge)` : esc(a.name)}</small></button>`;
      }).join('');
      const derived = done ? (() => { const g = (k) => finalAttr(k); return `<p class="small wz-info">PV ${g('CON')} · PVol ${g('VOL')} · déplacement ${R.KIN[st.kin].move + R.moveMod(g('AGI'))} · bonus aux dégâts FOR ${R.damageBonus(g('FOR')) || '—'}, AGI ${R.damageBonus(g('AGI')) || '—'}</p>`; })() : '';
      return `<p class="small muted">Étape 4 : tes attributs. Lance 4D6 et garde les trois meilleurs, puis place le score sur l’attribut de ton choix ; six fois. Une fois tout placé, tu peux échanger deux scores. L’âge s’applique ensuite (18 au plus).</p>
        <label class="check"><input type="checkbox" data-wz="manual" ${st.manualAttrs ? 'checked' : ''}><span>🎲 Je lance mes dés (je saisis les scores)</span></label>
        ${st.manualAttrs ? '' : `<div class="wz-roll">${st.pending ? `<div class="dice">${st.pending.dice.map((v, i) => dieEl(6, v, `small ${i === st.pending.drop ? 'drop' : ''}`)).join('')}</div><p class="small"><b>${st.pending.total}</b> : touche l’attribut où le placer.</p>`
          : !done ? rollBtn('attr', `Lancer 4D6 (${R.ATTRS.filter((a) => st.attrs[a.key] == null).length} restants)`) : `<p class="small">${st.swapped ? 'Échange fait.' : 'Tu peux échanger deux scores : touche-les l’un après l’autre.'}</p>`}
          ${R.ATTRS.some((a) => st.attrs[a.key] != null) ? `<button type="button" class="btn small ghost" data-wz="attrReset">Recommencer</button>` : ''}</div>`}
        <div class="wz-attrs">${cells}</div>${derived}`;
    },
    competences: () => {
      const prof = profSkills(); const n = st.trained.size; const inProf = [...st.trained].filter((id) => prof.includes(id)).length;
      const profName = `${R.PROF[st.prof].name}${isMage() ? ` (${R.SCHOOLS[st.school].name})` : ''}`;
      const box = (s) => {
        const on = st.trained.has(s.id); const locked = isMage() && s.id === st.school;
        const a = finalAttr(s.attr);
        return `<label class="check skill-check ${prof.includes(s.id) ? 'sugg' : ''}"${prof.includes(s.id) ? ' title="Compétence de ta profession"' : ''}><input type="checkbox" data-sk="${s.id}" ${on ? 'checked' : ''} ${locked || (!on && n >= need()) ? 'disabled' : ''}><span>${prof.includes(s.id) ? '<i class="prof-star" aria-label="profession">★</i> ' : ''}${esc(s.name)} <small>${s.attr} · ${on ? R.startValue(s.kind, a, true) : R.startValue(s.kind, a, false)}</small></span></label>`;
      };
      return `<p class="small muted">Étape 5 : tes compétences. <b>${need()}</b> compétences entraînées (âge ${esc(ageOf().name.toLowerCase())}), dont au moins <b>6</b> de ta profession (<b>${esc(profName)}</b> : <span class="prof-key"><i class="prof-star">★</i> en doré</span>). Une compétence entraînée vaut le double de sa chance de base.</p>
        <p class="small wz-count ${n === need() && inProf >= 6 ? 'good' : ''}">Choisies : <b>${n}</b> / ${need()} · de la profession : <b>${inProf}</b> / 6 au moins</p>
        ${['gen', 'arme', 'magie'].map((k) => {
          // même ordre que la fiche : générales puis armes, par ordre alphabétique, lu colonne par colonne ; la magie : seulement celle de la profession
          const list = R.SKILLS.filter((s) => s.kind === k && (k !== 'magie' || prof.includes(s.id))).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
          return list.length ? `<h3>${R.SKILL_KINDS[k]}</h3><div class="checks wz-skills" style="--r2:${Math.ceil(list.length / 2)};--r3:${Math.ceil(list.length / 3)}">${list.map(box).join('')}</div>` : '';
        }).join('')}`;
    },
    equipement: () => {
      const sets = CD.GEAR_SETS[st.prof];
      const set = st.gear != null ? sets[st.gear] : null;
      return `<p class="small muted">Étape 6 : ton équipement de départ. Choisis un des trois lots de ta profession (ou tire-le au D6). Tu as aussi des vêtements simples.</p>
        <div class="checks one">${sets.map((s, i) => `<label class="check wz-set"><input type="radio" name="gear" value="${i}" ${st.gear === i ? 'checked' : ''}><span><b>${i * 2 + 1}–${i * 2 + 2}</b> ${esc(gearSetText(s))}</span></label>`).join('')}</div>
        <div class="add-row">${rollBtn('gear', 'Tirer au D6')}</div>
        ${set ? `${set.items.map((it, j) => (Array.isArray(it.w) ? F.select(`wp_${j}`, 'Arme au choix', st.weaponPick[j] || it.w[0], az(it.w.map((n) => [n, n]))) : '')).join('')}
          <div class="fields">
            <div class="field"><label>Rations (${set.food})</label><input type="number" name="food" min="1" inputmode="numeric" value="${st.food ?? ''}" placeholder="${realDice() ? 'tes dés' : ''}"></div>
            <div class="field"><label>Pièces d’argent (${set.silver})</label><input type="number" name="silver" min="1" inputmode="numeric" value="${st.silver ?? ''}" placeholder="${realDice() ? 'tes dés' : ''}"></div>
          </div>${realDice() ? '' : `<div class="add-row">${rollBtn('reroll', 'Relancer rations et argent')}</div>`}` : ''}`;
    },
    magie: () => {
      const ok = (x) => x.school === 'general' || x.school === st.school;
      const tr = L.TRICKS.filter(ok); const sp = L.SPELLS.filter((x) => ok(x) && x.rank === 1);
      const row = (x, kind, set) => `<label class="check wz-spell"><input type="checkbox" data-${kind}="${esc(x.name)}" ${set.has(x.name) ? 'checked' : ''} ${!set.has(x.name) && set.size >= 3 ? 'disabled' : ''}><span><b>${esc(x.name)}</b> <small>${esc(L.SCHOOL_LABEL[x.school])} — ${esc(x.desc)}</small></span></label>`;
      return `<p class="small muted">Étape 7 : ta magie. Choisis <b>3 tours</b> et <b>3 sorts de rang 1</b>, de ton école (${esc(R.SCHOOLS[st.school].name)}) ou de magie générale. Tu reçois un grimoire.</p>
        <h3>Tours de magie (${st.tricks.size}/3)</h3><div class="checks one">${tr.map((x) => row(x, 'tr', st.tricks)).join('')}</div>
        <h3>Sorts de rang 1 (${st.spells.size}/3)</h3><div class="checks one">${sp.map((x) => row(x, 'sp', st.spells)).join('')}</div>`;
    },
    personnalite: () => `<p class="small muted">Étape ${steps().indexOf('personnalite') + 1} : ta personnalité (facultatif). Jouer ta faiblesse rapporte une coche en fin de séance ; ton souvenir aide à guérir un état pendant un repos court.</p>
        <div class="fields">
          ${F.text('weakness', 'Faiblesse', st.weakness, 'full', 'list="wzWeak" placeholder="Choisis dans la liste ou écris la tienne"')}
          ${F.text('memento', 'Souvenir', st.memento, 'full', 'list="wzMem" placeholder="Un objet minuscule auquel tu tiens"')}
          ${F.area('appearance', 'Apparence', st.appearance)}
        </div>
        <datalist id="wzWeak">${CD.WEAKNESSES.map((w) => `<option value="${esc(w)}">`).join('')}</datalist>
        <datalist id="wzMem">${CD.MEMENTOS.map((w) => `<option value="${esc(w)}">`).join('')}</datalist>
        <div class="add-row">${rollBtn('weak', 'Faiblesse (D20)')}${rollBtn('mem', 'Souvenir (D20)')}${rollBtn('look', 'Trait d’apparence (D20)')}</div>`,
    recap: () => {
      const set = CD.GEAR_SETS[st.prof][st.gear];
      return `<p class="small muted">Dernière étape : vérifie, puis crée ton personnage. Tout reste modifiable ensuite en mode Libre.</p>
        <div class="wz-recap">
          <p><b>${esc([st.name, st.nick].filter(Boolean).join(' '))}</b> — ${esc(R.KIN[st.kin].name)} · ${esc(R.PROF[st.prof].name)}${isMage() ? ` (${esc(R.SCHOOLS[st.school].name)})` : ''} · ${esc(ageOf().name)}</p>
          <p class="small">${R.ATTRS.map((a) => `${a.key} <b>${finalAttr(a.key)}</b>`).join(' · ')} · PV ${finalAttr('CON')} · PVol ${finalAttr('VOL')}</p>
          <p class="small"><b>Compétences :</b> ${[...st.trained].map((id) => `${esc(R.SKILL[id].name)} ${R.startValue(R.SKILL[id].kind, finalAttr(R.SKILL[id].attr), true)}`).join(', ')}</p>
          <p class="small"><b>Équipement :</b> ${esc(set.items.map((it, j) => (it.w ? (Array.isArray(it.w) ? st.weaponPick[j] || it.w[0] : it.w) : it.a || it.h || it.i)).join(', '))} · ${st.food} rations · ${st.silver} argent</p>
          ${isMage() ? `<p class="small"><b>Tours :</b> ${[...st.tricks].map(esc).join(', ')} · <b>Sorts :</b> ${[...st.spells].map(esc).join(', ')}</p>` : ''}
          ${st.weakness ? `<p class="small"><b>Faiblesse :</b> ${esc(st.weakness)}</p>` : ''}${st.memento ? `<p class="small"><b>Souvenir :</b> ${esc(st.memento)}</p>` : ''}${st.appearance ? `<p class="small"><b>Apparence :</b> ${esc(st.appearance)}</p>` : ''}
        </div>`;
    },
  };

  // Lit le formulaire de l'étape affichée
  const read = (f) => {
    const id = steps()[st.step];
    if (id === 'peuple') st.kin = f.kin.value;
    if (id === 'profession') {
      const before = st.prof + st.school;
      st.prof = f.prof.value; if (f.school) st.school = f.school.value; st.ability = f.ability?.value || '';
      if (before !== st.prof + st.school) { defaultTrained(); st.gear = null; st.weaponPick = {}; st.food = null; st.silver = null; st.tricks.clear(); st.spells.clear(); }
    }
    if (id === 'nom') { st.age = f.age.value; st.name = f.name.value.trim(); st.nick = f.nick.value.trim(); }
    if (id === 'attributs' && st.manualAttrs) R.ATTRS.forEach((a) => { const v = num(f[`at_${a.key}`].value); st.attrs[a.key] = v ? clamp(v, 3, 18) : null; });
    if (id === 'equipement' && st.gear != null) {
      CD.GEAR_SETS[st.prof][st.gear].items.forEach((it, j) => { if (f[`wp_${j}`]) st.weaponPick[j] = f[`wp_${j}`].value; });
      st.food = num(f.food.value) || null; st.silver = num(f.silver.value) || null;
    }
    if (id === 'personnalite') { st.weakness = f.weakness.value.trim(); st.memento = f.memento.value.trim(); st.appearance = f.appearance.value.trim(); }
  };
  // Peut-on passer à l'étape suivante ?
  const check = () => {
    const id = steps()[st.step];
    if (id === 'nom' && !st.name) return 'Donne un nom à ton personnage (ou tire-le au hasard)';
    if (id === 'attributs' && R.ATTRS.some((a) => st.attrs[a.key] == null)) return st.manualAttrs ? 'Saisis les six attributs (3 à 18)' : 'Lance et place les six attributs';
    if (id === 'competences') {
      const inProf = [...st.trained].filter((x) => profSkills().includes(x)).length;
      if (inProf < 6) return 'Choisis au moins 6 compétences de ta profession';
      if (st.trained.size !== need()) return `Choisis ${need()} compétences en tout`;
    }
    if (id === 'equipement') { if (st.gear == null) return 'Choisis un lot d’équipement'; if (!st.food || !st.silver) return 'Indique tes rations et tes pièces d’argent'; }
    if (id === 'magie' && (st.tricks.size !== 3 || st.spells.size !== 3)) return 'Choisis 3 tours et 3 sorts';
    return '';
  };

  const create = () => {
    const attrs = Object.fromEntries(R.ATTRS.map((a) => [a.key, finalAttr(a.key)]));
    const c = R.newCharacter({ name: [st.name, st.nick].filter(Boolean).join(' '), kin: st.kin, profession: st.prof, school: isMage() ? st.school : '', age: st.age, attrs, trained: [...st.trained] });
    // Capacité héroïque au choix (Artisan)
    if (st.ability) { const h = R.findHeroic(st.ability); const a = c.abilities.find((x) => x.source === 'Profession'); if (a && h) Object.assign(a, { name: h.name, wp: h.wp, req: h.req, desc: h.desc }); }
    // Équipement : armes à portée de main (3 au plus, le reste dans le sac), armure, casque, objets
    const set = CD.GEAR_SETS[st.prof][st.gear];
    c.backpack = false;
    set.items.forEach((it, j) => {
      if (it.w) {
        const w = libWeapon(Array.isArray(it.w) ? st.weaponPick[j] || it.w[0] : it.w);
        if (w && c.weapons.length < 3) c.weapons.push(w);
        else if (w) c.items.push({ id: R.uid(), name: w.name, qty: 1, weight: 1, notes: '', worn: false });
      } else if (it.a) c.armor = libArmor(it.a) || c.armor;
      else if (it.h) c.helmet = libArmor(it.h) || c.helmet;
      else if (it.i === 'Sac à dos') c.backpack = true;
      else {
        const g = L.GEAR.find((x) => x.name === it.i);
        const found = c.items.find((x) => x.name === it.i);
        if (found) found.qty += 1;
        else c.items.push({ id: R.uid(), name: it.i, qty: it.qty || 1, weight: g?.item === false ? 0 : (g?.w ?? 1), notes: g?.item === false ? `${g.cat} (peut rejoindre le matériel du groupe)` : '', worn: false });
      }
    });
    const ration = L.GEAR.find((x) => x.name === 'Ration de voyage');
    c.items.push({ id: R.uid(), name: 'Ration de voyage', qty: st.food, weight: ration?.w ?? 1, notes: '4 rations = 1 objet', worn: false });
    c.money.argent = st.silver;
    if (isMage()) {
      c.tricks = L.TRICKS.filter((x) => st.tricks.has(x.name)).map((x) => ({ name: x.name, school: x.school, desc: x.desc }));
      c.spells = L.SPELLS.filter((x) => st.spells.has(x.name) && x.rank === 1).map(libSpell);
    }
    Object.assign(c, { weakness: st.weakness, memento: st.memento, appearance: st.appearance });
    logEntry(c, 'Création du personnage (assistant)');
    finishCreation(c, `${c.name} est prêt à partir à l’aventure !`);
  };

  const draw = () => {
    const list = steps(); const id = list[st.step]; const last = st.step === list.length - 1;
    openDialog({
      title: `Nouveau personnage — ${st.step + 1}/${list.length}`,
      cls: 'wide wizard',
      body: `<div class="wz-steps">${list.map((s, i) => `<i class="${i < st.step ? 'done' : i === st.step ? 'on' : ''}"></i>`).join('')}</div>${views[id]()}`,
      actions: [
        st.step ? { label: 'Précédent', cls: 'ghost', onClick: (f) => { read(f); st.step--; draw(); return false; } } : { label: 'Retour', cls: 'ghost', onClick: () => { creationDialog(); return false; } },
        'spacer',
        { label: last ? `${icon('check')} Créer le personnage` : `Suivant ${icon('next')}`, primary: true, onClick: (f) => {
          read(f);
          if (last) { create(); return false; }
          const err = check(); if (err) { toast(err); return false; }
          st.step++;
          // En arrivant à l'équipement : rations et argent tirés (sauf vrais dés)
          draw(); return false;
        } },
      ],
      onOpen: (f) => {
        const redraw = () => { read(f); st.last = null; draw(); }; // choix à la main : l'ancien tirage ne compte plus
        f.querySelectorAll('select').forEach((s) => { if (['kin', 'prof', 'school', 'ability', 'age'].includes(s.name)) s.onchange = redraw; });
        f.querySelectorAll('[data-wz]').forEach((b) => {
          const k = b.dataset.wz;
          const run = () => {
            read(f);
            if (st.rolling) return; // un tirage roule déjà
            // Tirages aux dés (3D si activés) : le résultat s'applique quand les dés s'arrêtent
            if (k === 'kin') { const v = R.d(12); roll3d(b, [{ dice: [die1(12, v)] }], () => { st.kin = CD.KIN_ROLL[v - 1]; }); return; }
            if (k === 'prof') { const v = R.d(10); roll3d(b, [{ dice: [die1(10, v)] }], () => { const p = CD.PROF_ROLL[v - 1]; if (p !== st.prof) { st.prof = p; defaultTrained(); st.gear = null; st.weaponPick = {}; } }); return; }
            if (k === 'age') { const v = R.d(6); roll3d(b, [{ dice: [die1(6, v)] }], () => { st.age = CD.AGE_ROLL[v - 1]; }); return; }
            if (k === 'attr') {
              const d4 = [R.d(6), R.d(6), R.d(6), R.d(6)]; const drop = d4.indexOf(Math.min(...d4));
              roll3d(b, [{ dice: d4.map((v) => die1(6, v)) }], () => { st.pending = { dice: d4, drop, total: d4.reduce((a, v) => a + v, 0) - d4[drop] }; }, '.wz-roll .dice .die');
              return;
            }
            if (k === 'gear' || k === 'reroll') {
              const set0 = k === 'gear' ? null : CD.GEAR_SETS[st.prof][st.gear];
              const r = k === 'gear' ? R.d(6) : 0, gear = k === 'gear' ? (r <= 2 ? 0 : r <= 4 ? 1 : 2) : st.gear;
              const set = set0 || CD.GEAR_SETS[st.prof][gear];
              const food = realDice() ? null : R.rollExpr(set.food), silver = realDice() ? null : R.rollExpr(set.silver);
              const groups = [...(k === 'gear' ? [{ label: 'Lot', dice: [die1(6, r)] }] : []), ...(food ? [{ label: 'Rations', dice: exprDice(food) }, { label: 'Argent', dice: exprDice(silver) }] : [])];
              roll3d(b, groups, () => {
                if (k === 'gear') { st.gear = gear; st.weaponPick = {}; }
                st.food = food?.total ?? null; st.silver = silver?.total ?? null;
              });
              return;
            }
            if (k === 'name') st.name = pickOne(CD.NAMES[st.kin]);
            if (k === 'nick') st.nick = pickOne(CD.NICKNAMES[st.prof]);
            if (k === 'manual') { st.manualAttrs = b.checked; st.pending = null; }
            if (k === 'attrReset') { R.ATTRS.forEach((a) => { st.attrs[a.key] = null; }); st.pending = null; st.swapped = false; st.swapSel = null; }
            if (k === 'weak') st.weakness = pickOne(CD.WEAKNESSES);
            if (k === 'mem') st.memento = pickOne(CD.MEMENTOS);
            if (k === 'look') { const t = pickOne(CD.APPEARANCES); st.appearance = st.appearance ? `${st.appearance}. ${t}` : t; }
            draw();
          };
          if (b.type === 'checkbox') b.onchange = run; else b.onclick = run;
        });
        // Attributs : placer le score tiré, ou échanger deux scores
        f.querySelectorAll('[data-at]').forEach((b) => { b.onclick = () => {
          const k = b.dataset.at;
          if (st.pending && st.attrs[k] == null) {
            st.attrs[k] = st.pending.total; st.pending = null;
            // score placé : le jet suivant part tout seul (s'il reste des attributs)
            if (R.ATTRS.some((x) => st.attrs[x.key] == null)) setTimeout(() => { if (!st.pending && !st.rolling) dlg.querySelector('[data-wz=attr]')?.click(); }, 350);
          }
          else if (!st.pending && R.ATTRS.every((a) => st.attrs[a.key] != null) && !st.swapped) {
            if (!st.swapSel) st.swapSel = k;
            else if (st.swapSel === k) st.swapSel = null;
            else { const o = st.swapSel; [st.attrs[o], st.attrs[k]] = [st.attrs[k], st.attrs[o]]; st.swapSel = null; st.swapped = true; }
          }
          draw();
        }; });
        f.querySelectorAll('[data-sk]').forEach((x) => { x.onchange = () => { if (x.checked) st.trained.add(x.dataset.sk); else st.trained.delete(x.dataset.sk); draw(); }; });
        f.querySelectorAll('[data-tr]').forEach((x) => { x.onchange = () => { if (x.checked) st.tricks.add(x.dataset.tr); else st.tricks.delete(x.dataset.tr); draw(); }; });
        f.querySelectorAll('[data-sp]').forEach((x) => { x.onchange = () => { if (x.checked) st.spells.add(x.dataset.sp); else st.spells.delete(x.dataset.sp); draw(); }; });
        f.querySelectorAll('[name=gear]').forEach((x) => { x.onchange = () => { read(f); st.last = null; st.gear = +x.value; st.weaponPick = {}; const set = CD.GEAR_SETS[st.prof][st.gear]; if (!realDice()) { st.food = dice(set.food); st.silver = dice(set.silver); } else { st.food = null; st.silver = null; } draw(); }; });
      },
    });
  };
  defaultTrained();
  draw();
}

// Saisie d'une fiche qui existe déjà : tout se recopie tel quel, sans tirage
function existingSheetDialog() {
  const heroics = R.HEROIC.map((h) => h.name).sort((a, b) => a.localeCompare(b, 'fr'));
  openDialog({
    title: 'Recopier une fiche existante',
    cls: 'wide',
    body: `<p class="small muted">Recopie ta fiche papier. Les compétences se calculent d’après les attributs ; corrige celles qui diffèrent. Armes, armure, objets et sorts s’ajoutent ensuite dans les onglets Combat, Sac et Magie.</p>
      <div class="fields">
        ${F.text('name', 'Nom', '', 'full', 'required')}
        ${F.select('kin', 'Peuple', 'humain', R.KINS.map((k) => [k.key, k.name]))}
        ${F.select('profession', 'Profession', 'guerrier', R.PROFESSIONS.map((p) => [p.key, p.name]))}
        ${F.select('school', 'École de magie', 'elementalisme', Object.entries(R.SCHOOLS).map(([k, s]) => [k, s.name]), 'school-field')}
        ${F.select('age', 'Âge', 'adulte', R.AGES.map((a) => [a.key, a.name]))}
      </div>
      <h3>Attributs <small>(tels qu’écrits sur ta fiche)</small></h3>
      <div class="attr-inputs">${R.ATTRS.map((a) => `<div class="field"><label>${a.key}</label><input type="number" inputmode="numeric" name="a_${a.key}" value="10" min="1" max="18"></div>`).join('')}</div>
      <div class="fields">
        ${F.num('hpcur', 'PV actuels (vide = maximum)', '')}
        ${F.num('wpcur', 'PVol actuels (vide = maximum)', '')}
      </div>
      <h3>Compétences <small>(niveau)</small></h3>
      <div class="sheet-skills">${R.SKILLS.map((s) => `<label class="sheet-skill"><span>${esc(s.name)} <small>${s.attr}</small></span><input type="number" inputmode="numeric" name="sk_${s.id}" min="0" max="18"></label>`).join('')}</div>
      <h3>Capacités héroïques</h3>
      <p class="small muted">La capacité de ton peuple est ajoutée d’office.</p>
      <div class="checks">${heroics.map((n) => `<label class="check"><input type="checkbox" name="h" value="${esc(n)}"><span>${esc(n)}</span></label>`).join('')}</div>
      <h3>Bourse</h3>
      <div class="fields">${F.num('or', 'Or', '')}${F.num('argent', 'Argent', '')}${F.num('cuivre', 'Cuivre', '')}</div>
      <h3>Personnalité</h3>
      <div class="fields">${F.text('weakness', 'Faiblesse', '', 'full')}${F.text('memento', 'Souvenir', '', 'full')}${F.area('appearance', 'Apparence', '')}</div>`,
    actions: [{ label: 'Retour', cls: 'ghost', onClick: () => { creationDialog(); return false; } }, 'spacer', { label: `${icon('check')} Créer`, primary: true, onClick: (f) => {
      const name = f.name.value.trim();
      if (!name) { toast('Donne un nom à ton personnage'); return false; }
      const attrs = Object.fromEntries(R.ATTRS.map((a) => [a.key, clamp(num(f[`a_${a.key}`].value) || 10, 1, 18)]));
      const prof = f.profession.value;
      const c = R.newCharacter({ name, kin: f.kin.value, profession: prof, school: prof === 'mage' ? f.school.value : '', age: f.age.value, attrs });
      // Compétences : niveau saisi (entraînée si au-dessus de sa chance de base)
      c.skills.forEach((s) => {
        const v = f[`sk_${s.id}`]?.value;
        if (v === '' || v == null) return;
        s.value = clamp(num(v), 0, 18);
        s.trained = s.value > R.startValue(s.kind, attrs[s.attr], false);
      });
      // Capacités : celle du peuple, puis celles cochées
      const picked = [...f.querySelectorAll('[name=h]:checked')].map((x) => x.value);
      c.abilities = [...c.abilities.filter((a) => a.source === 'Peuple'), ...picked.map((n) => { const h = R.findHeroic(n); return { id: R.uid(), name: h.name, wp: h.wp || '', req: h.req || '', desc: h.desc || '', source: 'Héroïque' }; })];
      if (f.hpcur.value !== '') c.hp.cur = clamp(num(f.hpcur.value), 0, R.maxHP(c));
      if (f.wpcur.value !== '') c.wp.cur = clamp(num(f.wpcur.value), 0, R.maxWP(c));
      c.money = { or: num(f.or.value), argent: num(f.argent.value), cuivre: num(f.cuivre.value) };
      Object.assign(c, { weakness: f.weakness.value.trim(), memento: f.memento.value.trim(), appearance: f.appearance.value.trim() });
      logEntry(c, 'Fiche recopiée');
      finishCreation(c, `${name} est enregistré. Ajoute ses armes, son équipement${prof === 'mage' ? ' et ses sorts' : ''} dans les onglets.`);
      return false;
    } }],
    onOpen: (f) => {
      // Niveaux proposés d'après les attributs (tant que le champ n'a pas été corrigé à la main)
      const fill = () => {
        f.querySelector('.school-field').style.display = f.profession.value === 'mage' ? '' : 'none';
        R.SKILLS.forEach((s) => {
          const inp = f[`sk_${s.id}`]; if (inp.dataset.edited) return;
          const v = R.startValue(s.kind, num(f[`a_${s.attr}`].value) || 10, f.profession.value === 'mage' && s.id === f.school.value);
          inp.value = v || '';
          inp.placeholder = String(v);
        });
      };
      R.SKILLS.forEach((s) => { f[`sk_${s.id}`].oninput = (e) => { e.target.dataset.edited = '1'; }; });
      R.ATTRS.forEach((a) => { f[`a_${a.key}`].oninput = fill; });
      f.profession.onchange = fill; f.school.onchange = fill;
      // Capacité de la profession cochée d'office
      const tick = () => { const pa = R.PROF[f.profession.value]?.ability; f.querySelectorAll('[name=h]').forEach((x) => { if (x.dataset.auto) { x.checked = false; delete x.dataset.auto; } if (pa && x.value === pa && !x.checked) { x.checked = true; x.dataset.auto = '1'; } }); };
      f.profession.addEventListener('change', tick);
      fill(); tick();
    },
  });
}

// ================= Édition =================
// Liste déroulante « Choisir dans la bibliothèque » : groups = [[libellé, [[valeur, texte], …]], …]
function libPicker(groups, label = 'Bibliothèque') {
  return `<div class="field full lib-pick"><label>${label}</label><select name="lib"><option value="">— Choisir dans la liste pour tout remplir —</option>${groups.map(([g, opts]) => `<optgroup label="${esc(g)}">${az(opts).map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
}
const rangeTxt = (c, r) => (!r ? '' : r === 'FOR' ? `${c.attrs.FOR} m` : r === 'FOR×2' ? `${c.attrs.FOR * 2} m` : /^\d+$/.test(r) ? `${r} m` : r);

function editWeapon(i) {
  const c = C(); const w = c.weapons[i] || { name: '', skill: 'epees', damage: 'D8', bonus: 'FOR', range: '2', durability: '', grip: '1 main', features: '', strReq: 0, broken: false };
  const weaponSkills = az(c.skills.filter((s) => s.kind === 'arme' || s.kind === 'autre').map((s) => [s.id, `${s.name} (${s.value})`]));
  const lib = [['Armes de contact', 'contact'], ['Armes à distance', 'distance']].map(([g, k]) => [g, L.WEAPONS.map((x, n) => [n, x]).filter(([, x]) => x.kind === k)
    .map(([n, x]) => [n, `${x.name} — ${x.damage}${x.str ? ` · FOR ${x.str}` : ''} · ${x.cost}`])]);
  openDialog({
    title: i >= 0 ? w.name || 'Arme' : 'Nouvelle arme',
    body: `<div class="fields">
      ${i < 0 ? libPicker(lib) : ''}
      ${F.text('name', 'Nom', w.name, 'full', i < 0 ? '' : 'autofocus')}
      ${F.select('skill', 'Compétence', w.skill, weaponSkills)}
      ${F.text('damage', 'Dégâts', w.damage, '', 'placeholder="2D6"')}
      ${F.select('bonus', 'Bonus aux dégâts', w.bonus, [['FOR', 'FOR'], ['AGI', 'AGI'], ['', 'Aucun']])}
      ${F.num('strReq', 'FOR minimale', w.strReq || '')}
      ${F.select('grip', 'Prise', w.grip, ['1 main', '2 mains', '—', ''])}
      ${F.text('range', 'Portée (m)', w.range, '', 'placeholder="2, 20, FOR…"')}
      ${F.text('durability', 'Solidité', w.durability)}
      ${F.text('features', 'Particularités', w.features, 'full', 'placeholder="Perforante, renversement…"')}
      ${F.check('broken', 'Arme brisée', w.broken, 'full')}
      ${w.magic ? `<p class="small full magic-sum">✨ <b>Arme magique</b>${magicSummary(w.magic) ? ` : ${esc(magicSummary(w.magic))}` : ''}</p>` : ''}
      ${i >= 0 ? giveField(c) : ''}
    </div>
    <p class="small muted">FOR inférieure au minimum : désavantage à l’attaque et à la parade ; moins de la moitié : arme inutilisable.</p>`,
    actions: [
      ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.weapons.splice(i, 1); commit(); } }, 'spacer',
        ...(c.stub ? [] : [{ label: '🎒 Ranger dans le sac', cls: 'ghost', onClick: () => { c.weapons.splice(i, 1); c.items.push(gearItem('w', w)); commit(); toast(`${w.name || 'Arme'} rangé dans le sac`); } }]),
        ...(w.broken && !c.stub ? [{ label: '🔨 Réparer', cls: 'ghost', onClick: () => { setTimeout(() => repairWeapon(c, w)); } }] : []),
        ...(c.stub ? [] : [magicBtn(w.magic, () => magicDialog(w.name, w.magic, 'w', (v) => { if (v) w.magic = v; else delete w.magic; commit(); }))])] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        Object.assign(w, { name: f.name.value.trim() || 'Arme', skill: f.skill.value, damage: f.damage.value.trim(), bonus: f.bonus.value, strReq: num(f.strReq.value), grip: f.grip.value, range: f.range.value.trim(), durability: f.durability.value.trim(), features: f.features.value.trim(), broken: f.broken.checked });
        if (i < 0) c.weapons.push(w);
        if (f.dest?.value && giveTo(c, f.dest.value, { name: w.name, qty: 1, weight: 1, notes: '', gear: { kind: 'w', data: { ...w } } })) c.weapons.splice(i, 1);
        commit();
      } },
    ],
    onOpen: (f) => {
      if (!f.lib) return;
      f.lib.onchange = () => {
        const x = L.WEAPONS[f.lib.value];
        if (!x) return;
        f.name.value = x.name; f.skill.value = x.skill; f.damage.value = x.damage; f.bonus.value = x.bonus;
        f.strReq.value = x.str || ''; f.grip.value = x.grip; f.range.value = x.range; f.durability.value = x.dur; f.features.value = x.features;
      };
    },
  });
}

// Arme abîmée : un jet d'Artisanat (un quart de journée, avec les outils adaptés) la répare
function repairWeapon(c, w) {
  const sk = c.skills.find((x) => x.id === 'artisanat'); if (!sk) return;
  openRoll({ title: `Réparer : ${w.name}`, target: sk.value, attr: sk.attr, skill: sk, note: 'Il faut un quart de journée et les outils adaptés (forge, menuiserie…).',
    onResult: (r, st) => { if (r.success) { w.broken = false; commit(false); st.msg += ` <b>${esc(w.name)} est réparée.</b>`; } else st.msg += ' Pas encore réparée.'; } });
}

function editSpell(i, list = 'spells') {
  const c = C(); const trick = list === 'tricks';
  const defSchool = c.school || R.MAGIC_SKILLS.find((id) => c.skills.find((s) => s.id === id)?.trained) || 'general';
  const s = c[list][i] || { name: '', school: defSchool, rank: 1, prereq: '', req: '', time: 'Action', range: '', duration: '', desc: '', power: true, prepared: false };
  // Bibliothèque : écoles connues d'abord, sorts déjà appris retirés
  const known = new Set(c[list].map((x) => R.norm(x.name)));
  const mine = new Set(['general', ...c.skills.filter(R.knowsMagic).map((x) => x.id)]);
  const src = trick ? L.TRICKS : L.SPELLS;
  const order = Object.keys(L.SCHOOL_LABEL).sort((a, b) => (mine.has(b) ? 1 : 0) - (mine.has(a) ? 1 : 0));
  const basic = /^(Une école|Animisme|Élémentalisme|Mentalisme)/;
  const lib = order.map((sc) => [`${L.SCHOOL_LABEL[sc]}${mine.has(sc) ? '' : ' (école non apprise)'}`, src.map((x, n) => [n, x]).filter(([, x]) => x.school === sc && !known.has(R.norm(x.name)))
    .map(([n, x]) => [n, trick ? x.name : `${x.name} — rang ${x.rank}${x.prereq && !basic.test(x.prereq) ? ` (après ${x.prereq})` : ''}`])]).filter(([, o]) => o.length);
  openDialog({
    title: i >= 0 ? s.name : trick ? 'Nouveau tour de magie' : 'Nouveau sort',
    body: `<div class="fields">
      ${i < 0 && lib.length ? libPicker(lib) : ''}
      ${F.text('name', 'Nom', s.name, 'full', i < 0 ? '' : 'autofocus')}
      ${F.select('school', 'École', s.school, schoolOpts)}
      ${trick ? '' : `${F.num('rank', 'Rang', s.rank)}
      ${F.text('prereq', 'Prérequis', s.prereq || '')}
      ${F.text('time', 'Temps d’incantation', s.time)}
      ${F.text('range', 'Portée', s.range)}
      ${F.text('duration', 'Durée', s.duration)}
      ${F.text('req', 'Composantes', s.req, '', 'placeholder="Mot, geste, focus…"')}
      ${F.check('power', 'Niveau de puissance variable (1 à 3)', s.power !== false, 'full')}`}
      ${F.area('desc', 'Effet', s.desc)}
    </div>`,
    actions: [
      ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c[list].splice(i, 1); commit(); } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        s.name = f.name.value.trim() || (trick ? 'Tour' : 'Sort'); s.school = f.school.value; s.desc = f.desc.value.trim();
        if (!trick) Object.assign(s, { rank: num(f.rank.value) || 1, prereq: f.prereq.value.trim(), time: f.time.value.trim(), range: f.range.value.trim(), duration: f.duration.value.trim(), req: f.req.value.trim(), power: f.power.checked });
        if (i < 0) c[list].push(s);
        commit();
      } },
    ],
    onOpen: (f) => {
      if (!f.lib) return;
      f.lib.onchange = () => {
        const x = src[f.lib.value];
        if (!x) return;
        f.name.value = x.name; f.school.value = x.school; f.desc.value = x.desc;
        if (!trick) { f.rank.value = x.rank; f.prereq.value = x.prereq; f.time.value = x.time; f.range.value = x.range; f.duration.value = x.duration; f.req.value = x.req; f.power.checked = x.power; }
      };
    },
  });
}

// Liste déroulante du matériel transportable (Sac, Groupe)
function gearPicker() {
  const weapons = (kind) => L.WEAPONS.map((x, n) => [n, x]).filter(([, x]) => x.kind === kind && parseCost(x.cost))
    .map(([n, x]) => [`w:${n}`, `${x.name} — ${x.damage} · ${x.cost}`]);
  const armors = (slot) => L.ARMORS.map((x, n) => [n, x]).filter(([, x]) => x.slot === slot).map(([n, x]) => [`a:${n}`, `${x.name} — armure ${x.rating} · ${x.cost}`]);
  return libPicker([...L.GEAR_CATS.map((cat) => [cat, L.GEAR.map((x, n) => [n, x]).filter(([, x]) => x.cat === cat && x.item)
    .map(([n, x]) => [n, `${x.name} — ${fmtMoney(x.cu)}${x.w ? ` · enc. ${x.w === 0.25 ? '¼' : x.w}` : ''}`])]),
    ['Armes de contact', weapons('contact')], ['Armes à distance', weapons('distance')], ['Armures', armors('armor')], ['Casques', armors('helmet')]].filter(([, o]) => o.length), 'Liste de matériel');
}
// Arme ou armure choisie dans la liste : objet du sac avec ses caractéristiques (gear)
function libGearPick(v) {
  const [t, n] = String(v).split(':');
  if (t === 'w') { const x = L.WEAPONS[n]; return x && { name: x.name, cu: parseCost(x.cost), w: 1, gear: { kind: 'w', data: libWeapon(x.name) } }; }
  if (t === 'a') { const x = L.ARMORS[n]; return x && { name: x.name, cu: parseCost(x.cost), w: 1, gear: { kind: x.slot, data: libArmor(x.name) } }; }
  return null;
}
// Remplit le formulaire depuis la liste et met à jour le prix d'achat affiché
// label(total) : texte de la case d'achat pour un prix total donné
function wireGearPicker(f, label) {
  let unit = 0;
  const refresh = () => {
    const total = unit * Math.max(1, num(f.qty.value));
    const lbl = f.querySelector('.buy-label');
    if (lbl) lbl.textContent = total ? label(total) : 'Acheter (choisis d’abord un objet de la liste)';
    if (f.buy) { f.buy.disabled = !total; if (!total) f.buy.checked = false; }
  };
  f.lib.onchange = () => {
    f._gear = null;
    const g = libGearPick(f.lib.value);
    if (g) { unit = g.cu; f._gear = g.gear; f.name.value = g.name; f.weight.value = g.w; f.notes.value = ''; if (f.worn) f.worn.checked = false; refresh(); return; }
    const x = L.GEAR[f.lib.value];
    if (!x) { unit = 0; refresh(); return; }
    unit = x.cu;
    f.name.value = x.name; f.weight.value = x.w; f.notes.value = x.desc;
    if (f.worn) f.worn.checked = x.cat === 'Vêtements';
    refresh();
  };
  f.qty.addEventListener('input', refresh);
  refresh();
  return () => unit * Math.max(1, num(f.qty.value));
}
const buyCheck = () => `<label class="check full"><input type="checkbox" name="buy" disabled><span class="buy-label"></span></label>`;

function editItem(i) {
  const c = C(); const it = c.items[i] || { name: '', qty: 1, weight: 1, notes: '', worn: false };
  openDialog({
    title: i >= 0 ? it.name : 'Nouvel objet',
    body: `<div class="fields">
      ${i < 0 ? gearPicker() : ''}
      ${F.text('name', 'Nom', it.name, 'full', i < 0 ? '' : 'autofocus')}
      ${F.num('qty', 'Quantité', it.qty)}
      ${F.num('weight', 'Encombrement (par unité)', it.weight)}
      ${F.area('notes', 'Notes', it.notes)}
      ${magicOf(it) ? `<p class="small full magic-sum">✨ <b>Objet magique</b>${magicSummary(magicOf(it)) ? ` : ${esc(magicSummary(magicOf(it)))}` : ''}${!it.gear && magicOf(it).on === false ? ' <span class="muted">(effet inactif)</span>' : ''}</p>` : ''}
      ${F.check('worn', 'Porté sur soi (ne compte pas : armure portée, vêtements…)', it.worn, 'full')}
      ${it.gear?.kind === 'w' ? F.check('broken', '💥 Abîmée : inutilisable jusqu’à sa réparation (jet d’Artisanat)', !!it.gear.data.broken, 'full') : ''}
      ${C().stub ? '' : F.check('base', '📌 Équipement de base : reste toujours dans mon sac (pas déchargé en sortie de donjon)', !!it.base, 'full')}
      ${i < 0 ? buyCheck() : ''}
      ${i >= 0 && giveTargets(c).length ? F.select('dest', 'Ranger dans le groupe ou donner', '', [['', '— Garder dans mon sac —'], ...giveTargets(c)], 'full') + (+it.qty > 1 ? F.num('destQty', 'Combien', it.qty) : '') : ''}
    </div>`,
    actions: [
      ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.items.splice(i, 1); commit(); } }, 'spacer'] : []),
      ...(i >= 0 && !C().stub ? (() => {
        const g = gearOf(it);
        const mg = magicBtn(magicOf(it), () => magicDialog(it.name, magicOf(it), 'item', (v) => {
          if (it.gear) it.gear = { ...it.gear, data: { ...it.gear.data, magic: v } }; else if (v) it.magic = v; else delete it.magic;
          commit(); toast(v ? `✨ ${it.name} est magique` : `${it.name} n’est plus magique`);
        }));
        if (g) return [{ label: g.kind === 'w' ? '⚔️ Équiper' : '🛡️ Porter', cls: 'ghost', onClick: () => { equipItem(c, i, g, false); } }, mg];
        return [{ label: '⚔️ C’est une arme', cls: 'ghost', onClick: () => { equipItem(c, i, { kind: 'w', data: { name: it.name, ...(it.magic ? { magic: it.magic } : {}) } }, true); } },
          { label: '🛡️ Armure…', cls: 'ghost', onClick: () => { setTimeout(() => armorKindDialog(c, i)); } }, mg];
      })() : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        const price = f._price ? f._price() : 0;
        if (f.buy?.checked && price) {
          if (!purseTake(c.money, price)) { toast(`Il te manque ${fmtMoney(price - totalCopper(c.money))}`); return false; }
          toast(`Acheté : −${fmtMoney(price)}`);
        }
        Object.assign(it, { name: f.name.value.trim() || 'Objet', qty: Math.max(1, num(f.qty.value)), weight: num(f.weight.value), notes: f.notes.value.trim(), worn: f.worn.checked });
        if (f.base) it.base = f.base.checked;
        if (i < 0 && f._gear && it.name === f._gear.data.name) it.gear = { kind: f._gear.kind, data: { ...f._gear.data } };
        if (f.broken && it.gear) it.gear = { ...it.gear, data: { ...it.gear.data, broken: f.broken.checked } };
        if (i < 0) c.items.push(it);
        if (f.dest?.value) {
          const n = clamp(f.destQty ? num(f.destQty.value) : it.qty, 1, it.qty);
          const ok = giveTo(c, f.dest.value, { name: it.name, qty: n, weight: it.weight, notes: it.notes, ...(it.gear ? { gear: it.gear } : {}), ...(it.magic ? { magic: it.magic } : {}) });
          if (ok) { if (n < it.qty) it.qty -= n; else c.items.splice(i, 1); }
        }
        commit();
      } },
    ],
    onOpen: (f) => { if (f.lib) f._price = wireGearPicker(f, (t) => `Acheter pour ${fmtMoney(t)} avec ma bourse (j’ai ${fmtMoney(totalCopper(c.money))})`); },
  });
}

// Sortie de donjon : tout ce qui n'est pas l'équipement de base part sur les montures et véhicules, selon la place
const unloadTargets = () => G().carriers.filter((k) => !isPerso(k));
function unloadButton(c) {
  if (c.stub || ui.guest || ui.mjView || !unloadTargets().length) return '';
  const n = c.items.filter((it) => !it.base).length;
  return n ? `<div class="add-row"><button class="btn small" data-act="unload">📦 Décharger (${n} objet${n > 1 ? 's' : ''} hors équipement de base)</button></div>`
    : '<p class="small muted">📌 Tout ton sac est de l’équipement de base.</p>';
}
// Proposition : les plus encombrants d'abord, chacun sur le transport qui a le plus de place libre
function unloadPlan(c) {
  const ks = unloadTargets(); const free = Object.fromEntries(ks.map((k) => [k.id, R.carrierCapacity(k) - R.carrierLoad(k)]));
  const list = c.items.map((it, i) => ({ it, i, enc: it.worn ? 0 : (+it.weight || 0) * (+it.qty || 1) })).filter((x) => !x.it.base);
  [...list].sort((a, b) => b.enc - a.enc).forEach((x) => {
    const best = ks.reduce((m, k) => (free[k.id] > free[m.id] ? k : m), ks[0]);
    x.k = best.id; free[best.id] -= x.enc;
  });
  return { list, ks };
}
function unloadDialog() {
  const c = C(); const { list, ks } = unloadPlan(c);
  if (!list.length) return toast('Rien à décharger : tout est de l’équipement de base');
  const opts = (sel) => ks.map((k) => `<option value="${k.id}" ${k.id === sel ? 'selected' : ''}>${carrierEmoji(k)} ${esc(k.name)}</option>`).join('');
  openDialog({
    title: '📦 Décharger le sac',
    body: `<p class="small muted">Décoche ce que tu gardes sur toi. 📌 le range dans ton équipement de base (il ne sera plus proposé).</p>
      <div class="unload">${list.map((x) => `<div class="unload-row" data-i="${x.i}">
        <label class="unload-name"><input type="checkbox" name="u_${x.i}" checked><span><b>${esc(x.it.name)}</b>${+x.it.qty > 1 ? ` ×${x.it.qty}` : ''}${gearTag(x.it)}<small class="muted"> · ${+x.enc.toFixed(2)}</small></span></label>
        <select name="k_${x.i}">${opts(x.k)}</select>
        <label class="unload-sell" title="Le groupe le met en vente"><input type="checkbox" name="s_${x.i}" ${x.it.gear ? 'checked' : ''}><span>À vendre</span></label>
        <button type="button" class="icon-btn small unload-base" data-base="${x.i}" title="Équipement de base : le garder toujours">📌</button>
      </div>`).join('')}</div>
      <div class="unload-load small">${ks.map((k) => `<span data-load="${k.id}"></span>`).join('')}</div>`,
    actions: [cancel, { label: '📦 Décharger', primary: true, onClick: (f) => {
      const go = list.filter((x) => f[`u_${x.i}`]?.checked && !x.base);
      const based = list.filter((x) => x.base);
      based.forEach((x) => { x.it.base = true; });
      const moved = []; const per = {};
      for (const x of go) {
        const k = G().carriers.find((y) => y.id === f[`k_${x.i}`].value); if (!k) continue;
        const sell = !!f[`s_${x.i}`]?.checked;
        const { base, worn, id, ...rest } = x.it;
        if (gApply({ t: 'itemAdd', k: k.id, from: c.name, item: { ...rest, id: R.uid(), ...(sell ? { sell: true, value: 0 } : {}) } })) { moved.push(x.it); per[k.name] = (per[k.name] || 0) + 1; }
      }
      c.items = c.items.filter((it) => !moved.includes(it));
      commit();
      toast(moved.length ? `📦 ${moved.length} objet${moved.length > 1 ? 's' : ''} déchargé${moved.length > 1 ? 's' : ''} : ${Object.entries(per).map(([n, q]) => `${q} sur ${n}`).join(', ')}` : based.length ? '📌 Équipement de base mis à jour' : 'Rien de déchargé');
    } }],
    onOpen: (f) => {
      // Place restante sur chaque transport, recalculée à chaque changement
      const upd = () => {
        const add = {}; list.forEach((x) => { if (f[`u_${x.i}`].checked && !x.base) add[f[`k_${x.i}`].value] = (add[f[`k_${x.i}`].value] || 0) + x.enc; });
        ks.forEach((k) => { const el = f.querySelector(`[data-load="${k.id}"]`); const load = R.carrierLoad(k) + (add[k.id] || 0); const cap = R.carrierCapacity(k);
          el.className = load > cap ? 'bad' : ''; el.textContent = `${carrierEmoji(k)} ${k.name} : ${+load.toFixed(2)}/${cap}`; });
      };
      f.addEventListener('change', upd);
      f.querySelectorAll('[data-base]').forEach((b) => { b.onclick = () => {
        const x = list.find((y) => y.i === +b.dataset.base); x.base = !x.base;
        const row = b.closest('.unload-row'); row.classList.toggle('based', x.base); f[`u_${x.i}`].checked = !x.base; f[`u_${x.i}`].disabled = x.base; upd();
      }; });
      upd();
    },
  });
}

// Objet inconnu porté comme armure : armure ou casque ?
function armorKindDialog(c, i) {
  const it = c.items[i]; if (!it) return;
  openDialog({
    title: it.name,
    body: `<p>Porter <b>${esc(it.name)}</b> comme :</p><p class="small muted">Tu pourras ensuite donner sa valeur d’armure.${c.armor?.name || c.helmet?.name ? ' Ce que tu portes déjà à cette place retourne dans ton sac.' : ''}</p>`,
    actions: [cancel, { label: '🪖 Casque', onClick: () => { equipItem(c, i, { kind: 'helmet', data: { name: it.name } }, true); } }, { label: '🛡️ Armure', primary: true, onClick: () => { equipItem(c, i, { kind: 'armor', data: { name: it.name } }, true); } }],
  });
}

// Groupe : ajouter du matériel à un transport, payé ou non par la caisse
function groupAddItemDialog(k) {
  const g = G();
  openDialog({
    title: `Charger : ${k.name}`,
    body: `<div class="fields">
      ${gearPicker()}
      ${F.text('name', 'Nom', '', 'full')}
      ${F.num('qty', 'Quantité', 1)}
      ${F.num('weight', 'Encombrement (par unité)', 1)}
      ${F.area('notes', 'Notes', '')}
      ${buyCheck()}
    </div>`,
    actions: [cancel, { label: 'Ajouter', primary: true, onClick: (f) => {
      const name = f.name.value.trim();
      if (!name) { toast('Choisis un objet ou donne un nom'); return false; }
      const it = { id: R.uid(), name, qty: Math.max(1, num(f.qty.value)), weight: num(f.weight.value), notes: f.notes.value.trim() };
      if (f._gear && name === f._gear.data.name) it.gear = { kind: f._gear.kind, data: { ...f._gear.data } };
      const price = f._price();
      if (f.buy.checked && price) return gApply({ t: 'buy', k: k.id, item: it, price }, `${name} acheté : −${fmtMoney(price)}`) && undefined;
      return gApply({ t: 'itemAdd', k: k.id, item: it }, `${name} chargé sur ${k.name}`) && undefined;
    } }],
    onOpen: (f) => { f._price = wireGearPicker(f, (t) => `Payer ${fmtMoney(t)} avec la caisse (elle contient ${fmtMoney(totalCopper(g.money))})`); },
  });
}

function editAbility(i) {
  const c = C(); const a = c.abilities[i] || { id: R.uid(), name: '', wp: '', desc: '', source: isProg() ? 'Apprise' : '' };
  const owned = new Set(c.abilities.map((x) => R.norm(x.name)));
  // Nouvelle capacité en mode Progression (compétence à 18) : seulement celles dont les prérequis sont remplis
  const choices = i < 0 && isProg() ? R.eligibleHeroic(c) : R.HEROIC.filter((h) => !owned.has(R.norm(h.name)) || ['robuste', 'focalise'].includes(R.norm(h.name)));
  openDialog({
    title: i >= 0 ? a.name : 'Capacité héroïque',
    body: `<div class="fields">
      ${F.text('name', 'Nom', a.name, 'full', 'autofocus list="heroicList" placeholder="Choisis dans la liste ou écris un nom"')}
      <datalist id="heroicList">${choices.map((h) => `<option value="${esc(h.name)}">${esc(h.req)}${h.wp ? ` · ${esc(h.wp)} PVol` : ''}</option>`).join('')}</datalist>
      ${F.text('wp', 'Coût en PVol', a.wp, '', 'placeholder="ex. 3"')}
      ${F.text('source', 'Origine', a.source, '', 'placeholder="Peuple, Profession, Apprise…"')}
      ${F.text('req', 'Prérequis', a.req || '', 'full', 'placeholder="ex. Épées 12"')}
      ${F.area('desc', 'Effet', a.desc)}
    </div>
    ${i < 0 ? `<p class="small muted">${isProg() ? `La liste ne montre que les ${choices.length} capacités dont tu remplis les prérequis. ` : ''}Robuste et Focalisé augmentent automatiquement les PV ou PVol maximum de 2.</p>` : ''}`,
    actions: [
      ...(i >= 0 ? [{ label: icon('trash'), cls: 'ghost', onClick: () => {
        const pool = R.POOL_ABILITIES[R.norm(a.name)];
        if (pool) { c[pool].bonus = (+c[pool].bonus || 0) - 2; c[pool].cur = Math.min(c[pool].cur, pool === 'hp' ? R.maxHP(c) : R.maxWP(c)); }
        c.abilities.splice(i, 1); commit();
      } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        Object.assign(a, { name: f.name.value.trim() || 'Capacité', wp: f.wp.value.trim(), source: f.source.value.trim(), req: f.req.value.trim(), desc: f.desc.value.trim() });
        if (i < 0) {
          c.abilities.push(a);
          const pool = R.POOL_ABILITIES[R.norm(a.name)];
          if (pool) { c[pool].bonus = (+c[pool].bonus || 0) + 2; c[pool].cur += 2; }
          logEntry(c, `Nouvelle capacité héroïque : ${a.name}${pool ? ` (+2 ${pool === 'hp' ? 'PV' : 'PVol'} max)` : ''}`, { type: 'ability', id: a.id, pool });
        }
        commit();
      } },
    ],
    onOpen: (f) => {
      // Choix dans la liste : prérequis et coût remplis automatiquement
      f.name.addEventListener('input', () => {
        const h = R.findHeroic(f.name.value);
        if (!h) return;
        if (!f.wp.value) f.wp.value = h.wp;
        if (!f.req.value) f.req.value = h.req;
        if (!f.source.value) f.source.value = 'Apprise';
      });
    },
  });
}

// Effet d'une capacité : celui saisi sur la fiche, sinon le résumé de la bibliothèque
const abilityDesc = (a) => a.desc || R.abilityInfo(a.name)?.desc || '';

function showAbility(i) {
  const c = C(); const a = c.abilities[i];
  const cost = parseInt(a.wp, 10);
  const variable = /variable/i.test(a.wp || '');
  const desc = abilityDesc(a);
  openDialog({
    title: a.name,
    body: `${a.source || a.req ? `<p class="small muted">${[a.source, a.req && `Prérequis : ${a.req}`].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
      <p>${esc(desc) || '<i class="muted">Pas de description. Passe en mode libre pour la compléter.</i>'}</p>
      ${cost ? `<p class="small">Coût : <b>${cost} PVol</b> · tu en as ${c.wp.cur}.</p>` : ''}
      ${variable ? `<div class="fields">${F.num('wpv', `PVol à dépenser (tu en as ${c.wp.cur})`, 1, 'full')}</div>` : ''}`,
    actions: [closeBtn, ...(cost || variable ? [{ label: cost ? `Utiliser (−${cost} PVol)` : 'Utiliser', primary: true, onClick: (f) => useAbility(c, a, cost || num(f.wpv?.value)) }] : [])],
  });
}

// Dépense les PVol d'une capacité ; Berserker et Colérique rendent Furieux
function useAbility(c, a, cost) {
  if (!cost || cost < 0) { toast('Indique le nombre de PVol'); return false; }
  if (c.wp.cur < cost) { toast(`Pas assez de points de volonté (${c.wp.cur}/${cost})`); return false; }
  c.wp.cur -= cost;
  let extra = '';
  if (['berserker', 'colerique'].includes(R.norm(a.name)) && !c.conditions.INT) { c.conditions.INT = true; extra = ' · tu es Furieux'; }
  commit();
  toast(`${a.name} : −${cost} PVol${extra}`);
  return true;
}

function editSkill(s) {
  const c = C();
  const base = R.baseChance(c.attrs[s.attr]);
  openDialog({
    title: s.name,
    body: `<div class="fields">
      ${s.custom ? F.text('name', 'Nom', s.name, 'full') : ''}
      ${F.select('attr', 'Attribut', s.attr, R.ATTRS.map((a) => [a.key, `${a.key} — ${a.name}`]))}
      ${F.num('value', 'Niveau', s.value, '', 'min="0" max="18"')}
      ${F.check('trained', 'Compétence entraînée', s.trained, 'full')}
      ${F.check('mark', 'Cochée pour l’amélioration', !!s.mark, 'full')}
    </div>
    <p class="small muted">${s.kind === 'magie' ? `Pas de chance de base pour une école de magie · entraînée au départ : <b>${base * 2}</b>.` : `Chance de base (${s.attr} ${c.attrs[s.attr]}) : <b>${base}</b> · entraînée : <b>${base * 2}</b>.`} Cocher « entraînée » met le niveau de départ s’il n’avait pas progressé.</p>`,
    actions: [
      ...(s.custom ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { c.skills = c.skills.filter((x) => x !== s); commit(); } }, 'spacer'] : []),
      cancel,
      { label: 'Enregistrer', primary: true, onClick: (f) => {
        let v = clamp(num(f.value.value), 0, 18);
        const av = c.attrs[f.attr.value];
        if (f.trained.checked !== s.trained && v === R.startValue(s.kind, av, s.trained)) v = R.startValue(s.kind, av, f.trained.checked);
        if (s.custom) s.name = f.name.value.trim() || s.name;
        Object.assign(s, { attr: f.attr.value, value: v, trained: f.trained.checked, mark: f.mark.checked ? (s.mark || 'jeu') : false });
        commit();
      } },
    ],
  });
}

// ================= Actions =================
const A = {
  tab(el) { ui.tab = el.dataset.tab; localStorage.setItem('dragonbane.tab', ui.tab); render(); window.scrollTo(0, 0); },
  skillFilter(el) { ui.skillFilter = el.dataset.f; localStorage.setItem('dragonbane.skillFilter', ui.skillFilter); render(); },
  setMode(el) { if ((ui.guest || ui.mjView) && el.dataset.m !== 'normal') { toast('Personnage prêté : mode Jeu uniquement'); return; } ui.mode = el.dataset.m; render(); },
  guestEnd() { guestEnd(); },
  mjOpen(el) {
    const ch = mjChar(el.dataset.u, el.dataset.id); if (!ch) return;
    ui.mjView = R.upgradeCharacter(JSON.parse(JSON.stringify(ch))); ui.mjViewPlayer = group.shared?.members?.[el.dataset.u] || '';
    ui.mjBackTab = 'mj'; ui.tab = 'fiche'; render(); window.scrollTo(0, 0);
  },
  mjClose() { ui.mjView = null; ui.tab = 'mj'; render(); window.scrollTo(0, 0); },
  mjPrivate(el) { mjPrivateDialog(el.dataset.u, el.dataset.id); },
  // Le MJ prête la fiche d'un joueur absent (copie sans ses notes privées ; il la récupère à son retour)
  mjLend(el) {
    const ch = mjChar(el.dataset.u, el.dataset.id); const g = group.shared; if (!ch || !g) return;
    const player = g.members?.[el.dataset.u] || 'son joueur';
    confirmDialog('Prêter au groupe', `Prêter <b>${esc(ch.name)}</b> (joueur : ${esc(player)}) ? Les autres membres pourront le jouer à sa place, en mode Jeu seulement. Ses notes secrètes et son journal perso ne sont pas prêtés ; il récupérera tout ce qui s’est passé à son retour.`, 'Prêter', async () => {
      try {
        await cloud.putPerso(g.id, lendCopy(ch), player);
        group.apply({ t: 'p:lend', perso: { id: ch.id, name: ch.name, owner: player, sub: [R.kinName(ch), R.profName(ch)].filter(Boolean).join(' · ') } }, `MJ (${store.current()?.name || 'MJ'})`);
        toast(`${ch.name} est prêté au groupe`); render();
      } catch (e) { toast(media.error() || e.message); }
    });
  },
  mjUnlend(el) {
    const g = group.shared; if (!g) return;
    const p = (G().persos || []).find((x) => x.id === el.dataset.id);
    confirmDialog('Ne plus prêter', `Arrêter le prêt de <b>${esc(p?.name || 'ce personnage')}</b> ? Ce qui a été joué reste sur sa copie : son joueur le récupérera en ouvrant l’appli.`, 'Arrêter le prêt', () => {
      // La copie est gardée (le joueur doit encore récupérer la partie) ; elle disparaît seulement de la liste
      group.apply({ t: 'p:unlend', id: el.dataset.id }, `MJ (${store.current()?.name || 'MJ'})`);
      toast('Prêt arrêté'); render();
    });
  },
  mjResend() { mjSent.clear(); toast('Envoi de tes fiches au MJ…'); mjSync(true); },
  // Devenir MJ du groupe (ou céder la place)
  // Première page (ou menu) : entrer dans un groupe comme MJ, sans personnage, avec le code MJ
  mjJoin() {
    if (!cloud.user()) { toast('Connecte-toi d’abord : le MJ est reconnu par son compte'); store.sync({ interactive: true }); return; }
    openDialog({
      title: 'Je suis le meneur de jeu',
      body: `<p class="small">Saisis le <b>code MJ</b> que l’administrateur du groupe t’a donné (il l’obtient dans l’onglet Groupe, bouton « Inviter MJ »). Pas besoin de créer un personnage.</p>
        <div class="fields">${F.text('code', 'Code MJ', '', 'full', 'autofocus autocapitalize="characters" placeholder="Ex. MJ7K2QPX"')}</div>`,
      actions: [cancel, { label: 'Entrer comme MJ', primary: true, onClick: (f) => {
        (async () => {
          try { const name = await group.joinAsMJ(f.code.value); dlg.close(); setMjActive(true); ui.tab = 'mj'; render(); toast(`Tu es le MJ du groupe « ${name} »`); } catch (e) { toast(e.message || 'Code refusé'); }
        })();
        return false;
      } }],
    });
  },
  // Administrateur : inviter le MJ (obtenir ou renouveler le code MJ)
  mjCode() {
    const sh = group.shared; if (!sh || !isAdmin()) return;
    const KEY = `dragonbane.mjInvite.${sh.id}`;
    const show = (code) => inviteDialog({ mj: true, code, onRenew: (old) => make(old) });
    const make = async (old) => {
      const code = newCode('MJ');
      try {
        await cloud.createMJInvite(code, sh.id);
        if (old) cloud.revokeMJInvite(old).catch(() => {});
        localStorage.setItem(KEY, code); show(code);
      } catch (e) { toast(e.message || 'Création du code impossible'); }
    };
    const saved = localStorage.getItem(KEY);
    if (saved) show(saved); else make(null);
  },
  async mjClaim() {
    const sh = group.shared; if (!sh) return;
    if (!cloud.user()) { toast('Connecte-toi d’abord (le nuage en haut)'); return; }
    if (!isAdmin()) { toast('Seul l’administrateur du groupe peut se désigner MJ ; les autres utilisent un code MJ'); return; }
    if (sh.mj && sh.mj !== cloud.uid()) { toast(`${sh.mjName || 'Quelqu’un'} est déjà le MJ : seul lui peut céder sa place`); return; }
    confirmDialog('Devenir MJ', `Tu seras le meneur de jeu du groupe « ${esc(sh.name)} » : tu verras toutes les fiches des joueurs, <b>notes secrètes et journaux perso compris</b>. Les joueurs en sont prévenus.`, 'Je suis le MJ', async () => {
      try { await cloud.setGroupMJ(sh.id, cloud.uid(), ownerName()); toast('Tu es le MJ du groupe'); } catch (e) { toast(e.message); }
    });
  },
  async mjLeave() {
    const sh = group.shared; if (!sh || !isMJ()) return;
    confirmDialog('Ne plus être MJ', 'Tu ne verras plus les fiches des joueurs. Un autre membre pourra devenir MJ.', 'Ne plus être MJ', async () => {
      try {
        await cloud.setGroupMJ(sh.id, '', '');
        sh.mj = ''; sh.mjName = ''; ui.mjView = null;
        // On reste dans le groupe : avec mon personnage de ce groupe s'il y en a un, sinon sans personnage
        const mine = store.list().find((x) => x.groupId === sh.id);
        if (mine) { setMjActive(false); store.select(mine.id); } else setMjActive(true);
        ui.tab = 'groupe'; render(); toast('Tu n’es plus le MJ : tu restes dans le groupe');
      } catch (e) { toast(e.message); }
    });
  },
  modeMenu() {
    if (ui.guest || ui.mjView) { toast(ui.mjView ? 'Fiche d’un joueur : lecture seule' : 'Personnage prêté : mode Jeu uniquement'); return; }
    openDialog({
      title: 'Mode de la fiche',
      body: `<div class="modes">${Object.entries(MODES).map(([k, m]) => `<button type="button" class="mode-opt ${ui.mode === k ? 'on' : ''}" data-m="${k}">${icon(m.icon)}<span><b>${m.label}</b><small>${m.desc}</small></span></button>`).join('')}</div>`,
      actions: [closeBtn],
      onOpen: (f) => f.querySelectorAll('.mode-opt').forEach((b) => { b.onclick = () => { ui.mode = b.dataset.m; dlg.close(); render(); }; }),
    });
  },
  syncNow() {
    if (!store.configured) return A.cloudMenu();
    if (store.status.state === 'needauth' || store.status.state === 'error') return store.sync({ interactive: true });
    A.cloudMenu();
  },
  cloudMenu() {
    const st = store.status;
    openDialog({
      title: 'Sauvegarde en ligne',
      body: `<p>${esc(st.message || 'Non synchronisé')}</p>
        ${store.meta.lastSync ? `<p class="small muted">Dernière synchro : ${new Date(store.meta.lastSync).toLocaleString('fr-FR')}</p>` : ''}
        <p class="small muted">Tes personnages sont toujours enregistrés sur l’appareil. Une fois connecté (compte Google ou e-mail), ils sont aussi sauvegardés en ligne et retrouvés sur tes autres appareils.</p>`,
      actions: [
        ...(store.userEmail ? [{ label: 'Se déconnecter', cls: 'ghost', onClick: () => { store.disconnect().then(render); } }] : []),
        { label: 'Configuration', cls: 'ghost', onClick: () => { setTimeout(A.firebaseConfig); } },
        'spacer', closeBtn,
        { label: store.userEmail ? 'Synchroniser' : 'Se connecter', primary: true, onClick: () => { store.sync({ interactive: true }); } },
      ],
    });
  },
  firebaseConfig() {
    openDialog({
      title: 'Configuration Firebase',
      body: `<p class="small">Laisse vide pour utiliser la configuration intégrée à l’appli. Sinon, colle le bloc <code>firebaseConfig</code> de ta console Firebase.</p>
        <div class="fields">${F.area('cfg', 'Configuration', store.meta.firebase ? JSON.stringify(store.meta.firebase, null, 2) : '')}</div>`,
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        try { store.setFirebaseConfig(f.cfg.value); toast('Configuration enregistrée'); location.reload(); } catch (e) { toast(e.message); return false; }
      } }],
    });
  },
  menu() {
    openDialog({
      title: 'Menu',
      body: `<div class="menu-list">
        <button type="button" data-m="characters">${icon('users')} Mes personnages</button>
        <button type="button" data-m="newCharacter">${icon('plus')} Nouveau personnage</button>
        <button type="button" data-m="exportAll">${icon('down')} Exporter tous les personnages</button>
        <button type="button" data-m="importFile">${icon('upload')} Importer un fichier</button>
        <button type="button" data-m="cloudMenu">${icon('cloud')} Sauvegarde en ligne</button>
        <button type="button" data-m="history">${icon('history')} Historique des modifications</button>
        ${isMJ() ? '' : `<button type="button" data-m="mjJoin">👑 Je suis le meneur de jeu (code MJ)</button>`}
        ${group.shared && C()?.journal?.length ? `<button type="button" data-m="jImport">${icon('upload')} Verser mon journal perso dans le groupe</button>` : ''}
        <button type="button" data-m="manual">${icon('book')} Manuel d’utilisation</button>
        <button type="button" data-m="soundToggle">${icon('d20')} Son des dés : ${snd.soundOn() ? 'activé' : 'coupé'}</button>
        ${D3.supported() ? `<button type="button" data-m="dice3dToggle">${icon('d20')} Dés 3D : ${D3.setting() ? 'activés' : 'coupés'}</button>` : ''}
        ${D3.supported() && C() && !C().stub ? `<button type="button" data-m="diceLook">🎨 Mes dés (apparence des dés 3D)</button>` : ''}
        <button type="button" data-m="realToggle">🎲 Dés : ${realDice() ? 'je lance mes propres dés' : 'l’appli lance les dés'}</button>
      </div>
      <p class="small muted center">Fiche Dragonbane · fonctionne hors ligne</p>`,
      actions: [closeBtn],
      onOpen: (f) => f.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { dlg.close(); setTimeout(() => A[b.dataset.m]()); }; }),
    });
  },
  realToggle() {
    setRealDice(!realDice());
    toast(realDice() ? 'Tu lances tes dés : indique le résultat de chaque jet' : 'L’appli lance les dés');
    render();
  },
  dice3dToggle() {
    D3.setSetting(!D3.setting());
    if (!D3.setting()) { toast('Dés 3D coupés : les dés dessinés roulent'); return; }
    if (!D3.enabled()) { toast('Dés 3D activés, mais les animations sont réduites sur cet appareil'); return; }
    toast('Dés 3D activés');
    D3.roll([{ sides: 20, value: R.d(20) }, { sides: 6, value: R.d(6) }], null, C()?.dice3d).catch(() => toast('Les dés 3D ne se chargent pas'));
  },
  diceLook() { diceLookDialog(C()); },
  soundToggle() {
    snd.setSound(!snd.soundOn());
    toast(snd.soundOn() ? 'Son des dés activé' : 'Son des dés coupé');
    if (snd.soundOn()) { snd.rattle(2); setTimeout(() => snd.land(2), 180); }
  },
  manual() {
    openDialog({
      title: 'Manuel d’utilisation',
      cls: 'manual',
      body: `<p class="small muted">Touche un sujet pour l’ouvrir.</p>${MANUAL.map(([t, h], n) => `<details class="lib-item"${n === 0 ? ' open' : ''}><summary><b>${esc(t)}</b></summary><div class="lib-body">${h}</div></details>`).join('')}`,
      actions: [closeBtn],
    });
  },
  characters() {
    const cur = C(); const sh = group.shared;
    const mine = new Set(store.list().map((c) => c.id));
    const groupName = (id) => group.list.find((r) => r.id === id)?.name || '';
    // Partie d'un personnage : celle qu'il a retenue (sinon le groupe actif, si je n'en suis pas le MJ)
    const gOf = (c) => c.groupId || null;
    const charRow = (c, gid) => `<div class="char-row"><button type="button" data-id="${c.id}" class="${c.id === cur?.id && !cur?.stub ? 'on' : ''}">${charFace(c.id, c.name, 'small')}<span><b>${esc(c.name || 'Sans nom')}</b><small>${esc([R.kinName(c), R.profName(c)].filter(Boolean).join(' · '))}</small></span></button>
        ${sh && gid === sh.id ? `<label class="check lend-check" title="Si tu es absent, les autres joueurs du groupe pourront le jouer (mode Jeu uniquement)"><input type="checkbox" data-lend="${c.id}" ${lentHere(c) ? 'checked' : ''}><span>Prêter</span></label>` : ''}</div>`;
    // Un bloc par groupe : mener la partie (MJ), mes personnages, les personnages prêtés
    const blocks = group.list.map((r) => {
      const st = group.cached(r.id);
      const chars = store.list().filter((c) => gOf(c) === r.id);
      const lent = (st?.persos || []).filter((p) => !mine.has(p.id));
      const active = sh?.id === r.id;
      return `<section class="pick-group ${active ? 'active' : ''}">
        <div class="pick-head"><b>${esc(r.name)}</b><small>code ${esc(r.id)}${r.role === 'mj' ? ' · 👑 tu es le MJ' : ''}${active ? ' · partie affichée' : ''}</small></div>
        <div class="menu-list">
          ${r.role === 'mj' ? `<button type="button" data-mjg="${r.id}" class="${cur?.stub && active ? 'on' : ''}"><span class="crest small">👑</span><span><b>Mener la partie</b><small>Onglets MJ, Journal, Groupe, Biblio</small></span></button>` : ''}
          ${chars.map((c) => charRow(c, r.id)).join('')}
          ${lent.map((p) => `<button type="button" data-guest="${p.id}" data-gid="${r.id}" class="${ui.guest?.id === p.id ? 'on' : ''}">${charFace(p.id, p.name, 'small', p)}<span><b>${esc(p.name)}</b><small>prêté · joueur : ${esc(p.owner || '?')}</small></span><span class="btn small">Jouer</span></button>`).join('')}
          ${r.role !== 'mj' ? `<button type="button" class="pick-add" data-newin="${r.id}">${icon('plus')} Nouveau personnage dans ce groupe</button>` : ''}
        </div>
      </section>`;
    }).join('');
    const loose = store.list().filter((c) => !gOf(c) || !group.list.some((r) => r.id === gOf(c)));
    openDialog({
      title: 'Personnages et parties',
      cls: 'pick-dlg',
      body: `${blocks}
        ${loose.length || !group.list.length ? `<section class="pick-group"><div class="pick-head"><b>${group.list.length ? 'Sans groupe' : 'Mes personnages'}</b>${group.list.length ? '<small>pas encore joués dans un groupe partagé</small>' : ''}</div>
          <div class="menu-list">${loose.map((c) => charRow(c, null)).join('') || '<p class="small muted">Aucun personnage.</p>'}</div></section>` : ''}
        <p class="small muted">Les personnages prêtés se jouent en mode Jeu uniquement, à la place d’un joueur absent.</p>`,
      actions: [{ label: '👑 MJ d’une partie…', cls: 'ghost', onClick: () => { setTimeout(() => A.mjJoin()); } }, 'spacer', closeBtn, { label: `${icon('plus')} Nouveau (sans groupe)`, primary: true, onClick: () => { ui.newInGroup = null; setTimeout(creationDialog); } }],
      onOpen: (f) => {
        f.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => {
          if (ui.guest) guestEnd();
          ui.mjView = null; setMjActive(false);
          store.select(b.dataset.id);
          // Le groupe affiché suit le personnage : le sien, ou aucun s'il n'est dans aucun groupe
          const c = store.current();
          if (c?.groupId && group.list.some((r) => r.id === c.groupId)) { if (c.groupId !== group.shared?.id) group.switchTo(c.groupId); } else group.deactivate();
          ui.mode = 'normal'; dlg.close(); render();
        }; });
        f.querySelectorAll('[data-newin]').forEach((b) => { b.onclick = () => { dlg.close(); ui.newInGroup = b.dataset.newin; setTimeout(creationDialog); }; });
        f.querySelectorAll('[data-mjg]').forEach((b) => { b.onclick = () => {
          if (ui.guest) guestEnd();
          ui.mjView = null;
          group.switchTo(b.dataset.mjg); setMjActive(true); ui.tab = 'mj'; ui.mode = 'normal';
          dlg.close(); render(); window.scrollTo(0, 0);
        }; });
        f.querySelectorAll('[data-guest]').forEach((b) => { b.onclick = () => { dlg.close(); setMjActive(false); if (b.dataset.gid && b.dataset.gid !== group.shared?.id) group.switchTo(b.dataset.gid); guestStart(b.dataset.guest); }; });
        f.querySelectorAll('[data-lend]').forEach((x) => { x.onchange = () => { const c = store.list().find((y) => y.id === x.dataset.lend); if (c) lendToggle(c, x.checked); }; });
      },
    });
  },
  newCharacter() { creationDialog(); },
  deleteCharacter() {
    if (ui.guest) { toast('Personnage prêté : seul son joueur peut le supprimer'); return; }
    const c = C();
    confirmDialog('Supprimer le personnage', `Supprimer <b>${esc(c.name)}</b> sur tous tes appareils ? Pense à l’exporter d’abord si tu veux le garder.`, 'Supprimer', async () => { if (inActiveGroup(c)) await leaveRoster(c, c.groupId); store.remove(c.id); ui.mode = 'normal'; render(); toast('Personnage supprimé'); });
  },
  exportAll() { download(`dragonbane-${new Date().toISOString().slice(0, 10)}.json`, store.exportAll()); },
  exportOne() { const c = C(); download(`${R.norm(c.name).replace(/[^a-z0-9]+/g, '-') || 'personnage'}.json`, store.exportOne(c)); },
  printSheet() { printSheet(C()); },
  // ----- Journal (perso ou groupe : tout passe par jApply) -----
  jNew() {
    const id = R.uid();
    if (jApply({ t: 'j:new', session: { id, date: todayISO() } }, false)) { ui.jSession = id; ui.jSearch = ''; ui.jView = 'sessions'; render(); window.scrollTo(0, 0); }
  },
  jView(el) { ui.jView = el.dataset.v; ui.jSearch = ''; ui.mapPlace = false; render(); },
  mapPlace() { ui.mapPlace = !ui.mapPlace; if (ui.mapPlace) toast('Touche la carte à l’endroit du lieu'); render(); },
  mapZoom(el) { mapCtl?.zoom(+el.dataset.d); },
  mapFull() { ui.mapFull = !ui.mapFull; render(); },
  mapPlaceFor(el) { if (ui.mapPlace === el.dataset.id) { ui.mapPlace = false; render(); } else startPlacing(el.dataset.id); },
  mapFocus(el) { ui.mapFocusId = el.dataset.id; ui.jView = 'carte'; render(); setTimeout(() => { ui.mapFocusId = null; }, 3000); },
  mapUpload() {
    chooseImage(false, async (file) => {
      try {
        toast('Préparation de la carte…');
        const { data, w, h } = await MAP.readImage(file);
        const old = J().map?.img; const id = `carte_${R.uid()}`;
        await MAP.save(id, data, group.shared?.id);
        jApply({ t: 'j:map', map: { img: id, w, h } });
        if (old) MAP.remove(old, group.shared?.id);
        Object.assign(mapView, { z: 1, x: 0, y: 0 });
        toast(group.shared ? 'Carte partagée avec le groupe' : 'Carte enregistrée sur cet appareil');
      } catch (e) { toast(media.error() || e.message || 'Image refusée'); }
    });
  },
  jGoSession(el) { ui.jView = 'sessions'; ui.jSession = el.dataset.id; ui.jSearch = ''; render(); document.querySelector('.j-page')?.scrollIntoView({ block: 'start' }); },
  history(el) { historyDialog(el?.dataset?.f || 'all'); },
  npcNew() { npcDialog(null); },
  placeNew() { placeDialog(null); },
  placeOpen(el) { const l = placeOf(J(), el.dataset.id); if (l) placeDialog(l); },
  jPlaceUnlink(el) { jApply({ t: 'j:placeUnlink', sid: ui.jSession, pid: el.dataset.id }); },
  npcOpen(el) { const n = npcOf(J(), el.dataset.id); if (n) npcDialog(n); },
  jNpcUnlink(el) { jApply({ t: 'j:npcUnlink', sid: ui.jSession, nid: el.dataset.id }); },
  jUnlock() { ui.jUnlock = ui.jUnlock === ui.jSession ? null : ui.jSession; render(); },
  jOpen(el) { if (el.dataset.id !== ui.jSession) ui.jUnlock = null; ui.jSession = el.dataset.id; render(); if (innerWidth < 720) document.querySelector('.j-page')?.scrollIntoView({ block: 'start' }); },
  jDelete() {
    const s = J().journal.find((x) => x.id === ui.jSession); if (!s) return;
    confirmDialog('Supprimer la session', `Supprimer la session ${s.n}${s.title ? ` « ${esc(s.title)} »` : ''}, ses notes et son croquis ?${jShared() ? ' Elle disparaîtra pour tout le groupe.' : ''} C’est définitif.`, 'Supprimer', () => {
      if (s.sketch) media.remove(s.sketch);
      ui.jSession = null;
      jApply({ t: 'j:del', sid: s.id });
    });
  },
  jTodo(el) { jApply({ t: 'j:todoSet', sid: el.dataset.sid, tid: el.dataset.tid, v: { done: el.checked } }); },
  jTodoDel(el) { jApply({ t: 'j:todoDel', sid: ui.jSession, tid: el.dataset.tid }); },
  jSketch() {
    const s = J().journal.find((x) => x.id === ui.jSession); if (!s) return;
    const id = R.uid();
    media.put({ id, strokes: [] }, C().id).catch(() => toast(media.error() || 'Croquis non créé'));
    ui.skOpenFull = true;
    jApply({ t: 'j:sketch', sid: s.id, mid: id });
  },
  // Verser son journal personnel dans celui du groupe (images et croquis copiés aussi)
  // Ne plus proposer de verser le journal perso dans ce groupe (reste possible depuis le menu ⋮)
  jImportHide() {
    const c = C(); const id = group.shared?.id; if (!id) return;
    c.jImportHide = [...new Set([...(c.jImportHide || []), id])];
    commit(); toast('Proposition masquée. Tu peux toujours verser ton journal depuis le menu ⋮.');
  },
  jImport() {
    const c = C();
    confirmDialog('Verser mon journal', `Copier tes ${c.journal.length} session(s), ${c.npcs.length} PNJ et ${c.lieux.length} lieu(x) dans le journal du groupe ? Les autres joueurs les verront. Ton journal personnel reste intact.`, 'Verser', async () => {
      toast('Copie des images et croquis…');
      const ids = [...c.journal.map((s) => s.sketch), ...c.npcs.map((n) => n.photo), ...c.lieux.map((l) => l.photo)].filter(Boolean);
      let failed = 0;
      for (const id of ids) { try { await media.copyToGroup(id); } catch { failed++; } }
      // Une image ou un croquis n'a pas pu être copié : on ne verse rien (on pourra réessayer, rien n'est perdu)
      if (failed) { toast(`Rien n’a été versé : ${failed} image(s) ou croquis non copiés (${media.error() || 'erreur'}). Réessaie une fois connecté.`); render(); return; }
      jApply({ t: 'j:import', journal: c.journal, npcs: c.npcs, lieux: c.lieux });
      toast('Journal versé dans le groupe');
    });
  },
  skColor(el) { sketchCtl?.setColor(+el.dataset.c); syncSketchTools(); },
  skErase() { sketchCtl?.setErase(!sketchCtl.erase); syncSketchTools(); },
  skUndo() { sketchCtl?.undo(); },
  skClear() { if (sketchCtl) confirmDialog('Effacer le croquis', 'Effacer tous les traits de cette page ?', 'Effacer', () => { sketchCtl.clear(); }); },
  skFull() {
    const w = document.querySelector('.sketch'); if (!w) return;
    const on = !w.classList.contains('full');
    w.classList.toggle('full', on); document.body.classList.toggle('no-scroll', on);
    sketchCtl?.resize();
  },
  portraitPick(el) { pickPortrait(!!el?.dataset.cam); },
  portraitView() {
    const c = C(); if (!c?.portrait) return;
    openDialog({
      title: c.name || 'Portrait',
      cls: 'portrait-dlg',
      body: `<img class="portrait-full" src="${c.portrait}" alt="Portrait de ${esc(c.name || 'ton personnage')}">`,
      actions: [
        { label: icon('trash'), cls: 'ghost', onClick: () => { setTimeout(() => confirmDialog('Retirer le portrait', 'Retirer l’image de ce personnage ?', 'Retirer', () => { delete c.portrait; delete c.portraitCrop; commit(); })); } },
        { label: 'Cadrer la miniature', cls: 'ghost', onClick: () => { setTimeout(() => cropDialog(c)); } },
        'spacer', closeBtn,
        ...(canCamera() ? [{ label: `${icon('camera')} Photo`, cls: 'ghost', onClick: () => { pickPortrait(true); } }] : []),
        { label: 'Changer l’image', primary: true, onClick: () => { pickPortrait(); } },
      ],
    });
  },
  importFile() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try { const n = store.importAll(await inp.files[0].text()); toast(n ? `${n} personnage${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}` : 'Aucun personnage dans ce fichier'); render(); } catch { toast('Fichier illisible'); }
    };
    inp.click();
  },

  // ----- Fiche -----
  attr(el) {
    const c = C(); const k = el.dataset.k; const a = R.ATTR[k];
    if (isFree()) {
      openDialog({
        title: `${a.name} (${k})`,
        body: `<div class="fields">${F.num('v', 'Valeur', c.attrs[k], 'full', 'autofocus min="1" max="18"')}</div>
          <p class="small muted">Changer un attribut ne modifie pas les compétences déjà calculées${k === 'CON' ? ', mais change les PV maximum' : k === 'VOL' ? ', mais change les PVol maximum' : ''}.</p>`,
        actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
          const v = clamp(num(f.v.value), 1, 18);
          if (k === 'CON' && c.hp.cur === R.maxHP(c)) c.hp.cur = v + (+c.hp.bonus || 0);
          if (k === 'VOL' && c.wp.cur === R.maxWP(c)) c.wp.cur = v + (+c.wp.bonus || 0);
          c.attrs[k] = v;
          c.hp.cur = Math.min(c.hp.cur, R.maxHP(c)); c.wp.cur = Math.min(c.wp.cur, R.maxWP(c));
          commit();
        } }],
      });
      return;
    }
    openRoll({ title: `Jet de ${a.name}`, target: c.attrs[k], attr: k });
  },
  skill(el) {
    const c = C(); const s = c.skills.find((x) => x.id === el.dataset.id);
    if (!s) return;
    if (isFree() && !el.dataset.roll) return editSkill(s);
    if (isProg() && !el.dataset.roll) {
      if (s.mark) {
        if (s.mark === 'seance') c.pendingMarks++;
        s.mark = false;
      } else if (s.value >= 18) { toast(`${s.name} est déjà au maximum (18)`); return; }
      else if (c.pendingMarks > 0) { s.mark = 'seance'; s.markDay = c.marksDay || TR.todayKey(); c.pendingMarks--; }
      else { toast('Plus de coche en réserve : réponds aux questions de fin de séance pour en gagner (un Dragon ou un Démon se coche en mode Jeu)'); return; }
      commit();
      return;
    }
    if (!s.value) { toast(`${s.name} : niveau 0, impossible de lancer (passe en mode libre pour l’entraîner)`); return; }
    openRoll({ title: s.name, target: s.value, attr: s.attr, skill: s });
  },
  // Coche d'amélioration posée à la main (jet fait avec de vrais dés, ou oubli)
  markSkill(el) {
    const c = C(); const s = c.skills.find((x) => x.id === el.dataset.id);
    if (!s) return;
    if (isProg()) return A.skill(el);
    if (s.mark) {
      confirmDialog('Retirer la coche', `Retirer la coche d’amélioration de <b>${esc(s.name)}</b> ?`, 'Retirer', () => {
        if (s.mark === 'seance') c.pendingMarks++;
        s.mark = false; commit();
      });
      return;
    }
    openDialog({
      title: 'Dragon ou Démon ?',
      body: `<p>As-tu obtenu un <b>Dragon</b> (1) ou un <b>Démon</b> (20) sur un jet de <b>${esc(s.name)}</b> ?</p>
        <p class="small muted">La compétence reçoit une coche d’amélioration : en fin de séance, tu lanceras un D20 pour tenter de l’améliorer.</p>`,
      actions: [cancel, { label: '✦ Cocher la compétence', primary: true, onClick: () => { s.mark = 'jeu'; commit(); toast(`✦ ${s.name} est cochée pour l’amélioration`); } }],
    });
  },
  addSkill() {
    const c = C();
    const s = { id: R.uid(), name: 'Nouvelle compétence', attr: 'INT', kind: 'autre', trained: false, value: R.baseChance(c.attrs.INT), mark: false, custom: true };
    c.skills.push(s);
    editSkill(s);
  },
  addAbility() { editAbility(-1); },
  ability(el) { const i = +el.dataset.i; if (isFree()) editAbility(i); else showAbility(i); },
  useAbility(el) {
    const c = C(); const a = c.abilities[+el.dataset.i];
    const cost = parseInt(a.wp, 10);
    if (cost) useAbility(c, a, cost); else showAbility(+el.dataset.i);
  },
  libSection(el) { ui.libSection = el.dataset.s; render(); },
  ruleSub(el) { ui.ruleSub = el.dataset.s; render(); if (ui.libSearch) filterLib(); },

  // ----- Combat -----
  pool(el) {
    const c = C(); const k = el.dataset.k; const max = k === 'hp' ? R.maxHP(c) : R.maxWP(c);
    const before = +c[k].cur || 0;
    c[k].cur = clamp(before + +el.dataset.d, 0, max);
    if (k === 'hp') noteHurt(c, before);
    if (k === 'hp' && c.hp.cur > 0) c.death = { succ: 0, fail: 0 };
    commit();
  },
  poolSet(el) {
    const c = C(); const k = el.dataset.k; const max = k === 'hp' ? R.maxHP(c) : R.maxWP(c);
    const label = k === 'hp' ? 'Points de vie' : 'Points de volonté';
    openDialog({
      title: label,
      body: `<div class="fields">${F.num('delta', k === 'hp' ? 'Dégâts (−) ou soins (+)' : 'Dépense (−) ou gain (+)', '', 'full', 'autofocus placeholder="ex. -5"')}${F.num('cur', 'Ou valeur exacte', c[k].cur)}</div>
        ${k === 'hp' && R.armorTotal(c) ? `<div class="fields">${F.select('dtype', 'Dégâts d’une attaque : retirer mon armure ?', '', [['', 'Non (armure déjà retirée, chute, poison…)'], ['base', `Oui : armure ${R.armorTotal(c)}`],
          ...R.DMG_TYPES.filter(([t]) => R.armorVs(c, t) !== R.armorTotal(c)).map(([t, l]) => [t, `Attaque ${l.toLowerCase()} : armure ${R.armorVs(c, t)}`])], 'full')}</div>` : ''}`,
      actions: [cancel, { label: 'Appliquer', primary: true, onClick: (f) => {
        let delta = f.delta.value.trim();
        if (delta && num(delta) < 0 && f.dtype?.value) {
          const ar = f.dtype.value === 'base' ? R.armorTotal(c) : R.armorVs(c, f.dtype.value);
          const hit = Math.max(0, -num(delta) - ar);
          toast(`Armure ${ar} : ${hit ? `−${hit} PV` : 'aucun dégât'}`);
          delta = String(-hit);
        }
        const before = +c[k].cur || 0;
        c[k].cur = clamp(delta ? c[k].cur + num(delta) : num(f.cur.value), 0, max);
        if (k === 'hp') noteHurt(c, before);
        if (k === 'hp' && c.hp.cur > 0) c.death = { succ: 0, fail: 0 };
        commit();
      } }],
    });
  },
  cond(el) { const c = C(); c.conditions[el.dataset.k] = !c.conditions[el.dataset.k]; commit(); },
  music() { const c = C(); c.music = !c.music; commit(); toast(c.music ? '♪ Le barde joue : avantage à tous tes jets' : 'La musique s’arrête'); },
  deathRoll() {
    const c = C();
    if (realDice()) { toast('Tu lances tes dés : indique le résultat avec les boutons à côté des cases'); return; }
    openRoll({ noReal: true, title: 'Jet de mort', target: c.attrs.CON, attr: 'CON', noPush: true, once: true, note: `Réussites ${c.death.succ}/3 · Échecs ${c.death.fail}/3 · un Dragon compte double, un Démon aussi`, onResult: (r, st) => {
      const heal = R.rollExpr('D6');
      const before = c.death.succ;
      st.msg = deathApply(c, r, heal.total);
      // Trois réussites : le D6 des PV récupérés roule à son tour
      if (before < 3 && c.death.succ === 0 && c.hp.cur > 0) st.then = () => { st.dmg = heal; st.heal = true; st.dmgRolling = true; };
      commit(false);
    } });
  },
  // Jet de mort fait avec de vrais dés : on indique le résultat
  deathReal(el) {
    const c = C(); const k = el.dataset.r;
    const r = { success: k === 'ok' || k === 'dragon', dragon: k === 'dragon', demon: k === 'demon' };
    const n = r.dragon || r.demon ? 2 : 1;
    const label = { ok: 'réussite', ko: 'échec', dragon: 'Dragon (2 réussites)', demon: 'Démon (2 échecs)' }[k];
    // Troisième réussite : les PV récupérés se lancent aussi (D6)
    if (r.success && c.death.succ + n >= 3 && c.death.fail < 3) {
      openDialog({
        title: 'Hors de danger',
        body: `<p>Trois réussites ! Lance un <b>D6</b> : combien de PV récupères-tu ?</p><div class="add-row center-row">${[1, 2, 3, 4, 5, 6].map((h) => `<button type="button" class="btn" data-h="${h}">${h}</button>`).join('')}</div>`,
        actions: [cancel, { label: `${icon('d20')} Lancer pour moi`, cls: 'ghost', onClick: () => {
          const res = R.rollExpr('D6'); const msg = deathApply(c, r, res.total); logEntry(c, `Jet de mort (dés) : ${label}`); commit();
          setTimeout(() => healRoll('Hors de danger', [{ label: 'PV récupérés', res }], msg));
        } }],
        onOpen: (f) => f.querySelectorAll('[data-h]').forEach((b) => { b.onclick = () => { dlg.close(); toast(deathApply(c, r, +b.dataset.h).replace(/<[^>]+>/g, '')); logEntry(c, `Jet de mort (dés) : ${label}`); commit(); }; }),
      });
      return;
    }
    const msg = deathApply(c, r, 0);
    logEntry(c, `Jet de mort (dés) : ${label}`);
    commit(); toast(msg.replace(/<[^>]+>/g, ''));
  },
  deathReset() { C().death = { succ: 0, fail: 0 }; commit(); },
  rest(el) {
    const c = C(); const r = el.dataset.r;
    c.rests ??= {};
    // Repos de round et repos court : une fois par quart (remis à zéro par un repos long)
    if (r !== 'shift' && c.rests[r]) {
      confirmDialog('Déjà pris', `Tu as déjà pris un ${r === 'round' ? 'repos de round' : 'repos court'} pendant ce quart. Un seul par quart : le reprendre quand même ?`, 'Oui, nouveau quart', () => { c.rests = {}; setTimeout(() => A.rest(el)); });
      return;
    }
    if (r === 'round') {
      const apply = (n, res) => {
        const before = c.wp.cur;
        c.wp.cur = Math.min(R.maxWP(c), c.wp.cur + n); c.rests.round = true; commit();
        const msg = `+${c.wp.cur - before} PVol (${c.wp.cur}/${R.maxWP(c)})`;
        if (res) healRoll('Repos de round', [{ label: 'PVol', res }], msg); else toast(`Repos de round : ${msg}`);
      };
      if (realDice()) askDie('Repos de round', 'Lance un <b>D6</b> : combien de PVol récupères-tu ?', 6, (v) => apply(v));
      else { const res = R.rollExpr('D6'); apply(res.total, res); }
    }
    if (r === 'stretch') {
      const conds = R.ATTRS.filter((a) => c.conditions[a.key]);
      openDialog({
        title: 'Repos court',
        body: `<p class="small">Un intervalle de temps : D6 PV (2D6 si quelqu’un te soigne et réussit un jet de Soins), D6 PVol et un état guéri.</p>
          ${conds.length ? F.select('cond', 'État à guérir', conds[0].key, [...conds.map((a) => [a.key, a.cond]), ['', 'Aucun']], 'full') : '<p class="small muted">Aucun état à guérir.</p>'}
          ${F.check('tended', 'Soigné par quelqu’un (jet de Soins réussi) : 2D6 PV', false)}
          ${realDice() ? `<div class="fields"><div class="field"><label>PV récupérés (tes dés : D6, ou 2D6 si soigné)</label><input type="number" name="hpv" min="1" max="12" inputmode="numeric" required></div><div class="field"><label>PVol récupérés (tes dés : D6)</label><input type="number" name="wpv" min="1" max="6" inputmode="numeric" required></div></div>` : ''}`,
        actions: [cancel, { label: 'Se reposer', primary: true, onClick: (f) => {
          const manual = !!f.hpv;
          if (manual && (!(+f.hpv.value >= 1) || !(+f.wpv.value >= 1))) { toast('Indique les PV et PVol de tes dés'); return false; }
          const hr = manual ? { total: Math.min(f.tended.checked ? 12 : 6, +f.hpv.value) } : R.rollExpr(f.tended.checked ? '2D6' : 'D6');
          const wr = manual ? { total: Math.min(6, +f.wpv.value) } : R.rollExpr('D6');
          const hp0 = c.hp.cur; const wp0 = c.wp.cur;
          c.rests.stretch = true;
          c.hp.cur = Math.min(R.maxHP(c), c.hp.cur + hr.total); c.wp.cur = Math.min(R.maxWP(c), c.wp.cur + wr.total);
          const cured = f.cond?.value ? R.ATTR[f.cond.value]?.cond : '';
          if (f.cond?.value) c.conditions[f.cond.value] = false;
          if (c.hp.cur > 0) c.death = { succ: 0, fail: 0 };
          commit();
          const msg = `+${c.hp.cur - hp0} PV (${c.hp.cur}/${R.maxHP(c)}) · +${c.wp.cur - wp0} PVol (${c.wp.cur}/${R.maxWP(c)})${cured ? ` · ${esc(cured)} guéri` : ''}`;
          if (manual) toast(`Repos court : ${msg}`);
          else setTimeout(() => healRoll('Repos court', [{ label: 'PV', res: hr }, { label: 'PVol', res: wr }], msg));
        } }],
      });
    }
    if (r === 'shift') {
      confirmDialog('Repos long', 'Un quart complet en lieu sûr : tous les PV, tous les PVol et tous les états sont récupérés.', 'Se reposer', () => {
        c.hp.cur = R.maxHP(c); c.wp.cur = R.maxWP(c); c.conditions = {}; c.death = { succ: 0, fail: 0 }; c.rests = {};
        hold(TR.note(c, 'rest'));
        commit(); toast('Repos long : tout est récupéré');
      });
    }
  },
  attack(el) {
    const c = C(); const w = c.weapons[+el.dataset.i]; const s = c.skills.find((x) => x.id === w.skill);
    const extra = strBanes(c, w); if (!extra) return;
    openRoll({ title: `Attaque — ${w.name}`, target: s.value, attr: s.attr, skill: s, weapon: w, extra });
  },
  parry(el) {
    const c = C(); const w = c.weapons[+el.dataset.i]; const s = c.skills.find((x) => x.id === w.skill);
    if (/ne peut pas parer/i.test(w.features || '')) { toast(`${w.name} ne peut pas servir à parer`); return; }
    const extra = strBanes(c, w); if (!extra) return;
    openRoll({ title: `Parade — ${w.name}`, target: s.value, attr: s.attr, skill: s, extra, note: 'Si la parade réussit, l’arme encaisse les dégâts : au-delà de sa solidité, elle se brise.' });
  },
  damage(el) {
    const c = C(); const w = c.weapons[+el.dataset.i];
    const { expr } = damageOptions(c, w, false)[0]; // arme + magie + bonus, comme affiché sur la carte
    if (!realDice()) { freeRoll(expr); return; }
    openDialog({
      title: `Dégâts — ${w.name}`,
      body: `<p>Lance <b>${esc(expr)}</b> avec tes dés et indique le total.</p>${realDmgField(expr)}`,
      actions: [cancel, { label: 'Valider', primary: true, onClick: (f) => {
        const res = readRealDmg(f.elements.total, expr);
        if (!res) return false;
        noteRealDmg(c, res, expr);
        openDialog({ title: `Dégâts — ${w.name}`, body: `<div class="dmg-wrap">${dmgBox(res, false, '', true)}</div>`, actions: [closeBtn] });
        return false;
      } }],
      onOpen: (f) => { f.noValidate = true; f.elements.total.focus(); },
    });
  },
  editWeapon(el) { editWeapon(+el.dataset.i); },
  sneak(el) { sneakAttack(+el.dataset.i); },

  // ----- Groupe -----
  gMoney(el) { groupMoneyDialog(+el.dataset.s); },
  gUndo(el) {
    const e = gApply({ t: 'undo', id: el.dataset.id });
    if (!e) return;
    if (e.purse) { purseFix(e.purse); render(); }
    toast(e.text);
  },
  gItem(el) { const k = G().carriers.find((x) => x.id === el.dataset.k); const it = k?.items.find((x) => x.id === el.dataset.id); if (it) groupItemDialog(k, it); },
  gAddItem(el) { groupAddItemDialog(G().carriers.find((x) => x.id === el.dataset.k)); },
  gBarter() { barterRoll(); },
  gSell(el) { const k = G().carriers.find((x) => x.id === el.dataset.k); const it = k?.items.find((x) => x.id === el.dataset.id); if (it) groupSellDialog(k, it); },
  gSaddle(el) { gApply({ t: 'saddle', id: el.dataset.k, d: +el.dataset.d }); },
  gEditCarrier(el) { groupCarrierDialog(G().carriers.find((x) => x.id === el.dataset.k)); },
  gLogAll() { ui.logAll = !ui.logAll; render(); },
  gNotes() {
    const orig = G().notes || '';
    openDialog({
      title: 'Notes du groupe',
      body: `<p class="pres-slot" data-pres="gnotes"></p><div class="fields">${F.area('notes', 'Notes', orig)}</div>`,
      actions: [cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
        let v = f.notes.value.trim(); const now = G().notes || '';
        if (v === orig) return; // rien changé de mon côté : on garde la version actuelle
        if (group.shared && now !== orig && now !== v) { v = mergeText(now, v); toast('Un autre membre a modifié les notes pendant que tu écrivais : les deux versions sont gardées'); }
        if (v !== now) return gApply({ t: 'notes', v }) && undefined;
      } }],
      onOpen: () => { presSet('gnotes', true); presShow(); },
    });
  },
  gShareCreate() { shareCreateDialog(); },
  gShareJoin() { shareJoinDialog(); },
  gShareCode() { shareCodeDialog(); },
  // Membre du groupe sans personnage : en créer un qui en fait partie
  gNewHere() { if (group.shared) { ui.newInGroup = group.shared.id; creationDialog(); } },
  // Personnage sans groupe : rejoindre un de mes groupes déjà connus (sans code)
  gJoinKnown(el) {
    const r = group.list.find((x) => x.id === el.dataset.id); if (!r) return;
    linkChar(r.id); group.switchTo(r.id); render(); toast(`${C()?.name || 'Personnage'} rejoint « ${r.name} »`);
  },
  // Quitter le groupe : le personnage repasse sans groupe ; le compte quitte le groupe s'il n'y a plus personne à lui
  gLeave() {
    const sh = group.shared; if (!sh) return;
    const c = C(); const asMJ = !!c?.stub;
    // Le compte quitte vraiment le groupe ? (sinon un autre de mes personnages y joue, ou j'en reste le MJ)
    const leaves = asMJ || (!store.list().some((x) => x.groupId === sh.id && x.id !== c?.id) && !isMJ());
    const others = Object.entries(sh.members || {}).filter(([u]) => u !== cloud.uid());
    const pickOwner = leaves && isAdmin() && others.length;
    const def = others.find(([u]) => u === sh.mj)?.[0] || others[0]?.[0];
    const text = (asMJ ? `Quitter « ${esc(sh.name)} » ?${isMJ() ? ' Tu ne seras plus son MJ.' : ''}`
      : `<b>${esc(c?.name || 'Ton personnage')}</b> quittera « ${esc(sh.name)} » et repassera sans groupe. Tu pourras revenir avec le code joueur <b>${esc(sh.invite || sh.id)}</b>.`)
      + (pickOwner ? `</p><p class="small">🔑 Tu es l’administrateur : qui le devient à ta place (code MJ, « Je serai le MJ ») ?</p><p><select name="owner">${others.map(([u, n]) => `<option value="${esc(u)}" ${u === def ? 'selected' : ''}>${esc(n || 'Membre')}${u === sh.mj ? ' (MJ)' : ''}</option>`).join('')}</select>` : '');
    confirmDialog('Quitter le groupe', text, 'Quitter', async (f) => {
      try {
        if (pickOwner && f?.owner?.value) await cloud.setGroupOwner(sh.id, f.owner.value).catch(() => {});
        if (asMJ) { if (isMJ()) await cloud.setGroupMJ(sh.id, '', '').catch(() => {}); setMjActive(false); await group.leave(); render(); toast('Groupe quitté'); return; }
        if (c && !ui.guest && !ui.mjView) {
          await leaveRoster(c, sh.id);
          delete c.lentTo; delete c.groupId; c.updatedAt = Date.now(); store.save();
        }
        const stillMine = store.list().some((x) => x.groupId === sh.id);
        if (!stillMine && !isMJ()) await group.leave(); else group.deactivate();
        render(); toast(stillMine || isMJ() ? `${c?.name || 'Personnage'} a quitté le groupe` : 'Groupe quitté');
      } catch (e) { toast(e.message); }
    });
  },
  gAcct(el) { const a = G().accounts.find((x) => x.id === el.dataset.id); if (a) groupAccountMoveDialog(a, el.dataset.m); },
  gEditAcct(el) { const id = el.dataset.id; groupAccountDialog(id ? G().accounts.find((x) => x.id === id) : null); },
  gAddCarrier() { groupCarrierDialog(null); },
  // Détails du groupe : tout le monde sur un titre de la séance, le tableau de la séance, un trophée tournant, un personnage du classement
  sesDetail(el) {
    const [ic, lbl, val, txt] = TR.SESSION_TITLES[+el.dataset.t];
    const rows = rankRows().filter((x) => x.day === TR.todayKey()).map((x) => ({ x, v: val(x) || 0 })).sort((a, b) => b.v - a.v || a.x.name.localeCompare(b.x.name, 'fr'));
    openDialog({ title: `${ic} ${lbl}`, cls: 'gdetail', body: `<p class="small muted">Séance du jour (${fmtDate(Date.now())}).</p><div class="gd-list">${rows.map(({ x, v }, i) => detRow(x, i, v > 0 ? txt(x) : '—', v <= 0)).join('')}</div>`, actions: [closeBtn] });
  },
  sesTable() {
    const rows = rankRows().filter((x) => x.day === TR.todayKey()).sort((a, b) => b.dRolls - a.dRolls);
    const cols = [['Jets', (x) => x.dRolls], ['Réussites', (x) => (x.dRolls ? `${Math.round(x.dOk / x.dRolls * 100)} %` : '—')], ['🐉', (x) => x.dDragons], ['👹', (x) => x.dDemons], ['Échecs', (x) => x.dFails],
      ['Série', (x) => x.dBestRun], ['Forcés', (x) => x.dPushes], ['💥 max', (x) => x.dMaxDmg], ['Dégâts', (x) => x.dDmg], ['Critiques', (x) => x.dCrits], ['🧪', (x) => +x.dPotions || 0], ['📈', (x) => +x.dUps || 0]];
    openDialog({ title: '📊 Tableau de la séance', cls: 'wide gdetail', body: `<p class="small muted">Séance du jour (${fmtDate(Date.now())}) · « Série » : plus longue série d’échecs.</p>
      <div class="gd-table-wrap"><table class="gd-table"><thead><tr><th></th>${cols.map(([h]) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((x) => `<tr class="${x.me ? 'me' : ''}"><th><span class="gd-th-who">${faceOf(x)}<span>${esc(x.name)}</span></span>${x.player ? `<small>${esc(x.player)}</small>` : ''}</th>${cols.map(([, f]) => `<td>${f(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, actions: [closeBtn] });
  },
  rotDetail(el) {
    const ti = +el.dataset.t; const rows = rankRows(); const byId = Object.fromEntries(rows.map((x) => [x.cid, x]));
    const { holder, wins, history } = TR.rotating(rows)[ti];
    const [ic, name] = TR.ROTATING[ti]; const [, title] = TR.SESSION_TITLES[ti];
    const ranked = Object.entries(wins).filter(([cid]) => byId[cid]).sort((a, b) => b[1] - a[1] || (a[0] === holder ? -1 : b[0] === holder ? 1 : 0));
    const nm = (cid) => esc(byId[cid]?.name || '?');
    openDialog({ title: `${ic} ${name}`, cls: 'gdetail', body: `<p class="small muted">Titre « ${esc(title.toLowerCase())} » : le trophée va à qui l’a gagné le plus de séances ; à égalité, le détenteur le garde.</p>
      <h3>Séances gagnées</h3><div class="gd-list">${ranked.map(([cid, n], i) => detRow(byId[cid], i, `${n} séance${n > 1 ? 's' : ''}${cid === holder ? ' · détenteur' : ''}`)).join('')}</div>
      <h3>Séance par séance</h3><div class="gd-hist">${history.slice().reverse().map((h, i, l) => `<div class="gd-h"><span class="gd-day">${fmtDate(new Date(`${h.day}T12:00`).getTime())}</span><span>${h.winners.map(nm).join(', ')}</span>${!l[i + 1] || l[i + 1].holder !== h.holder ? `<span class="gd-pass">${ic} → ${nm(h.holder)}</span>` : ''}</div>`).join('')}</div>`, actions: [closeBtn] });
  },
  // Comparer les trophées : une ligne par trophée, une colonne par personnage (celui touché est mis en avant)
  rankDetail(el) {
    const rows = rankRows().sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'fr'));
    if (!rows.length) return;
    const sel = el?.dataset?.cid || '';
    const got = rows.map((x) => new Set(x.got || []));
    const MED = { bronze: '🥉', argent: '🥈', or: '🥇' };
    const short = (n) => (n.length > 10 ? `${n.split(/[\s-]/)[0].slice(0, 9)}…` : n);
    const head = `<tr><th></th>${rows.map((x) => `<th class="${x.cid === sel ? 'sel' : ''}" title="${esc(x.name)}${x.player ? ` (${esc(x.player)})` : ''}">${faceOf(x)}<b>${esc(short(x.name))}</b><small>${x.points} pts · ${x.count}</small></th>`).join('')}</tr>`;
    const body = TR.GROUPS.map(([g, gname]) => {
      const list = TR.TROPHIES.filter((t) => t.g === g && got.some((gs) => gs.has(t.id)));
      if (!list.length) return '';
      const lines = list.map((t) => {
        const n = got.filter((gs) => gs.has(t.id)).length;
        return `<tr class="${n ? '' : 'none'}"><th title="${esc(t.desc)}"><span class="tc-ico">${t.icon}</span><span class="tc-name">${esc(t.name)}<small>${esc(t.desc)}</small></span></th>${got.map((gs, i) => `<td class="${rows[i].cid === sel ? 'sel' : ''}">${gs.has(t.id) ? MED[t.tier] : '<i>·</i>'}</td>`).join('')}</tr>`;
      }).join('');
      const counts = got.map((gs, i) => `<td class="${rows[i].cid === sel ? 'sel' : ''}">${list.filter((t) => gs.has(t.id)).length}/${list.length}</td>`).join('');
      return `<tr class="tc-group"><th>${esc(gname)}</th>${counts}</tr>${lines}`;
    }).join('');
    const secret = TR.TROPHIES.filter((t) => !got.some((gs) => gs.has(t.id))).length;
    openDialog({ title: '🏆 Comparer les trophées', cls: 'wide gdetail', body: `<div class="gd-table-wrap tc-wrap"><table class="gd-table tc-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>
      <p class="small muted">🥉 bronze (${TR.TIERS.bronze.pts} pts) · 🥈 argent (${TR.TIERS.argent.pts}) · 🥇 or (${TR.TIERS.or.pts}). Touche un trophée pour sa description.</p>${secretLine(secret)}`,
      actions: [closeBtn],
      onOpen: (f) => {
        f.querySelectorAll('.tc-table tbody th').forEach((th) => { th.onclick = () => th.parentElement.classList.toggle('open'); });
      } });
  },
  gShareGo() { document.getElementById('g-share')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); },
  gAddPerso() { groupPersoDialog(null); },
  // Bouton « Prêter » / « Ne plus prêter » sur la ligne d'un personnage (administrateur)
  gLendNow(el) {
    const cid = el.dataset.id; const x = G().roster?.[cid]; if (!x || !canLendRoster(x)) return;
    if ((G().persos || []).some((p) => p.id === cid)) {
      confirmDialog('Ne plus prêter', `Arrêter le prêt de <b>${esc(x.name)}</b> ? Ce qui a été joué reste sur sa copie : ${esc(x.player || 'son joueur')} le récupérera en ouvrant l’appli.`, 'Arrêter le prêt', () => {
        group.apply({ t: 'p:unlend', id: cid }, adminAuthor()); toast('Prêt arrêté'); render();
      });
      return;
    }
    confirmDialog('Prêter au groupe', `Prêter <b>${esc(x.name)}</b> (joueur : ${esc(x.player || '?')}) ? Les autres membres pourront le jouer à sa place, en mode Jeu seulement. Ses notes secrètes et son journal perso ne sont pas prêtés ; il récupérera ce qui s’est passé à son retour.`, '🎭 Prêter', () => { adminLend(cid); });
  },
  gRosterDel(el) {
    const cid = el.dataset.id; const x = G().roster?.[cid]; if (!x) return;
    // Administrateur, personnage d'un autre joueur : prêter (ou ne plus prêter) ou retirer de la liste
    if (canLendRoster(x) && !el.dataset.del) {
      const lent = (G().persos || []).some((p) => p.id === cid);
      openDialog({
        title: x.name || 'Personnage',
        body: `<p class="small">Joué par <b>${esc(x.player || '?')}</b>. ${lent
          ? 'Ce personnage est <b>prêté au groupe</b> : les autres membres peuvent le jouer en mode Jeu.'
          : 'Si son joueur est absent, prête-le au groupe : les autres membres pourront le jouer à sa place, en mode Jeu seulement. Ses notes secrètes et son journal perso ne sont pas prêtés ; il récupérera ce qui s’est passé à son retour.'}</p>`,
        actions: [
          { label: `${icon('trash')} Retirer`, cls: 'ghost danger', onClick: () => { setTimeout(() => A.gRosterDel({ dataset: { id: cid, del: '1' } })); } },
          'spacer', closeBtn,
          lent
            ? { label: 'Ne plus prêter', primary: true, onClick: () => { group.apply({ t: 'p:unlend', id: cid }, adminAuthor()); toast('Prêt arrêté'); render(); } }
            : { label: '🎭 Prêter au groupe', primary: true, onClick: () => { adminLend(cid); } },
        ],
      });
      return;
    }
    const mine = store.list().find((y) => y.id === cid && inActiveGroup(y));
    confirmDialog('Retirer de la liste', `Retirer <b>${esc(x.name)}</b> de la liste des personnages du groupe ?${mine ? ' Il est encore dans ce groupe sur cet appareil : il y reviendra. Pour le sortir, utilise « Quitter le groupe ».' : ' Sa fiche n’est pas supprimée.'}`, 'Retirer', async () => {
      try { group.apply({ t: 'ro:del', cid }, x.name); } catch { /* déjà retiré */ }
      if ((G().persos || []).some((p) => p.id === cid)) { try { group.apply({ t: 'p:unlend', id: cid }, x.name); } catch { /* déjà rendu */ } }
      await group.flush().catch(() => {}); render(); toast(`${x.name} retiré de la liste`);
    });
  },
  editArmor(el) {
    const c = C(); const k = el.dataset.k; const a = c[k];
    const opts = L.ARMORS.map((x, n) => [n, x]).filter(([, x]) => x.slot === k).map(([n, x]) => [n, `${x.name} — ${x.rating}${R.vsText(x) ? ` (${R.vsText(x)})` : ''} · ${x.cost}`]);
    openDialog({
      title: k === 'armor' ? 'Armure' : 'Casque',
      body: `<div class="fields">
        ${libPicker([[k === 'armor' ? 'Armures' : 'Casques', opts]])}
        ${F.text('name', 'Nom', a.name, 'full', `placeholder="${k === 'armor' ? 'Cotte de mailles…' : 'Heaume…'}"`)}
        ${F.num('rating', 'Valeur d’armure', a.rating)}
        ${baneChecks(k, a.banes)}
        <p class="small full vs-title">Bonus d’armure contre un type de dégâts</p>
        ${R.DMG_TYPES.map(([t]) => F.num(`vs_${t}`, `+ contre ${t}`, a.vs?.[t] || '', 'vs-field', 'placeholder="0"')).join('')}
        ${a.name && a.magic ? `<p class="small full magic-sum">✨ <b>Magique</b>${magicSummary(a.magic) ? ` : ${esc(magicSummary(a.magic))}` : ''}</p>` : ''}
        ${a.name ? giveField(c) : ''}
      </div><p class="small muted">Le lanceur de dés ajoute le désavantage automatiquement.</p>`,
      actions: [
        ...(a.name || a.rating ? [{ label: icon('trash'), cls: 'ghost', onClick: () => { Object.assign(a, R.emptyArmor()); commit(); } }, 'spacer',
          ...(c.stub ? [] : [{ label: '🎒 Ranger dans le sac', cls: 'ghost', onClick: () => { c.items.push(gearItem(k, a)); Object.assign(a, R.emptyArmor()); commit(); toast(`${SLOT_LABEL[k]} rangé${k === 'armor' ? 'e' : ''} dans le sac`); } },
            ...(a.name ? [magicBtn(a.magic, () => magicDialog(a.name, a.magic, 'armor', (v) => { a.magic = v; commit(); }))] : [])])] : []),
        cancel, { label: 'Enregistrer', primary: true, onClick: (f) => {
          if (a.tid && R.norm(f.name.value) !== R.norm(a.name)) a.tid = undefined; // autre armure : plus celle de la tenue
          Object.assign(a, { name: f.name.value.trim(), rating: num(f.rating.value), banes: readBanes(f), vs: Object.fromEntries(R.DMG_TYPES.map(([t]) => [t, num(f[`vs_${t}`].value)]).filter(([, n]) => n)) });
          if (f.dest?.value && a.name && giveTo(c, f.dest.value, { name: a.name, qty: 1, weight: k === 'armor' ? 2 : 1, notes: '', gear: { kind: k, data: { ...a } } })) Object.assign(a, R.emptyArmor());
          commit();
        } }],
      onOpen: (f) => { f.lib.onchange = () => { const x = L.ARMORS[f.lib.value]; if (!x) return; f.name.value = x.name; f.rating.value = x.rating; setBanes(f, x.banes); R.DMG_TYPES.forEach(([t]) => { f[`vs_${t}`].value = x.vs?.[t] || ''; }); }; },
    });
  },
  freeRoll(el) { freeRoll(el.dataset.e); },

  // ----- Magie -----
  editSpell(el) { editSpell(+el.dataset.i, 'spells'); },
  editTrick(el) { editSpell(+el.dataset.i, 'tricks'); },
  prepSpell(el) { const s = C().spells[+el.dataset.i]; s.prepared = !s.prepared; commit(); },
  castTrick(el) {
    const c = C(); const t = c.tricks[+el.dataset.i];
    if (c.wp.cur < 1) return toast('Plus de points de volonté');
    c.wp.cur -= 1; commit(); toast(`${t.name} : −1 PVol`);
  },
  castSpell(el) {
    const c = C(); const sp = c.spells[+el.dataset.i];
    const school = c.skills.find((s) => s.id === sp.school) || c.skills.find((s) => s.kind === 'magie' && s.trained);
    if (!school) return toast('Aucune école de magie entraînée pour lancer ce sort');
    const levels = sp.power !== false ? [1, 2, 3] : [1];
    openDialog({
      title: sp.name,
      body: `${sp.desc ? `<p class="small">${esc(sp.desc)}</p>` : ''}
        <p class="small muted">Jet de ${esc(school.name)} (${school.value}) · PVol : ${c.wp.cur}</p>
        <div class="power">${levels.map((n) => `<button type="button" class="btn ${n * 2 > c.wp.cur ? 'ghost' : ''}" data-p="${n}" ${n * 2 > c.wp.cur ? 'disabled' : ''}>${sp.power !== false ? `Puissance ${n}<small>${n * 2} PVol</small>` : `Lancer<small>2 PVol</small>`}</button>`).join('')}</div>`,
      actions: [cancel],
      onOpen: (f) => f.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => {
        const n = +b.dataset.p;
        c.wp.cur -= n * 2; commit(false);
        openRoll({ title: `${sp.name}${sp.power !== false ? ` (puissance ${n})` : ''}`, target: school.value, attr: school.attr, skill: school, note: `${n * 2} PVol dépensés` });
      }; }),
    });
  },

  // ----- Sac -----
  money(el) { const c = C(); const k = el.dataset.k; c.money[k] = Math.max(0, (+c.money[k] || 0) + +el.dataset.d); commit(); },
  pay() { moneyDialog(-1); },
  earn() { moneyDialog(1); },
  toggleBackpack() { const c = C(); c.backpack = !c.backpack; commit(); },
  outfitEdit(el) { const c = C(); editOutfit(c, outfitOf(c, el.dataset.id)); },
  outfitWear(el) { const c = C(); const o = outfitOf(c, el.dataset.id); if (o) wearOutfit(c, o); },
  editItem(el) { editItem(+el.dataset.i); },
  unload() { unloadDialog(); },
  wishEdit(el) { wishDialog(+el.dataset.i); },
  wishSend(el) { wishSend(+el.dataset.i); },
  reqNew() { reqNewDialog(); },
  reqOpen(el) { const r = (G().requests || []).find((x) => x.id === el.dataset.id); if (r) reqDialog(r); },
  reqBuy(el) { const r = (G().requests || []).find((x) => x.id === el.dataset.id); if (r) reqBuyDialog(r); },
  reqMove(el) {
    const dem = reqOpenSorted(G().requests || []).filter((x) => x.status === 'demande').map((x) => x.id);
    const i = dem.indexOf(el.dataset.id); const j = i + +el.dataset.d;
    if (i < 0 || j < 0 || j >= dem.length) return;
    [dem[i], dem[j]] = [dem[j], dem[i]];
    gApply({ t: 'r:rank', order: dem });
  },
  reqUnrank() { gApply({ t: 'r:rank', order: null }); },
  reqVote(el) {
    const r = (G().requests || []).find((x) => x.id === el.dataset.id); if (!r) return;
    const v = +el.dataset.v; const key = voterKey();
    gApply({ t: 'r:vote', id: r.id, key, v: r.votes?.[key]?.v === v ? 0 : v, name: voterName() });
  },

  // ----- Progrès -----
  advice() { adviceDialog(); },
  paths() { pathsDialog(); },
  // Mode Progression : ☆ objectif d'amélioration (le conseil le met en avant)
  goalSkill(el) {
    const s = C().skills.find((x) => x.id === el.dataset.id);
    if (!s || !isProg() || ui.guest) return;
    s.goal = !s.goal; commit();
    toast(s.goal ? `☆ ${s.name} : objectif, le conseil la mettra en avant` : `${s.name} n’est plus un objectif`);
  },
  endSession() {
    const c = C();
    openDialog({
      title: 'Fin de séance',
      // Personnage prêté : le joueur absent n'a pas participé ; c'est lui qui placera les coches
      body: `<p class="small muted">${ui.guest ? `Réponds pour <b>${esc(c.name)}</b> : chaque « oui » donne une coche que <b>son joueur</b> placera (et il fera les jets d’amélioration).` : 'Chaque « oui » te donne une coche à placer sur la compétence de ton choix (une seule coche par compétence).'}</p>
        <div class="checks one">${R.SESSION_QUESTIONS.map((q, i) => (i === 0 && ui.guest ? `<label class="check disabled"><input type="checkbox" name="q0" disabled><span>${q} <small class="muted">(non : son joueur était absent)</small></span></label>` : F.check(`q${i}`, q, i === 0))).join('')}${c.weakness ? F.check('qw', R.WEAKNESS_OVERCOME, false) : ''}</div>`,
      actions: [cancel, { label: 'Valider', primary: true, onClick: (f) => {
        const overcome = !!f.qw?.checked;
        const n = R.SESSION_QUESTIONS.filter((_, i) => f[`q${i}`].checked && !(i === 0 && ui.guest) && !(i === 4 && overcome)).length + (overcome ? 2 : 0);
        if (!n) return;
        if (overcome) { c.notes = `${c.notes ? `${c.notes}\n` : ''}Faiblesse surmontée (${fmtDate(Date.now())}) : ${c.weakness}`; c.weakness = ''; }
        c.pendingMarks = (+c.pendingMarks || 0) + n;
        c.marksDay = TR.todayKey(); // les coches de fin de séance appartiennent à cette séance
        logEntry(c, `Fin de séance : ${n} coche${n > 1 ? 's' : ''} à placer`, { type: 'marks', n });
        hold(TR.note(c, 'session', { ans: R.SESSION_QUESTIONS.map((_, i) => !!f[`q${i}`].checked && !(i === 0 && ui.guest) && !(i === 4 && overcome)), overcome }));
        if (ui.guest) { commit(); toast(`${n} coche${n > 1 ? 's' : ''} pour ${c.name} : son joueur les placera`); return; }
        ui.tab = 'prog';
        commit();
        setTimeout(() => adviceDialog());
      } }],
    });
  },
  // Mode libre : corriger le nombre de coches à placer
  marksAdjust(el) {
    if (!isFree() || ui.guest) return;
    const c = C(); const d = +el.dataset.d;
    const n = Math.max(0, (+c.pendingMarks || 0) + d);
    if (n === (+c.pendingMarks || 0)) return;
    c.pendingMarks = n;
    logEntry(c, `Correction : ${d > 0 ? '+1' : '−1'} coche à placer (${n} en réserve)`);
    commit();
  },
  advanceRolls() {
    if (ui.guest) { toast('C’est son joueur qui fera les jets d’amélioration'); return; }
    const c = C();
    const marked = c.skills.filter((s) => s.mark);
    if (!marked.length) return;
    // Avec tes dés : un D20 par compétence cochée, tu indiques celles qui ont dépassé leur niveau
    if (realDice() && !A.advanceRolls.manual) {
      openDialog({
        title: 'Jets d’amélioration',
        body: `<p class="small">Lance un <b>D20</b> par compétence : plus haut que son niveau, elle gagne +1 (18 au plus). Coche celles qui ont réussi.</p>
          <div class="checks one">${marked.map((s) => F.check(`up_${s.id}`, `${esc(s.name)} <small>niveau ${s.value} : il faut ${s.value + 1} ou plus</small>`, false)).join('')}</div>`,
        actions: [cancel, { label: 'Valider', primary: true, onClick: (f) => { const ups = new Set(marked.filter((s) => f[`up_${s.id}`].checked).map((s) => s.id)); setTimeout(() => { A.advanceRolls.manual = ups; try { A.advanceRolls(); } finally { A.advanceRolls.manual = null; } }); } }],
      });
      return;
    }
    const manualUps = A.advanceRolls.manual;
    const prev = marked.map((s) => ({ id: s.id, value: s.value, mark: s.mark }));
    // Prérequis de capacités héroïques que les +1 vont remplir (calculés avant de changer les niveaux)
    const willUp = (s, roll) => (manualUps ? manualUps.has(s.id) : roll > s.value) && s.value < 18;
    const opened = new Map();
    const results = marked.map((s) => {
      const roll = manualUps ? null : R.d(20);
      const up = willUp(s, roll);
      if (up) R.heroicUnlockedBy(c, s, s.value + 1).forEach((h) => opened.set(h.name, s.name));
      const before = s.value; const day = s.markDay || c.marksDay || TR.todayKey();
      if (up) s.value += 1;
      s.mark = false; delete s.markDay;
      return { s, roll, up, before, day };
    });
    const ups = results.filter((r) => r.up);
    const byDay = {}; for (const r of ups) byDay[r.day] = (byDay[r.day] || 0) + 1;
    hold(TR.note(c, 'advance', { ups: ups.length, byDay }));
    const use = c.sessionUse || {}; c.sessionUse = {}; // nouvelle séance : les jets repartent de zéro
    logEntry(c, `Amélioration : ${ups.length ? ups.map((r) => `${r.s.name} ${r.before}→${r.s.value}`).join(', ') : 'aucune compétence améliorée'}`, { type: 'advance', prev, use });
    commit();
    const reached = ups.filter((r) => r.s.value >= 18);
    // Dés 3D : les jets partent un par un, chacun depuis sa ligne ; dès qu'un dé s'arrête, il se pose dans le tableau et la ligne donne son résultat
    const three = !manualUps && D3.enabled();
    const die = (r) => dieEl(20, r.roll, `small ${r.roll === 1 ? 'dragon' : r.roll === 20 ? 'demon' : ''}`);
    const gain = (r) => (r.up ? `${r.before} → ${r.s.value}` : `${r.before}`);
    openDialog({
      title: 'Jets d’amélioration',
      body: `<div class="adv-list">${results.map((r) => (three
        ? `<div class="adv wait"><span>${esc(r.s.name)}</span>${dieEl(20, '?', 'small')}<b>${r.before}</b></div>`
        : `<div class="adv ${r.up ? 'up' : ''}"><span>${esc(r.s.name)}</span>${r.roll === null ? '<span class="small muted">tes dés</span>' : die(r)}<b>${gain(r)}</b></div>`)).join('')}</div>
        <div class="adv-sum" ${three ? 'hidden' : ''}><p class="small center">${ups.length} compétence${ups.length > 1 ? 's' : ''} améliorée${ups.length > 1 ? 's' : ''} sur ${results.length}.</p>
        ${reached.length ? `<p class="small center"><b>${reached.map((r) => esc(r.s.name)).join(', ')}</b> atteint 18 : tu gagnes immédiatement une nouvelle capacité héroïque !</p>` : ''}
        ${opened.size ? `<p class="small center">Prérequis désormais remplis : ${[...opened].map(([h, sk]) => `<b>${esc(h)}</b> <small class="muted">(${esc(sk)})</small>`).join(', ')}.</p>` : ''}</div>`,
      onOpen: three ? (f) => advanceInTurn(f, results, die, gain) : (f) => levelUpAll(f, results),
      actions: [
        ...(reached.length ? [{ label: 'Choisir la capacité', cls: 'gold', onClick: () => { ui.mode = 'prog'; render(); setTimeout(() => editAbility(-1)); } }] : []),
        { label: 'Terminer', primary: true, onClick: () => { ui.mode = 'normal'; render(); } },
      ],
    });
  },
  // Potions et remèdes (onglet Combat) : boire, enduire l'arme, utiliser
  consume(el) {
    // l'objet par sa place dans le sac (certains objets n'ont pas d'identifiant : on leur en donne un pour l'annulation)
    const c = C(); const it = c.items[+el.dataset.i]; if (!it) return;
    const kind = consumeKind(it); if (!kind) return;
    it.id ||= R.uid();
    const snap = { type: 'consume', item: JSON.parse(JSON.stringify(it)), at: c.items.indexOf(it), hp: null, death: null };
    const name = it.name.replace(/\s*\((?:dose|\d+)\)\s*$/i, '');
    const lib = L.GEAR.find((g) => g.name === it.name);
    if (kind === 'heal') {
      const expr = healExpr(it);
      const apply = (total, res) => {
        snap.hp = c.hp.cur; snap.death = { ...c.death };
        const before = c.hp.cur; c.hp.cur = Math.min(R.maxHP(c), c.hp.cur + total);
        if (c.hp.cur > 0) c.death = { succ: 0, fail: 0 };
        useDose(c, it);
        hold(TR.note(c, 'potion'));
        logEntry(c, `${name} : +${c.hp.cur - before} PV${c.hp.cur - before < total ? ` (${total} tirés, PV au maximum)` : ''}`, snap);
        commit();
        const msg = `+${c.hp.cur - before} PV · ${c.hp.cur}/${R.maxHP(c)} PV`;
        if (res) healRoll(`🧪 ${name}`, [{ label: 'PV', res }], msg); else toast(`🧪 ${name} : ${msg}`);
      };
      if (realDice()) {
        openDialog({ title: `🧪 ${name}`, body: `<p>Lance <b>${esc(expr)}</b> : combien de PV ?</p>${F.num('v', 'PV récupérés', '', 'full', 'autofocus inputmode="numeric"')}`,
          actions: [cancel, { label: 'Boire', primary: true, onClick: (f) => { const v = num(f.v.value); if (!v) { toast('Indique le résultat de tes dés'); return false; } setTimeout(() => apply(v)); } }] });
      } else { const res = R.rollExpr(expr); apply(res.total, res); }
      return;
    }
    useDose(c, it);
    if (kind === 'drink') hold(TR.note(c, 'potion'));
    logEntry(c, `${{ drink: 'Potion bue', poison: 'Arme enduite', remede: 'Utilisé', bandage: 'Bandage utilisé' }[kind]} : ${name}`, snap);
    commit();
    const tip = kind === 'poison' ? `☠️ ${name} sur ton arme : au prochain coup qui touche, la cible fait un jet de CON contre la puissance du poison.`
      : kind === 'bandage' ? '🩹 Bandage utilisé : pas de désavantage à ce jet de Soins pour sauver une vie.'
      : kind === 'drink' ? `🧪 ${name} bue${it.notes ? ` : ${it.notes}` : ''}`
      : `🌿 ${name}${lib?.desc ? ` : ${lib.desc}` : ''}`;
    toast(tip);
  },
  undo() {
    const c = C(); const e = c.log.find((x) => x.undo && !x.undone);
    if (!e) return;
    const u = e.undo;
    if (u.type === 'advance') {
      for (const p of u.prev) { const s = c.skills.find((x) => x.id === p.id); if (s) { s.value = p.value; s.mark = p.mark; } }
      if (u.use) c.sessionUse = u.use;
    }
    if (u.type === 'marks') {
      const left = Math.min(u.n, c.pendingMarks);
      c.pendingMarks -= left;
      // Coches déjà placées : on les retire aussi
      let rest = u.n - left;
      for (const s of c.skills) { if (rest <= 0) break; if (s.mark === 'seance') { s.mark = false; rest--; } }
    }
    if (u.type === 'consume') {
      // potion bue, poison, bandage… : l'objet revient tel qu'il était, et les PV aussi
      const i = c.items.findIndex((x) => x.id === u.item.id);
      if (i >= 0) c.items[i] = u.item; else c.items.splice(Math.min(u.at, c.items.length), 0, u.item);
      if (u.hp != null) { c.hp.cur = u.hp; c.death = u.death; }
    }
    if (u.type === 'ability') {
      c.abilities = c.abilities.filter((a) => a.id !== u.id);
      if (u.pool) { c[u.pool].bonus = (+c[u.pool].bonus || 0) - 2; c[u.pool].cur = Math.min(c[u.pool].cur, u.pool === 'hp' ? R.maxHP(c) : R.maxWP(c)); }
    }
    e.undone = true;
    commit();
    toast(`Annulé : ${e.label}`);
  },
};

function moneyDialog(sign) {
  const c = C();
  openDialog({
    title: sign < 0 ? 'Payer' : 'Recevoir',
    body: `<div class="fields three">${F.num('or', 'Or', '', '', 'autofocus')}${F.num('argent', 'Argent', '')}${F.num('cuivre', 'Cuivre', '')}</div>
      ${sign < 0 ? '<p class="small muted">La monnaie est rendue automatiquement si besoin.</p>' : ''}`,
    actions: [cancel, { label: sign < 0 ? 'Payer' : 'Ajouter', primary: true, onClick: (f) => {
      const amount = num(f.or.value) * 100 + num(f.argent.value) * 10 + num(f.cuivre.value);
      if (!amount) return;
      if (sign > 0) {
        c.money.or = (+c.money.or || 0) + num(f.or.value); c.money.argent = (+c.money.argent || 0) + num(f.argent.value); c.money.cuivre = (+c.money.cuivre || 0) + num(f.cuivre.value);
      } else {
        const total = totalCopper(c.money);
        if (amount > total) { toast(`Il te manque ${fmtMoney(amount - total)}`); return false; }
        let rest = total - amount;
        // Garde autant que possible les pièces d'or et d'argent qu'on avait
        const or = Math.min(+c.money.or || 0, Math.floor(rest / 100)); rest -= or * 100;
        const argent = Math.floor(rest / 10); rest -= argent * 10;
        c.money = { or, argent, cuivre: rest };
      }
      commit();
      toast(`${sign < 0 ? 'Payé' : 'Reçu'} : ${fmtMoney(amount)}`);
    } }],
  });
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ================= Fiche à imprimer =================
// La feuille officielle remplie, en aperçu plein écran ; « Imprimer » ouvre la fenêtre du navigateur (Enregistrer en PDF).
function printSheet(c) {
  if (!c || c.stub) return;
  document.getElementById('printSheet')?.remove();
  const opts = { player: ui.guest ? '' : cloud.user()?.displayName || '' };
  const box = document.createElement('div');
  box.id = 'printSheet';
  box.innerHTML = `<div class="ps-bar">
      <button class="btn small" data-ps="print">${icon('print')} Imprimer / PDF</button>
      <label class="ps-opt">Joueur <input data-ps="player" value="${esc(opts.player)}" placeholder="Ton nom"></label>
      <button class="btn small ghost-dark" data-ps="close">Fermer</button>
    </div>
    <div class="ps-page"></div>`;
  document.body.append(box);
  document.body.classList.add('ps-open');
  const page = box.querySelector('.ps-page');
  const draw = () => { page.innerHTML = sheetHTML(c, opts); fitSheet(page); };
  draw();
  // Le texte se mesure avec les bonnes polices : on recalcule une fois qu'elles sont chargées
  document.fonts?.ready.then(draw);
  const close = () => { box.remove(); document.body.classList.remove('ps-open'); };
  box.querySelector('[data-ps=close]').onclick = close;
  box.querySelector('[data-ps=player]').oninput = (e) => { opts.player = e.target.value; draw(); };
  box.querySelector('[data-ps=print]').onclick = async () => {
    const img = page.querySelector('.ps-bg');
    if (img && !img.complete) await new Promise((r) => { img.onload = img.onerror = r; });
    await document.fonts?.ready;
    const title = document.title; document.title = `${c.name || 'Personnage'} - Dragonbane`; // nom proposé pour le PDF
    window.print();
    document.title = title;
  };
}

// ================= Événements =================
// Liste de courses : glisser une ligne par sa poignée pour la classer (souris et tactile)
$app.addEventListener('pointerdown', (e) => {
  const handle = e.target.closest('.wish-handle'); if (!handle || e.button > 0) return;
  const row = handle.closest('.wish-row'); const list = row?.parentElement; if (!list) return;
  e.preventDefault();
  const from = +row.dataset.i;
  row.classList.add('dragging');
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    const y = ev.clientY;
    row.style.transform = '';
    // Place la ligne avant la première ligne dont le milieu est sous le doigt
    const others = [...list.querySelectorAll('.wish-row')].filter((x) => x !== row);
    const next = others.find((x) => { const b = x.getBoundingClientRect(); return y < b.top + b.height / 2; });
    if (next) { if (row.nextElementSibling !== next) list.insertBefore(row, next); } else if (list.lastElementChild !== row) list.appendChild(row);
    const b = row.getBoundingClientRect(); row.style.transform = `translateY(${Math.round(y - (b.top + b.height / 2))}px)`;
    // Défilement de la page quand on approche du bord
    if (y < 60) window.scrollBy(0, -12); else if (y > window.innerHeight - 60) window.scrollBy(0, 12);
  };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
    row.classList.remove('dragging'); row.style.transform = '';
    if (!row.isConnected) return; // la page a été redessinée pendant le geste
    const order = [...list.querySelectorAll('.wish-row')].map((x) => +x.dataset.i);
    const c = C(); if (order.every((v, k) => v === k) || order.length !== c.wish.length) return;
    c.wish = order.map((k) => c.wish[k]);
    commit(); toast(`« ${c.wish[order.indexOf(from)].name} » en n° ${order.indexOf(from) + 1}`);
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
});
$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.type === 'checkbox') return; // géré par « change »
  e.stopPropagation();
  A[el.dataset.act]?.(el, e);
});

// Champs liés : enregistrement à la frappe, rafraîchissement à la validation
$app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'libSearch') { ui.libSearch = el.value; filterLib(); return; }
  if (el.id === 'jSearch') { ui.jSearch = el.value; filterJournal(); return; }
  if (el.dataset.jf || el.dataset.jt) {
    if (jShared() && !jBase.has(jKey(el))) { const v = jRemote(el); if (v !== null) jBase.set(jKey(el), v); } // valeur de départ (si le début de saisie n'a pas été vu)
    jSave(el, false); if (jShared()) presSet(jKey(el)); return;
  }
  if (el.dataset.mjn && group.shared) { const [k, id] = el.dataset.mjn.split('|'); store.setMjNote(group.shared.id, k, id, el.value); return; }
  if (!el.dataset.bind) return;
  setPath(C(), el.dataset.bind, el.hasAttribute('data-num') ? num(el.value) : el.value);
  commit(false);
});
$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.type === 'checkbox' && el.dataset.act) { A[el.dataset.act]?.(el); return; }
  if (el.dataset.jf || el.dataset.jt) { jSave(el, true); return; }
  if (el.dataset.gharness) {
    gApply({ t: 'harness', id: el.dataset.gharness, to: el.value });
    return;
  }
  const c = C();
  if (el.hasAttribute('data-ident')) {
    c[el.name] = el.value;
    if (el.name === 'profession' && el.value === 'mage' && !c.school) c.school = 'elementalisme';
    commit();
    return;
  }
  if (!el.dataset.bind) return;
  setPath(c, el.dataset.bind, el.hasAttribute('data-num') ? num(el.value) : el.value);
  if (el.dataset.bind.startsWith('money.')) setPath(c, el.dataset.bind, Math.max(0, num(el.value)));
  if (el.dataset.bind === 'hp.bonus') c.hp.cur = Math.min(c.hp.cur, R.maxHP(c));
  if (el.dataset.bind === 'wp.bonus') c.wp.cur = Math.min(c.wp.cur, R.maxWP(c));
  commit(el.hasAttribute('data-rerender') || el.hasAttribute('data-num'));
});
$app.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset.form === 'jNpc') {
    e.preventDefault();
    const name = form.n.value.trim(); if (!name) return;
    const known = J().npcs.find((x) => R.norm(x.name) === R.norm(name));
    const ok = known ? jApply({ t: 'j:npcLink', sid: ui.jSession, nid: known.id })
      : jApply({ t: 'j:npcAdd', sid: ui.jSession, npc: { id: R.uid(), name, role: '', place: '', attitude: 'inconnu', notes: '' } });
    if (ok) toast(known ? `${known.name} ajouté à la session` : `Nouveau PNJ : ${name} — touche son nom pour compléter sa fiche`);
    setTimeout(() => document.querySelector('form[data-form="jNpc"] input')?.focus());
    return;
  }
  if (form.dataset.form === 'jPlace') {
    e.preventDefault();
    const name = form.n.value.trim(); if (!name) return;
    const known = J().lieux.find((x) => R.norm(x.name) === R.norm(name));
    const ok = known ? jApply({ t: 'j:placeLink', sid: ui.jSession, pid: known.id })
      : jApply({ t: 'j:placeAdd', sid: ui.jSession, place: { id: R.uid(), name, kind: 'autre', where: '', notes: '', npcIds: [] } });
    if (ok) toast(known ? `${known.name} ajouté à la session` : `Nouveau lieu : ${name} — touche son nom pour compléter sa fiche`);
    setTimeout(() => document.querySelector('form[data-form="jPlace"] input')?.focus());
    return;
  }
  if (form.dataset.form === 'jTodo') {
    e.preventDefault();
    const t = form.t.value.trim(); if (!t) return;
    jApply({ t: 'j:todoAdd', sid: ui.jSession, todo: { id: R.uid(), t, done: false } });
    setTimeout(() => document.querySelector('form[data-form="jTodo"] input')?.focus());
    return;
  }
  if (form.dataset.form === 'gItem') {
    e.preventDefault();
    const raw = form.item.value.trim();
    if (!raw) return;
    // « Rations ×4 » ou « Rations x4 » : quantité
    const m = raw.match(/^(.*?)\s*[×x]\s*(\d+)$/i);
    gApply({ t: 'itemAdd', k: form.dataset.k, item: { id: R.uid(), name: m ? m[1] : raw, qty: m ? +m[2] : 1, weight: /ration/i.test(raw) ? 0.25 : 1, notes: '' } });
    document.querySelector(`[data-form=gItem][data-k="${form.dataset.k}"] input`)?.focus();
    return;
  }
  if (form.dataset.form !== 'quickItem') return;
  e.preventDefault();
  const name = form.item.value.trim();
  if (!name) return;
  C().items.push({ name, qty: 1, weight: 1, notes: '', worn: false });
  commit();
  document.querySelector('[data-form=quickItem] input')?.focus();
});

// MJ sans personnage reconnu alors que la première page est affichée : on bascule sur l'onglet MJ
// Groupe retrouvé dans le compte (autre appareil, réinstallation) : plus besoin de ressaisir le code
store.onMyGroup((ref) => {
  const added = group.restore(ref);
  if (!group.shared) {
    const c = store.current();
    const target = c?.groupId && group.list.some((r) => r.id === c.groupId) ? c.groupId
      : !c ? group.list.find((r) => r.role === 'mj')?.id : null;
    if (target) { group.switchTo(target); if (!c) setMjActive(true); if (!dlg.open) render(); return; }
  }
  if (added && !dlg.open) render();
});
function welcomeToMJ() {
  if (!$app.querySelector('.welcome') || !C()?.stub) return false;
  if (dlg.open && dlg.querySelector('h2')?.textContent === 'Nouveau personnage') dlg.close();
  if (dlg.open) return false;
  ui.tab = 'mj'; render(); return true;
}
store.onStatus((st, info) => {
  const btn = document.getElementById('syncBtn');
  if (btn) { btn.className = `icon-btn sync-${st.state}`; btn.title = st.message; }
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  // MJ sans personnage : tant que le compte n'est pas reconnu, la première page s'affiche ; on redessine dès qu'il l'est
  if (welcomeToMJ()) { group.refresh(); mjSync(); return; }
  if (info?.reloaded && !typing && !dlg.open) { render(); setTimeout(remindMarks, 300); }
  group.refresh();
  mjSync();
});
// Groupe partagé : un autre joueur a modifié quelque chose
group.onChange(() => {
  mjSync(); // un MJ vient d'être désigné : envoyer mes fiches sans attendre
  if (deliverPurchases() && ui.tab === 'sac' && !dlg.open) setTimeout(render);
  setTimeout(remindShop, 1500);
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (welcomeToMJ()) return;
  presWatch();
  if (!['groupe', 'journal', 'mj'].includes(ui.tab) || !C()) return;
  if (typing) { if (ui.tab === 'journal' && jKey(document.activeElement)) liveJournalUpdate(); else renderLater = true; return; }
  if (dlg.open || document.querySelector('.sketch.full')) { renderLater = true; return; }
  render();
});
// Début de saisie dans un champ du journal partagé : valeur de départ (protection) et présence
$app.addEventListener('focusin', (e) => {
  const k = jKey(e.target); if (!k || !jShared()) return;
  const v = jRemote(e.target); if (v !== null && !jTimers.has(e.target)) jBase.set(k, v);
  presSet(k, true);
});
$app.addEventListener('focusout', (e) => {
  const k = jKey(e.target);
  if (k && jShared()) { presClear(); if (!jTimers.has(e.target)) jBase.delete(k); }
  renderWhenIdle();
});
dlg.addEventListener('close', () => { if (renderLater) renderWhenIdle(); });

// Passage à la v60 (une seule fois) : les personnages encore sans groupe étaient joués dans le groupe affiché
if (!localStorage.getItem('dragonbane.v60link')) {
  localStorage.setItem('dragonbane.v60link', '1');
  const gid = group.shared?.id;
  if (gid && group.list.find((r) => r.id === gid)?.role !== 'mj') store.list().forEach((c) => { if (!c.groupId) { c.groupId = gid; store.save(); } });
}
// Conseil d'amélioration : où placer les coches de fin de séance (chance de réussite × intérêt de la compétence)
const pct = (p) => `${Math.round(p * 100)} %`;
function adviceDialog() {
  const c = C(); const n = +c.pendingMarks || 0;
  if (!n || ui.guest) return;
  const a = R.advanceAdvice(c, n);
  if (!a.picks.length) { toast('Aucune compétence à cocher : elles sont toutes cochées ou au maximum'); return; }
  // Sélection modifiable : les conseillées sont cochées au départ ; toucher une ligne la coche ou la décoche
  const sel = new Set(a.picks.map((x) => x.s.id));
  const byId = Object.fromEntries(a.list.map((x) => [x.s.id, x]));
  const others = a.list.slice(a.picks.length, a.picks.length + 5);
  const rest = a.list.slice(a.picks.length + 5);
  const row = (x) => `<button type="button" class="advice" data-sel="${x.s.id}" aria-pressed="false"><span class="an"><span class="ak"></span><b>${esc(x.s.name)}</b> <small>${x.s.value}</small></span><span class="ap">${pct(x.p)}</span><small class="ar">${x.reasons.length ? esc(x.reasons.join(' · ')) : 'facile à monter'}</small></button>`;
  const alreadyP = a.already.reduce((t, s) => t + R.advanceChance(s.value), 0);
  const fmt1 = (v) => v.toLocaleString('fr', { maximumFractionDigits: 1 });
  const update = (form) => {
    form.querySelectorAll('[data-sel]').forEach((b) => { const on = sel.has(b.dataset.sel); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.classList.toggle('full', !on && sel.size >= n && n > 1); });
    const exp = alreadyP + [...sel].reduce((t, id) => t + byId[id].p, 0); const tot = sel.size + a.already.length;
    form.querySelector('.advice-count').innerHTML = `<b>${sel.size}</b> / ${n} coche${n > 1 ? 's' : ''} choisie${sel.size > 1 ? 's' : ''}${sel.size < n ? ` <small class="muted">(${n - sel.size} restera${n - sel.size > 1 ? 'ont' : ''} en réserve)</small>` : ''} · en moyenne <b>${fmt1(exp)}</b> compétence${exp >= 2 ? 's' : ''} améliorée${exp >= 2 ? 's' : ''} sur ${tot}`;
    const ok = form.parentElement.querySelector('.dlg-actions button[type=submit]');
    if (ok) { ok.disabled = !sel.size; ok.innerHTML = `${icon('star')} ${sel.size ? `Placer ${sel.size === a.picks.length && a.picks.every((x) => sel.has(x.s.id)) ? 'le conseil' : `${sel.size} coche${sel.size > 1 ? 's' : ''}`}` : 'Rien de choisi'}`; }
  };
  openDialog({
    cls: 'advice-dlg',
    title: `✦ ${n} coche${n > 1 ? 's' : ''} à placer — conseil`,
    body: `<p class="small">Priorités : <b>${esc(pathsLine(c))}</b></p>
      ${a.already.length ? `<p class="small muted">Déjà cochée${a.already.length > 1 ? 's' : ''} : ${a.already.map((s) => `<b>${esc(s.name)}</b>`).join(', ')}.</p>` : ''}
      <p class="small muted">Touche une compétence pour la choisir ou l’enlever.</p>
      <p class="small muted advice-sub">Conseillées</p>
      <div class="advice-list">${a.picks.map((x) => row(x)).join('')}</div>
      ${others.length ? `<p class="small muted advice-sub">Autres bonnes options</p><div class="advice-list">${others.map((x) => row(x)).join('')}</div>` : ''}
      ${rest.length ? `<details class="advice-more"><summary class="small">Toutes les autres compétences (${rest.length})</summary><div class="advice-list">${rest.map((x) => row(x)).join('')}</div></details>` : ''}
      <p class="small center advice-count"></p>
      `,
    onOpen: (form) => {
      update(form);
      form.onclick = (e) => {
        const b = e.target.closest('[data-sel]'); if (!b) return;
        const id = b.dataset.sel;
        if (sel.has(id)) sel.delete(id);
        else if (sel.size < n) sel.add(id);
        else if (n === 1) { sel.clear(); sel.add(id); } // une seule coche : on remplace
        else { toast(`Déjà ${n} compétences choisies : enlève-en une d’abord`); return; }
        update(form);
      };
    },
    actions: [{ label: 'Fermer', cls: 'ghost', onClick: () => { ui.mode = 'prog'; ui.tab = 'fiche'; render(); toast( /* placer les coches à la main : dans la Fiche, en mode Progression */`${n} coche${n > 1 ? 's' : ''} à placer : touche les compétences, ou rouvre le conseil`); } },
      { label: 'Priorités', cls: 'ghost', onClick: () => { setTimeout(() => pathsDialog(adviceDialog)); } }, 'spacer',
      { label: `${icon('star')} Placer le conseil`, primary: true, onClick: () => {
        if (!sel.size) return false;
        const chosen = a.list.filter((x) => sel.has(x.s.id));
        for (const x of chosen) { if (c.pendingMarks <= 0) break; x.s.mark = 'seance'; x.s.markDay = c.marksDay || TR.todayKey(); c.pendingMarks--; }
        ui.tab = 'prog'; // reste sur Progrès : le bouton « Jets d'amélioration » est là
        commit();
        toast(`✦ ${chosen.map((x) => x.s.name).join(', ')}${c.pendingMarks ? ` · ${c.pendingMarks} coche${c.pendingMarks > 1 ? 's' : ''} en réserve` : ''} : lance les jets d’amélioration`);
      } }],
  });
}

// Voies d'évolution classées, en une ligne (« ⚔️ Combat › 🌲 Exploration »)
const pathsLine = (c) => (Array.isArray(c.paths) ? R.rankedPaths(c).map((k) => `${R.PATH[k].icon} ${R.PATH[k].name}`).join(' › ') || 'aucune voie' : '🧰 Métier (par défaut)');
// Classement des voies : ▲ ▼ pour réordonner ; ce qui est sous « laisser de côté » ne compte plus pour le conseil
function pathsDialog(after = null) {
  const c = C();
  if (ui.guest || ui.mjView) return;
  const all = R.pathsFor(c).map((p) => p.key);
  const kept = R.rankedPaths(c).filter((k) => all.includes(k));
  const order = [...kept, '|', ...all.filter((k) => !kept.includes(k))];
  const fmt = (n) => `+${n.toLocaleString('fr')}`;
  const draw = (box) => {
    const sep = order.indexOf('|');
    box.innerHTML = order.map((k, i) => {
      if (k === '|') return `<div class="path-sep"><span>laisser de côté</span><span class="pmv"><button type="button" data-mv="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Monter la limite">▲</button><button type="button" data-mv="1" data-i="${i}" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Descendre la limite">▼</button></span></div>`;
      const p = R.PATH[k]; const on = i < sep;
      return `<div class="path ${on ? '' : 'off'}"><span class="prk">${on ? `${i + 1}.` : ''}</span><span class="pn">${p.icon} <b>${esc(p.name)}</b><small>${esc(p.desc)}</small></span><span class="pb">${on ? fmt(R.PATH_BONUS[Math.min(i, R.PATH_BONUS.length - 1)]) : '0'}</span>
        <span class="pmv"><button type="button" data-mv="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Monter ${esc(p.name)}">▲</button><button type="button" data-mv="1" data-i="${i}" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Descendre ${esc(p.name)}">▼</button></span></div>`;
    }).join('');
  };
  const done = () => { commit(); if (after) setTimeout(after); };
  openDialog({
    title: `Priorités de ${c.name || 'ton personnage'}`,
    body: `<p class="small muted">Classe les voies que ton personnage veut suivre : le conseil d’amélioration favorise les compétences de la 1re, puis de la 2e… Ce qui est sous « laisser de côté » ne compte plus. Une compétence présente dans plusieurs voies prend son meilleur rang.</p>
      <div class="paths"></div>
      <p class="small muted">Les ★ objectifs restent prioritaires, et une compétence facile à monter garde l’avantage : la voie n’est qu’un bonus.</p>`,
    onOpen: (form) => {
      const box = form.querySelector('.paths'); draw(box);
      box.onclick = (e) => {
        const b = e.target.closest('[data-mv]'); if (!b) return;
        const i = +b.dataset.i; const j = i + +b.dataset.mv;
        if (j < 0 || j >= order.length) return;
        [order[i], order[j]] = [order[j], order[i]]; draw(box);
      };
    },
    actions: [cancel, { label: 'Par défaut', cls: 'ghost', onClick: () => { delete c.paths; logEntry(c, 'Priorités d’évolution : métier (par défaut)'); done(); } }, 'spacer',
      { label: 'Valider', primary: true, onClick: () => { c.paths = order.slice(0, order.indexOf('|')); logEntry(c, `Priorités d’évolution : ${pathsLine(c)}`); done(); } }],
  });
}

// À l'ouverture : des coches à placer ou des jets d'amélioration à faire (par exemple après une séance jouée par un autre)
let marksReminded = false;
function remindMarks() {
  const c = store.current();
  if (marksReminded || !c || ui.guest || ui.mjView || C()?.stub || dlg.open) return;
  const pend = +c.pendingMarks || 0; const marked = c.skills.filter((s) => s.mark).length;
  if (!pend && !marked) return;
  marksReminded = true;
  const parts = [pend ? `<b>${pend}</b> coche${pend > 1 ? 's' : ''} de fin de séance à placer` : '', marked ? `<b>${marked}</b> compétence${marked > 1 ? 's' : ''} cochée${marked > 1 ? 's' : ''} : jets d’amélioration à faire` : ''].filter(Boolean);
  openDialog({
    title: 'Points à dépenser',
    body: `<p><b>${esc(c.name)}</b> a ${parts.join(' et ')}.</p><p class="small muted">${pend ? 'Place les coches en mode Progression (touche les compétences dans la Fiche), puis lance les jets.' : 'D20 supérieur au niveau de la compétence = +1.'}</p>`,
    actions: [{ label: 'Plus tard', cls: 'ghost', onClick: () => {} }, 'spacer',
      pend ? { label: `${icon('star')} Placer les coches`, primary: true, onClick: () => { ui.tab = 'prog'; setTimeout(() => { render(); adviceDialog(); }); } }
        : { label: `${icon('d20')} Jets d’amélioration`, primary: true, onClick: () => { setTimeout(() => A.advanceRolls()); } }],
  });
}
// Au lancement, le groupe affiché suit le personnage (sauf en mode MJ)
{
  const c = store.current();
  if (c && !ui.mjActive) {
    if (c.groupId && group.list.some((r) => r.id === c.groupId)) group.switchTo(c.groupId); else if (!c.groupId) group.deactivate();
  }
}
render();
setTimeout(remindMarks, 800);
setTimeout(() => { if (deliverPurchases()) render(); remindShop(); }, 2500);
store.sync();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Dés 3D : les bibliothèques se chargent en arrière-plan, pour que le premier lancer parte tout de suite
window.addEventListener('load', () => setTimeout(() => D3.preload().catch(() => {}), 1500));

// Pour le débogage dans la console
window.__db = { store, R, getPath, group, ui, render };
