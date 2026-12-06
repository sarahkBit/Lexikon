const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs'); const crypto=require('crypto');
const files={'wissen.json':fs.readFileSync('repo-wissen/wissen.json','utf8')}; const commits=[]; let perms={push:true}; const TOK='github_pat_TEST'; const SWP=process.env.SWP;
const sha=t=>crypto.createHash('sha1').update(t).digest('hex');
async function route(r){ const q=r.request(), u=new URL(q.url()), h=q.headers();
 const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT,OPTIONS'};
 if(q.method()==='OPTIONS') return r.fulfill({status:204,headers:cors});
 if(h.authorization!=='Bearer '+TOK) return r.fulfill({status:401,headers:cors,body:'{"message":"Bad credentials"}'});
 const m=u.pathname.match(/^\/repos\/sarahkBit\/Knowledge(\/contents\/(.+))?$/); if(!m) return r.fulfill({status:404,headers:cors,body:'{}'});
 if(!m[2]) return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({full_name:'sarahkBit/Knowledge',private:true,permissions:perms})});
 const p=m[2];
 if(q.method()==='GET'){ if(!(p in files)) return r.fulfill({status:404,headers:cors,body:'{}'}); return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({sha:sha(files[p]),content:Buffer.from(files[p]).toString('base64').replace(/(.{60})/g,'$1\n'),download_url:'x'})}); }
 if(q.method()==='PUT'){ const b=JSON.parse(q.postData()); if(!perms.push) return r.fulfill({status:403,headers:cors,body:'{}'});
   if(p in files && b.sha!==sha(files[p])) return r.fulfill({status:409,headers:cors,body:'{}'}); if(!(p in files) && b.sha) return r.fulfill({status:422,headers:cors,body:'{}'});
   files[p]=Buffer.from(b.content,'base64').toString('utf8'); commits.push(b.message+(b.committer?' ['+b.committer.name+']':'')); return r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify({content:{sha:sha(files[p])}})}); }
}
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const errs=[];
 const dev=async()=>{ const ctx=await b.newContext({viewport:{width:1200,height:800}}); await ctx.route('https://api.github.com/**',route); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); return p; };
 const cnt=p=>p.evaluate(()=>__lex.index.get('root').c.length);
 const A=await dev(); await A.goto('http://localhost:8803/'); await A.waitForTimeout(1200);
 console.log('1 frisch:', await A.textContent('#sync'), 'Bücher', await cnt(A));
 await A.click('#menu'); await A.click('#my');
 await A.fill('#g_tok','falsch'); await A.click('#g_test'); await A.waitForTimeout(800); console.log('2 Test falsch:', (await A.innerText('#g_out')).replace(/\n/g,' | '));
 await A.fill('#g_tok',TOK); await A.fill('#g_dev','Mac-Sarah'); await A.fill('#g_name','Sarah'); await A.fill('#g_mail','s@x.de'); await A.click('#g_test'); await A.waitForTimeout(1200); console.log('3 Test richtig:', (await A.innerText('#g_out')).replace(/\n/g,' | '));
 await A.click('#g_save'); await A.waitForTimeout(3000); console.log('4 gespeichert:', await A.textContent('#sync'), 'Bücher', await cnt(A), 'commits', JSON.stringify(commits));
 await A.goto('http://localhost:8803/#s1.1.1'); await A.waitForTimeout(1500); await A.click('#pbody .blk p'); await A.click('#reader .rrow:nth-child(4) .addn',{force:true}); await A.fill('#ned','Notiz vom Mac'); await A.click('[data-act=savenote]'); await A.waitForTimeout(6000);
 console.log('5 nach Notiz:', await A.textContent('#sync'), JSON.stringify(commits.slice(-1)));
 const B=await dev(); await B.goto('http://localhost:8803/'); await B.evaluate(t=>localStorage.setItem('lernlexikon-pflege-v1-gh',JSON.stringify({repo:'sarahkBit/Knowledge',branch:'main',token:t,device:'iPhone-Sarah'})),TOK); await B.reload(); await B.waitForTimeout(3000);
 console.log('6 iPhone:', await B.textContent('#sync'), 'Bücher', await cnt(B), JSON.stringify(await B.evaluate(()=>__lex.index.get('s1.1.1').nt.map(n=>n.t))));
 await B.goto('http://localhost:8803/#s1.1.1'); await B.waitForTimeout(1500); await B.click('#pbody .blk p'); await B.click('#reader .rrow:nth-child(4) .addn',{force:true}); await B.fill('#ned','Notiz vom iPhone'); await B.click('[data-act=savenote]'); await B.waitForTimeout(6000);
 await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))); await A.waitForTimeout(2500);
 console.log('7 Mac sieht iPhone:', await A.evaluate(()=>__lex.index.get('s1.1.1').nt.map(n=>n.t).join(',')), '| commits', JSON.stringify(commits));
 // Notiz bearbeiten auf dem iPhone, Mac sieht die Änderung
 await B.click('#reader .note:has-text("Notiz vom Mac") [data-act=editnote]'); await B.fill('#nedit','Notiz vom Mac, am iPhone bearbeitet'); await B.click('[data-act=savenoteedit]'); await B.waitForTimeout(6000);
 await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))); await A.waitForTimeout(2500);
 console.log('7b Bearbeitung synchron:', await A.evaluate(()=>__lex.index.get('s1.1.1').nt.map(n=>n.t).join(',')), '| letzter Commit', JSON.stringify(commits.slice(-1)));
 // Wissens-Update
 const W=JSON.parse(files['wissen.json']); W.texte['1.1.3']=(W.texte['1.1.3']||'')+'\n\nNEU AUS DEM REPO'; files['wissen.json']=JSON.stringify(W);
 await A.reload(); await A.waitForTimeout(3000); console.log('8 Wissens-Update da:', await A.evaluate(()=>__lex.index.get('s1.1.3').x.includes('NEU AUS DEM REPO')), 'Notizen bleiben', await A.evaluate(()=>__lex.index.get('s1.1.1').nt.length));
 // Neues Sonderbuch „Schule“ kommt über wissen.json dazu, Notizen bleiben
 const W2=JSON.parse(files['wissen.json']); W2.kapitel.push({title:'Schule',sections:[],lage:'oben',farbe:'#7b4fa8',hinweis:'**Dein Schulheft.** Test'}); files['wissen.json']=JSON.stringify(W2);
 await A.reload(); await A.waitForTimeout(3000);
 const sc=await A.evaluate(()=>{const n=[...__lex.index.values()].find(x=>x.t==='Schule'); return n?{id:n.id,num:n.num,col:n.col}:null});
 console.log('8b Schule da:', JSON.stringify(sc), 'Notizen bleiben', await A.evaluate(()=>__lex.index.get('s1.1.1').nt.length));
 await A.goto('http://localhost:8803/#'+sc.id); await A.waitForTimeout(1500); console.log('8c Hinweis:', await A.locator('#pbody .hint').count());
 await A.click('#pbody [data-act=addnote][data-a="-1"]'); await A.fill('#ned','Mitschrift LF1'); await A.click('[data-act=savenote]'); await A.waitForTimeout(6000);
 await B.reload(); await B.waitForTimeout(3000); console.log('8d iPhone sieht Schul-Notiz:', await B.evaluate(id=>__lex.index.get(id)&&__lex.index.get(id).nt.map(n=>n.t).join(','),sc.id), JSON.stringify(commits.slice(-1)));
 // Lernfelder kommen unter „Schule“ dazu, Schul-Notiz bleibt
 const W4=JSON.parse(files['wissen.json']); W4.kapitel[W4.kapitel.length-1].sections=[{id:'sch-lf1',t:'LF 1 · Start',items:[{id:'sch-ls1.1',t:'LS 1.1 · Beruf'}]},{id:'sch-lf2',t:'LF 2 · Bewegung',items:[{id:'sch-lf2a',t:'LF 2A · Mobil',items:[{id:'sch-ls2a1',t:'LS 2A1 · Mobilisieren'}]}]}]; files['wissen.json']=JSON.stringify(W4);
 await A.reload(); await A.waitForTimeout(3000);
 console.log('8g Lernfelder:', await A.evaluate(id=>{const s=__lex.index.get(id); return s.c.map(c=>c.id+'('+c.num+')').join(',')+' | tief: '+(__lex.index.get('sch-ls2a1')?__lex.index.get('sch-ls2a1').parent.id:'fehlt')+' | Notiz: '+s.nt.map(n=>n.t).join(',')}, sc.id));
 // Sync-Knopf: ohne Neuladen holen
 await A.goto('http://localhost:8803/'); await A.waitForTimeout(2500);
 const W3=JSON.parse(files['wissen.json']); W3.texte['1.1.2']='KNOPF-UPDATE'; files['wissen.json']=JSON.stringify(W3);
 await B.goto('http://localhost:8803/#s1.1.1'); await B.waitForTimeout(2500); await B.click('#pbody [data-act=addnote][data-a="-1"]'); await B.fill('#ned','Notiz fuer Knopf'); await B.click('[data-act=savenote]'); await B.waitForTimeout(6000);
 await A.evaluate(()=>{window.__noReload=1}); await A.click('#sync'); await A.waitForTimeout(2500);
 console.log('8e Knopf:', await A.textContent('#sync'), '| Wissen:', await A.evaluate(()=>__lex.index.get('s1.1.2').x), '| Notiz:', await A.evaluate(()=>__lex.index.get('s1.1.1').nt.map(n=>n.t).includes('Notiz fuer Knopf')), '| nicht neu geladen:', await A.evaluate(()=>window.__noReload===1));
 fs.appendFileSync(SWP, '\n// neu'); await A.click('#sync'); await A.waitForTimeout(3000);
 console.log('8f neue App-Version -> neu geladen:', await A.evaluate(()=>window.__noReload===undefined));
 // offline
 await A.context().setOffline(true); await A.reload().catch(()=>{}); await A.waitForTimeout(2000); console.log('9 offline Bücher', await cnt(A).catch(()=>'weg'), await A.textContent('#sync').catch(()=>'')); await A.context().setOffline(false);
 perms={push:false}; const C=await dev(); await C.goto('http://localhost:8803/'); await C.click('#menu'); await C.click('#my'); await C.fill('#g_tok',TOK); await C.click('#g_test'); await C.waitForTimeout(1000); console.log('10 ohne Schreibrecht:', (await C.innerText('#g_out')).split('\n')[2]);
 console.log('Stand-Datei vorhanden:', !!files['lexikon-stand.json'], 'errors', errs); await b.close(); })();
