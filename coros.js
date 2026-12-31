// Connexion à COROS (serveur MCP officiel, OAuth avec PKCE). Lecture seule : seuls les outils ci-dessous sont appelés.
// Les jetons restent sur l'iPhone, chiffrés, à part des données de l'app : ils ne sont jamais dans les sauvegardes.
const BASE = 'https://mcpeu.coros.com';
const LECTURE = new Set(['querySportRecords', 'queryActivitySummary', 'queryDailyHealthData', 'querySleepOverview']);
const PORTEE = 'openid mcp.tools offline_access';

/* ---------- Lecture des réponses (texte libre, dont le format peut changer) ---------- */
const num = (s) => { const v = parseFloat(String(s).replace(/[\s\u00a0\u202f](?=\d{3})/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const N = '(\\d{1,3}(?:[,\\s\\u00a0\\u202f]\\d{3})+(?:\\.\\d+)?|\\d+(?:[.,]\\d+)?)';
const trouve = (t, ...rs) => { for (const r of rs) { const m = t.match(r); if (m) { const v = num(m[1]); if (v != null) return v; } } return null; };
export const minutes = (t) => { let m = t.match(/(\d+)\s*h(?:ours?|rs?)?\s*(?:(\d+)\s*m)?/i); if (m) return +m[1] * 60 + (+m[2] || 0); m = t.match(/(\d+):(\d{2})(?::(\d{2}))?/); if (m) return m[3] ? +m[1] * 60 + +m[2] : +m[1] * 60 + +m[2]; m = t.match(/(\d+)\s*min/i); return m ? +m[1] : null; };
const secondes = (t) => { const m = t.match(/(?:(\d+):)?(\d{1,2}):(\d{2})/); if (m) return (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3]; const x = minutes(t); return x == null ? 0 : x * 60; };
const DATE = /\b(20\d\d)[-/.]?(0[1-9]|1[0-2])[-/.]?(0[1-9]|[12]\d|3[01])\b/;
const jour = (l) => { const m = l.match(DATE); return m && `${m[1]}-${m[2]}-${m[3]}`; };

// Découpe un texte par jour : { date: [lignes sans la date] }. Comprend les blocs, les listes et les tableaux.
function parJour(texte, defaut) {
  const out = {}; let d = null, cols = null, titre = '';
  for (const brute of texte.split(/\r?\n/)) {
    const l = brute.replace(/[*_`#]+/g, ' ').trim(); if (!l || /^[|\s:-]+$/.test(l)) continue;
    const j = jour(l), deux = l.replace(DATE, '').match(DATE); // une ligne avec deux dates est un titre de période (ou une plage de sommeil)
    const cel = l.split(/\s*[|\t]\s*/).filter((x, i, a) => x || (i && i < a.length - 1));
    if (!j && cel.length > 1 && /^(date|day)\b/i.test(cel[0])) { cols = cel; continue; }
    if (j && deux && !/window/i.test(l)) { continue; }
    if (j && !/window/i.test(l)) { d = j; if (cols && cel.length >= 2) { cel.forEach((c, i) => { if (!DATE.test(c) && cols[i]) (out[d] ||= []).push(`${cols[i]}: ${c}`); }); continue; } }
    const reste = j && !deux ? l.replace(DATE, ' ').replace(/^[\s:|–—-]+/, '') : l;
    if (!j && !/\d/.test(l)) { titre = l.replace(/:$/, ''); continue; }
    const k = d || defaut; if (k && /\d/.test(reste)) (out[k] ||= []).push(/[a-z]/i.test(reste.replace(/\b(bpm|kcal|min|h|km)\b/gi, '')) || !titre ? reste : `${titre}: ${reste}`);
  }
  return out;
}
const aplat = (o, p = '') => (o && typeof o === 'object' ? Object.entries(o).map(([k, v]) => (v && typeof v === 'object' ? aplat(v, k) : `${k.replace(/([a-z])([A-Z])/g, '$1 $2')}: ${v}`)).join('\n') : String(o));

export function lisPas(texte, defaut) {
  const r = {};
  for (const [d, ls] of Object.entries(parJour(texte, defaut))) {
    const t = ls.join('\n'), o = {};
    const pas = trouve(t, new RegExp(`(?:total\\s+)?steps?(?:\\s*count)?\\s*(?:\\([^)]*\\))?\\s*[:=]\\s*${N}`, 'i'), new RegExp(`${N}\\s*steps?\\b`, 'i'));
    const kc = trouve(t, new RegExp(`total\\s+calories[^\\d\\n|]{0,20}${N}`, 'i'), new RegExp(`calories[^\\d\\n|]{0,20}${N}`, 'i'), new RegExp(`${N}\\s*k?cal`, 'i'));
    const ex = t.match(/(?:exercise|active|activity)[^\d\n|]{0,20}([^|\n,]+)/i);
    if (pas != null) o.pas = Math.round(pas); if (kc != null) o.kcal = Math.round(kc); if (ex) { const m = minutes(ex[1]) ?? num(ex[1]); if (m != null) o.actif = m; }
    if (Object.keys(o).length) r[d] = o;
  }
  return r;
}
export function lisCoeur(texte, defaut) {
  const r = {};
  for (const [d, ls] of Object.entries(parJour(texte, defaut))) {
    const t = ls.join('\n'), o = {}, g = (a) => trouve(t, new RegExp(`(?:${a})[^\\d\\n|]{0,24}(\\d{2,3})\\b`, 'i'));
    const rp = g('resting|\\brhr\\b'), my = g('average|\\bavg\\b|mean');
    if (rp > 20) o.repos = rp; if (my > 20) o.fc = my; if (Object.keys(o).length) r[d] = o;
  }
  return r;
}
export function lisSommeil(texte, defaut) {
  const r = {};
  for (const [d, ls] of Object.entries(parJour(texte, defaut))) {
    const t = ls.join('\n'), o = {}, l = (re) => ls.find((x) => re.test(x)), sc = trouve(t, /sleep score\D{0,6}(\d+)/i), v = l(/main sleep(?! window)/i) || l(/daily sleep/i) || l(/sleep (?:duration|time)|total sleep/i);
    const m = v && minutes(v.slice(v.indexOf(':') + 1)); if (m) o.som = m; if (sc > 0) o.score = sc; // un score de 0 veut dire « pas encore publié »
    const pf = trouve(t, /deep sleep[^\d\n]*(\d+)\s*%/i), rem = trouve(t, /rem[^\d\n]*(\d+)\s*%/i); if (m && pf != null) o.prof = pf; if (m && rem != null) o.rem = rem;
    if (o.som || o.score) r[d] = o;
  }
  return r;
}
const CODES = { 1: 'Course à pied', 2: 'Vélo', 3: 'Natation', 4: 'Fitness', 9: 'Marche' };
const PRECIS = { 104: 'Randonnée', 105: 'Randonnée', 106: 'Escalade', 402: 'Musculation', 700: 'Rameur', 701: 'Rameur', 800: 'Escalade', 801: 'Escalade' };
export function sportDe(nom, code) {
  const n = (nom || '').toLowerCase();
  for (const [re, s] of [[/strength|weight/, 'Musculation'], [/hiit|cross ?fit|crosstrain/, 'CrossFit / HIIT'], [/hik|mountain/, 'Randonnée'], [/walk/, 'Marche'], [/run|treadmill/, 'Course à pied'], [/bike|cycl|ride/, 'Vélo'], [/swim|open water/, 'Natation'], [/row/, 'Rameur'], [/climb|boulder/, 'Escalade'], [/cardio|gym|fitness/, 'Fitness']]) if (re.test(n)) return s;
  return PRECIS[code] || (code >= 100 && code < 1000 && CODES[Math.floor(code / 100)]) || 'Autre';
}
export function lisActivites(texte) {
  const out = []; let b = null;
  for (const l of texte.split(/\r?\n/)) { const m = l.match(/^\s*\**\s*\d+[.)]\s+(.+)$/); if (m) out.push((b = [m[1]])); else if (b) b.push(l); }
  return out.map((ls) => {
    const t = ls.join('\n'), date = jour(ls[0]) || jour(t); if (!date) return null;
    const tete = ls[0].replace(/\*/g, ''), nom = tete.replace(DATE, '').split(/\s+[—–-]+\s*|\s*\|\s*/)[0].trim();
    const id = t.match(/label\s*_?id\D{0,5}(\d{6,})/i)?.[1], code = +(t.match(/sport\s*_?type(?:\s*code)?\D{0,5}(\d+)/i)?.[1] || nom.match(/\((\d+)\)/)?.[1] || 0);
    let deb = +(t.match(/start\s*_?(?:timestamp|time)\D{0,5}(\d{10,13})\b/i)?.[1] || 0); if (deb && deb < 1e11) deb *= 1000;
    const dm = t.match(new RegExp(`distance\\s*:?\\s*${N}\\s*(km|mi|m)\\b`, 'i')), dist = dm ? num(dm[1]) * { km: 1000, mi: 1609.344, m: 1 }[dm[2].toLowerCase()] : 0;
    const du = t.match(/(?:duration|workout time)\s*:?\s*([^|\n]+)/i);
    return { labelId: id, code, sport: sportDe(nom, code), date, debut: deb, dist: Math.round(dist), dur: du ? secondes(du[1]) : 0 };
  }).filter((a) => a && a.labelId);
}
export function lisResume(t) {
  return { kcal: Math.round(trouve(t, new RegExp(`calories[^\\d\\n|]{0,16}${N}`, 'i')) || 0), fc: trouve(t, /(?:average|avg)\.?\s*(?:heart rate|hr)\D{0,6}(\d+)/i) || 0, fcmax: trouve(t, /max(?:imum)?\.?\s*(?:heart rate|hr)\D{0,6}(\d+)/i) || 0, dplus: Math.round(trouve(t, new RegExp(`(?:elevation gain|total ascent|ascent|elev\\.? gain)[^\\d\\n|]{0,8}${N}`, 'i')) || 0) };
}

/* ---------- Connexion ---------- */
export class ErreurCoros extends Error { constructor(m, o = {}) { super(m); Object.assign(this, o); } }
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hasard = () => b64(crypto.getRandomValues(new Uint8Array(32)));
let kv = null, jetons = null, outils = null, session = null, suivant = 1;
const retour = () => new URL('./', location.href.split(/[?#]/)[0]).href;

async function cle() { let k = await kv.get('coros-cle'); if (!k) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await kv.put('coros-cle', k); } return k; }
async function range(j) { jetons = j; const iv = crypto.getRandomValues(new Uint8Array(12)); await kv.put('coros', { iv, d: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(), new TextEncoder().encode(JSON.stringify(j))) }); }
async function oublie() { jetons = outils = session = null; await kv.del('coros'); }
export async function initCoros(stock) {
  kv = stock; const c = await kv.get('coros'); if (!c) return false;
  try { jetons = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.iv }, await cle(), c.d))); return true; } catch { await oublie(); return false; }
}
export const connecte = () => !!jetons;

async function appel(url, o = {}, etape = '') {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
  try { const r = await fetch(url, { ...o, signal: c.signal, credentials: 'omit' }); return { code: r.status, ok: r.ok, session: r.headers.get('mcp-session-id'), type: r.headers.get('content-type') || '', texte: await r.text() }; }
  catch { throw new ErreurCoros(navigator.onLine === false ? 'Pas de connexion internet.' : `COROS ne répond pas (étape ${etape}).`, { reseau: true }); }
  finally { clearTimeout(t); }
}
const json = (r, etape) => { try { return JSON.parse(r.texte); } catch { throw new ErreurCoros(`Réponse inattendue de COROS (étape ${etape}, code ${r.code}).`); } };
const form = (o) => ({ method: 'POST', body: new URLSearchParams(o) });

// Prépare la connexion et renvoie l'adresse de la page officielle de COROS.
export async function prepare() {
  const conf = json(await appel(`${BASE}/.well-known/oauth-authorization-server`, {}, 'configuration'), 'configuration');
  for (const k of ['authorization_endpoint', 'token_endpoint', 'registration_endpoint']) if (!/^https:\/\/([\w-]+\.)*coros\.com\//.test(conf[k] || '')) throw new ErreurCoros('Configuration COROS inattendue.');
  let ressource = `${BASE}/mcp`; try { ressource = json(await appel(`${BASE}/.well-known/oauth-protected-resource/mcp`, {}, 'ressource'), 'ressource').resource || ressource; } catch { /* valeur par défaut */ }
  const r = await appel(conf.registration_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_name: 'Fonte', redirect_uris: [retour()], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: PORTEE }) }, 'inscription');
  const client = r.ok && json(r, 'inscription').client_id; if (!client) throw new ErreurCoros(`COROS a refusé d'enregistrer l'app (étape inscription, code ${r.code}).`);
  const verif = hasard(), etat = hasard(), defi = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verif)));
  await kv.put('coros-attente', { verif, etat, client, ressource, jeton: conf.token_endpoint, revoque: conf.revocation_endpoint, retour: retour(), t: Date.now() });
  return `${conf.authorization_endpoint}?${new URLSearchParams({ response_type: 'code', client_id: client, redirect_uri: retour(), scope: PORTEE, state: etat, code_challenge: defi, code_challenge_method: 'S256', resource: ressource })}`;
}
export const enAttente = async () => { const a = await kv.get('coros-attente'); return !!a && Date.now() - a.t < 15 * 60000; };
// Termine la connexion à partir de l'adresse de retour (…/?code=…&state=…).
export async function termine(adresse) {
  let p; try { p = new URL(adresse.trim()).searchParams; } catch { throw new ErreurCoros("Cette adresse n'est pas valide."); }
  const a = await kv.get('coros-attente');
  if (p.get('error')) { await kv.del('coros-attente'); throw new ErreurCoros(p.get('error') === 'access_denied' ? "Tu as refusé l'accès. Rien n'a été connecté." : `COROS a refusé la connexion (${p.get('error')}).`); }
  if (!a) throw new ErreurCoros('Connexion commencée ailleurs.', { ailleurs: true });
  if (!p.get('code') || p.get('state') !== a.etat) throw new ErreurCoros('Cette adresse ne correspond pas à la connexion en cours. Recommence.');
  await kv.del('coros-attente');
  const r = await appel(a.jeton, form({ grant_type: 'authorization_code', code: p.get('code'), redirect_uri: a.retour, client_id: a.client, code_verifier: a.verif, resource: a.ressource }), 'jeton');
  const j = json(r, 'jeton'); if (!r.ok || !j.access_token) throw new ErreurCoros(`COROS n'a pas validé la connexion (étape jeton, code ${r.code}). Recommence.`);
  await range({ acces: j.access_token, renouv: j.refresh_token, fin: Date.now() + (j.expires_in || 86400) * 1000, client: a.client, jeton: a.jeton, revoque: a.revoque });
}
let renouvelle = null;
const rafraichit = () => (renouvelle ||= (async () => {
  const j = jetons; if (!j?.renouv) { await oublie(); throw new ErreurCoros('Ta connexion COROS a expiré. Reconnecte-toi.', { fini: true }); }
  const r = await appel(j.jeton, form({ grant_type: 'refresh_token', refresh_token: j.renouv, client_id: j.client }), 'renouvellement');
  if (r.code === 400 || r.code === 401) { await oublie(); throw new ErreurCoros('Ta connexion COROS a expiré. Reconnecte-toi.', { fini: true }); }
  const n = json(r, 'renouvellement'); if (!r.ok || !n.access_token) throw new ErreurCoros(`COROS est indisponible (code ${r.code}). Réessaie plus tard.`);
  await range({ ...j, acces: n.access_token, renouv: n.refresh_token || j.renouv, fin: Date.now() + (n.expires_in || 86400) * 1000 });
})().finally(() => { renouvelle = null; }));
export async function deconnecte() { const j = jetons; await oublie(); await kv.del('coros-attente'); if (j?.revoque && j.renouv) try { await appel(j.revoque, form({ token: j.renouv, token_type_hint: 'refresh_token', client_id: j.client }), 'déconnexion'); } catch { /* le jeton local est déjà effacé */ } }

/* ---------- Appels ---------- */
async function rpc(methode, params, essai = 0) {
  if (!jetons) throw new ErreurCoros('COROS n\'est pas connecté.', { fini: true });
  if (jetons.fin < Date.now() + 60000) await rafraichit();
  const id = suivant++, h = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${jetons.acces}` };
  if (session) h['Mcp-Session-Id'] = session;
  const r = await appel(`${BASE}/mcp`, { method: 'POST', headers: h, body: JSON.stringify({ jsonrpc: '2.0', id, method: methode, params }) }, 'lecture');
  if (r.session) session = r.session;
  if (r.code === 401 && essai < 2) { await rafraichit(); return rpc(methode, params, 2); }
  if (r.code === 429) throw new ErreurCoros('COROS limite les demandes. Réessaie dans une heure.');
  let m = null;
  if (/event-stream/.test(r.type) || /^(event|data|id):/m.test(r.texte.slice(0, 40))) { for (const bloc of r.texte.split(/\r?\n\r?\n/)) { const d = bloc.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n'); if (d) try { const x = JSON.parse(d); if (x.id === id) m = x; } catch { /* autre message */ } } }
  else try { m = JSON.parse(r.texte); } catch { /* traité plus bas */ }
  if ((!m || m.error) && essai < 1 && methode !== 'initialize') { // anciens serveurs : il faut d'abord ouvrir une session
    session = null; await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'Fonte', version: '3' } }, 1); return rpc(methode, params, 1);
  }
  if (!m) throw new ErreurCoros(`Réponse inattendue de COROS (étape lecture, code ${r.code}).`);
  if (m.error) throw new ErreurCoros(`COROS a répondu : ${String(m.error.message || m.error.code).slice(0, 140)}`);
  return m.result;
}
export async function outil(nom, args) {
  if (!LECTURE.has(nom)) throw new ErreurCoros('Action non autorisée : Fonte ne fait que lire.');
  outils ||= Object.fromEntries(((await rpc('tools/list', {})).tools || []).map((t) => [t.name, t.inputSchema?.properties || null]));
  if (!(nom in outils)) throw new ErreurCoros(`COROS a renommé l'outil « ${nom} ». Fonte doit être mise à jour.`);
  const p = outils[nom], a = p ? Object.fromEntries(Object.entries(args).filter(([k]) => k in p)) : args;
  const r = await rpc('tools/call', { name: nom, arguments: a });
  let t = (r.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n') || (r.structuredContent ? JSON.stringify(r.structuredContent) : '');
  try { const x = JSON.parse(t); t = typeof x === 'string' ? x : aplat(x); } catch { /* texte simple */ }
  if (r.isError) throw new ErreurCoros(`COROS a répondu : ${t.slice(0, 140)}`);
  return t;
}
