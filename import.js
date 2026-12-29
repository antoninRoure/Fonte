// Lecture des fichiers d'activité exportés par COROS (.fit, .tcx, .gpx).
const SPORTS = { 0: 'Autre', 1: 'Course à pied', 2: 'Vélo', 4: 'Fitness', 5: 'Natation', 10: 'Fitness', 11: 'Marche', 12: 'Ski de fond', 13: 'Ski alpin', 14: 'Snowboard', 15: 'Rameur', 16: 'Alpinisme', 17: 'Randonnée', 18: 'Multisport', 19: 'Kayak', 31: 'Escalade', 62: 'CrossFit / HIIT' };
const BASE = { 0: [1, 'U'], 1: [1, 'I'], 2: [1, 'U'], 3: [2, 'I'], 4: [2, 'U'], 5: [4, 'I'], 6: [4, 'U'], 8: [4, 'F'], 9: [8, 'F'], 10: [1, 'U'], 11: [2, 'U'], 12: [4, 'U'], 13: [1, 'U'] };

function sessionsFIT(buf) {
  const dv = new DataView(buf);
  const tete = dv.getUint8(0);
  if (buf.byteLength < 14 || String.fromCharCode(dv.getUint8(8), dv.getUint8(9), dv.getUint8(10), dv.getUint8(11)) !== '.FIT') throw new Error("Ce fichier n'est pas un .fit valide.");
  const fin = Math.min(tete + dv.getUint32(4, true), buf.byteLength);
  const defs = {}, out = [];
  let i = tete;
  while (i < fin) {
    const h = dv.getUint8(i++);
    if (!(h & 0x80) && h & 0x40) {
      const le = dv.getUint8(i + 1) === 0, num = dv.getUint16(i + 2, le), nb = dv.getUint8(i + 4);
      i += 5;
      const champs = [];
      for (let k = 0; k < nb; k++, i += 3) champs.push([dv.getUint8(i), dv.getUint8(i + 1), dv.getUint8(i + 2) & 0x1f]);
      let dev = 0;
      if (h & 0x20) { const m = dv.getUint8(i++); for (let k = 0; k < m; k++, i += 3) dev += dv.getUint8(i + 1); }
      defs[h & 15] = { le, num, champs, dev };
    } else {
      const d = defs[h & 0x80 ? (h >> 5) & 3 : h & 15];
      if (!d) throw new Error('Fichier .fit illisible.');
      const v = {};
      for (const [n, taille, type] of d.champs) {
        const b = BASE[type];
        if (d.num === 18 && b && taille === b[0] && b[0] < 8) {
          const [t, s] = b;
          const x = s === 'F' ? dv.getFloat32(i, d.le) : dv[`get${s === 'U' ? 'Uint' : 'Int'}${t * 8}`](i, d.le);
          const vide = s === 'U' ? 2 ** (8 * t) - 1 : 2 ** (8 * t - 1) - 1;
          if (x !== vide) v[n] = x;
        }
        i += taille;
      }
      i += d.dev;
      if (d.num === 18) out.push(v);
    }
  }
  if (!out.length) throw new Error('Aucune activité trouvée dans ce fichier.');
  return out.map((s) => {
    let sport = SPORTS[s[5]] || 'Autre';
    if (s[6] === 20) sport = 'Musculation';
    if (s[6] === 70 || s[6] === 22) sport = 'CrossFit / HIIT';
    return { sport, debut: ((s[2] ?? s[253]) + 631065600) * 1000, dist: s[9] ? s[9] / 100 : 0, dur: Math.round((s[8] ?? s[7] ?? 0) / 1000), kcal: s[11] || 0, fc: s[16] || 0, fcmax: s[17] || 0, dplus: s[22] || 0 };
  });
}
const txt = (el, nom) => el?.getElementsByTagNameNS('*', nom)[0]?.textContent?.trim();
const dist2 = (a, b) => { const r = Math.PI / 180, x = Math.sin(((b.la - a.la) * r) / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(((b.lo - a.lo) * r) / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
const xml = (t) => { const d = new DOMParser().parseFromString(t, 'text/xml'); if (d.querySelector('parsererror')) throw new Error('Fichier illisible.'); return d; };

function sessionsTCX(t) {
  return [...xml(t).getElementsByTagNameNS('*', 'Activity')].map((a) => {
    const laps = [...a.getElementsByTagNameNS('*', 'Lap')];
    const som = (n) => laps.reduce((s, l) => s + (+[...l.children].find((c) => c.localName === n)?.textContent || 0), 0);
    const dur = som('TotalTimeSeconds');
    const fc = laps.reduce((s, l) => s + (+txt(l.getElementsByTagNameNS('*', 'AverageHeartRateBpm')[0], 'Value') || 0) * (+txt(l, 'TotalTimeSeconds') || 0), 0) / (dur || 1);
    const sp = a.getAttribute('Sport');
    return { sport: { Running: 'Course à pied', Biking: 'Vélo' }[sp] || 'Autre', debut: Date.parse(txt(a, 'Id')), dist: som('DistanceMeters'), dur: Math.round(dur), kcal: Math.round(som('Calories')), fc: Math.round(fc), fcmax: Math.max(0, ...laps.map((l) => +txt(l.getElementsByTagNameNS('*', 'MaximumHeartRateBpm')[0], 'Value') || 0)), dplus: 0 };
  });
}
function sessionsGPX(t) {
  return [...xml(t).getElementsByTagNameNS('*', 'trk')].map((trk) => {
    const p = [...trk.getElementsByTagNameNS('*', 'trkpt')].map((e) => ({ la: +e.getAttribute('lat'), lo: +e.getAttribute('lon'), alt: +txt(e, 'ele'), t: Date.parse(txt(e, 'time')), fc: +txt(e, 'hr') || 0 }));
    let dist = 0, dplus = 0, ref = p[0]?.alt;
    for (let i = 1; i < p.length; i++) { dist += dist2(p[i - 1], p[i]); if (p[i].alt > ref + 3) { dplus += p[i].alt - ref; ref = p[i].alt; } else if (p[i].alt < ref) ref = p[i].alt; }
    const f = p.map((x) => x.fc).filter(Boolean), type = (txt(trk, 'type') || '').toLowerCase();
    return { sport: /cycl|bik|vélo/.test(type) ? 'Vélo' : /hik|walk/.test(type) ? 'Marche' : 'Course à pied', debut: p[0]?.t, dist, dur: Math.round((p.at(-1)?.t - p[0]?.t) / 1000) || 0, kcal: 0, fc: f.length ? Math.round(f.reduce((a, b) => a + b) / f.length) : 0, fcmax: f.reduce((a, b) => Math.max(a, b), 0), dplus: Math.round(dplus) };
  });
}
export async function lisActivite(fichier) {
  const ext = fichier.name.toLowerCase().split('.').pop();
  let r;
  if (ext === 'fit') r = sessionsFIT(await fichier.arrayBuffer());
  else if (ext === 'tcx') r = sessionsTCX(await fichier.text());
  else if (ext === 'gpx') r = sessionsGPX(await fichier.text());
  else throw new Error('Choisis un fichier .fit, .tcx ou .gpx.');
  r = r.filter((s) => Number.isFinite(s.debut));
  if (!r.length) throw new Error('Aucune activité trouvée dans ce fichier.');
  return r;
}
