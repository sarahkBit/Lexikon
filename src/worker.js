/* Lernlexikon Pflege – Sync-Server (Cloudflare Worker)
 * Speichert den Lexikon-Stand in einem KV-Speicher (Binding "LEX").
 * Zugriff nur mit dem geheimen Schlüssel SYNC_KEY (Header "Authorization: Bearer …").
 *
 *   GET  /api/state        -> {json, t}   (404, wenn noch nichts gespeichert ist)
 *   PUT  /api/state        <- {json, t}   (409 + aktueller Stand, wenn der Server neuer ist)
 *   GET  /api/wissen       -> Wissensdatei aus deinem privaten GitHub-Repo (nur mit Schlüssel)
 *   GET  /api/history      -> Liste der stündlichen Sicherungen (60 Tage)
 *   GET  /api/history/<id> -> eine Sicherung {json, t}
 */
const MAX_BYTES = 3_000_000;
const HISTORY_DAYS = 60;

function reply(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-lexikon': '1',
      'x-content-type-options': 'nosniff',
    }, extra),
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get('origin');
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
    'access-control-expose-headers': 'x-wissen-v, x-lexikon',
    'access-control-max-age': '86400',
    'vary': 'Origin',
  };
}

async function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); }

async function sameSecret(given, secret) {
  const [a, b] = await Promise.all([sha(given), sha(secret)]);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a, b);
  const x = new Uint8Array(a), y = new Uint8Array(b); let r = 0;
  for (let i = 0; i < x.length; i++) r |= x[i] ^ y[i];
  return r === 0;
}

async function authorized(request, env) {
  if (!env.SYNC_KEY || String(env.SYNC_KEY).length < 16) return 'setup';
  const m = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '');
  if (!m) return false;
  return sameSecret(m[1], String(env.SYNC_KEY));
}

function validDoc(d) {
  if (!d || typeof d.json !== 'string' || typeof d.t !== 'number' || !isFinite(d.t)) return false;
  if (d.json.length > MAX_BYTES) return false;
  try { const o = JSON.parse(d.json); return !!o && o.id === 'root' && Array.isArray(o.c); } catch (_) { return false; }
}

async function hex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }

/* Das Wissen liegt in einem privaten GitHub-Repo. Der Worker holt es mit einem nur lesenden Token und
 * gibt es nur nach Schlüsselprüfung weiter. Kurzer Zwischenspeicher (60 s), damit GitHub nicht ständig gefragt wird. */
async function wissen(env, R, cors) {
  const repo = String(env.WISSEN_REPO || '');
  if (!repo || !env.GITHUB_TOKEN) return R({error: 'setup', hint: 'WISSEN_REPO und GITHUB_TOKEN fehlen.'}, 503);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || repo.split('/').some(s => /^\.+$/.test(s))) return R({error: 'setup', hint: 'WISSEN_REPO muss so aussehen: name/repo'}, 503);
  const api = String(env.GITHUB_API || 'https://api.github.com').replace(/\/+$/, '');
  const ck = new Request('https://wissen.cache/' + encodeURIComponent(repo));
  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  let text = null, v = '';
  const hit = cache ? await cache.match(ck) : null;
  if (hit) { text = await hit.text(); v = hit.headers.get('x-wissen-v') || ''; }
  else {
    let g;
    try {
      g = await fetch(api + '/repos/' + repo + '/contents/wissen.json', {headers: {
        'authorization': 'Bearer ' + env.GITHUB_TOKEN,
        'accept': 'application/vnd.github.raw+json',
        'user-agent': 'lernlexikon-worker',
        'x-github-api-version': '2022-11-28',
      }});
    } catch (_) { return R({error: 'github', hint: 'GitHub nicht erreichbar'}, 502); }
    if (!g.ok) return R({error: 'github', status: g.status, hint: g.status === 404 ? 'wissen.json oder Repo nicht gefunden (Name/Token prüfen)' : g.status === 401 || g.status === 403 ? 'Token ungültig oder ohne Leserecht' : 'Fehler bei GitHub'}, 502);
    text = await g.text();
    try { const o = JSON.parse(text); if (!Array.isArray(o.kapitel) || !o.texte) throw 0; } catch (_) { return R({error: 'format', hint: 'wissen.json hat nicht das erwartete Format'}, 502); }
    v = (await hex(await sha(text))).slice(0, 16);
    if (cache) await cache.put(ck, new Response(text, {headers: {'x-wissen-v': v, 'cache-control': 'max-age=60'}}));
  }
  return new Response(text, {status: 200, headers: Object.assign({
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-lexikon': '1', 'x-content-type-options': 'nosniff', 'x-wissen-v': v}, cors)});
}

async function handleApi(request, env, url) {
  const cors = corsHeaders(request, env);
  const R = (o, s = 200) => reply(o, s, cors);
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});

  const auth = await authorized(request, env);
  if (auth === 'setup') return R({error: 'setup', hint: 'SYNC_KEY ist noch nicht gesetzt (mindestens 16 Zeichen).'}, 503);
  if (!auth) return R({error: 'auth'}, 401);
  if (!env.LEX) return R({error: 'setup', hint: 'KV-Speicher LEX fehlt.'}, 503);

  const path = url.pathname.replace(/\/+$/, '');

  if (path === '/api/state') {
    if (request.method === 'GET') {
      const cur = await env.LEX.get('state', 'json');
      return cur ? R(cur) : R({error: 'leer'}, 404);
    }
    if (request.method === 'PUT') {
      const len = +request.headers.get('content-length') || 0;
      if (len > MAX_BYTES + 1000) return R({error: 'zu groß'}, 413);
      let body; try { body = await request.json(); } catch (_) { return R({error: 'ungültig'}, 400); }
      if (!validDoc(body)) return R({error: 'ungültig'}, 400);
      const cur = await env.LEX.get('state', 'json');
      if (cur && body.t < cur.t) return R(cur, 409);
      if (cur) {
        const hk = 'h:' + new Date().toISOString().slice(0, 13);
        if (!(await env.LEX.get(hk, 'stream'))) await env.LEX.put(hk, JSON.stringify(cur), {expirationTtl: HISTORY_DAYS * 86400});
      }
      await env.LEX.put('state', JSON.stringify({json: body.json, t: body.t}));
      return R({ok: true, t: body.t});
    }
    return R({error: 'Methode'}, 405);
  }

  if (path === '/api/wissen' && request.method === 'GET') return wissen(env, R, cors);

  if (path === '/api/history' && request.method === 'GET') {
    const l = await env.LEX.list({prefix: 'h:'});
    return R({items: l.keys.map(k => k.name.slice(2)).sort().reverse()});
  }
  const hm = /^\/api\/history\/([0-9T:\-]{13})$/.exec(path);
  if (hm && request.method === 'GET') {
    const v = await env.LEX.get('h:' + hm[1], 'json');
    return v ? R(v) : R({error: 'unbekannt'}, 404);
  }
  return R({error: 'unbekannt'}, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return handleApi(request, env, url);
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Nicht gefunden', {status: 404});
  },
};
