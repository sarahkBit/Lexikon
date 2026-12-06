/* ===== Seitenleiste, Notizen, Suche, Start ===== */
let editing = false, noteAt = null, noteEdit = null, readerOpen = false, readerNode = null;
function readList(){ const o = []; (function w(n){ if (hasContent(n) || n === focus) o.push(n); n.c.forEach(w); })(root); return o; }
function renderReader(){
  const R = $('reader'), n = focus;
  if (!readerOpen) { R.classList.remove('on'); R.innerHTML = ''; document.body.classList.remove('rd'); readerNode = null; return; }
  const keep = readerNode === n && R.querySelector('.rscroll') ? R.querySelector('.rscroll').scrollTop : 0;
  const L = readList(), i = L.indexOf(n), pv = i > 0 ? L[i - 1] : null, nx = i >= 0 && i < L.length - 1 ? L[i + 1] : null;
  let h = '<div class="rbar"><button class="btn sm" data-act="rprev"' + (pv ? '' : ' disabled') + ' title="Vorheriger Eintrag">‹</button>' +
    '<div class="rcr">' + esc(pathOf(n).slice(1, -1).map(p => p.t).join(' › ') || 'Start') + '</div>' +
    '<button class="btn sm" data-act="rnext"' + (nx ? '' : ' disabled') + ' title="Nächster Eintrag">›</button>' +
    '<button class="btn sm" data-act="redit">✎ Bearbeiten</button><button class="btn sm pri" data-act="rclose">✕ Zuklappen</button></div>';
  h += '<div class="rscroll"><article class="rbook"><div class="rnum" style="color:' + n.col + '">' + (n === root ? 'START' : esc(n.num)) + '</div><h1>' + esc(n.t) + '</h1><div class="orn">❦</div>';
  const bl = blocks(n.x);
  if (!bl.length) h += hintHTML(n) || '<div class="empty">Noch kein Inhalt.</div>';
  bl.forEach((b, k) => {
    h += '<div class="rrow"><div class="blk' + (k === 0 && !/^(- |##|\*\*)/.test(b) ? ' dc' : '') + '">' + renderBlock(b) + '<button class="addn" title="Randnotiz an dieser Stelle" data-act="addnote" data-a="' + k + '">＋</button></div><div class="rmar">';
    n.nt.filter(t => t.a === k).forEach(t => h += noteHTML(t));
    if (noteAt === k) h += noteEditor(k);
    h += '</div></div>';
  });
  const gen = n.nt.filter(t => t.a < 0 || t.a >= bl.length);
  if (gen.length || noteAt === -1) { h += '<h5>Notizen</h5>'; gen.forEach(t => h += noteHTML(t)); if (noteAt === -1) h += noteEditor(-1); }
  else h += '<div class="row"><button class="btn sm" data-act="addnote" data-a="-1">＋ Allgemeine Notiz</button></div>';
  if (n.c.length) h += '<h5>Unterpunkte</h5><div class="chips">' + n.c.map(c => '<span class="chip" data-go="' + c.id + '">' + (hasContent(c) ? '<i></i>' : '') + esc(label(c)) + '</span>').join('') + '</div>';
  h += '<div class="rnav">' + (pv ? '<span class="chip" data-go="' + pv.id + '">‹ ' + esc(label(pv)) + '</span>' : '<span></span>') + (nx ? '<span class="chip" data-go="' + nx.id + '">' + esc(label(nx)) + ' ›</span>' : '') + '</div></article></div>';
  R.innerHTML = h; R.classList.add('on'); document.body.classList.add('rd');
  R.querySelector('.rscroll').scrollTop = keep; readerNode = n;
  if (noteAt !== null) { const t = $('ned'); if (t) t.focus(); }
  if (noteEdit !== null) focusNoteEdit();
}
function blocks(t){ return t && t.trim() ? t.replace(/^(##.*)$/gm, '\n\n$1\n\n').split(/\n{2,}/).map(s => s.replace(/^\s+|\s+$/g, '')).filter(Boolean) : []; }
function inline(s){ return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
function renderBlock(b){
  const L = b.split('\n'); let o = '', i = 0;
  while (i < L.length) {
    if (/^##\s/.test(L[i])) { o += '<h4>' + inline(L[i].replace(/^##\s*/, '')) + '</h4>'; i++; }
    else if (/^- /.test(L[i])) { let u = ''; while (i < L.length && /^- /.test(L[i])) { u += '<li>' + inline(L[i].slice(2)) + '</li>'; i++; } o += '<ul>' + u + '</ul>'; }
    else { let p = []; while (i < L.length && !/^- /.test(L[i]) && !/^##\s/.test(L[i])) { p.push(inline(L[i])); i++; } o += '<p>' + p.join('<br>') + '</p>'; }
  }
  return o;
}
function hintHTML(n){ let a = n; while (a && a.depth > 1 && a.top) a = a.parent; const m = chMeta(a); return m && m.hinweis ? '<div class="empty hint">' + blocks(m.hinweis).map(renderBlock).join('') + '</div>' : ''; }
function noteHTML(nt){
  if (noteEdit === nt.id) return '<div class="note" data-nid="' + nt.id + '" style="background:#fffbe0"><textarea id="nedit" style="min-height:56px">' + esc(nt.t) + '</textarea><div class="acts"><button class="ok" data-act="savenoteedit">Änderung speichern</button><button data-act="cancelnoteedit">Abbrechen</button></div></div>';
  return '<div class="note" data-nid="' + nt.id + '"><div>' + esc(nt.t).replace(/\n/g, '<br>') + '</div><div class="acts"><button class="ok" data-act="adopt">↳ In den Text übernehmen</button><button data-act="editnote">✎ Bearbeiten</button><button data-act="delnote">Löschen</button></div></div>';
}
function focusNoteEdit(){ const t = $('nedit'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
function noteEditor(a){
  return '<div class="note" style="background:#fffbe0"><textarea id="ned" placeholder="Randnotiz zu dieser Stelle …" style="min-height:56px"></textarea><div class="acts"><button class="ok" data-act="savenote" data-a="' + a + '">Notiz speichern</button><button data-act="cancelnote">Abbrechen</button></div></div>';
}
function renderPanel(){
  const n = focus, ph = $('phead'), pb = $('pbody');
  ph.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><div class="num" style="color:' + n.col + '">' + (n === root ? 'START · BÜCHERREGAL' : esc(n.num)) + '</div><button class="btn sm" data-act="closep">✕</button></div>' +
    (editing ? '<input class="tin" id="tin" value="' + esc(n.t) + '">' : '<h2>' + esc(n.t) + '</h2>');
  let h = '';
  if (editing) {
    h += '<h5>Text</h5><textarea class="big" id="ted" placeholder="Hier schreiben …">' + esc(n.x || '') + '</textarea>' +
      '<div class="empty" style="font-style:normal;font-size:12px">**fett** · „- “ am Zeilenanfang = Aufzählung · „## “ = Überschrift · Leerzeile = neuer Absatz</div>' +
      '<div class="row"><button class="btn pri" data-act="saveedit">Speichern</button><button class="btn" data-act="canceledit">Abbrechen</button></div>';
  } else {
    h += '<div class="row"><button class="btn pri" data-act="edit">✎ Bearbeiten</button><button class="btn" data-act="addchild">＋ Unterpunkt</button>' + (n !== root ? '<button class="btn dng" data-act="del">Löschen</button>' : '') + '</div>';
    const bl = readerOpen ? [] : blocks(n.x);
    if (readerOpen) h += '<div class="empty">Der Text ist gerade aufgeschlagen.</div>';
    else if (!bl.length) h += hintHTML(n) || '<div class="empty">Noch kein Inhalt. Tippe auf „Bearbeiten“, um die erste Info einzutragen.</div>';
    else h += '<div class="row"><button class="btn" data-act="ropen">📖 Ganz aufschlagen</button></div>';
    bl.forEach((b, i) => {
      h += '<div class="blk' + (i === 0 && !/^(- |##|\*\*)/.test(b) ? ' dc' : '') + '">' + renderBlock(b) + '<button class="addn" title="Randnotiz an dieser Stelle" data-act="addnote" data-a="' + i + '">＋</button></div>';
      n.nt.filter(t => t.a === i).forEach(t => h += noteHTML(t));
      if (noteAt === i) h += noteEditor(i);
    });
    const gen = readerOpen ? [] : n.nt.filter(t => t.a < 0 || t.a >= bl.length);
    if (readerOpen) {}
    else if (gen.length || noteAt === -1) { h += '<h5>Notizen</h5>'; gen.forEach(t => h += noteHTML(t)); if (noteAt === -1) h += noteEditor(-1); else h += '<div class="row"><button class="btn sm" data-act="addnote" data-a="-1">＋ Allgemeine Notiz</button></div>'; }
    else h += '<div class="row"><button class="btn sm" data-act="addnote" data-a="-1">＋ Allgemeine Notiz</button></div>';
    if (n.c.length) {
      h += '<h5>Unterpunkte (' + n.c.length + ')</h5><div class="chips">' + n.c.map(c => '<span class="chip" data-go="' + c.id + '">' + (hasContent(c) ? '<i></i>' : '') + esc(label(c)) + '</span>').join('') + '</div>';
    }
    if (n.parent && n.parent.c.length > 1) {
      h += '<h5>Auf gleicher Ebene</h5><div class="chips">' + n.parent.c.filter(c => c !== n).map(c => '<span class="chip" data-go="' + c.id + '">' + (hasContent(c) ? '<i></i>' : '') + esc(label(c)) + '</span>').join('') + '</div>';
    }
  }
  pb.innerHTML = h;
  if (editing) { const t = $('tin'); if (t && n === root) t.disabled = true; }
  if (noteAt !== null && !readerOpen) { const t = $('ned'); if (t) t.focus(); }
  if (noteEdit !== null && !readerOpen) focusNoteEdit();
  renderReader();
}
function renderCrumbs(){
  const c = $('crumbs'); c.innerHTML = '';
  pathOf(focus).forEach((n, i, a) => {
    if (i) c.appendChild(document.createTextNode('›'));
    const e = document.createElement(n === focus ? 'b' : 'a');
    e.textContent = n === root ? 'Pflege' : label(n);
    if (n !== focus) e.onclick = () => setFocus(n);
    c.appendChild(e);
  });
}
function refreshAll(){
  reindex(); layout();
  index.forEach(n => measure(n));
  E.forEach((o, id) => { if (!index.has(id)) { o.g.remove(); o.edge.remove(); E.delete(id); V.delete(id); } });
  E.forEach(o => { if (o.n.depth > 0) layoutPill(o); });
  drawStatic(); save();
}
function ask(title, val, cb, okLabel){
  const d = $('dlg');
  if (!d.showModal) { const v = prompt(title, val); if (v != null) cb(v); return; }
  d.innerHTML = '<h3>' + esc(title) + '</h3>' + (val === null ? '' : '<input id="dlgin" style="width:100%;font:inherit;padding:8px;border:1px solid var(--line);border-radius:8px" value="' + esc(val) + '">') + '<div class="row" style="margin-top:12px"><button class="btn pri" id="dlgok">' + (okLabel || 'OK') + '</button><button class="btn" id="dlgcancel">Abbrechen</button></div>';
  d.showModal();
  const inp = $('dlgin'); if (inp) { inp.focus(); inp.select(); }
  const done = ok => { d.close(); if (ok) cb(inp ? inp.value.trim() : true); };
  $('dlgok').onclick = () => done(true); $('dlgcancel').onclick = () => done(false);
  if (inp) inp.onkeydown = e => { if (e.key === 'Enter') done(true); };
}
function act(a, el){
  const n = focus;
  if (a === 'closep') { $('panel').classList.add('hide'); document.body.classList.add('phide'); $('toggle').textContent = '☰ Details'; if (!userCam) fit(); }
  else if (a === 'ropen') { readerOpen = true; renderPanel(); }
  else if (a === 'rclose') { readerOpen = false; noteAt = null; noteEdit = null; renderPanel(); }
  else if (a === 'redit') { readerOpen = false; editing = true; renderPanel(); }
  else if (a === 'rprev' || a === 'rnext') { const L = readList(), i = L.indexOf(n), t = L[i + (a === 'rnext' ? 1 : -1)]; if (t) setFocus(t); }
  else if (a === 'edit') { editing = true; renderPanel(); }
  else if (a === 'canceledit') { editing = false; renderPanel(); }
  else if (a === 'saveedit') {
    n.x = $('ted').value.replace(/\s+$/, '');
    const t = $('tin').value.trim(); let rn = false;
    if (n !== root && t && t !== n.t) { n.t = t; rn = true; }
    editing = false; if (rn) refreshAll(); else save();
    E.forEach(styleEl); renderPanel(); renderCrumbs(); sync();
  }
  else if (a === 'addnote') { noteAt = +el.getAttribute('data-a'); noteEdit = null; renderPanel(); }
  else if (a === 'editnote') { noteEdit = el.closest('.note').getAttribute('data-nid'); noteAt = null; renderPanel(); }
  else if (a === 'cancelnoteedit') { noteEdit = null; renderPanel(); }
  else if (a === 'savenoteedit') {
    const id = el.closest('.note').getAttribute('data-nid'), nt = n.nt.find(t => t.id === id), v = $('nedit').value.trim();
    noteEdit = null;
    if (nt && v && v !== nt.t) { nt.t = v; save(); }
    else if (nt && !v) { ask('Die Notiz ist leer. Ganz löschen?', null, () => { n.nt = n.nt.filter(t => t.id !== id); save(); renderPanel(); E.forEach(styleEl); }, 'Löschen'); }
    renderPanel(); E.forEach(styleEl);
  }
  else if (a === 'cancelnote') { noteAt = null; renderPanel(); }
  else if (a === 'savenote') {
    const v = $('ned').value.trim(); if (v) n.nt.push({id: newId(), t: v, a: +el.getAttribute('data-a')});
    noteAt = null; save(); renderPanel(); E.forEach(styleEl);
  }
  else if (a === 'delnote') { const id = el.closest('.note').getAttribute('data-nid'); n.nt = n.nt.filter(t => t.id !== id); save(); renderPanel(); E.forEach(styleEl); }
  else if (a === 'adopt') {
    const id = el.closest('.note').getAttribute('data-nid'), nt = n.nt.find(t => t.id === id); if (!nt) return;
    const bl = blocks(n.x), at = nt.a, txt = nt.t.trim();
    if (at >= 0 && at < bl.length) {
      if (/^- /.test(bl[at])) bl[at] += '\n- ' + txt;
      else { bl.splice(at + 1, 0, txt); n.nt.forEach(o => { if (o.a > at) o.a++; }); }
    } else bl.push(txt);
    n.x = bl.join('\n\n'); n.nt = n.nt.filter(t => t.id !== id);
    save(); renderPanel(); E.forEach(styleEl);
  }
  else if (a === 'addchild') {
    ask('Neuer Unterpunkt unter „' + n.t + '“', '', v => {
      if (!v) return;
      const c = {id: newId(), t: v, x: '', nt: [], c: []}; n.c.push(c);
      refreshAll(); setFocus(c); editing = true; renderPanel();
    }, 'Anlegen');
  }
  else if (a === 'del') {
    ask('„' + n.t + '“ mit allen Unterpunkten löschen?', null, () => {
      const p = n.parent; p.c = p.c.filter(c => c !== n); refreshAll(); setFocus(p);
    }, 'Löschen');
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (b) { act(b.getAttribute('data-act'), b); return; }
  const bk = e.target.closest('#pbody .blk'); if (bk && !editing && !e.target.closest('button,textarea,a')) { readerOpen = true; renderPanel(); return; }
  const g = e.target.closest('[data-go]'); if (g) { editing = false; noteAt = null; noteEdit = null; setFocus(index.get(g.getAttribute('data-go'))); }
});
$('toggle').onclick = () => { $('panel').classList.remove('hide'); document.body.classList.remove('phide'); if (!userCam) fit(); };
{ const sf = setFocus; setFocus = function (n, j) { editing = false; noteAt = null; noteEdit = null; $('panel').classList.remove('hide'); document.body.classList.remove('phide'); sf(n, j); }; }

/* ----- Suche ----- */
const q = $('q'), res = $('res');
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase(); if (s.length < 2) { res.style.display = 'none'; return; }
  const out = [];
  index.forEach(n => {
    if (n === root) return;
    const tt = (label(n)).toLowerCase(), tx = ((n.x || '') + ' ' + n.nt.map(t => t.t).join(' ')).toLowerCase();
    const sc = tt.includes(s) ? 2 : tx.includes(s) ? 1 : 0;
    if (sc) out.push({n, sc, tx});
  });
  out.sort((a, b) => b.sc - a.sc);
  res.innerHTML = out.slice(0, 40).map(o => {
    let sn = ''; if (o.sc === 1) { const i = o.tx.indexOf(s); sn = '…' + esc(o.tx.slice(Math.max(0, i - 30), i + 50)) + '…'; }
    return '<div data-r="' + o.n.id + '"><b>' + esc(label(o.n)) + '</b><small>' + esc(pathOf(o.n).slice(1, -1).map(p => p.t).join(' › ')) + (sn ? ' · ' + sn : '') + '</small></div>';
  }).join('') || '<div>Keine Treffer</div>';
  res.style.display = 'block';
});
res.addEventListener('click', e => { const d = e.target.closest('[data-r]'); if (d) { setFocus(index.get(d.getAttribute('data-r'))); res.style.display = 'none'; q.value = ''; q.blur(); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { res.style.display = 'none'; q.blur(); if (readerOpen && !$('dlg').open) { readerOpen = false; noteAt = null; noteEdit = null; renderPanel(); } }
  else if (readerOpen && !/TEXTAREA|INPUT/.test(document.activeElement.tagName) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) act(e.key === 'ArrowRight' ? 'rnext' : 'rprev', document.body);
});

/* ----- Menü, Export, Import ----- */
async function download(name, text, type){
  try {
    if (window.claude && claude.use) {
      const dl = await claude.use('downloads');
      if (dl) { try { await dl.save({filename: name, data: text}); } catch (e1) { await dl.save({filename: name, data: new Blob([text], {type})}); } return; }
    }
  } catch (e) { return; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  } catch (e) { alert('Download wurde vom Browser blockiert.'); }
}
$('menu').onclick = () => {
  const d = $('dlg');
  d.innerHTML = '<h3>Lexikon</h3><div style="display:flex;flex-direction:column;gap:8px;min-width:240px">' +
    '<button class="btn" id="mj">Sichern als Datei (JSON)</button><button class="btn" id="mm">Als Text exportieren (Markdown)</button>' +
    '<button class="btn" id="mi">Gesicherte Datei laden …</button>' + (syncKind !== 'claude' ? '<button class="btn" id="my">⚙ Einstellungen (Sync)</button>' : '') + (localStorage.getItem(CONFK) ? '<button class="btn" id="mk">Überschriebene Fassung sichern (Datei)</button>' : '') + '<button class="btn dng" id="mr">Auf Ausgangsstand zurücksetzen</button>' +
    '<div class="empty" style="font-size:12px">' + (saveOk ? 'Änderungen werden automatisch auf diesem Gerät gespeichert' + (syncMsg ? ' · Abgleich mit ' + syncName + ': ' + (syncMsg === 'ok' ? 'aktuell' : syncMsg === 'auth' ? 'noch nicht eingerichtet oder Token falsch' : syncMsg === 'err' ? 'gestört (offline?)' : 'läuft …') + '.' + (syncErr ? ' ⚠ ' + syncErr + '.' : '') + (wissenMsg ? ' ⚠ Wissen: ' + wissenMsg : '') : window.PWA ? (swReady ? ' · Seite ist offline nutzbar.' : ' · Offline-Speicher wird eingerichtet …') : ' · diese Datei funktioniert auch ohne Netz.') : '⚠ Speichern im Browser nicht möglich – bitte regelmäßig als Datei sichern.') + '</div>' +
    '<button class="btn" id="mc">Schließen</button></div>';
  d.showModal();
  $('mc').onclick = () => d.close();
  $('mj').onclick = () => download('lernlexikon-pflege.json', JSON.stringify(clean(root), null, 1), 'application/json');
  $('mm').onclick = () => download('lernlexikon-pflege.md', '# Lernlexikon Pflege\n\n' + toMarkdown(root), 'text/markdown');
  $('mi').onclick = () => $('file').click();
  if ($('my')) $('my').onclick = () => syncDialog();
  if ($('mk')) $('mk').onclick = () => { try { const c = JSON.parse(localStorage.getItem(CONFK)); download('lernlexikon-pflege-ueberschrieben.json', c.json, 'application/json'); } catch (_) {} };
  $('mr').onclick = () => { d.close(); ask('Alle eigenen Änderungen verwerfen und zum Ausgangsstand zurückkehren?', null, () => { root = fromSeed(SEED); resetAll(); }, 'Zurücksetzen'); };
};
$('file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const o = JSON.parse(r.result); if (!o || o.id !== 'root' || !Array.isArray(o.c)) throw 0; root = o; $('dlg').close(); resetAll(); } catch (_) { alert('Diese Datei ist kein gültiges Lexikon.'); } };
  r.readAsText(f); e.target.value = '';
};
function resetAll(){
  E.forEach(o => { o.g.remove(); o.edge.remove(); }); E.clear(); V.clear();
  reindex(); layout(); index.forEach(n => measure(n)); drawStatic(); save();
  focus = root; setFocus(root, true);
}
$('legendx').onclick = () => $('legend').style.display = 'none';
$('zin').onclick = () => { const r = viewRect(); zoomAt(svg.getBoundingClientRect().left + r.cx, svg.getBoundingClientRect().top + r.cy, cam.k * 1.3); };
$('zout').onclick = () => { const r = viewRect(); zoomAt(svg.getBoundingClientRect().left + r.cx, svg.getBoundingClientRect().top + r.cy, cam.k / 1.3); };
$('zfit').onclick = () => fit();
window.addEventListener('hashchange', () => { const h = (location.hash || '').slice(1), n = index.get(h); if (n && n !== focus) setFocus(n); });
window.addEventListener('resize', () => { if (!userCam) fit(true); else applyCam(); });

/* ----- Offline / PWA ----- */
let swReady = false;
function netState(){ const e = $('net'); e.style.display = navigator.onLine ? 'none' : 'inline-block'; e.textContent = '✈ offline – Notizen werden lokal gespeichert'; }
window.addEventListener('online', netState); window.addEventListener('offline', netState); netState();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_) {}
if (window.PWA && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { swReady = true; }).catch(() => {});

/* ----- Abgleich zwischen Geräten: austauschbare Anbieter ----- */
/* 1) Claude-Link: claude.use('db')   2) Cloudflare-Worker: /api/state mit Schlüssel   3) keiner */
let wissenMsg = '', wissenNew = false, syncRef = null, pushT = null, applying = false, syncMsg = '', syncName = '', syncKind = '';
const KEYK = STORE_KEY + '-key', URLK = STORE_KEY + '-url', CONFK = STORE_KEY + '-conflict';
function setSync(s){
  syncMsg = s; const e = $('sync'); if (!e) return;
  e.style.display = s ? 'inline-block' : 'none';
  e.textContent = s === 'ok' ? '↻ abgeglichen' : s === 'busy' ? '☁ …' : s === 'auth' ? '☁ Sync einrichten' : s === 'err' ? '↻ Abgleich gestört' : '';
  e.title = s === 'auth' ? 'Sync einrichten' : 'Tippen = jetzt alles abgleichen und nach Updates suchen';
  e.className = (s === 'err' || s === 'auth') ? 'bad' : '';
}
const LT = () => +localStorage.getItem(STORE_KEY + '-t') || 0, ST = () => +localStorage.getItem(STORE_KEY + '-s') || 0;
function readSnap(snap){
  if (!snap) return null;
  const ex = typeof snap.exists === 'function' ? snap.exists() : snap.exists;
  const d = typeof snap.data === 'function' ? snap.data() : (snap.data || snap);
  return (ex === false || !d || !d.json) ? null : d;
}
let syncErr = '', lastJson = '';
function syncFail(e){
  syncErr = (e && e.msg) || '';
  if (e && e.auth) setSync('auth'); else setSync('err');
}
async function pushNow(){
  if (!syncRef || applying) return;
  if (!navigator.onLine) { setSync('err'); return; }
  try {
    const js = JSON.stringify(clean(root));
    if (js === lastJson) { setSync('ok'); return; }
    setSync('busy'); syncErr = ''; const t = LT() || Date.now();
    await syncRef.set({json: js, t}); lastJson = js;
    localStorage.setItem(STORE_KEY + '-s', String(t)); setSync('ok');
  } catch (e) { if (e && e.conflict) await pullNow(); else syncFail(e); }
}
async function pullNow(){
  if (!syncRef || !navigator.onLine) return;
  try {
    setSync('busy');
    const d = readSnap(await syncRef.get()), lt = LT();
    if (d) lastJson = d.json;
    if (d && d.t > lt) {
      applying = true;
      if (lt > ST()) { try { localStorage.setItem(CONFK, JSON.stringify({t: lt, json: JSON.stringify(clean(root))})); } catch (_) {} }
      root = upgradeSeed(JSON.parse(d.json));
      localStorage.setItem(STORE_KEY, JSON.stringify(clean(root))); localStorage.setItem(STORE_KEY + '-t', String(d.t)); localStorage.setItem(STORE_KEY + '-s', String(d.t));
      const f = focus && focus.id; resetAll(); if (f && index.get(f)) setFocus(index.get(f), true);
      clearTimeout(saveT); saveT = null; applying = false; setSync('ok');
    } else if (lt > (d ? d.t : 0)) await pushNow();
    else setSync('ok');
  } catch (e) { applying = false; syncFail(e); }
}
window.onLocalSaved = () => { if (syncRef && !applying) { if (focus && focus.depth) lastEdit = label(focus); clearTimeout(pushT); pushT = setTimeout(pushNow, 4000); } };

/* Anbieter 2: GitHub direkt (wie Toollib). Wissen = wissen.json, dein Stand = lexikon-stand.json im privaten Repo. */
const GHK = STORE_KEY + '-gh';
const GH_DEFAULT = {repo: 'sarahkBit/Knowledge', branch: 'main', token: '', device: '', name: '', email: ''};
function ghConf(){ try { return Object.assign({}, GH_DEFAULT, JSON.parse(localStorage.getItem(GHK) || '{}')); } catch (_) { return Object.assign({}, GH_DEFAULT); } }
function ghDevice(c){ return c.device || (/iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'Gerät'); }
function b64enc(s){ const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); }
function b64dec(s){ const a = atob(String(s).replace(/\s/g, '')), b = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) b[i] = a.charCodeAt(i); return new TextDecoder().decode(b); }
function ghErr(status, what){
  const e = new Error(what);
  if (status === 401) { e.auth = true; e.msg = 'Token ungültig oder abgelaufen'; }
  else if (status === 403) { e.auth = true; e.msg = 'Token ohne Recht (Contents: Read and write nötig) oder GitHub-Limit erreicht'; }
  else if (status === 404) e.msg = 'Repo oder Datei nicht gefunden (Repo-Name prüfen, Token muss Zugriff auf das Repo haben)';
  else if (status === 409 || status === 422) { e.conflict = true; e.msg = 'Gleichzeitige Änderung, wird neu abgeglichen'; }
  else e.msg = 'GitHub-Fehler ' + status;
  return e;
}
function ghApi(c){
  const base = 'https://api.github.com/repos/' + c.repo;
  const H = {'Authorization': 'Bearer ' + c.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'};
  return {
    async repo(){ const r = await fetch(base, {headers: H, cache: 'no-store'}); if (!r.ok) throw ghErr(r.status, 'repo'); return r.json(); },
    async read(path){
      const r = await fetch(base + '/contents/' + path + '?ref=' + encodeURIComponent(c.branch) + '&t=' + Date.now(), {headers: H, cache: 'no-store'});
      if (r.status === 404) return null;
      if (!r.ok) throw ghErr(r.status, path);
      const j = await r.json();
      let text = j.content ? b64dec(j.content) : '';
      if (!text && j.download_url) { const g = await fetch(base + '/contents/' + path + '?ref=' + encodeURIComponent(c.branch), {headers: Object.assign({}, H, {'Accept': 'application/vnd.github.raw+json'}), cache: 'no-store'}); text = await g.text(); }
      return {sha: j.sha, text};
    },
    async write(path, text, sha, msg){
      const body = {message: msg, content: b64enc(text), branch: c.branch};
      if (sha) body.sha = sha;
      if (c.name && c.email) body.committer = {name: c.name, email: c.email};
      const r = await fetch(base + '/contents/' + path, {method: 'PUT', headers: Object.assign({'Content-Type': 'application/json'}, H), body: JSON.stringify(body)});
      if (!r.ok) throw ghErr(r.status, path);
      return (await r.json()).content.sha;
    }
  };
}
const STATE_FILE = 'lexikon-stand.json', WISSEN_FILE = 'wissen.json';
let lastEdit = '';
function githubRef(c){
  const api = ghApi(c); let sha = null;
  return {
    async get(){ const f = await api.read(STATE_FILE); if (!f) { sha = null; return null; } sha = f.sha; try { return JSON.parse(f.text); } catch (_) { return null; } },
    async set(d){
      const msg = 'Sync from ' + ghDevice(c) + ': ' + (lastEdit ? 'edited ' + lastEdit : 'update');
      const text = JSON.stringify(d);
      try { sha = await api.write(STATE_FILE, text, sha, msg); }
      catch (e) {
        if (!e.conflict) throw e;
        const f = await api.read(STATE_FILE); let cur = null; try { cur = f && JSON.parse(f.text); } catch (_) {}
        if (cur && cur.t > d.t) { const x = new Error('conflict'); x.conflict = true; throw x; }
        sha = await api.write(STATE_FILE, text, f ? f.sha : null, msg);
      }
      lastEdit = '';
    }
  };
}
async function loadWissen(c){
  try {
    const f = await ghApi(c).read(WISSEN_FILE);
    if (!f) { wissenMsg = 'wissen.json fehlt im Repo ' + c.repo; return false; }
    wissenMsg = '';
    let cur = null; try { cur = JSON.parse(localStorage.getItem(WK) || 'null'); } catch (_) {}
    if (cur && cur.v === f.sha && SEED.length) return false;
    let w; try { w = JSON.parse(f.text); } catch (_) { wissenMsg = 'wissen.json ist kein gültiges JSON'; return false; }
    if (!applyWissen(w)) { wissenMsg = 'wissen.json hat nicht das erwartete Format'; return false; }
    try { localStorage.setItem(WK, JSON.stringify({v: f.sha, w})); } catch (_) {}
    return true;
  } catch (e) { wissenMsg = e.msg || 'Wissen konnte nicht geladen werden'; return false; }
}
async function syncInit(){
  try {
    if (window.claude && claude.use) {
      const db = await claude.use('db'); if (!db) return;
      syncRef = db.doc('lexikon/state'); syncName = 'Claude-Konto'; syncKind = 'claude';
    } else {
      const c = ghConf(); syncKind = 'github'; syncName = 'GitHub (' + c.repo + ')';
      if (!c.token) { if (/^https?:$/.test(location.protocol)) setSync('auth'); return; }
      if (!navigator.onLine) { setSync('err'); window.addEventListener('online', () => location.reload(), {once: true}); return; }
      syncRef = githubRef(c); wissenNew = await loadWissen(c);
    }
    await pullNow();
    if (!root.c.length && SEED.length) { root = fromSeed(SEED); resetAll(); }
    else if (wissenNew) { const f = focus && focus.id; upgradeSeed(root); resetAll(); if (f && index.get(f)) setFocus(index.get(f), true); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pullNow(); });
    window.addEventListener('online', pullNow);
  } catch (e) { if (e && e.msg) wissenMsg = e.msg; syncFail(e); }
}
async function ghTest(c, out){
  const lines = [], add = (ok, t) => { lines.push((ok ? '✅ ' : '❌ ') + t); out.innerHTML = lines.map(esc).join('<br>'); };
  out.textContent = 'Teste …';
  if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) { add(false, 'Repo muss so aussehen: name/repo'); return; }
  if (!c.token) { add(false, 'Token fehlt'); return; }
  const api = ghApi(c);
  try {
    const r = await api.repo();
    add(true, 'Repo gefunden: ' + r.full_name);
    add(r.private, r.private ? 'Repo ist privat' : 'ACHTUNG: Repo ist öffentlich!');
    add(!!(r.permissions && r.permissions.push), r.permissions && r.permissions.push ? 'Token darf schreiben (Sync möglich)' : 'Token darf nicht schreiben – Contents: Read and write freigeben');
  } catch (e) { add(false, e.msg || 'GitHub nicht erreichbar'); return; }
  try { const w = await api.read(WISSEN_FILE); add(!!w, w ? 'wissen.json gefunden' : 'wissen.json fehlt im Repo'); } catch (e) { add(false, 'wissen.json: ' + (e.msg || 'Fehler')); }
  try { const s = await api.read(STATE_FILE); add(true, s ? 'Dein Stand (' + STATE_FILE + ') ist vorhanden' : 'Noch kein gespeicherter Stand – wird beim ersten Abgleich angelegt'); } catch (e) { add(false, STATE_FILE + ': ' + (e.msg || 'Fehler')); }
  add(!!(c.name && c.email) || true, c.name && c.email ? 'Commits als ' + c.name + ' <' + c.email + '>' : 'Commits laufen unter deinem GitHub-Konto (Name/E-Mail optional)');
}
function syncDialog(){
  const d = $('dlg'), c = ghConf();
  const f = (id, label, val, type, ph, hint) => '<label style="font-size:12px;display:block">' + label + '<input id="' + id + '" type="' + type + '" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;padding:8px;margin-top:3px;box-sizing:border-box" placeholder="' + esc(ph) + '" value="' + esc(val) + '"></label>' + (hint ? '<div class="empty" style="font-size:11px;margin:-4px 0 2px">' + hint + '</div>' : '');
  d.innerHTML = '<h3>Einstellungen · Sync mit GitHub</h3><div style="display:flex;flex-direction:column;gap:8px;min-width:260px;max-width:420px">' +
    f('g_repo', 'Repo (privat)', c.repo, 'text', 'name/Knowledge', 'Dort liegen wissen.json und dein Stand lexikon-stand.json.') +
    f('g_tok', 'GitHub-Token', '', 'password', c.token ? '(gespeichert – nur zum Ändern neu eingeben)' : 'github_pat_…', 'Fine-grained Token, nur für dieses Repo, „Contents: Read and write“. Bleibt nur auf diesem Gerät.') +
    f('g_dev', 'Gerätename', c.device, 'text', ghDevice(c), 'Erscheint in den Commits: „Sync from …“.') +
    f('g_name', 'Commit-Name (optional)', c.name, 'text', 'z. B. Sarah') +
    f('g_mail', 'Commit-E-Mail (optional)', c.email, 'email', 'z. B. sarah@…') +
    f('g_br', 'Branch', c.branch, 'text', 'main') +
    '<div id="g_out" class="empty" style="font-size:12px;line-height:1.5"></div>' +
    '<button class="btn" id="g_test">Verbindung testen</button>' +
    '<button class="btn pri" id="g_save">Speichern und abgleichen</button>' +
    (c.token ? '<button class="btn dng" id="g_off">Sync auf diesem Gerät beenden</button>' : '') +
    '<button class="btn" id="g_close">Schließen</button></div>';
  d.showModal();
  const read = () => { const o = ghConf(); o.repo = $('g_repo').value.trim(); const t = $('g_tok').value.trim(); if (t) o.token = t; o.device = $('g_dev').value.trim(); o.name = $('g_name').value.trim(); o.email = $('g_mail').value.trim(); o.branch = $('g_br').value.trim() || 'main'; return o; };
  $('g_close').onclick = () => d.close();
  $('g_test').onclick = () => ghTest(read(), $('g_out'));
  $('g_save').onclick = () => { const o = read(); if (!o.token) { $('g_out').textContent = '❌ Bitte den Token eintragen.'; return; } localStorage.setItem(GHK, JSON.stringify(o)); location.reload(); };
  if ($('g_off')) $('g_off').onclick = () => { const o = ghConf(); o.token = ''; localStorage.setItem(GHK, JSON.stringify(o)); location.reload(); };
}
/* Sync-Knopf: alles sofort abgleichen (eigene Änderungen hoch, Stand + Wissen runter, neue App-Version laden) */
let swText = null;
if (/^https?:$/.test(location.protocol)) fetch('sw.js?t=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.text() : null).then(t => { swText = t; }).catch(() => {});
let syncing = false;
async function syncAll(){
  if (syncing) return;
  if (!navigator.onLine) { setSync('err'); return; }
  syncing = true; setSync('busy');
  try {
    if (saveT) saveNow(); clearTimeout(pushT);
    if (swText) {
      const t = await fetch('sw.js?t=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.text() : null).catch(() => null);
      if (t && t !== swText) {
        await pushNow();
        try { const rg = await navigator.serviceWorker.getRegistration(); if (rg) await rg.update(); } catch (_) {}
        location.reload(); return;
      }
    }
    await pushNow();
    await pullNow();
    if (await loadWissen(ghConf())) { const f = focus && focus.id; upgradeSeed(root); resetAll(); if (f && index.get(f)) setFocus(index.get(f), true); }
    if (syncMsg === 'busy') setSync('ok');
  } catch (e) { syncFail(e); }
  syncing = false;
}
$('sync').onclick = () => { if (syncKind === 'claude') pullNow(); else if (!syncRef) syncDialog(); else syncAll(); };

/* ----- Start ----- */
(function init(){
  root = load() || fromSeed(SEED);
  reindex(); layout(); index.forEach(n => measure(n)); drawStatic();
  const h = (location.hash || '').slice(1);
  const start = (h && index.get(h)) || root;
  focus = start; setFocus(start, true);
  syncInit();
  window.__lex = {get focus(){ return focus; }, get index(){ return index; }, setFocus, E, V, T, get cam(){ return cam; }};
})();
