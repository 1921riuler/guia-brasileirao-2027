/* Ficha do jogo, agenda completa com as copas e "meu time". Usa extras.json e os helpers de index.html ($, esc, T, pc, pcs, f1, f2, CL, PJ, D, JG, FOCO, jogoDe, escSrc). */
let EX = null;
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const iso2d = s => { const [y, m, d] = s.split('-'); return new Date(+y, +m - 1, +d); };
const d2 = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
const janelaDatas = txt => [...txt.matchAll(/(\d\d)\/(\d\d)/g)].map(m => new Date(2027, +m[2] - 1, +m[1]));
const COR_COMP = { 'Série A': 'sa', 'Copa do Brasil': 'cb', 'Libertadores': 'lib', 'Sul-Americana': 'sul', 'Supercopa Rei': 'cb' };

async function iniciaExtras() {
  try { EX = await fetch('extras.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { console.error(e); }
  meuTime(); agendaCompleta(); comparador();
  document.addEventListener('click', ev => { const e = ev.target.closest('[data-jk]'); if (e) fichaJogo(+e.dataset.jk); });
  $('dlg-jogo').addEventListener('click', ev => { if (ev.target === $('dlg-jogo') || ev.target.closest('.fechar')) $('dlg-jogo').close(); });
}
function escolheClube(n, rolarPara) {
  const s = $('clube'); s.value = n; s.dispatchEvent(new Event('change'));
  if (rolarPara) $(rolarPara).scrollIntoView({ behavior: 'smooth' });
}


/* ---------- peças reutilizadas (ficha do jogo e comparador) ---------- */
function cmpTabela(A, B) {
  const lin = (rot, va, vb, fmt, maior = true) => { const ba = maior ? va > vb : va < vb, bb = maior ? vb > va : vb < va; return `<tr><td class="${ba ? 'melhor' : ''}">${fmt(va)}</td><th>${rot}</th><td class="${bb ? 'melhor' : ''}">${fmt(vb)}</td></tr>`; };
  return `<table class="cmp"><tbody>${lin('Valor do elenco', A.valor_m, B.valor_m, v => '€ ' + f1(v) + ' mi')}${lin('Pontos esperados em 2027', A.pts_esp, B.pts_esp, f1)}${lin('Posição média', A.pos_media, B.pos_media, v => f1(v) + 'º', false)}${lin('Elo', A.elo, B.elo, v => Math.round(v))}${lin('Ataque (1,00 = média)', A.ataque, B.ataque, f2)}${lin('Defesa (menor é melhor)', A.defesa, B.defesa, f2, false)}${lin('Chance de título', A.p_titulo, B.p_titulo, pcs)}${lin('Chance de Libertadores', A.p_lib, B.p_lib, pcs)}${lin('Chance de rebaixamento', A.p_z4, B.p_z4, pcs, false)}</tbody></table>`;
}
function h2hHtml(mand, vis) {
  const [x, y] = [mand, vis].sort(), h = EX && EX.confrontos[x + '|' + y];
  if (!h) return '<p class="nota">Os dois clubes não se enfrentaram nas competições da nossa base (Série A, Copa do Brasil, Libertadores e Sul-Americana, 2015-2026).</p>';
  const vm = mand === x ? h.a : h.b, vv = mand === x ? h.b : h.a, gm = mand === x ? h.ga : h.gb, gv = mand === x ? h.gb : h.ga;
  const ult = h.ult.map(u => { const xCasa = u[2] === 1, m = xCasa ? x : y, v = xCasa ? y : x, gh = xCasa ? u[3] : u[4], ga = xCasa ? u[4] : u[3]; const [yy, mm, dd] = u[0].split('-'); return `<tr><td>${dd}/${mm}/${yy}</td><td class="l">${esc(u[1])}</td><td class="l">${T(m)} <b>${gh} x ${ga}</b> ${T(v)}</td></tr>`; }).join('');
  return `<div class="h2h"><div class="pbar" style="height:12px"><i style="width:${vm / h.n * 100}%;background:var(--accent)"></i><i style="width:${h.e / h.n * 100}%;background:#56645f"></i><i style="width:${vv / h.n * 100}%;background:var(--away)"></i></div>
      <div class="h2h-n"><span><b>${vm}</b> vitórias do ${esc(mand)}</span><span><b>${h.e}</b> empates</span><span><b>${vv}</b> vitórias do ${esc(vis)}</span></div></div>
      <p class="nota">${h.n} jogos em 2015-2026 (todas as competições da base); gols: ${esc(mand)} ${gm} x ${gv} ${esc(vis)}.</p>
      <div class="scroll"><table class="dest"><tbody>${ult}</tbody></table></div>`;
}

/* ---------- comparador de clubes ---------- */
let CMP = { a: null, b: null };
function comparador() {
  const el = $('comparador-corpo'); if (!el) return;
  const nomes = PJ.clubes.map(c => c.nome).sort((a, b) => a.localeCompare(b, 'pt'));
  if (!CMP.a) { CMP.a = FOCO; CMP.b = FOCO === 'Flamengo' ? 'Palmeiras' : (FOCO === 'Palmeiras' ? 'Flamengo' : 'Flamengo'); }
  const opt = v => nomes.map(n => `<option${n === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
  el.innerHTML = `<div class="ctl"><label for="cmp-a">Clube</label><select id="cmp-a">${opt(CMP.a)}</select><label for="cmp-b">contra</label><select id="cmp-b">${opt(CMP.b)}</select><button type="button" class="btn" id="cmp-troca" title="Trocar os dois">⇄</button></div><div id="cmp-res"></div>`;
  const redesenha = () => { CMP.a = $('cmp-a').value; CMP.b = $('cmp-b').value; cmpResultado(); };
  $('cmp-a').addEventListener('change', redesenha); $('cmp-b').addEventListener('change', redesenha);
  $('cmp-troca').addEventListener('click', () => { const a = $('cmp-a').value; $('cmp-a').value = $('cmp-b').value; $('cmp-b').value = a; redesenha(); });
  cmpResultado();
}
function cmpResultado() {
  const a = CMP.a, b = CMP.b, A = CL[a], B = CL[b], el = $('cmp-res');
  if (a === b) { el.innerHTML = '<p class="nota">Escolha dois clubes diferentes.</p>'; return; }
  const cab = c => `<div class="fj-time"><img class="e g" src="${escSrc(c)}" alt="" width="64" height="64"><b>${esc(c)}</b></div>`;
  const anos = [2021, 2022, 2023, 2024, 2025, 2026];
  const hp = (C, y) => { const v = C.historico[y]; return v ? `${v[0]}º · ${v[1]} pts` : '<span style="color:var(--muted)">Série B</span>'; };
  const hist = `<table class="cmp"><thead><tr><th>${esc(a)}</th><th></th><th>${esc(b)}</th></tr></thead><tbody>${anos.map(y => `<tr><td>${hp(A, y)}</td><th>${y}</th><td>${hp(B, y)}</td></tr>`).join('')}</tbody></table>`;
  const jogos = PJ.jogos.filter(g => (g.mand === a && g.vis === b) || (g.mand === b && g.vis === a));
  const j27 = jogos.map(g => `<button type="button" class="btn" data-jk="${g.k}">Rodada ${g.rod}: ${esc(g.mand)} x ${esc(g.vis)} (${esc(g.janela.slice(0, 5))})</button>`).join(' ');
  const top = C => (C.destaques || []).slice(0, 3).map(d => `${esc(d.nome)} (€ ${f1(d.valor / 1e6)} mi)`).join(', ');
  el.innerHTML = `<div class="fj-head" style="grid-template-columns:1fr 1fr">${cab(a)}${cab(b)}</div>${cmpTabela(A, B)}
    <h4 class="h4c">Mais valiosos do elenco</h4><p class="nota"><b>${esc(a)}:</b> ${top(A)}<br><b>${esc(b)}:</b> ${top(B)}</p>
    <h4 class="h4c">Posição e pontos nas últimas temporadas</h4>${hist}
    <h4 class="h4c">Histórico do confronto</h4>${h2hHtml(a, b)}
    <h4 class="h4c">Os jogos de 2027</h4><p>${j27} <span class="nota">(toque para abrir a ficha do jogo)</span></p>`;
}

/* ---------- meu time ---------- */
function meuTime() {
  const el = $('meutime'); if (!el || !CL[FOCO]) return;
  const c = CL[FOCO], r1 = D.rodadas[0], j = jogoDe(r1, FOCO), casa = j.mandante === FOCO, adv = casa ? j.visitante : j.mandante;
  const g = JG[chave(1, j.mandante, j.visitante)], p = casa ? g.p : [g.p[2], g.p[1], g.p[0]];
  el.innerHTML = `<img class="e g" src="${escSrc(FOCO)}" alt="" width="64" height="64"><div class="mt-txt"><small>Seu time</small><b>${esc(FOCO)}</b>
    <span>${f1(c.pts_esp)} pontos esperados · ${f1(c.pos_media)}º em média · título ${pcs(c.p_titulo)} · Libertadores ${pcs(c.p_lib)} · rebaixamento ${pcs(c.p_z4)}</span>
    <span>1º jogo: ${casa ? 'em casa' : 'fora'} contra ${T(adv)}, ${esc(r1.janela)} (vitória ${pc(p[0])})</span></div>
    <div class="mt-bt"><button type="button" class="btn" data-ir="jogos">Agenda e previsão</button><button type="button" class="btn" data-ir="agenda-full">Agenda com as copas</button><button type="button" class="btn" data-ir="insights">Insights</button><button type="button" class="btn pri2" id="bt-cartao">Cartão para compartilhar</button></div>`;
  $('bt-cartao').addEventListener('click', ev => { ev.target.disabled = true; cartao().finally(() => ev.target.disabled = false); });
  el.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => $(b.dataset.ir).scrollIntoView({ behavior: 'smooth' })));
}

/* ---------- agenda completa ---------- */
function eventosClube(t) {
  const E = [];
  D.rodadas.forEach(r => {
    const j = jogoDe(r, t), casa = j.mandante === t, adv = casa ? j.visitante : j.mandante, ds = janelaDatas(r.janela);
    const g = JG[chave(r.rodada, j.mandante, j.visitante)], p = casa ? g.p : [g.p[2], g.p[1], g.p[0]];
    E.push({ ini: ds[0], fim: ds[ds.length - 1], comp: 'Série A', rod: r.rodada, casa, adv, p: 1, k: g.k, vit: p[0], jan: r.janela });
  });
  ((EX && EX.agenda[t]) || []).forEach(x => { const d = iso2d(x.d); E.push({ ini: d, fim: d, comp: x.c, f: x.f, p: x.p }); });
  E.sort((a, b) => a.ini - b.ini || (a.comp === 'Série A' ? 1 : -1));
  return E;
}
function agendaCompleta() {
  const el = $('agenda-full'); if (!el || !EX) return;
  const t = FOCO, E = eventosClube(t), sa = E.filter(e => e.comp === 'Série A');
  const conf = E.filter(e => e.comp !== 'Série A' && e.p >= 0.999).length, pos = E.filter(e => e.comp !== 'Série A' && e.p < 0.999), esp = pos.reduce((s, e) => s + e.p, 0);
  const novo = EX.novos.includes(t);
  const resumo = novo ? `O ${esc(t)} tem <b>38 jogos de Série A</b>. A fase de entrada na Copa do Brasil dos clubes que subiram ainda não foi confirmada, então as copas não aparecem.` :
    `O ${esc(t)} tem <b>38 jogos de Série A</b> e <b>${conf} jogos de copa já certos</b>${pos.length ? `, mais ${pos.length} datas possíveis se avançar (cerca de ${f1(esp)} jogos esperados)` : ''}.`;
  let mes = -1, linhas = '';
  E.forEach(e => {
    if (e.ini.getMonth() !== mes) { mes = e.ini.getMonth(); linhas += `<div class="mes">${['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][mes]}</div>`; }
    const quando = e.ini.getTime() === e.fim.getTime() ? `${DIAS[e.ini.getDay()]} ${d2(e.ini)}` : `${d2(e.ini)} a ${d2(e.fim)}`;
    let corpo, chip = '';
    if (e.comp === 'Série A') {
      corpo = `<b>Rodada ${e.rod}</b> · ${e.casa ? 'em casa' : 'fora'} · ${T(e.adv)}<small>vitória ${pc(e.vit)} · dia e horário a definir pela CBF</small>`;
    } else {
      corpo = `<b>${esc(e.comp)}</b> · ${esc(e.f)}`;
      const sa_ = sa.find(s => e.ini >= new Date(s.ini.getTime() - 3 * 864e5) && e.ini <= new Date(s.fim.getTime() + 3 * 864e5));
      if (sa_) chip = `<span class="chip" title="Jogo de copa na mesma semana da rodada ${sa_.rod} da Série A">semana dupla (rod. ${sa_.rod})</span>`;
      if (e.p < 0.999) chip += `<span class="chip poss">só se avançar · ${pc(e.p)}</span>`;
    }
    linhas += `<div class="ag ${e.comp === 'Série A' ? 'clicavel' : ''} ${e.p < 0.999 ? 'possivel' : ''}" ${e.k !== undefined ? `data-jk="${e.k}"` : ''}><span class="ag-d">${quando}</span><span class="bdg ${COR_COMP[e.comp]}">${esc(e.comp)}</span><span class="ag-t">${corpo}${chip}</span></div>`;
  });
  el.innerHTML = `<h3>Agenda completa do ${esc(t)}</h3><p class="sub">${resumo}</p>
    <div class="ctl"><button type="button" class="btn pri" id="bt-ics">Adicionar ao meu calendário (.ics)</button><span class="nota">Série A (janela de datas da CBF) e os jogos de copa já certos. Refaça o download quando a CBF publicar os horários.</span></div>
    <div class="aglist">${linhas}</div>
    <p class="nota">Datas das copas vêm do calendário da CBF e da Conmebol; "só se avançar" depende de passar de fase (a chance é uma premissa nossa, veja Limites). Quartas, semis e finais da Copa do Brasil ainda não têm data.</p>`;
  $('bt-ics').addEventListener('click', () => baixarIcs(t, E));
}
function baixarIcs(t, E) {
  const ymd = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const mais1 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Guia do Brasileirao 2027//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + t + ' 2027'];
  E.filter(e => e.p >= 0.999).forEach((e, i) => {
    const titulo = e.comp === 'Série A' ? `${e.casa ? t + ' x ' + e.adv : e.adv + ' x ' + t} (Série A, rodada ${e.rod})` : `${t}: ${e.comp}, ${e.f}`;
    const desc = e.comp === 'Série A' ? 'Janela de datas da CBF: ' + e.jan + '. Dia e horário ainda serão definidos.' : 'Data do calendário oficial.';
    L.push('BEGIN:VEVENT', `UID:gb27-${t.replace(/\W/g, '')}-${i}@1921riuler.github.io`, 'DTSTAMP:20261220T000000Z', `DTSTART;VALUE=DATE:${ymd(e.ini)}`, `DTEND;VALUE=DATE:${ymd(mais1(e.fim))}`, 'SUMMARY:' + titulo.replace(/[,;]/g, ' '), 'DESCRIPTION:' + desc.replace(/[,;]/g, ' '), 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'brasileirao-2027-' + t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- ficha do jogo ---------- */
function fichaJogo(k) {
  const g = PJ.jogos[k], A = CL[g.mand], B = CL[g.vis], dlg = $('dlg-jogo');
  const cp = (cm) => { const n = cm[0] + cm[1]; return n >= 0.05 ? `<span class="chip">${n >= 0.95 ? '●' : '◐'} ${f1(n)} jogo(s) de copa na semana</span>` : '<span class="chip nenhum">sem copa na semana</span>'; };
  const comp = cmpTabela(A, B);
  const hist = h2hHtml(g.mand, g.vis);
  // peso do jogo
  let peso = '';
  if (typeof IN !== 'undefined' && IN && IN.decisivos) {
    const d = IN.decisivos.jogos[k], nomes = { tit: 'no título', lib: 'na vaga da Libertadores', z4: 'no rebaixamento' };
    const frase = (clube, lado) => {
      let best = null;
      for (const m of ['tit', 'lib', 'z4']) { const v = d[m][lado]; const base = IN.decisivos.base[clube][m]; const venc = lado === 'h' ? v[0] : v[2], perd = lado === 'h' ? v[2] : v[0], emp = v[1]; /* h: [vence, empata, perde]; a: [mandante vence, empate, mandante perde] */ const sw = Math.abs(venc - perd); if (base >= 0.01 && base <= 0.99 && (!best || sw > best.sw)) best = { m, venc, perd, emp, sw }; }
      return best ? `<li>Para o ${esc(clube)}, o resultado mexe sobretudo <b>${nomes[best.m]}</b>: ${pcs(best.perd)} se perder, ${pcs(best.emp)} se empatar, ${pcs(best.venc)} se vencer.</li>` : `<li>Para o ${esc(clube)}, o resultado quase não muda suas metas (título, Libertadores ou rebaixamento).</li>`;
    };
    peso = `<h4>O peso do jogo</h4><ul class="peso">${frase(g.mand, 'h')}${frase(g.vis, 'a')}</ul>`;
  }
  dlg.innerHTML = `<button type="button" class="fechar" aria-label="Fechar">×</button>
    <div class="fj-head"><div class="fj-time"><img class="e g" src="${escSrc(g.mand)}" alt="" width="64" height="64"><b>${esc(g.mand)}</b><small>mandante</small></div>
      <div class="fj-meio"><small>Rodada ${g.rod} · ${esc(g.janela)}</small><div class="fj-placar">${g.placar[0]} x ${g.placar[1]}</div><small>placar mais provável · gols esperados ${f1(g.gols_esp[0])} x ${f1(g.gols_esp[1])}</small></div>
      <div class="fj-time"><img class="e g" src="${escSrc(g.vis)}" alt="" width="64" height="64"><b>${esc(g.vis)}</b><small>visitante</small></div></div>
    <div class="pbar" style="height:16px" title="vitória do mandante ${pc(g.p[0])} · empate ${pc(g.p[1])} · vitória do visitante ${pc(g.p[2])}"><i style="width:${g.p[0] * 100}%;background:var(--accent)"></i><i style="width:${g.p[1] * 100}%;background:#56645f"></i><i style="width:${g.p[2] * 100}%;background:var(--away)"></i></div>
    <div class="fj-p"><span><b>${pc(g.p[0])}</b> ${esc(g.mand)}</span><span><b>${pc(g.p[1])}</b> empate</span><span><b>${pc(g.p[2])}</b> ${esc(g.vis)}</span></div>
    <div class="fj-chips"><span>${esc(g.mand)}: ${cp(g.copa_m)}</span><span>${esc(g.vis)}: ${cp(g.copa_v)}</span></div>
    <h4>Frente a frente nesta temporada</h4>${comp}<h4>Histórico do confronto</h4>${hist}${peso}
    <div class="fj-bt"><button type="button" class="btn" id="fj-a">Agenda do ${esc(g.mand)}</button><button type="button" class="btn" id="fj-b">Agenda do ${esc(g.vis)}</button></div>
    <p class="nota">Probabilidades do nosso modelo, com a semana de copa incluída. Dia, horário e estádio ainda não foram definidos pela CBF.</p>`;
  $('fj-a').addEventListener('click', () => { dlg.close(); escolheClube(g.mand, 'jogos'); });
  $('fj-b').addEventListener('click', () => { dlg.close(); escolheClube(g.vis, 'jogos'); });
  dlg.showModal();
}

/* ---------- cartão para compartilhar ---------- */
async function cartao() {
  const c = CL[FOCO], W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  try { await Promise.all(['700 80px "Barlow Condensed"', '600 30px "Inter"', '400 28px "Inter"'].map(f => document.fonts.load(f))); } catch (e) {}
  const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = escSrc(FOCO); });
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12231d'); g.addColorStop(1, '#0b1210'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#43c493'; x.fillRect(0, 0, W, 10);
  x.fillStyle = '#9bada6'; x.font = '600 30px Inter, sans-serif'; x.fillText('BRASILEIRÃO 2027 · PROJEÇÃO', 70, 90);
  if (img) x.drawImage(img, 70, 140, 200, 200);
  x.fillStyle = '#eaf1ee'; x.font = '700 120px "Barlow Condensed", sans-serif'; x.fillText(FOCO.toUpperCase(), 300, 275);
  x.fillStyle = '#9bada6'; x.font = '400 30px Inter, sans-serif'; x.fillText(`${f1(c.pos_media)}º colocado em média · valor do elenco € ${f1(c.valor_m)} mi`, 300, 325);
  const caixas = [['PONTOS ESPERADOS', f1(c.pts_esp), '#eaf1ee'], ['TÍTULO', pcs(c.p_titulo), '#43c493'], ['LIBERTADORES', pcs(c.p_lib), '#6ea8ff'], ['REBAIXAMENTO', pcs(c.p_z4), '#ff8f6b']];
  caixas.forEach(([r, v, cor], i) => {
    const bx = 70 + (i % 2) * 480, by = 400 + Math.floor(i / 2) * 230;
    x.fillStyle = '#141d1a'; x.strokeStyle = '#26332e'; x.lineWidth = 2; x.beginPath(); x.roundRect(bx, by, 450, 200, 20); x.fill(); x.stroke();
    x.fillStyle = '#9bada6'; x.font = '600 26px Inter, sans-serif'; x.fillText(r, bx + 30, by + 55);
    x.fillStyle = cor; x.font = '700 110px "Barlow Condensed", sans-serif'; x.fillText(v, bx + 30, by + 160);
  });
  // distribuição de posições
  x.fillStyle = '#eaf1ee'; x.font = '600 30px Inter, sans-serif'; x.fillText('Onde o modelo vê o clube terminar', 70, 925);
  const mx = Math.max(...c.dist_pos), bw = 44, gap = 6;
  c.dist_pos.forEach((p, i) => { const h = p / mx * 190, bx = 70 + i * (bw + gap), by = 1160 - h; x.fillStyle = i < 5 ? '#6ea8ff' : i >= 16 ? '#ff8f6b' : '#56645f'; x.fillRect(bx, by, bw, h); x.fillStyle = '#9bada6'; x.font = '400 20px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, bx + bw / 2, 1190); x.textAlign = 'left'; });
  x.fillStyle = '#9bada6'; x.font = '400 24px Inter, sans-serif'; x.fillText('posição final (azul: Libertadores · laranja: rebaixamento)', 70, 1230);
  x.fillStyle = '#9bada6'; x.font = '400 24px Inter, sans-serif'; x.fillText('Modelo de aprendizado de máquina · 20 mil temporadas simuladas', 70, 1285);
  x.fillStyle = '#43c493'; x.font = '600 26px Inter, sans-serif'; x.fillText('1921riuler.github.io/guia-brasileirao-2027', 70, 1322);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), nome = 'brasileirao-2027-' + FOCO.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '.png';
  const arq = new File([blob], nome, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: 'Brasileirão 2027: ' + FOCO, url: location.href.split('#')[0] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
