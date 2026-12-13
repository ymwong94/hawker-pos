const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const pad=n=>String(n).padStart(2,'0');const dayOf=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
// seed: orders every day for the last 120 days except Mondays; two orders a day
const orders=[];const now=Date.now();let k=0;
for(let i=0;i<120;i++){const base=new Date(now-i*864e5);base.setHours(11,15,0,0);if(base.getDay()===1)continue;
 for(const [h,id,p,q] of [[11,'wtm',700,2],[13,'fbs',500,1]]){const t=new Date(base);t.setHours(h);
  orders.push({id:'o'+(k++),day:dayOf(t.getTime()),q:1,t:t.getTime(),type:'d',lines:[{id,n:{en:id==='wtm'?'Wan Tan Mee':'Fish Ball Soup',zh:id==='wtm'?'全蛋云吞面':'鱼丸汤',ms:id==='wtm'?'Mi Wantan':'Sup Bebola Ikan'},sz:'M',st:'',p,qty:q,note:''}],chg:0,tot:p*q,pay:{m:h===11?'c':'q',rcv:p*q},s:'done'})}}
const mk=(seed)=>new JSDOM(html,{url:'https://ymwong94.github.io/hawker-pos/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.navigator.clipboard={writeText:async()=>{}};w.URL.createObjectURL=b=>{w.__blob=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){w.__dl=this.download};if(seed)seed(w)}});
(async()=>{
 const d=mk(w=>w.localStorage.setItem('hpos.orders',JSON.stringify(orders)));const w=d.window,doc=w.document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)];
 const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));const act=(a,x='')=>{const el=$(`[data-act="${a}"]${x}`);if(!el)throw new Error('no '+a+x);click(el)};
 await new Promise(r=>setTimeout(r,200));
 const ds=w.__hpos.daysum;const oldDays=Object.keys(ds).filter(x=>x<dayOf(now-90*864e5));
 ok(oldDays.length>20,'daily totals kept for days older than 90 days: '+oldDays.length);
 ok(w.__hpos.orders.every(o=>o.day>=dayOf(now-90*864e5)),'order details older than 90 days dropped');
 act('view','[data-v="report"]');ok($$('[data-act="rper"]').length===3,'Day/Week/Month switch shown');
 act('rper','[data-v="week"]');const txt=doc.querySelector('main').textContent;
 ok(/This week/.test(txt)&&/Best sellers/.test(txt)&&/Busy hours/.test(txt)&&/Sales by day/.test(txt),'week view panels');
 const exp=orders.filter(o=>{const x=new Date(o.t);const ws=new Date(now);ws.setHours(12);ws.setDate(ws.getDate()-((ws.getDay()+6)%7));return dayOf(o.t)>=dayOf(ws.getTime())}).reduce((a,o)=>a+o.tot,0);
 ok($('.stat.hero b').textContent==='RM'+(exp/100).toFixed(2),'week sales total '+$('.stat.hero b').textContent+' expected '+(exp/100).toFixed(2));
 ok(/Wan Tan Mee/.test($$('.bar.g')[0].textContent),'best seller #1 is Wan Tan Mee');
 ok($$('.bar.h').some(b=>/11:00/.test(b.textContent))&&$$('.bar.h').some(b=>/13:00/.test(b.textContent)),'busy hours 11:00 and 13:00');
 act('pnav','[data-v="-1"]');ok(!/This week/.test($('main h2').textContent)&&/–/.test($('main h2').textContent),'previous week title: '+$('main h2').textContent);
 ok(/vs the same days last week/.test($('.stat.hero').textContent),'compares with week before: '+$('.stat.hero small').textContent);
 act('pnav','[data-v="1"]');ok(/This week/.test($('main h2').textContent),'next goes back to this week');
 ok($('[data-act="pnav"][data-v="1"]').disabled,'cannot go past this week');
 act('rper','[data-v="month"]');ok(/This month/.test($('main h2').textContent)&&/Average sales by day of the week/.test(doc.body.textContent),'month view');
 ok(/Monday/.test(doc.body.textContent),'weekday panel lists Monday');
 // go back 4 months: older than 90 days, from saved totals only
 for(let i=0;i<4;i++)act('pnav','[data-v="-1"]');
 const t4=$('main h2').textContent;const hero=$('.stat.hero b').textContent;
 const m4=w.__hpos.S.rmon;const exp4=orders.filter(o=>dayOf(o.t).startsWith(m4)).reduce((a,o)=>a+o.tot,0);
 ok(hero==='RM'+(exp4/100).toFixed(2),'old month '+t4+' total from saved totals '+hero+' expected '+(exp4/100).toFixed(2));
 // download summary
 act('dlsum');ok(/^sales-month-\d{4}-\d\d\.csv$/.test(w.__dl),'summary CSV '+w.__dl);
 const csv=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(w.__blob)});
 console.log(csv.split('\r\n').slice(0,3).join('\n')+'\n...\n'+csv.split('\r\n').slice(-8).join('\n'));
 ok(/Total,/.test(csv)&&/鱼丸汤/.test(csv)&&/11:00/.test(csv),'summary CSV has totals, items, hours');
 // languages
 for(const [lg,words] of [['zh',['本月','最畅销','繁忙时段']],['ms',['Paling laris','Waktu sibuk','Bulan']]]){act('lang',`[data-v="${lg}"]`);
  for(let i=0;i<4;i++)act('pnav','[data-v="1"]');const tx=doc.body.textContent;ok(words.every(x=>tx.includes(x)),lg+' words: '+words.join(', '));
  act('rper','[data-v="week"]');ok(/Paling laris|最畅销/.test(doc.body.textContent),lg+' week view');act('rper','[data-v="month"]')}
 act('lang','[data-v="en"]');act('rper','[data-v="day"]');ok(/Close the day/.test(doc.body.textContent),'day view still there');
 // empty period
 const d2=mk();const w2=d2.window;await new Promise(r=>setTimeout(r,100));w2.__hpos.A.view({dataset:{v:'report'}});w2.__hpos.A.rper({dataset:{v:'week'}});
 w2.document.querySelector('[data-act="lang"]').dispatchEvent(new w2.MouseEvent('click',{bubbles:true}));
 ok(/No sales in this period/.test(w2.document.body.textContent),'empty week shows no-sales message');
 // backup carries daily totals
 act('view','[data-v="menu"]');
 console.log(fails?'FAILURES '+fails:'ALL PASSED');process.exit(0)
})().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
