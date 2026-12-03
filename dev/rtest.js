const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const errs=[];
 for (const [name,vp] of [['desktop',{width:1400,height:850}],['mobile',{width:390,height:800}]]){
  const p=await b.newPage({viewport:vp}); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/403|Failed to load/.test(m.text()))errs.push(m.text())});
  await p.goto('file:///home/claude/lex/Lernlexikon-Pflege.html#s1.1.1'); await p.waitForTimeout(1500);
  await p.click('#pbody .blk p');
  await p.waitForTimeout(300);
  console.log(name,'reader on:',await p.evaluate(()=>document.getElementById('reader').classList.contains('on')));
  await p.click('#reader .blk:nth-child(1) .addn',{force:true}).catch(()=>{});
  await p.click('#reader .rrow:nth-child(4) .addn',{force:true});
  await p.fill('#ned','Testnotiz im Lesemodus'); await p.click('[data-act=savenote]');
  console.log('notes in margin:',await p.locator('#reader .rmar .note').count());
  await p.screenshot({path:`rd-${name}.png`});
  await p.click('#reader [data-act=adopt]'); console.log('after adopt notes:',await p.locator('#reader .note').count());
  await p.click('[data-act=rnext]'); await p.waitForTimeout(300);
  console.log('next ->',await p.evaluate(()=>__lex.focus.num));
  await p.keyboard.press('Escape'); console.log('closed:',!(await p.evaluate(()=>document.getElementById('reader').classList.contains('on'))));
  await p.close();
 }
 console.log('errors',errs); await b.close();
})();
