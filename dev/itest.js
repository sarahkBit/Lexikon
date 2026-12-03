const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({executablePath: '/usr/bin/google-chrome', args:['--no-sandbox']});
  const ctx = await b.newContext({viewport:{width:1400,height:850}});
  const p = await ctx.newPage(); const errs=[];
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR '+e.message));
  await p.goto('file:///home/claude/lex/Lernlexikon-Pflege.html'); await p.waitForTimeout(600);
  const click = async id => { const r = await p.evaluate(id => { const o = window.__lex.E.get(id); const b = (o.rect||o.dot).getBoundingClientRect(); return {x:b.x+b.width/2,y:b.y+b.height/2}; }, id); await p.mouse.click(r.x, r.y); await p.waitForTimeout(700); };
  const foc = () => p.evaluate(() => window.__lex.focus.id);
  await click('s6'); console.log('click chapter 6 ->', await foc());
  await click('s6.1'); console.log('click 6.1 ->', await foc());
  await click('s6.1.1'); console.log('click leaf 6.1.1 ->', await foc());
  await click('s6.1.1'); console.log('click leaf again ->', await foc());
  await click('s6.1'); console.log('click 6.1 again (collapse) ->', await foc());
  // edit text
  await p.click('[data-act=edit]'); await p.fill('#ted','Test **fett**\n\n- a\n- b'); await p.click('[data-act=saveedit]'); await p.waitForTimeout(200);
  console.log('blocks rendered:', await p.$$eval('.blk', e=>e.length));
  // add note on block 0, adopt
  await p.click('.blk .addn >> nth=0'); await p.fill('#ned','Meine Notiz'); await p.click('[data-act=savenote]');
  console.log('notes:', await p.$$eval('.note',e=>e.length));
  await p.click('[data-act=adopt]'); await p.waitForTimeout(200);
  console.log('text after adopt:', JSON.stringify(await p.evaluate(()=>window.__lex.focus.x)), 'notes left', await p.evaluate(()=>window.__lex.focus.nt.length));
  // add child
  await p.click('[data-act=addchild]'); await p.fill('#dlgin','Neuer Punkt'); await p.click('#dlgok'); await p.waitForTimeout(800);
  console.log('after add -> focus', await p.evaluate(()=>window.__lex.focus.t), 'editing textarea', !!(await p.$('#ted')));
  await p.click('[data-act=canceledit]');
  // search
  await p.fill('#q','Pneumothorax'); await p.waitForTimeout(200);
  console.log('search results:', await p.$$eval('#res [data-r]', e=>e.map(x=>x.textContent.slice(0,50))));
  await p.click('#res [data-r] >> nth=0'); await p.waitForTimeout(500); console.log('search jump ->', await p.evaluate(()=>window.__lex.focus.num));
  // persistence
  await p.waitForTimeout(400);
  const saved = await p.evaluate(()=>!!localStorage.getItem('lernlexikon-pflege-v1'));
  console.log('saved in localStorage:', saved);
  await p.reload(); await p.waitForTimeout(500);
  console.log('after reload has new node:', await p.evaluate(()=>[...window.__lex.index.values()].some(n=>n.t==='Neuer Punkt')));
  // delete
  await p.evaluate(()=>window.__lex.setFocus([...window.__lex.index.values()].find(n=>n.t==='Neuer Punkt')));
  await p.waitForTimeout(300); await p.click('[data-act=del]'); await p.click('#dlgok'); await p.waitForTimeout(500);
  console.log('after delete exists:', await p.evaluate(()=>[...window.__lex.index.values()].some(n=>n.t==='Neuer Punkt')), 'focus', await p.evaluate(()=>window.__lex.focus.num));
  await p.screenshot({path:'shot-int.png'});
  console.log('errors:', errs);
  await b.close();
})();
