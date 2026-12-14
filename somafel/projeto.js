/* Projeto (Central): peças do projeto do dono de obra, preparações (pormenores do AutoCAD, em PDF) e folhas do caderno de montagem
   geradas pelo Dimensionamento — por especialidade, com os postes de cada desenho, ligados à pasta da obra no OneDrive.
   Índice partilhado em documentos/<obra>/projeto/indice.json (as equipas leem-no no telemóvel); ficheiros em documentos/<obra>/projeto/f/. */
(function(){
'use strict';
{ const st=document.createElement('style'); st.textContent='[data-casca] .pjTabs{display:none!important}'; document.head.appendChild(st) }
const PJ={obra:null,idx:null,esp:null,tipo:'proj',q:'',poste:'',antigas:false,velhos:[],ordem:null,h:{}};
const PJ_TIPOS=[['proj','Peças do projeto','do dono de obra (memórias e desenhos)'],['prep','Preparações','pormenores feitos no AutoCAD'],['cad','Caderno de montagem','gerado pelo Dimensionamento CAT']];
const PJ_ESP0=[{k:'cat',n:'Catenária'},{k:'rct',n:'RCT'},{k:'sin',n:'Sinalização'},{k:'via',n:'Via'}];
const PJ_SALTA=/^(00_?REF|REF|PlotCfgs|FORMATO|_|\.|~)/i;
const PJ_APP=['00.PD ATUALIZADAS','00.APP SOMAFEL'];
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
  m=/^(.*?)[\s_-]*rev\.?\s*([A-Z0-9]{1,3})$/i.exec(b); if(m)return {cod:m[1].trim().toUpperCase(),rev:m[2].toUpperCase()};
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

/* revisões: do mesmo desenho (mesma pasta e mesmo nome sem _revN, ou mesmo código) fica à vista a mais recente */
const pjDir=d=>String(d.rel||'');
const pjChaveV=d=>d.cod?d.esp+'|'+d.tipo+'|'+(d.tipo==='proj'?'':pjDir(d)+'|')+d.cod:'';
const pjRevN=r=>{ const n=parseInt(r,10); return isNaN(n)?String(r||''):('000'+n).slice(-4) };
function pjSubst(L){ const melhor={};
  L.forEach(d=>{ const k=pjChaveV(d); if(!k)return; const b=melhor[k]; if(!b||pjRevN(d.rev).localeCompare(pjRevN(b.rev),'pt',{numeric:true})>0||(d.rev===b.rev&&(d.mt||0)>(b.mt||0)))melhor[k]=d });
  return d=>{ const k=pjChaveV(d); return !!(k&&melhor[k]!==d) } }
const pjVersoes=(L,d)=>{ const k=pjChaveV(d); return k?L.filter(x=>pjChaveV(x)===k).sort((a,b)=>pjRevN(b.rev).localeCompare(pjRevN(a.rev),'pt',{numeric:true})||(b.mt||0)-(a.mt||0)):[d] };

/* ---------- a pasta 09.PRODUÇÃO da obra no OneDrive (ligada uma vez em cada computador) ---------- */
const pjHKey=()=>'pjRaiz:'+PJ.obra.id;
async function pjRaiz(pede){
  const h=PJ.h.raiz||await cGet(pjHKey()); if(!h)return null; PJ.h.raiz=h;
  try{ let p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted'&&pede)p=await h.requestPermission({mode:'readwrite'}); return p==='granted'?h:null }catch(e){ return null } }
async function pjLigaRaiz(){
  if(!window.showDirectoryPicker){ aviso('Para ligar a pasta do OneDrive usa o Chrome ou o Edge no computador.',true); return null }
  let h; try{ h=await window.showDirectoryPicker({mode:'readwrite',id:'somafel-producao'}) }catch(e){ return null }
  try{ const p=await h.requestPermission({mode:'readwrite'}); if(p!=='granted'){ aviso('Sem autorização para escrever na pasta.',true); return null } }catch(e){}
  const E=await pjEspsDaPasta(h); if(!E.length){ aviso('Nesta pasta não encontrei «…\\00.PD ATUALIZADAS\\00.APP SOMAFEL». Escolhe a pasta 09.PRODUÇÃO da obra.',true); return null }
  PJ.h.raiz=h; await cSet(pjHKey(),h); aviso('Pasta «'+h.name+'» ligada: '+E.map(e=>e.n).join(', ')+'.'); return h }
const pjNomeEsp=n=>{ const r=String(n).replace(/^\s*\d+\s*[.\-_ ]\s*/,'').trim(); if(r.length<=4)return r.toUpperCase(); const t=r.toLowerCase(); return t.charAt(0).toUpperCase()+t.slice(1) };
const pjKEsp=n=>{ const t=semAc(n); return /^cat/.test(t)?'cat':/^rct/.test(t)?'rct':/^sina/.test(t)?'sin':/^via/.test(t)?'via':t.replace(/[^a-z0-9]+/g,'').slice(0,12)||'esp' };
async function pjSub(d,nome,cria){ try{ return await d.getDirectoryHandle(nome,cria?{create:true}:undefined) }catch(e){ return null } }
/* especialidades = subpastas da 09.PRODUÇÃO que têm 00.PD ATUALIZADAS\00.APP SOMAFEL */
async function pjEspsDaPasta(h){ const out=[];
  for await (const [n,e] of h.entries()){ if(e.kind!=='directory'||PJ_SALTA.test(n))continue; let d=e; for(const p of PJ_APP){ d=await pjSub(d,p); if(!d)break }
    if(d)out.push({k:pjKEsp(pjNomeEsp(n)),n:pjNomeEsp(n),pasta:n,h:d}) }
  return out.sort((a,b)=>a.pasta.localeCompare(b.pasta,'pt',{numeric:true})) }
/* tipo pela categoria (1.ª subpasta) */
const pjTipoCat=c=>{ const t=semAc(c||''); return /projeto\s*de\s*execu/.test(t)?'proj':/caderno\s*de\s*montagem/.test(t)?'cad':'prep' };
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
    const [idx,med]=await Promise.all([pjLe(o.id),
      sb.from('dados_apps').select('n:dados->resumo->nomes').eq('obra_id',o.id).eq('app','medicao').maybeSingle().then(r=>r.data&&r.data.n||null).catch(()=>null)]);
    if(S.vista!=='proj'||!S.obra||S.obra.id!==o.id)return;
    PJ.idx=idx; PJ.ordem=med||idx.ordem||[];
    if(!PJ.esp||!idx.esps.some(e=>e.k===PJ.esp))PJ.esp=idx.esps[0].k;
  }catch(e){ $('#pjBox').innerHTML='<div class="msg e">'+esc(erroTxt(e))+'</div>'; return }
  await pjPinta();
  /* a pasta é lida sozinha sempre que se abre (se este computador já tem autorização) */
  if(gestor()&&(!PJ.ultima||PJ.ultimaObra!==o.id||Date.now()-PJ.ultima>20000)){ const h=await pjRaiz(false); if(h)pjLeitura(h) } }
function pjAvisaCasca(){ try{ if(window.CASCA||/[?&]casca=1/.test(location.search))parent.postMessage({tipo:'casca-tab',central:'proj',tab:DOCCAT},location.origin) }catch(e){} }
function pjTopo(){ const el=$('#pjTop'); if(!el)return;
  el.innerHTML='<div class="pjTabs" style="display:flex;gap:4px;border-bottom:1px solid var(--rule);margin-bottom:12px;flex-wrap:wrap">'+PJ_TIPOS.concat([['outros','Outros documentos','']]).map(t=>'<button data-pjt="'+t[0]+'" style="font:inherit;font-size:14.5px;padding:10px 14px;border:0;border-bottom:3px solid '+(PJ.tipo===t[0]?'#F9D115':'transparent')+';background:transparent;color:var(--ink);cursor:pointer;'+(PJ.tipo===t[0]?'font-weight:600':'')+'">'+t[1]+'</button>').join('')+'</div>';
  el.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; DOCCAT={proj:'pecas_projeto',prep:'preparacao',cad:'caderno',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); pjVista() }) }
async function pjPinta(){
  const box=$('#pjBox'); if(!box)return; const ix=PJ.idx, ger=gestor(), esp=PJ.esp, tipo=PJ.tipo;
  const eSub=pjSubst(ix.docs), todosT=ix.docs.filter(d=>d.esp===esp&&d.tipo===tipo);
  const q=semAc(PJ.q), fp=pjNorm(PJ.poste);
  const vis=todosT.filter(d=>!eSub(d)&&(!q||semAc(d.nome+' '+(d.rel||'')+' '+(d.cod||'')+' '+(d.postes||'')).includes(q))
    &&(tipo!=='cad'||!fp||pjGeral(d)||(d.postesL||[]).some(p=>{const n=pjNorm(p);return n===fp||n.split('/')[0]===fp||n.startsWith(fp)})));
  const temH=!!(PJ.h.raiz||await cGet(pjHKey())), h=temH?await pjRaiz(false):null;
  const nT=t=>ix.docs.filter(d=>d.esp===esp&&d.tipo===t&&!eSub(d)).length;
  const tab=(k,n,s)=>'<button data-pjt="'+k+'" title="'+esc(s)+'" style="font:inherit;font-size:14.5px;padding:10px 14px;border:0;border-bottom:3px solid '+(tipo===k?'#F9D115':'transparent')+';background:transparent;color:var(--ink);cursor:pointer;'+(tipo===k?'font-weight:600':'')+'">'+n+' <span class="mono hint" style="font-size:12px">'+(k==='outros'?'':nT(k))+'</span></button>';
  const pill=on=>'font:inherit;font-size:13px;min-height:34px;padding:0 12px;border-radius:999px;cursor:pointer;'+(on?'background:var(--ink);color:var(--sheet);border:1px solid var(--ink);font-weight:600':'background:var(--sheet);color:var(--ink);border:1px solid var(--rule)');
  const quando=d=>{ const t=d.mt||Date.parse(d.em||'')||0; if(!t)return ''; const dd=Math.floor((Date.now()-t)/864e5); return dd<=0?'hoje':dd===1?'ontem':dd<30?'há '+dd+' dias':new Date(t).toLocaleDateString('pt-PT') };
  let html='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><span class="hint" style="margin-right:4px">Especialidade</span>'+ix.esps.map(e=>'<button data-pje="'+esc(e.k)+'" style="'+pill(e.k===esp)+'">'+esc(e.n)+' <span style="opacity:.6;font-family:var(--mono);font-size:11.5px">'+ix.docs.filter(d=>d.esp===e.k&&!eSub(d)).length+'</span></button>').join('')+'</div>'
    +'<div class="pjTabs" style="display:flex;gap:4px;border-bottom:1px solid var(--rule);margin-bottom:12px;flex-wrap:wrap">'+PJ_TIPOS.map(t=>tab(t[0],t[1],t[2])).join('')+tab('outros','Outros documentos','ficheiros soltos, como antes')+'</div>';
  /* a pasta da produção */
  if(ger)html+='<div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;margin-bottom:12px"><span style="width:34px;height:34px;border-radius:8px;background:#DCE7FB;color:#1E3F7A;display:grid;place-items:center;font-weight:700">☁</span>'
    +'<div style="flex:1;min-width:260px">'+(h?'<b>Ligado a «'+esc(h.name)+'»</b> <span class="hint">neste computador</span><div class="hint" id="pjSt" style="font-size:12.5px">'+esc(PJ.estado||'A app lê as pastas «00.APP SOMAFEL» de cada especialidade sempre que abres o Projeto.')+'</div>'
      :temH?'<b>Pasta da produção</b><div class="hint" style="font-size:12.5px">O navegador pede de novo autorização para ler a pasta. Carrega em «Ler a pasta».</div>'
      :'<b>Pasta da produção no OneDrive</b><div class="hint" style="font-size:12.5px">Liga uma vez, neste computador, a pasta <b>09.PRODUÇÃO</b> desta obra. A app lê sozinha «<i>especialidade</i> › 00.PD ATUALIZADAS › 00.APP SOMAFEL»: cada subpasta é uma categoria e as versões vão com _rev1, _rev2…</div>')+'</div>'
    +(h?'<button id="pjLer">Ler agora</button><button class="sm" id="pjLig">Mudar a pasta</button>':temH?'<button class="pri" id="pjLer">Ler a pasta</button><button class="sm" id="pjLig">Mudar</button>':'<button class="pri" id="pjLig">Ligar a pasta…</button>')+'</div>';
  html+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><input type="search" id="pjQ" placeholder="Procurar por nome, código ou categoria…" value="'+esc(PJ.q)+'" style="flex:1 1 240px;max-width:420px">'
    +(tipo==='cad'?'<span class="hint">Poste</span><input id="pjP" value="'+esc(PJ.poste)+'" placeholder="ex.: 198-21" style="width:120px">':'')
    +'<span style="flex:1"></span>'+(ger&&tipo!=='cad'?'<button class="pri" id="pjUp">+ Carregar PDF…</button>':'')+(tipo==='cad'?'<button id="pjCons">Abrir o Dimensionamento CAT</button>':'')+'</div>';
  if(tipo==='cad')html+='<p class="hint" style="margin:0 0 10px">As folhas chegam do Dimensionamento CAT › Caderno › «Enviar para o Projeto», uma por estrutura, e são gravadas em «Caderno de Montagem» na pasta da Catenária.</p>';
  /* lista por categoria (subpasta) */
  /* grupo = categoria e subpastas; no projeto, as pastas com o código do desenho (uma por revisão) não contam */
  const gDe=d=>{ let a=String(d.rel||'').split('/').filter(Boolean); if(tipo==='proj'){ if(a.length&&/projeto de execu/.test(semAc(a[0])))a=a.slice(1); a=a.filter(x=>!/^[A-Z0-9]+(?:[-.][A-Z0-9]+){3,}$/i.test(x)) } return a.join(' › ') };
  const grupos=[...new Set(vis.map(gDe))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  const nomeG=g=>g;
  const tituloD=d=>d.tipo==='proj'&&d.cod?d.cod:d.nome.replace(/\.pdf$/i,'').replace(/[\s_-]*rev\.?\s*\w+$/i,'');
  html+=vis.length?'<div class="card" style="padding:0"><table class="ctab"><thead><tr><th>Desenho / documento</th>'+(tipo==='cad'?'<th style="width:200px">Postes</th>':'')+'<th style="width:70px">Rev.</th><th style="width:120px">Atualizado</th><th style="width:250px"></th></tr></thead><tbody>'
    +grupos.map(g=>(grupos.length>1||g?'<tr><td colspan="'+(tipo==='cad'?5:4)+'" style="background:var(--soft);font-size:12.5px;font-weight:600">'+esc(nomeG(g)||(tipo==='proj'?'Projeto de Execução':'(na pasta da especialidade)'))+'</td></tr>':'')
      +vis.filter(d=>gDe(d)===g).sort((a,b)=>a.nome.localeCompare(b.nome,'pt',{numeric:true})).map(d=>{ const V=pjVersoes(ix.docs,d);
        return '<tr><td><b>'+esc(tituloD(d)||d.nome)+'</b>'+(d.tipo==='proj'&&d.cod?'':'<div class="hint mono" style="font-size:11.5px">'+esc(d.nome)+'</div>')+(d.pasta===false?' <span class="hint" style="font-size:11.5px">· por gravar na pasta</span>':'')+'</td>'
          +(tipo==='cad'?'<td>'+(pjGeral(d)?'<span class="hint">toda a obra</span>':esc(d.postes))+'</td>':'')+'<td class="mono">'+esc(d.rev||'—')+'</td><td class="hint">'+esc(quando(d))+'</td>'
          +'<td class="ac"><button data-pja="'+esc(d.id)+'">Abrir</button>'+(V.length>1?'<button data-pjh="'+esc(d.id)+'">Histórico ('+(V.length-1)+')</button>':'')+(ger&&tipo==='cad'?'<button data-pjd="'+esc(d.id)+'">Editar</button>':'')+'</td></tr>' }).join('')).join('')+'</tbody></table></div>'
    :'<div class="card"><p class="hint" style="margin:0">'+(todosT.length?'Nada com esse filtro.':tipo==='cad'?'Ainda não chegou nenhuma folha do caderno de montagem para esta especialidade.':'Ainda não há documentos aqui. Põe os PDF na pasta «00.APP SOMAFEL» desta especialidade'+(tipo==='proj'?', em «Projeto de Execução»':', numa subpasta por categoria')+'.')+'</p></div>';
  html+='<p class="hint" style="margin-top:12px">Mostra-se sempre a revisão mais alta (_rev). As anteriores ficam em «Histórico». No telemóvel, cada tarefa mostra o caderno de montagem dos seus postes e, à parte, os desenhos gerais.</p>';
  box.innerHTML=html; pjLiga2() }
function pjLiga2(){
  const box=$('#pjBox'), ix=PJ.idx;
  box.querySelectorAll('[data-pje]').forEach(b=>b.onclick=()=>{ PJ.esp=b.dataset.pje; pjPinta() });
  box.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; DOCCAT={proj:'pecas_projeto',prep:'preparacao',cad:'caderno',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); if(PJ.tipo==='outros')pjVista(); else pjPinta() });
  const qi=$('#pjQ'); if(qi)qi.oninput=()=>{ PJ.q=qi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const pi=$('#pjP'); if(pi)pi.oninput=()=>{ PJ.poste=pi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjP'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const lg=$('#pjLig'); if(lg)lg.onclick=async()=>{ const h=await pjLigaRaiz(); if(h){ await pjPinta(); pjLeitura(h) } };
  const le=$('#pjLer'); if(le)le.onclick=async()=>{ const h=await pjRaiz(true); if(!h){ aviso('Sem autorização para ler a pasta.',true); return } await pjPinta(); pjLeitura(h) };
  const up=$('#pjUp'); if(up)up.onclick=()=>pjCarrega();
  const ce=$('#pjCons'); if(ce)ce.onclick=()=>vai('cons',PJ.obra.id);
  box.querySelectorAll('[data-pja]').forEach(b=>b.onclick=()=>{ const d=ix.docs.find(x=>x.id===b.dataset.pja); if(d)abreBib(d.path,d.nome) });
  box.querySelectorAll('[data-pjh]').forEach(b=>b.onclick=()=>pjHistorico(ix.docs.find(x=>x.id===b.dataset.pjh)));
  box.querySelectorAll('[data-pjd]').forEach(b=>b.onclick=()=>pjEdita(ix.docs.find(x=>x.id===b.dataset.pjd))) }
/* histórico de versões de um desenho */
function pjHistorico(d){ if(!d)return; const V=pjVersoes(PJ.idx.docs,d), w=janela('Histórico · '+d.nome.replace(/[\s_-]*rev\.?\s*\w+(\.pdf)?$/i,'').replace(/\.pdf$/i,''),true);
  const dt=x=>{ const t=x.mt||Date.parse(x.em||'')||0; return t?new Date(t).toLocaleString('pt-PT',{dateStyle:'short',timeStyle:'short'}):'' };
  w.corpo.innerHTML='<table class="ctab"><thead><tr><th style="width:80px">Rev.</th><th>Ficheiro</th><th style="width:160px">Data</th><th style="width:90px"></th></tr></thead><tbody>'
    +V.map((x,k)=>'<tr'+(k?'':' style="font-weight:600"')+'><td class="mono">'+esc(x.rev||'—')+(k?'':' <span style="font-size:11px;padding:1px 7px;border-radius:999px;background:#E3F4EA;color:#17663A;font-weight:600">atual</span>')+'</td><td>'+esc(x.nome)+'<div class="hint" style="font-size:12px">'+esc(x.rel||'')+'</div></td><td class="hint">'+esc(dt(x))+'</td><td class="ac"><button data-hv="'+esc(x.id)+'">Abrir</button></td></tr>').join('')
    +'</tbody></table><div class="bt"><button class="pri n">Fechar</button></div>';
  w.corpo.querySelector('.n').onclick=w.fecha;
  w.corpo.querySelectorAll('[data-hv]').forEach(b=>b.onclick=()=>{ const x=V.find(y=>y.id===b.dataset.hv); if(x)abreBib(x.path,x.nome) }) }

/* ---------- carregar (pela app) e editar o caderno ---------- */
function pjCats(){ return [...new Set(PJ.idx.docs.filter(d=>d.esp===PJ.esp&&d.tipo===PJ.tipo).map(d=>d.rel||'').filter(Boolean))].sort() }
async function pjDirEsp(esp,pede){ const h=await pjRaiz(pede); if(!h)return null; const E=await pjEspsDaPasta(h); const e=E.find(x=>x.k===esp); return e?e.h:null }
function pjCarrega(){
  const i=document.createElement('input'); i.type='file'; i.multiple=true; i.accept='.pdf,application/pdf';
  i.onchange=()=>{ const fs=[...i.files].filter(f=>/\.pdf$/i.test(f.name)); if(!fs.length){ aviso('Escolhe ficheiros PDF.',true); return }
    const proj=PJ.tipo==='proj', w=janela('Carregar '+fs.length+' PDF · '+(PJ.idx.esps.find(e=>e.k===PJ.esp)||{}).n+' · '+PJ_TIPOS.find(t=>t[0]===PJ.tipo)[1],true);
    w.corpo.innerHTML='<label>'+(proj?'Subpasta dentro de «Projeto de Execução»':'Categoria (subpasta)')+'<input id="pjR" list="pjRl" placeholder="'+(proj?'(opcional)':'ex.: Planta de Piquetagem')+'"><datalist id="pjRl">'+pjCats().map(r=>'<option value="'+esc(proj?r.replace(/^[^/]*\/?/,''):r)+'">').join('')+'</datalist></label>'
      +'<ul class="hint" style="margin:8px 0">'+fs.map(f=>'<li>'+esc(f.name)+' · '+tamTxt(f.size)+'</li>').join('')+'</ul>'
      +'<p class="hint">Para uma versão nova, usa o mesmo nome com _rev a seguir (ex.: «Planta_rev3.pdf»). Também fica gravado na pasta «00.APP SOMAFEL» desta especialidade.</p><div class="bt"><button class="n">Cancelar</button><button class="pri" id="pjOk">Carregar</button></div>';
    w.corpo.querySelector('.n').onclick=w.fecha;
    w.corpo.querySelector('#pjOk').onclick=async()=>{ const bt=w.corpo.querySelector('#pjOk'); let r=w.corpo.querySelector('#pjR').value.trim().replace(/\\/g,'/').replace(/^\/+|\/+$/g,'');
      if(!proj&&!r){ aviso('Escreve a categoria.',true); return } if(proj)r='Projeto de Execução'+(r?'/'+r:''); bt.disabled=true;
      const h=await pjDirEsp(PJ.esp,true), novos=[];
      try{ for(let k=0;k<fs.length;k++){ const f=fs[k], id=pjId(), path=PJ.obra.id+'/projeto/f/'+id+'.pdf'; bt.textContent='A carregar '+(k+1)+'/'+fs.length+'…';
          await pjSube(f,path); const cr=pjCodRev(f.name);
          const d={id,esp:PJ.esp,tipo:PJ.tipo,path,nome:f.name,rel:r,postes:'',postesL:[],cod:cr.cod,rev:cr.rev,tam:f.size,em:new Date().toISOString(),por:S.eu&&S.eu.nome||'',origem:'app',pasta:false};
          if(h){ try{ d.mt=await pjEscreve(h,r,f.name,f); d.pasta=true }catch(e){} }
          novos.push(d) }
        await pjMuda(ix=>{ ix.docs.push(...novos) }); w.fecha(); aviso(novos.length+' PDF carregado'+(novos.length===1?'':'s')+(h?' e gravado'+(novos.length===1?'':'s')+' na pasta.':'. Fica por gravar na pasta até a ligares neste computador.')); pjPinta()
      }catch(e){ aviso(erroTxt(e),true); bt.disabled=false; bt.textContent='Carregar' } } };
  i.click() }
function pjEdita(d){ if(!d)return;
  const w=janela(d.nome,true);
  w.corpo.innerHTML='<label>Postes que cobre<input id="peP" value="'+esc(d.postes||'')+'" placeholder="ex.: 198-23/24 · ou 198-19 a 198-30"></label><p class="hint" style="margin:4px 0 10px">'+(d.postesL&&d.postesL.length?esc(d.postesL.length+' postes: '+d.postesL.slice(0,14).join(', ')+(d.postesL.length>14?'…':'')):'Em branco = toda a obra.')+'</p>'
    +'<div class="bt"><span style="flex:1"></span><button class="n">Cancelar</button><button class="pri" id="peOk">Guardar</button></div>';
  w.corpo.querySelector('.n').onclick=w.fecha;
  w.corpo.querySelector('#peOk').onclick=async()=>{ const p=w.corpo.querySelector('#peP').value.trim();
    try{ await pjMuda(ix=>{ const x=ix.docs.find(y=>y.id===d.id); if(x)Object.assign(x,{postes:p,postesL:pjExpande(p,PJ.ordem)}) }); w.fecha(); pjPinta() }catch(e){ aviso(erroTxt(e),true) } } }

/* ---------- ler a pasta: a pasta manda (espelho) ---------- */
async function pjLeitura(h){
  if(PJ.lendo)return; PJ.lendo=true; const oid=PJ.obra.id;
  const diz=t=>{ PJ.estado=t; const e=$('#pjSt'); if(e)e.textContent=t };
  try{
    diz('A ler a pasta…');
    const E=await pjEspsDaPasta(h), F=[];
    for(const e of E){ for(const f of await pjVarre(e.h))F.push(Object.assign(f,{esp:e.k,tipo:pjTipoCat(f.rel.split('/')[0]),eh:e.h})) }
    const ix=await pjLe(oid), K=(esp,rel,n)=>esp+'|'+String(rel||'').toLowerCase()+'/'+String(n).toLowerCase();
    const porK=new Map(ix.docs.map(d=>[K(d.esp,d.rel,d.nome),d])), naPasta=new Set(F.map(f=>K(f.esp,f.rel,f.nome)));
    const novos=[], muda={}, tira=new Set(); let n=0, falhas=0;
    const traz=F.filter(f=>{ const d=porK.get(K(f.esp,f.rel,f.nome)); return !d||(d.pasta&&d.mt&&f.mt>d.mt+2000&&!(d.origem==='gerada'&&!d.pasta)) });
    for(const f of F){ const d=porK.get(K(f.esp,f.rel,f.nome));
      try{
        if(!d){ n++; diz('A trazer da pasta '+n+' de '+traz.length+'…'); const fl=await f.fh.getFile(), id=pjId(), path=oid+'/projeto/f/'+id+'.pdf', cr=pjCodRev(fl.name), cad=f.tipo==='cad', p=cad?pjPostesDoNome(fl.name):'';
          await pjSube(fl,path); novos.push({id,esp:f.esp,tipo:f.tipo,path,nome:fl.name,rel:f.rel,postes:p,postesL:pjExpande(p,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:fl.size,mt:fl.lastModified,em:new Date().toISOString(),origem:'pasta',pasta:true}) }
        else if((d.origem==='gerada'&&!d.pasta)||d.reescrever){ const b=await pjBlob(d.path), mt=await pjEscreve(f.eh,f.rel,f.nome,b); muda[d.id]={mt,pasta:true,reescrever:false} }
        else if(!d.pasta||!d.mt){ muda[d.id]={mt:f.mt,pasta:true,tipo:f.tipo} }
        else if(f.mt>d.mt+2000){ n++; diz('A atualizar '+n+' de '+traz.length+'…'); const fl=await f.fh.getFile(), path=/\/projeto\/f\//.test(d.path)?d.path:oid+'/projeto/f/'+d.id+'.pdf'; await pjSube(fl,path); muda[d.id]={path,tam:fl.size,mt:fl.lastModified,em:new Date().toISOString(),pasta:true} }
      }catch(e){ falhas++; console.warn('ler pasta',f.nome,e) } }
    /* o que está na app e não na pasta: o que foi feito na app vai para a pasta; o que saiu da pasta sai da app */
    for(const d of ix.docs){ if(naPasta.has(K(d.esp,d.rel,d.nome)))continue; const e=E.find(x=>x.k===d.esp);
      if(!d.pasta&&e){ try{ const rel=d.rel||(d.tipo==='cad'?'Caderno de Montagem':''), b=await pjBlob(d.path), mt=await pjEscreve(e.h,rel,d.nome,b); muda[d.id]={mt,pasta:true,rel,reescrever:false} }catch(er){ falhas++ } }
      else if(d.pasta&&e)tira.add(d.id) }
    const novasE=E.filter(e=>!ix.esps.some(x=>x.k===e.k));
    if(novos.length||Object.keys(muda).length||tira.size||novasE.length)
      await pjMuda(x=>{ x.docs=x.docs.filter(d=>!tira.has(d.id)); x.docs.forEach(d=>{ if(muda[d.id])Object.assign(d,muda[d.id]) }); x.docs.push(...novos); novasE.forEach(e=>x.esps.push({k:e.k,n:e.n})); x.pastaNome=h.name });
    PJ.ultima=Date.now(); PJ.ultimaObra=oid;
    const hm=new Date().toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
    diz('Lida às '+hm+' · '+F.length+' PDF em '+E.map(e=>e.n).join(', ')+(novos.length?' · '+novos.length+' novo'+(novos.length===1?'':'s'):'')+(tira.size?' · '+tira.size+' saíram':'')+(falhas?' · '+falhas+' falharam':'')+'.');
    if(S.vista==='proj'&&PJ.obra&&PJ.obra.id===oid&&(novos.length||Object.keys(muda).length||tira.size||novasE.length)){ PJ.idx=await pjLe(oid); pjPinta() }
  }catch(e){ diz('Não consegui ler a pasta: '+erroTxt(e)) }
  finally{ PJ.lendo=false } }

/* o módulo Projeto da Central passa a ser este (os «Outros documentos» continuam como antes) */
vProj=pjVista;
const _docsObra=docsObra;
docsObra=async function(o){ await _docsObra(o); if(S.vista==='proj'){ pjTopo(); const bar=document.querySelector('#docs .dcBar'); if(bar)bar.querySelectorAll('[data-dc]').forEach(b=>{ if(!['documentos','desenhos'].includes(b.dataset.dc))b.remove() }) } };
window.__pj={PJ,pjCodRev,pjExpande,pjPostesDoNome,pjLe,pjPinta,pjLeitura,pjSubst,pjVersoes};
})();
