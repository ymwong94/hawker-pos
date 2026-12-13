// Keeps the app working offline once it has been opened online one time.
// The page itself is fetched fresh when the internet is there (so updates arrive),
// and comes from the saved copy when it isn't or the connection is too slow.
const CACHE='hawker-pos-v2';
const FILES=['./','./index.html','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const save=(req,res)=>{if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res};
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  const isPage=req.mode==='navigate'||/\/(index\.html)?$/.test(new URL(req.url).pathname);
  if(isPage){
    const key='./';
    e.respondWith(new Promise(resolve=>{
      let done=false;const fromCache=()=>caches.match(key).then(r=>r||caches.match('./index.html'));
      const timer=setTimeout(()=>fromCache().then(r=>{if(r&&!done){done=true;resolve(r)}}),4000);
      fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(key,copy))}if(!done){done=true;clearTimeout(timer);resolve(res)}})
        .catch(()=>fromCache().then(r=>{if(!done){done=true;clearTimeout(timer);resolve(r||Response.error())}}));
    }));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>{const net=fetch(req).then(res=>save(req,res)).catch(()=>hit);return hit||net}));
});
