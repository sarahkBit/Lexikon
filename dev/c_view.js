/* ===== Ansicht: SVG-Karte, Animation, Kamera ===== */
const $ = id => document.getElementById(id);
const NSV = 'http://www.w3.org/2000/svg';
const svg = $('map');
function se(tag, attrs, parent){
  const e = document.createElementNS(NSV, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const gW = se('g', {}, svg), gStatic = se('g', {}, gW), gEdge = se('g', {}, gW), gShelf = se('g', {}, gW), gNode = se('g', {}, gW);
let SHELVES = [], BB = null;
let focus, open, pathSet = new Set();
let T = new Map(), V = new Map(), E = new Map();
let cam = {x: 0, y: 300, k: .5}, camT = {x: 0, y: 300, k: .5}, userCam = false;

/* ----- Zielzustände: Regalböden mit stehenden Büchern ----- */
const PL = 16, LIFT = 12;
function bbAdd(x0, y0, x1, y1){
  if (!BB) BB = {x0, y0, x1, y1};
  else { BB.x0 = Math.min(BB.x0, x0); BB.y0 = Math.min(BB.y0, y0); BB.x1 = Math.max(BB.x1, x1); BB.y1 = Math.max(BB.y1, y1); }
}
function placeShelf(p, s, st, base0, sel, connect, put){
  const kids = p.c; kids.forEach(measure);
  const MAXW = 420, GAP = 3, rows = []; let cur = [], cw = 0;
  kids.forEach(k => { if (cur.length && cw + k.sp.w + GAP > MAXW) { rows.push(cur); cur = []; cw = 0; } cur.push(k); cw += k.sp.w + GAP; });
  if (cur.length) rows.push(cur);
  const XS = s * (CAB_HW + 16 + 34);
  rows.forEach((row, ri) => {
    const rw = row.reduce((a, k) => a + k.sp.w, 0) + GAP * (row.length - 1), rh = Math.max.apply(null, row.map(k => k.sp.h));
    st.b = st.b === null ? base0 : st.b + PL + 8 + rh + 26;
    const x0 = s > 0 ? XS : XS - rw;
    let x = x0;
    row.forEach(k => { put(k, x + k.sp.w / 2, st.b - k.sp.h / 2 - (k === sel ? LIFT : 0), 1, 1); x += k.sp.w + GAP; });
    const px0 = (connect && ri === 0 && s < 0) ? x0 - 14 : x0 - 14, px1 = x0 + rw + 14;
    SHELVES.push({x0: px0, x1: px1, y: st.b, label: ri === 0 ? p : null, cab: connect && ri === 0 ? s : 0});
    bbAdd(x0 - 14, st.b - rh - LIFT - 14, px1, st.b + PL);
  });
}
function computeTargets(){
  T = new Map(); SHELVES = []; BB = null;
  const put = (n, x, y, f, op) => T.set(n.id, {x, y, f, op});
  put(root, 0, 0, 1, 1);
  root.c.forEach(c => put(c, c.px, c.py, 1, 1));
  const chain = pathOf(open), ch = chain[1];
  if (ch) {
    const st = {b: null}, base0 = ch.py + ch.lw.h / 2 + 7;
    for (let i = 1; i < chain.length; i++) {
      const p = chain[i]; if (!p.c.length) break;
      const sel = chain[i + 1] || (focus.parent === p ? focus : null);
      placeShelf(p, ch.side, st, base0, sel, i === 1, put);
    }
  }
}
function drawShelves(){
  gShelf.textContent = '';
  if (!SHELVES.length) return;
  const g = se('g', {class: 'shelfg'}, gShelf);
  SHELVES.forEach(S => {
    let a = S.x0, b = S.x1;
    if (S.cab > 0) a = CAB_HW + 6; else if (S.cab < 0) b = -(CAB_HW + 6);
    se('rect', {x: a, y: S.y, width: b - a, height: PL, rx: 2.5, fill: '#8a6a3a', stroke: '#4a2e18', 'stroke-width': 1.2}, g);
    se('rect', {x: a, y: S.y, width: b - a, height: 3, rx: 1.5, fill: '#b8975a'}, g);
    if (S.label) {
      const t = se('text', {x: S.x0 + 6, y: S.y + PL - 4.5, 'font-size': 10.5, 'font-style': 'italic', fill: '#f6e3b0', 'font-family': FONT}, g);
      let s = label(S.label);
      const maxw = (S.x1 - S.x0) - 12;
      while (s.length > 4 && textW(s, 10.5, false) > maxw) s = s.slice(0, -2);
      t.textContent = s;
    }
  });
}

/* ----- Elemente ----- */
const SP = 11; /* Buchrücken-Breite (liegende Kapitelbücher) */
function tinyBook(parent, n){
  const h = hash(n.id), g = se('g', {transform: 'rotate(' + ((h % 7) - 3) + ')'}, parent);
  const ht = 9.5 + (h >> 3) % 4, w = 5.2 + (h >> 5) % 2;
  const r = se('rect', {x: -w / 2, y: -ht / 2, width: w, height: ht, rx: .9, stroke: '#f3e2b6', 'stroke-width': .6}, g);
  return {g, r};
}
function createEl(n){
  const col = n.col;
  const edge = se('path', {fill: 'none', display: 'none'}, gEdge);
  const g = se('g', {class: 'nd', 'data-id': n.id}, gNode);
  const ttl = se('title', {}, g); ttl.textContent = label(n);
  const hit = se('circle', {r: 12, fill: 'transparent'}, g);
  const tb = tinyBook(g, n); tb.r.setAttribute('fill', col);
  const pg = se('g', {}, g);
  const o = {n, g, edge, hit, dot: tb.g, dotr: tb.r, pg, ttl};
  if (n.depth === 0) {
    o.rect = se('circle', {r: 46, fill: col, stroke: '#d9b45f', 'stroke-width': 4, class: 'pill'}, pg);
    se('circle', {r: 38, fill: 'none', stroke: 'rgba(232,201,122,.8)', 'stroke-width': 1.2, 'stroke-dasharray': '2 3'}, pg);
    o.txt = se('text', {'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#f6e3b0', 'font-weight': 700, 'font-size': 21, 'letter-spacing': '.04em'}, pg);
    o.txt.textContent = 'Pflege';
  } else if (n.depth === 1) {
    const pr = isTop(n) ? se('g', {transform: 'rotate(' + (90 - LEAN) + ')'}, pg) : pg; /* angelehnt: Schrift von oben nach unten */
    const bk = se('g', {class: 'bk'}, pr);
    o.pages = se('rect', {fill: '#f1e4c0', stroke: '#a98a55', 'stroke-width': .8, rx: 2}, bk);
    o.rect = se('rect', {class: 'pill', rx: 3}, bk);
    o.spine = se('rect', {rx: 3}, bk);
    o.sl = se('path', {fill: 'none', 'stroke-width': 1}, bk);
    o.inner = se('rect', {fill: 'none', stroke: 'rgba(232,201,122,.8)', 'stroke-width': .9, rx: 2}, bk);
    o.txt = se('text', {'text-anchor': 'middle'}, pr);
    o.bd = se('path', {d: 'M-4.5,0 L4.5,0 L4.5,14 L0,10.4 L-4.5,14 Z', fill: '#b8312f', stroke: '#fbf0d6', 'stroke-width': 1}, pr);
    o.bn = se('g', {}, pr);
    se('circle', {r: 7.5, fill: '#e8c14a', stroke: '#fbf0d6', 'stroke-width': 1.4}, o.bn);
    o.bnt = se('text', {'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 8.5, 'font-weight': 700, fill: '#5a4500'}, o.bn);
    layoutPill(o);
  } else {
    /* stehendes Buch, Schrift auf dem Rücken (von oben nach unten) */
    const bk = se('g', {class: 'bk'}, pg);
    o.rect = se('rect', {class: 'pill', rx: 2.5}, bk);
    o.spine = se('rect', {rx: 2}, bk);
    o.sl = se('path', {fill: 'none', 'stroke-width': 1.2}, bk);
    o.inner = se('rect', {display: 'none'}, bk);
    o.txt = se('text', {}, pg);
    o.bd = se('path', {d: 'M-3.5,0 L3.5,0 L3.5,-13 L0,-9.5 L-3.5,-13 Z', fill: '#b8312f', stroke: '#fbf0d6', 'stroke-width': 1}, pg);
    o.bn = se('g', {}, pg);
    se('circle', {r: 7.5, fill: '#e8c14a', stroke: '#fbf0d6', 'stroke-width': 1.4}, o.bn);
    o.bnt = se('text', {'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 8.5, 'font-weight': 700, fill: '#5a4500'}, o.bn);
    layoutPill(o);
  }
  E.set(n.id, o);
  return o;
}
function layoutPill(o){
  const n = o.n; measure(n);
  const S = (el, a) => { for (const k in a) el.setAttribute(k, a[k]); };
  if (n.depth >= 2) {
    const L = n.sp, x0 = -L.w / 2, y0 = -L.h / 2, m = L.lines.length;
    S(o.rect, {x: x0, y: y0, width: L.w, height: L.h});
    S(o.spine, {x: x0, y: y0, width: 5, height: L.h});
    S(o.sl, {d: 'M' + x0 + ',' + (y0 + 7) + ' H' + (x0 + L.w) + ' M' + x0 + ',' + (y0 + 10.5) + ' H' + (x0 + L.w) + ' M' + x0 + ',' + (y0 + L.h - 10.5) + ' H' + (x0 + L.w) + ' M' + x0 + ',' + (y0 + L.h - 7) + ' H' + (x0 + L.w)});
    o.txt.textContent = ''; o.txt.setAttribute('transform', 'rotate(90)');
    L.lines.forEach((ln, i) => { const t = se('tspan', {x: y0 + 18, y: -((i - (m - 1) / 2) * (L.fs + 3)) * -1 - 2.5 + L.fs * 0.35}, o.txt); t.textContent = ln; });
    o.txt.setAttribute('font-size', L.fs); o.txt.setAttribute('font-family', FONT);
    o.bd.setAttribute('transform', 'translate(' + (x0 + L.w - 13) + ',' + (y0 + 1) + ')');
    o.bn.setAttribute('transform', 'translate(' + (x0 + L.w / 2 + 2.5) + ',' + (y0 + L.h - 19) + ')');
    o.ttl.textContent = label(n);
    return;
  }
  const L = n.lw, x0 = -L.w / 2, y0 = -L.h / 2;
  S(o.pages, {x: x0 + 3, y: y0 + 3, width: L.w, height: L.h});
  S(o.rect, {x: x0, y: y0, width: L.w, height: L.h});
  S(o.spine, {x: x0, y: y0, width: SP, height: L.h});
  S(o.sl, {d: 'M' + (x0 + SP) + ',' + (y0 + 1) + ' V' + (y0 + L.h - 1) + ' M' + x0 + ',' + (y0 + 5) + ' H' + (x0 + SP) + ' M' + x0 + ',' + (y0 + L.h - 5) + ' H' + (x0 + SP)});
  S(o.inner, {x: x0 + SP + 4, y: y0 + 4, width: L.w - SP - 8, height: L.h - 8});
  o.txt.textContent = '';
  const fs = L.fs, ty = -(L.lines.length - 1) * (fs + 3) / 2, cx = SP / 2;
  L.lines.forEach((ln, i) => { const t = se('tspan', {x: cx, y: ty + i * (fs + 3) + fs * 0.35}, o.txt); t.textContent = ln; });
  o.txt.setAttribute('font-size', fs); o.txt.setAttribute('font-weight', 700);
  o.bd.setAttribute('transform', 'translate(' + (L.w / 2 - 16) + ',' + (y0 - 6) + ')');
  o.bn.setAttribute('transform', 'translate(' + (x0 + 3) + ',' + (y0 + 2) + ')');
  o.ttl.textContent = label(n);
}
function styleEl(o){
  const n = o.n;
  if (n.depth === 0) { o.g.classList.toggle('sel', focus === n); return; }
  o.rect.setAttribute('fill', n.col);
  o.rect.setAttribute('stroke', shade(n.col, -.45));
  o.spine.setAttribute('fill', shade(n.col, -.3));
  o.sl.setAttribute('stroke', '#e8c97a');
  o.inner.style.display = n.depth === 1 ? '' : 'none';
  o.txt.setAttribute('fill', '#fbf0d6');
  o.g.classList.toggle('sel', focus === n);
  o.bd.style.display = hasContent(n) ? '' : 'none';
  const nn = n.nt.length; o.bn.style.display = nn ? '' : 'none';
  if (nn) o.bnt.textContent = nn;
  o.dotr.setAttribute('fill', hasContent(n) ? '#b8312f' : n.col);
}

/* ----- Animation ----- */
let raf = 0, lastT = 0;
function kick(){ if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now){
  raf = 0;
  const dt = Math.min((now - lastT) / 1000, .05); lastT = now;
  const a = 1 - Math.exp(-dt * 9);
  let busy = false;
  E.forEach((o, id) => {
    const t = T.get(id), n = o.n;
    let v = V.get(id);
    if (!v) { const pv = n.parent && V.get(n.parent.id); v = {x: pv ? pv.x : n.px, y: pv ? pv.y : n.py, f: 0, op: 0}; V.set(id, v); }
    const tg = t || {x: v.x, y: v.y, f: 0, op: 0};
    const dx = tg.x - v.x, dy = tg.y - v.y, df = tg.f - v.f, dop = tg.op - v.op;
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(df) + Math.abs(dop) > .004) {
      v.x += dx * a; v.y += dy * a; v.f += df * a; v.op += dop * a; busy = true;
    } else { v.x = tg.x; v.y = tg.y; v.f = tg.f; v.op = tg.op; }
    if (!t && v.op < .02) { o.g.remove(); o.edge.remove(); E.delete(id); V.delete(id); return; }
    paintEl(o, v);
  });
  /* Kamera */
  const ck = 1 - Math.exp(-dt * 7);
  if (Math.abs(camT.x - cam.x) + Math.abs(camT.y - cam.y) + Math.abs(camT.k - cam.k) * 300 > .3) {
    cam.x += (camT.x - cam.x) * ck; cam.y += (camT.y - cam.y) * ck; cam.k += (camT.k - cam.k) * ck; busy = true;
  } else { cam.x = camT.x; cam.y = camT.y; cam.k = camT.k; }
  applyCam();
  if (busy) kick();
}
function paintEl(o, v){
  const n = o.n, f = Math.max(0, Math.min(1, v.f));
  o.g.setAttribute('transform', 'translate(' + v.x.toFixed(1) + ',' + v.y.toFixed(1) + ')');
  o.g.setAttribute('opacity', Math.max(0, Math.min(1, v.op)).toFixed(2));
  o.dot.setAttribute('opacity', (1 - f).toFixed(2));
  o.hit.style.pointerEvents = f < .5 ? 'all' : 'none';
  if (f < .03) o.pg.style.display = 'none';
  else { o.pg.style.display = ''; const s = .3 + .7 * f; o.pg.setAttribute('transform', 'scale(' + s.toFixed(3) + ')'); o.pg.setAttribute('opacity', f.toFixed(2)); }
}
function sync(){
  computeTargets(); drawShelves();
  T.forEach((t, id) => { const n = index.get(id); if (n && !E.has(id)) createEl(n); });
  E.forEach(o => styleEl(o));
  /* Reihenfolge: ausgewählte Knoten nach oben */
  const top = E.get(focus.id); if (top) gNode.appendChild(top.g);
  kick();
}

/* ----- Kamera ----- */
function viewRect(){
  const W = svg.clientWidth, H = svg.clientHeight, p = $('panel');
  let aw = W, ah = H;
  if (!p.classList.contains('hide')) { if (W > 820) aw = W - 380; else ah = H - p.offsetHeight; }
  return {W, H, cx: aw / 2, cy: ah / 2, aw, ah};
}
function applyCam(){
  const r = viewRect();
  gW.setAttribute('transform', 'translate(' + (r.cx - cam.x * cam.k).toFixed(2) + ',' + (r.cy - cam.y * cam.k).toFixed(2) + ') scale(' + cam.k.toFixed(4) + ')');
}
function fit(jump){
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (x, y, w, h) => { x0 = Math.min(x0, x - w / 2); x1 = Math.max(x1, x + w / 2); y0 = Math.min(y0, y - h / 2); y1 = Math.max(y1, y + h / 2); };
  const r = viewRect(), wide = r.aw > 700;
  if (open === root || !BB) {
    root.c.forEach(c => {
      if (isTop(c)) { const s = Math.sin(LEAN * D2R), co = Math.cos(LEAN * D2R); add(c.px, c.py, c.lw.w * s + c.lw.h * co, c.lw.w * co + c.lw.h * s); }
      else add(c.px, c.py, c.lw.w, c.lw.h);
    });
    add(0, -20, 100, 100);
  } else {
    x0 = BB.x0; x1 = BB.x1; y0 = BB.y0; y1 = BB.y1;
    const ch = pathOf(open)[1];
    if (wide && ch) add(ch.px, ch.py, ch.lw.w, ch.lw.h);
  }
  const m = 36;
  let k = Math.min((r.aw - m * 2) / Math.max(x1 - x0, 1), (r.ah - m * 2) / Math.max(y1 - y0, 1));
  const minK = r.W < 820 ? .36 : .25;
  k = Math.max(minK, Math.min(1.15, k));
  camT = {x: (x0 + x1) / 2, y: (y0 + y1) / 2, k};
  if (open === root && r.W < 820) camT.y = y0 + (r.ah / 2 - m) / k;
  userCam = false;
  if (jump) { cam = Object.assign({}, camT); applyCam(); }
  kick();
}

/* ----- Statisch: Bücherregal ----- */
function drawStatic(){
  gStatic.textContent = '';
  const k = root.c.filter(c => !isTop(c)).length, nl = Math.ceil(k / 2);
  const top = shelfY(0) - SHELF_DY + 6, bot = shelfY(Math.max(nl - 1, 0)) + 18, hw = CAB_HW;
  /* Rückwand */
  se('rect', {x: -hw, y: top, width: 2 * hw, height: bot - top, fill: '#5b3d22', opacity: .55}, gStatic);
  /* Bücherreihen hinter den Kapiteln */
  for (let j = 0; j < nl; j++) {
    const yp = shelfY(j);
    [-1, 1].forEach(s => {
      let x = 8, i = 0;
      while (x < hw - 14) {
        const h = hash('b' + j + s + i), w = 7 + h % 7, ht = 40 + (h >> 4) % 36, col = COL[(h >> 9) % COL.length];
        const bx = s < 0 ? -x - w : x;
        const r = se('rect', {x: bx, y: yp - ht, width: w - 1, height: ht, rx: 1.2, fill: col, opacity: .62}, gStatic);
        se('line', {x1: bx + 1, x2: bx + w - 2, y1: yp - ht + 5, y2: yp - ht + 5, stroke: '#e8c97a', 'stroke-width': .8, opacity: .55}, gStatic);
        se('line', {x1: bx + 1, x2: bx + w - 2, y1: yp - 9, y2: yp - 9, stroke: '#e8c97a', 'stroke-width': .8, opacity: .45}, gStatic);
        x += w; i++;
      }
    });
    se('rect', {x: -hw, y: yp, width: 2 * hw, height: 12, fill: '#8a6a3a', stroke: '#4a2e18', 'stroke-width': 1.2}, gStatic);
    se('rect', {x: -hw, y: yp, width: 2 * hw, height: 2.5, fill: '#b8975a'}, gStatic);
  }
  /* Kleine Bücher neben den Kapiteln = Unterpunkte */
  root.c.forEach(ch => {
    const m = ch.c.length; if (!m || !ch.lw || isTop(ch)) return;
    const s = ch.side, avail = CAB_HW - 10 - (Math.abs(ch.px) + ch.lw.w / 2) - 8;
    const step = Math.max(3.4, Math.min(6.4, avail / m)), cnt = Math.min(m, Math.max(1, Math.floor(avail / 3.4)));
    const yb = ch.py + ch.lw.h / 2 + 7;
    for (let i = 0; i < cnt; i++) {
      const h = hash(ch.id + 'k' + i), bh = 17 + h % 9, bw = Math.max(2.6, step - 1.2);
      const bx = ch.px + s * (ch.lw.w / 2 + 10 + i * step) - (s < 0 ? bw : 0);
      se('rect', {x: bx, y: yb - bh, width: bw, height: bh, rx: .8, fill: ch.col, stroke: '#f3e2b6', 'stroke-width': .6}, gStatic);
      se('line', {x1: bx, x2: bx + bw, y1: yb - bh + 3, y2: yb - bh + 3, stroke: '#e8c97a', 'stroke-width': .7}, gStatic);
    }
  });
  /* Rahmen: Seiten, Mittelbrett, Sockel, Krone */
  const wood = {fill: '#7a5230', stroke: '#3f2512', 'stroke-width': 1.5};
  se('rect', Object.assign({x: -hw - 16, y: top - 22, width: 16, height: bot - top + 22 + 20, rx: 3}, wood), gStatic);
  se('rect', Object.assign({x: hw, y: top - 22, width: 16, height: bot - top + 22 + 20, rx: 3}, wood), gStatic);
  se('rect', Object.assign({x: -5, y: top, width: 10, height: bot - top}, wood), gStatic);
  se('rect', Object.assign({x: -hw - 26, y: bot, width: 2 * hw + 52, height: 20, rx: 4}, wood), gStatic);
  se('rect', Object.assign({x: -hw - 26, y: top - 40, width: 2 * hw + 52, height: 20, rx: 4}, wood), gStatic);
  se('rect', {x: -hw - 26, y: top - 40, width: 2 * hw + 52, height: 3, fill: '#b8975a', rx: 1}, gStatic);
  se('rect', {x: -hw - 16, y: top - 22, width: 2 * hw + 32, height: 4, fill: 'rgba(0,0,0,.25)'}, gStatic);
}

/* ----- Eingaben: Ziehen, Zoomen, Tippen ----- */
const pts = new Map(); let down = null, pinch0 = null;
function s2w(px, py){ const r = viewRect(), b = svg.getBoundingClientRect(); return {x: cam.x + (px - b.left - r.cx) / cam.k, y: cam.y + (py - b.top - r.cy) / cam.k}; }
function zoomAt(px, py, k2){
  const r = viewRect(), b = svg.getBoundingClientRect(), w = s2w(px, py);
  k2 = Math.max(.15, Math.min(2.2, k2));
  cam.k = k2; cam.x = w.x - (px - b.left - r.cx) / k2; cam.y = w.y - (py - b.top - r.cy) / k2;
  camT = Object.assign({}, cam); userCam = true; applyCam();
}
svg.addEventListener('pointerdown', e => {
  pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pts.size === 1) down = {x: e.clientX, y: e.clientY, t: e.target, moved: false};
  else { down = null; const a = [...pts.values()]; pinch0 = {d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), k: cam.k}; }
  try { svg.setPointerCapture(e.pointerId); } catch (_) {}
});
svg.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 1 && down) {
    if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; svg.classList.add('drag'); }
    if (down.moved) { cam.x -= (e.clientX - ox) / cam.k; cam.y -= (e.clientY - oy) / cam.k; camT = Object.assign({}, cam); userCam = true; applyCam(); }
  } else if (pts.size === 2 && pinch0) {
    const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, pinch0.k * d / pinch0.d);
  }
});
function endPtr(e){
  const had = pts.has(e.pointerId); pts.delete(e.pointerId);
  if (pts.size < 2) pinch0 = null;
  svg.classList.remove('drag');
  if (had && down && !down.moved && e.type === 'pointerup') {
    const el = down.t && down.t.closest ? down.t.closest('.nd') : null;
    if (el) onNodeClick(el.getAttribute('data-id'));
  }
  if (pts.size === 0) down = null;
}
svg.addEventListener('pointerup', endPtr); svg.addEventListener('pointercancel', endPtr);
svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015))); }, {passive: false});

function onNodeClick(id){
  const n = index.get(id); if (!n) return;
  if (n === focus && n !== root) setFocus(n.parent);
  else setFocus(n);
}
function setFocus(n, jump){
  focus = n; open = (n.c.length || n === root) ? n : n.parent;
  pathSet = new Set(pathOf(open));
  sync(); fit(jump);
  renderPanel(); renderCrumbs();
  try { history.replaceState(null, '', n === root ? location.pathname + location.search : '#' + n.id); } catch (_) {}
  $('panel').classList.remove('hide'); $('toggle').textContent = '▾';
}
