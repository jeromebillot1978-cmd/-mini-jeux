// Progression commune à tous les jeux : le Tour, les pièces, le niveau, les missions, le cadeau du jour et la boutique.
import { skin } from './skin.js';
export const OUTFITS = [
  { id: 'base', n: 'Classique', p: 0, look: {} },
  { id: 'nuit', n: 'Nuit bleue', p: 150, look: { top: '#2f4f9a', open: '#8fc7f0', pants: '#1c2440', glove: '#5fd0ff', hair: '#101522', shoe: '#5fd0ff', stripe: '#5fd0ff' } },
  { id: 'plage', n: 'Plage', p: 250, look: { top: '#4cc3c0', open: '#ffe9a8', pants: '#f2843c', short: true, glove: '#ffffff', hair: '#e0b050', style: 'long', shoe: '#ffe9a8', stripe: '#ffe9a8' } },
  { id: 'punk', n: 'Punk', p: 400, look: { top: '#22252c', open: '#ff4f9a', pants: '#3a3f4a', glove: '#ff4f9a', hair: '#7fe04a', style: 'crete', shoe: '#ff4f9a', stripe: '#ff4f9a' } },
  { id: 'livreur', n: 'Livreur', p: 550, look: { top: '#f2843c', open: '#ffffff', pants: '#33454c', glove: '#22252c', hair: '#f2843c', style: 'casquette', shoe: '#ffffff', stripe: '#ffffff' } },
  { id: 'disco', n: 'Disco', p: 750, look: { top: '#a24fd0', open: '#ffd35a', pants: '#f7f0ff', glove: '#ffd35a', hair: '#4a1f6a', style: 'bandana', shoe: '#ffd35a', stripe: '#ffd35a' } },
  { id: 'ombre', n: 'Ombre', p: 1000, look: { top: '#1c2430', open: '#e4402c', pants: '#141a24', glove: '#e4402c', hair: '#141a24', style: 'masque', shoe: '#2b3648', stripe: '#e4402c', tank: false, sleeve: true } },
  { id: 'or', n: 'Champion doré', p: 1600, look: { top: '#ffcf3f', open: '#fff6d8', pants: '#8a5a12', glove: '#ffcf3f', hair: '#ffcf3f', style: 'bandana', shoe: '#ffcf3f', stripe: '#fff6d8' } },
];
export const PAINTS = [['base', 'D\'origine', 0, null], ['bleu', 'Bleu ciel', 100, '#3f9fe0'], ['menthe', 'Menthe', 150, '#43c59a'], ['rose', 'Rose', 250, '#ff6fa8'], ['violet', 'Violet', 350, '#8f5fe0'], ['blanc', 'Blanc perle', 500, '#f4f1e8'], ['nuit', 'Noir mat', 700, '#2b3038'], ['or', 'Or', 1200, '#f7c22f']].map(([id, n, p, c]) => ({ id, n, p, c }));

// ---------- le Tour : des étapes courtes qui mélangent les jeux ----------
export const CHAP = [['Plein soleil', '#f0b43c'], ['Bord de mer', '#4cc3c0'], ['Grande ville', '#e8694a'], ['Forêt profonde', '#7fb069'], ['Nuit étoilée', '#6f8fe0'], ['Le sommet', '#c98af0']];
const GOAL = { // [départ, score à atteindre] pour chacun des six chapitres
  course: [[1, 150], [1, 350], [1, 650], [1, 1000], [1, 1400], [1, 1900]], fruits: [[1, 80], [1, 200], [1, 350], [1, 550], [1, 800], [1, 1100]], blocs: [[1, 200], [1, 500], [1, 900], [1, 1400], [1, 2000], [1, 2800]], route: [[1, 120], [1, 220], [1, 320], [1, 430], [1, 550], [1, 700]],
  bulles: [[1, 400], [1, 900], [1, 1600], [1, 2500], [1, 3500], [1, 4800]], serpent: [[1, 40], [1, 90], [1, 150], [1, 220], [1, 300], [1, 400]], gemmes: [[1, 800], [1, 2000], [1, 3800], [1, 6000], [1, 8500], [1, 11500]], gratte: [[1, 120], [1, 260], [1, 420], [1, 600], [1, 800], [1, 1050]],
  avions: [[1, 300], [1, 900], [1, 1800], [1, 2800], [1, 4000], [1, 5500]], rue: [[1, 400], [2, 700], [3, 1000], [4, 1300], [5, 1600], [5, 2000]], saloon: [[1, 400], [1, 900], [1, 1600], [1, 2400], [1, 3200], [1, 4200]],
  robots: [[1, 250], [1, 700], [1, 1400], [1, 2200], [1, 3200], [1, 4500]], ring: [[1, 400], [2, 700], [3, 700], [5, 700], [6, 750], [7, 1400]], chars: [[1, 200], [3, 400], [6, 500], [9, 600], [13, 700], [17, 800]],
  taxi: [[1, 25], [1, 60], [1, 100], [1, 145], [1, 190], [1, 240]], truck: [[1, 50], [1, 110], [1, 180], [1, 260], [1, 350], [1, 450]], lune: [[1, 250], [2, 450], [4, 500], [6, 500], [8, 600], [10, 600]], tour: [[1, 80], [1, 130], [1, 180], [1, 230], [1, 280], [1, 330]], ile: [[1, 300], [1, 450], [1, 700], [1, 1000], [1, 1400], [1, 1900]],
};
const SH = ['course', 'fruits', 'blocs', 'route', 'gratte', 'bulles', 'serpent', 'gemmes'], SA = ['avions', 'rue', 'saloon', 'robots', 'ring', 'chars'], SS = ['taxi', 'truck', 'lune', 'tour', 'ile'], SL = ['tubes', 'flux', 'couronnes', 'parking', 'circuit', 'lampes', 'nonogramme', 'ponts', 'coffre', 'binaire', 'demineur', 'sudoku'], FORM = 'halhslhahl', LV = [0, 7, 16, 26, 37, 48];
// n peut dépasser 60 : après le sommet, le Tour continue sans fin
export function stage(n) { const c = Math.floor(n / 10), k = n % 10, t = Math.min(5, c), f = FORM[k], rank = [...FORM.slice(0, k)].filter((x) => x === f).length; if (f === 'l') { const i = c * 3 + rank; return { n, c, k, logic: true, g: SL[i % 12], idx: Math.min(59, LV[t] + Math.floor(i / 12) + (c > 5 ? (c * 7 + rank) % 11 : 0)) }; } const L = { h: SH, a: SA, s: SS }[f], i = c * { h: 4, a: 2, s: 1 }[f] + rank, g = L[i % L.length], [lvl, goal] = GOAL[g][t]; return { n, c, k, g, lvl, goal: c > 5 ? Math.round(goal * (1 + (c - 5) * 0.12) / 10) * 10 : goal }; }
export const chapter = (n) => CHAP[Math.floor(n / 10) % 6];
export const stagePay = (n) => 40 + Math.min(6, Math.floor(n / 10)) * 10 + (n % 10 === 9 ? 100 : 0);

// ---------- joueur ----------
export const fresh = () => ({ c: 0, x: 0, l: 1, st: 0, own: ['o-base', 'p-base'], look: 'base', paint: 'base', q: null, gift: { d: -1, n: 0 }, runs: 0 });
export const need = (l) => 80 + 35 * l;
export function dress(m) { skin.look = OUTFITS.find((o) => o.id === m.look)?.look || {}; skin.paint = PAINTS.find((p) => p.id === m.paint)?.c || null; }
// ajoute pièces et expérience ; renvoie le nombre de niveaux gagnés
export function gain(m, c, x = c) { m.c += c; m.x += x; let up = 0; while (m.x >= need(m.l)) { m.x -= need(m.l); m.l++; m.c += 50; up++; } return up; }

// ---------- missions du jour ----------
const QUEST = [['run', 3, 'Joue 3 parties'], ['logic', 2, 'Résous 2 grilles de logique'], ['act', 3, 'Joue 3 parties d\'action ou de simulation'], ['diff', 3, 'Essaie 3 jeux différents'], ['stage', 2, 'Réussis 2 étapes du Tour'], ['stage', 4, 'Réussis 4 étapes du Tour'], ['coin', 150, 'Gagne 150 pièces'], ['clean', 1, 'Résous une grille sans aide ni erreur'], ['rec', 1, 'Bats un de tes records']];
export function quests(m, day) { if (m.q?.d !== day) { const a = [], P = QUEST.map((_, i) => i); let s = (day * 9301 + 49297) % 233280; while (a.length < 3) { s = (s * 9301 + 49297) % 233280; const i = P.splice(Math.floor(s / 233280 * P.length), 1)[0]; if (!a.some((j) => QUEST[j][0] === QUEST[i][0])) a.push(i); } m.q = { d: day, a, p: [0, 0, 0], ok: [0, 0, 0], g: [] }; } return m.q.a.map((i, k) => ({ t: QUEST[i][2], n: QUEST[i][1], p: Math.min(QUEST[i][1], m.q.p[k]), ok: !!m.q.ok[k] })); }
// note un événement ; renvoie les missions qui viennent d'être remplies
export function note(m, day, k, n = 1, game) { quests(m, day); const out = []; if (k === 'run' && game && !m.q.g.includes(game)) { m.q.g.push(game); out.push(...note(m, day, 'diff')); } m.q.a.forEach((i, j) => { const q = QUEST[i]; if (q[0] !== k || m.q.ok[j]) return; m.q.p[j] += n; if (m.q.p[j] >= q[1]) { m.q.ok[j] = 1; m.c += 60; m.x += 40; out.push(q[2]); } }); return out; }
export const GIFT = [30, 40, 50, 60, 80, 100, 250];
export const giftReady = (m, day) => m.gift.d < day;
export function takeGift(m, day) { const n = m.gift.d === day - 1 ? m.gift.n % 7 : 0; m.gift = { d: day, n: n + 1 }; m.c += GIFT[n]; return [GIFT[n], n + 1]; }
export const giftDay = (m, day) => (m.gift.d === day - 1 ? m.gift.n % 7 : m.gift.d === day ? (m.gift.n - 1) % 7 : 0);

// ---------- premières parties : une consigne courte à l'écran, [au doigt, à la souris] ----------
export const TIP = {
  course: ['Glisse le doigt : côtés, haut pour sauter, bas pour glisser.', 'Flèches : côtés, haut pour sauter, bas pour glisser.'], fruits: ['Glisse pour viser, lâche pour faire tomber.', 'Vise avec la souris, clique pour faire tomber.'], blocs: ['Fais glisser une pièce sur la grille.', 'Fais glisser une pièce sur la grille.'], route: ['Appuie pour avancer, glisse pour aller sur les côtés.', 'Flèche haut pour avancer, gauche et droite sur les côtés.'],
  bulles: ['Glisse pour viser, lâche pour tirer.', 'Vise avec la souris, clique pour tirer.'], serpent: ['Glisse le doigt pour tourner. Deuxième doigt : accélérer.', 'Le serpent suit la souris. Clic maintenu : accélérer.'], gemmes: ['Glisse une gemme vers sa voisine.', 'Glisse une gemme vers sa voisine.'], gratte: ['Appuie quand l\'étage est bien aligné.', 'Clique quand l\'étage est bien aligné.'],
  avions: ['Glisse le doigt pour piloter. Le tir est automatique.', 'Bouge la souris pour piloter. Le tir est automatique.'], rue: ['Pouce gauche pour marcher, boutons à droite pour frapper.', 'Flèches pour marcher, clic gauche pour frapper, L pour esquiver.'], robots: ['Pouce gauche pour bouger. Le tir est automatique.', 'Flèches ou ZQSD pour bouger, clic maintenu pour tirer.'],
  ring: ['Pouce gauche pour bouger, boutons à droite pour boxer.', 'Flèches pour bouger, clic gauche pour frapper, L pour te protéger.'], chars: ['Pouce gauche pour rouler, pouce droit pour viser et tirer.', 'Flèches ou ZQSD pour rouler, clic pour tirer.'], saloon: ['Touche les bandits avant que leur cercle se referme.', 'Clique sur les bandits avant que leur cercle se referme.'],
  ville: ['Suis l\'objectif affiché en haut.', 'Suis l\'objectif affiché en haut.'], truck: ['Pose un steak sur la plaque, puis prépare la commande.', 'Clique sur la plaque pour poser un steak, puis prépare la commande.'], taxi: ['Pose le doigt pour rouler, glisse sur les côtés pour tourner.', 'Haut pour accélérer, gauche et droite pour tourner.'],
  tour: ['Trace un chemin de l\'avion jusqu\'à la piste de sa couleur.', 'Tire l\'avion jusqu\'à la piste de sa couleur.'], ile: ['Choisis une action en bas, puis touche l\'île.', 'Choisis une action en bas, puis clique sur l\'île.'], lune: ['Glisse vers le haut pour le moteur, sur les côtés pour pencher.', 'Haut ou Espace pour le moteur, gauche et droite pour pencher.'],
};
export const GUIDE = {
  couronnes: 'Appuie deux fois sur la case qui clignote : une couronne va ici.', flux: 'Glisse d\'une pastille qui clignote à l\'autre.', sudoku: 'Choisis la case qui clignote, puis trouve son chiffre.', coffre: 'Compare les voyants : quel chiffre va dans la case qui clignote ?', nonogramme: 'Commence par la ligne qui clignote et remplis ses cases.', parking: 'Glisse le véhicule vers la place qui clignote.',
  circuit: 'Appuie sur la case qui clignote pour tourner son câble.', binaire: 'La case qui clignote se déduit de ses voisines : soleil ou lune ?', demineur: 'La case qui clignote est sans danger : creuse.', ponts: 'Glisse d\'une île qui clignote à l\'autre pour poser un pont.', tubes: 'Appuie sur un des tubes qui clignotent, puis sur l\'autre.', lampes: 'Appuie sur la case qui clignote pour poser une lampe.',
};
