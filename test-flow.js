const {JSDOM}=require('jsdom');
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
function boot(storage){
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://stall.example/pos/',pretendToBeVisual:true,beforeParse(w){
  w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
  if(storage)for(const[k,v]of Object.entries(storage))w.localStorage.setItem(k,v);
  w.navigator.clipboard={writeText:async t=>{w.__clip=t}};
 }});
 return dom;
}
const dom=boot();const w=dom.window,d=w.document;
const q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)];
const click=sel=>{const e=typeof sel==='string'?q(sel):sel;if(!e)throw new Error('missing '+sel);e.click()};
const tile=name=>qa('.tile').find(t=>t.querySelector('.n').textContent===name);
const total=()=>q('.tot span:last-child').textContent;
ok(qa('.tile').length===12,'12 menu items shown: '+qa('.tile').length);
ok(q('header h1').textContent.includes('Wantan Mee Stall'),'stall name in header');
// order 1
click(tile('Wan Tan Mee'));
ok(!!q('.modal')&&qa('.modal .seg button').length===2,'picker shows soup/dry');
ok(q('.modal .seg button[aria-pressed=true]').textContent==='Dry','dry is default');
click(qa('.modal .seg button')[1]);
ok(q('.modal .seg button[aria-pressed=true]').textContent==='Soup','soup picked');
ok(qa('.sizes button').length===3,'3 sizes');
click(qa('.sizes button').find(b=>b.textContent.startsWith('Large')));
ok(!q('.modal'),'picker closes after size');
ok(qa('.line').length===1&&q('.line .op').textContent.includes('Soup · Large'),'line shows Soup · Large');
click(tile('Wonton Soup'));
ok(qa('.line').length===2,'wonton soup added straight away');
click(qa('[data-act=inc]')[0]);
ok(total()==='RM20.00','total RM20.00 (2×8 + 4): '+total());
// note
click(qa('.line .nm')[0]);
click(qa('.chips button').find(b=>b.textContent==='No spring onion'));
click('[data-act=savenote]');
ok(q('.line .nt')&&q('.line .nt').textContent==='No spring onion','note saved on line');
// pay cash
click('[data-act=pay][data-v=c]');
ok(q('[data-act=payok]').disabled,'confirm disabled before cash given');
click(qa('.quick button').find(b=>b.textContent==='RM50'));
ok(q('.change').textContent==='RM30.00','change RM30.00');
click('[data-act=key][data-v="C"]');click('[data-act=key][data-v="2"]');click('[data-act=key][data-v="5"]');
ok(qa('.amt b')[1].textContent==='RM25.00','keypad RM25');
click('[data-act=payok]');
ok(q('.qnum')&&q('.qnum').textContent==='#1','queue #1');
ok(!!q('.qrbox svg path'),'receipt QR drawn');
ok(q('.amt .change').textContent==='RM5.00','change shown on done screen');
const o1=w.__hpos.orders[0];const url=w.__hpos.receiptUrl(o1);
ok(/^https:\/\/stall\.example\/pos\/#r-[0-9a-z]+$/.test(url),'receipt link letters/digits only, length '+url.length);
const r=w.__hpos.decodeReceipt(url.split('#')[1]);
ok(r.q===1&&r.tot===2000&&r.lines.length===2&&r.lines[0].n.zh==='全蛋云吞面'&&r.lines[0].st==='soup','receipt decodes back');
click('[data-act=mclose]');
ok(qa('.line').length===0,'cart empty after payment');
// order 2 spicy, takeaway, QR
click(tile('Spicy Wan Tan Mee'));
ok(qa('.modal .seg').length===0&&qa('.sizes button').length===3,'spicy: sizes only');
click(qa('.sizes button').find(b=>b.textContent.startsWith('Medium')));
click('[data-act=type][data-v=t]');
click('[data-act=pay][data-v=q]');
ok(q('.modal .big').textContent==='RM7.00','QR screen shows RM7.00');
click('[data-act=payok]');
ok(q('.qnum').textContent==='#2','queue #2');
click('[data-act=mclose]');
// kitchen
ok(q('nav .badge').textContent==='2','kitchen badge 2');
click('[data-act=view][data-v=kitchen]');
ok(qa('.kcard').length===2,'2 kitchen cards');
ok(qa('.kcard')[0].textContent.includes('No spring onion'),'note shows in kitchen');
ok(qa('.kcard')[1].querySelector('.tag.tk'),'takeaway tag on #2');
click(qa('.kcard')[0].querySelector('[data-act=kstep]'));
ok(qa('.kcard')[0].classList.contains('prep'),'#1 cooking');
click(qa('.kcard')[0].querySelector('[data-act=kstep]'));
ok(qa('.kcard')[0].classList.contains('ready'),'#1 ready');
click(qa('.kcard')[0].querySelector('[data-act=kstep]'));
ok(qa('.kcard').length===1&&q('nav .badge').textContent==='1','#1 collected, 1 left');
// report
click('[data-act=view][data-v=report]');
const stats=qa('.stat b').map(b=>b.textContent);
ok(stats[0]==='RM27.00'&&stats[1]==='2'&&stats[2]==='RM20.00'&&stats[3]==='RM7.00','report totals '+stats.join(','));
// void order 2
click('[data-act=view][data-v=orders]');
ok(qa('.orow').length===2,'orders list 2');
click(qa('.orow')[0]);
click('[data-act=pinask][data-v=void]');
for(const k of '9999')click(`[data-act=pkey][data-v="${k}"]`);click('[data-act=pinok]');
ok(q('.modal .short'),'wrong PIN refused');
for(const k of '1234')click(`[data-act=pkey][data-v="${k}"]`);click('[data-act=pinok]');
ok(w.__hpos.orders.find(o=>o.q===2).v===1,'order #2 voided');
click('[data-act=mclose]');
click('[data-act=view][data-v=report]');
ok(q('.stat.hero b').textContent==='RM20.00','report drops voided order');
q('#cl-float').value='50';q('#cl-float').dispatchEvent(new w.Event('input',{bubbles:true}));
q('#cl-count').value='80';q('#cl-count').dispatchEvent(new w.Event('input',{bubbles:true}));
ok(q('#cl-exp').textContent==='RM70.00'&&q('#cl-diff').textContent==='+RM10.00','close day expected 70, diff +10');
click('[data-act=close]');
ok(q('.panel .hint')&&q('.panel').parentElement.textContent.includes('Day closed at'),'day close saved');
click('[data-act=copysum]');
// language
click('[data-act=lang][data-v=zh]');
ok(q('[data-act=view][data-v=order]').textContent==='点单','Chinese tabs');
click('[data-act=view][data-v=order]');
ok(qa('.tile .n')[0].textContent==='全蛋云吞面','Chinese dish names');
click('[data-act=lang][data-v=ms]');
ok(qa('.tile .n')[0].textContent==='Mi Wantan'&&q('[data-act=pay][data-v=c]').textContent==='Tunai','Malay names and buttons');
click('[data-act=lang][data-v=en]');
// menu edit
click('[data-act=view][data-v=menu]');
click('[data-act=pinask][data-v=menu]');
for(const k of '1234')click(`[data-act=pkey][data-v="${k}"]`);click('[data-act=pinok]');
ok(qa('.item-ed').length===12,'menu editor open');
const ed=qa('.item-ed').find(e=>e.dataset.id==='kt');
const pin=ed.querySelector('[data-f="p.M"]');pin.value='7.50';pin.dispatchEvent(new w.Event('change',{bubbles:true}));
const out=ed.querySelector('[data-f=out]');out.checked=true;out.dispatchEvent(new w.Event('change',{bubbles:true}));
const tk=q('[data-s=tk]');tk.value='0.20';tk.dispatchEvent(new w.Event('change',{bubbles:true}));
const pn=q('[data-s=payName]');pn.value='Wong Brother';pn.dispatchEvent(new w.Event('change',{bubbles:true}));
click('[data-act=additem]');
ok(w.__hpos.menu.items.length===13,'item added');
click('[data-act=view][data-v=order]');
ok(tile('Kueh Tiao').classList.contains('out'),'Kueh Tiao sold out on order screen');
click(tile('Kueh Tiao'));click('[data-act=toggleOut]');
click(tile('Kueh Tiao'));
ok(q('.sizes').textContent.includes('RM7.50'),'new price RM7.50');
click(qa('.sizes button')[1]);
click('[data-act=type][data-v=t]');
ok(total()==='RM7.70','takeaway charge added: '+total());
click('[data-act=pay][data-v=q]');
ok(q('.modal').textContent.includes('Wong Brother'),'DuitNow name on QR screen');
click('[data-act=payok]');
ok(q('.qnum').textContent==='#3','queue #3 (voided number not reused)');
const o3=w.__hpos.orders.find(o=>o.q===3);
click('[data-act=preview]');
ok(q('.paper').textContent.includes('Takeaway charge')&&q('.paper').textContent.includes('RM7.70'),'receipt preview with charge');
// receipt page in another phone
const store=Object.fromEntries(Object.entries(w.localStorage).map(([k])=>[k,w.localStorage.getItem(k)]));
ok(Object.keys(store).includes('hpos.orders'),'saved to device storage');
const rurl=w.__hpos.receiptUrl(o3);
const phone=new JSDOM(html,{runScripts:'dangerously',url:rurl,beforeParse(x){x.TextEncoder=TextEncoder;x.TextDecoder=TextDecoder;Object.defineProperty(x.navigator,'language',{value:'zh-CN'})}});
const pd=phone.window.document;
ok(pd.querySelector('.qn').textContent==='#3'&&pd.querySelector('.paper').textContent.includes('粿条'),'customer receipt page in Chinese');
pd.querySelector('[data-act=rlang][data-v=ms]').click();
ok(pd.querySelector('.paper').textContent.includes('Kuetiau')&&pd.querySelector('.paper').textContent.includes('Bungkus'),'receipt switches to Malay');
// reload keeps data
const dom2=boot(store);const d2=dom2.window.document;
console.log('reload',dom2.window.__hpos.orders.length,d2.querySelector('nav .badge')?.textContent,Object.keys(store));ok(dom2.window.__hpos.orders.length===3&&d2.querySelector('nav .badge').textContent==='1','data survives reload');
console.log(fails?fails+' FAILED':'ALL PASSED');
process.exit(fails?1:0);
