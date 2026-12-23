const V='somafel-obra-v23';
const CORE=['./obra.html','./manifest.json','./movimento.css','./movimento.js','./lib/pdfjs-3.11.174/pdf.min.js','./lib/pdfjs-3.11.174/pdf.worker.min.js','./icon-192.png','./dwgview.js','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.hostname.endsWith('supabase.co'))return;
  const guardado=()=>caches.match(r).then(m=>m||(r.mode==='navigate'&&/obra\.html|\/$/.test(u.pathname)?caches.match('./obra.html'):undefined));
  const rede=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});
  /* rede fraca: se em 4 s não vier resposta, usa o que está guardado */
  const lenta=new Promise(ok=>setTimeout(ok,4000)).then(guardado).then(m=>m||rede);
  e.respondWith(Promise.race([rede,lenta]).catch(()=>guardado().then(m=>m||Response.error())));
});
