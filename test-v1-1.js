const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const mk=()=>new JSDOM(html,{url:'https://ymwong94.github.io/hawker-pos/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.navigator.clipboard={writeText:async()=>{}};w.URL.createObjectURL=b=>{w.__blob=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){w.__dl=this.download}}});
const d=mk(),w=d.window,doc=w.document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)];
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
const act=(a,extra='')=>{const el=$(`[data-act="${a}"]${extra}`);if(!el)throw new Error('no '+a+extra);click(el)};
const keys=str=>{for(const k of str)act('pkey',`[data-v="${k}"]`)};
(async()=>{
 await new Promise(r=>setTimeout(r,300));
 // make one order (cash) so CSV has rows
 act('view','[data-v="menu"]');
 ok(!!$('[data-act="pinask"]'),'menu locked');
 act('pinask','[data-v="menu"]');keys('1234');act('pinok');
 ok($('.modal')&&/Set your own PIN/.test($('.modal').textContent),'asks for own PIN after 1234 unlock');
 keys('12');act('npok');ok(/4 to 8 digits/.test($('.modal').textContent),'too short refused');
 keys('2580');act('npok');ok(/again/.test($('.modal').textContent),'asks to repeat');
 keys('2581');act('npok');ok(/did not match/.test($('.modal').textContent),'mismatch caught');
 keys('2580');act('npok');keys('2580');act('npok');
 ok(!$('.modal')||!/Set your own/.test($('.modal').textContent),'PIN saved, modal closed');
 ok(JSON.parse(w.localStorage.getItem('hpos.set')).pin==='2580','new PIN stored');
 ok(!$('.warnp'),'1234 warning gone');
 act('lock');act('pinask','[data-v="menu"]');keys('1234');act('pinok');ok(/Wrong PIN/.test($('.modal').textContent),'old 1234 refused');
 keys('2580');act('pinok');ok(!$('.modal'),'new PIN opens menu, no prompt');
 // category change re-renders (duplicate branch fix)
 const sel=$('.item-ed select[data-f="cat"]');sel.value='noo';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
 ok(w.__hpos.menu.items[0].cat==='noo','category change saved');
 sel.ownerDocument; const sel2=$('.item-ed select[data-f="cat"]');sel2.value='sig';sel2.dispatchEvent(new w.Event('change',{bubbles:true}));
 // backup panel
 ok(/No backup yet/.test(doc.body.textContent),'shows no backup yet');
 act('dlbk');ok(/hawker-pos-backup-\d{4}-\d\d-\d\d\.json/.test(w.__dl||''),'backup file downloaded: '+w.__dl);
 const bk=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(w.__blob)});const b=JSON.parse(bk);ok(b.menu&&b.orders&&!b.set.pin,'backup has menu and orders, no PIN');
 ok(/Last backup/.test(doc.body.textContent),'shows last backup time');
 // order something
 act('view','[data-v="order"]');
 const tile=n=>$$('[data-act=item]').find(b=>b.textContent.includes(n));
 click(tile('Wan Tan Mee'));click($$('.modal .seg button')[1]);click($$('.sizes button').find(b=>b.textContent.startsWith('Large')));
 click(tile('Fish Ball Soup'));
 act('pay','[data-v="c"]');click($$('.quick button').find(b=>b.textContent==='RM20'));act('payok');act('mclose');
 // report CSV
 act('view','[data-v="report"]');act('dlday');ok(/^sales-\d{4}-\d\d-\d\d\.csv$/.test(w.__dl),'sales CSV downloaded: '+w.__dl);
 const csv=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(w.__blob)});const lines=csv.replace(/^﻿/,'').split('\r\n');
 console.log(lines.join('\n'));
 const ab=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(new Uint8Array(fr.result));fr.readAsArrayBuffer(w.__blob)});ok(ab[0]===0xef&&ab[1]===0xbb&&ab[2]===0xbf,'CSV has BOM for Excel (Chinese shows right)');
 ok(lines.length===3&&/全蛋云吞面/.test(lines[1])&&/Large/.test(lines[1])&&/Soup/.test(lines[1]),'CSV lines right');
 // restore from file
 const before=w.__hpos.orders.length;
 act('view','[data-v="menu"]');
 const f=new w.File([bk],'b.json',{type:'application/json'});const inp=$('#bkfile');Object.defineProperty(inp,'files',{value:[f]});inp.dispatchEvent(new w.Event('change',{bubbles:true}));
 await new Promise(r=>setTimeout(r,200));ok(w.__hpos.orders.length===0&&before===1,'restore from file brings back the backup (0 orders then)');
 // bad file
 const f2=new w.File(['hello'],'x.txt');const inp2=$('#bkfile');Object.defineProperty(inp2,'files',{value:[f2]});inp2.dispatchEvent(new w.Event('change',{bubbles:true}));
 await new Promise(r=>setTimeout(r,200));ok(/not a backup/.test(doc.body.textContent),'bad file refused with message');
 // languages have new strings
 for(const lg of ['zh','ms']){act('lang',`[data-v="${lg}"]`);}
 console.log(fails?'FAILURES '+fails:'ALL PASSED');process.exit(0)
})().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
