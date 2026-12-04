/* Somafel Catenária · Plano de trabalhos (PT).
   Cada linha é uma rubrica do contrato ou uma designação de trabalho, com datas e com as noites de interdição
   marcadas uma a uma. O PT preenche o PTI (rascunho) e mostra, noite a noite, o que a fiscalização aprovou.
   Guarda-se em pedidos_interdicao (tipo 'pt', um por obra). Usa as funções de interdicoes.js e da Central. */
const PT_DIA = 22;
const ptUid = () => 'l' + Math.random().toString(36).slice(2, 10);
const ptAdd = (iso, n) => { const d = piD(iso); d.setDate(d.getDate() + n); return piIso(d) };
const ptOkData = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
function ptDias(a, b) { const o = []; if (!ptOkData(a) || !ptOkData(b) || a > b) return o; for (let d = a, k = 0; d <= b && k < 1200; d = ptAdd(d, 1), k++) o.push(d); return o }
const ptVazio = () => { const h = piIso(new Date()); return { ini: h, fim: ptAdd(h, 120), linhas: [] } };
const ptNome = l => l.tipo === 'rub' ? [l.rub, l.des].filter(Boolean).join(' · ') || '(rubrica por escolher)' : (l.des || '(sem designação)');
const ptSemInt = l => l.turno === 'sem';
const PT_TURNOS = [['noite', 'Noite, com interdição'], ['dia', 'Dia, com interdição'], ['sem', 'Dia, sem interdição']];
const PT_ST = { pti: ['No PTI (rascunho)', 'ptS-pti'], enviada: ['Enviada à fiscalização', 'ptS-env'], recusada: ['PTI recusado', 'ptS-cor'], aprovada: ['Aprovada', 'ptS-ok'], alterada: ['Horário alterado', 'ptS-alt'], cortada: ['Cortada', 'ptS-cor'] };
const PT_RANK = { pti: 0, recusada: 1, enviada: 2, aprovada: 3, alterada: 3, cortada: 3 };

/* estado de cada noite (linha|dia) segundo os PTI que a levam; vale o estado mais avançado */
function ptEstados() {
  const M = {};
  PIS.filter(x => x.tipo === 'pti').slice().sort((a, b) => piEnv(a.dados).versao - piEnv(b.dados).versao || String(a.atualizado_em).localeCompare(String(b.atualizado_em))).forEach(x => {
    const E = piEnv(x.dados);
    ((x.dados || {}).rows || []).forEach(r => { if (!r.pt || !r.ptd) return;
      const st = E.estado === 'rascunho' ? 'pti' : E.estado === 'enviado' ? 'enviada' : E.estado === 'recusado' ? 'recusada' : (r.res === 'cortada' ? 'cortada' : r.res === 'alterada' ? 'alterada' : 'aprovada');
      r.pt.forEach(id => { const k = id + '|' + r.ptd, a = M[k]; if (!a || PT_RANK[st] > PT_RANK[a.st] || (PT_RANK[st] === PT_RANK[a.st] && (st === 'cortada' || st === 'alterada'))) M[k] = { st, pti: x.nome } }) }) });
  return M;
}

/* noites do PT → linhas do PTI (as noites que passam da meia-noite dividem-se; noites iguais juntam-se) */
function ptParaPTI(D, de, ate) {
  const out = new Map();
  (D.linhas || []).filter(l => !ptSemInt(l)).forEach(l => Object.keys(l.noites || {}).filter(d => d >= de && d <= ate).forEach(d => {
    const ov = l.noites[d] || {}, I = l.int || {}, hi = ov.hi || I.hi || '23:10', hf = ov.hf || I.hf || '05:00';
    const base = { tp: I.tp || '', via: ov.via || I.via || 'VA', ei: I.ei || '', si: I.si || '', pi: I.pi || '', ef: I.ef || '', sf: I.sf || '', pf: I.pf || '' }, tr = l.tr || ptNome(l);
    const partes = piMin(hi) != null && piMin(hf) != null && piMin(hi) > piMin(hf) ? [[d, hi, '24:00'], [ptAdd(d, 1), '00:00', hf]] : [[d, hi, hf]];
    partes.forEach(([dd, a, b]) => { const k = [dd, a, b, base.via, base.tp, base.ei, base.ef].join('|'), x = out.get(k);
      if (x) { if (!x.pt.includes(l.id)) x.pt.push(l.id); if (tr && !x.tr.split('; ').includes(tr)) x.tr += '; ' + tr }
      else out.set(k, Object.assign({ d: dd, hi: a, hf: b, tr, pt: [l.id], ptd: d }, base)) }) }));
  return piOrd([...out.values()]);
}

/* ---------- na lista de Interdições ---------- */
function ptTabela() {
  const P = PIS.find(x => x.tipo === 'pt');
  if (!P) return '<div style="padding:10px 14px"><button class="pri" data-pto="novo">+ Criar o plano de trabalhos</button></div><p class="hint" style="margin:4px 14px 14px">O plano de trabalhos tem uma linha por rubrica ou por designação de trabalho, com as datas e as noites de interdição. A partir dele preenche-se o PTI.</p>';
  const D = P.dados || {}, L = D.linhas || [], n = L.reduce((s, l) => s + Object.keys(l.noites || {}).length, 0), M = ptEstados(), ap = Object.values(M).filter(x => x.st === 'aprovada' || x.st === 'alterada').length;
  return '<div style="padding:10px 14px"><button class="pri" data-pto="' + P.id + '">Abrir o plano de trabalhos</button></div><table><tbody><tr><td><b>' + esc(P.nome || 'Plano de trabalhos') + '</b></td><td>' + piFmt(D.ini) + ' a ' + piFmt(D.fim) + '</td><td class="hint">' + L.length + ' linha' + (L.length === 1 ? '' : 's') + ' · ' + n + ' noite' + (n === 1 ? '' : 's') + ' de interdição · ' + ap + ' aprovada' + (ap === 1 ? '' : 's') + '</td><td>' + piFmt((P.atualizado_em || '').slice(0, 10)) + '</td></tr></tbody></table>';
}
function ptLiga(el, o, refaz) { el.querySelectorAll('[data-pto]').forEach(b => b.onclick = () => ptEditor(o, b.dataset.pto === 'novo' ? null : PIS.find(x => x.id === b.dataset.pto), refaz)) }

/* ---------- editor ---------- */
async function ptEditor(o, rec, refaz) {
  let D = rec ? JSON.parse(JSON.stringify(rec.dados || {})) : ptVazio(), id = rec ? rec.id : null, sujo = false;
  D = Object.assign(ptVazio(), D); D.linhas = D.linhas || [];
  let RUB = [];
  try { const cs = await ok(sb.from('contratos').select('id,nome').eq('obra_id', o.id)); for (const c of cs) { const r = await ok(sb.from('rubricas').select('codigo,descricao').eq('contrato_id', c.id).order('codigo')); r.forEach(x => RUB.push({ c: x.codigo, d: x.descricao || '', k: c.nome })) } } catch (e) { RUB = [] }
  const ov = document.createElement('div'); ov.id = 'ptEd'; ov.style.cssText = 'position:fixed;inset:0;z-index:40;background:var(--paper);display:flex;flex-direction:column'; document.body.appendChild(ov);
  const css = '<style>#ptEd .tb{display:flex;gap:8px;align-items:center;padding:8px 14px;border-bottom:1px solid var(--rule);background:var(--sheet);flex-wrap:wrap}#ptEd .sp{flex:1}#ptEd .tb input[type=date]{width:auto}#ptEd .tb label{font-size:12px;color:var(--muted);display:inline-flex;gap:6px;align-items:center}'
    + '#ptEd .ptW{flex:1;overflow:auto;min-height:0}#ptEd table.ptG{width:auto;border-collapse:separate;border-spacing:0;font-size:12.5px}#ptEd .ptG th,#ptEd .ptG td{border-bottom:1px solid var(--rule);padding:0;height:30px;white-space:nowrap}'
    + '#ptEd .ptG thead th{position:sticky;top:0;z-index:3;background:var(--sheet);font-weight:600;font-size:11px;color:var(--muted)}#ptEd .ptG thead tr:nth-child(2) th{top:30px}'
    + '#ptEd .ptG .fx{position:sticky;z-index:2;background:var(--sheet);padding:0 8px;text-align:left}#ptEd .ptG thead .fx{z-index:4}#ptEd .f1{left:0;min-width:270px;max-width:270px;overflow:hidden;text-overflow:ellipsis}#ptEd .f2{left:270px;min-width:96px;max-width:96px;overflow:hidden;text-overflow:ellipsis}#ptEd .f3{left:366px;min-width:62px;border-right:1px solid var(--rule);text-align:center!important}'
    + '#ptEd .ptG td.d,#ptEd .ptG th.d{width:' + PT_DIA + 'px;min-width:' + PT_DIA + 'px;max-width:' + PT_DIA + 'px;text-align:center;border-left:1px solid transparent}#ptEd .ptG th.sem{border-left:1px solid var(--rule)}#ptEd .ptG td.d.w0{border-left:1px solid var(--rule)}#ptEd .ptG .fds{background:var(--soft)}#ptEd .ptG .hoje{box-shadow:inset 2px 0 0 var(--brand)}'
    + '#ptEd .ptG td.d{cursor:pointer}#ptEd .ptG td.d.bar{background:linear-gradient(transparent 11px,var(--rule) 11px,var(--rule) 19px,transparent 19px)}#ptEd .ptG td.d:hover{outline:1px solid var(--muted);outline-offset:-1px}'
    + '#ptEd .nt{display:inline-block;width:14px;height:14px;border-radius:4px;background:var(--brand);border:1px solid #b39200;vertical-align:middle}#ptEd .nt.nto::after{content:"";display:block;width:4px;height:4px;margin:4px;border-radius:2px;background:#2B3038}'
    + '#ptEd .nt.ptSem{background:#9fb6c9;border-color:#6f8aa0;border-radius:50%}#ptEd .ptTn{font-size:10.5px;color:var(--muted);margin-left:4px}#ptEd .ptS-pti{background:var(--sheet);border:2px solid var(--brand)}#ptEd .ptS-env{background:#9aa3ad;border-color:#6b7480}#ptEd .ptS-ok{background:var(--ok);border-color:var(--ok)}#ptEd .ptS-alt{background:var(--amber);border-color:var(--amber)}#ptEd .ptS-cor{background:var(--red);border-color:var(--red)}'
    + '#ptEd .lg{display:flex;gap:12px;flex-wrap:wrap;padding:6px 14px;font-size:12px;color:var(--muted);border-bottom:1px solid var(--rule);background:var(--sheet)}#ptEd .lg span{display:inline-flex;gap:5px;align-items:center}#ptEd .ac2 button{padding:2px 7px;font-size:12px}#ptEd tr.tot td{font-size:11px;color:var(--muted);text-align:center}#ptEd .vazio{padding:40px;text-align:center;color:var(--muted)}#ptEd .ptVw{display:inline-flex;border:1px solid var(--rule);border-radius:8px;overflow:hidden;margin-left:8px}#ptEd .ptVw button{border:0;border-radius:0;padding:5px 10px}#ptEd .ptVw button.on{background:var(--ink);color:#fff}' + PT_MICRO_CSS + '</style>';
  ov.innerHTML = css + '<div class="tb"><b>Plano de trabalhos</b><span class="ptVw"><button id="ptV1" class="on">Plano</button><button id="ptV2">Dia a dia por equipa</button><button id="ptV3">Executado</button></span><span class="hint" id="ptSt"></span><span class="sp"></span><span id="ptTbP" style="display:contents"><label>De <input type="date" id="ptI" value="' + esc(D.ini) + '"></label><label>até <input type="date" id="ptF" value="' + esc(D.fim) + '"></label>'
    + '<button id="ptAdd">+ Linha</button><button id="ptPti">Preencher o PTI…</button><button id="ptPr">Imprimir (A3)</button></span><button class="pri" id="ptOk">Guardar</button><button id="ptX">Fechar</button></div>'
    + '<div class="lg" id="ptLg"><span>Clica num dia para marcar ou tirar o trabalho dessa linha nesse dia (ou noite). Duplo clique num dia marcado para mudar o horário ou a via só desse dia.</span><span class="sp"></span>'
    + '<span><i class="nt"></i> Marcada</span><span><i class="nt ptSem"></i> Sem interdição</span>' + ['pti', 'enviada', 'aprovada', 'alterada', 'cortada'].map(k => '<span><i class="nt ' + PT_STcls(k) + '"></i> ' + PT_ST[k][0] + '</span>').join('') + '</div><div class="ptW" id="ptW"></div>';
  function PT_STcls(k) { return PT_ST[k][1] }
  const $o = s => ov.querySelector(s), st = t => { $o('#ptSt').textContent = t };
  const mexe = () => { sujo = true; st('alterações por guardar') };
  function desenha() {
    const dias = ptDias(D.ini, D.fim), M = ptEstados(), hj = piIso(new Date()), W = $o('#ptW'), sl = W.scrollLeft, stp = W.scrollTop;
    if (!dias.length) { W.innerHTML = '<div class="vazio">Escolhe as datas «de» e «até» do plano.</div>'; return }
    const sems = []; dias.forEach(d => { const w = piSemana(d), k = w.s + '/' + w.a; if (!sems.length || sems[sems.length - 1].k !== k) sems.push({ k, s: w.s, n: 0 }); sems[sems.length - 1].n++ });
    const fds = d => { const x = piD(d).getDay(); return x === 0 || x === 6 };
    let h = '<table class="ptG"><thead><tr><th class="fx f1">Trabalho</th><th class="fx f2">Frente</th><th class="fx f3" title="Dias ou noites marcados">Dias</th>' + sems.map(s => '<th class="d sem" colspan="' + s.n + '" style="text-align:left;padding-left:4px">S' + s.s + '</th>').join('') + '</tr>'
      + '<tr><th class="fx f1"></th><th class="fx f2"></th><th class="fx f3"></th>' + dias.map(d => { const x = piD(d); return '<th class="d' + (x.getDay() === 1 ? ' sem' : '') + (fds(d) ? ' fds' : '') + (d === hj ? ' hoje' : '') + '" title="' + piFmt(d) + '">' + x.getDate() + '<br>' + 'DSTQQSS'[x.getDay()] + '</th>' }).join('') + '</tr></thead><tbody>';
    if (!D.linhas.length) h += '<tr><td colspan="' + (dias.length + 3) + '" class="vazio">Ainda não há linhas. Carrega em «+ Linha» para acrescentar uma rubrica ou um trabalho.</td></tr>';
    D.linhas.forEach((l, i) => { const nN = Object.keys(l.noites || {}).length;
      h += '<tr><td class="fx f1" title="' + esc(ptNome(l)) + '"><span class="ac2"><button data-ed="' + i + '" title="Editar a linha">✎</button></span> ' + esc(ptNome(l)) + (l.turno === 'dia' ? '<span class="ptTn">dia</span>' : ptSemInt(l) ? '<span class="ptTn">sem interdição</span>' : '') + '</td><td class="fx f2" title="' + esc([l.frente, l.postes].filter(Boolean).join(' · ')) + '">' + esc(l.frente || '—') + '</td><td class="fx f3">' + nN + '</td>'
        + dias.map(d => { const nt = (l.noites || {})[d], m = M[l.id + '|' + d], dentro = l.ini && l.fim && d >= l.ini && d <= l.fim, x = piD(d);
          return '<td class="d' + (dentro ? ' bar' : '') + (x.getDay() === 1 ? ' w0' : '') + (fds(d) && !dentro ? ' fds' : '') + (d === hj ? ' hoje' : '') + '" data-l="' + i + '" data-d="' + d + '" title="' + piFmt(d) + (nt && ptSemInt(l) ? ' · dia de trabalho sem interdição' + (nt.hi ? ' ' + esc(nt.hi + '–' + (nt.hf || '')) : '') : nt ? ' · ' + (l.turno === 'dia' ? 'dia' : 'noite') + ' ' + esc((nt.hi || l.int.hi) + '–' + (nt.hf || l.int.hf) + ' ' + (nt.via || l.int.via)) + (m ? ' · ' + PT_ST[m.st][0] + ' (' + m.pti + ')' : ' · ainda não está em nenhum PTI') : '') + '">' + (nt ? '<i class="nt ' + (ptSemInt(l) ? 'ptSem' : m ? PT_ST[m.st][1] : '') + (nt.hi || nt.hf || nt.via ? ' nto' : '') + '"></i>' : '') + '</td>' }).join('') + '</tr>' });
    if (D.linhas.length) { const T = {}; ptParaPTI(D, D.ini, ptAdd(D.fim, 1)).forEach(r => { T[r.ptd] = T[r.ptd] || new Set(); T[r.ptd].add([r.via, r.ei, r.ef, r.tp].join('|')) });
      h += '<tr class="tot"><td class="fx f1" style="text-align:right">Interdições por dia</td><td class="fx f2"></td><td class="fx f3"></td>' + dias.map(d => '<td class="d">' + (T[d] ? T[d].size : '') + '</td>').join('') + '</tr>' }
    W.innerHTML = h + '</tbody></table>'; W.scrollLeft = sl; W.scrollTop = stp;
    W.querySelectorAll('td[data-d]').forEach(td => {
      td.onclick = () => { const l = D.linhas[+td.dataset.l], d = td.dataset.d; l.noites = l.noites || {}; if (l.noites[d]) delete l.noites[d]; else l.noites[d] = {}; mexe(); desenha() };
      td.ondblclick = async e => { e.preventDefault(); const l = D.linhas[+td.dataset.l], d = td.dataset.d; if (!l.noites) l.noites = {}; l.noites[d] = l.noites[d] || {}; const n = l.noites[d];
        const v = await formulario((l.turno === 'noite' || !l.turno ? 'Noite de ' : 'Dia ') + piFmt(d) + ' · ' + ptNome(l), [{ tipo: 'aviso', texto: 'Em branco usa o da linha (' + l.int.hi + '–' + l.int.hf + (ptSemInt(l) ? '' : ', ' + l.int.via) + ').' }, { id: 'hi', rotulo: 'Hora de início', valor: n.hi || '', ph: l.int.hi }, { id: 'hf', rotulo: 'Hora de fim', valor: n.hf || '', ph: l.int.hf }].concat(ptSemInt(l) ? [] : [{ id: 'via', tipo: 'select', rotulo: 'Via', opcoes: [{ v: '', t: 'A da linha (' + l.int.via + ')' }].concat(PI_VIAS.map(x => ({ v: x, t: x }))), valor: n.via || '' }]), 'Aplicar');
        if (!v) { desenha(); return } l.noites[d] = {}; ['hi', 'hf', 'via'].forEach(k => { if (String(v[k] || '').trim()) l.noites[d][k] = String(v[k]).trim() }); mexe(); desenha() } });
    W.querySelectorAll('[data-ed]').forEach(b => b.onclick = e => { e.stopPropagation(); editaLinha(+b.dataset.ed) });
  }
  async function editaLinha(i) {
    const novo = i == null, l = novo ? { id: ptUid(), tipo: 'rub', rub: '', des: '', frente: '', postes: '', ini: D.ini, fim: ptAdd(D.ini, 13), qt: '', un: '', tr: '', int: { via: 'VA', tp: 'I/CT', hi: '23:10', hf: '05:00', ei: '', si: '', pi: '', ef: '', sf: '', pf: '' }, noites: {} } : D.linhas[i], I = l.int || {};
    const w = janela(novo ? 'Nova linha do plano' : 'Linha do plano', true), c = w.corpo;
    const inp = (k, rot, val, ph, tp) => '<div><label>' + rot + '</label><input data-k="' + k + '" value="' + esc(val || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (tp ? ' type="' + tp + '"' : '') + (k === 'rub' ? ' list="ptRubL"' : '') + '></div>';
    const sel = (k, rot, ops, val) => '<div><label>' + rot + '</label><select data-k="' + k + '">' + ops.map(x => '<option' + (x === val ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>';
    c.innerHTML = '<style>.ptF2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.ptF3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 10px}</style>'
      + '<label>Tipo de linha</label><div><label class="chk"><input type="radio" name="ptT" value="rub"' + (l.tipo !== 'des' ? ' checked' : '') + '> Rubrica do contrato</label><label class="chk"><input type="radio" name="ptT" value="des"' + (l.tipo === 'des' ? ' checked' : '') + '> Designação de trabalho</label></div>'
      + '<div id="ptRb">' + inp('rub', 'Rubrica (escreve o código ou parte da descrição)', l.rub, RUB.length ? 'F-07.01…' : 'sem rubricas carregadas nesta obra') + '</div><datalist id="ptRubL">' + RUB.map(r => '<option value="' + esc(r.c) + '">' + esc(r.d + ' · ' + r.k) + '</option>').join('') + '</datalist>'
      + inp('des', 'Designação', l.des, 'ex.: Montagem de consolas Alfarelos–Ameal')
      + '<div class="ptF2">' + inp('frente', 'Frente / troço', l.frente, 'Alfarelos → Ameal') + inp('postes', 'Postes ou PK', l.postes, '198-27 a 199-13') + '</div>'
      + '<div class="ptF3">' + inp('ini', 'Início', l.ini, '', 'date') + inp('fim', 'Fim', l.fim, '', 'date') + '<div class="ptF2">' + inp('qt', 'Quantidade', l.qt) + inp('un', 'Unidade', l.un) + '</div></div>'
      + '<label>Quando se trabalha</label><div>' + PT_TURNOS.map(([k, t]) => '<label class="chk"><input type="radio" name="ptTu" value="' + k + '"' + ((l.turno || 'noite') === k ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div>'
      + '<h4 style="margin:14px 0 2px" id="ptIh">Interdição desta linha</h4><p class="hint" style="margin:0" id="ptIt">Vale para todos os dias marcados; cada dia pode mudar o horário ou a via.</p><div id="ptIb">'
      + '<div class="ptF3">' + sel('tp', 'Tipo', PI_TIPOS, I.tp) + sel('via', 'Via', PI_VIAS, I.via) + '<div class="ptF2">' + inp('hi', 'Início', I.hi, '23:10') + inp('hf', 'Fim', I.hf, '05:00') + '</div></div>'
      + '<div class="ptF3">' + inp('ei', 'Estação início', I.ei) + inp('si', 'Sinal', I.si) + inp('pi', 'Poste limite', I.pi) + '</div><div class="ptF3">' + inp('ef', 'Estação fim', I.ef) + inp('sf', 'Sinal', I.sf) + inp('pf', 'Poste limite', I.pf) + '</div>'
      + inp('tr', 'Trabalhos a executar (texto no PTI; em branco usa a rubrica ou a designação)', l.tr) + '</div>'
      + '<div class="bt">' + (novo ? '' : '<button class="perigo" id="ptDel" style="margin-right:auto">Tirar a linha</button><button id="ptDup">Duplicar</button>') + '<button class="n">Cancelar</button><button class="pri" id="ptLok">' + (novo ? 'Acrescentar' : 'Aplicar') + '</button></div>';
    const g = k => (c.querySelector('[data-k="' + k + '"]') || {}).value || '';
    const tipo = () => c.querySelector('input[name=ptT]:checked').value, turno = () => c.querySelector('input[name=ptTu]:checked').value;
    const mostra = () => { c.querySelector('#ptRb').style.display = tipo() === 'rub' ? '' : 'none'; const sem = turno() === 'sem';
      c.querySelector('#ptIh').textContent = sem ? 'Horário' : 'Interdição desta linha'; c.querySelector('#ptIt').textContent = sem ? 'Dias de trabalho sem interdição: não vão para o PTI.' : 'Vale para todos os dias marcados; cada dia pode mudar o horário ou a via.';
      c.querySelectorAll('#ptIb [data-k]').forEach(x => { if (!['hi', 'hf'].includes(x.dataset.k)) x.closest('div').style.display = sem ? 'none' : '' }) }; mostra();
    c.querySelectorAll('input[name=ptT]').forEach(x => x.onchange = mostra);
    c.querySelectorAll('input[name=ptTu]').forEach(x => x.onchange = () => { const h = c.querySelector('[data-k="hi"]'), f = c.querySelector('[data-k="hf"]'); if (x.value === 'noite' && h.value === '08:00' && f.value === '17:00') { h.value = '23:10'; f.value = '05:00' } else if (x.value !== 'noite' && h.value === '23:10' && f.value === '05:00') { h.value = '08:00'; f.value = '17:00' } mostra() });
    c.querySelector('[data-k="rub"]').onchange = () => { const r = RUB.find(x => x.c === g('rub').trim()); const de = c.querySelector('[data-k="des"]'); if (r && !de.value) de.value = r.d };
    c.querySelector('.n').onclick = w.fecha;
    if (!novo) { c.querySelector('#ptDel').onclick = async () => { if (!await confirmar('Tirar a linha «' + ptNome(l) + '» do plano? As noites marcadas nela também saem.', 'Tirar')) return; D.linhas.splice(i, 1); w.fecha(); mexe(); desenha() };
      c.querySelector('#ptDup').onclick = () => { const x = JSON.parse(JSON.stringify(l)); x.id = ptUid(); x.noites = {}; D.linhas.splice(i + 1, 0, x); w.fecha(); mexe(); desenha(); aviso('Linha duplicada (sem as noites).') } }
    c.querySelector('#ptLok').onclick = () => { const t = tipo();
      if (t === 'rub' && !g('rub').trim()) { aviso('Escolhe a rubrica.', true); return } if (t === 'des' && !g('des').trim()) { aviso('Escreve a designação do trabalho.', true); return }
      if (g('ini') && g('fim') && g('ini') > g('fim')) { aviso('A data de fim é anterior à de início.', true); return }
      if (piMin(g('hi')) == null || piMin(g('hf')) == null) { aviso('Horas da interdição no formato 00:00.', true); return }
      Object.assign(l, { turno: turno(), tipo: t, rub: t === 'rub' ? g('rub').trim() : '', des: g('des').trim(), frente: g('frente').trim(), postes: g('postes').trim(), ini: g('ini'), fim: g('fim'), qt: g('qt').trim(), un: g('un').trim(), tr: g('tr').trim(), int: { tp: g('tp'), via: g('via'), hi: g('hi').trim(), hf: g('hf').trim(), ei: g('ei').trim(), si: g('si').trim(), pi: g('pi').trim(), ef: g('ef').trim(), sf: g('sf').trim(), pf: g('pf').trim() } });
      if (novo) D.linhas.push(l); w.fecha(); mexe(); desenha() };
  }
  const guarda = async () => { try { st('a guardar…'); const row = { obra_id: o.id, tipo: 'pt', nome: 'Plano de trabalhos', dados: D, atualizado_em: new Date().toISOString() };
      if (id) await ok(sb.from('pedidos_interdicao').update(row).eq('id', id)); else id = (await ok(sb.from('pedidos_interdicao').insert(row).select('id')))[0].id;
      sujo = false; st('guardado'); aviso('Guardado.'); return true } catch (e) { aviso(erroTxt(e), true); st('não guardado'); return false } };
  async function preencher() {
    const todas = D.linhas.flatMap(l => Object.keys(l.noites || {})).sort(); if (!todas.length) { aviso('Ainda não há noites marcadas no plano.', true); return }
    const rasc = PIS.filter(x => x.tipo === 'pti' && piEnv(x.dados).estado === 'rascunho');
    const v = await formulario('Preencher o PTI a partir do plano', [{ tipo: 'aviso', texto: 'Junta as noites de todas as linhas no período escolhido. As noites que passam da meia-noite dividem-se como no PTI da IP, e as noites iguais (mesmo dia, horas, via, tipo e estações) ficam numa só linha. O PTI fica em rascunho, para reveres e enviares à fiscalização.' },
      { id: 'de', tipo: 'date', rotulo: 'De', valor: todas.find(d => d >= piIso(new Date())) || todas[0] }, { id: 'ate', tipo: 'date', rotulo: 'Até', valor: todas[todas.length - 1] },
      { id: 'dest', tipo: 'select', rotulo: 'Para', opcoes: [{ v: '', t: 'Um PTI novo' }].concat(rasc.map(x => ({ v: x.id, t: 'Substituir no rascunho «' + x.nome + '» as noites que vieram do plano' }))), valor: '' }], 'Preencher');
    if (!v) return; if (!v.de || !v.ate || v.de > v.ate) { aviso('Período inválido.', true); return }
    if (sujo && !await guarda()) return;
    const rows = ptParaPTI(D, v.de, v.ate); if (!rows.length) { aviso('Não há noites marcadas nesse período.', true); return }
    try { if (v.dest) { const P = PIS.find(x => x.id === v.dest), d = JSON.parse(JSON.stringify(P.dados || {})); d.rows = piOrd((d.rows || []).filter(r => !(r.pt && r.ptd >= v.de && r.ptd <= v.ate)).concat(rows));
        await ok(sb.from('pedidos_interdicao').update({ dados: d, atualizado_em: new Date().toISOString() }).eq('id', P.id)) }
      else await ok(sb.from('pedidos_interdicao').insert({ obra_id: o.id, tipo: 'pti', nome: 'PTI ' + o.nome + ' ' + piFmt(v.de).slice(3) + ' a ' + piFmt(v.ate).slice(3), dados: { rows, origem: 'Plano de trabalhos', envio: { versao: 1, estado: 'rascunho' } } }));
      await piCarrega(o); desenha(); aviso(rows.length + ' período' + (rows.length === 1 ? '' : 's') + ' no PTI (rascunho). Revê-o em «PTI» e envia-o à fiscalização.') } catch (e) { aviso(erroTxt(e), true) }
  }
  function imprime() {
    const dias = ptDias(D.ini, D.fim), M = ptEstados(), cor = { pti: '#fff', enviada: '#9aa3ad', recusada: '#c0392b', aprovada: '#2F6B4F', alterada: '#c58a00', cortada: '#c0392b' };
    const sems = []; dias.forEach(d => { const w = piSemana(d), k = w.s + '/' + w.a; if (!sems.length || sems[sems.length - 1].k !== k) sems.push({ k, s: w.s, n: 0 }); sems[sems.length - 1].n++ });
    const html = '<div class="piF"><h1>Plano de trabalhos · ' + esc(o.nome || '') + ' · ' + piFmt(D.ini) + ' a ' + piFmt(D.fim) + '</h1><table style="table-layout:fixed;font-size:8px"><thead><tr><th style="width:150px">Trabalho</th><th style="width:60px">Frente</th>' + sems.map(s => '<th colspan="' + s.n + '">S' + s.s + '</th>').join('') + '</tr><tr><th></th><th></th>' + dias.map(d => '<th style="padding:0">' + piD(d).getDate() + '</th>').join('') + '</tr></thead><tbody>'
      + D.linhas.map(l => '<tr><td style="white-space:normal">' + esc(ptNome(l)) + '</td><td style="white-space:normal">' + esc(l.frente || '') + '</td>' + dias.map(d => { const n = (l.noites || {})[d], m = M[l.id + '|' + d], b = l.ini && l.fim && d >= l.ini && d <= l.fim;
        return '<td style="padding:0;text-align:center;' + (b ? 'background:#eee' : '') + '">' + (n ? '<span style="display:inline-block;width:8px;height:8px;border:1px solid #333;background:' + (m ? cor[m.st] : '#F9D115') + '"></span>' : '') + '</td>' }).join('') + '</tr>').join('') + '</tbody></table>'
      + '<p style="font-size:8px">■ amarelo: marcada · cinzento: enviada à fiscalização · verde: aprovada · laranja: horário alterado · vermelho: cortada. Barra cinzenta: datas do trabalho.</p></div>';
    const w = window.open('', '_blank'); if (!w) { aviso('O navegador bloqueou a janela de impressão.', true); return }
    w.document.write(piDocHtml(html, true, 'Plano de trabalhos', true).replace('size:A4 landscape', 'size:A3 landscape')); w.document.close();
  }
  let vista = 'plano';
  const mostraVista = v => { vista = v; $o('#ptV1').classList.toggle('on', v === 'plano'); $o('#ptV2').classList.toggle('on', v === 'micro'); $o('#ptV3').classList.toggle('on', v === 'exec'); if (v === 'exec') { $o('#ptTbP').style.display = 'none'; $o('#ptLg').style.display = 'none'; ptExec(o, $o('#ptW')); return } $o('#ptTbP').style.display = v === 'plano' ? 'contents' : 'none'; $o('#ptLg').style.display = v === 'plano' ? '' : 'none'; if (v === 'plano') desenha(); else ptMicro(o, D, $o('#ptW'), () => sujo) };
  $o('#ptV1').onclick = () => mostraVista('plano');
  $o('#ptV2').onclick = async () => { if (sujo && !await guarda()) return; mostraVista('micro') };
  $o('#ptV3').onclick = async () => { if (sujo && !await guarda()) return; mostraVista('exec') };
  desenha();
  $o('#ptI').onchange = e => { D.ini = e.target.value; mexe(); desenha() };
  $o('#ptF').onchange = e => { D.fim = e.target.value; mexe(); desenha() };
  $o('#ptAdd').onclick = () => editaLinha(null);
  $o('#ptPti').onclick = preencher; $o('#ptPr').onclick = imprime; $o('#ptOk').onclick = guarda;
  $o('#ptX').onclick = async () => { if (sujo) { const r = await confirmar('Há alterações por guardar. Guardar antes de fechar? (Cancelar volta ao plano.)', 'Guardar e fechar'); if (!r || !await guarda()) return } ov.remove(); refaz && refaz() };
}

/* ---------- dia a dia por equipa (micro) ----------
   Tarefas em plano_tarefas (uma linha por equipa × dia × trabalho). As equipas, as pessoas e a escala vêm da Produção (dados_apps 'producao', só leitura). */
const PT_MICRO_CSS = '#ptEd .mc{padding:10px 14px}#ptEd .mcTb{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}#ptEd .mcTb input[type=date],#ptEd .mcTb select{width:auto}'
  + '#ptEd table.mcG{border-collapse:separate;border-spacing:0;width:100%;table-layout:fixed;font-size:12.5px}#ptEd .mcG th,#ptEd .mcG td{border:1px solid var(--rule);border-width:0 0 1px 1px;vertical-align:top;padding:5px}#ptEd .mcG th{background:var(--sheet);font-size:11.5px;color:var(--muted);font-weight:600;position:sticky;top:0;z-index:2}#ptEd .mcG th.hj{color:var(--ink);box-shadow:inset 0 -3px 0 var(--brand)}'
  + '#ptEd .mcG td.eq{background:var(--sheet);width:170px}#ptEd .mcG td.fds,#ptEd .mcG th.fds{background:var(--soft)}#ptEd .mcG tr.pl td{background:color-mix(in srgb,var(--brand) 7%,var(--paper))}'
  + '#ptEd .tk{display:block;width:100%;text-align:left;border:1px solid var(--rule);background:var(--sheet);border-radius:8px;padding:4px 6px;margin:0 0 4px;font-size:12px;line-height:1.3;cursor:pointer}#ptEd .tk:hover{border-color:var(--muted)}#ptEd .tk small{display:block;color:var(--muted);font-size:11px}#ptEd .tk .nt{width:9px;height:9px;border-radius:3px;margin-right:4px}'
  + '#ptEd .tk.lp{background:transparent;border-style:dashed}#ptEd .tk.ja{opacity:.55}#ptEd .add{border:1px dashed var(--rule);background:transparent;border-radius:8px;width:100%;padding:2px;color:var(--muted);font-size:12px}#ptEd .eqN{font-weight:600}#ptEd .eqS{font-size:11px;color:var(--muted)}#ptEd .pes{font-size:10.5px;color:var(--muted);margin-bottom:3px}';
const ptSegunda = iso => { const d = piD(iso), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return piIso(d) };
async function ptProducao(o) {
  try { const r = await ok(sb.from('dados_apps').select('dados').eq('obra_id', o.id).eq('app', 'producao')); const st = ((r[0] || {}).dados || {}).st || {};
    return { equipas: st.equipas || [], mo: st.mo || [], escala: st.escala || [] } } catch (e) { return { equipas: [], mo: [], escala: [] } }
}
async function ptMedicao(o) {
  try { const r = await ok(sb.from('dados_apps').select('dados').eq('obra_id', o.id).eq('app', 'medicao')); const z = ((r[0] || {}).dados || {}).resumo || {};
    return { nomes: z.nomes || [], falta: z.falta || null, pecas: z.pecas || {} } } catch (e) { return { nomes: [], falta: null, pecas: {} } }
}
/* material das montagens que faltam nos postes escolhidos (menos as que se tiraram), mais as peças acrescentadas à mão */
function ptMatCalc(MED, mat) {
  const fora = new Set(mat.fora || []), soma = new Map();
  (mat.postes || []).forEach(p => ((MED.falta || {})[p] || []).forEach(e => { if (fora.has(e.k)) return; e.m.forEach(([cod, u, q]) => { const k = cod + '|' + u, x = soma.get(k) || { cod, u, dg: MED.pecas[cod] || (e.k[0] === 'P' ? 'Poste/viga' : ''), calc: 0 }; x.calc += q; soma.set(k, x) }) }));
  return [...soma.values()].map(x => Object.assign(x, { calc: +x.calc.toFixed(3) })).sort((a, b) => a.cod.localeCompare(b.cod, 'pt', { numeric: true }));
}
async function ptMicro(o, D, W) {
  const M = ptMicro.st = ptMicro.st || { ini: ptSegunda(piIso(new Date())), n: 7 };
  W.innerHTML = '<div class="vazio">A carregar as equipas e as tarefas…</div>';
  const P = await ptProducao(o), MED = await ptMedicao(o), moN = Object.fromEntries(P.mo.map(m => [m.id, m.nome]));
  let T = [];
  const carrega = async () => { const fim = ptAdd(M.ini, M.n - 1); try { T = await ok(sb.from('plano_tarefas').select('*').eq('obra_id', o.id).gte('data', M.ini).lte('data', fim).order('data')) } catch (e) { T = []; aviso(erroTxt(e), true) } };
  const eqNome = id => (P.equipas.find(e => e.id === id) || {}).nome || '';
  const defHoras = (l, d) => { const n = (l.noites || {})[d] || {}, I = l.int || {}; return { hi: n.hi || I.hi || '', hf: n.hf || I.hf || '' } };
  async function formTarefa(t, novo) {
    const w = janela(novo ? 'Nova tarefa' : 'Tarefa', true), c = w.corpo;
    const inp = (k, rot, v, tp, ph) => '<div><label>' + rot + '</label><input data-k="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (tp ? ' type="' + tp + '"' : '') + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></div>';
    c.innerHTML = '<style>.mcF2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.mcF3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 10px}</style>'
      + '<div class="mcF2"><div><label>Equipa</label><select data-k="equipa_ref"><option value="">— sem equipa —</option>' + P.equipas.map(e => '<option value="' + esc(e.id) + '"' + (e.id === t.equipa_ref ? ' selected' : '') + '>' + esc(e.nome) + (e.turno ? ' (' + esc(e.turno) + ')' : '') + '</option>').join('') + '</select></div>'
      + '<div><label>Turno</label><select data-k="turno">' + PT_TURNOS.map(([k, x]) => '<option value="' + k + '"' + (k === (t.turno || 'noite') ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div>'
      + '<div class="mcF3">' + inp('data', 'Dia', t.data, 'date') + inp('hi', 'Início', t.hi, '', '23:10') + inp('hf', 'Fim', t.hf, '', '05:00') + '</div>'
      + inp('titulo', 'Trabalho', t.titulo) + '<div class="mcF2">' + inp('rubrica', 'Rubrica (opcional)', t.rubrica) + inp('postes', 'Postes ou PK', t.postes) + '</div>'
      + '<div class="mcF2">' + inp('qt', 'Quantidade prevista', t.qt) + inp('un', 'Unidade', t.un) + '</div>'
      + '<h4 style="margin:14px 0 4px">Material para a execução</h4><div id="tkMat"></div>'
      + '<label>Notas para a equipa</label><textarea data-k="notas" rows="2">' + esc(t.notas || '') + '</textarea>'
      + '<div class="bt">' + (novo ? '' : '<button class="perigo" id="tkDel" style="margin-right:auto">Apagar</button><button id="tkDup">Duplicar para o dia seguinte</button>') + '<button class="n">Cancelar</button><button class="pri" id="tkOk">' + (novo ? 'Criar' : 'Guardar') + '</button></div>';
    const g = k => (c.querySelector('[data-k="' + k + '"]') || {}).value || '';
    const mat = JSON.parse(JSON.stringify(t.material || { postes: [], fora: [], ed: {}, extra: [] })); mat.ed = mat.ed || {}; mat.extra = mat.extra || []; mat.fora = mat.fora || []; mat.postes = mat.postes || [];
    const matItens = () => ptMatCalc(MED, mat).map(x => Object.assign({}, x, { q: mat.ed[x.cod + '|' + x.u] != null ? mat.ed[x.cod + '|' + x.u] : x.calc })).concat(mat.extra.map(x => Object.assign({ man: true }, x)));
    function desenhaMat() { const box = c.querySelector('#tkMat');
      if (!MED.falta) { box.innerHTML = '<p class="hint">A lista de material vem da Medição desta obra. Abre a Medição e guarda-a uma vez para ficar disponível aqui. Entretanto podes acrescentar peças à mão.</p>' + extraHtml(); ligaExtra(); return }
      const els = new Map(); mat.postes.forEach(p => ((MED.falta || {})[p] || []).forEach(e => { const x = els.get(e.k) || { k: e.k, t: e.t, c: e.c, d: e.d, q: 0, n: 0 }; x.q += e.q; x.n++; els.set(e.k, x) }));
      const it = matItens();
      box.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button id="tkPs">Escolher postes…</button><span class="hint">' + (mat.postes.length ? mat.postes.length + ' poste' + (mat.postes.length === 1 ? '' : 's') + ': ' + esc(mat.postes.slice(0, 12).join(', ') + (mat.postes.length > 12 ? '…' : '')) : 'Escolhe os postes da tarefa para ver as montagens que faltam e o material.') + '</span></div>'
        + (els.size ? '<div class="hint" style="margin:8px 0 2px">Montagens e elementos que faltam nestes postes (tira os que não são para esta tarefa):</div><div style="max-height:170px;overflow:auto;border:1px solid var(--rule);border-radius:8px;padding:4px 8px">' + [...els.values()].sort((a, b) => a.c.localeCompare(b.c, 'pt', { numeric: true })).map(e => '<label class="chk" style="display:flex;gap:6px"><input type="checkbox" data-el="' + esc(e.k) + '"' + (mat.fora.includes(e.k) ? '' : ' checked') + '> <span><b>' + esc(e.c) + '</b> ' + esc(e.d || e.t) + ' · ' + (+e.q.toFixed(3)) + ' em ' + e.n + ' poste' + (e.n === 1 ? '' : 's') + '</span></label>').join('') + '</div>' : '')
        + (it.length ? '<table style="margin-top:8px;font-size:12px"><thead><tr><th>Código</th><th>Designação</th><th>Un</th><th style="text-align:right">Calculado</th><th style="width:90px">A levar</th></tr></thead><tbody>' + it.map(x => '<tr><td>' + esc(x.cod) + '</td><td>' + esc(x.dg || '') + (x.man ? ' <span class="hint">(à mão)</span>' : '') + '</td><td>' + esc(x.u || '') + '</td><td style="text-align:right">' + (x.man ? '' : x.calc) + '</td><td>' + (x.man ? '<span>' + x.q + '</span> <button class="sm" data-xdel="' + esc(x.cod) + '">✕</button>' : '<input data-q="' + esc(x.cod + '|' + x.u) + '" value="' + x.q + '" style="width:80px">') + '</td></tr>').join('') + '</tbody></table>' : '')
        + extraHtml();
      box.querySelector('#tkPs').onclick = escolhePostes;
      box.querySelectorAll('[data-el]').forEach(x => x.onchange = () => { const k = x.dataset.el; mat.fora = mat.fora.filter(y => y !== k); if (!x.checked) mat.fora.push(k); desenhaMat() });
      box.querySelectorAll('[data-q]').forEach(x => x.onchange = () => { const v = Number(String(x.value).replace(',', '.')); if (isNaN(v)) { aviso('Quantidade inválida.', true); return } mat.ed[x.dataset.q] = v });
      ligaExtra() }
    const extraHtml = () => '<div style="display:flex;gap:6px;align-items:end;margin-top:8px"><div style="flex:1"><label>Peça à mão (código ou designação)</label><input id="tkXc" list="tkPecL"></div><div style="width:90px"><label>Qtd</label><input id="tkXq"></div><button id="tkXa">+ Peça</button></div><datalist id="tkPecL">' + Object.entries(MED.pecas || {}).slice(0, 3000).map(([k, d]) => '<option value="' + esc(k) + '">' + esc(d) + '</option>').join('') + '</datalist>';
    function ligaExtra() { const box = c.querySelector('#tkMat'); box.querySelector('#tkXa').onclick = () => { const cod = box.querySelector('#tkXc').value.trim(), q = Number(String(box.querySelector('#tkXq').value).replace(',', '.')); if (!cod || !(q > 0)) { aviso('Escreve a peça e a quantidade.', true); return } mat.extra.push({ cod, dg: (MED.pecas || {})[cod] || '', u: 'un', q }); desenhaMat() };
      box.querySelectorAll('[data-xdel]').forEach(b => b.onclick = () => { mat.extra = mat.extra.filter(x => x.cod !== b.dataset.xdel); desenhaMat() }) }
    async function escolhePostes() {
      const w2 = janela('Postes da tarefa', true), c2 = w2.corpo, N = MED.nomes.length ? MED.nomes : Object.keys(MED.falta || {}), sel = new Set(mat.postes);
      c2.innerHTML = '<div style="display:flex;gap:6px;align-items:end;flex-wrap:wrap"><div><label>De</label><select id="psDe">' + N.map(n => '<option>' + esc(n) + '</option>').join('') + '</select></div><div><label>Até</label><select id="psAte">' + N.map((n, i) => '<option' + (i === N.length - 1 ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div><button id="psInt">Marcar o intervalo</button><button id="psNen">Nenhum</button></div>'
        + '<div id="psL" style="max-height:52vh;overflow:auto;margin-top:8px;columns:3"></div><div class="bt"><button class="n">Cancelar</button><button class="pri" id="psOk">Aplicar</button></div>';
      const lista = () => { c2.querySelector('#psL').innerHTML = N.map(n => { const f = ((MED.falta || {})[n] || []).length; return '<label class="chk" style="display:block"><input type="checkbox" data-ps="' + esc(n) + '"' + (sel.has(n) ? ' checked' : '') + '> ' + esc(n) + ' <span class="hint">' + (f ? f + ' por fazer' : 'feito') + '</span></label>' }).join(''); c2.querySelectorAll('[data-ps]').forEach(x => x.onchange = () => { x.checked ? sel.add(x.dataset.ps) : sel.delete(x.dataset.ps) }) }; lista();
      c2.querySelector('#psInt').onclick = () => { let a = N.indexOf(c2.querySelector('#psDe').value), b = N.indexOf(c2.querySelector('#psAte').value); if (a > b) [a, b] = [b, a]; N.slice(a, b + 1).forEach(n => sel.add(n)); lista() };
      c2.querySelector('#psNen').onclick = () => { sel.clear(); lista() };
      c2.querySelector('.n').onclick = w2.fecha;
      c2.querySelector('#psOk').onclick = () => { mat.postes = N.filter(n => sel.has(n)); const pe = c.querySelector('[data-k="postes"]'); if (mat.postes.length) pe.value = mat.postes.length > 3 ? mat.postes[0] + ' a ' + mat.postes[mat.postes.length - 1] + ' (' + mat.postes.length + ')' : mat.postes.join(', '); w2.fecha(); desenhaMat() };
    }
    desenhaMat();
    const matEls = () => { const fora = new Set(mat.fora); const o = []; mat.postes.forEach(p => ((MED.falta || {})[p] || []).forEach(e => { if (!fora.has(e.k)) o.push({ p, k: e.k, c: e.c, d: e.d, q: e.q, m: e.m }) })); return o };
    const lerCampos = () => ({ material: (mat.postes.length || mat.extra.length) ? Object.assign({}, mat, { els: matEls(), itens: matItens().filter(x => x.q > 0).map(x => ({ cod: x.cod, dg: x.dg, u: x.u, q: x.q })) }) : null, equipa_ref: g('equipa_ref') || null, equipa_nome: eqNome(g('equipa_ref')) || null, turno: g('turno'), data: g('data'), hi: g('hi').trim() || null, hf: g('hf').trim() || null, titulo: g('titulo').trim(), rubrica: g('rubrica').trim() || null, postes: g('postes').trim() || null, qt: g('qt').trim() === '' ? null : Number(String(g('qt')).replace(',', '.')), un: g('un').trim() || null, notas: g('notas').trim() || null });
    c.querySelector('.n').onclick = w.fecha;
    c.querySelector('#tkOk').onclick = async () => { const x = lerCampos();
      if (!x.titulo) { aviso('Escreve o trabalho.', true); return } if (!ptOkData(x.data)) { aviso('Escolhe o dia.', true); return } if (x.qt != null && isNaN(x.qt)) { aviso('Quantidade inválida.', true); return }
      try { x.atualizado_em = new Date().toISOString();
        if (novo) await ok(sb.from('plano_tarefas').insert(Object.assign({ obra_id: o.id, linha_id: t.linha_id || null }, x))); else await ok(sb.from('plano_tarefas').update(x).eq('id', t.id));
        w.fecha(); await carrega(); desenhaM() } catch (e) { aviso(erroTxt(e), true) } };
    if (!novo) {
      c.querySelector('#tkDel').onclick = async () => { if (!await confirmar('Apagar a tarefa «' + t.titulo + '» de ' + piFmt(t.data) + '?', 'Apagar')) return; try { await ok(sb.from('plano_tarefas').delete().eq('id', t.id)); w.fecha(); await carrega(); desenhaM() } catch (e) { aviso(erroTxt(e), true) } };
      c.querySelector('#tkDup').onclick = async () => { const x = lerCampos(); x.data = ptAdd(x.data, 1); try { await ok(sb.from('plano_tarefas').insert(Object.assign({ obra_id: o.id, linha_id: t.linha_id || null }, x))); w.fecha(); await carrega(); desenhaM(); aviso('Tarefa copiada para ' + piFmt(x.data) + '.') } catch (e) { aviso(erroTxt(e), true) } };
    }
  }
  function desenhaM() {
    const dias = ptDias(M.ini, ptAdd(M.ini, M.n - 1)), hj = piIso(new Date()), E = ptEstados(), fds = d => { const x = piD(d).getDay(); return x === 0 || x === 6 };
    const eqs = P.equipas.map(e => ({ id: e.id, nome: e.nome, e })).concat(T.some(t => !t.equipa_ref || !P.equipas.some(e => e.id === t.equipa_ref)) ? [{ id: '', nome: 'Sem equipa' }] : []);
    const chip = t => { const m = t.linha_id ? E[t.linha_id + '|' + t.data] : null;
      return '<button class="tk" data-tk="' + t.id + '">' + (t.turno !== 'sem' ? '<i class="nt ' + (m ? PT_ST[m.st][1] : '') + '" title="' + (m ? PT_ST[m.st][0] : 'Interdição ainda não está em nenhum PTI') + '"></i>' : '') + esc(t.titulo) + '<small>' + esc([t.postes, (t.hi || '') + (t.hf ? '–' + t.hf : ''), t.qt != null ? t.qt + ' ' + (t.un || '') : '', t.material && t.material.itens && t.material.itens.length ? t.material.itens.length + ' peças' : ''].filter(x => String(x || '').trim()).join(' · ')) + '</small></button>' };
    let h = '<div class="mc"><div class="mcTb"><button id="mcAnt">◀</button><input type="date" id="mcIni" value="' + M.ini + '"><button id="mcSeg">▶</button><button id="mcHoje">Esta semana</button><select id="mcN"><option value="7"' + (M.n === 7 ? ' selected' : '') + '>7 dias</option><option value="14"' + (M.n === 14 ? ' selected' : '') + '>14 dias</option></select><span class="sp" style="flex:1"></span><button id="mcPr">Imprimir</button></div>'
      + (P.equipas.length ? '' : '<p class="hint">Não há equipas na Produção desta obra (MO e EQ › Escala). As tarefas ficam «sem equipa» até as criares lá.</p>')
      + '<table class="mcG"><thead><tr><th style="width:170px">Equipa</th>' + dias.map(d => { const x = piD(d); return '<th class="' + (fds(d) ? 'fds ' : '') + (d === hj ? 'hj' : '') + '">' + 'Dom,Seg,Ter,Qua,Qui,Sex,Sáb'.split(',')[x.getDay()] + ' ' + x.getDate() + '/' + (x.getMonth() + 1) + '</th>' }).join('') + '</tr></thead><tbody>'
      + '<tr class="pl"><td class="eq"><div class="eqN">Do plano</div><div class="eqS">trabalhos marcados no plano para esse dia; clica para criar a tarefa</div></td>' + dias.map(d => '<td class="' + (fds(d) ? 'fds' : '') + '">' + (D.linhas || []).filter(l => (l.noites || {})[d]).map(l => { const n = T.filter(t => t.linha_id === l.id && t.data === d).length, m = E[l.id + '|' + d];
          return '<button class="tk lp' + (n ? ' ja' : '') + '" data-lp="' + l.id + '" data-d="' + d + '">' + (ptSemInt(l) ? '' : '<i class="nt ' + (m ? PT_ST[m.st][1] : '') + '"></i>') + esc(ptNome(l)) + '<small>' + esc([l.frente, (l.turno === 'dia' ? 'dia' : ptSemInt(l) ? 'sem interdição' : 'noite')].filter(Boolean).join(' · ')) + (n ? ' · ✓ ' + n + ' tarefa' + (n === 1 ? '' : 's') : '') + '</small></button>' }).join('') + '</td>').join('') + '</tr>'
      + eqs.map(q => '<tr><td class="eq"><div class="eqN">' + esc(q.nome) + '</div>' + (q.e ? '<div class="eqS">' + esc([q.e.turno, q.e.lider ? 'líder: ' + (moN[q.e.lider] || '') : '', (q.e.pessoas || []).length + ' pessoas'].filter(Boolean).join(' · ')) + '</div>' : '') + '</td>'
        + dias.map(d => { const ts = T.filter(t => (q.id ? t.equipa_ref === q.id : (!t.equipa_ref || !P.equipas.some(e => e.id === t.equipa_ref))) && t.data === d), esc2 = q.id ? new Set(P.escala.filter(x => x.equipaId === q.id && x.data === d).map(x => x.moId)).size : 0;
          return '<td class="' + (fds(d) ? 'fds' : '') + '">' + (esc2 ? '<div class="pes">' + esc2 + ' na escala</div>' : '') + ts.map(chip).join('') + (q.id ? '<button class="add" data-add="' + esc(q.id) + '" data-d="' + d + '">+</button>' : '') + '</td>' }).join('') + '</tr>').join('')
      + '</tbody></table></div>';
    W.innerHTML = h;
    const q = s => W.querySelector(s);
    q('#mcAnt').onclick = async () => { M.ini = ptAdd(M.ini, -7); await carrega(); desenhaM() };
    q('#mcSeg').onclick = async () => { M.ini = ptAdd(M.ini, 7); await carrega(); desenhaM() };
    q('#mcHoje').onclick = async () => { M.ini = ptSegunda(piIso(new Date())); await carrega(); desenhaM() };
    q('#mcIni').onchange = async e => { if (!ptOkData(e.target.value)) return; M.ini = ptSegunda(e.target.value); await carrega(); desenhaM() };
    q('#mcN').onchange = async e => { M.n = +e.target.value; await carrega(); desenhaM() };
    q('#mcPr').onclick = () => imprimeM(dias, eqs);
    W.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => formTarefa(T.find(t => t.id === b.dataset.tk), false));
    W.querySelectorAll('[data-add]').forEach(b => b.onclick = () => formTarefa({ equipa_ref: b.dataset.add, data: b.dataset.d, turno: (P.equipas.find(e => e.id === b.dataset.add) || {}).turno === 'dia' ? 'dia' : 'noite', titulo: '' }, true));
    W.querySelectorAll('[data-lp]').forEach(b => b.onclick = () => { const l = D.linhas.find(x => x.id === b.dataset.lp), d = b.dataset.d, tu = l.turno || 'noite', hs = defHoras(l, d);
      const eq = P.equipas.find(e => (e.turno || 'noite') === (tu === 'sem' ? 'dia' : tu)) || P.equipas[0] || {};
      formTarefa({ linha_id: l.id, equipa_ref: eq.id || '', data: d, turno: tu, hi: hs.hi, hf: hs.hf, titulo: l.tr || ptNome(l), rubrica: l.rub || '', postes: l.postes || '', un: l.un || '' }, true) });
  }
  function imprimeM(dias, eqs) {
    const html = '<div class="piF"><h1>Plano diário por equipa · ' + esc(o.nome || '') + ' · ' + piFmt(dias[0]) + ' a ' + piFmt(dias[dias.length - 1]) + '</h1><table style="table-layout:fixed"><thead><tr><th style="width:90px">Equipa</th>' + dias.map(d => '<th>' + piFmt(d) + '</th>').join('') + '</tr></thead><tbody>'
      + eqs.map(q => '<tr><td><b>' + esc(q.nome) + '</b></td>' + dias.map(d => '<td style="vertical-align:top">' + T.filter(t => (q.id ? t.equipa_ref === q.id : !t.equipa_ref) && t.data === d).map(t => '<div style="margin-bottom:4px"><b>' + esc(t.titulo) + '</b><br>' + esc([t.postes, (t.hi || '') + (t.hf ? '–' + t.hf : ''), t.qt != null ? t.qt + ' ' + (t.un || '') : ''].filter(x => String(x || '').trim()).join(' · ')) + (t.notas ? '<br><i>' + esc(t.notas) + '</i>' : '') + (t.material && t.material.itens && t.material.itens.length ? '<br><span style="font-size:8.5px">' + t.material.itens.map(x => esc(x.cod) + ' ' + esc((x.dg || '').slice(0, 28)) + ' ×' + x.q + (x.u && x.u !== 'un' ? ' ' + esc(x.u) : '')).join('<br>') + '</span>' : '') + '</div>').join('') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    const w = window.open('', '_blank'); if (!w) { aviso('O navegador bloqueou a janela de impressão.', true); return } w.document.write(piDocHtml(html, true, 'Plano diário por equipa', true)); w.document.close();
  }
  await carrega(); desenhaM();
}


/* ---------- executado registado no telemóvel: validação e aprovação do material ----------
   execucoes: uma linha por poste × montagem. Validar: administrador, diretor ou encarregado (o que estes registam já vem validado).
   Material: só o administrador aprova; a Medição e os Materiais vão buscar o que foi validado/aprovado. */
async function ptExec(o, W) {
  W.innerHTML = '<div class="vazio">A carregar o executado…</div>';
  const admin = S.eu && S.eu.papel === 'administrador';
  let X = [], P = {};
  const carrega = async () => { try { X = await ok(sb.from('execucoes').select('*').eq('obra_id', o.id).order('registado_em', { ascending: false }).limit(1500));
      const ids = [...new Set(X.flatMap(x => [x.registado_por, x.validado_por]).filter(Boolean))]; if (ids.length) (await ok(sb.from('pessoas').select('id,nome').in('id', ids))).forEach(p => P[p.id] = p.nome) } catch (e) { X = []; W.innerHTML = '<div class="vazio">' + esc(erroTxt(e)) + '</div>'; return false } return true };
  const nm = id => P[id] || '—', grupo = arr => { const g = new Map(); arr.forEach(x => { const k = x.data + '|' + (x.registado_por || '') + '|' + (x.tarefa_id || ''); if (!g.has(k)) g.set(k, []); g.get(k).push(x) }); return [...g.values()] };
  async function fotoUrl(path) { const u = await sb.storage.from('fotos').createSignedUrl(path, 3600); return u.error ? '' : u.data.signedUrl }
  async function desenha() {
    const pv = X.filter(x => x.estado === 'por_validar'), pm = X.filter(x => x.estado === 'validado' && x.mat_estado === 'por_aprovar'), hist = X.filter(x => x.estado !== 'por_validar').slice(0, 60);
    const linha = x => '<tr><td>' + esc(x.estrutura) + '</td><td><b>' + esc(x.rotulo || x.elemento) + '</b> <span class="hint">' + esc(x.descricao || '') + '</span></td><td>' + (+x.pct >= 100 ? 'Feito' : x.pct + ' %') + '</td>' + (x.estado === 'por_validar' ? '<td style="white-space:nowrap"><button class="sm" data-vx="' + x.id + '">Validar</button> <button class="sm" data-dx="' + x.id + '">Devolver</button></td>' : '<td>' + (x.estado === 'devolvido' ? '<span class="pill er">Devolvido</span>' : '<span class="pill on">Validado</span>') + '</td>') + '</tr>';
    let h = '<div class="mc"><h3 style="margin:4px 0 8px">Por validar (' + pv.length + ')</h3>' + (pv.length ? grupo(pv).map(g => { const x0 = g[0], fs = [...new Set(g.flatMap(x => x.fotos || []))];
        return '<div class="card" style="margin-bottom:10px;padding:10px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + piFmt(x0.data) + '</b><span class="hint">registado por ' + esc(nm(x0.registado_por)) + ' em ' + esc(new Date(x0.registado_em).toLocaleString('pt-PT')) + '</span><span class="sp" style="flex:1"></span><button class="pri" data-vg="' + g.map(x => x.id).join(',') + '">Validar todos (' + g.length + ')</button></div>'
          + (x0.nota ? '<p class="hint" style="white-space:pre-wrap;margin:6px 0">' + esc(x0.nota) + '</p>' : '') + (fs.length ? '<div class="fx" data-fotos="' + esc(fs.join('|')) + '" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"></div>' : '')
          + '<table style="font-size:12.5px"><tbody>' + g.map(linha).join('') + '</tbody></table></div>' }).join('') : '<p class="hint">Nada por validar.</p>');
    h += '<h3 style="margin:18px 0 8px">Material por aprovar (' + pm.length + ' registos)</h3>' + (!pm.length ? '<p class="hint">Nada por aprovar.</p>' : !admin ? '<p class="hint">O material é aprovado pelo administrador.</p>' : grupo(pm).map(g => { const soma = new Map(); g.forEach(x => (x.mat || []).forEach(([c, u, q]) => { const k = c + '|' + u; soma.set(k, (soma.get(k) || 0) + (+q || 0)) }));
        const ids = g.map(x => x.id).join(',');
        return '<div class="card" style="margin-bottom:10px;padding:10px" data-mg="' + ids + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + piFmt(g[0].data) + '</b><span class="hint">' + esc([...new Set(g.map(x => x.estrutura))].join(', ')) + ' · ' + esc(nm(g[0].registado_por)) + '</span><span class="sp" style="flex:1"></span><button class="pri" data-am="' + ids + '">Aprovar o material</button></div>'
          + '<table style="font-size:12.5px;margin-top:6px"><thead><tr><th>Código</th><th>Un</th><th style="text-align:right">Proposto</th><th style="width:100px">Aprovado</th><th>Motivo (se mudar)</th></tr></thead><tbody>' + [...soma.entries()].sort().map(([k, q]) => { const i = k.lastIndexOf('|'); return '<tr><td>' + esc(k.slice(0, i)) + '</td><td>' + esc(k.slice(i + 1)) + '</td><td style="text-align:right">' + (+q.toFixed(3)) + '</td><td><input data-mq="' + esc(k) + '" value="' + (+q.toFixed(3)) + '" style="width:90px"></td><td><input data-mm="' + esc(k) + '" placeholder="ex.: peça partida"></td></tr>' }).join('') + '</tbody></table></div>' }).join(''));
    h += '<details style="margin-top:18px"><summary>Últimos validados e devolvidos (' + hist.length + ')</summary><table style="font-size:12.5px;margin-top:6px"><tbody>' + hist.map(x => '<tr><td>' + piFmt(x.data) + '</td>' + linha(x).slice(4) + '<td class="hint">' + (x.mat_estado === 'aprovado' ? 'material aprovado' : '') + (x.medicao_em ? ' · na Medição' : '') + '</td></tr>').join('') + '</tbody></table></details></div>';
    W.innerHTML = h;
    W.querySelectorAll('[data-fotos]').forEach(async d => { for (const p of d.dataset.fotos.split('|')) { const u = await fotoUrl(p); if (u) d.insertAdjacentHTML('beforeend', '<a href="' + u + '" target="_blank"><img src="' + u + '" style="height:72px;border-radius:6px"></a>') } });
    const valida = async ids => { try { await ok(sb.from('execucoes').update({ estado: 'validado', validado_por: S.eu.id, validado_em: new Date().toISOString() }).in('id', ids)); aviso(ids.length + ' validado' + (ids.length === 1 ? '' : 's') + '.'); await carrega(); desenha() } catch (e) { aviso(erroTxt(e), true) } };
    W.querySelectorAll('[data-vx]').forEach(b => b.onclick = () => valida([b.dataset.vx]));
    W.querySelectorAll('[data-vg]').forEach(b => b.onclick = () => valida(b.dataset.vg.split(',')));
    W.querySelectorAll('[data-dx]').forEach(b => b.onclick = async () => { const v = await formulario('Devolver o registo', [{ id: 'c', rotulo: 'Comentário para quem registou' }], 'Devolver'); if (!v) return;
      try { await ok(sb.from('execucoes').update({ estado: 'devolvido', validado_por: S.eu.id, validado_em: new Date().toISOString(), comentario: v.c || null }).eq('id', b.dataset.dx)); await carrega(); desenha() } catch (e) { aviso(erroTxt(e), true) } });
    W.querySelectorAll('[data-am]').forEach(b => b.onclick = async () => { const box = b.closest('[data-mg]'), ids = b.dataset.am.split(','), fator = {}, mot = {};
      let mau = false; box.querySelectorAll('[data-mq]').forEach(i => { const v = Number(String(i.value).replace(',', '.')); if (isNaN(v) || v < 0) mau = true; fator[i.dataset.mq] = v }); if (mau) { aviso('Quantidade inválida.', true); return }
      box.querySelectorAll('[data-mm]').forEach(i => { if (i.value.trim()) mot[i.dataset.mm] = i.value.trim() });
      const prop = {}; ids.forEach(id => { const x = X.find(y => y.id === id); (x.mat || []).forEach(([c, u, q]) => { const k = c + '|' + u; prop[k] = (prop[k] || 0) + (+q || 0) }) });
      for (const k in fator) if (Math.abs(fator[k] - (prop[k] || 0)) > 1e-9 && !mot[k]) { aviso('Escreve o motivo nas quantidades que mudaste.', true); return }
      try { const agora = new Date().toISOString();
        for (const id of ids) { const x = X.find(y => y.id === id); const ap = (x.mat || []).map(([c, u, q]) => { const k = c + '|' + u, r = prop[k] ? fator[k] / prop[k] : 1; return [c, u, +((+q || 0) * r).toFixed(4), mot[k] || ''] });
          await ok(sb.from('execucoes').update({ mat_estado: 'aprovado', mat_aprovado: ap, mat_aprovado_por: S.eu.id, mat_aprovado_em: agora }).eq('id', id)) }
        aviso('Material aprovado.'); await carrega(); desenha() } catch (e) { aviso(erroTxt(e), true) } });
  }
  if (await carrega()) desenha();
}
