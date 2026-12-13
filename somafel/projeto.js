/* Projeto (Central): peças do projeto do dono de obra, preparações (pormenores do AutoCAD, em PDF) e folhas do caderno de montagem
   geradas pelo Dimensionamento — por especialidade, com os postes de cada desenho, ligados à pasta da obra no OneDrive.
   Índice partilhado em documentos/<obra>/projeto/indice.json (as equipas leem-no no telemóvel); ficheiros em documentos/<obra>/projeto/f/. */
(function(){
'use strict';
{ const st=document.createElement('style'); st.textContent='[data-casca] .pjTabs{display:none!important}'; document.head.appendChild(st) }
const PJ={obra:null,idx:null,esp:null,tipo:'proj',q:'',poste:'',antigas:false,velhos:[],ordem:null,h:{}};
const PJ_TIPOS=[['proj','Peças do projeto','do dono de obra (memórias e desenhos)'],['prep','Preparações','pormenores feitos no AutoCAD'],['cad','Caderno de montagem','gerado pelo Dimensionamento CAT']];
const PJ_ESP0=[{k:'cat',n:'Catenária'},{k:'rct',n:'RCT'},{k:'sin',n:'Sinalização'},{k:'via',n:'Via'}];
const PJ_SALTA=/^(00_REF|PlotCfgs|_A APAGAR|\.|~)/i;
const pjIdxPath=o=>o+'/projeto/indice.json';
const pjId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pjNorm=s=>String(s||'').toUpperCase().replace(/\s+/g,'');

/* ---------- índice ---------- */
async function pjLe(oid){
  const r=await sb.storage.from('documentos').download(pjIdxPath(oid)+'?t='+Date.now()).catch(e=>({error:e}));
  let r2=r; if(r.error){ r2=await sb.storage.from('documentos').download(pjIdxPath(oid)).catch(e=>({error:e})) }
  if(r2.error||!r2.data){ const e=r2.error||{}, m=String(e.message||'')+' '+String(e.statusCode||e.status||(e.originalError&&e.originalError.status)||'');
    const vazio=()=>({v:1,esps:PJ_ESP0.slice(),pastas:{},docs:[],ordem:[]});
    if(/not.?found|400|404|does not exist/i.test(m))return vazio();
    /* o servidor às vezes responde «{}» quando o ficheiro não existe: confirma pela lista da pasta */
    const l=await sb.storage.from('documentos').list(oid+'/projeto',{limit:1000,search:'indice.json'}).catch(()=>({error:1}));
    if(!l.error&&!(l.data||[]).some(x=>x.name==='indice.json'))return vazio();
    throw new Error('Não consegui ler a lista do projeto ('+(e.message&&e.message!=='{}'?e.message:'sem resposta do servidor')+'). Tenta outra vez.') }
  const j=JSON.parse(await r2.data.text()); j.esps=j.esps&&j.esps.length?j.esps:PJ_ESP0.slice(); j.pastas=j.pastas||{}; j.docs=j.docs||[]; j.ordem=j.ordem||[]; return j }
/* lê o mais recente, aplica a mudança e grava (duas pessoas a mexer ao mesmo tempo não se apagam uma à outra) */
async function pjMuda(fn){
  const oid=PJ.obra.id, idx=await pjLe(oid); fn(idx);
  if(PJ.ordem&&PJ.ordem.length)idx.ordem=PJ.ordem; idx.atual=new Date().toISOString(); idx.por=S.eu&&S.eu.nome||'';
  const r=await sb.storage.from('documentos').upload(pjIdxPath(oid),new Blob([JSON.stringify(idx)],{type:'application/json'}),{upsert:true,contentType:'application/json',cacheControl:'0'});
  if(r.error)throw r.error; PJ.idx=idx; return idx }

/* ---------- nomes: código, revisão e postes ---------- */
function pjCodRev(nome){
  const b=String(nome||'').replace(/\.[^.]+$/,'');
  let m=/([A-Z0-9]+(?:[-.][A-Z0-9]+){3,})-(\d{2})(?![\d])/i.exec(b); if(m)return {cod:m[1].toUpperCase(),rev:m[2]};
  m=/\b(PREP[-_ ]?\d+)\b/i.exec(b); if(m){ const r=/\brev\.?\s*([A-Z0-9]{1,3})\b/i.exec(b)||/\s([A-Z])$/.exec(b); return {cod:m[1].toUpperCase().replace(/[_ ]/,'-'),rev:r?r[1].toUpperCase():''} }
  m=/^(.*?)[\s_-]+rev\.?\s*([A-Z0-9]{1,3})$/i.exec(b); if(m)return {cod:m[1].trim(),rev:m[2].toUpperCase()};
  return {cod:'',rev:''} }
function pjPostesDoNome(nome){ const P='\\d{3,4}-\\d{2}[A-Z]?(?:\\/\\d{2}[A-Z]?)*', out=[]; let t=String(nome||'');
  t=t.replace(new RegExp('(?<![0-9])('+P+')\\s*(?:a|até|-|–)\\s*('+P+')(?![0-9])','gi'),(x,a,b)=>{ out.push(a+' a '+b); return ' ' });
  const re=new RegExp('(?<![0-9])('+P+')(?![0-9])','g'); let m; while((m=re.exec(t)))if(!out.includes(m[1]))out.push(m[1]); return out.join(', ') }
/* «198-19 a 198-30, 199-01» → lista de postes, pela ordem da Medição */
function pjExpande(txt,ordem){
  const L=[],O=(ordem||[]),ON=O.map(pjNorm),acha=t=>{const n=pjNorm(t);let i=ON.indexOf(n);if(i<0)i=ON.findIndex(x=>x.split('/')[0]===n||x.startsWith(n+'/'));return i};
  String(txt||'').split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean).forEach(p=>{
    const m=/^(.+?)\s*(?:\ba\b|até|–|—|\.\.)\s*(.+)$/i.exec(p);
    if(m){const i=acha(m[1]),j=acha(m[2]);if(i>=0&&j>=0){for(let k=Math.min(i,j);k<=Math.max(i,j);k++)if(!L.includes(O[k]))L.push(O[k]);return}
      [m[1],m[2]].forEach(x=>{if(!L.includes(x.trim()))L.push(x.trim())});return}
    if(!/^toda/i.test(p)&&!L.includes(p))L.push(p)});
  return L }
const pjGeral=d=>!String(d.postes||'').trim()||/^toda/i.test(String(d.postes).trim());
const pjMostraPostes=d=>pjGeral(d)?'toda a obra':d.postes;

/* revisões: do mesmo código fica à vista a mais recente; as outras ficam como substituídas */
function pjSubst(L){ const melhor={};
  L.forEach(d=>{ if(!d.cod)return; const k=d.esp+'|'+d.tipo+'|'+d.cod, b=melhor[k]; if(!b||String(d.rev).localeCompare(String(b.rev),'pt',{numeric:true})>0)melhor[k]=d });
  return d=>!!(d.cod&&melhor[d.esp+'|'+d.tipo+'|'+d.cod]!==d) }

/* ---------- pastas do OneDrive (neste computador) ---------- */
const pjHKey=(esp,tipo)=>'pjPasta:'+PJ.obra.id+':'+esp+':'+tipo;
async function pjPasta(esp,tipo,pede){
  const h=PJ.h[pjHKey(esp,tipo)]||await cGet(pjHKey(esp,tipo)); if(!h)return null; PJ.h[pjHKey(esp,tipo)]=h;
  try{ let p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted'&&pede)p=await h.requestPermission({mode:'readwrite'}); return p==='granted'?h:(pede?null:h) }catch(e){ return null } }
async function pjLiga(esp,tipo){
  if(!window.showDirectoryPicker){ aviso('Para ligar a pasta do OneDrive usa o Chrome ou o Edge no computador.',true); return null }
  let h; try{ h=await window.showDirectoryPicker({mode:'readwrite',id:'somafel-proj-'+tipo}) }catch(e){ return null }
  try{ const p=await h.requestPermission({mode:'readwrite'}); if(p!=='granted'){ aviso('Sem autorização para escrever na pasta.',true); return null } }catch(e){}
  PJ.h[pjHKey(esp,tipo)]=h; await cSet(pjHKey(esp,tipo),h); try{ await pjMuda(ix=>{ ix.pastas[esp+'|'+tipo]=h.name }) }catch(e){}
  aviso('Pasta «'+h.name+'» ligada.'); return h }
async function pjVarre(h){ const out=[];
  async function anda(d,rel){ for await (const [n,e] of d.entries()){ if(PJ_SALTA.test(n))continue;
      if(e.kind==='directory')await anda(e,rel?rel+'/'+n:n);
      else if(/\.pdf$/i.test(n)){ const f=await e.getFile(); out.push({rel,nome:n,fh:e,tam:f.size,mt:f.lastModified}) } } }
  await anda(h,''); return out }
async function pjEscreve(h,rel,nome,blob){ let d=h; for(const p of String(rel||'').split('/').filter(Boolean))d=await d.getDirectoryHandle(p,{create:true});
  const fh=await d.getFileHandle(nome,{create:true}), w=await fh.createWritable(); await w.write(blob); await w.close(); return (await fh.getFile()).lastModified }

/* ---------- ficheiros na app ---------- */
async function pjSube(f,path){ const r=await sb.storage.from('documentos').upload(path,f,{upsert:true,contentType:f.type||'application/pdf'}); if(r.error)throw r.error }
async function pjBlob(path){ const r=await sb.storage.from('documentos').download(path); if(r.error)throw r.error; return r.data }

/* ---------- ecrã ---------- */
async function pjVista(){
  const o=S.obra; PJ.obra=o; titulo('Projeto',o.centro_custo); $('#hSub').textContent=o.nome;
  const t={pecas_projeto:'proj',preparacao:'prep',caderno:'cad',documentos:'outros',desenhos:'outros'}[DOCCAT]; if(t)PJ.tipo=t;
  const pg=$('#pg'); pg.innerHTML='<div class="vz vz2"><div id="mod"><div id="pjBox">'+(window.Mov?Mov.skel(4):'')+'</div></div></div>';
  if(PJ.tipo==='outros'){ if(!['documentos','desenhos','pecas_projeto','preparacao'].includes(DOCCAT))DOCCAT='documentos'; $('#pjBox').outerHTML='<div id="pjTop"></div><div id="docs"></div>'; pjTopo(); docsObra(o); return }
  try{
    const [idx,med,vel]=await Promise.all([pjLe(o.id),
      sb.from('dados_apps').select('n:dados->resumo->nomes').eq('obra_id',o.id).eq('app','medicao').maybeSingle().then(r=>r.data&&r.data.n||null).catch(()=>null),
      Promise.all(['pecas_projeto','preparacao'].map(c=>sb.storage.from('documentos').list(o.id+'/'+c,{limit:500}).then(r=>(r.data||[]).filter(x=>x.id).map(x=>({cat:c,path:o.id+'/'+c+'/'+x.name,nome:x.name.replace(/^[0-9a-f]{8}__/,''),tam:(x.metadata&&x.metadata.size)||0}))))).then(a=>a.flat()).catch(()=>[])]);
    if(S.vista!=='proj'||!S.obra||S.obra.id!==o.id)return;
    PJ.idx=idx; PJ.ordem=med||idx.ordem||[]; const ja=new Set(idx.docs.map(d=>d.path)); PJ.velhos=vel.filter(x=>!ja.has(x.path));
    if(!PJ.esp||!idx.esps.some(e=>e.k===PJ.esp))PJ.esp=idx.esps[0].k;
  }catch(e){ $('#pjBox').innerHTML='<div class="msg e">'+esc(erroTxt(e))+'</div>'; return }
  pjPinta() }
function pjAvisaCasca(){ try{ if(window.CASCA||/[?&]casca=1/.test(location.search))parent.postMessage({tipo:'casca-tab',central:'proj',tab:DOCCAT},location.origin) }catch(e){} }
function pjTopo(){ const el=$('#pjTop'); if(!el)return;
  el.innerHTML='<div class="pjTabs" style="display:flex;gap:4px;border-bottom:1px solid var(--rule);margin-bottom:12px;flex-wrap:wrap">'+PJ_TIPOS.concat([['outros','Outros documentos','']]).map(t=>'<button data-pjt="'+t[0]+'" style="font:inherit;font-size:14.5px;padding:10px 14px;border:0;border-bottom:3px solid '+(PJ.tipo===t[0]?'#F9D115':'transparent')+';background:transparent;color:var(--ink);cursor:pointer;'+(PJ.tipo===t[0]?'font-weight:600':'')+'">'+t[1]+'</button>').join('')+'</div>';
  el.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; DOCCAT={proj:'pecas_projeto',prep:'preparacao',cad:'caderno',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); pjVista() }) }
async function pjPinta(){
  const box=$('#pjBox'); if(!box)return; const ix=PJ.idx, ger=gestor(), esp=PJ.esp, tipo=PJ.tipo;
  const eSub=pjSubst(ix.docs), todosT=ix.docs.filter(d=>d.esp===esp&&d.tipo===tipo);
  const q=semAc(PJ.q), fp=pjNorm(PJ.poste);
  const vis=todosT.filter(d=>(PJ.antigas||!eSub(d))&&(!q||semAc(d.nome+' '+(d.rel||'')+' '+(d.cod||'')+' '+(d.postes||'')).includes(q))
    &&(!fp||pjGeral(d)||(d.postesL||[]).some(p=>{const n=pjNorm(p);return n===fp||n.split('/')[0]===fp||n.startsWith(fp)})));
  const nSub=todosT.filter(eSub).length, hnome=ix.pastas[esp+'|'+tipo]||'', h=await pjPasta(esp,tipo,false);
  const nT=t=>ix.docs.filter(d=>d.esp===esp&&d.tipo===t&&!eSub(d)).length;
  const tab=(k,n,s)=>'<button data-pjt="'+k+'" title="'+esc(s)+'" style="font:inherit;font-size:14.5px;padding:10px 14px;border:0;border-bottom:3px solid '+(tipo===k?'#F9D115':'transparent')+';background:transparent;color:var(--ink);cursor:pointer;'+(tipo===k?'font-weight:600':'')+'">'+n+' <span class="mono hint" style="font-size:12px">'+(k==='outros'?'':nT(k))+'</span></button>';
  const pill=on=>'font:inherit;font-size:13px;min-height:34px;padding:0 12px;border-radius:999px;cursor:pointer;'+(on?'background:var(--ink);color:var(--sheet);border:1px solid var(--ink);font-weight:600':'background:var(--sheet);color:var(--ink);border:1px solid var(--rule)');
  const chip=(t,c)=>'<span style="font-size:12px;padding:2px 8px;border-radius:999px;white-space:nowrap;'+({ok:'background:#E3F4EA;color:#17663A',av:'background:#FFF1BF;color:#5C4A00',inf:'background:#DCE7FB;color:#1E3F7A',ne:'background:var(--soft);color:var(--muted)'}[c])+'">'+t+'</span>';
  let html='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><span class="hint" style="margin-right:4px">Especialidade</span>'+ix.esps.map(e=>'<button data-pje="'+esc(e.k)+'" style="'+pill(e.k===esp)+'">'+esc(e.n)+' <span style="opacity:.6;font-family:var(--mono);font-size:11.5px">'+ix.docs.filter(d=>d.esp===e.k).length+'</span></button>').join('')+(ger?'<button class="sm" id="pjEsps" title="Acrescentar ou mudar o nome das especialidades">…</button>':'')+'</div>'
    +'<div class="pjTabs" style="display:flex;gap:4px;border-bottom:1px solid var(--rule);margin-bottom:12px;flex-wrap:wrap">'+PJ_TIPOS.map(t=>tab(t[0],t[1],t[2])).join('')+tab('outros','Outros documentos','ficheiros soltos, como antes')+'</div>';
  /* ligação à pasta */
  html+='<div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;margin-bottom:12px"><span style="width:34px;height:34px;border-radius:8px;background:#DCE7FB;color:#1E3F7A;display:grid;place-items:center;font-weight:700">☁</span>'
    +'<div style="flex:1;min-width:260px">'+(h?'<b>Ligado à pasta «'+esc(h.name)+'»</b> <span class="hint">neste computador</span><div class="hint" style="font-size:12.5px">«Sincronizar» traz o que é novo na pasta e grava na pasta o que foi carregado ou gerado na app. Nada é apagado.</div>'
      :'<b>Pasta do OneDrive</b>'+(hnome?' <span class="hint">· noutro computador está ligada a «'+esc(hnome)+'»</span>':'')+'<div class="hint" style="font-size:12.5px">Escolhe a pasta desta lista no OneDrive (ex.: '+(tipo==='proj'?'«01.PROJETO DE EXECUÇÃO › … › VOL 07_T 05»':tipo==='prep'?'«09.PRODUÇÃO › 01.CATENÁRIA › 00.PD ATUALIZADAS»':'«09.PRODUÇÃO › 01.CATENÁRIA › Caderno de montagem»')+'). As subpastas ficam como estão.</div>')+'</div>'
    +(ger?(h?'<button class="pri" id="pjSync">Sincronizar…</button><button class="sm" id="pjLig">Mudar a pasta</button>':'<button class="pri" id="pjLig">Ligar a pasta…</button>'):'')+'</div>';
  html+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><input type="search" id="pjQ" placeholder="Procurar por nome, código ou subpasta…" value="'+esc(PJ.q)+'" style="flex:1 1 240px;max-width:420px"><span class="hint">Poste</span><input id="pjP" value="'+esc(PJ.poste)+'" placeholder="ex.: 198-21" style="width:120px">'
    +(nSub?'<label class="hint" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pjAnt"'+(PJ.antigas?' checked':'')+'> revisões antigas ('+nSub+')</label>':'')
    +'<span style="flex:1"></span>'+(ger&&tipo!=='cad'?'<button class="pri" id="pjUp">+ Carregar PDF…</button>':'')+(tipo==='cad'?'<button id="pjCons">Abrir o Dimensionamento CAT</button>':'')+'</div>';
  if(tipo==='cad')html+='<p class="hint" style="margin:0 0 10px">As folhas chegam do Dimensionamento CAT › Caderno › «Enviar para o Projeto». Cada uma fica ligada à sua estrutura e é substituída quando se envia de novo.</p>';
  if(ger&&tipo!=='cad'){ const vv=PJ.velhos.filter(x=>x.cat===(tipo==='proj'?'pecas_projeto':'preparacao')); if(vv.length)html+='<div class="msg" style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><span style="flex:1">Há '+vv.length+' ficheiro'+(vv.length===1?'':'s')+' carregado'+(vv.length===1?'':'s')+' antes nesta lista, sem especialidade nem postes.</span><button id="pjArr">Arrumar…</button></div>' }
  /* lista agrupada pelas subpastas */
  const grupos=[...new Set(vis.map(d=>d.rel||''))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  const est=d=>tipo==='cad'?(d.pasta?chip('gerada · na pasta','ok'):chip('gerada · por gravar na pasta','av')):d.pasta?chip('na pasta','ok'):chip('só na app','av');
  html+=vis.length?'<div class="card" style="padding:0"><table class="ctab"><thead><tr><th>Desenho / documento</th><th style="width:220px">Postes</th><th style="width:60px">Rev.</th><th style="width:150px">Pasta</th><th style="width:220px"></th></tr></thead><tbody>'
    +grupos.map(g=>(grupos.length>1||g?'<tr><td colspan="5" style="background:var(--soft);font-size:12.5px;font-weight:600">'+esc(g||'(na raiz da pasta)')+'</td></tr>':'')
      +vis.filter(d=>(d.rel||'')===g).sort((a,b)=>a.nome.localeCompare(b.nome,'pt',{numeric:true})).map(d=>'<tr'+(eSub(d)?' style="opacity:.55"':'')+'><td><b>'+esc(d.nome.replace(/\.pdf$/i,''))+'</b>'+(d.cod?'<div class="hint mono" style="font-size:11.5px">'+esc(d.cod)+'</div>':'')+(eSub(d)?' '+chip('substituída','ne'):'')+'</td>'
        +'<td>'+(pjGeral(d)?'<span class="hint">toda a obra</span>':esc(d.postes))+'</td><td class="mono">'+esc(d.rev||'—')+'</td><td>'+est(d)+'</td>'
        +'<td class="ac"><button data-pja="'+esc(d.id)+'">Abrir</button>'+(ger?'<button data-pjd="'+esc(d.id)+'">Editar</button>':'')+'</td></tr>').join('')).join('')+'</tbody></table></div>'
    :'<div class="card"><p class="hint" style="margin:0">'+(todosT.length?'Nada com esse filtro.':tipo==='cad'?'Ainda não chegou nenhuma folha do caderno de montagem para esta especialidade.':'Ainda não há documentos aqui. Liga a pasta do OneDrive e sincroniza, ou carrega os PDF.')+'</p></div>';
  html+='<p class="hint" style="margin-top:12px">No telemóvel, cada tarefa mostra os desenhos dos seus postes (caderno, preparação e projeto); os de «toda a obra» aparecem como gerais. Também se procuram por poste em «Desenhos».</p>';
  box.innerHTML=html; pjLiga2() }
function pjLiga2(){
  const box=$('#pjBox'), ix=PJ.idx;
  box.querySelectorAll('[data-pje]').forEach(b=>b.onclick=()=>{ PJ.esp=b.dataset.pje; pjPinta() });
  box.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; DOCCAT={proj:'pecas_projeto',prep:'preparacao',cad:'caderno',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); if(PJ.tipo==='outros')pjVista(); else pjPinta() });
  const qi=$('#pjQ'); if(qi)qi.oninput=()=>{ PJ.q=qi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const pi=$('#pjP'); if(pi)pi.oninput=()=>{ PJ.poste=pi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjP'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const an=$('#pjAnt'); if(an)an.onchange=()=>{ PJ.antigas=an.checked; pjPinta() };
  const lg=$('#pjLig'); if(lg)lg.onclick=async()=>{ if(await pjLiga(PJ.esp,PJ.tipo))pjPinta() };
  const sy=$('#pjSync'); if(sy)sy.onclick=()=>pjSincroniza();
  const up=$('#pjUp'); if(up)up.onclick=()=>pjCarrega();
  const ar=$('#pjArr'); if(ar)ar.onclick=()=>pjArruma();
  const ce=$('#pjCons'); if(ce)ce.onclick=()=>vai('cons',PJ.obra.id);
  const es=$('#pjEsps'); if(es)es.onclick=()=>pjEspecialidades();
  box.querySelectorAll('[data-pja]').forEach(b=>b.onclick=()=>{ const d=ix.docs.find(x=>x.id===b.dataset.pja); if(d)abreBib(d.path,d.nome) });
  box.querySelectorAll('[data-pjd]').forEach(b=>b.onclick=()=>pjEdita(ix.docs.find(x=>x.id===b.dataset.pjd))) }

/* ---------- carregar, editar, arrumar ---------- */
function pjRels(){ return [...new Set(PJ.idx.docs.filter(d=>d.esp===PJ.esp&&d.tipo===PJ.tipo).map(d=>d.rel||'').filter(Boolean))].sort() }
function pjCarrega(){
  const i=document.createElement('input'); i.type='file'; i.multiple=true; i.accept='.pdf,application/pdf';
  i.onchange=()=>{ const fs=[...i.files].filter(f=>/\.pdf$/i.test(f.name)); if(!fs.length){ aviso('Escolhe ficheiros PDF.',true); return }
    const w=janela('Carregar '+fs.length+' PDF · '+(PJ.idx.esps.find(e=>e.k===PJ.esp)||{}).n+' · '+PJ_TIPOS.find(t=>t[0]===PJ.tipo)[1],true);
    w.corpo.innerHTML='<label>Subpasta na pasta do OneDrive<input id="pjR" list="pjRl" placeholder="(na raiz) ou ex.: Planta de Piquetagem/Esquema de Lanços"><datalist id="pjRl">'+pjRels().map(r=>'<option value="'+esc(r)+'">').join('')+'</datalist></label>'
      +'<table class="ctab" style="margin-top:10px"><thead><tr><th>Ficheiro</th><th style="width:260px">Postes que cobre</th></tr></thead><tbody>'+fs.map((f,k)=>'<tr><td>'+esc(f.name)+'<div class="hint">'+tamTxt(f.size)+'</div></td><td><input data-pp="'+k+'" value="'+esc(pjPostesDoNome(f.name))+'" placeholder="toda a obra · ou 198-19 a 198-30"></td></tr>').join('')+'</tbody></table>'
      +'<p class="hint">Postes: separa com vírgulas; «198-19 a 198-30» junta os postes pela ordem da Medição. Em branco = toda a obra.</p><div class="bt"><button class="n">Cancelar</button><button class="pri" id="pjOk">Carregar</button></div>';
    w.corpo.querySelector('.n').onclick=w.fecha;
    w.corpo.querySelector('#pjOk').onclick=async()=>{ const bt=w.corpo.querySelector('#pjOk'); bt.disabled=true;
      const rel=w.corpo.querySelector('#pjR').value.trim().replace(/\\/g,'/').replace(/^\/+|\/+$/g,''), h=await pjPasta(PJ.esp,PJ.tipo,true), novos=[];
      try{ for(let k=0;k<fs.length;k++){ const f=fs[k], id=pjId(), path=PJ.obra.id+'/projeto/f/'+id+'.pdf'; bt.textContent='A carregar '+(k+1)+'/'+fs.length+'…';
          await pjSube(f,path); const cr=pjCodRev(f.name), postes=w.corpo.querySelector('[data-pp="'+k+'"]').value.trim();
          const d={id,esp:PJ.esp,tipo:PJ.tipo,path,nome:f.name,rel,postes,postesL:pjExpande(postes,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:f.size,em:new Date().toISOString(),por:S.eu&&S.eu.nome||'',origem:'app',pasta:false};
          if(h){ try{ d.mt=await pjEscreve(h,rel,f.name,f); d.pasta=true }catch(e){} }
          novos.push(d) }
        await pjMuda(ix=>{ ix.docs.push(...novos) }); w.fecha(); aviso(novos.length+' PDF carregado'+(novos.length===1?'':'s')+(h?' e gravado'+(novos.length===1?'':'s')+' na pasta.':'. Liga a pasta para os gravar no OneDrive.')); pjPinta()
      }catch(e){ aviso(erroTxt(e),true); bt.disabled=false; bt.textContent='Carregar' } } };
  i.click() }
function pjEdita(d){ if(!d)return;
  const w=janela(d.nome,true), gerada=d.tipo==='cad';
  w.corpo.innerHTML='<label>Postes que cobre<input id="peP" value="'+esc(d.postes||'')+'" placeholder="toda a obra · ou 198-19 a 198-30, 199-01"></label><p class="hint" style="margin:4px 0 10px">'+(d.postesL&&d.postesL.length?esc(d.postesL.length+' postes: '+d.postesL.slice(0,14).join(', ')+(d.postesL.length>14?'…':'')):'Em branco = toda a obra.')+'</p>'
    +(gerada?'':'<label>Subpasta<input id="peR" list="peRl" value="'+esc(d.rel||'')+'"><datalist id="peRl">'+pjRels().map(r=>'<option value="'+esc(r)+'">').join('')+'</datalist></label>'
    +'<label>Especialidade<select id="peE">'+PJ.idx.esps.map(e=>'<option value="'+esc(e.k)+'"'+(e.k===d.esp?' selected':'')+'>'+esc(e.n)+'</option>').join('')+'</select></label>'
    +'<label>Lista<select id="peT">'+PJ_TIPOS.filter(t=>t[0]!=='cad').map(t=>'<option value="'+t[0]+'"'+(t[0]===d.tipo?' selected':'')+'>'+t[1]+'</option>').join('')+'</select></label>'
    +'<div style="display:grid;grid-template-columns:1fr 120px;gap:8px"><label>Código<input id="peC" value="'+esc(d.cod||'')+'"></label><label>Revisão<input id="peV" value="'+esc(d.rev||'')+'"></label></div>')
    +'<div class="bt">'+(gerada?'':'<button id="peTroca">Trocar o PDF…</button>')+'<button class="perigo" id="peX">Tirar da app</button><span style="flex:1"></span><button class="n">Cancelar</button><button class="pri" id="peOk">Guardar</button></div>'
    +'<p class="hint">«Tirar da app» não mexe no OneDrive: o ficheiro fica na pasta.</p>';
  w.corpo.querySelector('.n').onclick=w.fecha;
  w.corpo.querySelector('#peOk').onclick=async()=>{ const v=id=>{const e=w.corpo.querySelector(id);return e?e.value.trim():null};
    const p=v('#peP'), mud={postes:p,postesL:pjExpande(p,PJ.ordem)}; if(!gerada){ mud.rel=v('#peR').replace(/\\/g,'/').replace(/^\/+|\/+$/g,''); mud.esp=v('#peE'); mud.tipo=v('#peT'); mud.cod=v('#peC'); mud.rev=v('#peV'); if(mud.rel!==(d.rel||''))mud.pasta=false }
    try{ await pjMuda(ix=>{ const x=ix.docs.find(y=>y.id===d.id); if(x)Object.assign(x,mud) }); w.fecha(); pjPinta() }catch(e){ aviso(erroTxt(e),true) } };
  w.corpo.querySelector('#peX').onclick=async()=>{ if(!await confirmar('Tirar «'+d.nome+'» da app? No OneDrive o ficheiro fica como está.','Tirar'))return;
    try{ await pjMuda(ix=>{ ix.docs=ix.docs.filter(y=>y.id!==d.id) }); if(/\/projeto\/f\//.test(d.path))await sb.storage.from('documentos').remove([d.path]); w.fecha(); pjPinta() }catch(e){ aviso(erroTxt(e),true) } };
  const tr=w.corpo.querySelector('#peTroca'); if(tr)tr.onclick=()=>{ const i=document.createElement('input'); i.type='file'; i.accept='.pdf,application/pdf';
    i.onchange=async()=>{ const f=i.files[0]; if(!f)return; try{ const path=/\/projeto\/f\//.test(d.path)?d.path:PJ.obra.id+'/projeto/f/'+d.id+'.pdf'; await pjSube(f,path);
        const h=await pjPasta(d.esp,d.tipo,true); let mt=null; if(h){ try{ mt=await pjEscreve(h,d.rel,d.nome,f) }catch(e){} }
        await pjMuda(ix=>{ const x=ix.docs.find(y=>y.id===d.id); if(x)Object.assign(x,{path,tam:f.size,em:new Date().toISOString(),pasta:!!mt,reescrever:!mt,mt:mt||x.mt}) }); w.fecha(); aviso('PDF trocado'+(mt?' e gravado na pasta.':'.')); pjPinta() }catch(e){ aviso(erroTxt(e),true) } }; i.click() } }
function pjArruma(){ const cat=PJ.tipo==='proj'?'pecas_projeto':'preparacao', vv=PJ.velhos.filter(x=>x.cat===cat); if(!vv.length)return;
  const w=janela('Arrumar ficheiros carregados antes',true);
  w.corpo.innerHTML='<p class="hint">Ficam em «'+esc((PJ.idx.esps.find(e=>e.k===PJ.esp)||{}).n)+' › '+PJ_TIPOS.find(t=>t[0]===PJ.tipo)[1]+'». Indica os postes de cada um (em branco = toda a obra).</p><table class="ctab"><thead><tr><th>Ficheiro</th><th style="width:260px">Postes</th></tr></thead><tbody>'
    +vv.map((x,k)=>'<tr><td>'+esc(x.nome)+'</td><td><input data-ap="'+k+'" value="'+esc(pjPostesDoNome(x.nome))+'"></td></tr>').join('')+'</tbody></table><div class="bt"><button class="n">Cancelar</button><button class="pri" id="arOk">Arrumar</button></div>';
  w.corpo.querySelector('.n').onclick=w.fecha;
  w.corpo.querySelector('#arOk').onclick=async()=>{ try{ const novos=vv.map((x,k)=>{ const p=w.corpo.querySelector('[data-ap="'+k+'"]').value.trim(), cr=pjCodRev(x.nome);
        return {id:pjId(),esp:PJ.esp,tipo:PJ.tipo,path:x.path,nome:x.nome,rel:'',postes:p,postesL:pjExpande(p,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:x.tam,em:new Date().toISOString(),origem:'app',pasta:false} });
      await pjMuda(ix=>{ ix.docs.push(...novos) }); const ja=new Set(novos.map(d=>d.path)); PJ.velhos=PJ.velhos.filter(x=>!ja.has(x.path)); w.fecha(); pjPinta() }catch(e){ aviso(erroTxt(e),true) } } }
function pjEspecialidades(){ const w=janela('Especialidades desta obra');
  const L=PJ.idx.esps.map(e=>Object.assign({},e)), pinta=()=>{ w.corpo.innerHTML=L.map((e,k)=>'<div style="display:flex;gap:6px;margin-bottom:6px"><input data-en="'+k+'" value="'+esc(e.n)+'" style="flex:1">'+(PJ.idx.docs.some(d=>d.esp===e.k)?'':'<button class="sm" data-ex="'+k+'">×</button>')+'</div>').join('')
    +'<button id="esN">+ Especialidade</button><div class="bt"><button class="n">Cancelar</button><button class="pri" id="esOk">Guardar</button></div>';
    w.corpo.querySelectorAll('[data-en]').forEach(i=>i.oninput=()=>{ L[+i.dataset.en].n=i.value });
    w.corpo.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{ L.splice(+b.dataset.ex,1); pinta() });
    w.corpo.querySelector('#esN').onclick=()=>{ L.push({k:'e'+pjId(),n:'Nova'}); pinta() };
    w.corpo.querySelector('.n').onclick=w.fecha;
    w.corpo.querySelector('#esOk').onclick=async()=>{ const ok2=L.filter(e=>e.n.trim()); if(!ok2.length)return; try{ await pjMuda(ix=>{ ix.esps=ok2.map(e=>({k:e.k,n:e.n.trim()})) }); w.fecha(); pjPinta() }catch(e){ aviso(erroTxt(e),true) } } };
  pinta() }

/* ---------- sincronizar com a pasta do OneDrive ---------- */
async function pjSincroniza(){
  const esp=PJ.esp,tipo=PJ.tipo, h=await pjPasta(esp,tipo,true); if(!h){ aviso('Sem acesso à pasta. Liga-a de novo.',true); return }
  const w=janela('Sincronizar com «'+h.name+'»',true); w.corpo.innerHTML='<p class="hint">A comparar a pasta com a app…</p>';
  let F; try{ F=await pjVarre(h) }catch(e){ w.corpo.innerHTML='<div class="msg e">'+esc(erroTxt(e))+'</div>'; return }
  const ix=PJ.idx, D=ix.docs.filter(d=>d.esp===esp&&d.tipo===tipo), chave=(rel,n)=>(rel?rel+'/':'')+String(n).toLowerCase();
  const porK=new Map(D.map(d=>[chave(d.rel||'',d.nome),d])), naPasta=new Set(F.map(f=>chave(f.rel,f.nome))), A=[];
  F.forEach(f=>{ const d=porK.get(chave(f.rel,f.nome));
    if(!d)A.push({t:'novo',f,txt:'novo na pasta',acao:'entra na app',on:true});
    else if(d.pasta&&d.mt&&f.mt>d.mt+2000&&f.tam!==d.tam)A.push({t:'mudou',f,d,txt:'mudou na pasta',acao:'atualiza na app',on:true}); });
  D.forEach(d=>{ const k=chave(d.rel||'',d.nome);
    if(!naPasta.has(k)){ if(!d.pasta)A.push({t:'grava',d,txt:tipo==='cad'?'gerada na app':'só na app',acao:'grava na pasta',on:true}); else A.push({t:'falta',d,txt:'já não está na pasta',acao:'tirar da app',on:false}) }
    else if(!d.pasta)A.push(d.origem==='gerada'||d.reescrever?{t:'grava',d,txt:'mudou na app',acao:'substitui na pasta',on:true}:{t:'liga',d,txt:'igual nas duas',acao:'fica ligado',on:true}) });
  const cor={novo:'#DCE7FB|#1E3F7A',mudou:'#FFF1BF|#5C4A00',grava:'#FFF1BF|#5C4A00',falta:'#FDEDE4|#9A3412',liga:'#E3F4EA|#17663A'};
  if(!A.length){ w.corpo.innerHTML='<p>✓ A pasta e a app estão iguais ('+F.length+' PDF).</p><div class="bt"><button class="pri n">Fechar</button></div>'; w.corpo.querySelector('.n').onclick=w.fecha; return }
  w.corpo.innerHTML='<p class="hint">Nada é apagado no OneDrive. Os ficheiros novos entram na app com os postes lidos do nome (podes corrigir depois em «Editar»).</p><div style="max-height:52vh;overflow:auto;border:1px solid var(--rule);border-radius:8px">'
    +A.map((a,k)=>{ const c=cor[a.t].split('|'), n=a.f?a.f.nome:a.d.nome, r=a.f?a.f.rel:a.d.rel; return '<label style="display:flex;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--rule);margin:0"><input type="checkbox" data-sk="'+k+'"'+(a.on?' checked':'')+'><span style="font-size:12px;padding:2px 8px;border-radius:999px;background:'+c[0]+';color:'+c[1]+';white-space:nowrap">'+a.txt+'</span><span style="flex:1;min-width:0"><span class="mono" style="font-size:12.5px">'+esc(n)+'</span><span class="hint" style="display:block;font-size:12px">'+esc(r||'(raiz)')+'</span></span><span class="hint" style="white-space:nowrap">→ '+a.acao+'</span></label>' }).join('')
    +'</div><div class="bt"><span class="hint" id="skMsg"></span><span style="flex:1"></span><button class="n">Cancelar</button><button class="pri" id="skOk">Sincronizar</button></div>';
  w.corpo.querySelector('.n').onclick=w.fecha;
  w.corpo.querySelector('#skOk').onclick=async()=>{ const bt=w.corpo.querySelector('#skOk'), msg=w.corpo.querySelector('#skMsg'); bt.disabled=true;
    const sel=A.filter((a,k)=>w.corpo.querySelector('[data-sk="'+k+'"]').checked), novos=[], muda={}, tira=new Set(); let k=0, falhas=0;
    for(const a of sel){ k++; msg.textContent='A tratar '+k+' de '+sel.length+'…';
      try{
        if(a.t==='novo'){ const f=await a.f.fh.getFile(), id=pjId(), path=PJ.obra.id+'/projeto/f/'+id+'.pdf', cr=pjCodRev(f.name), p=pjPostesDoNome(a.f.rel+' '+f.name);
          await pjSube(f,path); novos.push({id,esp,tipo,path,nome:f.name,rel:a.f.rel,postes:p,postesL:pjExpande(p,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:f.size,mt:f.lastModified,em:new Date().toISOString(),origem:'pasta',pasta:true}) }
        else if(a.t==='mudou'){ const f=await a.f.fh.getFile(); const path=/\/projeto\/f\//.test(a.d.path)?a.d.path:PJ.obra.id+'/projeto/f/'+a.d.id+'.pdf'; await pjSube(f,path); muda[a.d.id]={path,tam:f.size,mt:f.lastModified,em:new Date().toISOString(),pasta:true} }
        else if(a.t==='grava'){ const b=await pjBlob(a.d.path), mt=await pjEscreve(h,a.d.rel,a.d.nome,b); muda[a.d.id]={mt,pasta:true,reescrever:false} }
        else if(a.t==='liga'){ const f=F.find(x=>chave(x.rel,x.nome)===chave(a.d.rel||'',a.d.nome)); muda[a.d.id]={mt:f.mt,pasta:true} }
        else if(a.t==='falta')tira.add(a.d.id)
      }catch(e){ falhas++; console.warn('sincronizar',a.t,e) } }
    try{ await pjMuda(ix=>{ ix.docs=ix.docs.filter(d=>!tira.has(d.id)); ix.docs.forEach(d=>{ if(muda[d.id])Object.assign(d,muda[d.id]) }); ix.docs.push(...novos); ix.pastas[esp+'|'+tipo]=h.name });
      w.fecha(); aviso('Sincronizado: '+novos.length+' entraram na app, '+Object.keys(muda).length+' atualizados ou gravados na pasta'+(falhas?' · '+falhas+' falharam':'')+'.',!!falhas); pjPinta() }
    catch(e){ aviso(erroTxt(e),true); bt.disabled=false } } }

/* o módulo Projeto da Central passa a ser este (os «Outros documentos» continuam como antes) */
vProj=pjVista;
const _docsObra=docsObra;
docsObra=async function(o){ await _docsObra(o); if(S.vista==='proj'){ pjTopo(); const bar=document.querySelector('#docs .dcBar'); if(bar)bar.querySelectorAll('[data-dc]').forEach(b=>{ if(!['documentos','desenhos'].includes(b.dataset.dc))b.remove() }) } };
window.__pj={PJ,pjCodRev,pjExpande,pjPostesDoNome,pjLe,pjPinta};
})();
