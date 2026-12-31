// Programmes de musculation et de course : fiches, questionnaire et construction.
import { EXERCICES } from './data.js';

export const SOURCES = {
  acsm: ['ACSM, recommandations 2026 sur la musculation (137 revues, plus de 30 000 participants)', 'https://acsm.org/resistance-training-guidelines-update-2026/'],
  basic: ['Basic-Fit, répartition des séances selon le nombre de jours', 'https://www.basic-fit.com/fr-be/blog/fitness-routine'],
  nhs: ['NHS (santé publique britannique), Couch to 5K', 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan'],
  bjsm: ['Br J Sports Med 2025, 5 205 coureurs : distance d\'une sortie et blessures', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110'],
  polar: ['Muñoz et al. 2014, répartition des intensités chez des coureurs amateurs (10 km)', 'https://pubmed.ncbi.nlm.nih.gov/23752040/'],
  revue: ['Revue 2018, répartition des intensités en course de fond', 'https://pubmed.ncbi.nlm.nih.gov/29182410/'],
  issn: ['ISSN 2017, protéines et exercice', 'https://pubmed.ncbi.nlm.nih.gov/28642676/'],
};

/* ---------- Musculation ---------- */
// Emplacements d'une séance : [nom, exercices au choix, base ou isolation]
export const PLACES = {
  squat: ['Cuisses', ['squat-barre', 'presse', 'hack-squat', 'squat-smith', 'squat-gobelet'], 1],
  charniere: ['Arrière des cuisses et dos', ['souleve-roumain', 'roumain-halteres', 'souleve-terre', 'lombaires', 'hip-thrust'], 1],
  hanche: ['Fessiers', ['hip-thrust', 'souleve-roumain', 'roumain-halteres', 'abducteurs'], 1],
  unijambe: ['Une jambe à la fois', ['squat-bulgare', 'fentes', 'squat-gobelet', 'presse'], 1],
  quad: ['Avant des cuisses', ['leg-extension', 'presse', 'squat-gobelet'], 0],
  ischio: ['Arrière des cuisses', ['leg-curl', 'roumain-halteres', 'lombaires'], 0],
  mollets: ['Mollets', ['mollets-debout'], 0],
  pousseH: ['Pectoraux', ['couche-barre', 'couche-halteres', 'machine-pec', 'couche-smith', 'pompes'], 1],
  pousseI: ['Haut des pectoraux', ['incline-halteres', 'incline-barre', 'machine-pec', 'couche-halteres'], 1],
  pecIso: ['Pectoraux (isolation)', ['pec-deck', 'ecarte-poulie'], 0],
  pousseV: ['Épaules', ['epaules-halteres', 'epaules-machine', 'militaire-barre'], 1],
  tireV: ['Dos (tirage vertical)', ['tirage-vertical', 'tirage-neutre', 'tractions', 'tractions-assistees'], 1],
  tireH: ['Dos (tirage horizontal)', ['tirage-horizontal', 'rowing-machine', 'rowing-haltere', 'rowing-barre'], 1],
  epLat: ['Côté des épaules', ['elevations-laterales', 'elevations-poulie'], 0],
  epArr: ["Arrière des épaules", ['face-pull', 'oiseau-machine', 'oiseau'], 0],
  biceps: ['Biceps', ['curl-halteres', 'curl-marteau', 'curl-poulie', 'curl-ez', 'curl-pupitre'], 0],
  triceps: ['Triceps', ['triceps-corde', 'triceps-barre', 'extension-nuque', 'dips-machine', 'barre-front'], 0],
  abdos: ['Abdos', ['planche', 'crunch-poulie', 'crunch', 'releve-jambes'], 0],
};
const S = { // séances, emplacements par ordre d'importance (les derniers sautent si la séance est courte)
  'Corps entier A': ['squat', 'pousseH', 'tireH', 'ischio', 'epLat', 'abdos', 'biceps', 'triceps'],
  'Corps entier B': ['charniere', 'pousseV', 'tireV', 'quad', 'pousseI', 'abdos', 'mollets', 'epArr'],
  'Corps entier C': ['unijambe', 'pousseI', 'tireH', 'hanche', 'tireV', 'epLat', 'biceps', 'triceps'],
  'Haut A': ['pousseH', 'tireH', 'pousseV', 'tireV', 'biceps', 'triceps', 'epLat', 'epArr'],
  'Haut B': ['tireV', 'pousseI', 'tireH', 'epLat', 'triceps', 'biceps', 'pecIso', 'epArr'],
  'Bas A': ['squat', 'charniere', 'quad', 'ischio', 'mollets', 'abdos', 'hanche', 'unijambe'],
  'Bas B': ['hanche', 'unijambe', 'ischio', 'quad', 'mollets', 'abdos', 'charniere', 'squat'],
  Push: ['pousseH', 'pousseI', 'pousseV', 'epLat', 'triceps', 'pecIso', 'abdos'],
  Pull: ['tireV', 'tireH', 'epArr', 'biceps', 'charniere', 'abdos'],
  Jambes: ['squat', 'charniere', 'quad', 'ischio', 'mollets', 'hanche', 'abdos'],
};
export const REPARTITION = {
  2: ['Corps entier A', 'Corps entier B'], 3: ['Corps entier A', 'Corps entier B', 'Corps entier C'], 4: ['Haut A', 'Bas A', 'Haut B', 'Bas B'],
  5: ['Push', 'Pull', 'Jambes', 'Haut B', 'Bas B'], 6: ['Push', 'Pull', 'Jambes', 'Push', 'Pull', 'Jambes'], ppl: ['Push', 'Pull', 'Jambes'],
};
const JOURS_DEF = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const ZONES = {
  epaules: ['Épaules', ['militaire-barre', 'couche-barre', 'incline-barre', 'extension-nuque', 'dips-machine']],
  poignets: ['Poignets', ['couche-barre', 'incline-barre', 'militaire-barre', 'curl-ez', 'curl-pupitre', 'barre-front', 'pompes', 'planche', 'rowing-barre', 'triceps-barre', 'squat-barre']],
  coudes: ['Coudes', ['barre-front', 'extension-nuque', 'curl-ez', 'curl-pupitre', 'dips-machine']],
  dos: ['Bas du dos', ['souleve-terre', 'souleve-roumain', 'roumain-halteres', 'rowing-barre', 'squat-barre', 'militaire-barre', 'oiseau']],
  genoux: ['Genoux', ['squat-barre', 'hack-squat', 'squat-smith', 'squat-bulgare', 'fentes', 'leg-extension']],
};
const LIBRE = ['Barre', 'Barre EZ', 'Haltères'], GUIDE = ['Machine', 'Poulie', 'Smith'];
export const OBJ = { muscle: 'Prendre du muscle', force: 'Gagner en force', mix: 'Muscle et force', forme: 'Perdre du gras, être en forme' };
export const NIV = { debut: 'Débutant', inter: 'Intermédiaire', avance: 'Confirmé' };

export function choixPour(place, r) {
  const evite = new Set((r.zones || []).flatMap((z) => ZONES[z][1])), [, l] = PLACES[place];
  const note = (id) => { const e = EXERCICES[id]; let n = l.indexOf(id); if (r.materiel === 'machines' && !GUIDE.includes(e.mat)) n += e.mat === 'Poids du corps' ? 4 : 10; if (r.materiel === 'libre' && !LIBRE.includes(e.mat)) n += 10; if (r.niveau === 'debut' && ['squat-barre', 'souleve-terre', 'militaire-barre', 'rowing-barre', 'tractions', 'barre-front', 'incline-barre', 'squat-bulgare', 'releve-jambes'].includes(id)) n += 6; return n; };
  return l.filter((id) => !evite.has(id)).sort((a, b) => note(a) - note(b));
}
export function construit(r) { // r : { objectif, niveau, jours, duree, materiel, zones, rep }
  const noms = REPARTITION[r.rep || r.jours], vus = {}, pris = {};
  const nb = { 30: 4, 45: 5, 60: 6, 75: 7 }[r.duree] || 6, serie = r.duree <= 30 ? 2 : 3;
  return noms.map((n) => {
    vus[n] = (vus[n] || 0) + 1; const dedans = new Set(), places = [];
    for (const p of S[n]) {
      if (places.length >= nb) break;
      const o = choixPour(p, r).filter((id) => !dedans.has(id)); if (!o.length) continue;
      const neuf = o.find((id) => !pris[id]) ?? o[0], bon = r.niveau === 'debut' && o.indexOf(neuf) > 2 ? o[0] : neuf; // on varie d'une séance à l'autre
      const base = PLACES[p][2], e = EXERCICES[bon]; let sets = serie, min, max;
      if (r.objectif === 'force' || (r.objectif === 'mix' && places.length < 2)) [min, max] = base ? (r.niveau === 'debut' ? [5, 8] : [4, 6]) : [8, 12];
      else if (r.objectif === 'forme') [min, max] = [10, 15]; else [min, max] = base ? [6, 10] : [10, 15];
      if (r.objectif === 'force' && base && places.length < 2 && r.duree >= 60) sets = 4;
      dedans.add(bon); pris[bon] = 1; places.push({ place: p, options: o, exo: bon, sets, min, max, base });
    }
    return { nom: n + (noms.filter((x) => x === n).length > 1 ? ` ${vus[n]}` : ''), places };
  });
}
// Reps adaptées quand on change d'exercice : les exercices au temps ou au poids du corps gardent leur propre fourchette.
export const planExo = (p, id = p.exo) => { const e = EXERCICES[id]; return !e || e.type !== 'p' ? { exo: id, sets: p.sets, min: e?.min ?? p.min, max: e?.max ?? p.max } : { exo: id, sets: p.sets, min: p.min, max: p.max }; };
export const joursDefaut = (n) => JOURS_DEF[n] || JOURS_DEF[3];

export const FICHES_MUSCU = [
  { id: 'm-decouverte', nom: 'Découverte guidée', jours: 2, r: { objectif: 'forme', niveau: 'debut', jours: 2, duree: 45, materiel: 'machines' }, sem: 8, pour: 'Tu commences ou tu reprends, et tu veux apprendre sans te poser de questions.', idee: "Deux séances corps entier, presque uniquement sur machines guidées. Tout le corps travaille deux fois par semaine, avec peu de risques d'erreur.", plus: 'Facile à tenir, même avec un emploi du temps irrégulier.', moins: "Progrès plus lents qu'avec 3 ou 4 séances.", src: ['acsm'] },
  { id: 'm-full3', nom: 'Corps entier 3 jours', jours: 3, r: { objectif: 'muscle', niveau: 'debut', jours: 3, duree: 60, materiel: 'mix' }, sem: 10, pour: 'Débutant qui veut prendre du muscle, ou personne qui a 3 créneaux.', idee: 'Trois séances différentes, chacune pour tout le corps. Chaque grand mouvement revient souvent, donc tu apprends vite.', plus: 'Si tu rates une séance, aucun muscle n\'est oublié.', moins: 'Séances assez denses.', src: ['acsm', 'basic'] },
  { id: 'm-hb4', nom: 'Haut / Bas 4 jours', jours: 4, r: { objectif: 'muscle', niveau: 'inter', jours: 4, duree: 60, materiel: 'mix' }, sem: 10, pour: 'Tu as quelques mois de pratique et 4 créneaux par semaine.', idee: 'Deux séances pour le haut du corps, deux pour les jambes. Chaque muscle est travaillé deux fois, avec plus de séries.', plus: 'Très bon équilibre entre travail et récupération.', moins: 'Demande 4 jours réguliers.', src: ['acsm'] },
  { id: 'm-ppl3', nom: 'Push / Pull / Jambes 3 jours', jours: 3, r: { objectif: 'muscle', niveau: 'inter', jours: 3, duree: 60, materiel: 'mix', rep: 'ppl' }, sem: 8, pour: 'Tu préfères des séances ciblées et tu ne peux venir que 3 fois.', idee: 'Une séance pour pousser, une pour tirer, une pour les jambes.', plus: 'Séances simples à comprendre et variées.', moins: "Chaque muscle n'est vraiment travaillé qu'une fois par semaine : à 3 jours, le corps entier est en général un meilleur choix.", src: ['acsm'] },
  { id: 'm-ppl5', nom: 'PPL + Haut / Bas 5 jours', jours: 5, r: { objectif: 'mix', niveau: 'inter', jours: 5, duree: 60, materiel: 'mix' }, sem: 10, pour: 'Tu viens 5 fois par semaine et tu veux du muscle et de la force.', idee: 'Push, Pull et Jambes, puis une séance haut et une séance bas pour tout retravailler.', plus: 'Beaucoup de volume, bien réparti.', moins: 'Il faut bien dormir et bien manger pour récupérer.', src: ['acsm', 'basic'] },
  { id: 'm-ppl6', nom: 'PPL 6 jours', jours: 6, r: { objectif: 'muscle', niveau: 'avance', jours: 6, duree: 60, materiel: 'mix' }, sem: 8, pour: 'Pratiquant confirmé qui récupère bien.', idee: 'Le trio Push, Pull, Jambes, répété deux fois avec des exercices différents.', plus: 'Le plus de volume.', moins: 'Déconseillé si tu débutes, si tu cours beaucoup ou si ton sommeil est irrégulier.', src: ['acsm', 'basic'] },
  { id: 'm-force3', nom: 'Force 3 jours', jours: 3, r: { objectif: 'force', niveau: 'inter', jours: 3, duree: 75, materiel: 'libre' }, sem: 8, pour: 'Tu maîtrises les grands mouvements et tu veux soulever plus lourd.', idee: 'Les deux premiers exercices sont lourds, avec 4 à 6 reps. Le reste entretient le muscle.', plus: 'Progrès faciles à mesurer.', moins: 'Longs repos (2 à 3 minutes) et technique à soigner.', src: ['acsm'] },
  { id: 'm-express', nom: 'Express 30 minutes', jours: 3, r: { objectif: 'forme', niveau: 'inter', jours: 3, duree: 30, materiel: 'machines' }, sem: 8, pour: 'Tu manques de temps mais tu veux garder le rythme.', idee: "Quatre exercices par séance, 2 séries chacun, sur machines pour ne pas perdre de temps.", plus: 'Tient dans une pause déjeuner.', moins: 'Volume minimal : bien pour entretenir, juste pour prendre du muscle.', src: ['acsm'] },
];

/* ---------- Course à pied ---------- */
export const BUTS = { debut: 'Courir 30 minutes sans m\'arrêter', d5: 'Courir ou améliorer mon 5 km', d10: 'Préparer un 10 km', semi: 'Préparer un semi-marathon', forme: 'Entretenir ma forme' };
const DIST = { d5: 5, d10: 10, semi: 21.1 }, CIBLE = { d5: 8, d10: 13, semi: 18 }, MINI = { d5: 2.5, d10: 5, semi: 9, forme: 2 };
const aller = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}/km`; };
// Allures estimées à partir d'une course récente (formule de Riegel).
export function allures(km, sec) { const t = (d) => (sec * (d / km) ** 1.06) / d, dix = t(10); return { d5: t(5), d10: dix, semi: t(21.1), seuil: dix + 10, facile: [dix + 60, dix + 100] }; }
const FRACT = [[8, 1, 1.5], [6, 2, 1.5], [5, 3, 2], [4, 5, 2], [3, 7, 2], [3, 9, 1.5], [2, 12, 2], [2, 15, 1], [1, 30, 0]];
const m1 = (x) => (x % 1 ? `${Math.floor(x)} min 30` : `${x} min`);
export function planCourse(r) { // r : { but, jours, longue (km), semaines, ref: {km, sec} } → { semaines: [[séance…]…], alertes }
  const n = r.jours, sem = [], alertes = [];
  if (r.but === 'debut') {
    const f = FRACT.slice(r.longue >= 2 ? 3 : r.longue >= 1 ? 1 : 0);
    f.forEach(([k, c, m], i) => sem.push([...Array(Math.min(n, 3))].map(() => ({ titre: 'Marche et course', dur: Math.round(10 + k * c + Math.max(0, k - 1) * m), texte: `5 min de marche rapide pour t'échauffer.\n${k > 1 ? `${k} fois : ${m1(c)} de course${m ? `, ${m1(m)} de marche` : ''}.` : '30 min de course sans t\'arrêter !'}\n5 min de marche pour finir.\nCours assez lentement pour pouvoir parler.${i ? '' : '\nSi une semaine est trop dure, refais-la avant de passer à la suivante.'}` }))));
    return { semaines: sem, alertes };
  }
  const W = r.semaines, D = DIST[r.but], a = r.ref && allures(r.ref.km, r.ref.sec), L0 = Math.max(r.longue, 1), fin = r.but === 'semi' ? 2 : 1, cible = r.but === 'forme' ? L0 * 1.3 : Math.max(CIBLE[r.but], L0);
  const fac = a ? ` Allure facile estimée : ${aller(a.facile[0])} à ${aller(a.facile[1])}.` : '', rythme = (k, sans) => (a ? `à ${aller(a[k])}` : sans);
  let max = L0;
  for (let w = 0; w < W; w++) {
    const affut = D && w >= W - fin, allege = !affut && w % 4 === 3, u = w / Math.max(1, W - fin - 1); let L;
    if (affut) L = max * (fin === 2 && w === W - 2 ? 0.65 : 0.5); else if (allege) L = max * 0.75; else { L = Math.floor(Math.min(w ? max * 1.1 : max, cible) * 10 + 1e-6) / 10; max = Math.max(max, L); }
    L = Math.floor(L * 10 + 1e-6) / 10;
    // une séance rapide, échauffement compris, ne dépasse pas la plus longue sortie déjà faite
    const petit = max < 7, reste = Math.max(0.8, max - (petit ? 1.9 : 3.6)), chaud = petit ? 13 : 25;
    const s = [], ech = `${petit ? 8 : 15} min de course facile pour t'échauffer.\n`, ret = `\n${petit ? 5 : 10} min faciles pour finir.`, footing = (k) => ({ titre: 'Footing facile', dist: Math.max(2, Math.floor(max * k * (affut || allege ? 0.75 : 1) * 2) / 2), texte: `Course facile : tu dois pouvoir faire des phrases entières.${fac}` });
    const q = () => {
      const x = Math.min(1, Math.max(0, u)), rep = (p, g) => Math.round(p + (g - p) * x); 
      if (allege || affut) return { titre: 'Rappel de vitesse', dur: chaud + 7, texte: `${ech}${petit ? 4 : 6} accélérations de 20 secondes, avec 1 min de marche entre chaque.${ret}` };
      if (r.but === 'semi' && r.qualite !== 'cotes') { const lim = (k, f) => Math.max(4, Math.min(k, Math.floor((reste * 6 - 4) / f))); if (w % 2) { const k = lim(rep(10, 20), 2); return { titre: 'Allure semi', dur: chaud + 2 * k + 3, texte: `${ech}2 fois ${k} min ${rythme('semi', 'à une allure tenable environ 2 heures')}, avec 3 min faciles entre les deux.${ret}` }; } const k = lim(rep(6, 10), 3); return { titre: 'Seuil', dur: chaud + 3 * k + 4, texte: `${ech}3 fois ${k} min ${rythme('seuil', 'à une allure soutenue mais contrôlée, où tu ne dis que quelques mots')}, avec 2 min faciles entre chaque.${ret}` }; }
      const km = Math.min(r.but === 'd10' ? rep(4, 6) : rep(3, 5), Math.floor(reste / 1.25)), demi = Math.min(rep(5, 8), Math.floor(reste / 0.65)), al = rythme(r.but === 'd10' ? 'd10' : 'd5', "à l'allure que tu vises en course");
      if ((w % 3 === 0 || r.qualite === 'cotes') && reste >= 1.5) { const k = Math.min(rep(6, 12), Math.floor(reste / 0.25)); return { titre: 'Côtes', dur: chaud + k * 2, texte: `${ech}${k} fois : 30 secondes en montée, vite mais sans sprinter, puis redescends en trottinant.${ret}` }; }
      if (w % 3 === 1 && km >= 3) return { titre: 'Fractionné long', dur: chaud + km * 7, texte: `${ech}${km} fois 1 km ${al}, avec 2 min de trot entre chaque.${ret}` };
      if (w % 3 === 1 && demi >= 4) return { titre: 'Fractionné moyen', dur: chaud + Math.round(demi * 4.5), texte: `${ech}${demi} fois 500 m ${al}, avec 1 min 30 de trot entre chaque.${ret}` };
      const k = Math.max(4, Math.min(rep(8, 16), Math.floor(reste / 0.2))); return { titre: 'Fractionné court', dur: chaud + k, texte: `${ech}${k} fois : 30 secondes vite, 30 secondes en trottinant.${ret}` };
    };
    if (r.qualite !== 'aucune' && (n >= 3 ? w > 0 : w > 1 && w % 2 === 1)) s.push(q()); else s.push(footing(0.6));
    if (n >= 3) s.push(footing(0.6)); if (n >= 4) s.push(footing(0.5));
    s.push(D && w === W - 1 ? { titre: 'Course ou test', dist: D, texte: `Le jour J : ${String(D).replace('.', ',')} km.\nÉchauffe-toi 10 min et pars un peu plus lentement que ton allure visée.${a ? ` Allure estimée : ${aller(a[r.but])}.` : ''}` } : { titre: 'Sortie longue', dist: L, texte: `Allure facile du début à la fin.${fac}${allege ? '\nSemaine allégée : tu récupères pour mieux progresser.' : ''}${affut ? '\nOn réduit pour arriver frais.' : ''}` });
    sem.push(s);
  }
  if (D && r.longue < MINI[r.but]) alertes.push(`Ta plus longue sortie récente (${String(r.longue).replace('.', ',')} km) est courte pour cet objectif. Commence plutôt par un programme plus court.`);
  if (D && max < D * 0.75) alertes.push(`En augmentant de 10 % au plus d'une sortie longue à l'autre, tu n'atteindras que ${max.toFixed(1).replace('.', ',')} km avant l'échéance. Allonge la durée si tu peux.`);
  return { semaines: sem, alertes };
}
export const semainesDefaut = { debut: 9, d5: 8, d10: 10, semi: 12, forme: 8 };
export const FICHES_COURSE = [
  { id: 'c-debut', nom: 'De zéro à 30 minutes', jours: 3, r: { but: 'debut', jours: 3, longue: 0 }, sem: 9, pour: 'Tu ne cours pas encore, ou tu reprends après une longue pause.', idee: "Tu alternes marche et course. Les minutes de course s'allongent chaque semaine, jusqu'à 30 minutes d'affilée.", plus: 'Progression douce, sans matériel.', moins: "La distance dépend de ton allure : 30 minutes ne font pas forcément 5 km.", src: ['nhs'] },
  { id: 'c-5', nom: 'Objectif 5 km', jours: 3, r: { but: 'd5', jours: 3, longue: 3, semaines: 8 }, sem: 8, pour: 'Tu cours déjà 20 minutes et tu veux finir un 5 km ou aller plus vite.', idee: 'Un fractionné, un footing facile et une sortie longue par semaine.', plus: 'Améliore vite ta vitesse.', moins: 'Le fractionné demande un bon échauffement.', src: ['bjsm', 'polar', 'revue'] },
  { id: 'c-10', nom: 'Objectif 10 km', jours: 3, r: { but: 'd10', jours: 3, longue: 6, semaines: 10 }, sem: 10, pour: 'Tu cours 5 à 6 km sans difficulté.', idee: "La sortie longue monte progressivement jusqu'à 13 km au plus, avec une séance rapide par semaine.", plus: 'Se combine bien avec 2 ou 3 séances de muscu.', moins: 'Il faut protéger ta sortie longue dans la semaine.', src: ['bjsm', 'polar', 'revue'] },
  { id: 'c-semi', nom: 'Objectif semi-marathon', jours: 3, r: { but: 'semi', jours: 3, longue: 10, semaines: 12 }, sem: 12, pour: 'Tu cours déjà 10 km et tu as 12 semaines devant toi.', idee: "Sorties longues jusqu'à 18 km au plus, travail au seuil et à l'allure de course. On réduit les deux dernières semaines.", plus: 'Très bonne base d\'endurance.', moins: 'Allège les jambes à la muscu les semaines chargées.', src: ['bjsm', 'polar', 'revue'] },
  { id: 'c-forme', nom: 'Entretien 2 footings', jours: 2, r: { but: 'forme', jours: 2, longue: 5, semaines: 8 }, sem: 8, pour: 'La muscu est ta priorité et tu veux garder du souffle.', idee: 'Un footing court et une sortie un peu plus longue, avec une séance rapide de temps en temps.', plus: 'Peu de fatigue pour les jambes.', moins: 'Progrès limités en vitesse.', src: ['bjsm', 'revue'] },
];
