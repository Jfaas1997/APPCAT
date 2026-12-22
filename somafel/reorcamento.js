/* Motor único do reorçamento: usado pelo módulo Reorçamento (materiais.html) e pela Visão geral (index.html).
   Só faz contas; não lê nem grava nada. Custos por mês de calendário; proveitos pelo mês do auto. */
(function(){
'use strict';
var MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
var GR=[['1','Subempreitadas'],['2','Mão de obra'],['3','Equipamento'],['4','Materiais'],['5','Diversos']];
var MAT=[['4.1','Materiais de via'],['4.2','Materiais de catenária'],['4.3','Transportes'],['4.4','Combustível'],['4.5','Diversos'],['4.6','Ferramentas e utensílios']];
function n(v){ v=+v; return isFinite(v)?v:0 }
function mAdd(m,k){ var t=+m.slice(0,4)*12+(+m.slice(5,7)-1)+k; return Math.floor(t/12)+'-'+('0'+(t%12+1)).slice(-2) }
function mNome(m){ return m?MES[+m.slice(5,7)-1]+' '+m.slice(2,4):'' }
function meses(a,b){ var o=[]; for(var m=a;m<=b&&o.length<120;m=mAdd(m,1))o.push(m); return o }
function soma(o,f){ var t=0; Object.keys(o||{}).forEach(function(k){ if(!f||f(k))t+=n(o[k]) }); return t }
function fimDe(reo,cur){ return reo&&reo.fim&&reo.fim>=cur?reo.fim:mAdd(cur,11) }
function valAuto(s,a){ return (s.artigos||[]).reduce(function(t,r){ return t+n((a.q||{})[r.id])*n(r.pu) },0) }
/* Ponto e partes diárias: dias por categoria/equipamento e mês */
function usoPessoal(prod){ var c={},o={}; ((prod&&prod.mo)||[]).forEach(function(m){ c[m.id]=m.cat||'' });
  ((prod&&prod.ponto)||[]).forEach(function(p){ var k=c[p.moId]; if(k==null||!p.data)return; var m=String(p.data).slice(0,7), x=o[k]=o[k]||{}, y=x[m]=x[m]||{d:0,p:{}}; y.d++; y.p[p.moId]=1 }); return o }
function usoEquip(prod){ var c={},o={}; ((prod&&prod.eqp)||[]).forEach(function(e){ c[e.id]=e.cat||e.categoria||e.nome||'' });
  ((prod&&prod.pd)||[]).forEach(function(p){ if(!p.data)return; var m=String(p.data).slice(0,7); (p.eqIds||[]).forEach(function(id){ var k=c[id]; if(k==null)return; var x=o[k]=o[k]||{}; x[m]=(x[m]||0)+1 }) }); return o }
function realMO(l,m,U){ var q=0; (l.cats||[]).forEach(function(c){ var x=U[c]&&U[c][m]; if(x)q+=l.tipo==='mes'?Object.keys(x.p).length:x.d }); return q }
function realEQ(l,m,U){ var q=0; (l.cats||[]).forEach(function(c){ q+=n(U[c]&&U[c][m]) }); return q }
/* d={reo,subs,prod:{mo,ponto,eqp,pd,resumo},mat:{rec:{mes:€},nes:{fam:{mes:€}},stk:{fam:€}},hoje:'aaaa-mm-dd'} */
function calc(d){
  var reo=d.reo||{}, cur=String(d.hoje).slice(0,7), fim=fimDe(reo,cur), fut=meses(cur,fim), mat=d.mat||{}, res=(d.prod&&d.prod.resumo)||{};
  var up=usoPessoal(d.prod), ue=usoEquip(d.prod), mo=(reo.mo&&reo.mo.linhas)||[], eq=(reo.eq&&reo.eq.linhas)||[], rm=reo.mat||{}, enc=rm.enc||{}, lin=rm.l||{}, fech=reo.fech||{};
  function p42(m){ var t=0; Object.keys(mat.nes||{}).forEach(function(f){ t+=n(mat.nes[f][m]) }); Object.keys(enc).forEach(function(f){ t+=n(enc[f][m]) }); return t }
  function comb(m){ return eq.reduce(function(t,l){ return t+n((l.prev||{})[m])*n(l.comb) },0) }
  function mat4(c,m){ return c==='4.2'?p42(m):c==='4.4'?comb(m):n((lin[c]||{})[m]) }
  function proveito(m){ var x=(res.prevMes||{})[m]||{}; return n(x.c)+n(x.a)+n((reo.rev||{})[m]) }
  function vivo(g,m){
    if(g==='1')return (d.subs||[]).reduce(function(t,s){ return t+n((s.prev||{})[m]) },0);
    if(g==='2')return mo.reduce(function(t,l){ return t+n((l.prev||{})[m])*n(l.custo) },0);
    if(g==='3')return eq.reduce(function(t,l){ return t+n((l.prev||{})[m])*n(l.custo) },0);
    if(g==='4')return MAT.reduce(function(t,x){ return t+mat4(x[0],m) },0);
    if(g==='5')return n((reo.div||{})[m]);
    /* o auto deste mês já fechou (dia do fecho passou): conta o que foi faturado */
    if(m===cur&&+String(d.hoje).slice(8,10)>(n(res.diaAuto)||20)&&(res.autos||[]).some(function(a){ return a.auto===m }))return app('P',m)+n((reo.rev||{})[m]);
    return proveito(m) }
  var ult=(reo.vers||[]).slice(-1)[0];
  /* previsto: mês fechado → o que ficou congelado; mês passado por fechar → último reorçamento fechado; senão o que está escrito */
  function prev(g,m,v){ if(v)return n(((v.p||{})[g]||{})[m]);
    if(fech[m]&&fech[m].p)return n(fech[m].p[g]);
    if(m<cur&&ult&&ult.p&&ult.p[g]&&ult.p[g][m]!=null)return n(ult.p[g][m]);
    return vivo(g,m) }
  function app(g,m){
    if(g==='1')return (d.subs||[]).reduce(function(t,s){ return t+(s.autos||[]).reduce(function(z,a){ return z+(a.estado!=='rascunho'&&a.mes===m?valAuto(s,a):0) },0) },0);
    if(g==='2')return mo.reduce(function(t,l){ return t+realMO(l,m,up)*n(l.custo) },0);
    if(g==='3')return eq.reduce(function(t,l){ return t+realEQ(l,m,ue)*n(l.custo) },0);
    if(g==='4')return n((mat.rec||{})[m]);
    if(g==='5')return 0;
    return (res.autos||[]).reduce(function(t,a){ return t+(a.auto===m?n(a.proveito):0) },0) }
  function real(g,m){ return fech[m]&&fech[m].r&&fech[m].r[g]!=null?n(fech[m].r[g]):app(g,m) }
  /* realizado = acumulado anterior (balancete) + meses seguintes até ao mês passado */
  var bal=reo.bal||{}, bv=bal.v||{}, S={};
  (d.subs||[]).forEach(function(s){ (s.autos||[]).forEach(function(a){ if(a.mes)S[a.mes]=1 }) });
  [up,ue].forEach(function(u){ Object.keys(u).forEach(function(k){ Object.keys(u[k]).forEach(function(m){ S[m]=1 }) }) });
  Object.keys(mat.rec||{}).forEach(function(m){ S[m]=1 }); (res.autos||[]).forEach(function(a){ S[a.auto]=1 }); Object.keys(fech).forEach(function(m){ S[m]=1 });
  var pas=Object.keys(S).filter(function(m){ return /^\d{4}-\d\d$/.test(m)&&m<cur }).sort();
  function feito(g){ var tem=bal.ate&&bv[g]!=null&&bv[g]!==''; return (tem?n(bv[g]):0)+pas.reduce(function(t,m){ return t+(tem&&m<=bal.ate?0:real(g,m)) },0) }
  /* stock: hoje + entradas − aplicado */
  var plano=reo.stk||{}, stk0=soma(mat.stk), temStk=Object.keys(plano).some(function(f){ return soma(plano[f])>0 }), stk={}, acc={}, fams={};
  Object.keys(mat.stk||{}).concat(Object.keys(mat.nes||{}),Object.keys(enc),Object.keys(plano)).forEach(function(f){ if(f!=='Outros custos'&&f!=='Sem código'&&f!=='Destinos do material')fams[f]=1 });
  /* no mês em curso o stock de hoje já não tem o que se aplicou: só desconta o que falta do plano do mês */
  function apl(f,m){ var v=n((plano[f]||{})[m]); return m===cur?Math.max(0,v-n(((mat.cons||{})[f]||{})[m])):v }
  Object.keys(fams).forEach(function(f){ acc[f]=n((mat.stk||{})[f]) });
  fut.forEach(function(m){ stk[m]={t:0,f:{}}; Object.keys(fams).forEach(function(f){ acc[f]+=n(((mat.nes||{})[f]||{})[m])+n((enc[f]||{})[m])-apl(f,m); stk[m].f[f]=acc[f]; stk[m].t+=acc[f] }) });
  var ee=reo.ee==null?8:n(reo.ee), T={}, C={}, P={}, varS={}, a0=stk0;
  GR.forEach(function(g){ T[g[0]]={feito:feito(g[0]),m:{}}; fut.forEach(function(m){ T[g[0]].m[m]=vivo(g[0],m) }); T[g[0]].total=T[g[0]].feito+soma(T[g[0]].m) });
  T.P={feito:feito('P'),m:{}}; fut.forEach(function(m){ T.P.m[m]=vivo('P',m); varS[m]=temStk?stk[m].t-a0:0; a0=stk[m].t; C[m]=GR.reduce(function(t,g){ return t+T[g[0]].m[m] },0)-varS[m] }); T.P.total=T.P.feito+soma(T.P.m);
  var cf=GR.reduce(function(t,g){ return t+T[g[0]].feito },0), ct=GR.reduce(function(t,g){ return t+T[g[0]].total },0);
  return {cur:cur,fim:fim,fut:fut,pas:pas,T:T,custo:C,varS:varS,stk:stk,stk0:stk0,temStk:temStk,fams:fams,ee:ee,
    feito:cf,total:ct,totalEE:ct*(1+ee/100),margem:T.P.total-ct*(1+ee/100),
    mat4:mat4,comb:comb,prev:prev,vivo:vivo,app:app,real:real,up:up,ue:ue,orc:reo.orc||{},
    vazio:!mo.length&&!eq.length&&!soma(T.P.m)&&!ct } }
/* série para comparar: meses com previsão ou real */
function serie(R,reo,vid){ var v=vid?((reo.vers||[]).filter(function(x){ return x.id===vid })[0]):null, ini=(reo&&reo.ini)||R.pas[0]||R.cur, bal=(reo&&reo.bal&&reo.bal.ate)||'';
  if(bal&&mAdd(bal,1)>ini)ini=mAdd(bal,1); if(ini>R.cur)ini=R.cur;
  return meses(ini,R.fim).map(function(m){ var o={m:m,p:{},r:m<R.cur?{}:null,pc:0,rc:0,fech:!!(reo.fech||{})[m]}; GR.forEach(function(g){ o.p[g[0]]=R.prev(g[0],m,v); o.pc+=o.p[g[0]]; if(o.r){ o.r[g[0]]=R.real(g[0],m); o.rc+=o.r[g[0]] } });
    o.p.P=R.prev('P',m,v); if(o.r)o.r.P=R.real('P',m); return o }) }
window.Reorc={MES:MES,GR:GR,MAT:MAT,n:n,mAdd:mAdd,mNome:mNome,meses:meses,soma:soma,calc:calc,serie:serie,realMO:realMO,realEQ:realEQ,fimDe:fimDe,valAuto:valAuto};
})();
