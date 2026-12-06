/* ===== Kern: Datenmodell, Layout, Speicherung ===== */
const STORE_KEY = 'lernlexikon-pflege-v1';
const FONT = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,Caladea,"Bitstream Charter",serif';
const COL = ['#1f5f66','#2f5d3e','#a8431f','#7d5a3c','#5b3a6b','#8a2433','#6e3b2e','#3f5a7a','#9a6a1c','#25476b','#556b2f','#8b4a2b','#4e5d3a','#3d2b1f']; const COL_OLD = ['#0F5C66','#2e7d6b','#4a8f3c','#8a9a2b','#c28a00','#d2692b','#c4452d','#b23a6e','#7b4aa0','#4a5bb0','#2b7fb0','#1f9aa0','#5b6f74','#8a6a4a'];
let root, index = new Map(), uid = 0;
const WK = STORE_KEY + '-wissen';
function applyWissen(w){ if (!w || !Array.isArray(w.kapitel) || !w.texte || typeof w.texte !== 'object') return false; SEED = w.kapitel; SEED_TEXT = w.texte; return true; }
if (!SEED.length) { try { const c = JSON.parse(localStorage.getItem(WK) || 'null'); if (c) applyWissen(c.w); } catch (e) {} }

/* Sonderbücher (z. B. „Schule“): Angaben direkt im Kapitel-Eintrag von wissen.json (lage, farbe, hinweis) */
function chMeta(n){ if (!n || n.depth !== 1) return null; const m = /^s(\d+)$/.exec(n.id); return m ? (SEED[+m[1] - 1] || null) : null; }
function isTop(n){ const m = chMeta(n); return !!(m && m.lage === 'oben'); }
function label(n){ return (n.num ? n.num + ' ' : '') + n.t; }
function newId(){ return 'u' + Date.now().toString(36) + (uid++).toString(36); }
function fromSeed(seed){
  const mk = (t, c, path, id) => ({id: id || ('s' + path), t, x: (SEED_TEXT[path] || ''), nt: [], c: c || []});
  const STUB = '## Noch kein Wissen geladen\nDieses Lexikon holt seine Inhalte von deinem Server.\n\n- Tippe oben auf **⋯** und wähle **⚙ Einstellungen (Sync)**.\n- Trage dort Repo und **GitHub-Token** ein und tippe **Verbindung testen**.\n- Danach erscheinen die Bücher im Regal.\n- Schon eingerichtet? Unter **⋯** steht in der Statuszeile, was noch fehlt.';
  const r = {id: 'root', t: 'Pflege', x: SEED_TEXT['root'] || (seed.length ? '' : STUB), nt: [], c: []};
  /* Einträge: Text oder {t, id?, items?} – beliebig tief; eigene id (z. B. Schule) bleibt fest, auch wenn später etwas dazwischen kommt */
  const sub = (it, path) => {
    if (typeof it === 'string') return mk(it, [], path);
    const n = mk(it.t, [], path, it.id);
    (it.items || []).forEach((x, k) => n.c.push(sub(x, path + '.' + (k + 1))));
    return n;
  };
  seed.forEach((ch, i) => {
    const n1 = mk(ch.title, [], String(i + 1));
    (ch.sections || []).forEach((s, j) => n1.c.push(sub(s, (i + 1) + '.' + (j + 1))));
    r.c.push(n1);
  });
  return r;
}
function clean(n){ return {id: n.id, t: n.t, x: n.x, nt: n.nt, c: n.c.map(clean)}; }
function reindex(){
  index = new Map();
  const rec = (n, p, d, i, num) => {
    n.parent = p; n.depth = d; n.idx = i; n.num = num; index.set(n.id, n);
    const cm = chMeta(n); n.top = d === 1 ? !!(cm && cm.lage === 'oben') : !!(p && p.top); if (n.top) n.num = ''; /* Schule & alles darunter: ohne Nummer, Titel trägt sie */
    n.col = d === 0 ? '#5a3a22' : d === 1 ? ((cm && cm.farbe) || COL[(i) % COL.length]) : p.col;
    n.c.forEach((c, j) => rec(c, n, d + 1, j, d === 0 ? String(j + 1) : (n.num ? n.num + '.' : '') + (j + 1)));
  };
  rec(root, null, 0, 0, '');
}
/* Neue Seed-Texte in gespeicherte Stände übernehmen, ohne eigene Änderungen zu überschreiben */
/* Reparatur: eine ältere App-Version hat Schul-Einträge mit Positions-IDs und Titel „[object Object]“ angelegt.
   Leere solche Einträge werden entfernt (danach kommen die richtigen per ID). Einträge mit Notizen/Text bleiben. */
function repairTop(r){
  const used = n => !!((n.x || '').trim() || (n.nt && n.nt.length) || (n.c || []).some(used));
  const bad = n => /^s\d+\./.test(n.id) || n.t === '[object Object]';
  let fixed = false;
  SEED.forEach((ch, i) => {
    if (ch.lage !== 'oben') return;
    const top = r.c.find(c => c.id === 's' + (i + 1)); if (!top) return;
    const clean = p => { const k = p.c.length; p.c = p.c.filter(c => !(bad(c) && !used(c))); if (p.c.length !== k) fixed = true; p.c.forEach(c => { if (c.t === '[object Object]') c.t = 'Eintrag (bitte prüfen)'; clean(c); }); };
    clean(top);
  });
  if (fixed) setTimeout(() => { try { save(); } catch (e) {} }, 0); /* reparierten Stand speichern und synchronisieren */
}
function mergeStructure(r){
  /* fehlende Einträge aus dem Wissen ergänzen (nur wenn sich die Struktur geändert hat) */
  if (!SEED.length) return;
  repairTop(r);
  const sh = String(hash(JSON.stringify(SEED))) + '-v2';
  if (localStorage.getItem(STORE_KEY + '-sh') === sh) return;
  const add = (u, s) => s.c.forEach((sc, i) => {
    const m = u.c.find(x => x.id === sc.id);
    if (!m) u.c.splice(Math.min(i, u.c.length), 0, JSON.parse(JSON.stringify(sc)));
    else add(m, sc);
  });
  add(r, fromSeed(SEED));
  try { localStorage.setItem(STORE_KEY + '-sh', sh); } catch (e) {}
}
function upgradeSeed(r){
  mergeStructure(r);
  let map = {}; try { map = JSON.parse(localStorage.getItem(STORE_KEY + '-seeds') || '{}'); } catch (e) {}
  const walk = n => {
    const key = n.id === 'root' ? 'root' : (n.id[0] === 's' ? n.id.slice(1) : null);
    if (key && SEED_TEXT[key] != null) {
      const now = SEED_TEXT[key], cur = n.x || '';
      if (cur !== now && (!cur.trim() || map[key] === String(hash(cur)) || (key === 'root' && cur.indexOf('Luftröhre (Trachea)') >= 0))) n.x = now;
      if ((n.x || '') === now) map[key] = String(hash(now));
    }
    n.c.forEach(walk);
  };
  walk(r);
  try { localStorage.setItem(STORE_KEY + '-seeds', JSON.stringify(map)); } catch (e) {}
  return r;
}
function load(){
  try { const s = localStorage.getItem(STORE_KEY); if (s) { const o = JSON.parse(s); if (o && o.id === 'root') return upgradeSeed(o); } } catch (e) {}
  return null;
}
let saveT = null, saveOk = true;
function saveNow(){
  clearTimeout(saveT); saveT = null;
  if (!root || !root.c.length) return; /* leerer Platzhalter darf nie gespeichert oder abgeglichen werden */
  try { localStorage.setItem(STORE_KEY, JSON.stringify(clean(root))); localStorage.setItem(STORE_KEY + '-t', String(Date.now())); saveOk = true; } catch (e) { saveOk = false; }
  if (window.onLocalSaved) window.onLocalSaved();
}
function save(){ clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
window.addEventListener('pagehide', () => { if (saveT) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveNow(); });

/* ===== Layout: Bronchialbaum ===== */
const D2R = Math.PI / 180;
const SHELF_Y0 = 150, SHELF_DY = 96, CAB_HW = 285, CH_X = 142;
function shelfY(j){ return SHELF_Y0 + SHELF_DY * j; }
const LEAN = 18; /* Neigung des angelehnten Buchs in Grad */
function layout(){
  const cab = root.c.filter(c => !isTop(c)), k = cab.length, nl = Math.ceil(k / 2);
  root.px = 0; root.py = 0; root.th = 0; root.side = 1;
  /* Bücher „oben“: stehen schräg auf der Schrankkrone und lehnen am Pflege-Schild */
  root.c.filter(isTop).forEach((c, i) => {
    measure(c); c.side = 1; c.th = 0;
    const L = c.lw.w, t = c.lw.h, s = Math.sin(LEAN * D2R), co = Math.cos(LEAN * D2R);
    const crown = shelfY(0) - SHELF_DY + 6 - 40, R = 50 + i * (t + 2);
    c.py = crown - co * L / 2 - s * t / 2;
    c.px = (R + t / 2 + s * c.py) / co;
    c.qx = c.px; c.qy = c.py;
  });
  cab.forEach((c, i) => {
    const left = i < nl, s = left ? -1 : 1, j = left ? i : i - nl;
    measure(c);
    c.side = s; c.th = 0;
    c.px = s * CH_X; c.py = shelfY(j) - 7 - c.lw.h / 2;
    c.qx = c.px; c.qy = c.py;
  });
  root.c.forEach(place);
}
function place(n){
  const m = n.c.length; if (!m) return;
  const r0 = n.depth === 1 ? 250 : n.depth === 2 ? 225 : 200, vs = 58;
  const dymax = (m - 1) / 2 * vs, R = Math.max(r0, dymax / Math.sin(70 * D2R));
  n.c.forEach((c, i) => {
    const dy = (i - (m - 1) / 2) * vs, dx = Math.sqrt(Math.max(R * R - dy * dy, 0));
    const X = dx * Math.cos(n.th) - dy * Math.sin(n.th), Y = dx * Math.sin(n.th) + dy * Math.cos(n.th);
    c.side = n.side; c.th = Math.max(-30 * D2R, Math.min(30 * D2R, n.th + Math.atan2(dy, dx) * .5));
    c.px = n.px + n.side * X; c.py = n.py + Y;
    place(c);
  });
}

/* ===== Pillen-Größen ===== */
const cv = document.createElement('canvas').getContext ? document.createElement('canvas').getContext('2d') : null;
function textW(s, fs, bold){
  if (cv) { cv.font = (bold ? '700 ' : '400 ') + fs + 'px ' + FONT; return cv.measureText(s).width * 1.05; }
  return s.length * fs * 0.56;
}
function wrap(s, fs, bold, maxW){
  const words = s.split(/\s+/), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textW(t, fs, bold) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) { lines.length = 3; lines[2] = lines[2].replace(/.{0,2}$/, '…'); }
  return lines;
}
function fsOf(n){ return n.depth === 1 ? 13.5 : n.depth === 2 ? 12.5 : 12; }
function measure(n){
  if (n.depth === 0) { n.lw = {lines: ['Pflege'], w: 92, h: 92, fs: 20}; return; }
  const num = n.num ? n.num + ' ' : '';
  if (n.depth >= 2) {
    const fs = 12.5, lines = wrap(num + n.t, fs, false, 170);
    const mw = Math.max.apply(null, lines.map(l => textW(l, fs, false)));
    n.sp = {lines, fs, w: Math.max(36, Math.round(lines.length * (fs + 3) + 20)), h: Math.max(86, Math.round(mw + 48))};
    n.lw = {lines, w: n.sp.w, h: n.sp.h, fs};
    return;
  }
  const fs = fsOf(n), bold = true;
  const lines = wrap(num + n.t, fs, bold, 150);
  const w = Math.max.apply(null, lines.map(l => textW(l, fs, bold))) + 22 + 11;
  n.lw = {lines, w, h: lines.length * (fs + 3) + 18, fs};
  if (isTop(n)) { n.lw.w = Math.max(w, 118); n.lw.h += 6; } /* angelehntes Buch: etwas größer */
}

/* ===== Hilfen ===== */
function shade(hex, f){
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, bl = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); bl = Math.round((t - bl) * p + bl);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}
function hash(s){ let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function pathOf(n){ const a = []; for (let p = n; p; p = p.parent) a.unshift(p); return a; }
function esc(s){ return String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])); }
function hasContent(n){ return !!(n.x && n.x.trim()); }
function snippet(n){
  const t = (n.x || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^- /gm, '').trim().split('\n').filter(Boolean)[0] || '';
  return t.length > 110 ? t.slice(0, 108) + '…' : t;
}
function toMarkdown(n, lvl){
  lvl = lvl || 1; let o = '';
  if (n.depth > 0) o += '#'.repeat(Math.min(lvl, 6)) + ' ' + label(n) + '\n\n';
  if (hasContent(n)) o += n.x.trim() + '\n\n';
  n.nt.forEach(t => { o += '> Notiz: ' + t.t.replace(/\n/g, ' ') + '\n\n'; });
  n.c.forEach(c => { o += toMarkdown(c, n.depth === 0 ? 1 : lvl + 1); });
  return o;
}
