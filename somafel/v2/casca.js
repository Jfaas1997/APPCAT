/* versão publicada: muda a cada publicação para o browser não usar páginas antigas guardadas em cache */
const APPV = '20261224b';
/* Somafel — aplicação única (casca)
   Uma só navegação por cima das apps que já existem. Nesta fase as apps abrem dentro da casca
   (Central em «modo casca», Medição, Materiais, Produção, RCT e Dimensionamento sem a barra lateral delas).
   Depois cada módulo é reescrito de raiz sem mudar esta casca. */
'use strict';
const SB_URL = 'https://dnllrbgzkgrerkybtjjl.supabase.co', SB_KEY = 'sb_publishable_Hro5FepbHNEFu2_w5TbBNw_FaHywmj_';
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const R = document.documentElement;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dorme = ms => new Promise(r => setTimeout(r, ms));
async function espera(fn, ms = 20000, passo = 120) { const t = Date.now(); while (Date.now() - t < ms) { try { const r = fn(); if (r) return r } catch (e) { } await dorme(passo) } return null }
const FOTOS = [1, 2, 3, 4, 5, 6].map(n => '../fotos/obra' + n + '.jpg');
const LEMA = 'SOMAFEL — ENGENHARIA E OBRAS FERROVIÁRIAS';
const FP = {}; const fotoPronta = src => FP[src] || (FP[src] = new Promise(r => { const im = new Image(); im.onload = im.onerror = () => r(); im.src = src }));
/* desliza entre as fotos das obras com esbatimento; devolve a função para parar */
function fotosFundo(el, ms) {
  let i = (window.__F0i != null && !window.__F0u) ? (window.__F0u = 1, window.__F0i) : Math.floor(Math.random() * FOTOS.length), t = null;
  const cam = [0, 1].map(() => { const d = document.createElement('div'); d.className = 'spF'; el.insertBefore(d, el.firstChild); return d });
  let k = 0;
  const mostra = () => { const src = FOTOS[i % FOTOS.length]; i++; fotoPronta(src).then(() => { const d = cam[k % 2], o = cam[(k + 1) % 2]; d.style.backgroundImage = 'url(' + src + ')'; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); o.classList.remove('on'); k++; fotoPronta(FOTOS[i % FOTOS.length]) }) };
  mostra(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(mostra, ms || 3200);
  return () => clearInterval(t);
}
/* ---------- abertura ---------- */
const SP = { para: null, fechado: false };
function splash() {
  let el = $('#splash');
  if (!el) { el = document.createElement('div'); el.id = 'splash'; el.innerHTML = '<img src="../logo-somafel.png" alt="SOMAFEL"><div class="spLema">' + LEMA + '</div><div class="sb"><i></i></div><p id="spT">A preparar…</p><button type="button" id="spX">Entrar já</button>'; document.body.appendChild(el) }
  if (!SP.para) SP.para = fotosFundo(el, 5000);
  SP.fechado = false; $('#spX', el).onclick = fechaSplash;
  return el;
}
function barra(p, t) { const el = $('#splash'); if (!el) return; const i = $('.sb i', el); if (i) i.style.width = Math.max(parseFloat(i.style.width) || 0, p) + '%'; if (t) $('#spT', el).textContent = t }
function fechaSplash() {
  const el = $('#splash'); if (!el || SP.fechado) return; SP.fechado = true; barra(100);
  el.classList.add('fim'); document.body.classList.add('abre');
  setTimeout(() => { if (SP.para) SP.para(); SP.para = null; el.remove(); document.body.classList.remove('abre') }, 1100);
}
async function prepara() {
  barra(35, 'A abrir a Somafel Catenária…');
  const f = frCentral();
  const apps = Object.values(APPF);
  let n = 0;
  const avanca = () => barra(35 + (++n / (apps.length + 1)) * 60);
  await Promise.all([
    espera(() => f.contentWindow.__casca && f.contentWindow.__casca.pronto(), 30000).then(avanca),
    ...apps.map(a => fetch('../' + a + '.html?v=' + APPV).then(r => r.text()).catch(() => { }).then(avanca))]);
  barra(100, 'Pronto');
  const b = $('#spX'); if (b && !SP.fechado) { b.textContent = 'Entrar'; b.classList.add('ok'); try { b.focus({ preventScroll: true }) } catch (e) { } }
}
const PAPEL = { administrador: 'Administrador', diretor: 'Diretor de obra', encarregado: 'Encarregado', equipa: 'Equipa', convidado: 'Convidado' };

/* ---------- ícones (traço) ---------- */
const I = {
  sgr: '<rect x="1.5" y="5" width="21" height="14" rx="2.5"/><text x="12" y="15.3" text-anchor="middle" font-size="7.6" font-weight="700" stroke="none" fill="currentColor" font-family="system-ui,sans-serif" letter-spacing=".2">SGR</text>',
  dash: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z', home: 'M3 11l9-8 9 8M5 10v10h14V10',
  cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', ruler: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', fact: 'M3 21V10l6 4V10l6 4V4h6v17z',
  calc: 'M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2', pasta: 'M3 5h6l2 2h10v13H3z',
  linha: 'M2 8h20M2 16h20M6 8v8M12 8v8M18 8v8', file: 'M6 2h9l5 5v15H6zM14 2v6h6', check: 'M20 6L9 17l-5-5',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1', users: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM17 3.5a4 4 0 010 7M21 21v-2a4 4 0 00-3-3.8',
  grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18', db: 'M4 6c0-2.7 16-2.7 16 0v12c0 2.7-16 2.7-16 0zM4 6c0 2.7 16 2.7 16 0M4 12c0 2.7 16 2.7 16 0',
  truck: 'M1 6h13v10H1zM14 9h4l3 3v4h-7M5 19a2 2 0 100-4 2 2 0 000 4zM18 19a2 2 0 100-4 2 2 0 000 4z',
  rec: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6', flag: 'M5 21V4h11l-2.5 4L16 12H5', leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7',
  bars: 'M3 21h18M6 21V10M12 21V4M18 21v-8', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', pend: 'M2 5h20M6 5v10M12 5v14M18 5v10M2 19h20',
  cross: 'M7 4l10 16M17 4L7 20', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  book: 'M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z', obras: 'M3 21h18M5 21V8l7-4 7 4v13M9 21v-5h6v5',
  poste: 'M12 2v20M6 6h12M8 6l-2 4M16 6l2 4M9 22h6', portico: 'M4 22V4M20 22V4M4 6h16M4 10h16', cabo: 'M2 6c5 6 15 6 20 0M2 14c5 6 15 6 20 0',
  terra: 'M12 2v10M5 12h14M7 16h10M9.5 20h5', refresh: 'M21 12a9 9 0 11-3-6.7L21 8M21 3v5h-5', key: 'M15 7a4 4 0 11-4 4M11 11l-8 8v3h3l8-8M15 7l2 2',
  zap: 'M13 2L4 14h7l-1 8 9-12h-7z', sig: 'M12 22V9M8 5a4 4 0 108 0 4 4 0 00-8 0', phone: 'M7 2h10v20H7zM11 18h2',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5', bell: 'M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z', chev: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6',
  x: 'M6 6l12 12M18 6L6 18', cart: 'M3 4h2l2.4 11h11.2L21 7H6.2M9 20.5a1 1 0 100-2 1 1 0 000 2zM18 20.5a1 1 0 100-2 1 1 0 000 2z', pin: 'M12 17v5M9 3h6l-1 6 3 3H7l3-3-1-6z', menu: 'M3 6h18M3 12h18M3 18h18', sair: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9', ext: 'M14 3h7v7M21 3l-9 9M19 14v6H4V5h6'
};
const ico = (k, c) => { const d = I[k] || I.list; return '<svg class="ic' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (d[0] === '<' ? d : '<path d="' + d + '"/>') + '</svg>' };

/* ---------- mapa da aplicação ---------- */
const APPF = { mat: 'materiais', prod: 'producao', med: 'medicao', cons: 'consolas', rct: 'rct' };
const TABSEL = t => (t === 'cons' ? 'nav.lado .ni[data-v="%"]' : '#side .tab[data-v="%"]');
const MOD = {
  pla: { n: 'Planeamento', ic: 'cal', off: 'docs', central: 'docs', g: [['Planeamento', [['pt', 'Plano de trabalhos', 'cal'], ['pdia', 'Plano diário', 'users'], ['pti', 'PTI', 'file'], ['ped', 'Pedidos de interdição', 'send']]], ['Equipas', [['eqesc', 'Escala semanal', 'cal', { app: 'prod', tab: 'pto', pv: 'esc' }], ['eqonde', 'Equipas', 'users', { app: 'prod', tab: 'pto', pv: 'onde' }]]], ['Ordens e planos diários', [['os', 'Ordens de serviço', 'list'], ['pdt', 'PDT', 'clock'], ['odt', "ODT's", 'file']]], ['Esquemas', [['esq_eletricos', 'Esquemas elétricos', 'zap'], ['esq_sinalizacao', 'Esquemas de sinalização', 'sig']]]] },
  proj: { n: 'Projeto', ic: 'pasta', off: 'proj', central: 'proj', g: [['Projeto', [['pecas_projeto', 'Peças desenhadas', 'file'], ['pecas_escritas', 'Peças escritas', 'book'], ['preparacao', 'Preparações', 'list'], ['documentos', 'Outros documentos', 'pasta']]]] },
  med: { n: 'Medições CAT', ic: 'ruler', off: 'med', app: 'med', livre: 1, g: [['Medição', [['res', 'Resumo', 'dash'], ['lista', 'Estrutura', 'poste'], ['grelha', 'Grelha da obra', 'grid'], ['lanco', 'Lanços e cabos', 'cabo'], ['postes', 'Postes', 'poste'], ['tubos', 'Tubos', 'cabo'], ['pend', 'Pendulagem', 'pend'], ['base', 'Base de dados', 'db']]], ['Execução', [['exec', 'Execução', 'check']]]] },
  rct: { n: 'Medição RCT', ic: 'terra', off: 'rct', app: 'rct', livre: 1, g: [['Obra', [['res', 'Resumo', 'dash'], ['cx', 'Caixas', 'box'], ['exe', 'Execução', 'check'], ['cab', 'Cabos longitudinais', 'cabo'], ['rec', 'Cabo a reclamar', 'rec'], ['mat', 'Materiais', 'grid']]], ['Base de dados', [['mon', 'Base de dados', 'db']]]] },
  mat: { n: 'Materiais', ic: 'box', off: 'mat', app: 'mat', g: [['Obra', [['res', 'Resumo da obra', 'dash'], ['cruz', 'Cruzamento', 'cross'], ['med', 'Medições', 'ruler'], ['oc', 'Outros custos', 'rec'], ['reo', 'Reorçamentos', 'refresh'], ['prod', 'Produção', 'fact'], ['pos', 'Postes', 'ruler'], ['stko', 'Stock', 'layers'], ['mdis', 'Material disponível', 'box'], ['aut', 'Por auto', 'cal']]]] },
  cmp: { n: 'Compras', ic: 'cart', off: 'mat', app: 'mat', g: [['Compras', [['cmp', 'Necessidades', 'list'], ['mc', 'Comparativos', 'bars'], ['ne', 'Notas de encomenda', 'file'], ['gr', 'Guias de remessa', 'truck']]], ['Qualidade', [['bame', 'BAME', 'check'], ['acp', 'Acompanhamento', 'list']]]] },
  reo: { n: 'Reorçamento', ic: 'bars', off: 'mat', app: 'mat', g: [['Reorçamento', [['rres', 'Resumo', 'dash'], ['rmo', 'Mão de obra', 'users'], ['req', 'Equipamentos', 'gear'], ['rcon', 'Conta dos materiais', 'box'], ['rout', 'Outros custos', 'rec'], ['rmat', 'Materiais por mês', 'cal'], ['rstk', 'Stock', 'layers'], ['rprov', 'Proveitos', 'rec', { app: 'prod', tab: 'pla', pl: 'ed' }]]]] },
  sub: { n: 'Subempreitadas', ic: 'users', off: 'mat', app: 'mat', g: [['Subempreitadas', [['sub', 'Subempreiteiros', 'users'], ['saut', 'Autos', 'rec']]]] },
  prod: { n: 'Produção', ic: 'fact', off: 'prod', app: 'prod', g: [['Obra', [['res', 'Resumo', 'dash'], ['pd', 'Partes diárias', 'file'], ['int', 'Interdições', 'clock']]], ['Equipa', [['rec', 'MO e EQ', 'users'], ['pto', 'Ponto', 'cal']]], ['Produção', [['map', 'Mapa de produção', 'grid'], ['art', 'Artigos do contrato', 'list'], ['pla', 'Plano', 'linha'], ['sr', 'Sem rubrica', 'flag']]], ['Faturação', [['aut', 'Autos', 'rec'], ['ana', 'Análise', 'bars'], ['mat', 'Materiais', 'box']]], ['Ambiente', [['amb', 'Resíduos', 'leaf']]]] },
  cons: { n: 'Dimensionamento CAT', ic: 'calc', off: 'cons', app: 'cons', livre: 1, g: [['Cálculo', [['obra', 'Obra', 'home'], ['consola', 'Dimensionar', 'poste'], ['calc', 'Consolas', 'calc'], ['portico', 'Pórticos', 'portico'], ['rigido', 'Pórticos rígidos', 'portico'], ['caderno', 'Caderno', 'book']]]] }
};
const BIB = [['normas', 'Normas', 'Normas IP e especificações técnicas', 'file'], ['desenhos', 'Catálogo e desenhos', 'Peças, montagens e desenhos tipo', 'grid'], ['esq', 'Esquemas', 'Esquemas elétricos e de sinalização', 'linha'], ['sgr', 'SGR', 'Rubricas da IP e dicionário (Catenária)', 'sgr'], ['livro', 'Livro de instruções', 'Como usar a aplicação', 'book']];

/* ---------- estado ---------- */
const S = { eu: null, obras: [], obra: null, mod: null, livre: false, sel: null, av: {}, nAv: 0 };
const ger = () => S.eu && ['administrador', 'diretor', 'encarregado'].includes(S.eu.papel);
const adm = () => S.eu && S.eu.papel === 'administrador';
const off = (k, o = S.obra) => !!(o && o.modulos && (o.modulos.off || []).includes(k));
const prodOff = (k, o = S.obra) => !!(o && o.modulos && (o.modulos.prodOff || []).includes(k));
const temaAtual = () => R.getAttribute('data-tema') || 'claro';

function menuObra(o) {
  const m = k => !off(MOD[k].off, o);
  const obra = [{ k: 'visao', n: 'Visão geral', ic: 'dash', a: { c: 'visao' } }];
  if (ger() && m('pla')) obra.push({ k: 'pla', n: 'Planeamento', ic: 'cal', mod: 'pla' });
  if (m('prod')) obra.push({ k: 'prod', n: MOD.prod.n, ic: MOD.prod.ic, mod: 'prod' });
  if (m('sub')) obra.push({ k: 'sub', n: MOD.sub.n, ic: MOD.sub.ic, mod: 'sub' });
  if (S.eu && ['administrador', 'diretor'].includes(S.eu.papel) && m('reo')) obra.push({ k: 'reo', n: MOD.reo.n, ic: MOD.reo.ic, mod: 'reo' });
  if (m('cmp')) obra.push({ k: 'cmp', n: MOD.cmp.n, ic: MOD.cmp.ic, mod: 'cmp' });
  if (m('mat')) obra.push({ k: 'mat', n: MOD.mat.n, ic: MOD.mat.ic, mod: 'mat' });
  if (ger()) obra.push({ k: 'qsa', n: 'Qualidade, Seg. e Amb.', ic: 'check', a: { c: 'qsa' } });
  if (ger() && m('proj')) obra.push({ k: 'proj', n: 'Projeto', ic: 'pasta', mod: 'proj' });
  const apps = ['med', 'rct', 'cons'].filter(k => m(k) && ger()).map(k => ({ k, n: MOD[k].n, ic: MOD[k].ic, mod: k }));
  return [['Obra', obra]].concat(apps.length ? [['Aplicações', apps]] : []);
}
function menuOrg() {
  const g = [['Geral', [{ k: 'obras', n: 'Todas as obras', ic: 'obras', a: { c: 'obras' } }]]];
  if (S.obras.length) g.push(['Materiais de todas as obras', [['gres', 'Resumo geral', 'dash'], ['obr', 'Material', 'box'], ['stk', 'Stock', 'layers']].map(([k, n, ic]) => ({ k, n, ic, a: { app: 'mat', tab: k, org: 1 } }))]);
  if (ger()) {
    g.push(['Administração', [['pessoal', 'Pessoal', 'users'], ['forn', 'Fornecedores', 'truck'], ['equip', 'Equipamentos', 'gear'], ['pessoas', 'Utilizadores', 'key']].concat(adm() ? [['def', 'Definições', 'gear']] : []).map(([k, n, ic]) => ({ k, n, ic, a: { c: k } }))]);
    g.push(['Ferramentas sem obra', ['med', 'rct', 'cons'].map(k => ({ k: 'l' + k, n: MOD[k].n, ic: MOD[k].ic, mod: k })) ]);
  }
  return g;
}
function gruposMod(k) {
  return MOD[k].g.map(([t, its]) => [t, its.filter(([c]) => !(k === 'prod' && prodOff(c))).map(([c, n, ic, x]) => ({ k: 'm:' + c, c, n, ic, x }))]).filter(g => g[1].length);
}

/* ---------- arranque ---------- */
async function inicia() {
  splash(); barra(8);
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return entrada();
  barra(18, 'A carregar as obras…');
  const { data: eu, error } = await sb.from('pessoas').select('id,nome,papel,ativo,organizacao_id').eq('id', session.user.id).maybeSingle();
  if (error || !eu || !eu.ativo) return entrada(error ? error.message : 'A tua conta ainda não foi associada a uma organização. Pede acesso ao administrador.');
  if (['equipa', 'convidado'].includes(eu.papel)) { location.replace('../obra.html'); return }
  S.eu = eu;
  const r = await sb.from('obras').select('*').order('criado_em');
  S.obras = r.data || [];
  casca();
  const h = leHash();
  let oid = h.o || (() => { try { return localStorage.getItem('v2obra') } catch (e) { return null } })();
  const o = S.obras.find(x => x.id === oid);
  S.obra = o || null;
  if (o && h.m && MOD[h.m]) { entraMod(h.m, h.s); }
  else if (!o && h.m && MOD[h.m] && MOD[h.m].livre) { entraMod(h.m, h.s, true); }
  else {
    const itens = (o ? menuObra(o) : menuOrg()).flatMap(g => g[1]);
    const it = itens.find(x => x.k === h.s && x.a) || itens[0];
    abreItem(it);
  }
  avisos(); setInterval(avisos, 120000);
  presenca();
  prepara();
}
function entrada(msg) {
  const sp = $('#splash'); if (sp) { SP.fechado = true; if (SP.para) SP.para(); SP.para = null; sp.remove() }
  $('#raiz').innerHTML = '<div id="entrada"><div class="enLema">' + LEMA + '</div><form id="fEnt"><img src="../logo-somafel.png" alt="SOMAFEL"><h1>Entrar</h1>'
    + (msg ? '<div class="msg">' + esc(msg) + '</div>' : '')
    + '<label>Email<input type="email" name="email" autocomplete="username" required></label>'
    + '<label>Palavra-passe<input type="password" name="pw" autocomplete="current-password" required></label>'
    + '<button class="pri" type="submit">Entrar</button><a href="#" id="entEsq">Esqueci-me da palavra-passe</a></form></div>';
  try { window.__entPara = fotosFundo($('#entrada'), 4500) } catch (e) { }
  /* recuperar a palavra-passe: o email leva a uma ligação que abre a definição da palavra-passe nova e depois volta aqui */
  $('#entEsq').onclick = async ev => { ev.preventDefault(); const f = $('#fEnt'), em = f.email.value.trim();
    let m = f.querySelector('.msg'); if (!m) { m = document.createElement('div'); m.className = 'msg'; f.insertBefore(m, f.querySelector('label')) }
    if (!em || !/@/.test(em)) { m.textContent = 'Escreve primeiro o teu email e volta a carregar em «Esqueci-me da palavra-passe».'; f.email.focus(); return }
    const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: new URL('../index.html', location.href).href });
    m.textContent = error ? ('Não foi possível enviar: ' + error.message) : 'Se o email existir, vais receber uma ligação para definir a palavra-passe nova.' };
  $('#fEnt').onsubmit = async ev => {
    ev.preventDefault(); const f = ev.target, b = f.querySelector('.pri'); b.disabled = true; b.textContent = 'A entrar…';
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pw.value });
    if (error) { b.disabled = false; b.textContent = 'Entrar'; let m = f.querySelector('.msg'); if (!m) { m = document.createElement('div'); m.className = 'msg'; f.insertBefore(m, f.querySelector('label')) } m.textContent = 'Email ou palavra-passe errados.'; return }
    if (window.__entPara) window.__entPara();
    $('#raiz').innerHTML = '';
    inicia();
  };
}

/* ---------- casca ---------- */
function casca() {
  const ini = (S.eu.nome || '?').split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
  $('#raiz').innerHTML = '<div id="app">'
    + '<header id="top">'
    + '<button class="ib" id="bMenu" aria-label="Mostrar ou esconder o menu (Ctrl+B)" title="Mostrar / esconder o menu (Ctrl+B)">' + ico('menu') + '</button>'
    + '<button id="marca" aria-label="Início"><img src="../logo-somafel.png" alt="SOMAFEL"></button><span class="sep"></span>'
    + '<div id="obraSel"><button id="bObra" aria-haspopup="listbox" aria-expanded="false"><span class="k"><small>Obra</small><b id="oNome"></b></span><span class="cc" id="oCC"></span>' + ico('down') + '</button><div class="pop" id="obrasPop" role="listbox" hidden></div></div>'
    + '<button id="procura" aria-label="Pesquisa global">' + ico('search') + '<span>Procurar ecrã, obra, poste, pessoa…</span><kbd>Ctrl K</kbd></button>'
    + '<span id="gravado">' + ico('check') + 'Guardado</span>'
    + '<button class="ib" id="bBibTop" aria-label="Biblioteca: normas, desenhos e esquemas" title="Biblioteca: normas, desenhos e esquemas" aria-haspopup="dialog">' + ico('book') + '</button>'
    + '<div style="position:relative"><button class="ib" id="bAv" aria-label="Avisos" aria-haspopup="true">' + ico('bell') + '<span class="n" id="nAv" hidden></span></button><div class="pop" id="avisosPop" hidden></div></div>'
    + (adm() ? '<div style="position:relative"><button id="bOn" aria-haspopup="true" aria-label="Quem está online" title="Quem está online (só tu vês)"></button><div class="pop" id="onPop" hidden></div></div>' : '')
    + '<button class="ib" id="bTema" aria-label="Mudar o tema"></button>'
    + '<div id="eu"><button id="bEu" aria-label="A minha conta" aria-haspopup="true">' + esc(ini) + '</button><div class="pop" id="euPop" hidden><div class="q"><b>' + esc(S.eu.nome) + '</b><span>' + esc(PAPEL[S.eu.papel] || S.eu.papel) + '</span></div><div class="popSep"></div>'
    + '<a class="pItem" href="../obra.html" target="_blank" rel="noopener">' + ico('phone') + 'App de obra (telemóvel)</a>'

    + '<button class="pItem" id="bSair">' + ico('sair') + 'Sair</button></div></div>'
    + '</header>'
    + '<nav id="lado" aria-label="Navegação"><div id="ladoTopo">'
    + '<button id="bLado"></button></div>'
    + '<div id="menu"></div></nav><div id="ladoZona" aria-hidden="true"></div><div class="pop" id="bibPop" role="dialog" aria-label="Biblioteca" hidden></div>'
    + '<main id="area"></main></div>';
  $('#bMenu').onclick = () => { if (matchMedia('(max-width:820px)').matches) R.toggleAttribute('data-gaveta'); else lado() };
  $('#marca').onclick = () => { if (S.obra) { S.mod = null; abreItem(menuObra(S.obra)[0][1][0]) } else abreItem(menuOrg()[0][1][0]) };
  $('#bObra').onclick = e => { e.stopPropagation(); pop('#obrasPop', rObras) };
  $('#procura').onclick = abreCmd;
  $('#bAv').onclick = e => { e.stopPropagation(); pop('#avisosPop', rAvisos) };
  if ($('#bOn')) $('#bOn').onclick = e => { e.stopPropagation(); pop('#onPop', rOnPop); if (!$('#onPop').hidden) onLe() };
  $('#bEu').onclick = e => { e.stopPropagation(); pop('#euPop') };
  $('#bSair').onclick = async () => { await sb.auth.signOut(); location.reload() };
  $('#bTema').onclick = () => tema(temaAtual() === 'escuro' ? 'claro' : 'escuro');
  $('#bLado').onclick = () => lado(R.getAttribute('data-lado') === 'h' && R.hasAttribute('data-espreita') ? 'fixa' : null);
  /* barra escondida: aparece por cima do conteúdo ao passar o rato junto à margem esquerda (com um pequeno atraso) */
  let tE = 0, tS = 0;
  const espreita = on => { clearTimeout(tE); clearTimeout(tS); if (on) R.setAttribute('data-espreita', ''); else R.removeAttribute('data-espreita') };
  $('#ladoZona').onmouseenter = () => { clearTimeout(tS); tE = setTimeout(() => espreita(true), 300) };
  $('#ladoZona').onmouseleave = () => clearTimeout(tE);
  $('#lado').onmouseenter = () => clearTimeout(tS);
  $('#lado').onmouseleave = () => { if (R.hasAttribute('data-espreita')) tS = setTimeout(() => { if (!$$('.pop').some(p => !p.hidden)) espreita(false) }, 250) };
  rLadoBtn();
  if ($('#bBib')) $('#bBib').onclick = e => { e.stopPropagation(); abreBibPop(e.currentTarget, 'lado') };
  $('#bBibTop').onclick = e => { e.stopPropagation(); abreBibPop(e.currentTarget, 'topo') };
  document.addEventListener('click', e => { $$('.pop').forEach(p => { if (!p.hidden && !p.contains(e.target)) p.hidden = true }); $$('[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); rBibBtn() });
  rTema(); rTop(); rOn();
  frCentral(); /* aquece a Central logo no arranque */
}
function pop(sel, render) {
  const p = $(sel), abrir = p.hidden;
  $$('.pop').forEach(x => x.hidden = true);
  if (abrir) { if (render) render(p); p.hidden = false; const b = sel === '#obrasPop' ? $('#bObra') : null; if (b) b.setAttribute('aria-expanded', 'true') }
  rBibBtn();
}
function fechaPops() { $$('.pop').forEach(x => x.hidden = true); rBibBtn() }
/* barra lateral: aberta (empurra o conteúdo) ou escondida (aparece por cima ao passar o rato à esquerda ou no ☰) */
function lado(modo) {
  const esc = R.getAttribute('data-lado') === 'h', fica = modo === 'fixa' ? false : modo === 'esconde' ? true : !esc;
  if (fica) R.setAttribute('data-lado', 'h'); else R.removeAttribute('data-lado');
  R.removeAttribute('data-espreita');
  try { localStorage.setItem('v2lado', fica ? 'h' : 'e') } catch (e) { }
  rLadoBtn() }
function rLadoBtn() {
  const b = $('#bLado'); if (!b) return; const esc = R.getAttribute('data-lado') === 'h';
  b.innerHTML = ico(esc ? 'pin' : 'chev'); b.title = esc ? 'Fixar o menu aberto (Ctrl+B)' : 'Esconder o menu (Ctrl+B)'; b.setAttribute('aria-label', b.title) }
function tema(t) { R.setAttribute('data-tema', t); try { localStorage.setItem('tema', t) } catch (e) { } Object.values(FR).forEach(f => temaEm(f)); rTema() }
function temaEm(f) { try { f.contentDocument.documentElement.setAttribute('data-tema', temaAtual()) } catch (e) { } }
function rTema() { const e = temaAtual() === 'escuro'; const b = $('#bTema'); b.innerHTML = ico(e ? 'sun' : 'moon'); b.title = e ? 'Mudar para modo claro' : 'Mudar para modo escuro'; b.setAttribute('aria-label', b.title) }

function rTop() {
  $('#oNome').textContent = S.obra ? S.obra.nome : 'Todas as obras';
  $('#oCC').textContent = S.obra ? 'CC ' + S.obra.centro_custo : '';
  $('#oCC').hidden = !S.obra;
  const n = S.nAv; $('#nAv').hidden = !n; $('#nAv').textContent = n;
  rLado();
}
function rObras(p) {
  const n = id => (S.av[id] || []).length;
  p.innerHTML = '<div class="popT">As minhas obras</div>' + S.obras.map(o => '<button class="oItem' + (S.obra && S.obra.id === o.id ? ' on' : '') + '" data-o="' + o.id + '" role="option"><span class="n"><b>' + esc(o.nome) + '</b><span>CC ' + esc(o.centro_custo) + (o.estado && o.estado !== 'ativa' ? ' · ' + esc(o.estado) : '') + '</span></span>' + (n(o.id) ? '<span class="badge">' + n(o.id) + ' aviso' + (n(o.id) > 1 ? 's' : '') + '</span>' : '') + '</button>').join('')
    + '<div class="popSep"></div><button class="oItem' + (!S.obra ? ' on' : '') + '" data-o=""><span class="n"><b>Todas as obras</b><span>Visão da organização, pessoal, materiais</span></span>' + ico('chevR') + '</button>';
  $$('[data-o]', p).forEach(b => b.onclick = () => { fechaPops(); mudaObra(b.dataset.o || null) });
}
function mudaObra(id) {
  const o = id ? S.obras.find(x => x.id === id) : null;
  if ((o && S.obra && o.id === S.obra.id) || (!o && !S.obra)) { S.mod = null; abreItem((o ? menuObra(o) : menuOrg())[0][1][0]); return }
  largaApps(o ? o.id : null);
  S.obra = o || null; S.mod = null; S.livre = false;
  try { localStorage.setItem('v2obra', o ? o.id : '') } catch (e) { }
  abreItem((o ? menuObra(o) : menuOrg())[0][1][0]);
}

/* ---------- barra lateral ---------- */
function rLado() {
  const m = $('#menu'); if (!m) return;
  let h = '';
  const item = it => {
    const q = it.k === 'pla' && S.obra ? (S.av[S.obra.id] || []).length : 0;
    return '<button class="it' + (S.sel === it.k ? ' on' : '') + '" data-k="' + esc(it.k) + '" title="' + esc(it.n) + '"' + (S.sel === it.k ? ' aria-current="page"' : '') + '>' + ico(it.ic) + '<span class="t">' + esc(it.n) + '</span>' + (q ? '<span class="q">' + q + '</span>' : '') + (it.mod ? ico('chevR', 's') : '') + '</button>';
  };
  let itens;
  if (S.mod) {
    const M = MOD[S.mod], dest = S.livre ? 'Todas as obras' : (S.obra ? S.obra.nome : 'Todas as obras');
    h += '<button class="voltar" id="bVolta" title="Voltar a ' + esc(dest) + '">' + ico('chev') + '<span>Voltar a ' + esc(dest) + '</span></button>';
    h += '<div class="mTit" title="' + esc(M.n) + '">' + ico(M.ic) + '<span>' + esc(M.n) + (S.livre ? ' · sem obra' : '') + '</span></div>';
    const gs = gruposMod(S.mod); itens = gs.flatMap(g => g[1]);
    h += gs.map(([t, its]) => '<div class="grp"><div class="gT">' + esc(t) + '</div>' + its.map(item).join('') + '</div>').join('');
  } else {
    const gs = S.obra ? menuObra(S.obra) : menuOrg(); itens = gs.flatMap(g => g[1]);
    h += gs.filter(g => g[1].length).map(([t, its]) => '<div class="grp"><div class="gT">' + esc(t) + '</div>' + its.map(item).join('') + '</div>').join('');
  }
  const pe = [];
  if (S.obra && !S.mod) pe.push({ k: '_todas', n: 'Todas as obras', ic: 'obras' });
  h += pe.length ? '<div id="ladoPe">' + pe.map(item).join('') + '</div>' : '';
  m.innerHTML = h;
  const vb = $('#bVolta'); if (vb) vb.onclick = voltar;
  $$('.it', m).forEach(b => b.onclick = () => {
    R.removeAttribute('data-gaveta'); R.removeAttribute('data-espreita');
    const k = b.dataset.k;
    if (k === '_todas') { mudaObra(null); return }
    const it = itens.find(x => x.k === k); if (!it) return;
    if (S.mod) abreSub(it.c); else abreItem(it);
  });
}
function voltar() {
  const livre = S.livre; S.mod = null; S.livre = false;
  if (livre) S.obra = null;
  const gs = S.obra ? menuObra(S.obra) : menuOrg();
  abreItem(gs[0][1][0]);
}
function abreBibPop(b, de) {
  const p = $('#bibPop');
  pop('#bibPop', rBib);
  if (p.hidden) return;
  const r = b.getBoundingClientRect(), W = 320;
  if (de === 'topo') { p.style.top = (r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - W - 8, r.right - W)) + 'px' }
  else { const l = $('#lado').getBoundingClientRect(); p.style.top = r.top + 'px'; p.style.left = (l.right + 8) + 'px' }
}
function rBibBtn() { const p = $('#bibPop'), on = !!(p && !p.hidden); const b = $('#bBib'); if (b) b.classList.toggle('on', on); const t = $('#bBibTop'); if (t) t.classList.toggle('on', on) }
function rBib(p) {
  p.innerHTML = '<header><b>Biblioteca</b><button class="ib" id="bibX" aria-label="Fechar" style="width:34px;height:34px;border:0">' + ico('x') + '</button></header>'
    + BIB.map(([k, n, d, ic]) => '<button class="bItem" data-b="' + k + '"><span class="q">' + ico(ic) + '</span><span><b>' + esc(n) + '</b><span>' + esc(d) + '</span></span></button>').join('')
    + '<div style="font-size:12px;color:var(--mu)">É igual em todas as obras e abre por cima do ecrã onde está.</div>';
  $('#bibX', p).onclick = e => { e.stopPropagation(); fechaPops() };
  $$('[data-b]', p).forEach(b => b.onclick = e => { e.stopPropagation(); fechaPops(); abreBib(b.dataset.b) });
}

/* ---------- navegação ---------- */
function abreItem(it) {
  if (!it) return;
  if (it.mod) { entraMod(it.mod, null, !S.obra); return }
  S.mod = null; S.livre = false; S.sel = it.k;
  rTop(); escreveHash(); executa(it.a, it.n);
}
function entraMod(k, sub, livre) {
  const M = MOD[k]; if (!M) return;
  S.mod = k; S.livre = !!livre && !!M.livre;
  if (S.livre) S.obra = null;
  const its = gruposMod(k).flatMap(g => g[1]);
  const c = (its.find(x => x.c === sub) || its[0] || {}).c;
  abreSub(c);
}
function abreSub(c) {
  const M = MOD[S.mod]; if (!M || !c) return;
  S.sel = 'm:' + c; rTop(); escreveHash();
  const it = gruposMod(S.mod).flatMap(g => g[1]).find(x => x.c === c);
  if (it && it.x) executa(Object.assign({}, it.x, { livre: false }), it.n);
  else if (M.central) executa({ c: M.central, cat: c }, it && it.n);
  else executa({ app: M.app, tab: c, livre: S.livre }, it && it.n);
}
let EXEC = 0;
/* a Visão geral pede isto quando há executado novo que os Materiais ainda não descontaram: atualiza-os por trás e grava */
window.__sincMat = async oid => {
  if (!oid || !S.obra || S.obra.id !== oid) return false;
  const f = frApp(oid, 'mat'), a = FR.atual; if (a) mostra(a);
  const w = await espera(() => f.contentWindow.__nm && f.contentWindow.__nm.NM.pronto && f.contentWindow, 30000); if (!w) return false;
  if (w.__nm.NM.soLeitura) return false;
  await w.__nm.sincGasto(); await w.__nm.nmAuto(); return true;
};
/* ao sair de uma app guarda-se logo o que está por guardar (a gravação automática espera uns segundos): o ecrã seguinte já lê os números novos */
async function guardaAntes(alvo) {
  const f = FR.atual; if (!f || f === alvo || !f.isConnected) return;
  try { const n = f.contentWindow.__nm; if (n && n.nmAuto) await Promise.race([n.nmAuto(), new Promise(r => setTimeout(r, 1800))]) } catch (e) { }
}
async function executa(a, nome) {
  const meu = ++EXEC; onEcra(nome);
  document.title = (nome ? nome + ' · ' : '') + (S.obra ? S.obra.nome : (S.livre ? 'Sem obra' : 'Todas as obras')) + ' — Somafel';
  try {
    if (a.c) {
      const f = frCentral(), gr = guardaAntes(f); mostra(f); await gr;
      const w = await espera(() => f.contentWindow.__casca && f.contentWindow.__casca.pronto() && f.contentWindow, 30000);
      if (!w || meu !== EXEC) return;
      const obraV = ['visao', 'docs', 'proj', 'qsa', 'linha'].includes(a.c);
      const tEsp = setTimeout(() => { if (meu === EXEC) esperaVista(true) }, 500);
      try { await w.__casca.vai(a.c, obraV && S.obra ? S.obra.id : undefined, a.cat) } finally { clearTimeout(tEsp); esperaVista(false) }
    } else if (a.app) {
      const oid = a.org ? (S.obras[0] || {}).id : (a.livre || !S.obra ? 'livre' : S.obra.id);
      if (!oid) return;
      const f = frApp(oid, a.app), volta = FR.atual !== f, gr = guardaAntes(f); mostra(f); await gr;
      await espera(() => f.dataset.rd, 30000);
      if (meu !== EXEC || !a.tab) return;
      const sel = TABSEL(a.app).replace('%', a.tab);
      const b = await espera(() => f.contentDocument.querySelector(sel), 15000);
      if (b && meu === EXEC && !b.classList.contains('on') && b.getAttribute('aria-current') !== 'page') b.click();
      if (volta && meu === EXEC) try { const w = f.contentWindow; if (w.__aoVoltar) w.__aoVoltar() } catch (e) { }
      if (a.pl && meu === EXEC) { /* Reorçamento › Proveitos é a Previsão por rubrica da Produção */
        const bp = await espera(() => f.contentDocument.querySelector('#plaBox [data-pvv="' + a.pl + '"]'), 15000);
        if (bp && meu === EXEC && !bp.classList.contains('on')) bp.click();
      }
      if (a.app === 'prod' && a.tab === 'pto' && meu === EXEC) {
        /* as equipas (escala semanal e equipas) vivem no Planeamento; o Ponto fica só com o ponto e o mapa de presenças */
        const d = f.contentDocument; d.documentElement.dataset.ptoSo = a.pv ? 'eqp' : 'ponto';
        const pv = a.pv || 'mes', bp = await espera(() => d.querySelector('#ptoVistas [data-pv="' + pv + '"]'), 15000);
        if (bp && !bp.classList.contains('on')) bp.click();
      }
    }
  } catch (e) { console.error(e); toast('Não foi possível abrir este ecrã.') }
}

/* ---------- quem está online ----------
   cada um marca só a última vez (hora, obra e ecrã), sem histórico; só o administrador lê */
const ON = { L: [], P: [], t: 0, u: Date.now(), n: '', para: false };
const onMexe = () => { const p = Date.now() - ON.u > 300000; ON.u = Date.now(); if (p) onMarca() };
function onOuve(w) { try { if (w.__onOuve) return; w.__onOuve = 1; ['pointerdown', 'keydown', 'wheel'].forEach(e => w.addEventListener(e, onMexe, { passive: true, capture: true })) } catch (e) { } }
async function onMarca() {
  Object.values(FR).forEach(f => { if (f.dataset.ok) onOuve(f.contentWindow) });
  const s = Math.round((Date.now() - ON.u) / 1000);
  if (ON.para || !S.eu || !navigator.onLine || s > 1800) return;
  const m = S.mod ? MOD[S.mod].n + (ON.n && ON.n !== MOD[S.mod].n ? ' › ' + ON.n : '') : ON.n;
  try { const { error } = await sb.rpc('marca_presenca', { p_aparelho: 'pc', p_obra: S.obra ? S.obra.id : null, p_ecra: m || '', p_parado: s }); if (error && ['PGRST202', '42883', '42501'].includes(error.code)) ON.para = true } catch (e) { }
}
function onEcra(n) { ON.n = n || ''; ON.u = Date.now(); clearTimeout(ON.t); ON.t = setTimeout(onMarca, 2500) }
async function onLe() {
  if (!adm() || !navigator.onLine) return;
  try {
    const [a, b] = await Promise.all([sb.from('presencas').select('pessoa_id,aparelho,obra_id,ecra,visto_em,ativo_em'), sb.from('pessoas').select('id,nome,papel,ativo')]);
    if (a.error || b.error) { ON.erro = true } else { ON.erro = false; ON.L = a.data || []; ON.P = (b.data || []).filter(p => p.ativo) }
  } catch (e) { ON.erro = true }
  rOn(); const p = $('#onPop'); if (p && !p.hidden) rOnPop(p);
}
/* 0 = a usar agora, 1 = aberta mas parada, 2 = já saiu, 3 = nunca entrou */
function onEst(id) {
  const L = ON.L.filter(x => x.pessoa_id === id).map(x => { const v = Date.now() - Date.parse(x.visto_em), a = Date.now() - Date.parse(x.ativo_em); return Object.assign({ e: v > 180000 ? 2 : a > 300000 ? 1 : 0, a }, x) }).sort((x, y) => x.e - y.e || x.a - y.a);
  return L[0] || { e: 3, a: Infinity };
}
const onHa = ms => { const m = Math.max(1, Math.round(ms / 60000)); if (m < 60) return 'há ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'há ' + h + ' h'; const d = Math.round(h / 24); return d === 1 ? 'há 1 dia' : 'há ' + d + ' dias' };
const onIni = n => { const p = String(n || '?').split(/\s+/).filter(Boolean); return esc((p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()) };
const onAv = (p, e) => '<span class="onA e' + e + '" aria-hidden="true">' + onIni(p.nome) + '</span>';
const onOutros = () => ON.P.filter(p => p.id !== S.eu.id).map(p => ({ p, x: onEst(p.id) })).sort((a, b) => a.x.e - b.x.e || a.x.a - b.x.a);
function rOn() {
  const b = $('#bOn'); if (!b) return; const L = onOutros().filter(o => o.x.e < 2);
  b.className = L.length ? '' : 'ib'; b.innerHTML = L.length ? L.slice(0, 3).map(o => onAv(o.p, o.x.e)).join('') + (L.length > 3 ? '<span class="onM">+' + (L.length - 3) + '</span>' : '') : ico('users');
  b.setAttribute('aria-label', 'Quem está online: ' + (L.length ? L.map(o => o.p.nome).join(', ') : 'mais ninguém'));
}
function rOnPop(p) {
  const L = onOutros(), n = L.filter(o => o.x.e < 2).length;
  p.innerHTML = '<div class="popT">Quem está online</div>' + (ON.erro ? '<div class="onV">Não foi possível ler agora.</div>' : L.map(({ p: q, x }) => {
    const o = x.obra_id && S.obras.find(y => y.id === x.obra_id), onde = x.e === 3 ? 'Ainda não entrou desde que isto existe' : [x.ecra, o && o.nome].filter(Boolean).join(' · ') || 'Entrada';
    return '<div class="onL">' + onAv(q, x.e) + '<span class="n"><b>' + esc(q.nome) + '</b><span>' + esc(PAPEL[q.papel] || q.papel) + (x.e < 3 ? (x.aparelho === 'pc' ? ' · PC' : ' · telemóvel') : '') + '</span><span>' + esc(onde) + '</span></span><span class="q">' + (x.e === 0 ? 'agora' : x.e === 1 ? 'parado ' + onHa(x.a) : x.e === 2 ? onHa(x.a) : '') + '</span></div>' }).join('') || '<div class="onV">Não há mais utilizadores.</div>')
    + '<div class="onV">' + (n ? '' : 'Mais ninguém está ligado. ') + 'Verde: a usar agora. Laranja: aberta mas parada há mais de 5 minutos. Só o administrador vê isto.</div>';
}
function presenca() {
  onOuve(window); onEcra(ON.n); setInterval(onMarca, 60000);
  if (adm()) { onLe(); setInterval(() => { if (document.visibilityState === 'visible') onLe() }, 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') onLe() }) }
}

/* ---------- janelas (iframes) ---------- */
const FR = {};
const CSS_APP = '#side,nav.lado{visibility:hidden!important;width:0!important;min-width:0!important;padding:0!important;border:0!important;overflow:hidden!important}#cVoltar{display:none!important}:root{--sw:0px!important}.corpo,.corpo.colapsado{grid-template-columns:0 minmax(0,1fr)!important}header>img.logo,header>img#logo,header.top>.ttl,header.top>.ttl+.sep{display:none!important}#ctx,#subtabs button,header #ccChip,header #obraNome,.semKpi header .stats{display:none!important}#subtabs{padding:0 14px!important;min-height:0;border:0!important;background:none!important}';
function novaJanela(k, src, pronto) {
  const f = document.createElement('iframe'); f.className = 'fr'; f.dataset.k = k; f.src = src; f.title = k;
  const c = document.createElement('div'); c.className = 'carr'; c.dataset.k = k; c.hidden = true;
  c.innerHTML = '<img src="../logo-somafel.png" alt=""><div class="spLema">' + LEMA + '</div><div class="sb"><i></i></div><p>A abrir…</p>';
  c.__para = fotosFundo(c, 2600); /* as fotografias vão trocando enquanto abre, como na entrada */
  f.onload = () => {
    f.dataset.ok = '1'; temaEm(f); teclasEm(f);
    const t0 = Date.now();
    const ve = () => { if (!f.isConnected) return; let p = false; try { p = pronto(f) } catch (e) { } if (p || Date.now() - t0 > 7000) revela(f); else setTimeout(ve, 100) };
    ve();
  };
  $('#area').append(f, c); FR[k] = f; return f;
}
/* Ctrl K e Ctrl B funcionam também com o cursor dentro de uma app */
function teclasEm(f) {
  try {
    f.contentWindow.addEventListener('keydown', ev => {
      const k = ev.key.toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && (k === 'k' || k === 'b')) { ev.preventDefault(); ev.stopImmediatePropagation(); if (k === 'k') abreCmd(); else lado() }
    }, true);
  } catch (e) { }
}
function revela(f) { if (f.dataset.rd) return; f.dataset.rd = '1'; const c = $('.carr[data-k="' + CSS.escape(f.dataset.k) + '"]'); if (c) { c.classList.add('sai'); setTimeout(() => { if (c.__para) c.__para(); c.remove() }, 320) } }
/* ecrã que demora a abrir: a mesma camada com fotografias, só se passar de meio segundo */
let ESP = null;
function esperaVista(on) {
  if (on) { if (ESP) return; const c = document.createElement('div'); c.className = 'carr'; c.dataset.k = '__vista';
    c.innerHTML = '<img src="../logo-somafel.png" alt=""><div class="spLema">' + LEMA + '</div><div class="sb"><i></i></div><p>A abrir…</p>';
    $('#area').append(c); c.__para = fotosFundo(c, 2600); ESP = c; return }
  const c = ESP; ESP = null; if (!c) return; c.classList.add('sai'); setTimeout(() => { if (c.__para) c.__para(); c.remove() }, 320) }
function mostra(f) { Object.defineProperty(FR, 'atual', { value: f, writable: true, configurable: true, enumerable: false });
  Object.values(FR).forEach(x => { if (x.dataset.k === 'bib') return; x.classList.toggle('ver', x === f); const c = $('.carr[data-k="' + CSS.escape(x.dataset.k) + '"]'); if (c) c.hidden = x !== f });
}
function frCentral() {
  return FR.central || novaJanela('central', '../index.html?casca=1&v=' + APPV, f => f.contentWindow.__casca && f.contentWindow.__casca.pronto());
}
function frApp(oid, app) {
  const k = oid + '|' + app; if (FR[k]) return FR[k];
  const f = novaJanela(k, '../' + APPF[app] + '.html?obra=' + encodeURIComponent(oid) + '&emb=1&v=' + APPV, f => {
    const w = f.contentWindow, d = f.contentDocument, l = d.getElementById('nmLogin');
    return (w.__nm && w.__nm.NM && w.__nm.NM.pronto) || (w.__on && w.__on.ON && w.__on.ON.pronto) || (l && l.hidden);
  });
  f.addEventListener('load', () => { try { const d = f.contentDocument, st = d.createElement('style'); st.textContent = CSS_APP; d.head.appendChild(st) } catch (e) { } });
  return f;
}
function largaApps(manter) {
  Object.keys(FR).forEach(k => {
    if (k === 'central' || k === 'bib') return;
    const o = k.split('|')[0]; if (o === 'livre' || o === manter) return;
    const f = FR[k]; try { const w = f.contentWindow; w.__nm && w.__nm.nmAuto && w.__nm.nmAuto() } catch (e) { }
    const c = $('.carr[data-k="' + CSS.escape(k) + '"]'); if (c) { if (c.__para) c.__para(); c.remove() }
    f.remove(); delete FR[k];
  });
}

/* ---------- biblioteca (por cima do ecrã) ---------- */
async function abreBib(v) {
  fechaPops();
  let j = $('#bibJan');
  if (!j) {
    const veu = document.createElement('div'); veu.id = 'veu'; veu.onclick = fechaBib;
    j = document.createElement('section'); j.id = 'bibJan'; j.setAttribute('role', 'dialog'); j.setAttribute('aria-label', 'Biblioteca');
    j.innerHTML = '<div class="cab"><b>Biblioteca</b>' + BIB.map(([k, n]) => '<button class="tabB" data-bt="' + k + '">' + esc(n) + '</button>').join('') + '<span class="sep2"></span><button class="ib" id="bibF" aria-label="Fechar a biblioteca" style="width:36px;height:36px;border:0">' + ico('x') + '</button></div><div id="bibArea"></div>';
    document.body.append(veu, j);
    $('#bibF').onclick = fechaBib;
    $$('[data-bt]', j).forEach(b => b.onclick = () => abreBib(b.dataset.bt));
  }
  $$('[data-bt]', j).forEach(b => b.classList.toggle('on', b.dataset.bt === v));
  let f = FR.bib;
  if (!f) {
    f = document.createElement('iframe'); f.className = 'fr ver'; f.dataset.k = 'bib'; f.title = 'Biblioteca'; f.src = '../index.html?casca=1&bib=1&v=' + APPV;
    f.onload = () => { f.dataset.ok = '1'; temaEm(f) };
    $('#bibArea').append(f); FR.bib = f;
  }
  const w = await espera(() => f.contentWindow.__casca && f.contentWindow.__casca.pronto() && f.contentWindow, 30000);
  if (w) await w.__casca.vai(v);
  return w;
}
function fechaBib() { const j = $('#bibJan'), v = $('#veu'); if (j) { j.hidden = true; j.remove(); } if (v) v.remove(); if (FR.bib) { FR.bib.remove(); delete FR.bib } }

/* ---------- mensagens das apps ---------- */
window.addEventListener('message', async e => {
  if (e.origin !== location.origin || !e.data) return;
  const d = e.data, deCentral = FR.central && e.source === FR.central.contentWindow;
  if (d.tipo === 'casca-app' && APPF[d.v]) {
    if (d.obra && d.obra !== 'livre' && (!S.obra || S.obra.id !== d.obra)) { largaApps(d.obra); S.obra = S.obras.find(x => x.id === d.obra) || S.obra }
    entraMod(d.mod && MOD[d.mod] && MOD[d.mod].app === d.v ? d.mod : d.v, d.sub || null, !S.obra); rTop(); return;
  }
  if (d.tipo === 'casca-tab' && d.central && deCentral && S.obra) {
    const k = Object.keys(MOD).find(k => MOD[k].central === d.central && !off(MOD[k].off));
    if (k && gruposMod(k).some(g => g[1].some(x => x.c === d.tab)) && (S.mod !== k || S.sel !== 'm:' + d.tab)) { S.mod = k; S.sel = 'm:' + d.tab; rTop(); escreveHash() }
    return;
  }
  if (d.tipo === 'casca-tab' && (S.obra || S.livre) && FR && FR.atual && FR.atual.contentWindow === e.source) {
    /* a app mudou de separador por dentro (ex.: o cesto criou um comparativo): o menu acompanha */
    const k = Object.keys(MOD).find(k => MOD[k].app === d.app && !off(MOD[k].off) && gruposMod(k).some(g => g[1].some(x => x.c === d.tab && !x.x)));
    if (k && (S.mod !== k || S.sel !== 'm:' + d.tab)) { S.mod = k; S.sel = 'm:' + d.tab; rTop(); escreveHash() }
    return;
  }
  if (d.tipo === 'casca-vista' && deCentral) {
    if (d.obra && (!S.obra || S.obra.id !== d.obra) && d.v !== 'obras') {
      const o = S.obras.find(x => x.id === d.obra);
      if (o) { largaApps(o.id); S.obra = o; S.mod = null; S.livre = false; S.sel = ({ visao: 'visao', qsa: 'qsa', linha: 'linha' })[d.v] || S.sel; try { localStorage.setItem('v2obra', o.id) } catch (er) { } rTop(); escreveHash() }
    }
    return;
  }
  if (d.tipo === 'abreObra' && d.obraId && APPF[d.app]) { const o = S.obras.find(x => x.id === d.obraId); if (o) { largaApps(o.id); S.obra = o; rTop(); entraMod(d.app) } return }
  if (d.tipo === 'desenho' && d.cod && !(FR.bib && e.source === FR.bib.contentWindow)) { const w = await abreBib('desenhos'); if (w) w.__casca.desenho(d.cod); return }
  if (d.tipo === 'gravado') { const g = $('#gravado'); if (g) { g.classList.add('on'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('on'), 2200) } return }
  if (d.tipo === 'voltar') { voltar(); return }
});

/* ---------- avisos ---------- */
async function avisos() {
  try {
    const [ex, pi] = await Promise.all([
      sb.from('execucoes').select('obra_id').eq('estado', 'por_validar'),
      sb.from('pedidos_interdicao').select('obra_id,nome,envio:dados->envio').eq('tipo', 'pti')]);
    const A = {};
    const cnt = {}; (ex.data || []).forEach(x => cnt[x.obra_id] = (cnt[x.obra_id] || 0) + 1);
    Object.keys(cnt).forEach(id => (A[id] = A[id] || []).push({ t: cnt[id] + ' registo' + (cnt[id] > 1 ? 's' : '') + ' de executado à espera de validação', m: 'pla', s: 'pt' }));
    (pi.data || []).forEach(x => { const e = x.envio; if (e && e.estado === 'enviado') { const dias = e.enviadoEm ? Math.floor((Date.now() - new Date(e.enviadoEm)) / 864e5) : null; (A[x.obra_id] = A[x.obra_id] || []).push({ t: (x.nome || 'PTI') + ' à espera de resposta da fiscalização' + (dias != null ? ' há ' + dias + ' dia' + (dias === 1 ? '' : 's') : ''), m: 'pla', s: 'pti' }) } });
    S.av = A; S.nAv = Object.values(A).reduce((s, l) => s + l.length, 0);
    rTop();
  } catch (e) { }
}
function rAvisos(p) {
  const ls = S.obras.filter(o => (S.av[o.id] || []).length);
  p.innerHTML = '<div class="popT">Avisos</div>' + (ls.length ? ls.map(o => (S.av[o.id] || []).map((a, i) => '<button class="aItem" data-ao="' + o.id + '" data-ai="' + i + '"><i></i><span>' + esc(a.t) + '<small>' + esc(o.nome) + '</small></span></button>').join('')).join('') : '<div class="vazio">Nada por tratar.</div>');
  $$('[data-ao]', p).forEach(b => b.onclick = () => {
    fechaPops(); const o = S.obras.find(x => x.id === b.dataset.ao), a = (S.av[o.id] || [])[+b.dataset.ai];
    if (!S.obra || S.obra.id !== o.id) { largaApps(o.id); S.obra = o; try { localStorage.setItem('v2obra', o.id) } catch (e) { } }
    rTop(); entraMod(a.m, a.s);
  });
}

/* ---------- pesquisa global (Ctrl K) ---------- */
let CMD = { res: [], i: 0, t: null, q: '' };
function ecras() {
  const L = [];
  const add = (n, sub, ic, go) => L.push({ g: 'Ecrãs', n, sub, ic, go });
  if (S.obra) {
    const o = S.obra;
    menuObra(o).forEach(([, its]) => its.forEach(it => {
      if (it.mod) gruposMod(it.mod).forEach(([, ss]) => ss.forEach(s => add(MOD[it.mod].n + ' › ' + s.n, o.nome, s.ic, () => entraMod(it.mod, s.c))));
      else add(it.n, o.nome, it.ic, () => abreItem(it));
    }));
  }
  menuOrg().forEach(([, its]) => its.forEach(it => { if (!it.mod) add(it.n, 'Organização', it.ic, () => { if (S.obra) { largaApps(null); S.obra = null } abreItem(it) }) }));
  BIB.forEach(([k, n, , ic]) => add(n, 'Biblioteca', ic, () => abreBib(k)));
  return L;
}
function abreCmd() {
  fechaPops();
  if ($('#cmd')) return;
  const d = document.createElement('div'); d.id = 'cmd';
  d.innerHTML = '<div class="cx" role="dialog" aria-label="Pesquisa global"><label>' + ico('search') + '<span class="sr">Procurar</span><input id="cmdQ" placeholder="Procurar ecrã, obra, poste, pessoa…" autocomplete="off"><kbd>Esc</kbd></label><div id="cmdRes" role="listbox"></div><div class="pe"><span>↑↓ escolher</span><span>Enter abrir</span><span>Esc fechar</span></div></div>';
  d.onclick = e => { if (e.target === d) fechaCmd() };
  document.body.appendChild(d);
  const q = $('#cmdQ'); q.focus();
  q.oninput = () => { CMD.q = q.value; clearTimeout(CMD.t); procuraLocal(); CMD.t = setTimeout(procuraBD, 220) };
  q.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); CMD.i = Math.min(CMD.res.length - 1, CMD.i + 1); rCmd() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); CMD.i = Math.max(0, CMD.i - 1); rCmd() }
    else if (e.key === 'Enter') { e.preventDefault(); const r = CMD.res[CMD.i]; if (r) { fechaCmd(); r.go() } }
    else if (e.key === 'Escape') fechaCmd();
  };
  CMD.q = ''; procuraLocal();
}
function fechaCmd() { const d = $('#cmd'); if (d) d.remove() }
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function procuraLocal() {
  const q = norm(CMD.q).trim();
  const obras = S.obras.map(o => ({ g: 'Obras', n: o.nome, sub: 'CC ' + o.centro_custo, ic: 'obras', go: () => mudaObra(o.id), s: o.nome + ' ' + o.centro_custo }));
  const L = ecras().map(x => ({ ...x, s: x.n + ' ' + x.sub }));
  let r = q ? obras.concat(L).filter(x => q.split(/\s+/).every(p => norm(x.s).includes(p))) : obras.concat(L.slice(0, 8));
  CMD.res = r.slice(0, 24).concat((CMD.bd || []).filter(x => x.q === CMD.q)); CMD.i = 0; rCmd();
}
async function procuraBD() {
  const q0 = CMD.q, q = q0.trim(); if (q.length < 2) return;
  const like = '%' + q.replace(/[%_,()]/g, ' ') + '%';
  const nomeObra = id => (S.obras.find(o => o.id === id) || {}).nome || '';
  const vaiObra = (id, m, s) => () => { const o = S.obras.find(x => x.id === id); if (!o) return; if (!S.obra || S.obra.id !== id) { largaApps(id); S.obra = o } rTop(); entraMod(m, s) };
  try {
    const [pt, ex, pe] = await Promise.all([
      sb.from('plano_tarefas').select('obra_id,data,titulo,postes').or('titulo.ilike.' + like + ',postes.ilike.' + like).order('data', { ascending: false }).limit(6),
      sb.from('execucoes').select('obra_id,data,estrutura,rotulo,estado').ilike('estrutura', like).order('data', { ascending: false }).limit(6),
      ger() ? sb.from('pessoal').select('nome,funcao,numero').or('nome.ilike.' + like + ',numero.ilike.' + like).limit(6) : Promise.resolve({ data: [] })]);
    if (CMD.q !== q0) return;
    const B = [];
    (pt.data || []).forEach(x => B.push({ q: q0, g: 'Tarefas do plano', n: x.titulo || 'Tarefa', sub: nomeObra(x.obra_id) + ' · ' + x.data + (x.postes ? ' · ' + x.postes : ''), ic: 'cal', go: vaiObra(x.obra_id, 'pla', 'pt') }));
    (ex.data || []).forEach(x => B.push({ q: q0, g: 'Executado', n: 'Poste ' + x.estrutura + (x.rotulo ? ' · ' + x.rotulo : ''), sub: nomeObra(x.obra_id) + ' · ' + x.data + ' · ' + (x.estado === 'validado' ? 'validado' : x.estado === 'devolvido' ? 'devolvido' : 'por validar'), ic: 'check', go: vaiObra(x.obra_id, 'pla', 'pt') }));
    (pe.data || []).forEach(x => B.push({ q: q0, g: 'Pessoal', n: x.nome, sub: [x.funcao, x.numero ? 'n.º ' + x.numero : ''].filter(Boolean).join(' · '), ic: 'users', go: () => { if (S.obra) { largaApps(null); S.obra = null } abreItem({ k: 'pessoal', n: 'Pessoal', a: { c: 'pessoal' } }) } }));
    CMD.bd = B; const i = CMD.i; procuraLocal(); CMD.i = i; rCmd();
  } catch (e) { }
}
function rCmd() {
  const el = $('#cmdRes'); if (!el) return;
  if (!CMD.res.length) { el.innerHTML = '<div class="vazio">Sem resultados' + (CMD.q.trim().length >= 2 ? ' para «' + esc(CMD.q) + '»' : '') + '.</div>'; return }
  let g = '', h = '';
  CMD.res.forEach((r, i) => { if (r.g !== g) { g = r.g; h += '<div class="rG">' + esc(g) + '</div>' } h += '<button class="rI' + (i === CMD.i ? ' on' : '') + '" data-i="' + i + '" role="option"><span class="q">' + ico(r.ic) + '</span><span><b>' + esc(r.n) + '</b><small>' + esc(r.sub || '') + '</small></span></button>' });
  el.innerHTML = h;
  $$('[data-i]', el).forEach(b => b.onclick = () => { const r = CMD.res[+b.dataset.i]; fechaCmd(); r.go() });
  const on = $('.rI.on', el); if (on) on.scrollIntoView({ block: 'nearest' });
}

/* ---------- endereço (para voltar ao mesmo sítio ao recarregar) ---------- */
function escreveHash() {
  const p = new URLSearchParams(); p.set('o', S.obra ? S.obra.id : 'todas');
  if (S.mod) p.set('m', S.mod); if (S.sel) p.set('s', S.sel.replace(/^m:/, '')); if (S.livre) p.set('l', '1');
  history.replaceState(null, '', '#' + p.toString());
}
function leHash() { const p = new URLSearchParams(location.hash.slice(1)); return { o: p.get('o') === 'todas' ? '' : p.get('o'), m: p.get('m'), s: p.get('s'), l: p.get('l') } }

/* ---------- teclado e avisos rápidos ---------- */
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'k' && S.eu) { e.preventDefault(); abreCmd() }
  else if ((e.ctrlKey || e.metaKey) && k === 'b' && S.eu) { e.preventDefault(); lado() }
  else if (e.key === 'Escape') { if ($('#cmd')) fechaCmd(); else if ($('#bibJan')) fechaBib(); else { fechaPops(); R.removeAttribute('data-gaveta') } }
});
function toast(t) { const d = document.createElement('div'); d.id = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200) }

inicia().catch(e => { console.error(e); entrada('Não foi possível arrancar: ' + (e.message || e)) });
