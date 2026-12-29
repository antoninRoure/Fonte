// Schémas animés des exercices. Chaque figure = une position de départ (a) et d'arrivée (b).
// Les coudes et genoux sont calculés à partir de la position des mains et des pieds.
const L = { torse: 36, bras: 17, avbras: 16, cuisse: 25, tibia: 24 };
const rad = (d) => (d * Math.PI) / 180;

function ik(p, q, l1, l2, sens) {
  let dx = q[0] - p[0], dy = q[1] - p[1];
  let d = Math.hypot(dx, dy) || 0.01;
  const max = l1 + l2 - 0.3;
  if (d > max) { q = [p[0] + (dx / d) * max, p[1] + (dy / d) * max]; dx = q[0] - p[0]; dy = q[1] - p[1]; d = max; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * sens;
  return { m: [p[0] + (dx * a) / d + (dy / d) * h, p[1] + (dy * a) / d - (dx / d) * h], q };
}
const n = (v) => Math.round(v * 10) / 10;
const ligne = (cls, ...pts) => `<polyline class="${cls}" points="${pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' ')}"/>`;
const rond = (cls, p, r) => `<circle class="${cls}" cx="${n(p[0])}" cy="${n(p[1])}" r="${r}"/>`;
const boite = (x, y, w, h, r = 2) => `<rect class="fg-mat" x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" rx="${r}"/>`;

// Matériel
const disque = (k) => (s) => rond('fg-charge', s[k], 9) + rond('fg-axe', s[k], 1.8);
const halt = (k) => (s) => `<rect class="fg-charge" x="${n(s[k][0] - 6)}" y="${n(s[k][1] - 3.5)}" width="12" height="7" rx="2"/>`;
const cable = (x, y, k = 'main') => (s) => ligne('fg-cable', [x, y], s[k]) + rond('fg-poulie', [x, y], 3.5);
const fixe = (html) => () => html;
const banc = fixe(boite(44, 86, 58, 5) + ligne('fg-pied', [52, 91], [52, 112]) + ligne('fg-pied', [94, 91], [94, 112]));
const siege = (x, y, dos = -8, h = 40) => fixe(boite(x - 11, y + 4, 26, 5) + ligne('fg-pied', [x, y + 9], [x, 112]) +
  `<g transform="rotate(${dos} ${x - 8} ${y + 4})">${boite(x - 13, y - h + 2, 5, h, 2)}</g>`);
const mat = (x) => fixe(ligne('fg-pied', [x, 8], [x, 112]));

// Vue de profil : h hanche, t inclinaison du buste, m main, p pied
const P = (hx, hy, t, mx, my, px, py, extra = {}) => ({ h: [hx, hy], t, main: [mx, my], pied: [px, py], ...extra });
// Vue de face : hy hauteur hanche, main/pied = écart au centre
const F = (hy, mx, my, px, py, extra = {}) => ({ h: [80, hy], main: [mx, my], pied: [px, py], ...extra });

export const FIGS = {
  squat: { a: P(78, 62, 4, 74, 28, 80, 108), b: P(60, 88, 34, 74, 57, 80, 108), coude: -1, props: [(s) => rond('fg-charge', [s.ep[0] - 3, s.ep[1] - 1], 11) + rond('fg-axe', [s.ep[0] - 3, s.ep[1] - 1], 2)] },
  gobelet: { a: P(78, 62, 2, 90, 38, 80, 108), b: P(62, 90, 22, 86, 64, 80, 108), coude: -1, props: [halt('main')] },
  souleve: { a: P(58, 80, 58, 86, 101, 80, 108), b: P(78, 61, 0, 82, 60, 80, 108), coude: -1, props: [disque('main')] },
  roumain: { a: P(78, 61, 0, 82, 60, 80, 108), b: P(62, 66, 76, 88, 88, 80, 108), coude: -1, props: [disque('main')] },
  hipthrust: { a: P(84, 98, -48, 84, 90, 114, 108), b: P(88, 78, -84, 88, 71, 114, 108), coude: -1, nuque: 30, props: [fixe(boite(36, 80, 18, 30)), (s) => rond('fg-charge', [s.h[0], s.h[1] - 8], 10) + rond('fg-axe', [s.h[0], s.h[1] - 8], 2)] },
  fente: { a: P(74, 62, 0, 76, 60, 82, 108, { pied2: [70, 108] }), b: P(74, 84, 4, 78, 81, 98, 108, { pied2: [46, 106] }), coude: -1, props: [halt('main')] },
  bulgare: { a: P(78, 64, 4, 80, 62, 86, 108, { pied2: [42, 86] }), b: P(72, 86, 14, 82, 82, 92, 108, { pied2: [42, 86] }), coude: -1, props: [fixe(boite(26, 90, 24, 22)), halt('main')] },
  presse: { a: P(58, 92, -52, 56, 90, 86, 74), b: P(58, 92, -52, 56, 90, 94, 60), coude: -1, props: [fixe(`<g transform="rotate(-52 58 96)">${boite(48, 54, 5, 46)}</g>` + boite(44, 98, 26, 5)), (s) => `<g transform="rotate(-38 ${n(s.pied[0])} ${n(s.pied[1])})">${`<rect class="fg-charge" x="${n(s.pied[0] + 2)}" y="${n(s.pied[1] - 15)}" width="7" height="30" rx="2"/>`}</g>`] },
  legext: { a: P(66, 74, -8, 66, 76, 94, 97), b: P(66, 74, -8, 66, 76, 114, 73), coude: -1, props: [siege(66, 76), (s) => rond('fg-charge', [s.pied[0] - 1, s.pied[1] - 5], 4.5)] },
  legcurl: { a: P(66, 74, -8, 68, 76, 114, 75), b: P(66, 74, -8, 68, 76, 84, 97), coude: -1, props: [siege(66, 76), (s) => rond('fg-charge', [s.pied[0] - 2, s.pied[1] + 6], 4.5)] },
  mollets: { a: P(80, 62, 0, 86, 62, 82, 109), b: P(80, 55, 0, 86, 55, 82, 102), coude: -1, props: [fixe(boite(78, 110, 16, 4)), halt('main')] },
  couche: { a: P(92, 80, -90, 57, 48, 112, 108), b: P(92, 80, -90, 62, 70, 112, 108), coude: -1, props: [banc, disque('main')] },
  coucheh: { a: P(92, 80, -90, 57, 48, 112, 108), b: P(92, 80, -90, 62, 68, 112, 108), coude: -1, props: [banc, halt('main')] },
  incline: { a: P(84, 86, -52, 62, 34, 108, 108), b: P(84, 86, -52, 66, 56, 108, 108), coude: -1, props: [fixe(`<g transform="rotate(-52 84 92)">${boite(72, 44, 5, 50)}</g>` + boite(78, 92, 22, 5) + ligne('fg-pied', [86, 97], [86, 112]) + ligne('fg-pied', [54, 74], [54, 112])), halt('main')] },
  barrefront: { a: P(92, 80, -90, 57, 48, 112, 108), b: P(92, 80, -90, 44, 72, 112, 108), coude: 1, props: [banc, disque('main')] },
  pullover: { a: P(92, 80, -90, 58, 48, 112, 108), b: P(92, 80, -90, 27, 68, 112, 108), coude: 1, props: [banc, halt('main')] },
  pompes: { a: P(70, 88, 70, 105, 108, 24, 105), b: P(70, 100, 83, 108, 108, 24, 105), coude: -1, props: [] },
  dips: { a: P(76, 66, 8, 84, 62, 62, 100, {}), b: P(70, 82, 26, 84, 62, 50, 108, {}), coude: -1, props: [fixe(ligne('fg-barre', [66, 64], [112, 64]) + ligne('fg-pied', [108, 64], [108, 112]))] },
  militaire: { a: P(80, 62, 0, 88, 26, 82, 108), b: P(80, 62, 0, 81, -4, 82, 108), coude: -1, props: [disque('main')] },
  presseep: { face: 1, a: F(76, 20, 34, 16, 108, {}), b: F(76, 11, 10, 16, 108, {}), coude: 1, props: [fixe(boite(62, 78, 36, 5) + ligne('fg-pied', [80, 83], [80, 112]))], halt: 1 },
  laterales: { face: 1, a: F(62, 17, 60, 8, 108), b: F(62, 44, 28, 8, 108), coude: -1, props: [], halt: 1 },
  frontales: { a: P(78, 61, 0, 82, 58, 80, 108), b: P(78, 61, 0, 111, 27, 80, 108), coude: -1, props: [halt('main')] },
  oiseau: { face: 1, buste: 20, a: F(62, 6, 74, 8, 108), b: F(62, 40, 44, 8, 108), coude: -1, props: [], halt: 1 },
  facepull: { a: P(66, 61, -4, 96, 26, 68, 108), b: P(66, 61, -4, 70, 20, 68, 108), coude: -1, props: [mat(140), cable(140, 22)] },
  tirage: { face: 1, a: F(84, 30, 20, 14, 108), b: F(84, 27, 46, 14, 108), coude: 1, props: [fixe(boite(64, 86, 32, 5) + ligne('fg-pied', [80, 91], [80, 112])), (s) => ligne('fg-cable', [80, 4], [80, s.mainY - 2]) + ligne('fg-barre', [44, s.mainY], [116, s.mainY])] },
  traction: { face: 1, a: F(74, 24, 10, 5, 108), b: F(54, 24, 10, 5, 88), coude: 1, props: [fixe(ligne('fg-barre', [40, 10], [120, 10]))] },
  rowing: { a: P(62, 68, 62, 96, 84, 80, 108), b: P(62, 68, 62, 78, 66, 80, 108), coude: -1, props: [disque('main')] },
  rowinghalt: { a: P(58, 66, 72, 92, 90, 58, 110, {}), b: P(58, 66, 72, 76, 66, 58, 110, {}), coude: -1, props: [fixe(boite(78, 84, 46, 5) + ligne('fg-pied', [86, 89], [86, 112]) + ligne('fg-pied', [116, 89], [116, 112])), halt('main')], appui: [104, 84] },
  tirageh: { a: P(52, 86, 12, 90, 62, 98, 92), b: P(52, 86, -6, 62, 68, 98, 92), coude: -1, props: [fixe(boite(36, 91, 34, 5) + ligne('fg-pied', [50, 96], [50, 112]) + boite(100, 80, 4, 24)), mat(142), cable(142, 64)] },
  machinepec: { a: P(62, 80, -4, 72, 54, 84, 108), b: P(62, 80, -4, 92, 52, 84, 108), coude: -1, props: [siege(62, 82, -4), (s) => ligne('fg-barre', [s.main[0], s.main[1] - 9], [s.main[0], s.main[1] + 9])] },
  ecarte: { face: 1, a: F(80, 44, 46, 14, 108), b: F(80, 5, 48, 14, 108), coude: -1, props: [fixe(boite(64, 82, 32, 5) + ligne('fg-pied', [80, 87], [80, 112])), (s) => [-1, 1].map((k) => ligne('fg-barre', [80 + k * s.mainX, s.mainY - 8], [80 + k * s.mainX, s.mainY + 8])).join('')] },
  curl: { a: P(78, 61, 0, 83, 57, 80, 108), b: P(78, 61, 0, 89, 31, 80, 108), coude: -1, props: [halt('main')] },
  pupitre: { a: P(60, 80, 14, 98, 62, 78, 108), b: P(60, 80, 14, 84, 36, 78, 108), coude: 1, props: [fixe(boite(48, 84, 24, 5) + ligne('fg-pied', [60, 89], [60, 112]) + `<g transform="rotate(34 82 60)">${boite(72, 60, 28, 5)}</g>` + ligne('fg-pied', [90, 70], [90, 112])), halt('main')] },
  triceps: { a: P(74, 61, 6, 92, 40, 76, 108), b: P(74, 61, 6, 86, 57, 76, 108), coude: -1, props: [mat(116), cable(98, 8), fixe(ligne('fg-pied', [116, 8], [98, 8]))] },
  extnuque: { a: P(80, 66, 0, 66, 24, 82, 110), b: P(80, 66, 0, 82, -2, 82, 110), coude: 1, props: [halt('main')] },
  planche: { a: P(68, 88, 74, 112, 108, 22, 105), b: P(68, 86, 76, 112, 108, 22, 105), coude: -1, statique: 1, props: [] },
  crunch: { a: P(84, 104, -88, 42, 90, 112, 108, {}), b: P(84, 104, -62, 56, 74, 112, 108, {}), coude: 1, props: [] },
  relevejambes: { a: P(80, 58, 0, 80, -8, 80, 106), b: P(82, 58, -8, 80, -8, 120, 40), coude: -1, props: [fixe(ligne('fg-barre', [62, -9], [98, -9]))] },
  crunchpoulie: { a: P(66, 86, 18, 88, 40, 60, 110, {}), b: P(66, 86, 74, 104, 82, 60, 110, {}), coude: -1, genouLibre: [82, 110], props: [mat(128), cable(110, 4), fixe(ligne('fg-pied', [128, 4], [110, 4]))] },
  abducteurs: { face: 1, a: F(74, 10, 74, 12, 104), b: F(74, 10, 74, 34, 100), coude: 1, props: [fixe(boite(64, 77, 32, 5) + ligne('fg-pied', [80, 82], [80, 112]))] },
  adducteurs: { face: 1, a: F(74, 10, 74, 34, 100), b: F(74, 10, 74, 12, 104), coude: 1, props: [fixe(boite(64, 77, 32, 5) + ligne('fg-pied', [80, 82], [80, 112]))] },
  lombaires: { a: P(76, 62, 128, 94, 76, 42, 92), b: P(76, 62, 58, 96, 54, 42, 92), coude: -1, props: [fixe(boite(66, 66, 20, 7) + ligne('fg-pied', [74, 73], [74, 112]) + boite(32, 84, 7, 14))] },
  kettlebell: { a: P(60, 72, 64, 64, 88, 80, 108), b: P(78, 61, -2, 110, 32, 80, 108), coude: -1, props: [(s) => rond('fg-charge', [s.main[0], s.main[1] + 5], 6.5)] },
  thruster: { a: P(62, 90, 18, 84, 56, 80, 108), b: P(80, 61, 0, 81, -4, 80, 108), coude: -1, props: [disque('main')] },
  shrug: { face: 1, a: F(62, 17, 61, 8, 108, { hausse: 0 }), b: F(62, 17, 56, 8, 108, { hausse: 5 }), coude: 1, props: [], halt: 1 },
  boxjump: { a: P(44, 82, 38, 38, 72, 52, 108), b: P(98, 48, 4, 106, 48, 100, 94), coude: -1, props: [fixe(boite(82, 96, 36, 16))] },
  rameur: { a: P(66, 92, 24, 104, 72, 96, 96), b: P(48, 92, -18, 56, 72, 96, 96), coude: -1, props: [fixe(ligne('fg-pied', [30, 100], [130, 100]) + boite(100, 84, 4, 18)), cable(126, 72)] },
};
export const FIG_NOMS = {
  squat: 'Squat barre', gobelet: 'Squat gobelet', souleve: 'Soulevé de terre', roumain: 'Soulevé roumain', hipthrust: 'Hip thrust', fente: 'Fente', bulgare: 'Squat bulgare', presse: 'Presse à cuisses', legext: 'Leg extension', legcurl: 'Leg curl', mollets: 'Mollets', couche: 'Développé couché', coucheh: 'Couché haltères', incline: 'Développé incliné', barrefront: 'Barre au front', pullover: 'Pull-over', pompes: 'Pompes', dips: 'Dips', militaire: 'Développé militaire', presseep: 'Développé épaules assis', laterales: 'Élévations latérales', frontales: 'Élévations frontales', oiseau: 'Oiseau', facepull: 'Face pull', tirage: 'Tirage vertical', traction: 'Traction', rowing: 'Rowing penché', rowinghalt: 'Rowing un bras', tirageh: 'Tirage horizontal', machinepec: 'Développé machine', ecarte: 'Écarté', curl: 'Curl', pupitre: 'Curl pupitre', triceps: 'Extension poulie', extnuque: 'Extension nuque', planche: 'Planche', crunch: 'Crunch', relevejambes: 'Relevé de jambes', crunchpoulie: 'Crunch poulie', abducteurs: 'Abducteurs', adducteurs: 'Adducteurs', lombaires: 'Banc à lombaires', kettlebell: 'Swing kettlebell', thruster: 'Thruster', shrug: 'Haussements', boxjump: 'Box jump', rameur: 'Rameur',
};

const mix = (a, b, u) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * u) : a + (b - a) * u);

export function dessine(id, u) {
  const f = FIGS[id];
  if (!f) return '';
  const s = {};
  for (const k in f.a) s[k] = mix(f.a[k], f.b[k] ?? f.a[k], u);
  let corps = '';
  if (f.face) {
    const buste = f.buste ?? 34, hy = s.h[1], sy = hy - buste - 0, haut = s.hausse || 0;
    s.mainY = s.main[1]; s.mainX = s.main[0];
    const jambe = (k) => { if (s.pied[0] < 9) return ligne('fg-corps', [80 + 6 * k, hy], [80 + k * s.pied[0], s.pied[1]]); const j = ik([80 + 6 * k, hy], [80 + k * s.pied[0], s.pied[1]], L.cuisse, L.tibia, k); return ligne('fg-corps', [80 + 6 * k, hy], j.m, j.q); };
    const bras = (k) => { const e = [80 + 12 * k, sy - haut], b = ik(e, [80 + k * s.main[0], s.main[1]], L.bras, L.avbras, (f.coude || 1) * k); return ligne('fg-corps fg-bras', e, b.m, b.q) + (f.halt ? `<rect class="fg-charge" x="${n(b.q[0] - 3.5)}" y="${n(b.q[1] - 5)}" width="7" height="10" rx="2"/>` : ''); };
    corps = `<path class="fg-tronc" d="M68 ${n(sy - haut)}L92 ${n(sy - haut)}L86 ${n(hy)}L74 ${n(hy)}Z"/>` + jambe(-1) + jambe(1) + bras(-1) + bras(1) + rond('fg-tete', [80, sy - 13], 7);
  } else {
    const t = rad(s.t), ep = [s.h[0] + L.torse * Math.sin(t), s.h[1] - L.torse * Math.cos(t)];
    s.ep = ep;
    const tn = rad(s.t + (f.nuque || 0));
    const tete = [ep[0] + 13 * Math.sin(tn), ep[1] - 13 * Math.cos(tn)];
    const b = ik(ep, s.main, L.bras, L.avbras, f.coude || -1); s.main = b.q;
    const j = f.genouLibre ? { m: f.genouLibre, q: s.pied } : ik(s.h, s.pied, L.cuisse, L.tibia, 1); s.pied = j.q;
    const pointe = (q, m) => { const v = [q[0] - m[0], q[1] - m[1]], d = Math.hypot(...v) || 1; return [q[0] - (-v[1] / d) * 8, q[1] - (v[0] / d) * 8]; };
    let arr = '';
    if (s.pied2) { const j2 = ik(s.h, s.pied2, L.cuisse, L.tibia, 1); arr += ligne('fg-corps fg-loin', s.h, j2.m, j2.q); }
    if (f.appui) { const b2 = ik(ep, f.appui, L.bras, L.avbras, -1); arr += ligne('fg-corps fg-loin', ep, b2.m, b2.q); }
    const sol = s.pied[1] > 99 && j.m[1] < s.pied[1] - 8;
    corps = arr + ligne('fg-corps', s.h, j.m, j.q, sol ? [j.q[0] + 8, j.q[1] + 2] : pointe(j.q, j.m)) + ligne('fg-corps fg-dos', s.h, ep) + rond('fg-tete', tete, 7);
    s.bras = ligne('fg-corps fg-bras', ep, b.m, b.q);
  }
  const mat = f.props.map((p) => p(s)).join('');
  return `<line class="fg-sol" x1="14" y1="113" x2="146" y2="113"/>` + corps + mat + (s.bras || '');
}
export const figure = (id, cls = '') => FIGS[id] ? `<svg class="fig ${cls}" viewBox="0 -14 160 130" data-fig="${id}" role="img" aria-label="Schéma animé : ${FIG_NOMS[id]}"><g>${dessine(id, 0)}</g></svg>` : '';

// Boucle d'animation : seules les figures visibles à l'écran sont redessinées.
const fixeSvp = matchMedia('(prefers-reduced-motion: reduce)');
let dernier = 0;
function boucle(ts) {
  if (ts - dernier > 33 && !document.hidden) {
    dernier = ts;
    document.querySelectorAll('svg.fig.anime').forEach((el) => {
      const f = FIGS[el.dataset.fig]; if (!f || f.statique) return;
      const c = (ts % 3200) / 3200, x = c < 0.12 ? 0 : c < 0.45 ? (c - 0.12) / 0.33 : c < 0.58 ? 1 : c < 0.95 ? 1 - (c - 0.58) / 0.37 : 0;
      el.firstElementChild.innerHTML = dessine(el.dataset.fig, x * x * (3 - 2 * x));
    });
  }
  requestAnimationFrame(boucle);
}
export function lanceAnimations() {
  if (fixeSvp.matches) {
    new MutationObserver(() => document.querySelectorAll('svg.fig.anime:not([data-fixe])').forEach((el) => {
      el.dataset.fixe = 1; el.insertAdjacentHTML('afterbegin', '');
      el.firstElementChild.innerHTML = `<g opacity=".28">${dessine(el.dataset.fig, 0)}</g>${dessine(el.dataset.fig, 1)}`;
    })).observe(document.body, { childList: true, subtree: true });
  } else requestAnimationFrame(boucle);
}
