/* Conta única dos materiais: usada pelos Materiais, pela Produção, pelo Reorçamento e pela Visão geral.
   Só faz contas; não lê nem grava nada.
   Regras: preciso (Medições) · comprei (NE) · recebi (guias) · montei (executado nas Medições, pela data de lançamento)
     tenho = recebi − montei − saiu      falta = preciso − comprei      disponível = comprei − preciso − já com destino
     a apresentar = comprado + falta × preço − valor escrito nos destinos do material disponível
   O que deixa de ser preciso só desce se ainda não foi comprado; o que já foi comprado só desce pelo valor escrito no destino. */
(function(G){
'use strict';
var FAM=['Postes','Cabos','Perfis','Isoladores','Elementos roscados','Elementos de suporte e união','Estruturas','Equipamentos','Energia de tração','Outros/Diversos'];
var PRE={'01':FAM[1],'02':FAM[2],'03':FAM[3],'04':FAM[4],'05':FAM[5],'06':FAM[6],'07':FAM[7],'08':FAM[8]}, OUT=FAM[9];
/* tubos: contam sempre ao metro. Nas NE entram em varas × comprimento e ficam guardados ao metro (r.va={n,m});
   as linhas antigas, escritas à vara, reconhecem-se pelo preço e convertem-se só aqui. Metros de cada vara: */
var VARA={'02.500':6,'02.501':6,'02.502':6,'02.503':6}, VARA_COD={'02.502.04':5};
function n(v){ if(typeof v==='number')return isFinite(v)?v:0; v=parseFloat(String(v==null?'':v).replace(/\s/g,'').replace(',','.')); return isFinite(v)?v:0 }
function semAc(s){ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase() }
function ehIP(c){ return /^0[1-8]\.\d{3}\.\d{2}$/.test(String(c||'').trim()) }
function ehPoste(c,d){ return /^PST(\.|$)|^POSTE\b/i.test(String(c||''))||/^postes?\s+(de caten|he\b|heb|hea)/.test(semAc(d)) }
function vara(c){ c=String(c||''); return VARA_COD[c]||VARA[c.slice(0,6)]||0 }
/* família de uma linha: 8 do livro de peças, Postes e Outros/Diversos */
function familia(c,d){ if(ehPoste(c,d))return FAM[0]; if(ehIP(c))return PRE[String(c).slice(0,2)];
  var s=semAc(d), m=/^outros custos\s*-\s*(.+)$/.exec(s); if(!m)return OUT; m=m[1];
  if(/poste/.test(m))return FAM[0]; if(/parafuso|perno|porca|anilha|roscado/.test(m))return FAM[4]; if(/cabo/.test(m))return FAM[1]; if(/tubo|perfi|laminado/.test(m))return FAM[2];
  if(/isolador/.test(m))return FAM[3]; if(/suporte|ferrage|espia/.test(m))return FAM[5]; if(/estrutura/.test(m))return FAM[6]; if(/equipamento/.test(m))return FAM[7]; if(/tracao/.test(m))return FAM[8]; return OUT }
/* linha antiga escrita à vara? compara com o preço de referência ao metro (histórico); devolve os metros de cada vara */
function aVara(c,pu,ref){ var v=vara(c); return v&&ref>0&&n(pu)>ref*2.5?v:0 }
/* d={med,ne,gr,cons,movs,disp:{chave:[{t,q,v}]},preco(cod)->{pu,data,forn},chave(linha)->chave,ref(cod)} */
function conta(d){
  var K={}, ch=d.chave||function(r){ return String(r.cod||'').trim()||'DES:'+semAc(r.des) }, preco=d.preco||function(){ return null };
  function p(k,r){ var x=K[k]; if(!x)x=K[k]={k:k,cod:r.cod||'',des:r.des||'',un:r.un||'',fam:familia(r.cod,r.des),orcQ:0,orc:0,pre:0,comQ:0,com:0,rec:0,mon:0,sai:0,ne:[]}; if(!x.des&&r.des)x.des=r.des; if(!x.un&&r.un)x.un=r.un; return x }
  function ref(c){ var h=vara(c)?preco(c):null; return h?n(h.pu):0 }
  (d.med||[]).forEach(function(a){ var verba=a.reserva||/^RSV\d+$/i.test(a.cod||''), k=verba?'V:'+semAc(a.des):ch(a), x=p(k,a), qo=n(a.qo), co=n(a.co)||qo*n(a.pb), pb=n(a.pb)||(qo?co/qo:0), la=0;
    (a.lanc||[]).forEach(function(l){ if(!l.auto&&!l.autoDe&&!l.oc)la+=n(l.qt) });
    var v=verba?0:aVara(a.cod,pb,ref(a.cod)); x.verba=x.verba||verba; x.orc+=co; x.pb=v?pb/v:pb; if(vara(a.cod))x.un='m';
    /* a quantidade a apresentar já vem das Medições em metros; só o orçamento pode estar à vara */
    x.orcQ+=v?qo*v:qo; if(!verba){ var q=a.naoPrev?0:Math.max(0,qo+la), dp=a.desp; if(dp&&n(dp.v))q+=dp.m==='q'?n(dp.v):q*n(dp.v)/100; x.pre+=q }
    /* preço posto à mão no reorçamento em curso manda no que falta */
    (a.pus||[]).forEach(function(y){ if(n(y.pu)&&!/^(compra|último)/i.test(y.fonte||''))x.puM=n(y.pu) }) });
  (d.ne||[]).forEach(function(r,i){ if(r.anul)return; var x=p(ch(r),r), v=r.va?0:aVara(r.cod,r.pu,ref(r.cod)); x.comQ+=n(r.qt)*(v||1); x.com+=n(r.qt)*n(r.pu); if(n(r.pu)&&String(r.data||'')>(x.cdata||''))x.cdata=String(r.data); x.ne.push(i); if(v)x.vNE=(x.vNE||{}),x.vNE[r.ne||'']=v; if(vara(r.cod))x.un='m' });
  /* guia: segue a unidade da nota de encomenda a que pertence */
  (d.gr||[]).forEach(function(r){ if(r.anul)return; var x=p(ch(r),r), v=0; if(x.vNE&&!r.va)v=x.vNE[r.ne||'']||(r.ne?0:x.vNE[Object.keys(x.vNE)[0]]); x.rec+=n(r.qt)*(v||1) });
  (d.cons||[]).forEach(function(c){ (c.linhas||[]).forEach(function(l){ var x=p(ch(l),l), a=c.mes||c.mc||'', q=n(l.qt); x.mon+=q; (x.mm=x.mm||{})[a]=(x.mm[a]||0)+q }) });
  (d.movs||[]).forEach(function(m){ if(m.tipo!=='venda'&&m.tipo!=='transferencia')return; var x=p(ch(m),m); x.sai+=n(m.qt) });
  var L=Object.keys(K).map(function(k){ var x=K[k], h; x.ip=ehIP(x.cod); x.st=x.ip||x.fam===FAM[0]&&!x.verba;
    x.pu=x.comQ?x.com/x.comQ:0; x.puF=x.puM||x.pu; x.fonte=x.puM?'à mão':x.pu?'compra':'';
    /* sem compra (ou comprada a 0 €, incluída noutra peça): o que falta usa o último preço do histórico e, sem ele, o do orçamento */
    /* comprada, mas com cotação mais recente: o que falta paga-se ao preço de agora */
    if(x.fonte==='compra'&&!x.verba&&x.pre>x.comQ){ h=preco(x.cod); if(h&&n(h.pu)&&h.data&&x.cdata&&String(h.data)>x.cdata){ x.puF=n(h.pu); x.fonte='histórico'; x.pdata=h.data; x.ph=h } }
    if(!x.puF&&!x.verba&&x.pre>0){ h=preco(x.cod); if(h&&n(h.pu)){ x.puF=n(h.pu); x.fonte='histórico'; x.pdata=h.data; x.ph=h } else if(x.pb){ x.puF=x.pb; x.fonte='orçamento' } }
    x.falta=x.verba?0:Math.max(0,x.pre-x.comQ); x.faltaV=x.falta*x.puF; x.semPreco=x.falta>1e-6&&!x.puF;
    x.monC=Math.min(x.mon,Math.max(0,x.rec-x.sai)); x.tem=x.st?Math.max(0,x.rec-x.mon-x.sai):0; x.temV=x.tem*x.pu; x.monV=x.st?x.monC*x.pu:0; x.semGuia=x.st?Math.max(0,x.mon-x.rec):0; x.cam=Math.max(0,x.comQ-x.rec);
    var de=(d.disp||{})[k]||[]; x.dest=de; x.desQ=0; x.desV=0; x.reQ=0; de.forEach(function(y){ if(y.t==='P')x.reQ+=n(y.q); else x.desQ+=n(y.q); if(y.t==='V'||y.t==='O'||y.t==='D')x.desV+=n(y.v) });
    /* postes sem perfil: não se sabe quantos a obra pede, por isso nunca ficam disponíveis */
    x.disp=x.ip&&!x.verba?Math.max(0,x.comQ-x.pre):0; x.dispDec=Math.min(x.disp,x.desQ+x.reQ); x.dispV=x.disp*x.pu; x.porDec=x.disp-x.dispDec;
    x.porque=!x.disp?'':x.pre>1e-6?(x.orcQ>x.pre+1e-6?'O projeto pede menos':'Comprado a mais'):(x.orcQ>1e-6?'Saiu do projeto':'Não está no projeto');
    x.apr=x.com+x.faltaV-x.desV; return x });
  /* valor combinado para um conjunto de peças por comprar (ex.: pórticos rígidos): substitui a soma peça a peça */
  (d.fixos||[]).forEach(function(fx){ var G=L.filter(function(x){ return x.falta>0&&(fx.cods||[]).some(function(c){ return x.cod.indexOf(c)===0 }) }), t=G.reduce(function(z,x){ return z+x.faltaV },0); fx.soma=t; if(!G.length||!(n(fx.v)>0))return;
    G.forEach(function(x){ var w=t>0?x.faltaV/t:1/G.length, v=n(fx.v)*w; x.apr+=v-x.faltaV; x.faltaV=v; x.puF=v/x.falta; x.fonte='valor combinado'; x.semPreco=false }) });
  /* conjunto a um só preço (ex.: pórticos de um fornecedor): as peças incluídas deixam de contar uma a uma; conta o valor do conjunto */
  (d.conj||[]).forEach(function(cj){ cj.tira=0; if(!(n(cj.v)>0))return;
    L.forEach(function(x){ var q=n((cj.pecas||{})[x.cod]); if(!q||!(x.falta>0))return; var a=Math.min(q,x.falta), v=x.faltaV*a/x.falta; x.inc=(x.inc||0)+a; x.falta-=a; x.faltaV-=v; x.apr-=v; cj.tira+=v; x.semPreco=x.falta>1e-6&&!x.puF });
    L.push({k:'CJ:'+cj.id,cod:'',des:cj.nome||'Conjunto',un:'vg',fam:FAM.indexOf(cj.fam)>=0?cj.fam:FAM[6],conj:true,orcQ:0,orc:0,pre:0,comQ:0,com:0,rec:0,mon:0,sai:0,ne:[],puF:n(cj.v),fonte:'conjunto',falta:1,faltaV:n(cj.v),apr:n(cj.v),tem:0,temV:0,monC:0,monV:0,disp:0,dispV:0,dispDec:0,porDec:0,desQ:0,desV:0,reQ:0,dest:[],pu:0}) });
  /* verba geral do orçamento por gastar: fica até a gastares ou a mudares */
  var F={}; FAM.forEach(function(f){ F[f]={fam:f,orc:0,apr:0,com:0,mon:0,tem:0,falta:0,disp:0,porDec:0,des:0,semPreco:0} });
  L.forEach(function(x){ var f=F[x.fam]; f.orc+=x.orc; f.apr+=x.apr; f.com+=x.com; f.mon+=x.monV; f.tem+=x.temV; f.falta+=x.faltaV; f.disp+=x.dispV; f.porDec+=x.porDec*x.pu; f.des+=x.desV; if(x.semPreco)f.semPreco++ });
  var o=F[OUT], vb=L.reduce(function(t,x){ return t+(x.verba&&x.fam===OUT?x.orc:0) },0), resto=Math.max(0,vb-o.com); o.falta+=resto; o.apr+=resto; o.resto=resto;
  var T={fam:'Total'}; Object.keys(F[OUT]).forEach(function(c){ if(c!=='fam')T[c]=FAM.reduce(function(t,f){ return t+n(F[f][c]) },0) });
  return {L:L,K:K,F:F,T:T,fams:FAM} }
/* valor montado por auto ou por mês */
function porAuto(c){ var o={}; c.L.forEach(function(x){ if(!x.st||!x.mm)return; var r=x.mon?x.monC/x.mon:0; Object.keys(x.mm).forEach(function(m){ o[m]=(o[m]||0)+x.mm[m]*r*x.pu }) }); return o }
G.MatConta={FAM:FAM,conta:conta,familia:familia,porAuto:porAuto,vara:vara,aVara:aVara,ehIP:ehIP,n:n};
})(typeof window!=='undefined'?window:globalThis);
