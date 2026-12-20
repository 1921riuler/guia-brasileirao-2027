/* Insights do Guia do Brasileirão 2027. Lê insights.json e acompanhamento.json; usa os helpers de index.html ($, esc, T, pc, pcs, f1, f2, sinal2, CL, PJ, D, FOCO, jogoDe). */
let IN = null, AC = null, INS_ATIVO = 'decisivos';
const ST = { m: 'tit', escopo: 'clube', nivel: 25, rodZ: 1, rodP: 19, pts: 45 };
const MET = { tit: 'título', lib: 'vaga na Libertadores (1º ao 5º)', z4: 'rebaixamento' };
const MET_CURTO = { tit: 'Título', lib: 'Libertadores', z4: 'Rebaixamento' };
const pp1 = x => (x * 100).toFixed(Math.abs(x) < 0.1 ? 1 : 0).replace('.', ',');
const dpp = x => (x > 0.0005 ? '+' : x < -0.0005 ? '−' : '') + pp1(Math.abs(x)) + ' p.p.';

const PAINEIS = [
  { id: 'decisivos', g: 'O campeonato', q: 'Quais jogos decidem tudo?', f: pDecisivos },
  { id: 'decisao', g: 'O campeonato', q: 'Quando o campeonato se decide?', f: pDecisao },
  { id: 'corte', g: 'O campeonato', q: 'Quantos pontos bastam?', f: pCorte },
  { id: 'calendario', g: 'Calendário e elenco', q: 'Quando o calendário aperta?', f: pCalendario },
  { id: 'reforco', g: 'Calendário e elenco', q: 'Quanto vale um reforço?', f: pReforco },
  { id: 'perfil', g: 'Calendário e elenco', q: 'Como o clube ganha pontos?', f: pPerfil },
  { id: 'zebras', g: 'Surpresas e riscos', q: 'Onde mora a zebra?', f: pZebras },
  { id: 'promovidos', g: 'Surpresas e riscos', q: 'Os promovidos seguram?', f: pPromovidos },
  { id: 'tecnico', g: 'Surpresas e riscos', q: 'Quem corre risco de trocar de técnico?', f: pTecnico },
  { id: 'viagem', g: 'Surpresas e riscos', q: 'Quanto cada clube viaja?', f: pViagem },
];
const resposta = h => `<div class="resposta">${h}</div>`;
const leia = h => `<p class="leia"><b>Como ler.</b> ${h}</p>`;
const cuidado = h => `<p class="cuidado"><b>Cuidado.</b> ${h}</p>`;
const meter = (x, max = 1, cls = '') => `<div class="barra ${cls}" style="width:100%"><i style="width:${Math.min(100, Math.max(0, x / max * 100))}%"></i></div>`;
const jogoRot = k => { const g = PJ.jogos[k]; return `${T(g.mand)} <span class="x">x</span> ${T(g.vis)}`; };

async function iniciaInsights() {
  try { IN = await fetch('insights.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { $('ins-painel').innerHTML = '<p class="nota">Não foi possível carregar os insights.</p>'; console.error(e); }
  try { AC = await fetch('acompanhamento.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { AC = { vazio: true, jogos: 0 }; }
  if (!IN) return;
  const sel = $('ins-clube');
  sel.innerHTML = $('clube').innerHTML; sel.value = FOCO;
  sel.addEventListener('change', () => { const s = $('clube'); s.value = sel.value; s.dispatchEvent(new Event('change')); });
  const grupos = [...new Set(PAINEIS.map(p => p.g))]; let n = 0;
  $('ins-menu').innerHTML = grupos.map(g => `<div class="ins-grupo"><h4>${g}</h4>` + PAINEIS.filter(p => p.g === g).map(p => `<button type="button" class="ins-btn" data-id="${p.id}"><i>${++n}</i><span>${p.q}</span></button>`).join('') + '</div>').join('');
  $('ins-menu').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) abrePainel(b.dataset.id); });
  const h = location.hash.replace('#ins-', ''); abrePainel(PAINEIS.some(p => p.id === h) ? h : 'decisivos', false);
  acompanhe();
}
function abrePainel(id, rolar = true) {
  INS_ATIVO = id; const p = PAINEIS.find(x => x.id === id);
  document.querySelectorAll('.ins-btn').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  $('ins-painel').innerHTML = `<h3>${p.q}</h3><div id="ins-corpo"></div>`;
  p.f($('ins-corpo'));
  if (rolar) { history.replaceState(null, '', '#ins-' + id); $('ins-painel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
function insFoco() { if (!IN) return; $('ins-clube').value = FOCO; if (INS_ATIVO) { const p = PAINEIS.find(x => x.id === INS_ATIVO); p.f($('ins-corpo')); } acompanheMarca(); }
const refaz = () => PAINEIS.find(x => x.id === INS_ATIVO).f($('ins-corpo'));
function pills(el, opcoes, atual, cb) {
  return `<div class="pills">${opcoes.map(([v, t]) => `<button type="button" data-v="${v}" class="${String(v) === String(atual) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
}
function ligaPills(root, cb) { root.querySelectorAll('.pills').forEach(pl => pl.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) cb(pl.dataset.k, b.dataset.v); })); }

/* ---------- 1. jogos decisivos ---------- */
function swing(k, m) { const d = IN.decisivos.jogos[k][m]; return { h: d.h, a: d.a, sh: d.h[0] - d.h[2], sa: d.a[2] - d.a[0] }; }
function pDecisivos(el) {
  const m = ST.m, esc_ = ST.escopo, t = FOCO, L = [];
  PJ.jogos.forEach((g, k) => {
    const s = swing(k, m);
    if (esc_ === 'clube') { if (g.mand === t) L.push({ k, v: Math.abs(s.sh), p: s.h, s: s.sh, casa: true }); else if (g.vis === t) L.push({ k, v: Math.abs(s.sa), p: [s.a[2], s.a[1], s.a[0]], s: s.sa, casa: false }); }
    else L.push({ k, v: Math.abs(s.sh) + Math.abs(s.sa) });
  });
  L.sort((a, b) => b.v - a.v); const top = L.slice(0, 8), max = top[0] ? top[0].v : 1;
  let resp;
  if (esc_ === 'clube') {
    const b = top[0], g = PJ.jogos[b.k], adv = b.casa ? g.vis : g.mand;
    resp = b.v < 0.01 ? `Para o ${t}, nenhum jogo muda mais de 1 ponto percentual a chance de ${MET[m]}: ela já é ${pcs(IN.decisivos.base[t][m])} e quase não se mexe.` :
      `Para o ${t}, o jogo que mais pesa na chance de ${MET[m]} é contra ${adv} (rodada ${g.rod}, ${b.casa ? 'em casa' : 'fora'}): ela vai de <b>${pcs(b.p[2])}</b> se perder para <b>${pcs(b.p[0])}</b> se vencer (${dpp(b.s)}).`;
  } else {
    const g = PJ.jogos[top[0].k], s = swing(top[0].k, m);
    resp = `O jogo que mais mexe na chance de ${MET[m]} é <b>${g.mand} x ${g.vis}</b> (rodada ${g.rod}): o resultado muda ${dpp(Math.abs(s.sh))} para o ${g.mand} e ${dpp(Math.abs(s.sa))} para o ${g.vis}.`;
  }
  const linhas = top.map(r => {
    const g = PJ.jogos[r.k], s = swing(r.k, m);
    if (esc_ === 'clube') {
      const adv = r.casa ? g.vis : g.mand;
      return `<div class="dec"><div class="dec-t"><b>Rod. ${g.rod}</b> · ${r.casa ? 'em casa' : 'fora'} · ${T(adv)}<small>${esc(g.janela)}</small></div>
        <div class="dec-v"><span><small>perder</small><b>${pcs(r.p[2])}</b></span><span><small>empatar</small><b>${pcs(r.p[1])}</b></span><span><small>vencer</small><b>${pcs(r.p[0])}</b></span></div>
        <div class="dec-b">${meter(r.v, max, m === 'z4' ? 'h' : '')}<small>${dpp(r.s)}</small></div></div>`;
    }
    return `<div class="dec"><div class="dec-t"><b>Rod. ${g.rod}</b> · ${jogoRot(r.k)}<small>${esc(g.janela)}</small></div>
      <div class="dec-v dois"><span><small>${esc(g.mand)}: perde → vence</small><b>${pcs(s.h[2])} → ${pcs(s.h[0])}</b></span><span><small>${esc(g.vis)}: perde → vence</small><b>${pcs(s.a[0])} → ${pcs(s.a[2])}</b></span></div>
      <div class="dec-b">${meter(r.v, max, m === 'z4' ? 'h' : '')}<small>${dpp(Math.abs(s.sh))} e ${dpp(Math.abs(s.sa))}</small></div></div>`;
  }).join('');
  el.innerHTML = resposta(resp) + `<div class="ctl2"><div><span class="rot">Chance de</span>${pills(el, [['tit', 'Título'], ['lib', 'Libertadores'], ['z4', 'Rebaixamento']], m)}</div>
    <div><span class="rot">Mostrar</span>${pills(el, [['clube', 'Jogos de ' + t], ['liga', 'Os 380 jogos']], esc_)}</div></div>` + `<div class="decs">${linhas}</div>` +
    leia('cada linha mostra como a chance muda se o resultado daquele jogo for outro, com o resto da temporada igual. A barra é o tamanho dessa diferença em pontos percentuais (p.p.).') +
    cuidado(`o cálculo usa ${IN.decisivos.n_sim.toLocaleString('pt-BR')} temporadas simuladas e troca só o resultado do jogo. É a probabilidade do modelo, e os jogos do começo do campeonato pesam quase como os do fim porque o resto ainda está por jogar.`);
  const pl = el.querySelectorAll('.pills'); pl[0].dataset.k = 'm'; pl[1].dataset.k = 'escopo';
  ligaPills(el, (k, v) => { ST[k] = v; refaz(); });
}

/* ---------- 2. quando se decide ---------- */
function linhaSvg(series, r0 = 25, W = 720, H = 250) {
  const pad = { l: 40, r: 12, t: 12, b: 28 }, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, n = 38 - r0;
  const X = r => pad.l + iw * (r - r0) / n, Y = v => pad.t + ih * (1 - v);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="svg" role="img">`;
  for (let v = 0; v <= 1.001; v += 0.25) s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#26332e"/><text x="${pad.l - 6}" y="${Y(v) + 4}" text-anchor="end" fill="#9bada6" font-size="11">${Math.round(v * 100)}%</text>`;
  for (let r = r0; r <= 38; r++) s += `<text x="${X(r)}" y="${H - 8}" text-anchor="middle" fill="#9bada6" font-size="11">${r}</text>`;
  for (const [cor, ys] of series) s += `<polyline fill="none" stroke="${cor}" stroke-width="2.5" points="${ys.slice(r0 - 1).map((v, i) => X(r0 + i) + ',' + Y(v)).join(' ')}"/>` + ys.slice(r0 - 1).map((v, i) => `<circle cx="${X(r0 + i)}" cy="${Y(v)}" r="3" fill="${cor}"><title>Depois da rodada ${r0 + i}: ${Math.round(v * 100)}% em aberto</title></circle>`).join('');
  return s + '</svg>';
}
function pDecisao(el) {
  const D_ = IN.decisao, A = D_.aberto, P = D_.persistencia;
  const sel = r => 1 - A.tit[r - 1];
  const resp = `Depois da 36ª rodada, o título só está <b>matematicamente</b> decidido em ${pc(sel(36))} das simulações; depois da 37ª, em ${pc(sel(37))}. O rebaixamento é ainda mais tardio: com uma rodada por jogar, o grupo dos quatro últimos só está fechado em ${pc(1 - A.z4[36])} dos casos.`;
  const i = P.rodadas.indexOf(ST.rodP);
  const mrow = P.modelo[i], rrow = P.real[i];
  const nomesF = P.faixas.map(f => `${f[0]}º${f[0] === f[1] ? '' : ' ao ' + f[1] + 'º'}`);
  const tab = `<table class="persist"><thead><tr><th class="l">Na rodada ${ST.rodP} o clube está em</th>${['Título', 'G4', 'Libertadores (1º-5º)', 'Sul-Americana', 'Rebaixamento'].map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>` +
    nomesF.map((f, b) => `<tr><td class="l">${f}</td>${mrow[b].map((v, o) => `<td><b>${pcs(v)}</b>${rrow[b] ? `<small>${pcs(rrow[b][o])}</small>` : ''}</td>`).join('')}</tr>`).join('') + `</tbody></table>`;
  el.innerHTML = resposta(resp) +
    `<h4>Quanto do campeonato ainda está em aberto</h4><p class="sub">Parcela das simulações em que a decisão ainda não é matemática, depois de cada rodada. Até a rodada 24 nada está decidido (100%), por isso o gráfico começa na 25.</p>` +
    linhaSvg([['#43c493', A.tit], ['#6ea8ff', A.lib], ['#ff8f6b', A.z4]]) +
    `<div class="leg"><span><i style="background:#43c493"></i>Título</span><span><i style="background:#6ea8ff"></i>Vagas da Libertadores (1º ao 5º)</span><span><i style="background:#ff8f6b"></i>Quem cai (17º ao 20º)</span></div>` +
    `<h4 style="margin-top:26px">Quem está na frente na rodada X, onde termina?</h4>` +
    `<div class="ctl2"><div><span class="rot">Rodada</span>${pills(el, P.rodadas.map(r => [r, r]), ST.rodP)}</div></div>` + `<div class="scroll">${tab}</div>` +
    `<p class="nota">Números em negrito: modelo. Números pequenos embaixo: o que de fato aconteceu em ${P.temporadas_reais.length} temporadas de 20 clubes (${P.temporadas_reais[0]}, ${P.temporadas_reais.slice(1).join(', ')}); a cada faixa e rodada são ${P.n_real[i].join(' / ')} casos.</p>` +
    leia('"decidido" é matemático: o líder tem mais pontos que o segundo mais o que o segundo ainda pode somar. Empates de pontos no corte só se resolvem nos critérios de desempate, por isso sobra uma parcela em aberto até o fim.') +
    cuidado('as linhas do histórico têm poucos casos por célula. Elas servem para conferir se o modelo está na direção certa (está), não para medir diferenças pequenas.');
  el.querySelector('.pills').dataset.k = 'rodP'; ligaPills(el, (k, v) => { ST.rodP = +v; refaz(); });
}

/* ---------- 3. pontos que bastam ---------- */
function pCorte(el) {
  const C = IN.corte, pts = C.pts_para, curva = C.curva, mn = curva[0].pts, mx = curva[curva.length - 1].pts;
  const real = Object.values(C.real), maxp17 = Math.max(...real.map(r => r.p17)), minp17 = Math.min(...real.map(r => r.p17));
  const resp = `Para ter só 10% de risco de cair, o modelo pede <b>${pts.z4_abaixo_10} pontos</b>; para ficar entre os 5 primeiros com 50% de chance, <b>${pts.lib_acima_50}</b>. Nas ${real.length} últimas temporadas de 20 clubes, o 17º colocado fez entre ${minp17} e ${maxp17} pontos.`;
  const linhas = [['1', 'Campeão (1º)', 'p1'], ['4', '4º (último a ir direto à fase de grupos)', 'p4'], ['5', '5º (vaga na pré-Libertadores)', 'p5'], ['11', '11º (fim da zona da Sul-Americana)', null], ['16', '16º (último a escapar)', 'p16'], ['17', '17º (primeiro rebaixado)', 'p17']];
  const W = 720, x0 = 250, x1 = W - 20, lo = 30, hi = 90, X = v => x0 + (x1 - x0) * (v - lo) / (hi - lo);
  let s = `<svg viewBox="0 0 ${W} ${linhas.length * 38 + 34}" class="svg">`;
  for (let v = 30; v <= 90; v += 10) s += `<line x1="${X(v)}" x2="${X(v)}" y1="8" y2="${linhas.length * 38 + 6}" stroke="#26332e"/><text x="${X(v)}" y="${linhas.length * 38 + 24}" text-anchor="middle" fill="#9bada6" font-size="11">${v}</text>`;
  linhas.forEach(([pos, rot, key], i) => {
    const q = C.posicoes[pos], y = 24 + i * 38;
    s += `<text x="${x0 - 12}" y="${y - 2}" text-anchor="end" fill="#eaf1ee" font-size="12">${rot}</text><text x="${x0 - 12}" y="${y + 12}" text-anchor="end" fill="#9bada6" font-size="11">${q.p10} a ${q.p90} pontos em 80% dos casos</text><rect x="${X(q.p10)}" y="${y - 8}" width="${X(q.p90) - X(q.p10)}" height="16" rx="8" fill="${pos >= 16 ? '#ff8f6b' : pos <= 5 ? '#43c493' : '#6ea8ff'}" opacity=".35"/><line x1="${X(q.p50)}" x2="${X(q.p50)}" y1="${y - 10}" y2="${y + 10}" stroke="#eaf1ee" stroke-width="2.5"/>`;
    if (key) real.forEach(r => { s += `<circle cx="${X(r[key])}" cy="${y}" r="3" fill="none" stroke="#f2c14e" stroke-width="1.5"><title>${r[key]} pontos em uma temporada real</title></circle>`; });
  });
  s += '</svg>';
  const cv = p => (curva.find(x => x.pts === p) || curva[0]);
  const medHTML = pts => {
    const c = curva.reduce((b, x) => Math.abs(x.pts - pts) < Math.abs(b.pts - pts) ? x : b);
    const fora = pts < mn || pts > mx;
    return [`<div class="meds">${[['Título', c.tit, ''], ['G4', c.g4, ''], ['Libertadores (1º-5º)', c.lib, ''], ['Sul-Americana (6º-11º)', c.sula, 's'], ['Rebaixamento', c.z4, 'h']].map(([t, v, cl]) => `<div class="med"><span>${t}</span><b>${pcs(v)}</b>${meter(v, 1, cl)}</div>`).join('')}</div>`,
      fora ? `Fora da faixa com casos suficientes na simulação; mostrando ${c.pts} pontos.` : `Entre as temporadas simuladas em que um clube terminou com ${c.pts} pontos.`];
  };
  const [m0, n0] = medHTML(ST.pts);
  el.innerHTML = resposta(resp) + `<h4>Quanto cada posição costuma fazer</h4><p class="sub">Faixa de 10% a 90% das simulações; o traço branco é a mediana; os círculos amarelos são temporadas reais (2015 a 2026).</p>` + s +
    `<h4 style="margin-top:26px">E com <span id="ptstit">${ST.pts}</span> pontos?</h4><div class="ctl2"><label class="rot" for="ptsr">Pontos no fim das 38 rodadas</label><input type="range" id="ptsr" min="${mn}" max="${mx}" value="${ST.pts}"><b class="grande" id="ptsval">${ST.pts}</b></div>` +
    `<div id="meds">${m0}</div><p class="nota" id="ptsnota">${n0}</p>` +
    leia('cada barra é a chance de terminar naquela zona, dado o total de pontos no fim. O "mito dos 45 pontos" se confere aqui: com 45, o modelo ainda vê ' + pcs(cv(45).z4) + ' de risco.') +
    cuidado(`no histórico real o 17º nunca passou de ${maxp17} pontos em ${real.length} temporadas, e o modelo é um pouco mais cauteloso nessa ponta: ele dá ${pcs(cv(44).z4)} de risco a quem faz 44. Para os promovidos, a mesma cautela vale (veja o painel dos promovidos).`);
  $('ptsr').addEventListener('input', ev => { ST.pts = +ev.target.value; const [m1, n1] = medHTML(ST.pts); $('meds').innerHTML = m1; $('ptsnota').textContent = n1; $('ptsval').textContent = ST.pts; $('ptstit').textContent = ST.pts; });
}

/* ---------- 4. calendário ---------- */
const corDif = (x, lo, hi) => { const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo))); return `hsl(${Math.round(8 + t * 150)} 55% ${34 + t * 4}%)`; };
function pCalendario(el) {
  const Cc = IN.calendario.clubes, c = Cc.find(x => x.clube === FOCO), all = Cc.flatMap(x => x.por_rodada), lo = Math.min(...all), hi = Math.max(...all);
  const posFim = c.fim8 >= 0 ? 21 - c.rank_fim : c.rank_fim, adjFim = c.fim8 >= 0 ? 'leve' : 'dura', artF = posFim === 1 ? `a mais ${adjFim}` : `a ${posFim}ª mais ${adjFim}`;
  const resp = `Para o ${FOCO}, a <b>reta final</b> (rodadas 31 a 38) é ${artF} da liga (${sinal2(c.fim8)} ponto contra o ritmo do próprio clube). O trecho mais duro de 5 jogos vai da rodada ${c.dura.ini} à ${c.dura.fim}.`;
  const cel = c.por_rodada.map((v, i) => {
    const j = jogoDe(D.rodadas[i], FOCO), adv = j.mandante === FOCO ? j.visitante : j.mandante;
    return `<div class="cel" style="background:${corDif(v, lo, hi)}" title="Rodada ${i + 1} · ${esc(D.rodadas[i].janela)} · ${c.casa[i] ? 'em casa' : 'fora'} contra ${esc(adv)}: um time médio faria ${f2(v)} pontos"><small>${i + 1}</small>${c.casa[i] ? 'C' : 'F'}<img src="${escSrc(adv)}" alt="${esc(adv)}"></div>`;
  }).join('');
  const linhas = [...Cc].sort((a, b) => a.fim8 - b.fim8).map(x => `<tr class="${x.clube === FOCO ? 'foco' : ''}"><td class="l">${T(x.clube)}</td>${['ini8', 'pos_pausa', 'fim8'].map(k => `<td class="${x[k] < -0.3 ? 'neg' : x[k] > 0.3 ? 'pos' : ''}">${sinal2(x[k])}</td>`).join('')}<td>${x.dura.ini}–${x.dura.fim}</td></tr>`).join('');
  el.innerHTML = resposta(resp) +
    `<h4>Dificuldade jogo a jogo — ${T(FOCO)}</h4><p class="sub">Cada quadrado é uma rodada. Quanto mais vermelho, mais difícil (um time médio faria menos pontos). C = em casa, F = fora; o escudo é o adversário. Leia da esquerda para a direita, da rodada 1 à 38; a pausa da Copa Feminina fica entre a 19 e a 20.</p><div class="strip">${cel}</div>` +
    `<div class="legcor"><span>mais difícil</span><i></i><span>mais fácil</span></div>` +
    `<div class="ficha" style="margin-top:14px">${[
      [`${c.dura.ini} a ${c.dura.fim}`, 'pior sequência de 5 rodadas'], [`${c.facil.ini} a ${c.facil.fim}`, 'melhor sequência de 5 rodadas'], [sinal2(c.ini8), 'pontos no início (rodadas 1 a 8) vs. a média do clube'],
      [sinal2(c.pos_pausa), 'pontos logo depois da pausa (rodadas 20 a 24)'], [sinal2(c.fim8), 'pontos na reta final (rodadas 31 a 38)'], [`${c.top6_turno} + ${c.top6_returno}`, `jogos contra os 6 mais fortes (turno + returno)`]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    `<h4 style="margin-top:22px">Todos os clubes</h4><div class="scroll"><table><thead><tr><th class="l">Clube</th><th>Início<br><small>rod. 1-8</small></th><th>Pós-pausa<br><small>rod. 20-24</small></th><th>Reta final<br><small>rod. 31-38</small></th><th>Pior sequência<br><small>de 5 jogos</small></th></tr></thead><tbody>${linhas}</tbody></table></div>` +
    `<p class="nota">Pontos a mais (+) ou a menos (−) que um time médio faria nesse trecho, comparado com o ritmo do resto do calendário do próprio clube. Ordenado do mais duro para o mais leve na reta final.</p>` +
    leia('no turno e no returno todo clube enfrenta os mesmos 19 adversários, em casa e fora. Por isso o total do ano é igual para todos. O que muda é a <b>ordem</b> dos jogos, e é isso que este painel mede.') +
    cuidado('as diferenças são pequenas (em geral menos de 1 ponto por trecho) e não incluem lesões, viagens nem jogos de copa. Para copas, veja o efeito da semana de copa na ficha do clube.');
}

/* ---------- 5. reforço ---------- */
function pReforco(el) {
  const R = IN.reforco, c = R.clubes.find(x => x.clube === FOCO), nv = c.niveis.find(x => x.mi === ST.nivel);
  const resp = nv.pts <= 0.3 ? `Mesmo com € ${ST.nivel} mi a mais no elenco, o modelo quase não mexe nos pontos esperados do ${FOCO} (${sinal2(nv.pts)}).` :
    `Se o elenco do ${FOCO} valesse <b>€ ${ST.nivel} mi a mais</b>, o modelo esperaria <b>${sinal2(nv.pts)} pontos</b> na temporada (Libertadores ${dpp(nv.lib)}; rebaixamento ${dpp(nv.z4)}).`;
  const lista = [...R.clubes].map(x => ({ c: x.clube, v: x.valor_m, n: x.niveis.find(y => y.mi === ST.nivel) })).sort((a, b) => b.n.pts - a.n.pts);
  const max = Math.max(...lista.map(x => x.n.pts));
  el.innerHTML = resposta(resp) + `<div class="ctl2"><div><span class="rot">Valor somado ao elenco</span>${pills(el, R.niveis.map(n => [n, '€ ' + n + ' mi']), ST.nivel)}</div></div>` +
    `<div class="ficha">${[[sinal2(nv.pts), 'pontos esperados'], [dpp(nv.lib), 'chance de Libertadores'], [dpp(nv.tit), 'chance de título'], [dpp(nv.z4), 'chance de rebaixamento'], [(nv.pos > 0 ? '+' : '−') + f1(Math.abs(nv.pos)) + 'º', 'posição média (negativo = sobe)'], ['€ ' + f1(c.valor_m) + ' mi', 'valor hoje do elenco' + (CL[FOCO].valor_estimado ? ' (estimado)' : '')]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    `<h4 style="margin-top:22px">O mesmo reforço de € ${ST.nivel} mi em cada clube</h4><div class="scroll"><table><thead><tr><th class="l">Clube</th><th>Valor hoje</th><th>Pontos</th><th></th></tr></thead><tbody>${lista.map(x => `<tr class="${x.c === FOCO ? 'foco' : ''}"><td class="l">${T(x.c)}</td><td>€ ${f1(x.v)} mi</td><td>${sinal2(x.n.pts)}</td><td style="width:34%">${meter(Math.max(0, x.n.pts), max)}</td></tr>`).join('')}</tbody></table></div>` +
    leia('o ganho é maior para clubes de elenco barato, porque o valor entra no modelo em escala logarítmica: os primeiros milhões mexem mais do que os últimos de um elenco bilionário.') +
    cuidado('é uma <b>associação</b> do histórico (elenco mais caro rende mais), não a promessa de que comprar um jogador traz pontos. O modelo de árvores responde em degraus, então leia como ordem de grandeza. Para os quatro promovidos o elenco é barato (de € 12 mi a € 27 mi), e por isso o efeito de € 25 mi aparece exagerado. Depois da janela de janeiro, o valor real dos elencos substitui esta simulação.');
  el.querySelector('.pills').dataset.k = 'nivel'; ligaPills(el, (k, v) => { ST.nivel = +v; refaz(); });
}

/* ---------- 6. perfil ---------- */
function pPerfil(el) {
  const P = IN.perfil, c = CL[FOCO];
  const defs = [
    ['bp_pro', 'Gols de bola parada', 'parte dos gols que o clube faz em escanteios, faltas e pênaltis (2024-26)', v => pc(v, 0), 0],
    ['bp_sofr', 'Gols sofridos de bola parada', 'parte dos gols que o clube sofre em bola parada (2024-26)', v => pc(v, 0), 1],
    ['fim', 'Minutos finais', 'pontos ganhos (+) ou perdidos (−) depois dos 75 minutos, em relação ao esperado pelo placar, por temporada (2024-26)', v => sinal2(v), 0],
    ['goleiro', 'Goleiro', 'gols evitados pelo goleiro titular em 2026, em relação ao esperado pela qualidade dos chutes', v => sinal2(v), 0],
    ['mando', 'Peso do mando', 'pontos por jogo a mais em casa do que fora (estimativa ajustada)', v => f2(v), 0],
    ['desfalque', 'Desfalques', 'gols perdidos por ausência de titulares, por temporada (2024-26); mais negativo = mais prejudicado', v => sinal2(v), 0],
  ];
  const nada = !defs.some(d => P[d[0]] && P[d[0]].por_clube[FOCO]);
  const linhas = defs.map(([k, t, desc, fmt]) => {
    const ind = P[k], d = ind && ind.por_clube[FOCO];
    if (!d) return `<div class="perf"><div class="perf-t"><b>${t}</b><small>${desc}</small></div><div class="perf-v nd">sem Série A recente</div></div>`;
    const pos = 50 + Math.max(-2, Math.min(2, d.z)) * 25, tag = d.z > 0.7 ? 'bem acima da média' : d.z > 0.25 ? 'acima da média' : d.z < -0.7 ? 'bem abaixo da média' : d.z < -0.25 ? 'abaixo da média' : 'na média';
    const gol = k === 'goleiro' && P.goleiro_nome && P.goleiro_nome[FOCO] ? ` (${esc(P.goleiro_nome[FOCO])})` : '';
    return `<div class="perf"><div class="perf-t"><b>${t}${gol}</b><small>${desc}</small></div><div class="perf-v"><b>${fmt(d.valor)}</b><small>média ${fmt(ind.media)} · ${d.rank}º de ${ind.n}</small></div>
      <div class="gauge"><u></u><i style="left:${pos}%"></i></div><div class="perf-tag">${tag}</div></div>`;
  }).join('');
  const dest = defs.map(([k, t]) => { const d = P[k] && P[k].por_clube[FOCO]; return d ? { t, z: d.z, k } : null; }).filter(Boolean).sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0];
  const resp = nada ? `${FOCO} não tem Série A recente na nossa base, então não há perfil de estilo. O que existe é a força que o modelo estima: ataque ${f2(c.ataque)} e defesa ${f2(c.defesa)}.` :
    `O traço mais marcante do ${FOCO} é <b>${dest.t.toLowerCase()}</b>: ${dest.z > 0 ? 'bem acima' : 'bem abaixo'} da média dos clubes (${Math.abs(dest.z).toFixed(1).replace('.', ',')} desvios). No modelo, ataque ${f2(c.ataque)} e defesa ${f2(c.defesa)} (1,00 é a média; na defesa, menor é melhor).`;
  el.innerHTML = resposta(resp) + (nada ? '' : `<div class="perfs">${linhas}</div>`) +
    leia('o ponto no medidor é onde o clube está em relação aos demais, de bem abaixo (esquerda) a bem acima (direita) da média. Cada linha vem de uma das nossas análises (bola parada, fim de jogo, goleiros, mando e desfalques).') +
    cuidado('gols evitados pelo goleiro e pontos no fim do jogo quase não se repetem de um ano para o outro (correlação entre −0,1 e 0,1 nas nossas análises). Leia como retrato do passado, não como previsão de 2027. Elencos mudam na janela de janeiro.');
}

/* ---------- 7. zebras ---------- */
function pZebras(el) {
  const Z = IN.zebras, r = ST.rodZ, bt = Z.backtest;
  const mais = [...Z.por_rodada].sort((a, b) => b.esp_zebras - a.esp_zebras)[0];
  const media = Z.total_esp / 38;
  const resp = `Em média, o modelo espera <b>${f1(media)} zebras por rodada</b> (jogos em que o favorito perde), e acerta a taxa: previu ${pc(bt.zebra_prev)} dos jogos com derrota do favorito em 2021-26, e foram ${pc(bt.zebra_obs)}. A rodada com mais risco é a ${mais.rod} (${f1(mais.esp_zebras)}).`;
  const W = 720, H = 130, bw = (W - 20) / 38, mx = Math.max(...Z.por_rodada.map(x => x.esp_zebras)), mn = Math.min(...Z.por_rodada.map(x => x.esp_zebras)), piso = Math.floor((mn - 0.15) * 10) / 10, alt = x => (H - 40) * (x - piso) / (mx - piso) + 6;
  const detalhe = r => {
    const pr = Z.por_rodada[r - 1];
    const jg = PJ.jogos.filter(g => g.rod === r).map(g => { const fav = g.p[0] >= g.p[2] ? 'm' : 'v', pf = fav === 'm' ? g.p[0] : g.p[2], pu = fav === 'm' ? g.p[2] : g.p[0]; return { g, fav, pf, pu, dif: pf - pu }; }).sort((a, b) => b.pu - a.pu);
    const lista = jg.map(x => `<tr><td class="l">${T(x.g.mand)} <span class="x">x</span> ${T(x.g.vis)}</td><td class="l">${esc(x.fav === 'm' ? x.g.mand : x.g.vis)} <small>${pcs(x.pf)}</small></td><td>${pcs(x.g.p[1])}</td><td><b>${pcs(x.pu)}</b></td><td class="l"><span class="chipz ${x.dif < 0.2 ? 'eq' : ''}">${x.dif < 0.2 ? 'equilibrado' : 'favorito claro'}</span></td></tr>`).join('');
    return `<div class="ficha"><div><b>${f1(pr.esp_zebras)}</b><span>zebras esperadas na rodada</span></div><div><b>${pc(pr.p_alguma)}</b><span>chance de pelo menos uma</span></div><div><b>${esc(pr.equilibrado.mand)} x ${esc(pr.equilibrado.vis)}</b><span>jogo mais equilibrado</span></div>${pr.zebra ? `<div><b>${esc(pr.zebra.fav === 'm' ? pr.zebra.vis : pr.zebra.mand)}</b><span>maior zebra possível: ${pcs(pr.zebra.p_zebra)} contra ${esc(pr.zebra.fav === 'm' ? pr.zebra.mand : pr.zebra.vis)}</span></div>` : ''}</div>` +
      `<div class="scroll"><table><thead><tr><th class="l">Jogo</th><th class="l">Favorito</th><th>Empate</th><th>Zebra</th><th class="l"></th></tr></thead><tbody>${lista}</tbody></table></div>`;
  };
  const faixas = bt.faixas.map(f => `<tr><td class="l">favorito com ${pc(f.de)} a ${pc(f.ate)}</td><td>${f.n}</td><td>${pc(f.zebra_prev)}</td><td>${pc(f.zebra_obs)}</td></tr>`).join('');
  const marca = r => Z.por_rodada.map((x, i) => `<rect x="${10 + i * bw + 1}" y="${H - 22 - alt(x.esp_zebras)}" width="${bw - 2}" height="${alt(x.esp_zebras)}" rx="2" fill="${x.rod === r ? '#f2c14e' : '#6ea8ff'}" opacity="${x.rod === r ? 1 : .55}"><title>Rodada ${x.rod}: ${f1(x.esp_zebras)} zebras esperadas</title></rect>`).join('');
  el.innerHTML = resposta(resp) + `<h4>Zebras esperadas por rodada</h4><p class="sub">Clique numa barra ou arraste o controle para ver os jogos da rodada. Amarelo = rodada escolhida.</p><svg viewBox="0 0 ${W} ${H}" class="svg" id="zsvg">${marca(r)}</svg><p class="nota">A escala começa em ${f1(piso)} zebras por rodada, para destacar as diferenças (todas as rodadas ficam entre ${f1(mn)} e ${f1(mx)}).</p>` +
    `<div class="ctl2"><label class="rot" for="zr">Rodada</label><input type="range" id="zr" min="1" max="38" value="${r}"><b class="grande" id="zrv">${r}</b><span class="nota" id="zrj">${esc(PJ.jogos.find(g => g.rod === r).janela)}</span></div>` +
    `<div id="zdet">${detalhe(r)}</div>` +
    `<h4 style="margin-top:22px">O modelo conhece as próprias zebras?</h4><div class="scroll"><table><thead><tr><th class="l">Faixa (2021-2026)</th><th>Jogos</th><th>Zebras previstas</th><th>Zebras reais</th></tr></thead><tbody>${faixas}</tbody></table></div>` +
    leia('"zebra" é o time com menos chance vencer. Quando o jogo é equilibrado (diferença abaixo de 20 p.p.), não há zebra propriamente dita: qualquer lado pode ganhar.') +
    cuidado('a previsão por jogo erra muito (acerto do resultado perto de 49%). Aqui o que conta é a taxa de zebras no conjunto, que o modelo acerta bem.');
  const vai = n => { ST.rodZ = n; $('zr').value = n; $('zrv').textContent = n; $('zrj').textContent = PJ.jogos.find(g => g.rod === n).janela; $('zsvg').innerHTML = marca(n); $('zdet').innerHTML = detalhe(n); };
  $('zr').addEventListener('input', ev => vai(+ev.target.value));
  $('zsvg').addEventListener('click', ev => { const rc = $('zsvg').getBoundingClientRect(); const i = Math.floor(((ev.clientX - rc.left) / rc.width * W - 10) / bw); if (i >= 0 && i < 38) vai(i + 1); });
}

/* ---------- 8. promovidos ---------- */
function pPromovidos(el) {
  const Pm = IN.promovidos, M_ = Pm.modelo, novos = PJ.clubes.filter(c => c.novo).sort((a, b) => b.pts_esp - a.pts_esp);
  const mediaZ4 = novos.reduce((s, c) => s + c.p_z4, 0) / novos.length;
  const resp = `Historicamente, <b>${pc(Pm.pct_caiu)}</b> dos clubes recém-promovidos caíram no primeiro ano (${Pm.n} clubes, 2016-2026), e a mediana foi de ${Pm.pts_mediana} pontos. O modelo dá ${pc(mediaZ4)} de queda aos quatro de 2027: provavelmente um pouco alto.`;
  const anos = Object.entries(Pm.por_ano).map(([a, v]) => `<div class="ano"><small>${a}</small><div>${'●'.repeat(v.n - v.caiu).replace(/●/g, '<i class="ok">●</i>')}${'●'.repeat(v.caiu).replace(/●/g, '<i class="cai">●</i>')}</div></div>`).join('');
  const lista = novos.map(c => `<tr><td class="l">${T(c.nome)}</td><td>${f1(c.pts_esp)}</td><td>${pcs(c.p_z4)}</td><td>${pcs(c.p_lib)}</td></tr>`).join('');
  el.innerHTML = resposta(resp) +
    `<div class="ficha">${[[pc(Pm.pct_caiu), `dos promovidos caíram no 1º ano (${Pm.n} casos)`], [pc(Pm.segundo_ano_caiu), `dos que ficaram caíram no 2º (${Pm.n_segundo} casos)`], [`${Pm.pts_mediana}`, `pontos na mediana (de ${Math.round(Pm.pts_p10)} a ${Math.round(Pm.pts_p90)} em 80% dos casos)`], [`${pc(M_.obs_z4)} x ${pc(M_.prev_z4)}`, `observado x previsto pelo modelo para promovidos de 2021-26 (${M_.n_promovidos} clubes)`], [`${f1(M_.obs_pts)} x ${f1(M_.prev_pts)}`, 'pontos observados x previstos para os mesmos clubes']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    `<h4 style="margin-top:20px">Cada ano, os quatro que subiram</h4><div class="anos">${anos}</div><div class="legcor"><span><i class="ok">●</i> ficou</span><span><i class="cai">●</i> caiu</span></div>` +
    `<h4 style="margin-top:22px">Os quatro de 2027, segundo o modelo</h4><div class="scroll"><table><thead><tr><th class="l">Clube</th><th>Pontos esperados</th><th>Rebaixamento</th><th>Libertadores</th></tr></thead><tbody>${lista}</tbody></table></div>` +
    leia(`o modelo acerta os pontos dos promovidos (${f1(M_.prev_pts)} previstos contra ${f1(M_.obs_pts)} reais), mas dá mais chance de queda do que aconteceu (${pc(M_.prev_z4)} contra ${pc(M_.obs_z4)}). Fora os promovidos, o modelo estava calibrado: previu ${pc(M_.outros.prev_z4)} de rebaixamento e foram ${pc(M_.outros.obs_z4)}.`) +
    cuidado('são poucos clubes por conjunto (24 no teste do modelo e 44 no histórico), e a margem de erro passa de 7 pontos percentuais. A conclusão é "o modelo pode estar pessimista com os promovidos", não "a chance de queda é X".');
}

/* ---------- 9. técnico ---------- */
function pTecnico(el) {
  const Tn = IN.tecnico, c = Tn.clubes.find(x => x.clube === FOCO), v = Tn.validacao, ord_ = [...Tn.clubes].sort((a, b) => b.p_troca - a.p_troca);
  const at = c.atual ? `Em 2026 o último técnico foi ${esc(c.atual.nome)} (${c.atual.jogos} jogos no cargo no fim da temporada).` : 'Sem técnico registrado na Série A de 2026.';
  const resp = `O ${FOCO} tem <b>${pc(c.p_troca)}</b> de chance de trocar de técnico ao menos uma vez em 2027 (${f1(c.n_esperado)} trocas esperadas, contando interinos). ${at}`;
  const linhas = ord_.map(x => `<tr class="${x.clube === FOCO ? 'foco' : ''}"><td class="l">${T(x.clube)}</td><td>${pc(x.p_troca)}</td><td style="width:30%">${meter(x.p_troca, 1, 'h')}</td><td>${f1(x.n_esperado)}</td><td class="l">${x.atual ? esc(x.atual.nome) : '—'}</td></tr>`).join('');
  const hist = Object.entries(v.clubes_com_troca).map(([a, p]) => `${a}: ${pc(p)}`).join(' · ');
  el.innerHTML = resposta(resp) +
    `<div class="ficha">${[[pc(c.ate[0]), 'até a rodada 10'], [pc(c.ate[1]), 'até a rodada 19 (pausa)'], [pc(c.ate[2]), 'até a rodada 29'], [pc(c.ate[3]), 'na temporada toda']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div><p class="nota">Probabilidade acumulada de pelo menos uma troca de técnico.</p>` +
    `<h4>Todos os clubes</h4><div class="scroll"><table><thead><tr><th class="l">Clube</th><th>Chance de troca</th><th></th><th>Trocas esperadas</th><th class="l">Técnico no fim de 2026</th></tr></thead><tbody>${linhas}</tbody></table></div>` +
    leia(`o risco vem do desempenho que a simulação projeta (pontos nos últimos 5 jogos, na temporada, posição e fase do campeonato). Time que vai mal cedo corre mais risco. Em ${Object.keys(v.clubes_com_troca).length} temporadas reais, a parcela de clubes com ao menos uma troca foi: ${hist}.`) +
    cuidado(`o modelo foi ajustado em 2020-23 e testado em 2024-26: errou menos que uma taxa fixa (erro ${v.logloss_modelo.toFixed(3).replace('.', ',')} contra ${v.logloss_base.toFixed(3).replace('.', ',')}; AUC ${v.auc.toFixed(2).replace('.', ',')}). Ele não sabe de trocas entre dezembro e janeiro, de demissões por copa nem do efeito protetor de um técnico recém-chegado. Os promovidos aparecem sem técnico porque não há dado da Série B.`);
}

/* ---------- 10. viagem ---------- */
function pViagem(el) {
  const V = IN.viagem, c = V.clubes.find(x => x.clube === FOCO), ord_ = [...V.clubes].sort((a, b) => b.km - a.km), max = ord_[0].km;
  const resp = `O ${FOCO} viaja cerca de <b>${c.km.toLocaleString('pt-BR')} km</b> nos jogos fora em 2027 (ida e volta), o ${c.rank}º maior percurso entre os 20. A maior viagem é até ${esc(c.maior_destino)} (${c.maior_km.toLocaleString('pt-BR')} km, só a ida).`;
  const linhas = ord_.map(x => `<tr class="${x.clube === FOCO ? 'foco' : ''}"><td class="l">${T(x.clube)}</td><td>${x.km.toLocaleString('pt-BR')} km</td><td style="width:34%">${meter(x.km, max, x.km > V.km_media * 1.4 ? 'h' : 's')}</td><td>${x.longas}</td></tr>`).join('');
  const fx = V.faixas.map(f => `<tr><td class="l">${esc(f.faixa)}</td><td>${f.jogos}</td><td>${f2(f.vantagem)}</td></tr>`).join('');
  el.innerHTML = resposta(resp) + `<div class="ficha">${[[c.km.toLocaleString('pt-BR'), 'km nos jogos fora (ida e volta)'], [c.rank + 'º', 'no ranking de quilometragem'], [c.longas, 'viagens de 2.000 km ou mais'], [V.km_media.toLocaleString('pt-BR'), 'km: média da liga']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    `<h4 style="margin-top:20px">Quanto cada clube viaja</h4><div class="scroll"><table><thead><tr><th class="l">Clube</th><th>Quilômetros</th><th></th><th>Viagens de 2.000 km+</th></tr></thead><tbody>${linhas}</tbody></table></div>` +
    `<h4 style="margin-top:22px">A distância pesa no placar?</h4><div class="scroll"><table><thead><tr><th class="l">Distância entre as cidades</th><th>Jogos (2020-26)</th><th>Vantagem do mandante, em gols</th></tr></thead><tbody>${fx}</tbody></table></div>` +
    leia('quilometragem é a soma das viagens de ida e volta de cada jogo fora, em linha reta entre as cidades dos clubes. A tabela mostra que a vantagem do mandante é menor quando os clubes são da mesma cidade (' + f2(V.faixas[0].vantagem) + ' gol) e chega a cerca de ' + f2(Math.max(...V.faixas.map(f => f.vantagem))) + ' gol quando o visitante vem de longe.') +
    cuidado(`como cada dupla joga nas duas casas, o efeito da distância <b>se cancela</b> ao longo do ano: o que um clube perde viajando, ganha recebendo. Por isso a viagem não entra como ponto a favor ou contra no modelo. Nossa análise de descanso curto também não achou efeito no placar; o desgaste aqui é uma questão de rotina, não de pontos.`);
}

/* ---------- acompanhamento ---------- */
function acompanheMarca() { if (AC && AC.clubes) acompanhe(); }
function acompanhe() {
  const el = $('acomp'); if (!el) return;
  if (!AC || AC.vazio || !AC.jogos) {
    el.innerHTML = resposta('A temporada começa em <b>27/01/2027</b>. A partir da primeira rodada, esta tela passa a mostrar se a previsão está acertando e como a projeção muda.') +
      `<div class="tres">${[['1', 'Placar de acerto', 'Erro da previsão (Brier e log-loss) contra uma regra ingênua, a taxa de acerto e a calibração: quando o modelo diz 60%, acontece 60%?'], ['2', 'Pontos reais x esperados', 'Quem está com mais sorte (ou azar) do que o desempenho justifica, clube a clube.'], ['3', 'Projeção viva', 'A simulação refeita depois de cada rodada, com os resultados reais. As chances de título, Libertadores e rebaixamento mudam a cada jogo.']].map(([n, t, d]) => `<div class="passo"><i>${n}</i><b>${t}</b><span>${d}</span></div>`).join('')}</div>` +
      `<p class="nota">Atualização: depois de cada rodada, rodamos o script <code>acompanhar.py</code> (em <code>fut_data/guia_2027/projecao</code>). Os números ficam abertos mesmo quando o modelo erra.</p>`;
    return;
  }
  const a = AC.acerto, ev = AC.evolucao, lideres = [...AC.clubes].sort((x, y) => y.tit - x.tit).slice(0, 5).map(x => x.clube);
  const melhor = a.logloss < a.logloss_ref;
  const resp = `Em ${a.n} jogos, a previsão ${melhor ? 'errou menos' : 'errou mais'} que a regra ingênua (erro ${f2(a.logloss)} contra ${f2(a.logloss_ref)}) e acertou o desfecho em ${pc(a.acerto)}. ${AC.simulado ? '<b>(dados simulados, só para teste da tela)</b>' : ''}`;
  const W = 720, H = 220, pad = { l: 40, r: 10, t: 10, b: 24 }, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, nr = ev.rodadas.length;
  const maxp = Math.max(0.05, ...lideres.flatMap(n => ev.tit[n]));
  const cores = ['#43c493', '#6ea8ff', '#f2c14e', '#ff8f6b', '#b79cff'];
  const X = i => pad.l + (nr === 1 ? 0 : iw * i / (nr - 1)), Y = v => pad.t + ih * (1 - v / maxp);
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="svg">`;
  for (let k = 0; k <= 4; k++) { const v = maxp * k / 4; svg += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#26332e"/><text x="${pad.l - 6}" y="${Y(v) + 4}" text-anchor="end" fill="#9bada6" font-size="11">${Math.round(v * 100)}%</text>`; }
  ev.rodadas.forEach((r, i) => { svg += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" fill="#9bada6" font-size="11">${r === 0 ? 'início' : r}</text>`; });
  lideres.forEach((n, j) => { svg += `<polyline fill="none" stroke="${cores[j]}" stroke-width="2.5" points="${ev.tit[n].map((v, i) => X(i) + ',' + Y(v)).join(' ')}"/>`; });
  svg += '</svg>';
  const leg = lideres.map((n, j) => `<span><i style="background:${cores[j]}"></i>${esc(n)}</span>`).join('');
  const linhas = [...AC.clubes].sort((x, y) => x.pos_atual - y.pos_atual).map(x => `<tr class="${x.clube === FOCO ? 'foco' : ''}"><td>${x.pos_atual}º</td><td class="l">${T(x.clube)}</td><td>${x.pts}</td><td>${f1(x.xp)}</td><td class="${x.sorte > 1 ? 'pos' : x.sorte < -1 ? 'neg' : ''}">${(x.sorte > 0 ? '+' : x.sorte < 0 ? '−' : '') + Math.abs(x.sorte).toFixed(1).replace('.', ',')}</td><td>${pcs(x.tit)} <small class="${x.tit - x.tit_ini > 0.005 ? 'pos' : x.tit - x.tit_ini < -0.005 ? 'neg' : ''}">${dpp(x.tit - x.tit_ini)}</small></td><td>${pcs(x.lib)} <small class="${x.lib - x.lib_ini > 0.005 ? 'pos' : x.lib - x.lib_ini < -0.005 ? 'neg' : ''}">${dpp(x.lib - x.lib_ini)}</small></td><td>${pcs(x.z4)} <small class="${x.z4 - x.z4_ini < -0.005 ? 'pos' : x.z4 - x.z4_ini > 0.005 ? 'neg' : ''}">${dpp(x.z4 - x.z4_ini)}</small></td></tr>`).join('');
  const cal = AC.calibracao.map(f => `<tr><td class="l">favorito com ${pc(f.de)} a ${pc(f.ate)}</td><td>${f.n}</td><td>${pc(f.prev)}</td><td>${pc(f.obs)}</td></tr>`).join('');
  const sur = AC.surpresas.map(s => `<li>Rodada ${s.rod}: <b>${esc(s.mand)} ${s.placar[0]} x ${s.placar[1]} ${esc(s.vis)}</b>, resultado que o modelo dava ${pcs(s.p)}</li>`).join('');
  el.innerHTML = resposta(resp) + `<div class="ficha">${[[a.n, `jogos (${AC.rodadas} rodadas completas)`], [f2(a.brier), `erro de Brier (regra ingênua: ${f2(a.brier_ref)})`], [f2(a.logloss), `log-loss (regra ingênua: ${f2(a.logloss_ref)})`], [pc(a.acerto), 'desfechos acertados (o histórico do modelo: 49%)']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` +
    `<h4 style="margin-top:20px">Como a chance de título mudou</h4>${svg}<div class="leg">${leg}</div>` +
    `<h4 style="margin-top:22px">Tabela, sorte e projeção atualizada</h4><div class="scroll"><table><thead><tr><th>Pos.</th><th class="l">Clube</th><th>Pts</th><th>Esperado</th><th>Sorte</th><th>Título</th><th>Libertadores</th><th>Rebaixamento</th></tr></thead><tbody>${linhas}</tbody></table></div><p class="nota">"Esperado" são os pontos que a previsão dava para os jogos já disputados; "sorte" é a diferença. As variações (p.p.) comparam com a projeção de antes da temporada.</p>` +
    `<div class="duas2"><div><h4>Calibração</h4><div class="scroll"><table><thead><tr><th class="l">Faixa</th><th>Jogos</th><th>Previsto</th><th>Aconteceu</th></tr></thead><tbody>${cal}</tbody></table></div></div><div><h4>Maiores surpresas</h4><ul class="sur">${sur}</ul></div></div>`;
}
