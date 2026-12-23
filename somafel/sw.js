const V='somafel-obra-v26';
/* a app do telemóvel abre logo do que está guardado e atualiza-se por trás; o resto vai primeiro à rede */
const APP=['./obra.html','./manifest.json','./movimento.css?m=1','./movimento.js?m=1','./lib/pdfjs-3.11.174/pdf.min.js','./lib/pdfjs-3.11.174/pdf.worker.min.js','./icon-192.png','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];
const CORE=APP.concat(['./dwgview.js']), LOGO=new Set(APP.map(u=>new URL(u,self.location).href));
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function atualizaApp(k,pagina){ const c=await caches.open(V), a=await c.match(k), r=await fetch(k,{cache:'no-cache'}); if(!r.ok)return r; const n=r.clone();
  if(pagina&&a){ const [x,y]=await Promise.all([a.clone().text(),r.clone().text()]); if(x!==y){ await c.put(k,n); (await self.clients.matchAll({type:'window'})).filter(w=>/obra\.html/.test(w.url)).forEach(w=>w.postMessage({t:'nova'})) } return r }
  await c.put(k,n); return r }
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.hostname.endsWith('supabase.co'))return;
  const pag=u.origin===self.location.origin&&/\/obra\.html$/.test(u.pathname), k=pag?u.origin+u.pathname:u.href;
  if(LOGO.has(k)){ e.respondWith(caches.open(V).then(c=>c.match(k)).then(m=>{ if(!m)return atualizaApp(k,pag); if(pag)e.waitUntil(atualizaApp(k,true).catch(()=>{})); return m })); return }
  const guardado=()=>caches.match(r);
  const rede=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});
  /* rede fraca: se em 4 s não vier resposta, usa o que está guardado */
  const lenta=new Promise(ok=>setTimeout(ok,4000)).then(guardado).then(m=>m||rede);
  e.respondWith(Promise.race([rede,lenta]).catch(()=>guardado().then(m=>m||Response.error())));
});
