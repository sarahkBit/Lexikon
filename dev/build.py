import json, re
import sys, os
# Aufruf aus dem Ordner dev/:  python3 build.py        -> schlanke App nach ../public (ohne Wissen)
#                              python3 build.py full   -> App mit eingebautem Wissen nach out/ (Mac-Datei, Claude-Link)
WP = next((a.split('=',1)[1] for a in sys.argv if a.startswith('--wissen=')), '../../Knowledge/wissen.json')
if 'full' in sys.argv:
    _w = json.load(open(WP)); seed, T = _w['kapitel'], _w['texte']
else:
    seed, T = [], {}
css = open('style.css').read()
import sys
LEAN = 'full' not in sys.argv
data = ('let SEED = [];\nlet SEED_TEXT = {};\n') if LEAN else ('let SEED = ' + json.dumps(seed, ensure_ascii=False) + ';\nlet SEED_TEXT = ' + json.dumps(T, ensure_ascii=False) + ';\n')
js = data + open('b_core.js').read() + '\n' + open('c_view.js').read() + '\n' + open('d_panel.js').read()
html = f'''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Lernlexikon Pflege</title>
<style>
{css}
</style></head><body>
<div id="app">
<header><h1><svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 5c3-1.5 6-1.5 9 .5 3-2 6-2 9-.5v13c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5z" fill="none" stroke="#e8c97a" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 5.5v13" stroke="#e8c97a" stroke-width="1.6"/></svg><span>Lernlexikon Pflege</span></h1><input id="q" type="search" placeholder="Suchen …" autocomplete="off"><span id="sync"></span><span id="net"></span><button class="btn" id="menu" title="Sichern, Laden, Export">⋯</button></header>
<nav id="crumbs"></nav>
<main>
<svg id="map" xmlns="http://www.w3.org/2000/svg"></svg>
<div id="res"></div>
<div id="zoomc"><button class="btn" id="zin" title="Vergrößern">＋</button><button class="btn" id="zout" title="Verkleinern">－</button><button class="btn" id="zfit" title="Ansicht einpassen">⌖</button></div>
<div id="legend"><b>So geht’s:</b> Auf ein Buch tippen = öffnen, nochmal = zu. <b>Kleine Bücher</b> daneben sind Unterpunkte. <span class="rib"></span> Lesezeichen = Inhalt vorhanden (Text antippen = aufschlagen) · <span class="tab"></span> Zettel = Notiz. <a href="#" id="legendx" style="color:var(--acc)">Ausblenden</a></div>
<button class="btn pri" id="toggle">☰ Details</button>
<aside id="panel"><div id="phead"></div><div id="pbody"></div></aside>
</main>
</div>
<div id="reader"></div>
<dialog id="dlg"></dialog>
<input type="file" id="file" accept="application/json,.json" style="display:none">
<script>
{js}
</script>
</body></html>'''
os.makedirs('out', exist_ok=True)
OUTHTML = 'out/Lernlexikon-Pflege_lean.html' if LEAN else 'out/Lernlexikon-Pflege.html'
PW = '../public' if LEAN else 'out/pwa'
open(OUTHTML, 'w').write(html)
print(len(html))

import os, shutil
from PIL import Image, ImageDraw
os.makedirs(PW, exist_ok=True)
head = '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#4a2e1b"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Lexikon"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><script>window.PWA=true</script>'
open(PW + '/index.html','w').write(html.replace('<title>', head + '<title>', 1))
VER = str(abs(hash(html)) % 10**8)
open(PW + '/sw.js','w').write("""const C='lexikon-%s';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const nav=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
  if(nav){ /* Seite: immer zuerst die neue Version holen, nur offline die gespeicherte */
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put('./index.html',cp))}return r}).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(m=>m||fetch(e.request)));
});
""" % VER)
open(PW + '/manifest.webmanifest','w').write(json.dumps({"name":"Lernlexikon Pflege","short_name":"Lexikon","start_url":"./index.html","scope":"./","display":"standalone","background_color":"#2e1b0e","theme_color":"#4a2e1b","lang":"de","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}, indent=1))
def icon(sz):
    im = Image.new('RGB', (sz, sz), '#4a2e1b'); d = ImageDraw.Draw(im); u = sz / 100
    d.rounded_rectangle([4*u,4*u,96*u,96*u], radius=18*u, outline='#d9b45f', width=int(3*u))
    cols = ['#1f5f66','#a8431f','#2f5d3e','#8a2433','#25476b']
    x = 22*u
    for i, c in enumerate(cols):
        h = (46 + (i*11) % 18) * u; w = 10*u
        d.rounded_rectangle([x, 74*u-h, x+w, 74*u], radius=2*u, fill=c, outline='#f3e2b6', width=max(1,int(u*.8)))
        d.line([x+u, 74*u-h+7*u, x+w-u, 74*u-h+7*u], fill='#e8c97a', width=max(1,int(u*1.2)))
        x += w + 2.5*u
    d.rectangle([16*u, 74*u, 84*u, 80*u], fill='#b8975a')
    im.save(PW + '/icon-%d.png' % sz)
icon(192); icon(512)
open(PW + '/README.txt','w').write("""Lernlexikon Pflege – Offline-Paket (PWA)

1) Den Ordner auf einen https-Webspace legen (z. B. GitHub Pages, Netlify, eigener Server).
2) Die Seite einmal MIT Netz im Browser öffnen (iPhone: Safari).
3) Teilen-Symbol -> „Zum Home-Bildschirm“. Ab jetzt öffnet sie auch ohne Netz.
4) Notizen und Texte werden auf dem Gerät gespeichert. Regelmäßig im Menü (⋯) „Sichern als Datei“ nutzen.
Hinweis: Handy und Mac haben getrennte Speicher; es gibt keinen automatischen Abgleich (Datei sichern/laden).
""")

