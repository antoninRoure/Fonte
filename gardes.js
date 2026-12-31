// Lecture d'un calendrier : fichier .ics, ou texte copié par un raccourci iPhone (une ligne par événement : titre ; début ; fin).
const MOIS = { janv: 1, jan: 1, fevr: 2, fev: 2, mars: 3, mar: 3, avr: 4, mai: 5, juin: 6, juil: 7, aout: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12 };
const sans = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00a0\u202f]/g, ' ');
export function lisDate(s, ref) {
  s = sans(s); let j, h = s.match(/(\d{1,2})\s*[:h]\s*(\d{2})?(?::\d{2})?/), m;
  if ((m = s.match(/(\d{4})-(\d{2})-(\d{2})/))) j = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/))) j = [+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]];
  else if ((m = s.match(/(\d{1,2})(?:er)?\s+([a-z]{3,})\.?\s*(\d{4})?/))) { const k = Object.keys(MOIS).sort((a, b) => b.length - a.length).find((x) => m[2].startsWith(x)); if (k) { const a = new Date(); let an = m[3] ? +m[3] : a.getFullYear(); if (!m[3] && MOIS[k] < a.getMonth() - 1) an++; j = [an, MOIS[k], +m[1]]; } }
  if (!j && ref && h) j = [ref.getFullYear(), ref.getMonth() + 1, ref.getDate()];
  if (!j) return null;
  const iso = s.match(/t(\d{2}):?(\d{2})/); if (iso) h = iso;
  const z = s.match(/t\d{2}:?\d{2}(?::?\d{2})?(?:\.\d+)?(z|[+-]\d{2}:?\d{2})$/); if (z) { const t = Date.parse(s.toUpperCase()); if (!isNaN(t)) return { t, jour: false }; }
  return { t: new Date(j[0], j[1] - 1, j[2], h ? +h[1] : 0, h ? +h[2] || 0 : 0).getTime(), jour: !h };
}
function lisICS(texte, d0, d1) {
  const l = texte.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out = []; let e = null, prof = 0;
  const date = (k, v) => { const m = v.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/); if (!m) return null; const a = [+m[1], +m[2] - 1, +m[3], +m[4] || 0, +m[5] || 0]; return { t: m[7] ? Date.UTC(...a) : new Date(...a).getTime(), jour: !m[4] }; };
  const dur = (v) => { const m = v.match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/) || []; return ((+m[1] || 0) * 10080 + (+m[2] || 0) * 1440 + (+m[3] || 0) * 60 + (+m[4] || 0)) * 60000; };
  for (const x of l) {
    if (x === 'BEGIN:VEVENT') { e = { ex: [] }; prof = 0; continue; }
    if (!e) continue;
    if (x.startsWith('BEGIN:')) { prof++; continue; } if (x.startsWith('END:') && x !== 'END:VEVENT') { prof--; continue; }
    if (x === 'END:VEVENT') { if (e.deb && !e.annule) ajoute(e); e = null; continue; }
    if (prof) continue;
    const i = x.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/), [k] = x.slice(0, i).split(';'), v = x.slice(i + 1);
    if (k === 'DTSTART') e.deb = date(k, v); else if (k === 'DTEND') e.fin = date(k, v); else if (k === 'DURATION') e.dur = dur(v); else if (k === 'SUMMARY') e.titre = v.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' '); else if (k === 'RRULE') e.regle = Object.fromEntries(v.split(';').map((q) => q.split('='))); else if (k === 'EXDATE') v.split(',').forEach((q) => { const d = date(k, q); if (d) e.ex.push(d.t); }); else if (k === 'STATUS') e.annule = v === 'CANCELLED'; else if (k === 'RECURRENCE-ID') e.rec = date(k, v)?.t; else if (k === 'UID') e.uid = v;
  }
  function ajoute(q) {
    const long = q.fin ? q.fin.t - q.deb.t : q.dur || (q.deb.jour ? 86400000 : 3600000), met = (t) => { if (t + long >= d0 && t <= d1 && !q.ex.includes(t)) out.push({ titre: q.titre || 'Garde', debut: t, fin: t + long, jour: q.deb.jour, uid: q.uid, rec: q.rec }); };
    const r = q.regle; if (!r || !['DAILY', 'WEEKLY', 'MONTHLY'].includes(r.FREQ)) return met(q.deb.t);
    const pas = +r.INTERVAL || 1, max = +r.COUNT || 1000, fin = Math.min(d1, r.UNTIL ? date('', r.UNTIL)?.t ?? d1 : d1), J = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], b = new Date(q.deb.t);
    const js = r.FREQ === 'WEEKLY' ? (r.BYDAY ? r.BYDAY.split(',').map((d) => J.indexOf(d.slice(-2))) : [b.getDay()]).map((d) => (d + 6) % 7).sort() : [0]; let c = 0;
    for (let n = 0; n < 1000 && c < max; n += pas) for (const j of js) { // calcul en heure locale : l'heure reste la même malgré l'heure d'été
      const d = r.FREQ === 'MONTHLY' ? new Date(b.getFullYear(), b.getMonth() + n, b.getDate(), b.getHours(), b.getMinutes()) : new Date(b.getFullYear(), b.getMonth(), b.getDate() + (r.FREQ === 'DAILY' ? n : n * 7 - ((b.getDay() + 6) % 7) + j), b.getHours(), b.getMinutes());
      if (d.getTime() > fin) return; if (d.getTime() < q.deb.t) continue; if (c++ >= max) return; met(d.getTime());
    }
  }
  const mod = new Set(out.filter((x) => x.rec).map((x) => x.uid + x.rec)); // occurrence déplacée : elle remplace l'originale
  return out.filter((x) => x.rec || !mod.has(x.uid + x.debut));
}
export function lisCalendrier(texte, mot) {
  const d0 = Date.now() - 60 * 86400000, d1 = Date.now() + 400 * 86400000; let r = [];
  if (/BEGIN:VCALENDAR/.test(texte)) r = lisICS(texte, d0, d1);
  else for (const x of texte.split(/\r?\n/)) {
    const c = x.split(/\s*[;|\t]\s*/); if (c.length < 2) continue;
    const i = c.findIndex((q) => lisDate(q)?.t && /\d/.test(q) && q.length > 5); if (i < 0) continue;
    const a = lisDate(c[i]), b = c[i + 1] && lisDate(c[i + 1], new Date(a.t)), titre = c.slice(0, i).join(' ').trim() || c.slice(i + 2).join(' ').trim() || 'Garde';
    let fin = b ? b.t : a.t + (a.jour ? 86400000 : 12 * 3600000); if (fin <= a.t) fin += 86400000;
    if (fin >= d0 && a.t <= d1) r.push({ titre, debut: a.t, fin, jour: a.jour });
  }
  const m = mot && sans(mot.trim()), vu = new Set();
  return r.filter((x) => !m || sans(x.titre).includes(m)).filter((x) => { const k = x.titre + x.debut; return !vu.has(k) && vu.add(k); }).map(({ titre, debut, fin, jour }) => ({ titre, debut, fin, jour: !!jour })).sort((a, b) => a.debut - b.debut);
}
