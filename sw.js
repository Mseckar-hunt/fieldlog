const V='fieldlog-shell-v40', TILES='fieldlog-tiles';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./pdf.min.js','./pdf.worker.min.js','./duckguide.json'];
const TILE_HOSTS=['server.arcgisonline.com','tile.opentopomap.org','basemap.nationalmap.gov'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(TILE_HOSTS.some(h=>url.hostname.endsWith(h))){
    e.respondWith(caches.open(TILES).then(async c=>{
      const hit=await c.match(req.url); if(hit) return hit;
      try{const r=await fetch(req); if(r.ok) c.put(req.url,r.clone()); return r;}
      catch(err){return new Response('',{status:504})}
    }));
    return;
  }
  if(url.origin===self.location.origin){
    // stale-while-revalidate: instant offline start, updates land on next open
    e.respondWith(caches.open(V).then(async c=>{
      const hit=await c.match(req,{ignoreSearch:true}) || (req.mode==='navigate'?await c.match('./index.html'):null);
      const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>null);
      return hit || (await net) || new Response('Offline',{status:503});
    }));
  }
});
