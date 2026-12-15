/* SGR — Sistema Geral de Rubricas Ferrovia (IP).
   Os dados (SGR_Ferrovia.json) ficam na base da organização: _org/<org>/base_dados/SGR_Ferrovia.json.
   SGR.dados() carrega-os; SGR.info(codigo) dá a rubrica; SGR.abre(codigo) mostra a ficha.
   Junto dos códigos de rubrica (F-07.01.03.02 ou F.07.01.03.02) que aparecem na página,
   põe um pequeno «i» que abre a definição da IP. */
(function(){
  var D=null,P=null,IX=null,ORG=null;
  function cli(){ try{ return typeof sb!=='undefined'?sb:(window.sb||null) }catch(e){ return window.sb||null } }
  function nc(c){ return String(c||'').trim().toUpperCase().replace(/^F[-.\s]*/,'F.').replace(/\s+/g,'') }
  function es(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}) }
  async function org(){
    if(ORG)return ORG;
    try{ if(typeof S!=='undefined'&&S.eu&&S.eu.organizacao_id)return ORG=S.eu.organizacao_id }catch(e){}
    var c=cli();if(!c)return null;
    var u=await c.auth.getUser();var id=u&&u.data&&u.data.user&&u.data.user.id;if(!id)return null;
    var r=await c.from('pessoas').select('organizacao_id').eq('id',id).maybeSingle();
    return ORG=(r.data&&r.data.organizacao_id)||null }
  function caminho(o){ return '_org/'+o+'/base_dados/SGR_Ferrovia.json' }
  function dados(forca){
    if(D&&!forca)return Promise.resolve(D);
    if(P&&!forca)return P;
    P=(async function(){
      var o=await org(),c=cli();if(!o||!c){ P=null;return {vazio:true} }
      var r=await c.storage.from('documentos').download(caminho(o));
      if(r.error){ D={vazio:true};return D }
      var j=JSON.parse(await r.data.text());IX={};
      (j.r||[]).forEach(function(x,i){ IX[x[0]]=i });
      D={v:j.v,cap:j.cap||{},r:j.r||[],dic:j.dic||{}};return D })().catch(function(){ D={vazio:true};return D });
    return P }
  function info(cod){
    if(!D||D.vazio)return null;var c=nc(cod),i=IX[c];if(i==null)return null;var x=D.r[i];
    var pais=[];var ps=c.split('.');for(var k=2;k<ps.length;k++){var pc=ps.slice(0,k).join('.'),j=IX[pc];if(j!=null)pais.push([pc,D.r[j][1]])}
    var dic=D.dic[c]||null;
    if(!dic){ for(var m=ps.length-1;m>=2&&!dic;m--){var q=ps.slice(0,m).join('.');if(D.dic[q]&&q!=='F.07')dic=D.dic[q]} }
    return {c:c,d:x[1],u:x[2],g:x[3],pais:pais,dic:dic,geral:/^F\.07/.test(c)?D.dic['F.07']:null} }
  function ficha(I){
    if(!I)return '<p>Este código não está no SGR.</p>';
    var t=function(s){ return es(s).split(/\n\n+/).map(function(p){ return '<p style="margin:0 0 8px">'+p.replace(/\n/g,'<br>')+'</p>' }).join('') };
    return '<div style="font-size:12px;color:var(--muted,#777)">'+I.pais.map(function(p){return '<span style="font-family:var(--mono,monospace)">'+es(p[0])+'</span> '+es(p[1])}).join(' › ')+'</div>'
      +'<h3 style="margin:6px 0 4px"><span style="font-family:var(--mono,monospace)">'+es(I.c)+'</span> · '+es(I.d)+'</h3>'
      +'<div style="font-size:13px;margin:0 0 10px">'+(I.u?'Unidade <b>'+es(I.u)+'</b>':'Capítulo (sem unidade)')+(I.g!==''&&I.g!=null?' · prazo de garantia <b>'+es(I.g)+' anos</b>':'')+'</div>'
      +(I.dic?'<div style="border-top:1px solid var(--rule,#ddd);padding-top:8px"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#777);margin-bottom:4px">Dicionário de rubricas da IP</div>'+(I.dic[0]?'<b>'+es(I.dic[0])+'</b>':'')+'<div style="font-size:13px;line-height:1.45;margin-top:4px">'+t(I.dic[1])+'</div></div>'
        :(/^F\.07/.test(I.c)?'<p class="hint">Sem texto no dicionário para esta rubrica.</p>':'<p class="hint">O dicionário de rubricas só está carregado para a Catenária (F.07).</p>'))
      +(I.geral?'<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12.5px">Condições gerais do capítulo 7</summary><div style="font-size:12.5px;line-height:1.45;margin-top:6px">'+t(I.geral[1])+'</div></details>':'') }
  async function abre(cod){
    await dados();var I=info(cod);
    var ov=document.createElement('div');ov.className='sgrOv';
    ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(20,22,26,.45);display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML='<div style="background:var(--sheet,#fff);color:var(--ink,#222);border-radius:10px;max-width:760px;width:100%;max-height:86vh;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.3)"><div style="display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--rule,#ddd)"><b style="flex:1">SGR · Sistema Geral de Rubricas (IP)</b><button type="button" class="sgrX">Fechar</button></div><div style="overflow:auto;padding:12px 16px">'
      +(D&&D.vazio?'<p>O SGR ainda não foi carregado. O administrador carrega-o em Biblioteca › SGR.</p>':ficha(I))+'</div></div>';
    var fecha=function(){ ov.remove();document.removeEventListener('keydown',tec) },tec=function(e){ if(e.key==='Escape')fecha() };
    ov.addEventListener('click',function(e){ if(e.target===ov||e.target.closest('.sgrX'))fecha() });document.addEventListener('keydown',tec);
    document.body.appendChild(ov) }
  /* marcar códigos na página */
  var RE=/^F[-.]\d{2}(\.\d{2}){1,5}$/;
  function marca(root){
    if(!D||D.vazio)return;
    (root||document).querySelectorAll('.mono:not([data-sgr]),td.cod:not([data-sgr])').forEach(function(el){
      if([].some.call(el.children,function(c){return !/^(B|STRONG|INPUT)$/.test(c.tagName)}))return;var t=(el.textContent||'').trim();el.setAttribute('data-sgr','');
      if(!RE.test(t)||IX[nc(t)]==null||el.closest('.sgrOv,.crows,.cdet,.cat'))return;
      var b=document.createElement('span');b.className='sgrI';b.textContent='i';b.title='Ver a rubrica no SGR da IP';b.setAttribute('data-sgri',t);
      el.appendChild(b) }) }
  var st=document.createElement('style');
  st.textContent='.sgrI{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;margin-left:4px;border-radius:50%;border:1px solid currentColor;font:600 9px/1 Georgia,serif;font-style:italic;opacity:.45;cursor:help;vertical-align:1px}.sgrI:hover{opacity:1}';
  document.head.appendChild(st);
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-sgri]');if(!b)return;e.preventDefault();e.stopPropagation();abre(b.getAttribute('data-sgri')) },true);
  var tm=null,ult=0,obs=new MutationObserver(function(){ if(!D){ if(!P&&Date.now()-ult>5000&&document.querySelector('.mono')){ult=Date.now();dados().then(function(){ marca() })}return }
    clearTimeout(tm);tm=setTimeout(function(){ marca() },250) });
  function liga(){ if(document.body)obs.observe(document.body,{childList:true,subtree:true}) }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga);else liga();
  window.SGR={dados:dados,info:info,abre:abre,ficha:ficha,marca:marca,nc:nc,caminho:caminho,org:org,limpa:function(){D=null;P=null;IX=null}};
})();
