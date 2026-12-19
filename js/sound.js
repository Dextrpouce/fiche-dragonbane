// Son des dés, synthétisé à la volée (Web Audio) : aucun fichier à télécharger, marche hors ligne.
// Un cliquetis par rebond pendant l'animation, puis un « clac » quand le dé s'arrête.
// Réglage : menu ⋮ › Son des dés (activé par défaut), mémorisé sur l'appareil.
const KEY = 'dragonbane.sound';
let ctx = null;
let noise = null;

export const soundOn = () => localStorage.getItem(KEY) !== 'off';
export const setSound = (on) => localStorage.setItem(KEY, on ? 'on' : 'off');

// À appeler pendant un geste de l'utilisateur (toucher « Lancer ») : les navigateurs mobiles l'exigent
function audio() {
  if (!soundOn()) return null;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!noise) {
      // Un dixième de seconde de bruit blanc, réutilisé pour chaque choc
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch { return null; }
}

// Un choc : bruit filtré très court (bois/os sur la table). freq = timbre, len = durée, vol = volume.
function knock(freq, len, vol, when = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const src = a.createBufferSource(); src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 3 + Math.random() * 3;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t, Math.random() * 0.05, len + 0.02);
}

// Rebond pendant que le dé roule (plusieurs dés = petits chocs décalés)
export function rattle(dice = 1) {
  for (let i = 0; i < Math.min(dice, 3); i++) {
    knock(1800 + Math.random() * 2200, 0.035 + Math.random() * 0.02, 0.18 + Math.random() * 0.1, i * (0.012 + Math.random() * 0.02));
  }
}

// Le dé s'immobilise : un choc plus grave et un petit dernier rebond
export function land(dice = 1) {
  knock(900 + Math.random() * 300, 0.09, 0.4);
  knock(2400 + Math.random() * 800, 0.04, 0.15, 0.05);
  if (dice > 1) knock(1100 + Math.random() * 400, 0.07, 0.25, 0.03);
}

// Prépare le son (geste de l'utilisateur) sans rien jouer
export const unlock = () => { audio(); };

// Dés 3D : un choc pendant le lancer (v = force du choc ; die = contre un autre dé, sinon contre la table)
export function hit(v, die) {
  const vol = Math.min(0.5, 0.04 + v / 40);
  if (die) knock(2600 + Math.random() * 1800, 0.03, vol * 0.8);
  else knock(900 + Math.random() * 900, 0.06, vol);
}

// Coup de poing sur la table (pour remettre à plat un dé cassé)
export function thump() {
  knock(130, 0.22, 0.7);
  knock(420, 0.08, 0.35, 0.01);
}

// « Level up » façon jeu vidéo (jet d'amélioration réussi) : arpège montant, note finale tenue ; max = la compétence atteint 18
function tone(freq, when, len, vol, type) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + len + 0.03);
}
export function levelUp(max = false) {
  const notes = max ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    const last = i === notes.length - 1, w = i * 0.075, len = last ? 0.5 : 0.13;
    tone(f, w, len, 0.16, 'triangle');
    tone(f * 2, w, len * 0.7, 0.025, 'square'); // un peu de grain 8 bits
  });
}

// Grondement : bruit filtré grave qui monte puis retombe (souffle de dragon, rumeur démoniaque)
function rumble(when, len, f0, f1, vol) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when;
  const src = a.createBufferSource(); src.buffer = noise; src.loop = true;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len * 0.4); f.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + len);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t); src.stop(t + len + 0.05);
}
// Dragon (1) : rugissement bref puis fanfare héroïque
export function dragon() {
  rumble(0, 0.7, 180, 900, 0.5);
  [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.25 + i * 0.09, i === 3 ? 0.7 : 0.16, 0.14, 'triangle'));
  tone(1567.98, 0.52, 0.6, 0.03, 'square');
}
// Démon (20) : grondement sourd et accord grave qui descend
export function demon() {
  rumble(0, 1.1, 90, 320, 0.6);
  const a = audio(); if (!a) return;
  [55, 58.27, 82.41].forEach((f) => {
    const t = a.currentTime + 0.05;
    const o = a.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f, t + 1);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(lp).connect(g).connect(a.destination); o.start(t); o.stop(t + 1.25);
  });
}
