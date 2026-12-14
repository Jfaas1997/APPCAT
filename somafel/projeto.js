/* Projeto (Central): peças do projeto do dono de obra, preparações (pormenores do AutoCAD, em PDF) e folhas do caderno de montagem
   geradas pelo Dimensionamento — por especialidade, com os postes de cada desenho, ligados à pasta da obra no OneDrive.
   Índice partilhado em documentos/<obra>/projeto/indice.json (as equipas leem-no no telemóvel); ficheiros em documentos/<obra>/projeto/f/. */
(function(){
'use strict';
{ const st=document.createElement('style'); st.textContent='[data-casca] .pjTabs{display:none!important}'; document.head.appendChild(st) }
const PJ={obra:null,idx:null,esp:null,tipo:'des',cat:'',q:'',poste:'',antigas:false,velhos:[],ordem:null,h:{}};
const PJ_TIPOS=[['des','Peças desenhadas','uma subpasta por categoria: esquema elétrico, caderno de montagem, planta de piquetagem…'],['esc','Peças escritas','memórias, mapas de quantidades, condições técnicas…'],['prep','Preparações','pormenores feitos por nós no AutoCAD']];
/* pastas dentro de «00.APP SOMAFEL»: Peças Desenhadas\<categoria>, Peças Escritas, Preparações */
const PJ_RAIZ={des:'Peças Desenhadas',esc:'Peças Escritas',prep:'Preparações'}, PJ_CAD='Caderno de Montagem';
const pjEhCad=c=>/caderno\s*de\s*montagem/.test(semAc(c||''));
/* tipo do documento pelo caminho: proj (peça desenhada), cad (caderno de montagem, por postes), esc, prep */
function pjTipoRel(rel){ const a=String(rel||'').split('/').filter(Boolean), t=semAc(a[0]||'');
  if(/pecas\s*desenhadas/.test(t))return pjEhCad(a[1])?'cad':'proj';
  if(/pecas\s*escritas/.test(t))return 'esc';
  if(/prepara/.test(t))return 'prep';
  if(/caderno\s*de\s*montagem/.test(t))return 'cad';
  return 'proj' }
function pjTitulo(d){ return (d.tipo==='proj'&&/^[A-Z0-9]+(?:[-.][A-Z0-9]+){3,}$/.test(d.cod||'')?d.cod:pjSemOrdem(d.nome.replace(/\.(pdf|dwg|xlsx?)$/i,'').replace(/[\s_-]*rev\.?\s*\w+$/i,'').replace(/[\s_-]+V\s*\d{1,3}$/i,''))).replace(/^.*$/,t=>pjDescomprime(t,'_')).replace(/(\d[A-Z)]?)_(?=\d)/gi,'$1 + ') }
/* na app só aparece o que está na pasta-espelho (ou o que a app fez e ainda vai gravar lá) */
const pjVisivel=d=>d.origem==='gerada'||Object.values(PJ_RAIZ).includes(String(d.rel||'').split('/')[0]);
const pjIdxV=()=>Object.assign({},PJ.idx,{docs:PJ.idx.docs.filter(pjVisivel)});
const pjAba=d=>d.tipo==='cad'||d.tipo==='proj'?'des':d.tipo;
/* categoria e subpastas, sem a pasta-raiz nem as pastas com o código do desenho (uma por revisão) */
function pjCatDe(d){ let a=String(d.rel||'').split('/').filter(Boolean);
  if(a.length&&/^(pecas\s*(desenhadas|escritas)|preparac|projeto\s*de\s*execu)/.test(semAc(a[0])))a=a.slice(1);
  a=a.filter(x=>!/^[A-Z0-9]+(?:[-.][A-Z0-9]+){3,}$/i.test(x));
  if(!a.length&&d.tipo==='cad')a=[PJ_CAD]; if(!a.length&&d.tipo==='proj')a=['Projeto de Execução']; return a }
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
    const vazio=()=>({v:1,esps:PJ_ESP0.slice(),pastas:{},docs:[],ordem:[],apagar:[]});
    if(/not.?found|400|404|does not exist/i.test(m))return vazio();
    /* o servidor às vezes responde «{}» quando o ficheiro não existe: confirma pela lista da pasta */
    const l=await sb.storage.from('documentos').list(oid+'/projeto',{limit:1000,search:'indice.json'}).catch(()=>({error:1}));
    if(!l.error&&!(l.data||[]).some(x=>x.name==='indice.json'))return vazio();
    throw new Error('Não consegui ler a lista do projeto ('+(e.message&&e.message!=='{}'?e.message:'sem resposta do servidor')+'). Tenta outra vez.') }
  const j=JSON.parse(await r2.data.text()); j.esps=j.esps&&j.esps.length?j.esps:PJ_ESP0.slice(); j.pastas=j.pastas||{}; j.docs=j.docs||[]; j.ordem=j.ordem||[]; j.apagar=j.apagar||[];
  j.docs.forEach(d=>{ if(d.rel)d.tipo=pjTipoRel(d.rel); if(!d.nome||d.origem==='gerada')return; const cr=pjCodRev(d.nome); if(cr.cod&&(cr.cod!==d.cod||cr.rev!==d.rev)){ d.cod=cr.cod; d.rev=cr.rev } if(d.tipo==='cad'&&!String(d.postes||'').trim()){ const p=pjPostesDoNome(d.nome); if(p){ d.postes=p; d.postesL=pjExpande(p,j.ordem) } } });
  return j }
/* lê o mais recente, aplica a mudança e grava (duas pessoas a mexer ao mesmo tempo não se apagam uma à outra) */
async function pjMuda(fn){
  const oid=PJ.obra.id, idx=await pjLe(oid); fn(idx);
  if(PJ.ordem&&PJ.ordem.length)idx.ordem=PJ.ordem; idx.atual=new Date().toISOString(); idx.por=S.eu&&S.eu.nome||'';
  const r=await sb.storage.from('documentos').upload(pjIdxPath(oid),new Blob([JSON.stringify(idx)],{type:'application/json'}),{upsert:true,contentType:'application/json',cacheControl:'0'});
  if(r.error)throw r.error; PJ.idx=idx; return idx }

/* ---------- nomes: código, revisão e postes ---------- */
/* «001 - », «000 - 1 - », «64.1 - » à frente do nome só servem para ordenar na pasta: não aparecem na app */
const pjSemOrdem=t=>String(t||'').trim().replace(/^\d{1,3}(?:\.\d{1,2})?\s+-\s+(?:\d{1,2}\s+-\s+)?(?=\S)/,'').trim();
/* «199_43A_43B» → «199-43A, 199-43B» */
const pjDescomprime=(t,sep)=>String(t||'').replace(/(?<![0-9])(\d{3})_(\d{2}[A-Z]?(?:_\d{2}[A-Z]?)+)(?![0-9])/gi,(x,k,r)=>r.split('_').map(z=>k+'-'+z).join(sep));
function pjCodRev(nome){
  const b=String(nome||'').replace(/\.[^.]+$/,'');
  let m=/([A-Z0-9]+(?:[-.][A-Z0-9]+){3,})-(\d{2})(?![\d])/i.exec(b); if(m)return {cod:m[1].toUpperCase(),rev:m[2]};
  m=/\b(PREP[-_ ]?\d+)\b/i.exec(b); if(m){ const r=/\brev\.?\s*([A-Z0-9]{1,3})\b/i.exec(b)||/\s([A-Z])$/.exec(b); return {cod:m[1].toUpperCase().replace(/[_ ]/,'-'),rev:r?r[1].toUpperCase():''} }
  m=/^(.*?)[\s_-]*rev\.?\s*([A-Z0-9]{1,3})$/i.exec(b); if(m)return {cod:pjSemOrdem(m[1]).toUpperCase(),rev:m[2].toUpperCase()};
  m=/^(.*?)[\s_-]+V\s*(\d{1,3})$/i.exec(b); if(m)return {cod:pjSemOrdem(m[1]).replace(/[\s_-]+$/,'').toUpperCase(),rev:m[2]};
  return {cod:'',rev:''} }
function pjPostesDoNome(nome){ const P='\\d{3,4}-\\d{2}[A-Z]?(?:\\/\\d{2}[A-Z]?)*', out=[]; let t=String(nome||'');
  t=pjDescomprime(pjSemOrdem(t.replace(/\.[^.]+$/,'')),', ');
  t=t.replace(new RegExp('(?<![0-9])('+P+')\\s*(?:\\ba\\b|até|-|–)\\s*('+P+')(?![0-9])','gi'),(x,a,b)=>{ out.push(a+' a '+b); return ' ' });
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
const pjChaveV=d=>d.cod?d.esp+'|'+d.tipo+'|'+(d.tipo==='proj'&&/^[A-Z0-9]+(?:[-.][A-Z0-9]+){3,}$/.test(d.cod)?'':pjDir(d)+'|')+d.cod:'';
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
async function pjVarre(h){ const out=[];
  async function anda(d,rel){ for await (const [n,e] of d.entries()){ if(PJ_SALTA.test(n))continue;
      if(e.kind==='directory')await anda(e,rel?rel+'/'+n:n);
      else if(/\.(pdf|dwg|xlsx)$/i.test(n)&&!/^~\$/.test(n)){ const f=await e.getFile(); out.push({rel,nome:n,fh:e,tam:f.size,mt:f.lastModified,ext:n.split('.').pop().toLowerCase()}) } } }
  await anda(h,''); return out }
async function pjEscreve(h,rel,nome,blob){ let d=h; for(const p of String(rel||'').split('/').filter(Boolean))d=await d.getDirectoryHandle(p,{create:true});
  const fh=await d.getFileHandle(nome,{create:true}), w=await fh.createWritable(); await w.write(blob); await w.close(); return (await fh.getFile()).lastModified }

/* ---------- ficheiros na app ---------- */
async function pjSube(f,path){ const r=await sb.storage.from('documentos').upload(path,f,{upsert:true,contentType:/\.dwg$/i.test(path)?'application/acad':/\.xlsx$/i.test(path)?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':(f.type||'application/pdf')}); if(r.error)throw r.error }
/* DWG: guarda-se ao lado do PDF com o mesmo nome (para descarregar no telemóvel); sem PDF, o DWG fica como documento só para descarregar */
const pjBase=n=>String(n||'').replace(/\.(pdf|dwg|xlsx)$/i,'').toLowerCase();
const pjSoDwg=d=>/\.dwg$/i.test(d.nome||''), pjEhXls=d=>/\.xlsx$/i.test(d.nome||''), pjSemPdf=d=>!/\.pdf$/i.test(d.nome||'');
async function pjDescarrega(path,nome){ try{ const u=await sb.storage.from('documentos').createSignedUrl(path,900,{download:nome}); if(u.error)throw u.error; const a=document.createElement('a'); a.href=u.data.signedUrl; a.download=nome; document.body.appendChild(a); a.click(); a.remove() }catch(e){ aviso(erroTxt(e),true) } }
async function pjBlob(path){ const r=await sb.storage.from('documentos').download(path); if(r.error)throw r.error; return r.data }

/* ---------- ecrã ---------- */
async function pjVista(){
  const o=S.obra; PJ.obra=o; titulo('Projeto',o.centro_custo); $('#hSub').textContent=o.nome;
  const t={pecas_projeto:'des',caderno:'des',pecas_escritas:'esc',preparacao:'prep',documentos:'outros',desenhos:'outros'}[DOCCAT]; if(t)PJ.tipo=t; if(DOCCAT==='caderno'){ PJ.cat=PJ_CAD; DOCCAT='pecas_projeto' }
  const pg=$('#pg'); pg.innerHTML='<div class="vz vz2 vzQ fo pjFixo"><div id="mod" style="flex:1;min-height:0;display:flex;flex-direction:column"><div id="pjBox" style="flex:1;min-height:0;display:flex;flex-direction:column">'+(window.Mov?Mov.skel(4):'')+'</div></div></div>';
  if(PJ.tipo==='outros'){ if(!['documentos','desenhos'].includes(DOCCAT))DOCCAT='documentos'; $('#pjBox').outerHTML='<div id="pjTop"></div><div id="docs"></div>'; pjTopo(); docsObra(o); return }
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
  el.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; PJ.cat=''; PJ.poste=''; DOCCAT={des:'pecas_projeto',esc:'pecas_escritas',prep:'preparacao',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); pjVista() }) }
async function pjPinta(){
  const box=$('#pjBox'); if(!box)return; const ix=pjIdxV(), ger=gestor(), esp=PJ.esp, tipo=PJ.tipo;
  const eSub=pjSubst(ix.docs), todosT=ix.docs.filter(d=>d.esp===esp&&pjAba(d)===tipo);
  const catDe=d=>pjCatDe(d)[0]||'', cats=[...new Set(todosT.filter(d=>!eSub(d)).map(catDe))].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  if(PJ.cat&&!cats.includes(PJ.cat))PJ.cat=cats.find(c=>semAc(c)===semAc(PJ.cat))||'';
  const porP=d=>d.tipo==='cad'||(d.tipo==='prep'&&!!(d.postesL||[]).length), temCad=todosT.some(porP), soCad=tipo==='des'&&pjEhCad(PJ.cat);
  const q=semAc(PJ.q), fp=temCad&&(soCad||!PJ.cat)?pjNorm(PJ.poste):'';
  const vis=todosT.filter(d=>!eSub(d)&&(!PJ.cat||catDe(d)===PJ.cat)&&(!q||semAc(d.nome+' '+(d.rel||'')+' '+(d.cod||'')+' '+(d.postes||'')).includes(q))
    &&(!fp||(porP(d)&&(pjGeral(d)||(d.postesL||[]).some(p=>{const n=pjNorm(p);return n===fp||n.split('/')[0]===fp||n.startsWith(fp)})))));
  const colP=vis.some(porP);
  const temH=!!(PJ.h.raiz||await cGet(pjHKey())), h=temH?await pjRaiz(false):null;
  const nT=t=>ix.docs.filter(d=>d.esp===esp&&pjAba(d)===t&&!eSub(d)).length;
  const tab=(k,n,s)=>'<button data-pjt="'+k+'" title="'+esc(s)+'" style="font:inherit;font-size:14.5px;padding:10px 14px;border:0;border-bottom:3px solid '+(tipo===k?'#F9D115':'transparent')+';background:transparent;color:var(--ink);cursor:pointer;'+(tipo===k?'font-weight:600':'')+'">'+n+' <span class="mono hint" style="font-size:12px">'+(k==='outros'?'':nT(k))+'</span></button>';
  const pill=on=>'font:inherit;font-size:13px;min-height:34px;padding:0 12px;border-radius:999px;cursor:pointer;'+(on?'background:var(--ink);color:var(--sheet);border:1px solid var(--ink);font-weight:600':'background:var(--sheet);color:var(--ink);border:1px solid var(--rule)');
  const quando=d=>{ const t=d.mt||Date.parse(d.em||'')||0; if(!t)return ''; const dd=Math.floor((Date.now()-t)/864e5); return dd<=0?'hoje':dd===1?'ontem':dd<30?'há '+dd+' dias':new Date(t).toLocaleDateString('pt-PT') };
  let html='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><span class="hint" style="margin-right:4px">Especialidade</span>'+ix.esps.map(e=>'<button data-pje="'+esc(e.k)+'" style="'+pill(e.k===esp)+'">'+esc(e.n)+' <span style="opacity:.6;font-family:var(--mono);font-size:11.5px">'+ix.docs.filter(d=>d.esp===e.k&&!eSub(d)).length+'</span></button>').join('')+'</div>'
    +'<div class="pjTabs" style="display:flex;gap:4px;border-bottom:1px solid var(--rule);margin-bottom:12px;flex-wrap:wrap">'+PJ_TIPOS.map(t=>tab(t[0],t[1],t[2])).join('')+tab('outros','Outros documentos','ficheiros soltos, como antes')+'</div>';
  /* a pasta da produção */
  if(ger)html+='<div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;margin-bottom:12px"><span style="width:34px;height:34px;border-radius:8px;background:#DCE7FB;color:#1E3F7A;display:grid;place-items:center;font-weight:700">☁</span>'
    +'<div style="flex:1;min-width:260px">'+(h?'<b>Ligado a «'+esc(h.name)+'»</b> <span class="hint">neste computador</span><div class="hint" id="pjSt" style="font-size:12.5px">'+esc(PJ.estado||'A app lê as pastas «00.APP SOMAFEL» de cada especialidade sempre que abres o Projeto.')+'</div>'
      :temH?'<b>Pasta da produção</b><div class="hint" style="font-size:12.5px">O navegador pede de novo autorização para ler a pasta. Carrega em «Ler a pasta».</div>'
      :'<b>Pasta da produção no OneDrive</b><div class="hint" style="font-size:12.5px">Liga uma vez, neste computador, a pasta <b>09.PRODUÇÃO</b> desta obra. A app lê sozinha «<i>especialidade</i> › 00.PD ATUALIZADAS › 00.APP SOMAFEL»: dentro, «Peças Desenhadas» (uma subpasta por categoria), «Peças Escritas» e «Preparações»; as versões vão com _rev1, _rev2…</div>')+'</div>'
    +(h?'<button id="pjLer">Ler agora</button><button class="sm" id="pjLig">Mudar a pasta</button>':temH?'<button class="pri" id="pjLer">Ler a pasta</button><button class="sm" id="pjLig">Mudar</button>':'<button class="pri" id="pjLig">Ligar a pasta…</button>')+'</div>';
  if(cats.length>1||(cats.length&&tipo==='des'))html+='<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><span class="hint" style="margin-right:4px">Categoria</span><button data-pjc="" style="'+pill(!PJ.cat)+'">Todas</button>'
    +cats.map(c=>'<button data-pjc="'+esc(c)+'" style="'+pill(PJ.cat===c)+'">'+esc(c)+' <span style="opacity:.6;font-family:var(--mono);font-size:11.5px">'+todosT.filter(d=>!eSub(d)&&catDe(d)===c).length+'</span></button>').join('')+'</div>';
  html+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><input type="search" id="pjQ" placeholder="Procurar por nome, código ou categoria…" value="'+esc(PJ.q)+'" style="flex:1 1 240px;max-width:420px">'
    +(temCad&&(soCad||!PJ.cat)?'<span class="hint">Poste</span><input id="pjP" value="'+esc(PJ.poste)+'" placeholder="ex.: 198-21" style="width:120px">':'')
    +'<span style="flex:1"></span>'+(ger?'<button class="pri" id="pjUp">+ Carregar PDF…</button>':'')+((soCad||tipo==='prep')&&esp==='cat'?'<button id="pjCons">Abrir o Dimensionamento CAT</button>':'')+'</div>';
  if(soCad)html+='<p class="hint" style="margin:0 0 10px">Uma folha por estrutura, com os postes no nome (ex.: «004 - 198-19B_198-19C_rev2»).</p>';
  /* lista por categoria (subpasta) */
  /* grupo = categoria e subpastas; no projeto, as pastas com o código do desenho (uma por revisão) não contam */
  const gDe=d=>pjCatDe(d).join(' › ');
  const grupos=[...new Set(vis.map(gDe))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  const nomeG=g=>g;
  const tituloD=pjTitulo;
  /* novo / revisão nova: chegou nos últimos 3 dias */
  const recente=d=>{ const t=Date.parse(d.em||'')||0; return t&&Date.now()-t<3*864e5 };
  const etq=(d,V)=>recente(d)?(V.length>1?'<span style="font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:var(--tbG,#FFF1BF);color:var(--tbGt,#5C4A00);margin-left:6px">rev. nova</span>':'<span style="font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:#DCE7FB;color:#1E3F7A;margin-left:6px">novo</span>'):'';
  if(!vis.some(d=>d.id===PJ.sel)){ PJ.sel=vis[0]?vis[0].id:null; PJ.ver=null }
  const lista=vis.length?'<div class="card pjLista" style="padding:0;overflow:auto;flex:1;min-height:0"><table class="ctab"><thead><tr><th>Desenho</th>'+(colP?'<th style="width:170px">Postes</th>':'')+'<th style="width:60px">Rev.</th><th style="width:110px">Atualizado</th><th style="width:120px">Histórico</th></tr></thead><tbody>'
    +grupos.map(g=>(grupos.length>1||g?'<tr><td colspan="'+(colP?5:4)+'" style="background:var(--tbG,#FFF1BF);color:var(--tbGt,#5C4A00);font-size:12.5px;font-weight:600">📁 '+esc(nomeG(g)||'(sem categoria)')+'</td></tr>':'')
      +vis.filter(d=>gDe(d)===g).sort((a,b)=>a.nome.localeCompare(b.nome,'pt',{numeric:true})).map(d=>{ const V=pjVersoes(ix.docs,d), on=d.id===PJ.sel;
        return '<tr data-pjs="'+esc(d.id)+'" style="cursor:pointer'+(on?';background:#DCE7FB33;box-shadow:inset 3px 0 0 #F9D115':'')+'"><td style="padding-left:22px"><b>'+esc(tituloD(d)||d.nome)+'</b>'+etq(d,V)+(pjEhXls(d)?'<span style="font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:#E3F4EA;color:#17663A;margin-left:6px">Excel · editável</span>':'')+(d.dwg||pjSoDwg(d)?'<span style="font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:#EDE7F6;color:#4A2C8A;margin-left:6px">'+(pjSoDwg(d)?'só DWG':'+ DWG')+'</span>':'')+'<div class="hint mono" style="font-size:11.5px">'+esc(d.nome)+(d.pasta===false?' · por gravar na pasta':'')+'</div></td>'
          +(colP?'<td>'+(!porP(d)?'<span class="hint">—</span>':pjGeral(d)?'<span class="hint">toda a obra</span>':esc(d.postes))+'</td>':'')+'<td class="mono"><b>'+esc(d.rev||'—')+'</b></td><td class="hint">'+esc(quando(d))+'</td>'
          +'<td>'+(V.length>1?'<span style="font-size:12px;padding:2px 9px;border-radius:999px;background:#DCE7FB;color:#1E3F7A;font-weight:600">'+(V.length-1)+(V.length===2?' anterior':' anteriores')+'</span>':'<span class="hint">—</span>')+'</td></tr>' }).join('')).join('')+'</tbody></table></div>'
    :'<div class="card" style="flex:none"><p class="hint" style="margin:0">'+(todosT.length?'Nada com esse filtro.':'Ainda não há documentos aqui. Põe os PDF na pasta «00.APP SOMAFEL\\'+PJ_RAIZ[tipo]+(tipo==='des'?'\\<i>categoria</i>':'')+'» desta especialidade.')+'</p></div>';
  /* a pasta, tal como está no OneDrive */
  const espO=ix.esps.find(e=>e.k===esp)||{}, espN=espO.pasta||(espO.n||'').toUpperCase(), raizes=[...new Set(ix.docs.filter(d=>d.esp===esp).map(d=>String(d.rel||'').split('/')[0]).filter(Boolean).concat(Object.values(PJ_RAIZ)))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true})),
    subDe=r=>[...new Set(ix.docs.filter(d=>d.esp===esp&&String(d.rel||'').split('/')[0]===r).map(d=>String(d.rel||'').split('/')[1]).filter(x=>x&&!/^[A-Z0-9]+(?:[-.][A-Z0-9]+){3,}$/i.test(x)))].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  const arv='<details class="card" style="padding:10px 16px;flex:none"'+(PJ.arvAberta?' open':'')+' id="pjArv"><summary style="cursor:pointer"><b style="font-size:14px">No OneDrive</b> <span class="hint" style="font-size:12.5px">— o que pões aqui aparece na app</span></summary><div class="mono" style="font-size:12.5px;line-height:1.75;margin-top:6px;max-height:30vh;overflow:auto">'
    +'<div>09.PRODUÇÃO\\'+esc(espN)+'\\00.PD ATUALIZADAS\\</div><div style="padding-left:18px;font-weight:600">└ 00.APP SOMAFEL\\ <span class="hint" style="font-weight:400;font-family:inherit">← espelho da app</span></div>'
    +raizes.map(r=>{ const ehR=Object.values(PJ_RAIZ).includes(r), sub=r===PJ_RAIZ.des?subDe(r):[];
      return '<div style="padding-left:36px">├ '+esc(r)+'\\ <span class="hint" style="font-family:var(--sans,inherit);font-size:12px">'+(r===PJ_RAIZ.des?'uma subpasta por categoria':r===PJ_RAIZ.esc?'memórias, mapas…':r===PJ_RAIZ.prep?'pormenores nossos':'pasta antiga · passar para «'+PJ_RAIZ.des+'»')+'</span></div>'
        +sub.map(c=>'<div style="padding-left:54px">├ '+esc(c)+'\\ <span class="hint" style="font-family:var(--sans,inherit);font-size:12px">'+(pjEhCad(c)?'por postes':'')+'</span></div>').join('') }).join('')+'</div></details>';
  html+='<div class="pjCorpo" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(440px,40%);gap:14px;flex:1;min-height:0"><div style="display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0">'+lista+arv+'</div><aside id="pjSel" class="card" style="padding:16px;display:flex;flex-direction:column;gap:10px;min-height:0;overflow:auto"></aside></div>';
  box.innerHTML=html; pjLiga2() }
function pjLiga2(){
  const box=$('#pjBox'), ix=PJ.idx;
  box.querySelectorAll('[data-pje]').forEach(b=>b.onclick=()=>{ PJ.esp=b.dataset.pje; PJ.cat=''; pjPinta() });
  const av=$('#pjArv'); if(av)av.ontoggle=()=>{ PJ.arvAberta=av.open };
  box.querySelectorAll('[data-pjc]').forEach(b=>b.onclick=()=>{ PJ.cat=b.dataset.pjc; if(!pjEhCad(PJ.cat))PJ.poste=''; pjPinta() });
  box.querySelectorAll('[data-pjt]').forEach(b=>b.onclick=()=>{ PJ.tipo=b.dataset.pjt; PJ.cat=''; PJ.poste=''; DOCCAT={des:'pecas_projeto',esc:'pecas_escritas',prep:'preparacao',outros:'documentos'}[PJ.tipo]; pjAvisaCasca(); if(PJ.tipo==='outros')pjVista(); else pjPinta() });
  const qi=$('#pjQ'); if(qi)qi.oninput=()=>{ PJ.q=qi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const pi=$('#pjP'); if(pi)pi.oninput=()=>{ PJ.poste=pi.value; clearTimeout(PJ.t); PJ.t=setTimeout(()=>{ pjPinta().then(()=>{ const n=$('#pjP'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } }) },250) };
  const lg=$('#pjLig'); if(lg)lg.onclick=async()=>{ const h=await pjLigaRaiz(); if(h){ await pjPinta(); pjLeitura(h) } };
  const le=$('#pjLer'); if(le)le.onclick=async()=>{ const h=await pjRaiz(true); if(!h){ aviso('Sem autorização para ler a pasta.',true); return } await pjPinta(); pjLeitura(h) };
  const up=$('#pjUp'); if(up)up.onclick=()=>pjCarrega();
  const ce=$('#pjCons'); if(ce)ce.onclick=()=>vai('cons',PJ.obra.id);
  box.querySelectorAll('[data-pjs]').forEach(tr=>tr.onclick=()=>{ PJ.sel=tr.dataset.pjs; PJ.ver=null; box.querySelectorAll('[data-pjs]').forEach(x=>{ const on=x===tr; x.style.background=on?'#DCE7FB33':''; x.style.boxShadow=on?'inset 3px 0 0 #F9D115':'' }); pjPainel() });
  pjPainel();
}
/* painel do desenho escolhido: o PDF à vista e o histórico de versões */
async function pjPainel(){
  const el=$('#pjSel'); if(!el)return; const ix=pjIdxV(), d=ix.docs.find(x=>x.id===PJ.sel);
  if(!d){ el.innerHTML='<p class="hint" style="margin:0">Escolhe um desenho na lista.</p>'; return }
  const V=pjVersoes(ix.docs,d), v=V.find(x=>x.id===PJ.ver)||V[0], antiga=v!==V[0], ger=gestor();
  const dt=x=>{ const t=x.mt||Date.parse(x.em||'')||0; return t?new Date(t).toLocaleString('pt-PT',{dateStyle:'short',timeStyle:'short'}):'' };
  const espO=ix.esps.find(e=>e.k===d.esp)||{}, espN=espO.pasta||(espO.n||'').toUpperCase();
  el.innerHTML='<div class="hint" style="font-size:12px">'+esc(String(v.rel||'').split('/').join(' › ')||espN)+'</div>'
    +'<b style="font-size:17px;line-height:1.3;margin-top:-4px">'+esc(pjTitulo(d)||d.nome)+'</b>'
    +(antiga?'<div style="background:#FDEDE4;color:#9A3412;border-radius:8px;padding:8px 12px;font-size:13px;display:flex;gap:8px;align-items:center">⚠ <span style="flex:1">Estás a ver a <b>rev. '+esc(v.rev||'—')+'</b>, que já não é a atual (rev. '+esc(V[0].rev||'—')+').</span><button class="sm" id="pjVA">Ver a atual</button></div>':'')
    +(pjEhXls(v)?'<div style="display:flex;flex-direction:column;gap:6px"><div id="pjXt" style="display:flex;gap:4px;flex-wrap:wrap"></div><div id="pjXls" style="overflow:auto;max-height:max(320px,calc(100vh - 470px));border:1px solid var(--rule);border-radius:8px;background:var(--sheet)"><p class="hint" style="padding:12px;margin:0">A abrir o Excel…</p></div><div class="hint" style="font-size:12px">Versão editável: edita no OneDrive; a app mostra sempre a última gravada.</div></div>':pjSoDwg(v)?'<div style="background:var(--soft);border-radius:8px;padding:28px 16px;text-align:center"><b style="font-size:15px">Só há o DWG</b><p class="hint" style="margin:6px 0 12px">Ainda não há PDF deste desenho, por isso não se vê aqui. Descarrega e abre num visualizador de DWG (no telemóvel, por exemplo o DWG FastView ou o AutoCAD).</p><button class="pri" id="pjDw2">Descarregar DWG</button></div>':'<div style="background:#6b7280;border-radius:8px;padding:8px"><iframe id="pjPdf" title="'+esc(v.nome)+'" style="width:100%;height:max(320px,calc(100vh - 470px));border:0;border-radius:2px;background:#fff"></iframe></div>')
    +'<div style="display:flex;gap:6px;flex-wrap:wrap">'+(pjSemPdf(v)?(pjEhXls(v)?'<button class="pri" id="pjDw2">Descarregar Excel</button>':''):'<button id="pjGr">Abrir em grande</button>')+(v.dwg?'<button id="pjDw">Descarregar DWG</button>':'')+(ger&&(d.tipo==='cad'||d.tipo==='prep')?'<button id="pjEd">Postes…</button>':'')+(ger?'<span style="flex:1"></span><button class="sm" id="pjApV" title="Sai da app; na pasta vai para _A APAGAR">Apagar esta versão</button>'+(V.length>1?'<button class="sm" id="pjApT" title="Todas as versões">Apagar o desenho</button>':''):'')+'</div>'
    +'<div class="hint" style="font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;margin-top:4px">Histórico de versões</div>'
    +'<div style="border:1px solid var(--rule);border-radius:10px;overflow:hidden">'+V.map((x,k)=>'<button data-pjv="'+esc(x.id)+'" style="font:inherit;color:inherit;display:flex;gap:10px;align-items:center;width:100%;padding:9px 12px;border:0;'+(k?'border-top:1px solid var(--rule);':'')+'cursor:pointer;text-align:left;background:'+(x===v?'#DCE7FB33':'transparent')+'"><span style="width:10px;height:10px;border-radius:50%;flex:none;'+(k?'border:2px solid var(--muted,#9aa3ad)':'background:#17663A')+'"></span><span style="flex:1;min-width:0"><b class="mono">rev. '+esc(x.rev||'—')+'</b>'+(k?'':' <span style="font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:#E3F4EA;color:#17663A">atual</span>')+'<span class="mono hint" style="display:block;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(x.nome)+'</span></span><span class="hint" style="font-size:12.5px;white-space:nowrap">'+esc(dt(x))+'</span></button>').join('')+'</div>'
    +'<div class="hint" style="font-size:11.5px;letter-spacing:.06em;text-transform:uppercase">Na pasta</div><div class="mono" style="font-size:12px;background:var(--soft);border-radius:6px;padding:8px 10px;word-break:break-all">09.PRODUÇÃO\\'+esc(espN)+'\\00.PD ATUALIZADAS\\00.APP SOMAFEL\\'+esc(String(v.rel||'').split('/').join('\\'))+'\\'+esc(v.nome)+'</div>';
  el.querySelectorAll('[data-pjv]').forEach(b=>b.onclick=()=>{ PJ.ver=b.dataset.pjv; pjPainel() });
  const va=$('#pjVA'); if(va)va.onclick=()=>{ PJ.ver=null; pjPainel() };
  const gr=$('#pjGr'); if(gr)gr.onclick=()=>abreBib(v.path,v.nome);
  const dw=$('#pjDw'); if(dw)dw.onclick=()=>pjDescarrega(v.dwg.path,v.dwg.nome);
  const dw2=$('#pjDw2'); if(dw2)dw2.onclick=()=>pjDescarrega(v.path,v.nome);
  const ed=$('#pjEd'); if(ed)ed.onclick=()=>pjEdita(d);
  const av=$('#pjApV'); if(av)av.onclick=()=>pjApaga([v],'a rev. '+(v.rev||'—')+' de «'+(pjTitulo(d)||d.nome)+'»');
  const at=$('#pjApT'); if(at)at.onclick=()=>pjApaga(V,'«'+(pjTitulo(d)||d.nome)+'» com as '+V.length+' versões');
  if(pjEhXls(v)){ try{ await (window.carregaXlsx?carregaXlsx():Promise.resolve()); const b=await pjBlob(v.path); if(PJ.sel!==d.id)return; const wb=XLSX.read(await b.arrayBuffer(),{type:'array'}); PJ.xlsF=PJ.xlsF&&wb.SheetNames.includes(PJ.xlsF)?PJ.xlsF:wb.SheetNames[0];
      const pinta=()=>{ const t=$('#pjXt'), x=$('#pjXls'); if(!t||!x)return; t.innerHTML=wb.SheetNames.map(n=>'<button class="sm'+(n===PJ.xlsF?' pri':'')+'" data-pjf="'+esc(n)+'">'+esc(n)+'</button>').join('');
        const ws=wb.Sheets[PJ.xlsF], A=ws?XLSX.utils.sheet_to_json(ws,{header:1,raw:false,blankrows:false}):[], L=A.filter(r=>r.some(c=>String(c==null?'':c).trim())).slice(0,400), nc=Math.min(40,Math.max(0,...L.map(r=>r.length)));
        x.innerHTML=L.length?'<table class="ctab" style="font-size:12px"><tbody>'+L.map(r=>'<tr>'+Array.from({length:nc},(_,i)=>'<td style="white-space:nowrap">'+esc(r[i]==null?'':r[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p class="hint" style="padding:12px;margin:0">Folha vazia.</p>';
        t.querySelectorAll('[data-pjf]').forEach(bb=>bb.onclick=()=>{ PJ.xlsF=bb.dataset.pjf; pinta() }) };
      pinta() }catch(e){ const x=$('#pjXls'); if(x)x.innerHTML='<p class="hint" style="padding:12px;margin:0">Não consegui abrir o Excel aqui: '+esc(erroTxt(e))+'. Usa «Descarregar Excel».</p>' } return }
  if(pjSoDwg(v))return;
  try{ const u=await sb.storage.from('documentos').createSignedUrl(v.path,900); const f=$('#pjPdf'); if(f&&!u.error&&PJ.sel===d.id)f.src=u.data.signedUrl+'#view=FitH&toolbar=0' }catch(e){} }

/* ---------- apagar: sai da app e, na pasta, vai para 00.APP SOMAFEL\_A APAGAR (no OneDrive nada se apaga) ---------- */
const PJ_LIXO='_A APAGAR';
async function pjParaLixo(h,rel,nome){ let d=h; try{ for(const p of String(rel||'').split('/').filter(Boolean))d=await d.getDirectoryHandle(p) }catch(e){ return false }
  let fh; try{ fh=await d.getFileHandle(nome) }catch(e){ return false }
  const f=await fh.getFile(); await pjEscreve(h,PJ_LIXO+(rel?'/'+rel:''),nome,f); await d.removeEntry(nome); return true }
async function pjApaga(L,txt){
  const h=await pjRaiz(false);
  if(!await confirmar('Apagar '+txt+'?\n\nSai da app. Na pasta do OneDrive '+(L.length===1?'o ficheiro passa':'os ficheiros passam')+' para «00.APP SOMAFEL\\'+PJ_LIXO+'» — lá não se apaga nada.'+(h?'':'\n\nEste computador não tem a pasta ligada: a mudança na pasta faz-se na próxima leitura, num computador com a pasta ligada.'),'Apagar'))return;
  const pend=[], falhas=[];
  for(const d of L){ let feito=false;
    if(h){ try{ const e=await pjDirEsp(d.esp,false); if(e){ await pjParaLixo(e,d.rel,d.nome); if(d.dwg)try{ await pjParaLixo(e,d.rel,d.dwg.nome) }catch(x){} feito=true } }catch(er){ console.warn('apagar na pasta',d.nome,er) } }
    if(!feito&&d.pasta!==false){ pend.push({esp:d.esp,rel:d.rel||'',nome:d.nome}); if(d.dwg)pend.push({esp:d.esp,rel:d.rel||'',nome:d.dwg.nome}) } }
  const ids=new Set(L.map(d=>d.id));
  try{ await pjMuda(ix=>{ ix.docs=ix.docs.filter(d=>!ids.has(d.id)); ix.apagar=(ix.apagar||[]).concat(pend) }) }catch(e){ aviso(erroTxt(e),true); return }
  try{ await sb.storage.from('documentos').remove(L.map(d=>d.path).concat(L.filter(d=>d.dwg).map(d=>d.dwg.path)).filter(p=>/\/projeto\/f\//.test(p||''))) }catch(e){}
  PJ.ver=null; if(ids.has(PJ.sel))PJ.sel=null;
  aviso(L.length===1?'Versão apagada.':L.length+' versões apagadas.'); pjPinta() }

/* ---------- carregar (pela app) e editar o caderno ---------- */
function pjCats(){ return [...new Set(PJ.idx.docs.filter(d=>d.esp===PJ.esp&&pjAba(d)===PJ.tipo).map(d=>pjCatDe(d)[0]).filter(Boolean))].sort() }
async function pjDirEsp(esp,pede){ const h=await pjRaiz(pede); if(!h)return null; const E=await pjEspsDaPasta(h); const e=E.find(x=>x.k===esp); return e?e.h:null }
function pjCarrega(){
  const i=document.createElement('input'); i.type='file'; i.multiple=true; i.accept='.pdf,application/pdf';
  i.onchange=()=>{ const fs=[...i.files].filter(f=>/\.pdf$/i.test(f.name)); if(!fs.length){ aviso('Escolhe ficheiros PDF.',true); return }
    const des=PJ.tipo==='des', raiz=PJ_RAIZ[PJ.tipo], w=janela('Carregar '+fs.length+' PDF · '+(PJ.idx.esps.find(e=>e.k===PJ.esp)||{}).n+' · '+PJ_TIPOS.find(t=>t[0]===PJ.tipo)[1],true);
    w.corpo.innerHTML='<label>'+(des?'Categoria':'Subpasta dentro de «'+raiz+'»')+'<input id="pjR" list="pjRl" value="'+esc(des?PJ.cat:'')+'" placeholder="'+(des?'ex.: Esquema Elétrico, Caderno de Montagem…':'(opcional)')+'"><datalist id="pjRl">'+pjCats().map(r=>'<option value="'+esc(r)+'">').join('')+'</datalist></label>'
      +'<ul class="hint" style="margin:8px 0">'+fs.map(f=>'<li>'+esc(f.name)+' · '+tamTxt(f.size)+'</li>').join('')+'</ul>'
      +'<p class="hint">Para uma versão nova, usa o mesmo nome com _rev a seguir (ex.: «Planta_rev3.pdf»). Também fica gravado na pasta «00.APP SOMAFEL» desta especialidade.</p><div class="bt"><button class="n">Cancelar</button><button class="pri" id="pjOk">Carregar</button></div>';
    w.corpo.querySelector('.n').onclick=w.fecha;
    w.corpo.querySelector('#pjOk').onclick=async()=>{ const bt=w.corpo.querySelector('#pjOk'); let r=w.corpo.querySelector('#pjR').value.trim().replace(/\\/g,'/').replace(/^\/+|\/+$/g,'');
      if(des&&!r){ aviso('Escreve a categoria.',true); return } r=raiz+(r?'/'+r:''); const tp=pjTipoRel(r); bt.disabled=true;
      const h=await pjDirEsp(PJ.esp,true), novos=[];
      try{ for(let k=0;k<fs.length;k++){ const f=fs[k], id=pjId(), path=PJ.obra.id+'/projeto/f/'+id+'.pdf'; bt.textContent='A carregar '+(k+1)+'/'+fs.length+'…';
          await pjSube(f,path); const cr=pjCodRev(f.name);
          const pp=tp==='cad'?pjPostesDoNome(f.name):'', d={id,esp:PJ.esp,tipo:tp,path,nome:f.name,rel:r,postes:pp,postesL:pjExpande(pp,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:f.size,em:new Date().toISOString(),por:S.eu&&S.eu.nome||'',origem:'app',pasta:false};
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
    const DW=new Map();
    for(const e of E){ const T=await pjVarre(e.h), temPdf=new Set(T.filter(f=>f.ext==='pdf').map(f=>f.rel.toLowerCase()+'/'+pjBase(f.nome)));
      for(const f of T){ Object.assign(f,{esp:e.k,tipo:pjTipoRel(f.rel),eh:e.h});
        if(f.ext==='dwg'&&temPdf.has(f.rel.toLowerCase()+'/'+pjBase(f.nome)))DW.set(e.k+'|'+f.rel.toLowerCase()+'/'+pjBase(f.nome),f); else F.push(f) } }
    const ix0=await pjLe(oid), K=(esp,rel,n)=>esp+'|'+String(rel||'').toLowerCase()+'/'+String(n).toLowerCase();
    if(ix0.apagar.length){ diz('A passar para '+PJ_LIXO+'…'); const feitos=new Set();
      for(const a of ix0.apagar){ const e=E.find(x=>x.k===a.esp); if(!e)continue; try{ await pjParaLixo(e.h,a.rel,a.nome); feitos.add(K(a.esp,a.rel,a.nome)) }catch(er){} }
      if(feitos.size){ await pjMuda(x=>{ x.apagar=(x.apagar||[]).filter(a=>!feitos.has(K(a.esp,a.rel,a.nome))) }); for(let i=F.length-1;i>=0;i--)if(feitos.has(K(F[i].esp,F[i].rel,F[i].nome)))F.splice(i,1) } }
    const ix=await pjLe(oid), lixo=new Set(ix.apagar.map(a=>K(a.esp,a.rel,a.nome)));
    for(let i=F.length-1;i>=0;i--)if(lixo.has(K(F[i].esp,F[i].rel,F[i].nome)))F.splice(i,1);
    const porK=new Map(ix.docs.map(d=>[K(d.esp,d.rel,d.nome),d])), naPasta=new Set(F.map(f=>K(f.esp,f.rel,f.nome)));
    const novos=[], muda={}, tira=new Set(); let n=0, falhas=0;
    const traz=F.filter(f=>{ const d=porK.get(K(f.esp,f.rel,f.nome)); return !d||(d.pasta&&d.mt&&f.mt>d.mt+2000&&!(d.origem==='gerada'&&!d.pasta)) });
    for(const f of F){ const d=porK.get(K(f.esp,f.rel,f.nome));
      try{
        if(!d){ n++; diz('A trazer da pasta '+n+' de '+traz.length+'…'); const fl=await f.fh.getFile(), id=pjId(), path=oid+'/projeto/f/'+id+'.'+f.ext, cr=pjCodRev(fl.name), cad=f.tipo==='cad', p=cad?pjPostesDoNome(fl.name):'';
          await pjSube(fl,path); novos.push({id,esp:f.esp,tipo:f.tipo,path,nome:fl.name,rel:f.rel,postes:p,postesL:pjExpande(p,PJ.ordem),cod:cr.cod,rev:cr.rev,tam:fl.size,mt:fl.lastModified,em:new Date().toISOString(),origem:'pasta',pasta:true}) }
        else if((d.origem==='gerada'&&!d.pasta)||d.reescrever){ const b=await pjBlob(d.path), mt=await pjEscreve(f.eh,f.rel,f.nome,b); muda[d.id]={mt,pasta:true,reescrever:false} }
        else if(!d.pasta||!d.mt){ muda[d.id]={mt:f.mt,pasta:true,tipo:f.tipo} }
        else if(f.mt>d.mt+2000){ n++; diz('A atualizar '+n+' de '+traz.length+'…'); const fl=await f.fh.getFile(), path=/\/projeto\/f\//.test(d.path)?d.path:oid+'/projeto/f/'+d.id+'.'+f.ext; await pjSube(fl,path); muda[d.id]={path,tam:fl.size,mt:fl.lastModified,em:new Date().toISOString(),pasta:true} }
      }catch(e){ falhas++; console.warn('ler pasta',f.nome,e) } }
    /* DWG ao lado do PDF: sobe quando é novo ou mudou; sai quando sai da pasta */
    for(const d of ix.docs.concat(novos)){ if(pjSemPdf(d))continue; const w=DW.get(d.esp+'|'+String(d.rel||'').toLowerCase()+'/'+pjBase(d.nome)), m=muda[d.id]||(muda[d.id]={});
      try{ if(w&&(!d.dwg||w.mt>(d.dwg.mt||0)+2000||w.tam!==d.dwg.tam)){ n++; diz('A trazer o DWG '+w.nome+'…'); const fl=await w.fh.getFile(), path=oid+'/projeto/f/'+d.id+'.dwg'; await pjSube(fl,path); m.dwg={path,nome:w.nome,tam:fl.size,mt:fl.lastModified} }
        else if(!w&&d.dwg){ m.dwg=null; try{ await sb.storage.from('documentos').remove([d.dwg.path]) }catch(e){} } }catch(er){ falhas++ }
      if(!Object.keys(m).length)delete muda[d.id] }
    novos.forEach(d=>{ if(muda[d.id]){ Object.assign(d,muda[d.id]); delete muda[d.id] } });
    /* o que está na app e não na pasta: o que foi feito na app vai para a pasta; o que saiu da pasta sai da app */
    for(const d of ix.docs){ if(naPasta.has(K(d.esp,d.rel,d.nome)))continue; const e=E.find(x=>x.k===d.esp);
      const daNova=d.origem==='gerada'||Object.values(PJ_RAIZ).some(r=>String(d.rel||'').split('/')[0]===r);
      if(!d.pasta&&e&&daNova){ try{ const rel=d.rel&&d.rel!==PJ_CAD?d.rel:(d.tipo==='cad'?PJ_RAIZ.des+'/'+PJ_CAD:d.rel||PJ_RAIZ.des), b=await pjBlob(d.path), mt=await pjEscreve(e.h,rel,d.nome,b); muda[d.id]={mt,pasta:true,rel,reescrever:false} }catch(er){ falhas++ } }
      else if(e&&!(daNova&&!d.pasta))tira.add(d.id) }
    const novasE=E.filter(e=>{ const x=ix.esps.find(y=>y.k===e.k); return !x||x.pasta!==e.pasta });
    if(novos.length||Object.keys(muda).length||tira.size||novasE.length)
      await pjMuda(x=>{ x.docs=x.docs.filter(d=>!tira.has(d.id)); x.docs.forEach(d=>{ if(muda[d.id])Object.assign(d,muda[d.id]) }); x.docs.push(...novos); novasE.forEach(e=>{ const y=x.esps.find(z=>z.k===e.k); if(y)y.pasta=e.pasta; else x.esps.push({k:e.k,n:e.n,pasta:e.pasta}) }); x.pastaNome=h.name });
    if(tira.size){ const fica=new Set(ix.docs.filter(d=>!tira.has(d.id)).map(d=>d.path)), P=ix.docs.filter(d=>tira.has(d.id)&&/\/projeto\/f\//.test(d.path||'')&&!fica.has(d.path)).map(d=>d.path).concat(ix.docs.filter(d=>tira.has(d.id)&&d.dwg&&d.dwg.path).map(d=>d.dwg.path));
      for(let i=0;i<P.length;i+=100){ try{ await sb.storage.from('documentos').remove(P.slice(i,i+100)) }catch(e){} } }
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
