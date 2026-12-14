/* Interdições ligadas à pasta 07.INTERDIÇÕES do OneDrive (lida como está; a pasta manda).
   OS's → os · ODT → odt · ESQUEMA ELÉTRICO\00.Esquema Eletrico Atualizado → esq_eletricos · ESQUEMA DE SINALIZAÇÃO → esq_sinalizacao
   Os ficheiros ficam em documentos/<obra>/<cat>/<8hex>__<nome> (como os carregados à mão), por isso o telemóvel vê-os sem mudar nada.
   Índice: documentos/<obra>/interdicoes/pasta.json */
(function(){
'use strict';
const IN={lendo:false,ultima:0,obra:null,estado:'',h:null};
const IN_CATS=['os','odt','esq_eletricos','esq_sinalizacao'];
const IN_SALTA=/^(_|\.|~)/;
/* subpasta de topo → categoria (e só que parte dela conta) */
function inCatDe(top){ const t=semAc(top||'');
  if(/^os\b|^os s?$|^ordens/.test(t)||/^os'?s$/.test(t))return 'os';
  if(/^odt/.test(t))return 'odt';
  if(/esquema\s*(de\s*)?sinaliza/.test(t))return 'esq_sinalizacao';
  if(/esquema\s*eletric/.test(t))return 'esq_eletricos';
  return null }
/* no esquema elétrico só entra a pasta do atualizado */
const inConta=(cat,rel)=>cat!=='esq_eletricos'||/atualizad/.test(semAc(String(rel||'').split('/')[0]));
const inIdx=oid=>oid+'/interdicoes/pasta.json';
const inKey=()=>'inRaiz:'+IN.obra.id;
const K=(cat,rel,n)=>cat+'|'+String(rel||'').toLowerCase()+'/'+String(n).toLowerCase();

async function inLe(oid){
  const r=await sb.storage.from('documentos').download(inIdx(oid)+'?t='+Date.now());
  if(r.error){ const l=await sb.storage.from('documentos').list(oid+'/interdicoes',{search:'pasta.json'}); if(!l.error&&!(l.data||[]).some(x=>x.name==='pasta.json'))return {v:1,docs:[]}; throw r.error }
  const j=JSON.parse(await r.data.text()); j.docs=j.docs||[]; return j }
async function inGrava(oid,j){ j.atual=new Date().toISOString(); const r=await sb.storage.from('documentos').upload(inIdx(oid),new Blob([JSON.stringify(j)],{type:'application/json'}),{upsert:true,contentType:'application/json',cacheControl:'0'}); if(r.error)throw r.error }

async function inRaiz(pede){
  const h=IN.h||await cGet(inKey()); if(!h)return null; IN.h=h;
  try{ let p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted'&&pede)p=await h.requestPermission({mode:'readwrite'}); return p==='granted'?h:null }catch(e){ return null } }
async function inLiga(){
  if(!window.showDirectoryPicker){ aviso('Para ligar a pasta usa o Chrome ou o Edge no computador.',true); return null }
  let h; try{ h=await window.showDirectoryPicker({mode:'readwrite',id:'somafel-interdicoes'}) }catch(e){ return null }
  try{ const p=await h.requestPermission({mode:'readwrite'}); if(p!=='granted'){ aviso('Sem autorização para escrever na pasta.',true); return null } }catch(e){}
  let ok=0; for await (const [n,e] of h.entries())if(e.kind==='directory'&&inCatDe(n))ok++;
  if(!ok){ aviso('Esta pasta não tem «OS\'s», «ODT», «ESQUEMA ELÉTRICO» nem «ESQUEMA DE SINALIZAÇÃO». Escolhe a 07.INTERDIÇÕES da obra.',true); return null }
  await cSet(inKey(),h); IN.h=h; return h }

async function inVarre(h){ const out=[], tops={};
  for await (const [n,e] of h.entries()){ if(e.kind!=='directory'||IN_SALTA.test(n))continue; const cat=inCatDe(n); if(!cat)continue; tops[cat]=e;
    async function anda(d,rel){ for await (const [m,x] of d.entries()){ if(IN_SALTA.test(m))continue;
        if(x.kind==='directory')await anda(x,rel?rel+'/'+m:m);
        else if(/\.pdf$/i.test(m)&&inConta(cat,rel)){ const f=await x.getFile(); out.push({cat,rel,nome:m,fh:x,dir:d,tam:f.size,mt:f.lastModified}) } } }
    await anda(e,'') }
  return {F:out,tops} }
async function inDir(top,rel,cria){ let d=top; for(const p of String(rel||'').split('/').filter(Boolean))d=await d.getDirectoryHandle(p,cria?{create:true}:undefined); return d }
async function inLixo(top,rel,nome){ try{ const d=await inDir(top,rel,false), fh=await d.getFileHandle(nome), f=await fh.getFile(); const l=await inDir(top,'_A APAGAR'+(rel?'/'+rel:''),true), w=await (await l.getFileHandle(nome,{create:true})).createWritable(); await w.write(f); await w.close(); await d.removeEntry(nome); return true }catch(e){ return false } }

async function inLeitura(h,o){
  if(IN.lendo)return; IN.lendo=true; const oid=o.id;
  const diz=t=>{ IN.estado=t; const e=document.getElementById('inSt'); if(e)e.textContent=t };
  let novos=0, mudou=0, saiu=0, foi=0, falhas=0;
  try{
    diz('A ler a pasta…');
    const {F,tops}=await inVarre(h), ix=await inLe(oid); if(!ix.desde)ix.desde=Date.now();
    /* o que já está guardado na app, por categoria */
    const G={}; for(const c of IN_CATS){ const r=await sb.storage.from('documentos').list(oid+'/'+c,{limit:1000}); if(r.error)throw r.error; G[c]=(r.data||[]).filter(x=>x.id).map(x=>({path:oid+'/'+c+'/'+x.name,nome:x.name.replace(/^[0-9a-f]{8}__/,'')})) }
    const naApp=new Set(IN_CATS.flatMap(c=>G[c].map(x=>x.path))), porK=new Map(ix.docs.map(d=>[K(d.cat,d.rel,d.nome),d])), naPasta=new Set(F.map(f=>K(f.cat,f.rel,f.nome)));
    const L=[];
    /* 1) apagados na app (o ficheiro saiu do armazenamento): na pasta vão para _A APAGAR */
    for(const d of ix.docs){ if(naApp.has(d.path))continue; if(naPasta.has(K(d.cat,d.rel,d.nome))&&tops[d.cat]&&await inLixo(tops[d.cat],d.rel,d.nome))foi++; d.fora=1 }
    ix.docs=ix.docs.filter(d=>!d.fora); const ixK=new Map(ix.docs.map(d=>[K(d.cat,d.rel,d.nome),d])), usados=new Set(ix.docs.map(d=>d.path));
    const apagadosK=new Set([...porK.keys()].filter(k=>!ixK.has(k)));
    /* 2) da pasta para a app */
    let n=0; const traz=F.filter(f=>!apagadosK.has(K(f.cat,f.rel,f.nome))&&(!ixK.has(K(f.cat,f.rel,f.nome))||f.mt>ixK.get(K(f.cat,f.rel,f.nome)).mt+2000)).length;
    for(const f of F){ const k=K(f.cat,f.rel,f.nome); if(apagadosK.has(k))continue; const d=ixK.get(k);
      try{
        if(!d){ /* já carregado à mão com o mesmo nome? fica esse */
          const ja=G[f.cat].find(x=>!usados.has(x.path)&&(x.nome===nomeSeguro(f.nome)||x.nome.endsWith(nomeSeguro(f.nome))));
          if(ja){ usados.add(ja.path); ix.docs.push({cat:f.cat,rel:f.rel,nome:f.nome,path:ja.path,mt:f.mt,tam:f.tam}); continue }
          n++; diz('A trazer da pasta '+n+' de '+traz+'…'); const fl=await f.fh.getFile(), path=oid+'/'+f.cat+'/'+crypto.randomUUID().slice(0,8)+'__'+nomeSeguro(f.nome);
          const r=await sb.storage.from('documentos').upload(path,fl,{contentType:'application/pdf'}); if(r.error)throw r.error;
          usados.add(path); ix.docs.push({cat:f.cat,rel:f.rel,nome:f.nome,path,mt:fl.lastModified,tam:fl.size}); novos++;
          /* OS nova (posta na pasta depois de ligar): lê a OS e cria os períodos, como ao carregar */
          if(f.cat==='os'&&fl.lastModified>(ix.desde||0)&&typeof autoOS==='function'){ try{ const au=await autoOS(o,fl,true); if(au&&au.msg&&au.erro)aviso(au.msg,true) }catch(e){} } }
        else if(f.mt>d.mt+2000){ n++; diz('A atualizar '+n+' de '+traz+'…'); const fl=await f.fh.getFile(); const r=await sb.storage.from('documentos').upload(d.path,fl,{upsert:true,contentType:'application/pdf'}); if(r.error)throw r.error; d.mt=fl.lastModified; d.tam=fl.size; mudou++ }
      }catch(e){ falhas++; console.warn('interdições: ler',f.nome,e) } }
    /* 3) carregado na app e ainda não está na pasta: grava na pasta da categoria; saiu da pasta: sai da app */
    for(const c of IN_CATS){ const top=tops[c]; if(!top)continue;
      for(const x of G[c]){ if(usados.has(x.path))continue;
        try{ const b=(await sb.storage.from('documentos').download(x.path)).data, rel=c==='esq_eletricos'?'00.Esquema Eletrico Atualizado':''; if(!b)throw new Error('sem ficheiro');
          const d=await inDir(top,rel,true), fh=await d.getFileHandle(x.nome,{create:true}), w=await fh.createWritable(); await w.write(b); await w.close();
          const fl=await fh.getFile(); ix.docs.push({cat:c,rel,nome:x.nome,path:x.path,mt:fl.lastModified,tam:fl.size,agora:1}); usados.add(x.path); mudou++ }catch(e){ falhas++ } } }
    const saiR=ix.docs.filter(d=>tops[d.cat]&&!d.agora&&!naPasta.has(K(d.cat,d.rel,d.nome)));
    if(saiR.length){ const P=saiR.map(d=>d.path); for(let i=0;i<P.length;i+=100){ try{ await sb.storage.from('documentos').remove(P.slice(i,i+100)) }catch(e){} } const S2=new Set(P); ix.docs=ix.docs.filter(d=>!S2.has(d.path)); saiu=saiR.length }
    ix.docs.forEach(d=>delete d.agora); await inGrava(oid,ix);
    IN.ultima=Date.now(); IN.obra=o;
    const hm=new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
    diz('Lida às '+hm+' · '+F.length+' PDF'+(novos?' · '+novos+' novo'+(novos===1?'':'s'):'')+(mudou?' · '+mudou+' atualizado'+(mudou===1?'':'s'):'')+(saiu?' · '+saiu+' saíram':'')+(foi?' · '+foi+' para _A APAGAR':'')+(falhas?' · '+falhas+' falharam':'')+'.');
    if(novos||mudou||saiu||foi){ DOCCACHE.velho=true; if(S.vista==='docs'&&S.obra&&S.obra.id===oid)window.docsObra(o) }
  }catch(e){ diz('Não consegui ler a pasta: '+erroTxt(e)) }
  finally{ IN.lendo=false } }

/* cartão da pasta no topo das Interdições (só nas categorias ligadas) */
const inDocsOrig=window.docsObra;
window.docsObra=docsObra=async function(o){
  await inDocsOrig(o);
  if(S.vista!=='docs'||!gestor()||!IN_CATS.includes(DOCCAT))return;
  const el=document.getElementById('docs'); if(!el||document.getElementById('inCard'))return;
  IN.obra=o; const temH=!!(IN.h&&IN.hObra===o.id)||!!await cGet(inKey()); if(!(IN.hObra===o.id))IN.h=null; IN.hObra=o.id;
  const h=temH?await inRaiz(false):null;
  const c=document.createElement('div'); c.id='inCard'; c.className='card'; c.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;margin:0 0 12px';
  c.innerHTML='<span style="width:34px;height:34px;border-radius:8px;background:#DCE7FB;color:#1E3F7A;display:grid;place-items:center;font-weight:700">☁</span><div style="flex:1;min-width:260px">'
    +(h?'<b>Ligado a «'+esc(h.name)+'»</b> <span class="hint">neste computador</span><div class="hint" id="inSt" style="font-size:12.5px">'+esc(IN.estado||'A app lê OS\'s, ODT, Esquema Elétrico (atualizado) e Esquema de Sinalização sempre que abres as Interdições.')+'</div>'
      :temH?'<b>Pasta das interdições</b><div class="hint" style="font-size:12.5px">O navegador pede de novo autorização. Carrega em «Ler a pasta».</div>'
      :'<b>Pasta das interdições no OneDrive</b><div class="hint" style="font-size:12.5px">Liga uma vez, neste computador, a pasta <b>07.INTERDIÇÕES</b> da obra: o que está em OS\'s, ODT, ESQUEMA ELÉTRICO\\00.Esquema Eletrico Atualizado e ESQUEMA DE SINALIZAÇÃO aparece aqui; o que carregares aqui vai para lá.</div>')+'</div>'
    +(h?'<button id="inLer">Ler agora</button><button class="sm" id="inLig">Mudar a pasta</button>':temH?'<button class="pri" id="inLer">Ler a pasta</button><button class="sm" id="inLig">Mudar</button>':'<button class="pri" id="inLig">Ligar a pasta…</button>');
  el.prepend(c);
  const lg=document.getElementById('inLig'); if(lg)lg.onclick=async()=>{ const hh=await inLiga(); if(hh){ c.remove(); await window.docsObra(o); inLeitura(hh,o) } };
  const le=document.getElementById('inLer'); if(le)le.onclick=async()=>{ const hh=await inRaiz(true); if(!hh){ aviso('Sem autorização para ler a pasta.',true); return } c.remove(); await window.docsObra(o); inLeitura(hh,o) };
  if(h&&(IN.obraLida!==o.id||Date.now()-IN.ultima>20000)){ IN.obraLida=o.id; inLeitura(h,o) } };
window.__in={IN,inCatDe,inConta,inLeitura,inLe};
})();
