import { EXERCICES, MUSCLES, MATERIEL, MODELES, ALIMENTS } from './data.js';
import { FICHES, MUSC, GROUPE, carte } from './fiches.js';
import { figure, FIG_NOMS, lanceAnimations } from './figures.js';
import { lisActivite } from './import.js';
import * as Coros from './coros.js';

/* ---------- Outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nb = (s) => { const v = parseFloat(String(s ?? '').replace(',', '.').replace(/\s/g, '')); return Number.isFinite(v) ? v : null; };
const fr = (v, d = 1) => (v == null ? '' : (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d }));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const jourD = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
const plus = (s, n) => { const d = jourD(s); d.setDate(d.getDate() + n); return iso(d); };
const auj = () => iso(new Date());
const lundi = (s) => plus(s, -((jourD(s).getDay() + 6) % 7));
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const numJour = (s) => (jourD(s).getDay() + 6) % 7;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const dateL = (s) => cap(jourD(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
const dateC = (s) => jourD(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const duree = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h} h ${String(m).padStart(2, '0')}` : m ? (x ? `${m} min ${String(x).padStart(2, '0')}` : `${m} min`) : `${x} s`; };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
const contient = (texte, q) => { const t = norm(texte); return norm(q).split(/\s+/).every((m) => t.includes(m)); };
const IC = {
  jour: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', semaine: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', repas: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4"/>', progres: '<path d="M4 19 10 12l4 4 6-10M20 11V6h-5"/>',
  regl: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', haut: '<path d="M6 15l6-6 6 6"/>', bas: '<path d="M6 9l6 6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="M5 13l5 5L19 7"/>', g: '<path d="M15 5l-7 7 7 7"/>', d: '<path d="M9 5l7 7-7 7"/>', scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.5 9v6M16 9v6"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
let minuteurToast;
const toast = (t) => { const e = $('#toast'); const d = [...document.querySelectorAll('dialog[open]')].pop(); (d || document.body).append(e); e.textContent = t; requestAnimationFrame(() => e.classList.add('on')); clearTimeout(minuteurToast); minuteurToast = setTimeout(() => e.classList.remove('on'), 2600); };

/* ---------- Données ---------- */
const VIDE = { v: 1, exos: {}, seances: [], semaine: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, exceptions: {}, journal: [], activites: [], encours: null, poids: [], depuis: null, sante: {}, coros: { maj: 0, ignores: [] }, rappels: { h: {}, avant: '30', repas: '', pesee: '', sauv: true }, repas: {}, aliments: [], recents: [], profil: {}, objectif: null, regl: { barre: 20, disques: [25, 20, 15, 10, 5, 2.5, 1.25], theme: 'auto', sauvegarde: null } };
let S = structuredClone(VIDE);
const bdd = new Promise((ok, ko) => { const r = indexedDB.open('fonte', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const lit = async () => { const d = await bdd; return new Promise((ok, ko) => { const r = d.transaction('kv').objectStore('kv').get('etat'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };
let attente;
const ecrit = async () => { clearTimeout(attente); attente = null; try { const d = await bdd; const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(S, 'etat'); t.onerror = () => toast("L'enregistrement a échoué. Libère de l'espace sur ton iPhone."); } catch { toast("L'enregistrement a échoué. Désactive la navigation privée."); } };
const sauve = () => { clearTimeout(attente); attente = setTimeout(ecrit, 150); };
addEventListener('pagehide', () => attente && ecrit());
document.addEventListener('visibilitychange', () => document.hidden && attente && ecrit());

const COUL = { rouge: 'Rouge', bleu: 'Bleu', jaune: 'Jaune', vert: 'Vert', gris: 'Gris', encre: 'Noir' };
for (const k in EXERCICES) EXERCICES[k].en = FICHES[k]?.en || '';
const exo = (id) => {
  const b = EXERCICES[id], m = S.exos[id];
  if (m) return { ...b, ...m, en: m.en ?? (b && b.nom === m.nom ? b.en : '') };
  return b || inconnu(id);
};
const nx = (e) => (S.regl.langue === 'fr' ? e.nom : e.en || e.nom); // nom affiché
const nx2 = (e) => (e.en && e.en !== e.nom ? (S.regl.langue === 'fr' ? e.en : e.nom) : ''); // l'autre langue
const inconnu = (id) => ({ id, nom: 'Exercice supprimé', muscle: '', mat: '', type: 'p', pas: 2.5, min: 8, max: 12, conseils: [] });
const tousExos = () => Object.keys({ ...EXERCICES, ...S.exos }).map(exo).filter((e) => !e.masque).sort((a, b) => nx(a).localeCompare(nx(b), 'fr'));
const seance = (id) => S.seances.find((s) => s.id === id);
const prevues = (date) => (S.exceptions[date] || S.semaine[numJour(date)] || []).map(seance).filter(Boolean);
const TYPES = { muscu: 'Musculation', course: 'Course à pied', crossfit: 'CrossFit', autre: 'Autre' };
const SPORTS = ['Course à pied', 'CrossFit / HIIT', 'Vélo', 'Natation', 'Marche', 'Randonnée', 'Rameur', 'Musculation', 'Escalade', 'Fitness', 'Autre'];
const faite = (date, s) => S.journal.find((j) => j.date === date && j.sid === s.id) || S.activites.find((a) => a.date === date && a.sid === s.id);
const disque = (c, cls = '') => `<span class="disque ${cls}" style="--c:var(--${c})"></span>`;

/* ---------- Charges ---------- */
const bonnes = (sets) => sets.filter((s) => s.ok && s.r > 0);
const histo = (id) => S.journal.filter((j) => j.exos).map((j) => ({ date: j.date, debut: j.debut, sets: j.exos.filter((e) => e.exo === id).flatMap((e) => bonnes(e.sets)) })).filter((h) => h.sets.length).sort((a, b) => a.date.localeCompare(b.date) || a.debut - b.debut);
const e1rm = (s) => (s.w > 0 && s.r <= 12 ? (s.r === 1 ? s.w : s.w * (1 + s.r / 30)) : 0);
const maxi = (sets, f) => sets.reduce((m, s) => Math.max(m, f(s)), 0);
const unite = (e) => (e.type === 't' ? 's' : 'reps');
const txtSets = (e, sets) => {
  if (e.type === 't') return sets.map((s) => duree(s.r)).join(', ');
  const g = []; for (const s of sets) { const d = g.at(-1); if (d && d.w === s.w) d.r.push(s.r); else g.push({ w: s.w, r: [s.r] }); }
  return g.map((x) => (x.w ? `${e.type === 'c' ? '+' : ''}${fr(x.w, 2)} kg × ${x.r.join(', ')}` : `${x.r.join(', ')} reps`)).join(' puis ');
};
function conseil(e, plan) {
  const h = histo(e.id), d = h.at(-1);
  if (!d) return { w: null, r: plan.min, t: e.type === 't' ? `Première fois : vise ${duree(plan.min)}.` : e.type === 'c' ? `Première fois : vise ${plan.min} reps propres par série.` : `Première fois : choisis une charge qui te laisse environ 2 reps en réserve.` };
  if (e.type === 't') {
    const m = Math.min(...d.sets.map((s) => s.r)), ok = d.sets.length >= plan.sets && m >= plan.max;
    return ok ? { w: 0, r: plan.max + (e.pas || 5), t: `Objectif atteint partout : ajoute ${e.pas || 5} s.` } : { w: 0, r: Math.max(plan.min, Math.min(plan.max, m + (e.pas || 5))), t: 'Tiens un peu plus longtemps que la dernière fois.' };
  }
  const moins = e.pas < 0, w = moins ? Math.min(...d.sets.map((s) => s.w || 0)) : maxi(d.sets, (s) => s.w || 0);
  const au = d.sets.filter((s) => (s.w || 0) === w), pire = Math.min(...au.map((s) => s.r));
  const lest = e.type === 'c';
  if (au.length >= plan.sets && pire >= plan.max) return { w: Math.max(0, w + e.pas), r: plan.min, monte: 1, t: `Toutes tes séries ont atteint ${plan.max} reps : ${moins ? `enlève ${fr(-e.pas, 2)} kg d'assistance` : lest ? `ajoute ${fr(e.pas, 2)} kg de lest` : `monte de ${fr(e.pas, 2)} kg`}.` };
  const p = h.at(-2)?.sets.filter((s) => (s.w || 0) === w) || [];
  if (w > 0 && pire < plan.min && p.length && Math.min(...p.map((s) => s.r)) < plan.min) {
    const a = Math.abs(e.pas) || 2.5, b = moins ? w + a : Math.max(0, Math.min(w - a, Math.round((w * 0.9) / a) * a));
    return { w: b, r: plan.min, t: `Deux séances sous ${plan.min} reps : ${moins ? "remets un peu d'assistance" : 'allège de 10 % environ'} pour repartir proprement.` };
  }
  if (pire < plan.min) return { w, r: plan.min, t: `Garde la même charge et vise ${plan.min} reps à chaque série.` };
  if (au.length < plan.sets) return { w, r: plan.min, t: `Même charge, cette fois sur ${plan.sets} séries.` };
  return { w, r: Math.min(plan.max, pire + 1), t: `Même charge, vise ${Math.min(plan.max, pire + 1)} reps à chaque série.` };
}
const kgTxt = (e, w) => (e.type === 'c' ? (w ? `+${fr(w, 2)} kg` : 'Poids du corps') : `${fr(w, 2)} kg`);
function barre(w) {
  const b = S.regl.barre; if (!(w >= b)) return '';
  let r = (w - b) / 2; const pl = [];
  for (const d of [...S.regl.disques].sort((a, c) => c - a)) while (r >= d - 0.001 && pl.length < 12) { pl.push(d); r -= d; }
  const H = { 25: 72, 20: 72, 15: 62, 10: 50, 5: 38, 2.5: 30, 2: 28, 1.25: 22, 1: 20 }, C = { 25: 'rouge', 20: 'bleu', 15: 'jaune', 10: 'vert', 5: 'blanc', 2.5: 'rouge', 1.25: 'gris' };
  let x = 118, svg = '';
  for (const d of pl) { const h = H[d] || 26, l = d >= 10 ? 15 : 9; for (const s of [1, -1]) svg += `<rect x="${s > 0 ? 160 + x - 64 : 160 - x + 64 - l}" y="${42 - h / 2}" width="${l}" height="${h}" rx="3" fill="var(--${C[d] || 'gris'})" ${d === 5 ? 'stroke="var(--gris)"' : ''}/>`; x += l + 2; }
  return `<svg class="barre" viewBox="0 0 320 84" aria-hidden="true"><rect x="8" y="39" width="304" height="6" rx="3" fill="var(--gris)"/><rect x="208" y="33" width="5" height="18" rx="2" fill="var(--gris)"/><rect x="107" y="33" width="5" height="18" rx="2" fill="var(--gris)"/>${svg}</svg>
  <p class="petit doux">${pl.length ? `De chaque côté : ${pl.map((d) => fr(d, 2)).join(' + ')} kg` : 'Barre à vide'}${r > 0.01 ? `. Il manque ${fr(r * 2, 2)} kg avec tes disques.` : ''} (barre de ${fr(b)} kg)</p>`;
}

/* ---------- Fenêtres ---------- */
const pile = [];
function ouvre(titre, corps, o = {}) {
  const d = document.createElement('dialog'); if (o.plein) d.className = 'plein';
  const box = document.createElement('div'); box.style.display = 'contents'; d.append(box);
  const f = { d, box, titre, corps, o }; pile.push(f); document.body.append(d);
  d.addEventListener('cancel', (e) => { e.preventDefault(); ferme(); });
  d.addEventListener('click', (e) => e.target === d && ferme());
  d.tabIndex = -1; dessineF(f); d.showModal(); d.focus({ preventScroll: true }); document.documentElement.style.overflow = 'hidden'; return f;
}
function dessineF(f) {
  const y = $('.dcorps', f.d)?.scrollTop || 0, v = (x) => (typeof x === 'function' ? x() : x);
  f.box.innerHTML = `<div class="dtete"><h2>${esc(v(f.titre))}</h2>${f.o.actions ? v(f.o.actions) : ''}<button class="ico" data-a="ferme" aria-label="Fermer">${ic('x')}</button></div>${f.o.haut ? v(f.o.haut) : ''}<div class="dcorps">${v(f.corps)}</div>${f.o.pied ? `<div class="dpied">${v(f.o.pied)}</div>` : ''}`;
  $('.dcorps', f.d).scrollTop = f.haut0 ? 0 : y; f.haut0 = 0;
}
function ferme() {
  const f = pile.pop(); if (!f) return;
  const t = $('#toast'); if (f.d.contains(t)) document.body.append(t);
  f.o.fin?.(); f.d.close(); f.d.remove();
  if (!pile.length) document.documentElement.style.overflow = '';
  rend();
}
const rafraichit = () => { if (pile.length) dessineF(pile.at(-1)); else rend(); };
const confirme = (titre, texte, bouton, fn) => { ouvre(titre, `<p>${esc(texte)}</p>`, { pied: `<button class="btn sec" data-a="ferme">Annuler</button><button class="btn" data-a="confirme">${esc(bouton)}</button>`, ok: fn }); };

/* ---------- Écrans ---------- */
const V = { tab: 'jour', date: auj(), repas: auj(), vue: 'muscu', exo: null, mesure: 'charge', sem: 'type', mois: auj().slice(0, 7) };
const ONG = { jour: ['Séance', 'jour'], semaine: ['Planning', 'semaine'], repas: ['Repas', 'repas'], progres: ['Progrès', 'progres'] };
function theme() { const t = S.regl.theme, n = t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'sombre'; document.documentElement.dataset.theme = n ? 'sombre' : 'clair'; }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
function rend() {
  $('#vue').innerHTML = { jour: vJour, semaine: vSemaine, repas: vRepas, progres: vProgres }[V.tab]();
  $('#nav').innerHTML = Object.entries(ONG).map(([k, [n, i]]) => `<button data-a="onglet" data-k="${k}" ${V.tab === k ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('');
}
const engr = `<button class="ico" data-a="reglages" aria-label="Réglages">${ic('regl')}</button>`;

function vJour() {
  const l = lundi(V.date), t = auj(), S7 = [...Array(7)].map((_, i) => plus(l, i));
  const bande = `<div class="semaine">${S7.map((d, i) => {
    const p = prevues(d), hors = [...S.journal, ...S.activites].filter((x) => x.date === d && !p.some((s) => s.id === x.sid));
    const dq = [...p.map((s) => disque(s.couleur, faite(d, s) ? '' : 'prevu')), ...hors.map((x) => disque(x.couleur || 'gris'))].slice(0, 3).join('') || disque('gris', 'repos');
    return `<button data-a="jour" data-d="${d}" aria-pressed="${d === V.date}" aria-label="${dateL(d)}"><span class="${d === t ? 'auj' : ''}">${JOURS[i].slice(0, 3)}</span><span class="pile">${dq}</span><span class="num ${d === t ? 'auj' : ''}">${jourD(d).getDate()}</span></button>`;
  }).join('')}</div>`;
  const p = prevues(V.date);
  const cartes = p.map((s) => {
    const f = faite(V.date, s), enc = S.encours?.sid === s.id && S.encours.date === V.date;
    const contenu = f?.exos ? `<ul>${f.exos.map((x) => { const e = exo(x.exo), w = maxi(x.sets, (q) => q.w); return `<li><span class="pousse">${esc(nx(e))}</span><b class="num">${x.sets.length} × ${e.type === 't' ? duree(maxi(x.sets, (q) => q.r)) : w ? kgTxt(e, w) : `${maxi(x.sets, (q) => q.r)} reps`}</b></li>`; }).join('')}</ul>` : s.type === 'muscu'
      ? (s.items.length ? `<ul>${s.items.map((it) => { const e = exo(it.exo), c = conseil(e, it); return `<li><button class="pousse nomex" data-a="ficheExo" data-id="${e.id}">${esc(nx(e))}</button><b class="num">${it.sets} × ${c.w != null && e.type !== 't' ? (c.w || e.type === 'p' ? kgTxt(e, c.w) : `${c.r} reps`) : `${it.min}-${it.max}${e.type === 't' ? ' s' : ''}`}</b></li>`; }).join('')}</ul>` : `<p class="doux" style="margin:10px 0 14px">Cette séance n'a pas encore d'exercice.</p>`)
      : `<p class="doux" style="margin:8px 0 14px;white-space:pre-line">${esc([s.dist && `${fr(s.dist)} km`, s.dur && `${fr(s.dur)} min`].filter(Boolean).join(', '))}${s.texte ? (s.dist || s.dur ? '\n' : '') + esc(s.texte) : ''}</p>`;
    const bout = f ? `<button class="btn sec large" data-a="${f.exos ? 'voirJournal' : 'voirActivite'}" data-id="${f.id}">${ic('ok')} Faite, voir le détail</button>`
      : s.type === 'muscu' ? (s.items.length ? `<button class="btn large" data-a="demarre" data-id="${s.id}">${enc ? 'Reprendre la séance' : 'Démarrer la séance'}</button>` : `<button class="btn large" data-a="editeSeance" data-id="${s.id}">Ajouter des exercices</button>`)
      : `<button class="btn large" data-a="saisieActivite" data-sid="${s.id}">Noter le résultat</button>`;
    return `<article class="jour-seance" style="--c:var(--${s.couleur})"><div class="ligne entre"><h2>${esc(s.nom)}</h2>${f ? '' : `<button class="lien petit" data-a="deplace" data-id="${s.id}">Déplacer</button>`}</div>${contenu}${bout}</article>`;
  }).join('');
  const autres = [...S.journal, ...S.activites].filter((x) => x.date === V.date && !p.some((s) => s.id === x.sid));
  const enc = S.encours && !(p.some((s) => s.id === S.encours.sid) && S.encours.date === V.date) ? `<div class="note ligne"><span class="pousse">Séance en cours : <b>${esc(S.encours.nom)}</b></span><button class="lien" data-a="reprend">Reprendre</button></div>` : '';
  const vide = !p.length ? (S.seances.length ? `<div class="vide"><h3>Repos</h3><p>Rien de prévu ce jour-là.</p><button class="btn sec" data-a="ajouteJour">Faire une séance quand même</button></div>` : `<div class="vide"><h3>Crée ta première séance</h3><p>Choisis tes exercices, puis place la séance sur un jour de la semaine.</p><button class="btn" data-a="nouvelleSeance">Créer une séance</button></div>`) : '';
  const po = S.poids.at(-1);
  return `<header class="tete"><h1>${V.date === t ? "Aujourd'hui" : dateL(V.date)}</h1>${engr}</header>
  <div class="ligne entre" style="margin-bottom:2px"><button class="ico" data-a="bouge" data-n="-7" aria-label="Semaine précédente">${ic('g')}</button><span class="petit doux">Semaine du ${dateC(l)}</span><button class="ico" data-a="bouge" data-n="7" aria-label="Semaine suivante">${ic('d')}</button></div>
  ${bande}${enc}<section style="margin-top:16px">${cartes}${vide}</section>
  <section id="montre" ${Coros.connecte() ? '' : 'hidden'}>${vMontre(V.date)}</section>
  <section><h2>Autres activités</h2>${autres.length ? `<div class="liste" style="margin-bottom:12px">${autres.map(ligneHisto).join('')}</div>` : ''}<div class="ligne">${Coros.connecte() ? '' : '<button class="btn sec pousse" data-a="reglagesCoros">Connecter COROS</button>'}<button class="btn sec pousse" data-a="saisieActivite">Saisir une activité</button></div></section>
  <section><h2>Poids</h2><button class="liste" style="display:block;width:100%" data-a="pesee"><span><span class="pousse">${po ? `<b>${fr(po.kg)} kg</b> <span class="doux petit">le ${dateC(po.d)}</span>` : 'Aucune pesée'}</span><span class="lien" style="min-height:0">${po?.d === t ? 'Modifier' : 'Me peser'}</span></span></button></section>`;
}
const ligneHisto = (x) => `<button data-a="${x.exos ? 'voirJournal' : 'voirActivite'}" data-id="${x.id}">${disque(x.couleur || 'gris', 'p')}<span class="pousse"><b>${esc(x.nom || x.sport)}</b><br><span class="petit doux">${dateC(x.date)}, ${x.exos ? `${x.exos.reduce((n, e) => n + bonnes(e.sets).length, 0)} séries, ${duree((x.fin - x.debut) / 1000)}` : [x.dist && `${fr(x.dist / 1000, 2)} km`, x.dur && duree(x.dur), x.score && esc(x.score)].filter(Boolean).join(', ') || 'activité'}</span></span>${ic('d')}</button>`;

function vSemaine() {
  return `<header class="tete"><h1>Planning</h1>${engr}</header>
  <div class="puces" style="margin-bottom:16px"><button class="puce" data-a="vueSem" data-k="type" aria-pressed="${V.sem === 'type'}">Semaine type</button><button class="puce" data-a="vueSem" data-k="mois" aria-pressed="${V.sem === 'mois'}">Mois</button></div>
  ${V.sem === 'mois' ? vMois() : `<p class="doux">Ces jours se répètent chaque semaine. Pour décaler une seule fois, utilise « Déplacer » dans l'onglet Séance.</p>
  <section style="margin-top:16px"><div class="liste">${JOURS.map((j, i) => `<div><span style="width:88px;font-weight:650">${j}</span><span class="pousse">${(S.semaine[i] || []).map(seance).filter(Boolean).map((s) => `<span class="ligne" style="min-height:36px">${disque(s.couleur, 'p')}<span class="pousse">${esc(s.nom)}</span><button class="ico" data-a="retireJour" data-j="${i}" data-id="${s.id}" aria-label="Retirer ${esc(s.nom)} du ${j.toLowerCase()}">${ic('x')}</button></span>`).join('') || '<span class="doux">Repos</span>'}</span><button class="ico" data-a="choisitJour" data-j="${i}" aria-label="Ajouter une séance le ${j.toLowerCase()}">${ic('plus')}</button></div>`).join('')}</div></section>
  <section><button class="btn sec large" data-a="rappels">Créer des rappels sur l'iPhone</button></section>
  <section><h2>Mes séances</h2>${S.seances.length ? `<div class="liste">${S.seances.map((s) => `<button data-a="editeSeance" data-id="${s.id}">${disque(s.couleur, 'p')}<span class="pousse"><b>${esc(s.nom)}</b><br><span class="petit doux">${s.type === 'muscu' ? `${s.items.length} exercice${s.items.length > 1 ? 's' : ''}` : TYPES[s.type]}</span></span>${ic('d')}</button>`).join('')}</div>` : '<div class="vide">Aucune séance pour le moment.</div>'}
  <button class="btn large" style="margin-top:12px" data-a="nouvelleSeance">Créer une séance</button></section>
  <section><button class="btn sec large" data-a="biblio">Voir tous les exercices</button></section>`}`;
}

/* calendrier du mois */
function vMois() {
  const [an, mo] = V.mois.split('-').map(Number), n = new Date(an, mo, 0).getDate(), t = auj();
  const jours = [...Array(n)].map((_, i) => `${V.mois}-${String(i + 1).padStart(2, '0')}`), vide = numJour(jours[0]);
  let prev = 0, fait = 0;
  const cases = jours.map((d) => {
    const p = d >= S.depuis ? prevues(d) : [], tout = [...S.journal, ...S.activites].filter((x) => x.date === d), hors = tout.filter((x) => !p.some((s) => s.id === x.sid));
    const pl = p.map((s) => { const f = !!faite(d, s); prev++; if (f) fait++; return { c: s.couleur, k: f ? '' : d < t ? 'prevu rate' : 'prevu', n: `${s.nom} ${f ? 'faite' : d < t ? 'manquée' : 'prévue'}` }; }).concat(hors.map((x) => ({ c: x.couleur || 'gris', k: '', n: `${x.nom || x.sport} faite` })));
    return `<button data-a="ouvreJour" data-d="${d}" class="${d === t ? 'auj' : ''}" aria-label="${dateL(d)}${pl.length ? ' : ' + esc(pl.map((x) => x.n).join(', ')) : ''}"><span class="num">${+d.slice(8)}</span><span class="pl">${pl.slice(0, 4).map((x) => disque(x.c, x.k)).join('')}</span></button>`;
  }).join('');
  const dans = (x) => (x.date || x.d).startsWith(V.mois), J = S.journal.filter(dans), Ac = S.activites.filter(dans), km = Ac.filter((a) => a.sport === 'Course à pied').reduce((s, a) => s + a.dist, 0) / 1000;
  const tps = J.reduce((s, j) => s + (j.fin - j.debut) / 1000, 0) + Ac.reduce((s, a) => s + a.dur, 0), po = S.poids.filter(dans), rk = Object.entries(S.repas).filter(([d, l]) => d.startsWith(V.mois) && l.length).map(([, l]) => total(l).k);
  const pj = Object.entries(S.sante).filter(([d, x]) => d.startsWith(V.mois) && x.pas > 0 && d !== t).map(([, x]) => x.pas);
  const bilan = [['Séances prévues faites', prev ? `${fait} sur ${prev}` : ''], ['Séances de musculation', J.length || ''], ['Charge totale soulevée', J.length ? `${fr(J.reduce((s, j) => s + j.exos.reduce((q, e) => q + e.sets.reduce((z, x) => z + x.w * x.r, 0), 0), 0), 0)} kg` : ''], ['Course à pied', km ? `${fr(km)} km` : ''], ["Temps d'activité", tps ? duree(Math.round(tps / 60) * 60) : ''], ['Pas par jour', pj.length ? fr(pj.reduce((a, b) => a + b, 0) / pj.length, 0) : ''], ['Calories mangées par jour noté', rk.length ? `${fr(rk.reduce((a, b) => a + b, 0) / rk.length, 0)} kcal` : ''], ['Poids', po.length > 1 ? `${fr(po[0].kg)} à ${fr(po.at(-1).kg)} kg` : po.length ? `${fr(po[0].kg)} kg` : '']].filter((x) => x[1] !== '');
  return `<div class="ligne entre"><button class="ico" data-a="bougeMois" data-n="-1" aria-label="Mois précédent">${ic('g')}</button><h2>${cap(new Date(an, mo - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h2><button class="ico" data-a="bougeMois" data-n="1" aria-label="Mois suivant">${ic('d')}</button></div>
  <div class="mois">${JOURS.map((j) => `<span class="petit doux" aria-hidden="true">${j.slice(0, 3)}</span>`).join('')}${'<span></span>'.repeat(vide)}${cases}</div>
  <p class="petit doux legende"><span>${disque('encre', 'mini')} faite</span><span>${disque('encre', 'mini prevu')} prévue</span><span>${disque('encre', 'mini prevu rate')} manquée</span><span>${disque('gris', 'mini')} autre activité</span></p>
  <section><h2>Bilan du mois</h2>${bilan.length ? `<div class="liste">${bilan.map(([a, b]) => `<div><span class="pousse">${a}</span><b class="num">${b}</b></div>`).join('')}</div>` : '<div class="vide">Rien à afficher pour ce mois.</div>'}</section>`;
}

/* repas */
const MOMENTS = ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Dîner'];
const total = (l) => l.reduce((t, a) => ({ k: t.k + a.k, p: t.p + a.p, g: t.g + a.g, l: t.l + a.l }), { k: 0, p: 0, g: 0, l: 0 });
const MACROS = [['p', 'Protéines', 'bleu'], ['g', 'Glucides', 'jaune'], ['l', 'Lipides', 'vert']];
function vRepas() {
  const l = S.repas[V.repas] || [], t = total(l), o = S.objectif, reste = o && o.k - t.k;
  return `<header class="tete"><h1>Repas</h1>${engr}</header>
  <div class="ligne entre"><button class="ico" data-a="bougeRepas" data-n="-1" aria-label="Jour précédent">${ic('g')}</button><b>${V.repas === auj() ? "Aujourd'hui" : dateL(V.repas)}</b><button class="ico" data-a="bougeRepas" data-n="1" aria-label="Jour suivant">${ic('d')}</button></div>
  <section style="margin-top:8px" class="graph"><div class="ligne entre" style="align-items:baseline"><span class="charge num" style="font-size:38px">${fr(t.k, 0)}<small> kcal</small></span>${o ? `<span class="doux num">${reste >= 0 ? `reste ${fr(reste, 0)}` : `${fr(-reste, 0)} au-dessus`} sur ${fr(o.k, 0)}</span>` : ''}</div>
  ${o ? `<div class="jauge" style="margin-top:10px;--c:var(--encre)"><i style="width:${Math.min(100, (t.k / o.k) * 100)}%"></i></div>` : ''}
  ${MACROS.map(([k, n, c]) => `<div class="macro"><span>${n}</span><span class="jauge" style="--c:var(--${c})"><i style="width:${o ? Math.min(100, (t[k] / (o[k] || 1)) * 100) : 0}%"></i></span><span class="num"><b>${fr(t[k], 0)}</b>${o ? ` / ${fr(o[k], 0)}` : ''} g</span></div>`).join('')}
  ${o ? '' : `<button class="btn sec large" style="margin-top:16px" data-a="objectifs">Calculer mes objectifs</button>`}</section>
  ${MOMENTS.map((m) => { const x = l.filter((a) => a.m === m); return `<section><div class="ligne entre tsec"><h2>${m}</h2><span class="doux num">${x.length ? `${fr(total(x).k, 0)} kcal` : ''}</span></div><div class="liste">${x.map((a) => `<button data-a="modifAliment" data-id="${a.id}"><span class="pousse"><span class="tronq" style="display:block">${esc(a.nom)}</span><span class="petit doux num">${fr(a.q, 0)} g, P ${fr(a.p, 0)}, G ${fr(a.g, 0)}, L ${fr(a.l, 0)}</span></span><b class="num">${fr(a.k, 0)}</b></button>`).join('')}<div style="padding:0 6px 0 14px"><button class="lien pousse" style="text-align:left;min-height:54px" data-a="ajouteAliment" data-m="${m}">Ajouter un aliment</button><button class="ico" data-a="scanne" data-m="${m}" aria-label="Scanner un code-barres pour ${m}">${ic('scan')}</button></div></div></section>`; }).join('')}`;
}

/* progrès */
const MES = { charge: ['Charge max', 'kg', (s) => maxi(s, (x) => x.w || 0)], rm: ['1RM estimé', 'kg', (s) => maxi(s, e1rm)], vol: ['Volume', 'kg', (s) => s.reduce((t, x) => t + (x.w || 0) * x.r, 0)], reps: ['Reps max', 'reps', (s) => maxi(s, (x) => x.r)] };
const graphs = {};
function courbe(id, pts, o) {
  // pts : {d, y, y2?}. Lecture au doigt ou à la souris ; un tableau reste disponible dessous.
  const W = 340, H = 170, g = 40, dr = 10, h = 10, b = 24, val = pts.flatMap((p) => [p.y, p.y2]).filter((v) => v != null);
  let mn = Math.min(...val), mx = Math.max(...val); if (o.zero) mn = 0; if (mx - mn < (o.ecart || 1)) { const m = (mx + mn) / 2, e = (o.ecart || 1) / 2; if (!o.zero) mn = m - e; mx = o.zero ? mn + (mx || 1) : m + e; }
  const mg = (mx - mn) * 0.08; mx += mg; if (!o.zero) mn = Math.max(0, mn - mg);
  const t0 = jourD(pts[0].d).getTime(), t1 = jourD(pts.at(-1).d).getTime();
  const X = (d) => (t1 === t0 ? (g + W - dr) / 2 : g + ((jourD(d).getTime() - t0) / (t1 - t0)) * (W - g - dr)), Y = (v) => h + (1 - (v - mn) / (mx - mn)) * (H - h - b);
  graphs[id] = { pts, X, o, W };
  const grille = [0, 0.5, 1].map((u) => { const v = mn + (mx - mn) * u; return `<line x1="${g}" x2="${W - dr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--trait)"/><text x="${g - 6}" y="${Y(v) + 4}" text-anchor="end">${fr(v, mx - mn < 10 ? 1 : 0)}</text>`; }).join('');
  const lg = (k) => pts.filter((p) => p[k] != null).map((p) => `${X(p.d).toFixed(1)},${Y(p[k]).toFixed(1)}`).join(' ');
  const trait = o.moy ? pts.map((p) => `<circle cx="${X(p.d)}" cy="${Y(p.y)}" r="4" fill="var(--gris)" stroke="var(--carte)" stroke-width="2"/>`).join('') + `<polyline points="${lg('y2')}" fill="none" stroke="var(--bleu)" stroke-width="2.5" stroke-linejoin="round"/>`
    : `<polyline points="${lg('y')}" fill="none" stroke="var(--bleu)" stroke-width="2.5" stroke-linejoin="round"/>` + (pts.length < 25 ? pts.map((p) => `<circle cx="${X(p.d)}" cy="${Y(p.y)}" r="4.5" fill="var(--bleu)" stroke="var(--carte)" stroke-width="2"/>`).join('') : '');
  return `<div class="graph"><div class="lecture" id="l-${id}">${lecture(id, pts.length - 1)}</div><svg viewBox="0 0 ${W} ${H}" data-graph="${id}" role="img" aria-label="${esc(o.nom)}, ${pts.length} mesures">${grille}<line class="cur" y1="${h}" y2="${H - b}" x1="-9" x2="-9" stroke="var(--doux)" stroke-dasharray="3 3"/>${trait}<text x="${g}" y="${H - 6}">${dateC(pts[0].d)}</text>${t1 > t0 ? `<text x="${W - dr}" y="${H - 6}" text-anchor="end">${dateC(pts.at(-1).d)}</text>` : ''}</svg>
  ${o.moy ? `<p class="petit doux ligne" style="gap:16px"><span>${'<svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="var(--gris)"/></svg>'} Pesée</span><span><svg width="20" height="12" aria-hidden="true"><path d="M0 6h20" stroke="var(--bleu)" stroke-width="2.5"/></svg> Moyenne sur 7 jours</span></p>` : ''}
  <details><summary>Voir le tableau</summary><table><tr><th>Date</th>${o.moy ? '<th>Pesée</th><th>Moyenne</th>' : `<th>${esc(o.nom)}</th>`}</tr>${[...pts].reverse().slice(0, 60).map((p) => `<tr><td>${dateC(p.d)}</td><td>${fr(p.y)} ${o.u}</td>${o.moy ? `<td>${fr(p.y2)} ${o.u}</td>` : ''}</tr>`).join('')}</table></details></div>`;
}
const lecture = (id, i) => { const { pts, o } = graphs[id], p = pts[i]; return `<b class="num">${fr(p.y)} ${o.u}</b> <span class="doux petit">${dateC(p.d)}${o.moy ? `, moyenne ${fr(p.y2)} ${o.u}` : ''}${p.t ? `, ${esc(p.t)}` : ''}</span>`; };
function barres(sem) {
  const W = 340, H = 150, g = 34, mx = Math.max(1, ...sem.map((s) => s.km)), l = (W - g) / sem.length;
  return `<div class="graph"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Kilomètres de course par semaine"><line x1="${g}" x2="${W}" y1="16" y2="16" stroke="var(--trait)"/><text x="${g - 6}" y="20" text-anchor="end">${fr(mx, 0)}</text><line x1="${g}" x2="${W}" y1="${H - 24}" y2="${H - 24}" stroke="var(--trait)"/><text x="${g - 6}" y="${H - 20}" text-anchor="end">0</text>${sem.map((s, i) => { const h = (s.km / mx) * (H - 40), x = g + i * l + 3; return `<g><title>Semaine du ${dateC(s.d)} : ${fr(s.km)} km</title><rect x="${g + i * l}" y="0" width="${l}" height="${H}" fill="transparent"/>${h ? `<path d="M${x} ${H - 24}v${-Math.max(0, h - 4)}q0-4 4-4h${l - 14}q4 0 4 4v${Math.max(0, h - 4)}z" fill="var(--bleu)"/>` : ''}${i === sem.length - 1 && h ? `<text x="${x + (l - 6) / 2}" y="${H - 28 - h}" text-anchor="middle">${fr(s.km)}</text>` : ''}</g>`; }).join('')}<text x="${g}" y="${H - 6}">${dateC(sem[0].d)}</text><text x="${W}" y="${H - 6}" text-anchor="end">cette semaine</text></svg><details><summary>Voir le tableau</summary><table><tr><th>Semaine du</th><th>Distance</th></tr>${[...sem].reverse().map((s) => `<tr><td>${dateC(s.d)}</td><td>${fr(s.km)} km</td></tr>`).join('')}</table></details></div>`;
}
function vProgres() {
  const ong = { muscu: 'Charges', cardio: 'Course', poids: 'Poids', sante: 'Santé', histo: 'Historique' };
  const ch = `<div class="puces">${Object.entries(ong).map(([k, n]) => `<button class="puce" data-a="vueProgres" data-k="${k}" aria-pressed="${V.vue === k}">${n}</button>`).join('')}</div>`;
  let c = '';
  if (V.vue === 'muscu') {
    const ids = [...new Set(S.journal.flatMap((j) => (j.exos || []).filter((e) => bonnes(e.sets).length).map((e) => e.exo)))];
    if (!ids.length) c = '<div class="vide">Termine une première séance pour voir tes courbes et tes records ici.</div>';
    else {
      ids.sort((a, b) => nx(exo(a)).localeCompare(nx(exo(b)), 'fr'));
      if (!ids.includes(V.exo)) V.exo = S.journal.at(-1)?.exos?.find((e) => bonnes(e.sets).length)?.exo ?? ids[0];
      const e = exo(V.exo), h = histo(V.exo), charge = e.type !== 't' && h.some((x) => x.sets.some((s) => s.w > 0));
      const mes = charge ? ['charge', 'rm', 'vol', 'reps'] : ['reps']; const m = mes.includes(V.mesure) ? V.mesure : mes[0], [nom, u, f] = MES[m], un = e.type === 't' ? 's' : u;
      const pts = h.map((x) => ({ d: x.date, y: f(x.sets), t: txtSets(e, x.sets) })).filter((p) => p.y > 0);
      c = `<label class="champ">Exercice<select data-c="exoProgres">${ids.map((i) => `<option value="${i}" ${i === V.exo ? 'selected' : ''}>${esc(nx(exo(i)))}</option>`).join('')}</select></label>
      <div class="puces" style="margin-top:12px;margin-bottom:12px">${mes.map((k) => `<button class="puce" data-a="mesure" data-k="${k}" aria-pressed="${k === m}">${e.type === 't' ? 'Durée max' : MES[k][0]}</button>`).join('')}</div>
      ${pts.length ? courbe('exo', pts, { nom, u: un, ecart: m === 'vol' ? 100 : 5 }) : '<div class="vide">Pas encore de mesure exploitable pour cet exercice.</div>'}
      <section><h2>Records</h2><div class="liste">${ids.map((i) => { const x = exo(i), s = histo(i).flatMap((q) => q.sets.map((z) => ({ ...z, d: q.date }))), r = s.reduce((a, z) => (x.pas < 0 ? z.w < a.w : z.w > a.w || (z.w === a.w && z.r > a.r)) ? z : a); return `<button data-a="exoRecord" data-id="${i}"><span class="pousse">${esc(nx(x))}<br><span class="petit doux">${dateC(r.d)}</span></span><b class="num">${x.type === 't' ? duree(r.r) : r.w ? `${fr(r.w, 2)} kg × ${r.r}` : `${r.r} reps`}</b></button>`; }).join('')}</div></section>`;
    }
  } else if (V.vue === 'cardio') {
    const co = S.activites.filter((a) => a.sport === 'Course à pied'), l = lundi(auj());
    const sem = [...Array(10)].map((_, i) => { const d = plus(l, -7 * (9 - i)), f = plus(d, 6); return { d, km: co.filter((a) => a.date >= d && a.date <= f).reduce((t, a) => t + a.dist, 0) / 1000 }; });
    c = co.length ? `<h2 class="tsec">Kilomètres par semaine</h2>${barres(sem)}<section><h2>Mes courses</h2><div class="liste">${[...co].sort((a, b) => b.debut - a.debut).slice(0, 50).map((a) => `<button data-a="voirActivite" data-id="${a.id}"><span class="pousse"><b class="num">${fr(a.dist / 1000, 2)} km</b><br><span class="petit doux num">${dateC(a.date)}, ${duree(a.dur)}${a.fc ? `, ${a.fc} bpm` : ''}</span></span><b class="num">${allure(a)}</b></button>`).join('')}</div></section>` : '<div class="vide">Connecte COROS ou saisis une course pour la voir ici.<br><button class="btn sec" data-a="reglagesCoros">Connecter COROS</button></div>';
  } else if (V.vue === 'sante') {
    const SA = { pas: ['Pas', '', (x) => x.pas], kcal: ['Calories', 'kcal', (x) => x.kcal], som: ['Sommeil', 'h', (x) => x.som && x.som / 60], repos: ['Cœur au repos', 'bpm', (x) => x.repos] }, k = SA[V.sante] ? V.sante : 'pas', [n, u, f] = SA[k];
    const pts = Object.keys(S.sante).sort().slice(-90).map((d) => ({ d, y: f(S.sante[d]) })).filter((p) => p.y > 0), sept = pts.filter((q) => q.d !== auj() || k === 'som' || k === 'repos').slice(-7); // la journée en cours fausserait la moyenne
    c = Object.keys(S.sante).length ? `<div class="puces" style="margin-bottom:12px">${Object.entries(SA).map(([q, [m]]) => `<button class="puce" data-a="vueSante" data-k="${q}" aria-pressed="${q === k}">${m}</button>`).join('')}</div>${pts.length ? courbe('sante', pts, { nom: n, u, ecart: k === 'pas' ? 1000 : k === 'kcal' ? 200 : k === 'som' ? 2 : 6, zero: k === 'pas' }) + `<p class="doux" style="margin-top:10px">Moyenne des ${sept.length} derniers jours : <b class="num">${fr(sept.reduce((a, p) => a + p.y, 0) / (sept.length || 1), k === 'som' ? 1 : 0)} ${u || 'pas'}</b></p>` : '<div class="vide">Pas encore de donnée de ce type.</div>'}` : '<div class="vide">Connecte ta montre COROS pour suivre tes pas, tes calories et ton sommeil.<br><button class="btn sec" data-a="reglagesCoros">Connecter COROS</button></div>';
  } else if (V.vue === 'poids') {
    const p = S.poids; const pts = p.map((x) => { const d0 = plus(x.d, -6), f = p.filter((y) => y.d >= d0 && y.d <= x.d); return { d: x.d, y: x.kg, y2: f.reduce((t, y) => t + y.kg, 0) / f.length }; });
    c = (p.length ? courbe('poids', pts, { nom: 'Poids', u: 'kg', moy: 1, ecart: 2 }) + '<p class="petit doux" style="margin-top:10px">Le poids varie de 1 à 2 kg d\'un jour à l\'autre. Regarde surtout la moyenne.</p>' : '<div class="vide">Ajoute une première pesée pour suivre ta courbe.</div>') + '<button class="btn large" style="margin-top:14px" data-a="pesee">Ajouter une pesée</button>';
  } else {
    const h = [...S.journal, ...S.activites].sort((a, b) => b.debut - a.debut);
    c = h.length ? `<div class="liste">${h.slice(0, 150).map(ligneHisto).join('')}</div>` : '<div class="vide">Tes séances et activités terminées apparaîtront ici.</div>';
  }
  return `<header class="tete"><h1>Progrès</h1>${engr}</header>${ch}<section style="margin-top:18px">${c}</section>`;
}
const allure = (a) => { if (!a.dist || !a.dur) return ''; if (!['Course à pied', 'Marche', 'Randonnée'].includes(a.sport)) return `${fr((a.dist / a.dur) * 3.6)} km/h`; const s = Math.round(a.dur / (a.dist / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`; };

/* ---------- Édition des séances ---------- */
let E = null; // séance en cours d'édition (copie)
function editeur(s) {
  E = structuredClone(s); const neuf = !seance(s.id);
  ouvre(neuf ? 'Nouvelle séance' : 'Modifier la séance', () => `
    <label class="champ">Nom<input type="text" data-c="eNom" value="${esc(E.nom)}" placeholder="Push, Sortie longue, WOD du jeudi…" autocomplete="off"></label>
    <div class="champ" style="margin-top:14px;font-weight:600;font-size:15px">Couleur<div class="couleurs">${Object.entries(COUL).map(([k, n]) => `<button data-a="eCouleur" data-k="${k}" aria-pressed="${E.couleur === k}" aria-label="${n}">${disque(k, 'p')}</button>`).join('')}</div></div>
    <label class="champ">Type<select data-c="eType">${Object.entries(TYPES).map(([k, n]) => `<option value="${k}" ${E.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    ${E.type === 'muscu' ? `<section style="margin-top:22px"><h2>Exercices</h2>${E.items.length ? `<div class="liste">${E.items.map((it, i) => { const e = exo(it.exo); return `<div style="flex-wrap:wrap;gap:4px 10px;padding-right:4px"><button class="ligne pousse" style="text-align:left" data-a="ePlan" data-i="${i}">${figure(e.fig, 'vig')}<span class="pousse"><b>${esc(nx(e))}</b><br><span class="petit doux num">${it.sets} × ${it.min}-${it.max} ${unite(e)}</span></span></button><button class="ico" data-a="eMonte" data-i="${i}" ${i ? '' : 'disabled style="opacity:.25"'} aria-label="Monter ${esc(nx(e))}">${ic('haut')}</button><button class="ico" data-a="eDescend" data-i="${i}" ${i < E.items.length - 1 ? '' : 'disabled style="opacity:.25"'} aria-label="Descendre ${esc(nx(e))}">${ic('bas')}</button></div>`; }).join('')}</div>` : '<p class="doux">Ajoute des exercices, ou pars d\'un exemple que tu modifieras.</p>'}
      <button class="btn sec large" style="margin-top:12px" data-a="eAjoute">Ajouter des exercices</button>
      ${E.items.length ? '' : `<h3 style="margin:20px 0 8px">Exemples</h3><div class="puces replie">${Object.keys(MODELES).map((k) => `<button class="puce" data-a="eModele" data-k="${k}">${k}</button>`).join('')}</div>`}</section>`
    : `<div class="deux"><label class="champ">Distance (km)<input type="text" inputmode="decimal" data-c="eDist" value="${fr(E.dist, 2)}"></label><label class="champ">Durée (min)<input type="text" inputmode="decimal" data-c="eDur" value="${fr(E.dur)}"></label></div><label class="champ">${E.type === 'crossfit' ? 'WOD' : 'Contenu'}<textarea data-c="eTexte" placeholder="${E.type === 'crossfit' ? 'AMRAP 12 min&#10;10 thrusters 40 kg&#10;15 box jumps' : '15 min échauffement, 6 × 400 m, 10 min retour au calme'}">${esc(E.texte)}</textarea></label>`}
    ${neuf ? '' : `<div class="ligne" style="margin-top:24px"><button class="btn sec pousse" data-a="dupliqueSeance">Dupliquer</button><button class="btn danger pousse" data-a="supprSeance">Supprimer</button></div>`}`,
  { plein: 1, pied: '<button class="btn" data-a="enregistreSeance">Enregistrer la séance</button>' });
}
const planDe = (id) => { const e = exo(id); return { exo: id, sets: 3, min: e.min, max: e.max }; };

/* choix d'exercice : fn(liste d'ids) */
let Q = null;
function choixExo(fn, multi) {
  Q = { q: '', m: null, sel: [], fn, multi };
  ouvre(multi ? 'Ajouter des exercices' : 'Choisir un exercice', () => `<input type="search" data-i="qExo" value="${esc(Q.q)}" placeholder="Rechercher un exercice" aria-label="Rechercher un exercice"><div class="puces" style="margin-top:10px;margin-bottom:12px"><button class="puce" data-a="qMuscle" data-k="" aria-pressed="${!Q.m}">Tous</button>${MUSCLES.map((m) => `<button class="puce" data-a="qMuscle" data-k="${m}" aria-pressed="${Q.m === m}">${m}</button>`).join('')}</div><div id="qliste">${listeExos()}</div>`,
    { plein: 1, pied: multi ? () => `<button class="btn" data-a="qValide" ${Q.sel.length ? '' : 'disabled'}>${Q.sel.length ? `Ajouter ${Q.sel.length} exercice${Q.sel.length > 1 ? 's' : ''}` : 'Sélectionne des exercices'}</button>` : null });
}
function listeExos() {
  const l = tousExos().filter((e) => (!Q.m || e.muscle === Q.m) && (!Q.q || contient(`${e.nom} ${e.en || ''} ${e.muscle} ${e.mat}`, Q.q)));
  return `${l.length ? `<div class="liste">${l.map((e) => `<div style="padding-right:4px"><button class="ligne pousse" style="text-align:left" data-a="qPrend" data-id="${e.id}" ${Q.multi ? `aria-pressed="${Q.sel.includes(e.id)}"` : ''}>${figure(e.fig, 'vig') || '<span class="vig"></span>'}<span class="pousse"><b>${esc(nx(e))}</b><br><span class="petit doux">${esc(nx2(e) || `${e.muscle}, ${e.mat.toLowerCase()}`)}</span></span>${Q.multi && Q.sel.includes(e.id) ? `<span style="color:var(--bleu)">${ic('ok')}</span>` : ''}</button><button class="lien petit" style="padding:0 10px" data-a="ficheExo" data-id="${e.id}">Voir</button></div>`).join('')}</div>` : `<p class="doux">Aucun exercice trouvé.</p>`}<button class="btn sec large" style="margin-top:12px" data-a="creeExo">Créer un exercice${Q.q ? ` « ${esc(Q.q)} »` : ''}</button>`;
}
function ficheExo(id) {
  ouvre(() => nx(exo(id)), () => {
    const e = exo(id), f = FICHES[id], h = histo(id).at(-1), change = EXERCICES[id] && e.muscle !== EXERCICES[id].muscle;
    const p = f && !change ? f.p : GROUPE[e.muscle] || [], s = f && !change ? f.s : [];
    const li = (l) => l.map((k) => `<li>${MUSC[k][0]} <span class="doux" lang="en">${MUSC[k][1]}</span></li>`).join(''), co = e.conseils?.filter(Boolean) || [];
    return `${figure(e.fig, 'anime') || '<div class="vide">Pas de schéma. Choisis-en un en modifiant l\'exercice.</div>'}
    <div class="liste" style="margin-top:14px"><div><span class="pousse doux">Français</span><b>${esc(e.nom)}</b></div>${e.en ? `<div><span class="pousse doux">Anglais</span><b lang="en">${esc(e.en)}</b></div>` : ''}<div><span class="pousse doux">Matériel</span><b>${esc(e.mat)}</b></div>${h ? `<div><span class="doux">Dernière fois</span><b class="num pousse" style="text-align:right">${txtSets(e, h.sets)}</b></div>` : ''}</div>
    ${p.length ? `<section><h2>Muscles travaillés</h2><div class="graph">${carte(p, s)}<div class="deux muliste"><div><h3><i style="background:var(--rouge)"></i>Principaux</h3><ul>${li(p)}</ul></div>${s.length ? `<div><h3><i style="background:var(--rose)"></i>Secondaires</h3><ul>${li(s)}</ul></div>` : ''}</div></div></section>` : ''}
    ${f ? `<section><h2>Réalisation</h2><p><b>Départ.</b> ${esc(f.depart)}</p><ol class="etp">${f.etapes.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p><b>Respiration.</b> ${id === 'planche' ? 'Respire normalement, sans bloquer.' : id === 'rameur' ? 'Expire en poussant, inspire au retour.' : "Expire pendant l'effort, inspire pendant le retour."}</p></section>` : ''}
    ${co.length ? `<section><h2>Points clés</h2><ul class="etp">${co.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    ${f ? `<section><h2>Erreurs à éviter</h2><ul class="etp">${f.erreurs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    <p class="petit doux" style="margin-top:18px">Une douleur vive ou articulaire n'est pas normale : arrête l'exercice et fais-toi conseiller.</p>
    <button class="btn sec large" style="margin-top:16px" data-a="modifExo" data-id="${id}">Modifier cet exercice</button>`;
  }, { plein: 1 });
}
function formExo(e) {
  const neuf = !e; e = structuredClone(e || { id: 'x' + uid(), nom: Q?.q || '', muscle: Q?.m || 'Pectoraux', mat: 'Machine', type: 'p', pas: 2.5, min: 8, max: 12, fig: '', conseils: [] });
  const f = ouvre(neuf ? 'Nouvel exercice' : 'Modifier l\'exercice', `<form id="fexo"><label class="champ">Nom en français<input type="text" name="nom" value="${esc(e.nom)}" autocomplete="off"></label><label class="champ">Nom en anglais <span class="aide">(facultatif)</span><input type="text" name="en" value="${esc(e.en || '')}" autocomplete="off"></label>
    <div class="deux"><label class="champ">Muscle<select name="muscle">${MUSCLES.map((m) => `<option ${m === e.muscle ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="champ">Matériel<select name="mat">${MATERIEL.map((m) => `<option ${m === e.mat ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
    <label class="champ">Ce que tu notes<select name="type">${[['p', 'Poids et répétitions'], ['c', 'Répétitions au poids du corps, lest possible'], ['t', 'Durée']].map(([k, n]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="trois"><label class="champ">Min<input type="text" inputmode="numeric" name="min" value="${e.min}"></label><label class="champ">Max<input type="text" inputmode="numeric" name="max" value="${e.max}"></label><label class="champ">Palier<input type="text" inputmode="text" name="pas" value="${fr(e.pas, 2)}"></label></div>
    <p class="petit doux" style="margin-top:6px">Min et max en reps (ou secondes). Le palier est ce qu'on ajoute quand tu progresses, en kg (ou secondes).</p>
    <label class="champ">Schéma<select name="fig" data-c="figApercu"><option value="">Aucun</option>${Object.entries(FIG_NOMS).map(([k, n]) => `<option value="${k}" ${k === e.fig ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div id="figap" style="margin-top:10px">${figure(e.fig, 'anime')}</div>
    <label class="champ">Consignes <span class="aide">(une par ligne)</span><textarea name="conseils">${esc((e.conseils || []).join('\n'))}</textarea></label></form>
    ${neuf ? '' : `<button class="btn danger large" style="margin-top:14px" data-a="masqueExo" data-id="${e.id}">Retirer de la bibliothèque</button>`}`, { plein: 1, pied: '<button class="btn" data-a="valideExo">Enregistrer l\'exercice</button>' });
  f.exo = e;
}

/* ---------- Séance en cours ---------- */
let ecran = null;
async function veille(on) { try { if (on) ecran = await navigator.wakeLock?.request('screen'); else { await ecran?.release(); ecran = null; } } catch { /* non disponible */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && pile[0]?.o.live) veille(true); });
const exoLive = (it) => { const e = exo(it.exo), c = conseil(e, it); return { exo: it.exo, plan: { sets: it.sets, min: it.min, max: it.max }, sets: [...Array(it.sets)].map(() => ({ w: e.type === 't' ? 0 : c.w ?? (e.type === 'c' ? 0 : null), r: c.r, ok: false })) }; };
function lance(s, date) {
  S.encours = { id: uid(), sid: s.id, nom: s.nom, couleur: s.couleur, date, debut: Date.now(), i: 0, exos: s.items.map(exoLive) }; sauve(); live();
}
function live() {
  veille(true);
  ouvre(() => S.encours?.nom || '', () => {
    const c = S.encours; if (!c) return '';
    if (!c.exos.length) return '<div class="vide">Plus aucun exercice dans cette séance.</div><button class="btn sec large" style="margin-top:12px" data-a="lAjoute">Ajouter un exercice</button>';
    c.i = Math.min(c.i, c.exos.length - 1);
    const x = c.exos[c.i], e = exo(x.exo), k = conseil(e, x.plan), d = histo(x.exo).at(-1), w = x.sets.find((s) => !s.ok)?.w ?? x.sets.at(-1)?.w;
    return `<h1 style="font-size:26px">${esc(nx(e))}</h1><p class="doux">${nx2(e) ? `${esc(nx2(e))}<br>` : ''}${x.plan.sets} séries de ${x.plan.min} à ${x.plan.max} ${unite(e)}</p>
    <div class="conseil"><div class="ligne" style="align-items:flex-start"><div class="pousse">${e.type !== 't' && k.w != null && (k.w || e.type === 'p') ? `<p class="charge num">${e.type === 'c' ? '+' : ''}${fr(k.w, 2)}<small> kg</small></p>` : e.type === 't' ? `<p class="charge num">${duree(k.r)}</p>` : k.w === 0 ? `<p class="charge num">${k.r}<small> reps</small></p>` : ''}<p style="margin-top:8px">${esc(k.t)}</p></div>${e.fig ? `<button data-a="ficheExo" data-id="${e.id}" style="width:112px;flex:none" aria-label="Voir le schéma et les consignes">${figure(e.fig, 'anime')}<span class="petit" style="color:var(--bleu);font-weight:650">Voir la fiche</span></button>` : ''}</div>
    <div id="barre">${e.mat === 'Barre' && w ? barre(w) : ''}</div>
    <p class="petit doux num" style="margin-top:10px">${d ? `Dernière fois, le ${dateC(d.date)} : ${txtSets(e, d.sets)}` : 'Jamais fait dans l\'app.'}</p></div>
    <div class="enteteserie"><span></span><span>${e.type === 't' ? '' : e.type === 'c' ? 'Lest (kg)' : e.pas < 0 ? 'Assistance (kg)' : 'Poids (kg)'}</span><span>${e.type === 't' ? 'Secondes' : 'Reps'}</span><span></span></div>
    ${x.sets.map((s, i) => `<div class="serie ${s.ok ? 'ok' : ''}"><span class="no num">${i + 1}</span>${e.type === 't' ? '<span></span>' : pas(i, 'w', s.w, `Poids de la série ${i + 1}`)}${pas(i, 'r', s.r, `${e.type === 't' ? 'Secondes' : 'Reps'} de la série ${i + 1}`)}<button class="coche" data-a="lCoche" data-i="${i}" aria-pressed="${s.ok}" aria-label="Série ${i + 1} faite">${ic('ok')}</button></div>`).join('')}
    <div class="ligne" style="margin-top:12px"><button class="btn sec pousse" data-a="lSerie" data-n="1">+ 1 série</button>${x.sets.length > 1 ? '<button class="btn sec pousse" data-a="lSerie" data-n="-1">− 1 série</button>' : ''}</div>
    <div class="ligne entre" style="margin-top:14px;flex-wrap:wrap"><button class="lien" data-a="lRemplace">Remplacer</button><button class="lien" data-a="lAjoute">Ajouter un exercice</button><button class="lien" style="color:var(--rouge)" data-a="lRetire">Retirer</button></div>`;
  }, {
    plein: 1, live: 1, fin: () => veille(false), actions: '<button class="lien" data-a="lTermine">Terminer</button>',
    haut: () => (S.encours ? `<div class="etapes">${S.encours.exos.map((x, i) => `<button data-a="lVa" data-i="${i}" class="${x.sets.every((s) => s.ok) ? 'fait' : ''}" ${i === S.encours.i ? 'aria-current="step"' : ''} aria-label="${esc(nx(exo(x.exo)))}"></button>`).join('')}</div>` : ''),
    pied: () => { const c = S.encours; if (!c) return ''; const der = c.i >= c.exos.length - 1; return `${c.i ? `<button class="btn sec" data-a="lVa" data-i="${c.i - 1}">Précédent</button>` : `<button class="btn sec" data-a="ferme">Mettre en pause</button>`}${der ? '<button class="btn" data-a="lTermine">Terminer</button>' : `<button class="btn" data-a="lVa" data-i="${c.i + 1}">Suivant</button>`}`; },
  });
}
const pas = (i, k, v, lib) => `<span class="pas"><button data-a="lPas" data-i="${i}" data-k="${k}" data-n="-1" aria-label="Diminuer, ${lib.toLowerCase()}">−</button><input type="text" inputmode="decimal" data-c="lVal" data-i="${i}" data-k="${k}" value="${v == null ? '' : fr(v, 2)}" placeholder="0" aria-label="${lib}"><button data-a="lPas" data-i="${i}" data-k="${k}" data-n="1" aria-label="Augmenter, ${lib.toLowerCase()}">+</button></span>`;
function metVal(i, k, v) {
  const x = S.encours.exos[S.encours.i], av = x.sets[i][k];
  x.sets[i][k] = v;
  if (k === 'w') for (let j = i + 1; j < x.sets.length; j++) if (!x.sets[j].ok && x.sets[j].w === av) x.sets[j].w = v; // les séries suivantes gardent la même charge
  sauve(); dessineF(pile[0]);
}
function termine() {
  const c = S.encours, exos = c.exos.map((x) => ({ exo: x.exo, nom: nx(exo(x.exo)), sets: bonnes(x.sets).map(({ w, r }) => ({ w: w || 0, r, ok: true })) })).filter((x) => x.sets.length);
  if (!exos.length) return confirme('Aucune série validée', 'Coche au moins une série pour enregistrer. Sinon, tu peux abandonner cette séance.', 'Abandonner la séance', () => { S.encours = null; sauve(); while (pile.length) ferme(); });
  const reste = c.exos.reduce((n, x) => n + x.sets.filter((s) => !s.ok).length, 0);
  const fin = () => {
    const rec = []; S.journal = S.journal.filter((q) => q.id !== c.id);
    for (const x of exos) { const e = exo(x.exo); if (e.pas < 0) continue; const h = histo(x.exo).flatMap((q) => q.sets); if (!h.length) continue; const f = e.type === 't' || !x.sets.some((s) => s.w) ? (s) => (s.w ? 0 : s.r) : (s) => s.w, a = maxi(h, f), b = maxi(x.sets, f); if (b > a && a > 0) rec.push(`${nx(e)} : ${e.type === 't' ? duree(b) : x.sets.some((s) => s.w) ? `${fr(b, 2)} kg` : `${b} reps`}`); else if (maxi(x.sets, e1rm) > maxi(h, e1rm) + 0.1 && maxi(h, e1rm)) rec.push(`${nx(e)} : 1RM estimé ${fr(maxi(x.sets, e1rm))} kg`); }
    const j = { ...(c.coros ? { coros: c.coros } : {}), id: c.id, date: c.date, sid: c.sid, nom: c.nom, couleur: c.couleur, debut: c.debut, fin: c.fin || Date.now(), exos, rec };
    const s = seance(c.sid), avant = s && s.items.map((i) => i.exo + i.sets).join(), ap = c.exos.map((x) => x.exo + x.sets.length).join();
    const nv = c.exos.map((x) => ({ exo: x.exo, ...x.plan, sets: x.sets.length }));
    S.journal.push(j); S.encours = null; sauve(); while (pile.length) ferme();
    ouvre('Séance terminée', `<p>${duree((j.fin - j.debut) / 1000)}, ${exos.reduce((n, x) => n + x.sets.length, 0)} séries, ${fr(exos.reduce((t, x) => t + x.sets.reduce((q, z) => q + z.w * z.r, 0), 0), 0)} kg soulevés au total.</p>${rec.length ? `<section style="margin-top:18px"><h2>Nouveaux records</h2><div class="liste">${rec.map((r) => `<div>${disque('jaune', 'p')}<span>${esc(r)}</span></div>`).join('')}</div></section>` : ''}${s && avant !== ap ? `<div class="note">Tu as changé des exercices ou des séries pendant la séance.<br><button class="lien" data-a="gardeModifs">Garder ces changements pour « ${esc(s.nom)} »</button></div>` : ''}`, { pied: '<button class="btn" data-a="ferme">Fermer</button>', nv, sid: c.sid });
  };
  reste ? confirme('Terminer la séance ?', `${reste} série${reste > 1 ? 's' : ''} non cochée${reste > 1 ? 's' : ''} ne sera${reste > 1 ? 'ont' : ''} pas enregistrée${reste > 1 ? 's' : ''}.`.replace('seraont', 'seront'), 'Terminer', fin) : fin();
}

/* ---------- Aliments ---------- */
let R = null; // recherche d'aliment
const parG = (a, q) => ({ k: (a.k * q) / 100, p: (a.p * q) / 100, g: (a.g * q) / 100, l: (a.l * q) / 100 });
function chercheAliment(m) {
  R = { m, q: '', off: null, etat: '' };
  ouvre(m, () => `<div class="ligne"><input type="search" class="pousse" data-i="qAlim" value="${esc(R.q)}" placeholder="Riz, poulet, skyr…" aria-label="Rechercher un aliment" autocomplete="off" style="margin:0"><button class="btn sec" style="padding:0 14px" data-a="scanne" data-m="${m}" aria-label="Scanner un code-barres">${ic('scan')}</button></div><div id="aliste" style="margin-top:14px">${listeAlim()}</div>`, { plein: 1 });
}
const ligneAlim = (a) => `<button data-a="prendAliment" data-id="${esc(a.id)}"><span class="pousse"><span class="tronq" style="display:block">${esc(a.nom)}</span><span class="petit doux num">${a.marque ? esc(a.marque) + ', ' : ''}pour 100 g : P ${fr(a.p)}, G ${fr(a.g)}, L ${fr(a.l)}</span></span><b class="num">${fr(a.k, 0)}</b></button>`;
const connus = () => [...S.aliments, ...ALIMENTS];
const trouve = (id) => R?.off?.find((a) => a.id === id) || S.recents.find((a) => a.id === id) || connus().find((a) => a.id === id);
function listeAlim() {
  const cree = `<button class="btn sec large" style="margin-top:12px" data-a="creeAliment">Créer un aliment${R.q ? ` « ${esc(R.q)} »` : ''}</button>`;
  if (!R.q.trim()) return (S.recents.length ? `<h3 class="tsec">Récents</h3><div class="liste">${S.recents.slice(0, 25).map(ligneAlim).join('')}</div>` : '<p class="doux">Tape un aliment, ou scanne le code-barres d\'un produit.</p>') + cree;
  const v = new Set(), l = [...S.recents, ...connus()].filter((a) => contient(`${a.nom} ${a.marque || ''}`, R.q) && !v.has(a.id) && v.add(a.id)), q = norm(R.q);
  l.sort((a, b) => norm(b.nom).startsWith(q) - norm(a.nom).startsWith(q));
  return `${l.length ? `<div class="liste">${l.slice(0, 30).map(ligneAlim).join('')}</div>` : '<p class="doux">Rien dans les aliments de base.</p>'}
  ${R.off ? `<h3 style="margin:20px 0 8px">Produits du commerce</h3>${R.off.length ? `<div class="liste">${R.off.filter((a) => !v.has(a.id)).map(ligneAlim).join('')}</div><p class="petit doux" style="margin-top:8px">Données Open Food Facts, saisies par des bénévoles. Compare avec l'étiquette en cas de doute.</p>` : '<p class="doux">Aucun produit trouvé avec ce nom.</p>'}` : `<button class="btn large" style="margin-top:12px" data-a="chercheOFF" ${R.etat === 'charge' ? 'disabled' : ''}>${R.etat === 'charge' ? 'Recherche…' : 'Chercher parmi les produits du commerce'}</button>${R.etat && R.etat !== 'charge' ? `<p class="petit" style="color:var(--rouge);margin-top:8px">${esc(R.etat)}</p>` : ''}`}${cree}`;
}
function deOFF(p) {
  const n = p.nutriments || {}, k = n['energy-kcal_100g'] ?? (n['energy-kj_100g'] ?? n.energy_100g) / 4.184;
  const nom = p.product_name_fr || p.product_name; if (!nom || !Number.isFinite(+k)) return null;
  const mq = Array.isArray(p.brands) ? p.brands.join(', ') : p.brands || '';
  return { id: 'o:' + p.code, nom, marque: mq.replace(/\b[a-z]{2}:/g, '').split(',')[0].trim(), k: +k, p: +n.proteins_100g || 0, g: +n.carbohydrates_100g || 0, l: +n.fat_100g || 0, portion: nb(p.serving_quantity) || 100, lib: nb(p.serving_quantity) ? '1 portion' : '' };
}
const CH = 'code,product_name,product_name_fr,brands,serving_quantity,nutriments';
async function get(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok && r.status !== 404) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
async function rechercheOFF(q) {
  const e = encodeURIComponent(q);
  try { return (await get(`https://search.openfoodfacts.org/search?q=${e}&langs=fr&page_size=24&fields=${CH}`)).hits; }
  catch { return (await get(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${e}&search_simple=1&action=process&json=1&page_size=24&lc=fr&fields=${CH}`)).products; }
}
const HORS = "Open Food Facts ne répond pas. Vérifie ta connexion et réessaie, ou crée l'aliment à la main.";
function quantite(a, entree) {
  let q = entree?.q ?? a.portion ?? 100;
  const f = ouvre(a.nom, `${a.marque ? `<p class="doux">${esc(a.marque)}</p>` : ''}<label class="champ">Quantité (g ou ml)<input type="text" inputmode="decimal" data-i="qte" value="${fr(q)}" style="font-size:26px;font-weight:750"></label>
  <div class="puces replie" style="margin-top:10px">${a.lib && a.portion ? [0.5, 1, 2].map((m) => `<button class="puce" data-a="qtePuce" data-n="${a.portion * m}">${m === 1 ? esc(a.lib) : m === 2 ? 'Double' : 'Moitié'} : ${fr(a.portion * m)} g</button>`).join('') : [50, 100, 150, 200].map((n) => `<button class="puce" data-a="qtePuce" data-n="${n}">${n} g</button>`).join('')}</div><div id="apercu" class="note"></div>
  <label class="champ">Repas<select id="qMom">${MOMENTS.map((m) => `<option ${m === (entree?.m || R?.m) ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`,
  { pied: `${entree ? '<button class="btn sec" data-a="supprAliment">Supprimer</button>' : ''}<button class="btn" data-a="valideQte">${entree ? 'Enregistrer' : 'Ajouter au repas'}</button>` });
  f.a = a; f.entree = entree; apercu(f);
}
function apercu(f) { const q = nb($('[data-i=qte]', f.d).value) || 0, m = parG(f.a, q); f.q = q; $('#apercu', f.d).innerHTML = `<b class="num">${fr(m.k, 0)} kcal</b><br><span class="num">Protéines ${fr(m.p)} g, glucides ${fr(m.g)} g, lipides ${fr(m.l)} g</span>`; }
function formAliment(o = {}) {
  const f = ouvre('Nouvel aliment', `${o.txt ? `<p>${esc(o.txt)}</p>` : ''}<p class="doux">Recopie l'étiquette, valeurs pour 100 g.</p><form id="falim"><label class="champ">Nom<input type="text" name="nom" value="${esc(o.nom || '')}" autocomplete="off"></label><div class="deux"><label class="champ">Énergie (kcal)<input type="text" inputmode="decimal" name="k"></label><label class="champ">Protéines (g)<input type="text" inputmode="decimal" name="p"></label><label class="champ">Glucides (g)<input type="text" inputmode="decimal" name="g"></label><label class="champ">Lipides (g)<input type="text" inputmode="decimal" name="l"></label></div><label class="champ">Une portion pèse (g)<input type="text" inputmode="decimal" name="portion" value="100"></label></form>`, { pied: '<button class="btn" data-a="valideAliment">Enregistrer l\'aliment</button>' });
  f.code = o.code;
}

/* scan */
let flux = null, zx = null;
const chargeZX = () => (zx ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'zxing.js'; s.onload = () => { ZXingWASM.prepareZXingModule({ overrides: { locateFile: (p) => new URL(p.endsWith('.wasm') ? 'zxing_reader.wasm' : p, document.baseURI).href } }); ok(ZXingWASM); }; s.onerror = () => { zx = null; ko(new Error('scan')); }; document.head.append(s); }));
const decode = async (img) => (await (await chargeZX()).readBarcodes(img, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 })).find((r) => r.isValid && r.text)?.text;
function stopScan() { flux?.getTracks().forEach((t) => t.stop()); flux = null; }
async function scanne(m) {
  if (!R || pile.at(-1)?.titre !== m) R = { m, q: '', off: null, etat: '' }; R.m = m;
  let actif = true;
  const f = ouvre('Scanner un produit', `<div class="scan"><video playsinline muted autoplay></video></div><p id="scantxt" class="doux" style="margin-top:12px">Place le code-barres dans le cadre.</p><label class="btn sec large" style="margin-top:12px;cursor:pointer">Prendre une photo du code<input type="file" accept="image/*" capture="environment" data-c="photoCode" hidden></label><label class="champ">Ou tape les chiffres<span class="ligne" style="margin-top:6px"><input type="text" class="pousse" inputmode="numeric" id="codeman" style="margin:0" autocomplete="off"><button class="btn sec" data-a="codeMain">Chercher</button></span></label>`, { fin: () => { actif = false; stopScan(); } });
  f.stop = () => { actif = false; };
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (!actif) return s.getTracks().forEach((t) => t.stop());
    flux = s; const v = $('video', f.d); v.srcObject = s; await v.play();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    while (actif) {
      if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); const c = await decode(cx.getImageData(0, 0, cv.width, cv.height)); if (c && actif) { actif = false; navigator.vibrate?.(60); return produit(c); } }
      await new Promise((r) => setTimeout(r, 180));
    }
  } catch (e) { if (actif && $('#scantxt', f.d)) { $('.scan', f.d).remove(); $('#scantxt', f.d).textContent = e.name === 'NotAllowedError' ? "L'accès à la caméra est refusé. Autorise-le dans Réglages > Apps > Safari > Appareil photo, ou prends une photo du code." : 'La caméra ne démarre pas ici. Prends une photo du code ou tape les chiffres.'; } }
}
async function produit(code) {
  const f = pile.at(-1); f.stop?.(); code = code.replace(/\D/g, ''); const t = $('#scantxt', f.d); if (t) t.textContent = `Recherche du produit ${code}…`;
  const fini = () => { if (pile.at(-1) === f) ferme(); };
  const loc = [...S.aliments, ...S.recents].find((a) => a.id === 'o:' + code || a.code === code);
  if (loc) { fini(); return quantite(loc); }
  try {
    const r = await get(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${CH}`); if (!pile.includes(f)) return;
    const a = r.product && deOFF({ ...r.product, code }); fini();
    if (a) quantite(a); else formAliment({ code, nom: r.product?.product_name || '', txt: `Le produit ${code} n'a pas de valeurs nutritionnelles dans Open Food Facts. Crée-le une fois, il sera reconnu au prochain scan.` });
  } catch { if (pile.includes(f)) { fini(); formAliment({ code, txt: HORS }); } }
}

/* ---------- Activités, poids, objectifs, réglages ---------- */
function formActivite(a, sid) {
  const s = sid && seance(sid), n = a || { id: uid(), date: V.date, sport: s ? { course: 'Course à pied', crossfit: 'CrossFit / HIIT' }[s.type] || 'Autre' : 'Course à pied', dist: s?.dist * 1000 || 0, dur: s?.dur * 60 || 0, sid, nom: s?.nom, couleur: s?.couleur };
  const h = Math.floor(n.dur / 3600), m = Math.floor((n.dur % 3600) / 60), x = n.dur % 60;
  const f = ouvre(a ? 'Modifier l\'activité' : s ? s.nom : 'Saisir une activité', `<form id="fact"><div class="deux"><label class="champ">Sport<select name="sport">${SPORTS.map((q) => `<option ${q === n.sport ? 'selected' : ''}>${q}</option>`).join('')}</select></label><label class="champ">Date<input type="date" name="date" value="${n.date}"></label></div>
  <div class="trois"><label class="champ">Heures<input type="text" inputmode="numeric" name="h" value="${h || ''}" placeholder="0"></label><label class="champ">Minutes<input type="text" inputmode="numeric" name="m" value="${m || ''}" placeholder="0"></label><label class="champ">Secondes<input type="text" inputmode="numeric" name="x" value="${x || ''}" placeholder="0"></label></div>
  <div class="deux"><label class="champ">Distance (km)<input type="text" inputmode="decimal" name="dist" value="${n.dist ? fr(n.dist / 1000, 2) : ''}"></label><label class="champ">Fréq. cardiaque (bpm)<input type="text" inputmode="numeric" name="fc" value="${n.fc || ''}"></label><label class="champ">Dénivelé + (m)<input type="text" inputmode="numeric" name="dplus" value="${n.dplus || ''}"></label><label class="champ">Énergie (kcal)<input type="text" inputmode="numeric" name="kcal" value="${n.kcal || ''}"></label></div>
  <label class="champ">Score <span class="aide">(CrossFit : temps, tours ou reps)</span><input type="text" name="score" value="${esc(n.score || '')}" placeholder="7 tours + 5"></label><label class="champ">Notes<textarea name="notes" placeholder="Sensations, WOD, parcours…">${esc(n.notes || (s?.type === 'crossfit' ? s.texte : '') || '')}</textarea></label></form>`, { plein: 1, pied: '<button class="btn" data-a="valideActivite">Enregistrer l\'activité</button>' });
  f.act = n;
}
function rattache(a) { // relie l'activité à la séance prévue du même jour et du même type
  const t = { 'Course à pied': 'course', 'CrossFit / HIIT': 'crossfit', Fitness: 'crossfit' }[a.sport], s = t && prevues(a.date).find((q) => q.type === t && !faite(a.date, q));
  if (s) Object.assign(a, { sid: s.id, nom: s.nom, couleur: s.couleur });
  return a;
}
function objectifs() {
  const p = S.profil;
  ouvre('Mes objectifs', `<form id="fobj"><div class="deux"><label class="champ">Sexe<select name="sexe"><option value="h" ${p.sexe === 'h' ? 'selected' : ''}>Homme</option><option value="f" ${p.sexe === 'f' ? 'selected' : ''}>Femme</option></select></label><label class="champ">Âge<input type="text" inputmode="numeric" name="age" value="${p.age || ''}"></label><label class="champ">Taille (cm)<input type="text" inputmode="numeric" name="taille" value="${p.taille || ''}"></label><label class="champ">Poids (kg)<input type="text" inputmode="decimal" name="kg" value="${fr(S.poids.at(-1)?.kg ?? p.kg)}"></label></div>
  <label class="champ">Activité sur une semaine normale<select name="act">${[[1.2, 'Assis, presque pas de sport'], [1.375, '1 à 3 séances'], [1.55, '3 à 5 séances'], [1.725, '6 séances ou plus'], [1.9, 'Sport intense et métier physique']].map(([k, n]) => `<option value="${k}" ${+p.act === k ? 'selected' : !p.act && k === 1.55 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="champ">But<select name="but">${[['maintien', 'Garder mon poids'], ['masse', 'Prendre du muscle (+10 %)'], ['seche', 'Perdre du gras doucement (−15 %)']].map(([k, n]) => `<option value="${k}" ${p.but === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></form>
  <button class="btn sec large" style="margin-top:16px" data-a="calcule">Calculer</button><p id="objtxt" class="note" ${S.objectif?.txt ? '' : 'hidden'}>${esc(S.objectif?.txt || '')}</p>
  <form id="fobj2"><div class="deux">${[['k', 'Calories (kcal)'], ['p', 'Protéines (g)'], ['g', 'Glucides (g)'], ['l', 'Lipides (g)']].map(([k, n]) => `<label class="champ">${n}<input type="text" inputmode="numeric" name="${k}" value="${S.objectif?.[k] ?? ''}"></label>`).join('')}</div></form><p class="petit doux" style="margin-top:10px">Estimation avec la formule de Mifflin-St Jeor. Ajuste-la selon l'évolution de ton poids sur 2 à 3 semaines. Elle ne remplace pas l'avis d'un professionnel de santé.</p>`, { plein: 1, pied: '<button class="btn" data-a="valideObjectifs">Enregistrer mes objectifs</button>' });
}
const champs = (id) => Object.fromEntries(new FormData($(id)));
function reglages() {
  ouvre('Réglages', () => `<div class="liste"><button data-a="objectifs"><span class="pousse">Objectifs de calories et macros<br><span class="petit doux num">${S.objectif ? `${fr(S.objectif.k, 0)} kcal par jour` : 'Pas encore calculés'}</span></span>${ic('d')}</button><button data-a="biblio"><span class="pousse">Tous les exercices</span>${ic('d')}</button><button data-a="rappels"><span class="pousse">Rappels sur l'iPhone</span>${ic('d')}</button></div>
  <section><h2>Barre et disques</h2><label class="champ" style="margin-top:0">Poids de la barre (kg)<input type="text" inputmode="decimal" data-c="rBarre" value="${fr(S.regl.barre)}"></label><p class="petit doux" style="margin:12px 0 8px">Disques disponibles dans ta salle (kg)</p><div class="puces replie">${[25, 20, 15, 10, 5, 2.5, 2, 1.25, 1].map((d) => `<button class="puce num" data-a="rDisque" data-n="${d}" aria-pressed="${S.regl.disques.includes(d)}">${fr(d, 2)}</button>`).join('')}</div></section>
  <section><h2>Noms des exercices</h2><div class="puces replie">${[['en', 'Anglais'], ['fr', 'Français']].map(([k, n]) => `<button class="puce" data-a="rLangue" data-k="${k}" aria-pressed="${(S.regl.langue || 'en') === k}">${n}</button>`).join('')}</div></section>
  <section><h2>Apparence</h2><div class="puces replie">${[['auto', 'Comme l\'iPhone'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, n]) => `<button class="puce" data-a="rTheme" data-k="${k}" aria-pressed="${S.regl.theme === k}">${n}</button>`).join('')}</div></section>
  <section><h2>Sauvegarde</h2><p>Tes données restent uniquement sur cet iPhone. Exporte une sauvegarde de temps en temps dans Fichiers ou iCloud Drive.</p><p class="petit doux" style="margin:8px 0 12px">${S.regl.sauvegarde ? `Dernière sauvegarde : ${dateL(S.regl.sauvegarde).toLowerCase()}` : 'Aucune sauvegarde pour le moment.'}</p><div class="ligne"><button class="btn pousse" data-a="exporte">Exporter</button><label class="btn sec pousse" style="cursor:pointer">Restaurer<input type="file" accept=".json,application/json" data-c="restaure" hidden></label></div></section>
  <section><h2>COROS</h2><div id="rcoros">${rCoros()}</div></section>
  <section><h2>Importer un fichier d'activité</h2><p>Pour une activité ancienne ou une autre montre : fichier .fit, .tcx ou .gpx. Tu peux en sélectionner plusieurs.</p><button class="btn sec large" style="margin-top:12px" data-a="importe">Choisir des fichiers</button></section>
  <p class="petit doux" style="margin-top:28px">Produits du commerce : Open Food Facts, licence ODbL. Aliments de base : valeurs moyennes indicatives.</p>`, { plein: 1 });
  if (!Coros.connecte()) Coros.enAttente().then((v) => { const e = $('#coroscolle'); if (e && v) e.hidden = false; }).catch(() => {});
}

/* Rappels : fichier calendrier (.ics) à ajouter dans l'app Calendrier, qui envoie les alertes */
const JICS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
function rappels() {
  const r = { h: {}, avant: '30', repas: '', pesee: '', sauv: true, ...S.rappels }, js = JOURS.map((j, i) => [i, j, (S.semaine[i] || []).map(seance).filter(Boolean)]).filter((x) => x[2].length);
  ouvre('Rappels', `<p>Fonte prépare un calendrier, et ton iPhone t'envoie les alertes, même quand l'app est fermée.</p><form id="frap">
  ${js.length ? `<h3 style="margin-top:20px">Heure de tes séances</h3>${js.map(([i, j, l]) => `<label class="champ">${j} <span class="aide">${esc(l.map((s) => s.nom).join(', '))}</span><input type="time" name="h${i}" value="${r.h[i] || '18:00'}"></label>`).join('')}
  <label class="champ">Me prévenir<select name="avant">${[['0', "À l'heure de la séance"], ['15', '15 min avant'], ['30', '30 min avant'], ['60', '1 h avant'], ['120', '2 h avant']].map(([k, n]) => `<option value="${k}" ${k === r.avant ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : '<div class="note">Place d\'abord des séances dans ta semaine type pour recevoir leurs rappels.</div>'}
  <h3 style="margin-top:24px">Autres rappels <span class="doux" style="font-weight:400">(vide = aucun)</span></h3><div class="deux"><label class="champ">Noter mes repas<input type="time" name="repas" value="${r.repas}"></label><label class="champ">Me peser le lundi<input type="time" name="pesee" value="${r.pesee}"></label></div>
  <label class="ligne" style="margin-top:18px;min-height:44px"><input type="checkbox" name="sauv" ${r.sauv ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--bleu)"> Exporter une sauvegarde chaque 1er du mois</label></form>
  <h3 style="margin-top:22px">Ensuite, sur l'iPhone</h3><ol style="padding-left:22px;margin:8px 0">${['Choisis « Enregistrer dans Fichiers ».', 'Ouvre l\'app Fichiers et touche « fonte-rappels ».', 'Ajoute tous les événements, de préférence dans un calendrier à part nommé « Fonte ».'].map((x) => `<li style="margin:6px 0">${x}</li>`).join('')}</ol><p class="petit doux">Si tu changes ta semaine plus tard, supprime ce calendrier « Fonte » et recommence, pour éviter les doublons.</p>`, { plein: 1, pied: '<button class="btn" data-a="valideRappels">Créer le calendrier</button>' });
}
function icsRappels(r) {
  const tz = (d, h) => `${d.replace(/-/g, '')}T${h.replace(':', '')}00`, t = auj(), out = [], st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const tx = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const plie = (l) => { const o = []; let c = ''; for (const ch of l) { if (new TextEncoder().encode(c + ch).length > 73) { o.push(c); c = ' '; } c += ch; } o.push(c); return o.join('\r\n'); };
  const ev = (id, d, h, titre, o = {}) => out.push('BEGIN:VEVENT', `UID:${id}@fonte`, `DTSTAMP:${st}`, `DTSTART:${tz(d, h)}`, `DURATION:PT${o.min || 10}M`, ...(o.regle ? [`RRULE:${o.regle}`] : []), ...(o.sauf || []).map((x) => `EXDATE:${tz(x, h)}`), `SUMMARY:${tx(titre)}`, ...(o.desc ? [`DESCRIPTION:${tx(o.desc)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tx(titre)}`, `TRIGGER:${o.avant > 0 ? '-' : ''}PT${o.avant || 0}M`, 'END:VALARM', 'END:VEVENT');
  const proch = (j) => plus(t, (j - numJour(t) + 7) % 7), av = +r.avant, exc = Object.keys(S.exceptions).filter((d) => d >= t);
  const desc = (s) => (s.type === 'muscu' ? s.items.map((i) => `${nx(exo(i.exo))} ${i.sets} x ${i.min}-${i.max}`).join('\n') : s.texte || '');
  for (let j = 0; j < 7; j++) for (const s of new Set((S.semaine[j] || []).map(seance).filter(Boolean))) ev(`s-${j}-${s.id}`, proch(j), r.h[j] || '18:00', s.nom, { min: s.type !== 'muscu' && s.dur ? Math.round(s.dur) : 60, regle: `FREQ=WEEKLY;BYDAY=${JICS[j]}`, avant: av, desc: desc(s), sauf: exc.filter((d) => numJour(d) === j && !S.exceptions[d].includes(s.id)) });
  for (const d of exc) for (const id of S.exceptions[d]) { const s = seance(id); if (s && !(S.semaine[numJour(d)] || []).includes(id)) ev(`x-${d}-${id}`, d, r.h[numJour(d)] || '18:00', s.nom, { min: 60, avant: av, desc: desc(s) }); }
  if (r.repas) ev('repas', t, r.repas, 'Noter mes repas', { regle: 'FREQ=DAILY' });
  if (r.pesee) ev('pesee', proch(0), r.pesee, 'Me peser', { regle: 'FREQ=WEEKLY;BYDAY=MO' });
  if (r.sauv) { const [a, m, q] = t.split('-').map(Number); ev('sauvegarde', q === 1 ? t : iso(new Date(a, m, 1, 12)), '19:00', 'Exporter une sauvegarde de Fonte', { regle: 'FREQ=MONTHLY;BYMONTHDAY=1' }); }
  return out.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fonte//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Fonte', ...out, 'END:VCALENDAR'].map(plie).join('\r\n') + '\r\n' : null;
}
async function valideRappels() {
  const v = champs('#frap'), r = { h: { ...S.rappels?.h }, avant: v.avant ?? '30', repas: v.repas, pesee: v.pesee, sauv: !!v.sauv }; for (let i = 0; i < 7; i++) if (v['h' + i]) r.h[i] = v['h' + i];
  S.rappels = r; sauve(); const c = icsRappels(r); if (!c) return toast('Choisis au moins un rappel.');
  try { await partage(new File([c], 'fonte-rappels.ics', { type: 'text/calendar' })); } catch (e) { if (e.name !== 'AbortError') toast("Le fichier n'a pas pu être créé. Réessaie."); }
}
async function partage(f) {
  if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
/* ---------- COROS ---------- */
const kv = {
  get: async (k) => { const d = await bdd; return new Promise((ok, ko) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); },
  put: async (k, v) => { const d = await bdd; return new Promise((ok, ko) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); },
  del: async (k) => { const d = await bdd; return new Promise((ok, ko) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); },
};
const HEURE = 3600000, sync = { cours: false, err: '', brut: {} };
const ymd = (d) => d.replace(/-/g, '');
const ilYa = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${dateC(iso(new Date(t)))}`; };
const memeActivite = (a, x) => a.date === x.date && a.sport === x.sport && ((a.debut && x.debut && Math.abs(a.debut - x.debut) < 180000) || (a.dur > 0 && Math.abs(a.dur - x.dur) <= Math.max(30, a.dur * 0.03) && Math.abs(a.dist - x.dist) <= Math.max(100, a.dist * 0.03)));
// Lit les jours récents et les nouvelles activités. Automatique : au plus une fois par heure, comme le demande COROS.
async function synchronise(auto) {
  if (!Coros.connecte() || sync.cours || navigator.onLine === false) { if (!auto && !sync.cours) toast(Coros.connecte() ? 'Pas de connexion internet.' : "Connecte d'abord COROS dans les réglages."); return; }
  if (auto && Date.now() - Math.max(S.coros.maj, sync.essai || 0) < HEURE) return;
  sync.cours = true; sync.err = ''; sync.essai = Date.now(); majCoros();
  const c = S.coros, t = auj(), premier = !c.maj, depuis = premier ? plus(t, -29) : plus(iso(new Date(c.maj)), -2), arg = { startDate: ymd(premier ? plus(t, -13) : depuis), endDate: ymd(t) }, soucis = [];
  const lit1 = async (cle, nom, a, fn) => { try { const x = await Coros.outil(nom, a); sync.brut[cle] = x; return fn(x); } catch (e) { if (e.fini || e.reseau) throw e; soucis.push(e.message); sync.brut[cle] = `Erreur : ${e.message}`; return null; } };
  let nv = 0;
  try {
    let lus = 0;
    for (const [cle, nom, a, fn] of [['Pas et calories', 'queryDailyHealthData', { ...arg, metrics: 'steps' }, Coros.lisPas], ['Fréquence cardiaque', 'queryDailyHealthData', { ...arg, metrics: 'heartRate' }, Coros.lisCoeur], ['Sommeil', 'querySleepOverview', arg, Coros.lisSommeil]]) {
      const x = await lit1(cle, nom, a, fn); if (!x) continue; if (!Object.keys(x).length && cle === 'Pas et calories') soucis.push('Les pas et calories sont dans un format que Fonte ne reconnaît pas.');
      for (const [d, o] of Object.entries(x)) if (d <= t) { S.sante[d] = { ...S.sante[d], ...o }; lus++; }
    }
    const l = await lit1('Activités', 'querySportRecords', { startDate: ymd(depuis), endDate: ymd(t), limit: 60 }, Coros.lisActivites) || [];
    const vus = new Set([...c.ignores, ...S.activites.map((a) => a.labelId), ...S.journal.map((q) => q.coros?.labelId)].filter(Boolean));
    for (const x of l) {
      if (vus.has(x.labelId)) continue;
      const j = x.sport === 'Musculation' && S.journal.find((q) => q.date === x.date && !q.coros && (!x.debut || (x.debut < q.fin + HEURE && x.debut + x.dur * 1000 > q.debut - HEURE)));
      if (j) { j.coros = { labelId: x.labelId, code: x.code, dur: x.dur }; continue; } // séance déjà notée dans Fonte : on y ajoute les données de la montre
      const deja = S.activites.find((a) => !a.labelId && memeActivite(a, x));
      if (deja) { deja.labelId = x.labelId; continue; }
      S.activites.push(rattache({ id: uid(), date: x.date, sport: x.sport, debut: x.debut || jourD(x.date).getTime(), dist: x.dist, dur: x.dur, kcal: 0, fc: 0, fcmax: 0, dplus: 0, source: 'coros', labelId: x.labelId, code: x.code, det: 0 })); nv++;
    }
    const reste = [...S.activites.filter((a) => a.det === 0), ...S.journal.map((q) => q.coros).filter((q) => q && !q.det)].slice(-12);
    for (const a of reste) { const d = await lit1('Dernière activité', 'queryActivitySummary', { labelId: a.labelId, sportType: a.code }, Coros.lisResume); if (d) { for (const k in d) if (d[k]) a[k] = d[k]; a.det = 1; } }
    if (lus || l.length || !soucis.length) c.maj = Date.now(); if (soucis.length) sync.err = soucis[0];
  } catch (e) { sync.err = e instanceof Coros.ErreurCoros ? e.message : 'La synchro a échoué. Réessaie.'; if (!(e instanceof Coros.ErreurCoros)) console.error(e); }
  sync.cours = false; sauve(); if (!pile.length) rend(); else majCoros();
  if (!auto) toast(sync.err ? 'Synchro incomplète' : nv ? `COROS à jour, ${nv} nouvelle${nv > 1 ? 's' : ''} activité${nv > 1 ? 's' : ''}` : 'COROS à jour');
}
function majCoros() { for (const [id, f] of [['montre', () => vMontre(V.date)], ['rcoros', rCoros]]) { const e = document.getElementById(id); if (e) e.innerHTML = f(); } }
function vMontre(d) {
  if (!Coros.connecte()) return '';
  const x = S.sante[d] || {}, c = [['Pas', x.pas != null && fr(x.pas, 0)], ['Calories', x.kcal != null && `${fr(x.kcal, 0)}<small> kcal</small>`], ['Sommeil', x.som && `${Math.floor(x.som / 60)} h ${String(x.som % 60).padStart(2, '0')}`, x.score && `score ${x.score}`], ['Cœur au repos', x.repos && `${x.repos}<small> bpm</small>`]];
  return `<div class="ligne entre tsec"><h2>Ma montre</h2><button class="lien petit" data-a="syncCoros" ${sync.cours ? 'disabled' : ''}>${sync.cours ? 'Synchro…' : 'Actualiser'}</button></div><div class="montre">${c.map(([n, v, p]) => `<div><span class="petit doux">${n}</span><b class="num">${v || '–'}</b>${p ? `<span class="petit doux">${p}</span>` : ''}</div>`).join('')}</div>
  <p class="petit doux" style="margin-top:8px">${sync.err ? `<span style="color:var(--rouge)">${esc(sync.err)}</span>` : S.coros.maj ? `Données COROS, lues ${ilYa(S.coros.maj)}.` : 'Première lecture en cours.'}</p>`;
}
function rCoros() {
  if (!Coros.connecte()) return `<p>Affiche tes pas, calories, sommeil et fréquence cardiaque, et récupère tes activités toutes seules.</p><p class="petit doux" style="margin:8px 0 12px">Fonte lit ces données et les garde uniquement sur cet iPhone. Elle ne modifie jamais ton compte COROS.</p><button class="btn large" data-a="connecteCoros">Connecter COROS</button><p id="corostxt" class="note" hidden></p><div id="coroscolle" hidden><label class="champ">COROS s'est ouvert dans Safari ? Colle ici l'adresse de la page de fin<input type="text" id="corosurl" autocomplete="off" autocapitalize="off"></label><button class="btn sec large" style="margin-top:10px" data-a="colleCoros">Terminer la connexion</button></div>`;
  return `<p><b>COROS est connecté.</b> ${S.coros.maj ? `Dernière lecture ${ilYa(S.coros.maj)}.` : ''}</p><p class="petit doux" style="margin:6px 0 12px">Synchro automatique à l'ouverture, au plus une fois par heure. Ta montre doit d'abord s'être synchronisée avec l'app COROS.</p>${sync.err ? `<div class="note" style="margin-bottom:12px">${esc(sync.err)}</div>` : ''}<div class="ligne"><button class="btn pousse" data-a="syncCoros" ${sync.cours ? 'disabled' : ''}>${sync.cours ? 'Synchro…' : 'Actualiser'}</button><button class="btn danger pousse" data-a="deconnecteCoros">Déconnecter</button></div>${Object.keys(sync.brut).length ? '<button class="lien" data-a="brutCoros">Voir les réponses de COROS</button>' : ''}`;
}
async function connecteCoros(d, b) {
  const e = $('#corostxt'); b.disabled = true; e.hidden = false; e.textContent = 'Ouverture de la page COROS…';
  try { const u = await Coros.prepare(); if (attente) await ecrit(); $('#coroscolle').hidden = false; e.textContent = 'Connecte-toi sur la page COROS, puis accepte.'; location.href = u; } catch (x) { e.textContent = x.message; }
  b.disabled = false;
}
async function finCoros(adresse) {
  sync.lien = true;
  try { await Coros.termine(adresse); S.coros.maj = 0; sauve(); toast('COROS est connecté'); if (pile.length) majCoros(); else rend(); synchronise(false); }
  catch (e) {
    if (e.ailleurs) ouvre('Dernière étape', `<p>COROS s'est ouvert en dehors de l'app Fonte. Copie cette adresse, puis dans l'app : roue dentée > COROS > « Terminer la connexion ».</p><textarea id="adr" readonly style="margin-top:12px">${esc(adresse)}</textarea>`, { pied: '<button class="btn" data-a="copie" data-id="adr">Copier l\'adresse</button>' });
    else ouvre('Connexion à COROS', `<p>${esc(e.message)}</p>`, { pied: '<button class="btn" data-a="ferme">Fermer</button>' });
  }
  sync.lien = false;
}
const brutCoros = () => ouvre('Réponses de COROS', `<p>Si une donnée manque ou semble fausse, copie ce texte et envoie-le à Claude pour corriger la lecture. Il contient tes données de santé récentes : retire ce que tu ne veux pas partager.</p><textarea id="brut" style="margin-top:12px;min-height:46vh;font-size:14px">${esc(Object.entries(sync.brut).map(([k, v]) => `### ${k}\n${v}`).join('\n\n'))}</textarea>`, { plein: 1, pied: '<button class="btn" data-a="copie" data-id="brut">Copier</button>' });
const copie = async (d) => { const t = document.getElementById(d.id); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } toast('Copié'); };

/* ---------- Actions ---------- */
const lx = () => S.encours.exos[S.encours.i];
const A = {
  reglagesCoros: () => { reglages(); $('#rcoros').parentElement.scrollIntoView(); },
  ferme, confirme: () => { const fn = pile.at(-1).o.ok; ferme(); fn(); },
  onglet: (d) => { V.tab = d.k; if (d.k === 'jour') V.date = auj(); if (d.k === 'repas') V.repas = auj(); rend(); scrollTo(0, 0); },
  jour: (d) => { V.date = d.d; rend(); }, bouge: (d) => { V.date = plus(V.date, +d.n); rend(); }, bougeRepas: (d) => { V.repas = plus(V.repas, +d.n); rend(); },
  reglages, objectifs, biblio: () => choixExo(null, false),
  // semaine
  choisitJour: (d) => choixSeance(`Ajouter le ${JOURS[d.j].toLowerCase()}`, (id) => { (S.semaine[d.j] ||= []).push(id); sauve(); }),
  retireJour: (d) => { const l = S.semaine[d.j], i = l.indexOf(d.id); l.splice(i, 1); sauve(); rend(); },
  prendSeance: (d) => { const fn = pile.at(-1).o.ok; ferme(); fn(d.id); rend(); },
  ajouteJour: () => choixSeance('Faire quelle séance ?', (id) => { S.exceptions[V.date] = [...prevues(V.date).map((s) => s.id), id]; sauve(); }),
  deplace: (d) => { const l = lundi(V.date); ouvre('Déplacer cette semaine', `<p class="doux" style="margin-bottom:12px">Seule cette semaine change.</p><div class="liste">${JOURS.map((j, i) => plus(l, i)).filter((x) => x !== V.date).map((x) => `<button data-a="deplaceVers" data-d="${x}"><span class="pousse">${dateL(x)}</span><span class="petit doux">${esc(prevues(x).map((s) => s.nom).join(', ')) || 'Repos'}</span></button>`).join('')}<button data-a="deplaceVers" data-d=""><span style="color:var(--rouge);font-weight:650">Sauter cette séance</span></button></div>`, { id: d.id }); },
  deplaceVers: (d) => { const id = pile.at(-1).o.id, a = prevues(V.date).map((s) => s.id); a.splice(a.indexOf(id), 1); if (d.d) S.exceptions[d.d] = [...prevues(d.d).map((s) => s.id), id]; S.exceptions[V.date] = a; sauve(); if (d.d) V.date = d.d; ferme(); toast(d.d ? `Séance déplacée au ${dateL(d.d).toLowerCase()}` : 'Séance sautée'); },
  vueSante: (d) => { V.sante = d.k; rend(); },
  vueSem: (d) => { V.sem = d.k; if (d.k === 'mois') V.mois = auj().slice(0, 7); rend(); scrollTo(0, 0); },
  bougeMois: (d) => { const [a, m] = V.mois.split('-').map(Number); V.mois = iso(new Date(a, m - 1 + +d.n, 1, 12)).slice(0, 7); rend(); },
  ouvreJour: (d) => { V.tab = 'jour'; V.date = d.d; rend(); scrollTo(0, 0); },
  rappels, valideRappels, connecteCoros, brutCoros, copie, syncCoros: () => synchronise(false), colleCoros: async () => { const v = $('#corosurl').value; if (!v.trim()) return toast('Colle d\'abord l\'adresse.'); await finCoros(v); },
  deconnecteCoros: () => confirme('Déconnecter COROS ?', 'Fonte ne lira plus tes données. Celles déjà récupérées restent dans l\'app.', 'Déconnecter', async () => { await Coros.deconnecte(); sync.err = ''; sync.brut = {}; rafraichit(); }),
  rLangue: (d) => { S.regl.langue = d.k; sauve(); rafraichit(); },
  // éditeur
  nouvelleSeance: () => editeur({ id: 's' + uid(), nom: '', couleur: Object.keys(COUL)[S.seances.length % 6], type: 'muscu', items: [], texte: '' }),
  editeSeance: (d) => editeur(seance(d.id)),
  eCouleur: (d) => { E.couleur = d.k; rafraichit(); }, eModele: (d) => { E.items = MODELES[d.k].map(planDe); if (!E.nom) E.nom = d.k; rafraichit(); },
  eAjoute: () => choixExo((ids) => { E.items.push(...ids.map(planDe)); rafraichit(); }, true),
  eMonte: (d) => { const i = +d.i; [E.items[i - 1], E.items[i]] = [E.items[i], E.items[i - 1]]; rafraichit(); }, eDescend: (d) => A.eMonte({ i: +d.i + 1 }),
  ePlan: (d) => { const it = E.items[d.i], e = exo(it.exo); ouvre(nx(e), `<form id="fplan" class="trois"><label class="champ">Séries<input type="text" inputmode="numeric" name="sets" value="${it.sets}"></label><label class="champ">${e.type === 't' ? 'Sec.' : 'Reps'} min<input type="text" inputmode="numeric" name="min" value="${it.min}"></label><label class="champ">${e.type === 't' ? 'Sec.' : 'Reps'} max<input type="text" inputmode="numeric" name="max" value="${it.max}"></label></form><p class="petit doux" style="margin-top:8px">Quand toutes tes séries atteignent le max, l'app conseille de monter la charge.</p><div class="ligne" style="margin-top:14px"><button class="btn sec pousse" data-a="pRemplace">Remplacer</button><button class="btn danger pousse" data-a="pRetire">Retirer</button></div>`, { pied: '<button class="btn" data-a="pValide">Enregistrer</button>', i: +d.i }); },
  pValide: () => { const v = champs('#fplan'), it = E.items[pile.at(-1).o.i], mn = Math.max(1, Math.round(nb(v.min) || it.min)); Object.assign(it, { sets: Math.min(20, Math.max(1, Math.round(nb(v.sets) || 3))), min: mn, max: Math.max(mn, Math.round(nb(v.max) || it.max)) }); ferme(); rafraichit(); },
  pRetire: () => { E.items.splice(pile.at(-1).o.i, 1); ferme(); rafraichit(); },
  pRemplace: () => { const i = pile.at(-1).o.i; ferme(); choixExo(([id]) => { E.items[i] = { ...planDe(id), sets: E.items[i].sets }; rafraichit(); }); },
  enregistreSeance: () => { if (!E.nom.trim()) return toast('Donne un nom à ta séance.'); const i = S.seances.findIndex((s) => s.id === E.id), neuf = i < 0; if (neuf) S.seances.push(E); else S.seances[i] = E; sauve(); const id = E.id; ferme(); toast('Séance enregistrée'); if (neuf) placeSeance(id); },
  placeJour: (d) => { const o = pile.at(-1).o, l = (S.semaine[d.j] ||= []), i = l.indexOf(o.id); if (i < 0) l.push(o.id); else l.splice(i, 1); sauve(); rafraichit(); },
  dupliqueSeance: () => { const c = { ...structuredClone(E), id: 's' + uid(), nom: `${E.nom} (copie)` }; S.seances.push(c); sauve(); ferme(); toast('Séance dupliquée'); },
  supprSeance: () => confirme('Supprimer la séance ?', `« ${E.nom} » disparaîtra de ta semaine. Ton historique est conservé.`, 'Supprimer', () => { S.seances = S.seances.filter((s) => s.id !== E.id); for (const o of [S.semaine, S.exceptions]) for (const k in o) o[k] = o[k].filter((x) => x !== E.id); sauve(); ferme(); }),
  // exercices
  qMuscle: (d) => { Q.m = d.k || null; const x = $('.puces', pile.at(-1).d)?.scrollLeft; rafraichit(); $('.puces', pile.at(-1).d).scrollLeft = x; },
  qPrend: (d) => { if (!Q.fn) return ficheExo(d.id); if (!Q.multi) { const fn = Q.fn; ferme(); return fn([d.id]); } const i = Q.sel.indexOf(d.id); if (i < 0) Q.sel.push(d.id); else Q.sel.splice(i, 1); rafraichit(); },
  qValide: () => { const { fn, sel } = Q; ferme(); fn(sel); },
  ficheExo: (d) => ficheExo(d.id), creeExo: () => formExo(), modifExo: (d) => formExo(exo(d.id)),
  valideExo: () => { const v = champs('#fexo'), e = pile.at(-1).exo; if (!v.nom.trim()) return toast('Donne un nom à l\'exercice.'); const mn = Math.max(1, Math.round(nb(v.min) || 8)); S.exos[e.id] = { ...e, nom: v.nom.trim(), en: v.en.trim(), muscle: v.muscle, mat: v.mat, type: v.type, fig: v.fig, min: mn, max: Math.max(mn, Math.round(nb(v.max) || 12)), pas: nb(v.pas) || 2.5, conseils: v.conseils.split('\n').map((x) => x.trim()).filter(Boolean) }; sauve(); ferme(); rafraichit(); toast('Exercice enregistré'); },
  masqueExo: (d) => confirme("Retirer l'exercice ?", 'Il ne sera plus proposé. Tes séances et ton historique le gardent.', 'Retirer', () => { S.exos[d.id] = { ...exo(d.id), masque: true }; sauve(); while (pile.length && !(pile.at(-1).d.querySelector('#qliste'))) ferme(); rafraichit(); }),
  // séance en cours
  demarre: (d) => { if (S.encours) { if (S.encours.sid === d.id) return live(); return confirme('Une séance est déjà en cours', `« ${S.encours.nom} » sera abandonnée sans être enregistrée.`, 'Abandonner et démarrer', () => lance(seance(d.id), V.date)); } lance(seance(d.id), V.date); },
  reprend: live, lVa: (d) => { S.encours.i = +d.i; sauve(); pile[0].haut0 = 1; dessineF(pile[0]); }, lTermine: termine,
  lPas: (d) => { const x = lx(), e = exo(x.exo), v = x.sets[d.i][d.k] || 0, p = d.k === 'w' ? Math.abs(e.type === 't' ? 0 : e.pas) || 2.5 : e.type === 't' ? 5 : 1; metVal(+d.i, d.k, Math.max(0, Math.round((v + p * d.n) * 100) / 100)); },
  lCoche: (d) => { const x = lx(), s = x.sets[d.i], e = exo(x.exo); if (!s.ok) { if (!s.r) return toast(e.type === 't' ? 'Indique la durée.' : 'Indique le nombre de reps.'); if (e.type === 'p' && s.w == null) return toast('Indique le poids.'); } s.ok = !s.ok; sauve(); dessineF(pile[0]); },
  lSerie: (d) => { const l = lx().sets; if (+d.n > 0) l.push({ ...l.at(-1), ok: false }); else l.pop(); sauve(); dessineF(pile[0]); },
  lAjoute: () => choixExo(([id]) => { const c = S.encours; c.exos.splice(c.exos.length ? c.i + 1 : 0, 0, exoLive(planDe(id))); if (c.exos.length > 1) c.i++; sauve(); rafraichit(); }),
  lRemplace: () => choixExo(([id]) => { const c = S.encours; c.exos[c.i] = exoLive({ ...planDe(id), sets: c.exos[c.i].plan.sets }); sauve(); rafraichit(); }),
  lRetire: () => { const c = S.encours, f = () => { c.exos.splice(c.i, 1); sauve(); rafraichit(); }; if (lx().sets.some((s) => s.ok)) confirme("Retirer l'exercice ?", 'Les séries déjà cochées seront perdues.', 'Retirer', f); else f(); },
  gardeModifs: () => { const { nv, sid } = pile.at(-1).o; seance(sid).items = nv; sauve(); ferme(); toast('Séance mise à jour'); },
  // historique
  voirJournal: (d) => { const j = S.journal.find((x) => x.id === d.id); ouvre(j.nom, `<p class="doux">${dateL(j.date)}, ${duree((j.fin - j.debut) / 1000)}</p>${j.coros?.det ? `<div class="note">Montre COROS : <b>${[j.coros.fc && `${j.coros.fc} bpm en moyenne`, j.coros.fcmax && `max ${j.coros.fcmax}`, j.coros.kcal && `${j.coros.kcal} kcal`].filter(Boolean).join(', ')}</b></div>` : ''}${j.rec?.length ? `<div class="note"><b>Records</b><br>${j.rec.map(esc).join('<br>')}</div>` : ''}<div class="liste" style="margin-top:14px">${j.exos.map((x) => `<div><span class="pousse"><b>${esc(nx(exo(x.exo)))}</b><br><span class="doux num">${txtSets(exo(x.exo), x.sets)}</span></span></div>`).join('')}</div>`, { pied: `<button class="btn danger" data-a="supprHisto" data-id="${j.id}">Supprimer</button><button class="btn sec" data-a="corrige" data-id="${j.id}">Corriger</button>` }); },
  corrige: (d) => { if (S.encours) return toast('Termine d\'abord la séance en cours.'); const j = S.journal.find((x) => x.id === d.id); S.encours = { id: j.id, fin: j.fin, coros: j.coros, sid: j.sid, nom: j.nom, couleur: j.couleur, date: j.date, debut: j.debut, i: 0, exos: j.exos.map((x) => { const it = seance(j.sid)?.items.find((q) => q.exo === x.exo) || planDe(x.exo); return { exo: x.exo, plan: { sets: it.sets, min: it.min, max: it.max }, sets: structuredClone(x.sets) }; }) }; sauve(); while (pile.length) ferme(); live(); },
  supprHisto: (d) => confirme('Supprimer de l\'historique ?', 'Cette action est définitive.', 'Supprimer', () => { const l = S.activites.find((x) => x.id === d.id)?.labelId; if (l) S.coros.ignores.push(l); S.journal = S.journal.filter((x) => x.id !== d.id); S.activites = S.activites.filter((x) => x.id !== d.id); sauve(); while (pile.length) ferme(); rend(); }),
  voirActivite: (d) => { const a = S.activites.find((x) => x.id === d.id); const l = [['Durée', a.dur && duree(a.dur)], ['Distance', a.dist && `${fr(a.dist / 1000, 2)} km`], ['Allure', allure(a)], ['Fréquence cardiaque', a.fc && `${a.fc} bpm${a.fcmax ? ` (max ${a.fcmax})` : ''}`], ['Dénivelé positif', a.dplus && `${a.dplus} m`], ['Énergie', a.kcal && `${a.kcal} kcal`], ['Score', a.score]].filter((x) => x[1]); ouvre(a.nom || a.sport, `<p class="doux">${dateL(a.date)}${a.nom ? `, ${esc(a.sport.toLowerCase())}` : ''}</p><div class="liste" style="margin-top:14px">${l.map(([n, v]) => `<div><span class="pousse">${n}</span><b class="num">${esc(v)}</b></div>`).join('')}</div>${a.notes ? `<p class="note" style="white-space:pre-line">${esc(a.notes)}</p>` : ''}`, { pied: `<button class="btn danger" data-a="supprHisto" data-id="${a.id}">Supprimer</button><button class="btn sec" data-a="modifActivite" data-id="${a.id}">Modifier</button>` }); },
  modifActivite: (d) => { ferme(); formActivite(S.activites.find((x) => x.id === d.id)); },
  saisieActivite: (d) => formActivite(null, d.sid),
  valideActivite: () => { const v = champs('#fact'), a = pile.at(-1).act, e = (k) => Math.max(0, Math.round(nb(v[k]) || 0)); if (!v.date) return toast('Choisis une date.'); const dur = e('h') * 3600 + e('m') * 60 + e('x'); if (!dur && !v.dist && !v.score) return toast('Indique au moins une durée, une distance ou un score.'); Object.assign(a, { sport: v.sport, date: v.date, dur, dist: (nb(v.dist) || 0) * 1000, fc: e('fc'), dplus: e('dplus'), kcal: e('kcal'), score: v.score.trim(), notes: v.notes.trim(), debut: a.debut && iso(new Date(a.debut)) === v.date ? a.debut : jourD(v.date).getTime() }); if (!a.sid) rattache(a); S.activites = [...S.activites.filter((x) => x.id !== a.id), a]; sauve(); ferme(); toast('Activité enregistrée'); },
  importe: () => { $('#fichiers')?.remove(); const i = Object.assign(document.createElement('input'), { type: 'file', multiple: true, id: 'fichiers', hidden: true }); i.dataset.c = 'fichiers'; (pile.at(-1)?.d || document.body).append(i); i.click(); },
  // poids
  pesee: () => { const p = S.poids.at(-1); ouvre('Pesée', `<form id="fpoids"><label class="champ">Poids (kg)<input type="text" inputmode="decimal" name="kg" value="${p ? fr(p.kg) : ''}" style="font-size:26px;font-weight:750"></label><label class="champ">Date<input type="date" name="d" value="${auj()}" max="${auj()}"></label></form>`, { pied: '<button class="btn" data-a="validePesee">Enregistrer</button>' }); },
  validePesee: () => { const v = champs('#fpoids'), kg = nb(v.kg); if (!(kg > 20 && kg < 400) || !v.d) return toast('Indique un poids en kg.'); S.poids = [...S.poids.filter((p) => p.d !== v.d), { d: v.d, kg }].sort((a, b) => a.d.localeCompare(b.d)); sauve(); ferme(); toast('Pesée enregistrée'); },
  // progrès
  vueProgres: (d) => { V.vue = d.k; rend(); }, mesure: (d) => { V.mesure = d.k; rend(); }, exoRecord: (d) => { V.exo = d.id; rend(); scrollTo(0, 0); },
  // repas
  ajouteAliment: (d) => { chercheAliment(d.m); $('[data-i=qAlim]')?.focus(); }, scanne: (d) => scanne(d.m), codeMain: () => { const c = $('#codeman').value.replace(/\D/g, ''); if (c.length < 8) return toast('Un code-barres a 8 à 13 chiffres.'); produit(c); },
  prendAliment: (d) => quantite(trouve(d.id)), qtePuce: (d) => { const f = pile.at(-1); $('[data-i=qte]', f.d).value = fr(+d.n); apercu(f); },
  valideQte: () => { const f = pile.at(-1), a = f.a; if (!(f.q > 0)) return toast('Indique une quantité.'); const x = { id: f.entree?.id || uid(), m: $('#qMom').value, nom: a.nom, q: f.q, ref: a, ...parG(a, f.q) }, l = (S.repas[V.repas] ||= []), i = l.findIndex((y) => y.id === x.id); if (i < 0) { l.push(x); S.recents = [{ ...a, portion: a.lib ? a.portion : f.q }, ...S.recents.filter((r) => r.id !== a.id)].slice(0, 60); } else l[i] = x; sauve(); ferme(); if (!f.entree) toast(`${a.nom} ajouté`); rafraichit(); rend(); },
  modifAliment: (d) => { const x = S.repas[V.repas].find((y) => y.id === d.id); quantite(x.ref, x); },
  supprAliment: () => { const id = pile.at(-1).entree.id; S.repas[V.repas] = S.repas[V.repas].filter((x) => x.id !== id); sauve(); ferme(); },
  chercheOFF: async () => { const r = R, q = R.q; r.etat = 'charge'; majAlim(); try { const h = await rechercheOFF(q); if (r.q !== q) return; r.off = (h || []).map(deOFF).filter(Boolean); r.etat = ''; } catch { r.etat = HORS; } if (R === r) majAlim(); },
  creeAliment: () => formAliment({ nom: R.q }),
  valideAliment: () => { const v = champs('#falim'), f = pile.at(-1), k = nb(v.k), p = nb(v.p) || 0, g = nb(v.g) || 0, l = nb(v.l) || 0; if (!v.nom.trim()) return toast('Donne un nom à l\'aliment.'); if (k == null && !(p + g + l)) return toast('Indique les calories ou les macros.'); const po = nb(v.portion) || 100, a = { id: 'p:' + uid(), code: f.code, nom: v.nom.trim(), k: k ?? p * 4 + g * 4 + l * 9, p, g, l, portion: po, lib: '1 portion' }; S.aliments.push(a); sauve(); ferme(); quantite(a); },
  calcule: () => { const v = champs('#fobj'), age = nb(v.age), t = nb(v.taille), kg = nb(v.kg); if (!(age >= 10 && age < 110 && t > 120 && t < 230 && kg > 30 && kg < 300)) return toast('Vérifie ton âge, ta taille et ton poids.'); const e = $('#objtxt'); e.hidden = false; if (age < 18) { e.textContent = "Cette formule est prévue pour les adultes. Avant 18 ans, demande plutôt conseil à un médecin ou un diététicien."; return; } S.profil = { sexe: v.sexe, age, taille: t, kg, act: +v.act, but: v.but }; const imc = kg / (t / 100) ** 2, bmr = 10 * kg + 6.25 * t - 5 * age + (v.sexe === 'h' ? 5 : -161), dep = bmr * v.act; let but = v.but, note = ''; if (but === 'seche' && imc < 20) { but = 'maintien'; note = ' Ton poids est déjà bas pour ta taille : pas de déficit proposé.'; } const kc = Math.round(Math.max(bmr, dep * { maintien: 1, masse: 1.1, seche: 0.85 }[but]) / 10) * 10, pr = kg / Math.max(1, imc / 25), p = Math.round(pr * (but === 'seche' ? 2 : 1.8)), l = Math.round(pr * 0.9), g = Math.max(0, Math.round((kc - p * 4 - l * 9) / 4)); for (const [n, x] of Object.entries({ k: kc, p, g, l })) $(`#fobj2 [name=${n}]`).value = x; e.textContent = `Dépense estimée : ${fr(dep, 0)} kcal par jour.${note}`; sauve(); },
  valideObjectifs: () => { const v = champs('#fobj2'), o = { k: nb(v.k), p: nb(v.p) || 0, g: nb(v.g) || 0, l: nb(v.l) || 0, txt: $('#objtxt').textContent }; if (!(o.k > 0)) return toast('Touche « Calculer » ou indique tes calories.'); S.objectif = o; sauve(); ferme(); rafraichit(); toast('Objectifs enregistrés'); },
  // réglages
  rDisque: (d) => { const n = +d.n, l = S.regl.disques, i = l.indexOf(n); if (i < 0) l.push(n); else l.splice(i, 1); sauve(); rafraichit(); }, rTheme: (d) => { S.regl.theme = d.k; theme(); sauve(); rafraichit(); },
  exporte: async () => { const f = new File([JSON.stringify(S)], `fonte-sauvegarde-${auj()}.json`, { type: 'application/json' }); try { await partage(f); S.regl.sauvegarde = auj(); sauve(); rafraichit(); } catch (e) { if (e.name !== 'AbortError') toast("L'export a échoué. Réessaie."); } },
};
function majAlim() { const e = $('#aliste'); if (e) e.innerHTML = listeAlim(); }
function choixSeance(titre, fn) { if (!S.seances.length) return A.nouvelleSeance(); ouvre(titre, `<div class="liste">${S.seances.map((s) => `<button data-a="prendSeance" data-id="${s.id}">${disque(s.couleur, 'p')}<span class="pousse">${esc(s.nom)}</span></button>`).join('')}</div>`, { ok: fn }); }
function placeSeance(id) { ouvre('Quels jours ?', () => `<p class="doux" style="margin-bottom:12px">« ${esc(seance(id).nom)} » reviendra chaque semaine ces jours-là.</p><div class="puces replie">${JOURS.map((j, i) => `<button class="puce" data-a="placeJour" data-j="${i}" aria-pressed="${(S.semaine[i] || []).includes(id)}">${j}</button>`).join('')}</div>`, { id, pied: '<button class="btn" data-a="ferme">C\'est bon</button>' }); }

const C = {
  eNom: (e) => { E.nom = e.value; }, eTexte: (e) => { E.texte = e.value; }, eDist: (e) => { E.dist = nb(e.value); }, eDur: (e) => { E.dur = nb(e.value); }, eType: (e) => { E.type = e.value; E.items ||= []; rafraichit(); },
  figApercu: (e) => { $('#figap').innerHTML = figure(e.value, 'anime'); }, exoProgres: (e) => { V.exo = e.value; rend(); },
  lVal: (e) => { // pas de redessin complet ici, sinon le tap suivant (cocher) serait perdu
    const x = lx(), i = +e.dataset.i, k = e.dataset.k, v0 = nb(e.value), v = v0 == null ? (k === 'w' ? null : 0) : Math.max(0, k === 'r' ? Math.round(v0) : v0), av = x.sets[i][k];
    x.sets[i][k] = v;
    if (k === 'w') { for (let j = i + 1; j < x.sets.length; j++) if (!x.sets[j].ok && x.sets[j].w === av) { x.sets[j].w = v; const c = $(`.pas input[data-i="${j}"][data-k=w]`, pile[0].d); if (c) c.value = v == null ? '' : fr(v, 2); } if (exo(x.exo).mat === 'Barre') $('#barre', pile[0].d).innerHTML = barre(v); }
    sauve();
  },
  rBarre: (e) => { S.regl.barre = nb(e.value) ?? 20; sauve(); },
  photoCode: async (e) => { const f = e.files[0]; if (!f) return; $('#scantxt').textContent = 'Lecture de la photo…'; try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.drawImage(b, 0, 0, c.width, c.height); const code = await decode(x.getImageData(0, 0, c.width, c.height)); if (code) return produit(code); $('#scantxt').textContent = 'Aucun code lisible. Rapproche-toi, évite les reflets et réessaie.'; } catch { $('#scantxt').textContent = 'Cette photo est illisible. Réessaie ou tape les chiffres.'; } e.value = ''; },
  fichiers: async (e) => { const fs = [...e.files]; e.value = ''; let ok = 0, dbl = 0, der; const err = []; for (const f of fs) { try { for (const a of await lisActivite(f)) { if (S.activites.some((x) => (x.source === 'coros' && Math.abs(x.debut - a.debut) < 60000) || memeActivite({ ...a, date: iso(new Date(a.debut)) }, x))) { dbl++; continue; } der = rattache({ ...a, id: uid(), date: iso(new Date(a.debut)), source: 'coros' }); S.activites.push(der); ok++; } } catch (x) { err.push(`${f.name} : ${x.message}`); } } if (!fs.length) return; sauve(); while (pile.length) ferme(); if (der) { V.tab = 'jour'; V.date = der.date; } rend(); if (err.length) ouvre('Import', `<p>${ok} activité${ok > 1 ? 's' : ''} importée${ok > 1 ? 's' : ''}.</p><div class="note">${err.map(esc).join('<br>')}</div>`); else toast(ok ? `${ok} activité${ok > 1 ? 's importées' : ' importée'}` : dbl ? 'Déjà importé' : 'Rien à importer'); },
  restaure: async (e) => { const f = e.files[0]; e.value = ''; if (!f) return; try { const d = JSON.parse(await f.text()); if (d.v !== 1 || !Array.isArray(d.journal) || !Array.isArray(d.seances)) throw 0; confirme('Restaurer cette sauvegarde ?', 'Elle remplacera toutes les données actuelles de l\'app.', 'Restaurer', () => { S = { ...structuredClone(VIDE), ...d, regl: { ...VIDE.regl, ...d.regl } }; S.depuis ||= [...S.journal, ...S.activites].map((x) => x.date).sort()[0] || auj(); theme(); sauve(); while (pile.length) ferme(); rend(); toast('Sauvegarde restaurée'); }); } catch { toast("Ce fichier n'est pas une sauvegarde de l'app."); } },
};
const I = {
  qExo: (e) => { Q.q = e.value; $('#qliste').innerHTML = listeExos(); }, qAlim: (e) => { R.q = e.value; R.off = null; R.etat = ''; majAlim(); }, qte: () => apercu(pile.at(-1)),
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset, b); });
document.addEventListener('change', (e) => { const k = e.target.dataset.c; if (k) C[k]?.(e.target); });
document.addEventListener('input', (e) => { const k = e.target.dataset.i; if (k && I[k]) I[k](e.target); const c = e.target.dataset.c; if (['eNom', 'eTexte', 'eDist', 'eDur', 'lVal'].includes(c)) C[c](e.target); });
document.addEventListener('submit', (e) => { e.preventDefault(); $('.dpied .btn:last-child', pile.at(-1)?.d)?.click(); });
document.addEventListener('focusin', (e) => { if (e.target.matches('.pas input, [data-i=qte]')) setTimeout(() => e.target.select(), 0); });
for (const ev of ['pointermove', 'pointerdown']) document.addEventListener(ev, (e) => { const s = e.target.closest?.('[data-graph]'); if (!s) return; const g = graphs[s.dataset.graph], r = s.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * g.W; let m = 0; g.pts.forEach((p, i) => { if (Math.abs(g.X(p.d) - x) < Math.abs(g.X(g.pts[m].d) - x)) m = i; }); $(`#l-${s.dataset.graph}`).innerHTML = lecture(s.dataset.graph, m); const c = $('.cur', s), X = g.X(g.pts[m].d); c.setAttribute('x1', X); c.setAttribute('x2', X); });

/* ---------- Démarrage ---------- */
try { const d = await lit(); if (d) S = { ...structuredClone(VIDE), ...d, regl: { ...VIDE.regl, ...d.regl } }; } catch { toast('Les données ne se chargent pas. Vérifie que la navigation privée est désactivée.'); }
S.depuis ||= [...S.journal, ...S.activites].map((x) => x.date).sort()[0] || auj(); sauve();
const adresse = location.href, q0 = new URLSearchParams(location.search), retourCoros = q0.has('state') && (q0.has('code') || q0.has('error'));
if (location.search) history.replaceState(null, '', location.pathname);
try { await Coros.initCoros(kv); } catch { /* COROS restera déconnecté */ }
theme(); rend(); lanceAnimations();
if (retourCoros) finCoros(adresse); else synchronise(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) synchronise(true); });
navigator.storage?.persist?.();
let jourOuv = auj(); // si l'app reste ouverte la nuit, on passe au nouveau jour
document.addEventListener('visibilitychange', () => { if (!document.hidden && auj() !== jourOuv) { if (V.date === jourOuv) V.date = auj(); if (V.repas === jourOuv) V.repas = auj(); jourOuv = auj(); if (!pile.length) rend(); } });
// Mises à jour : vérifiées à chaque ouverture, puis appliquées seules dès qu'aucune fenêtre n'est ouverte.
if ('serviceWorker' in navigator) {
  const avait = !!navigator.serviceWorker.controller; let aJour = false;
  const applique = async () => { if (!aJour || pile.length || sync.cours || sync.lien) return; aJour = false; await ecrit(); location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait) { aJour = true; applique(); } });
  navigator.serviceWorker.register('sw.js').then((r) => { r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (document.hidden) applique(); else r.update().catch(() => {}); }); }).catch(() => {});
}
