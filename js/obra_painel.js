



















const OBP_DIAS_PULSO = 14;
const OBP_DIAS_TEMPO = 3;

const OBP_CARGOS_EXECUCAO = ["engenheiro", "assistente_engenharia", "encarregado", "operador", "gestor_frota", "logistica"];
const OBP_SITUACAO = { em_andamento: "Em execução", paralisada: "Paralisada", planejada: "Planejada", concluida: "Concluída", cancelada: "Cancelada" };
const OBP_TIPOS_TEMPO = [
  { id: "estaca", rotulo: "Estacas", tom: "ok" },
  { id: "diario", rotulo: "Diários", tom: "info" },
  { id: "ocorrencia", rotulo: "Ocorrências", tom: "aviso" }
];
const OBP_FILTROS_LISTA = [
  { id: "todas", rotulo: "Todas" },
  { id: "producao", rotulo: "Com produção" },
  { id: "paradas", rotulo: "Paradas" },
  { id: "baixa", rotulo: "Prontas para baixa" }
];

const obpNum = (v, casas = 1) => (Number(v) || 0).toLocaleString("pt-BR", { maximumFractionDigits: casas });
const obpPlural = (n, um, varios) => `${obpNum(n, 0)} ${Number(n) === 1 ? um : varios}`;
function obpSomarDias(iso, n){
  const d = new Date(String(iso).slice(0, 10) + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function obpDataCurta(iso, hoje){
  const p = String(iso || "").slice(0, 10).split("-");
  if(p.length !== 3) return "";
  return `${p[2]}/${p[1]}` + (p[0] !== String(hoje || "").slice(0, 4) ? "/" + p[0] : "");
}
const obpHaDias = (d) => d == null ? "" : Number(d) === 0 ? "hoje" : Number(d) === 1 ? "ontem" : `há ${obpNum(d, 0)} dias`;





function obpSituacao(a, obra, hoje){
  const st = obra && obra.status;
  const frases = [OBP_SITUACAO[st] || "Sem situação"];
  if(!a){
    if(st === "paralisada") frases.push("o andamento só é calculado para obra em andamento");
    else if(st === "planejada") frases.push("a obra ainda não começou");
    else if(st === "em_andamento") frases.push("andamento ainda não calculado");
    return { frases, tom: st === "paralisada" ? "aviso" : "neutro" };
  }
  if(a.sem_previstas || a.percentual == null) frases.push("sem estacas previstas");
  else frases.push(`${obpNum(a.percentual, 0)}% concluída`);
  const d = a.dias_sem_lancamento;
  if(!a.ultimo_rdo) frases.push("sem diário lançado");
  else if(a.parada) frases.push(`parada há ${obpPlural(d, "dia", "dias")}`);
  else frases.push(Number(d) === 0 ? "diário lançado hoje" : `último diário ${obpHaDias(d)}`);
  if(a.pronta_baixa) frases.push("todas as previstas executadas: pronta para baixa");
  else if(a.previsao_termino){
    frases.push(`término previsto para ${obpDataCurta(a.previsao_termino, hoje)}`);
    if(a.folga_dias != null) frases.push(Number(a.folga_dias) < 0 ? `${obpPlural(-a.folga_dias, "dia", "dias")} de atraso` : `${obpPlural(a.folga_dias, "dia", "dias")} de folga`);
  } else frases.push("sem previsão de término");
  const atraso = !a.pronta_baixa && a.folga_dias != null && Number(a.folga_dias) < 0;
  return { frases, tom: atraso ? "perigo" : a.parada ? "aviso" : "ok" };
}


function obpRitmo(a){
  if(!a) return { atual: null, media: null, delta: null };
  const atual = a.m_dia != null && a.m_dia !== "" ? Number(a.m_dia) : null;
  const dias = Number(a.dias_com_rdo) || 0;
  const media = dias > 0 ? (Number(a.metros_executados) || 0) / dias : null;
  const delta = atual != null && media > 0 ? atual / media - 1 : null;
  return { atual, media, delta };
}


function obpPulsoDias(linhas, hoje){
  const m = new Map();
  (Array.isArray(linhas) ? linhas : []).forEach(l => {
    if(!l || !l.data) return;
    const d = String(l.data).slice(0, 10);
    const x = m.get(d) || { metros: 0, estacas: 0 };
    x.metros += Number(l.metros_dia) || 0; x.estacas += Number(l.estacas_dia) || 0;
    m.set(d, x);
  });
  const dias = [];
  for(let i = OBP_DIAS_PULSO - 1; i >= 0; i--){
    const d = obpSomarDias(hoje, -i), x = m.get(d) || { metros: 0, estacas: 0 };
    dias.push({ data: d, metros: x.metros, estacas: x.estacas });
  }
  return dias;
}


function obpDiasSemProducao(dias, hoje, conta){
  if(typeof conta !== "function") return null;
  return (dias || []).filter(d => d.data !== hoje && d.metros <= 0 && conta(d.data)).length;
}


function obpQuando(ts){
  const d = new Date(ts);
  if(Number.isNaN(d.getTime())) return "";
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const obpHora = (t) => String(t || "").slice(0, 5);


function obpEventos(x){
  const o = x || {}, ops = o.operadores || {}, ev = [];
  (o.execucoes || []).forEach(e => {
    if(!e) return;
    const data = e.rdo && e.rdo.data ? String(e.rdo.data).slice(0, 10) : "";
    const quando = e.perfuracao_inicio ? obpQuando(e.perfuracao_inicio) : data;
    if(!quando) return;
    const det = [];
    if(e.diametro_mm) det.push(`Ø ${obpNum(e.diametro_mm, 0)} mm`);
    if(e.profundidade_executada != null) det.push(`${obpNum(e.profundidade_executada, 2)} m`);
    if(e.volume_concreto_m3 != null && Number(e.volume_concreto_m3) > 0) det.push(`${obpNum(e.volume_concreto_m3, 2)} m³`);
    if(e.operador_id && ops[e.operador_id]) det.push(ops[e.operador_id]);
    if(e.maquina_codigo) det.push(e.maquina_codigo);
    ev.push({ quando, tipo: "estaca", titulo: `Estaca ${e.estaca_numero || "sem número"}`, detalhe: det.join(" · ") });
  });
  (o.diarios || []).forEach(r => {
    if(!r || !r.data) return;
    const st = r.status === "finalizado" ? "finalizado" : "em rascunho";
    ev.push({ quando: String(r.data).slice(0, 10), tipo: "diario", titulo: `Diário ${r.maquina || "sem máquina"}${r.turno_campo === "noturno" ? " (noturno)" : ""}, ${st}`,
      detalhe: `${obpPlural(r.qtd_estacas_executadas, "estaca", "estacas")} · ${obpNum(r.metragem_total, 1)} m` });
  });
  (o.ocorrencias || []).forEach(c => {
    if(!c || !c.data) return;
    const d = String(c.data).slice(0, 10);
    const quando = c.periodo_inicio ? `${d}T${obpHora(c.periodo_inicio)}` : d;
    const parada = c.tipo === "paralisacao" || c.paralisado != null;
    const det = [];
    if(c.periodo_inicio) det.push(c.periodo_fim ? `de ${obpHora(c.periodo_inicio)} a ${obpHora(c.periodo_fim)}` : `desde ${obpHora(c.periodo_inicio)}`);
    if(c.paralisado != null) det.push(`obra paralisada: ${c.paralisado ? "sim" : "não"}`);
    if(c.em_razao_cliente != null) det.push(`em razão do cliente: ${c.em_razao_cliente ? "sim" : "não"}`);
    if(c.descricao) det.push(c.descricao);
    const motivo = c.motivo || c.descricao || "";
    ev.push({ quando, tipo: "ocorrencia", titulo: parada ? `Parada${c.motivo ? ": " + c.motivo : ""}` : `Ocorrência${c.tipo ? " (" + c.tipo + ")" : ""}${motivo && c.motivo ? ": " + c.motivo : ""}`,
      detalhe: det.join(" · ") });
  });
  return ev;
}


function obpPorDiametro(estacas){
  const m = new Map();
  (Array.isArray(estacas) ? estacas : []).forEach(e => {
    if(!e || e.status === "refugada") return;
    const k = Number(e.diametro_mm) || 0;
    const x = m.get(k) || { diametro: k, previstas: 0, executadas: 0 };
    x.previstas++;
    if(e.status === "executada") x.executadas++;
    m.set(k, x);
  });
  return [...m.values()].sort((a, b) => a.diametro - b.diametro);
}


function obpGrupoAtencao(a){
  if(!a.pronta_baixa && a.folga_dias != null && Number(a.folga_dias) < 0) return 0;
  if(a.parada && !a.pronta_baixa) return 1;
  if(a.pronta_baixa) return 2;
  return 3;
}
function obpOrdenarAtencao(linhas){
  return [...(linhas || [])].sort((a, b) => obpGrupoAtencao(a) - obpGrupoAtencao(b)
    || (Number(b.dias_sem_lancamento) || 0) - (Number(a.dias_sem_lancamento) || 0)
    || String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt-BR", { numeric: true }));
}
function obpFiltrarLista(linhas, filtro, prod, termo){
  const t = String(termo || "").trim().toLowerCase();
  const p = prod || {};
  return (linhas || []).filter(a => {
    if(filtro === "producao" && !(p[a.obra_id] && p[a.obra_id].metros > 0)) return false;
    if(filtro === "paradas" && !a.parada) return false;
    if(filtro === "baixa" && !a.pronta_baixa) return false;
    if(t && !`${a.codigo || ""} ${a.nome || ""} ${a.rotulo || ""}`.toLowerCase().includes(t)) return false;
    return true;
  });
}
function obpContagens(linhas, prod){
  const p = prod || {};
  return { todas: (linhas || []).length,
    producao: (linhas || []).filter(a => p[a.obra_id] && p[a.obra_id].metros > 0).length,
    paradas: (linhas || []).filter(a => a.parada).length,
    baixa: (linhas || []).filter(a => a.pronta_baixa).length };
}


function obpNomeSemCodigo(a){
  const nome = String(a.rotulo || a.nome || ""), prefixo = `${a.codigo || ""} · `;
  return a.codigo && nome.startsWith(prefixo) ? nome.slice(prefixo.length) : nome;
}



function obpRitmoHTML(a){
  const r = obpRitmo(a);
  if(r.atual == null) return '<span class="meta">sem diário recente</span>';
  const cmp = r.delta != null ? (() => {
    const pct = Math.round(Math.abs(r.delta) * 100);
    const cls = pct === 0 ? "igual" : r.delta > 0 ? "bom" : "ruim";
    const seta = pct === 0 ? "=" : r.delta > 0 ? "▲" : "▼";
    return `<span class="obp-cmp ${cls}"><span aria-hidden="true">${seta}</span> ${pct}%</span>`;
  })() : "";
  return `<div class="obp-cel"><strong>${esc(obpNum(r.atual))} m/dia</strong> ${  cmp}</div>${r.media != null ? `<div class="meta">média ${esc(obpNum(r.media))} m/dia</div>` : ""}`;
}
function obpAvancoHTML(a){
  if(a.sem_previstas || !(Number(a.previstas) > 0)) return `<span class="meta">sem previstas</span>${Number(a.executadas) > 0 ? ` <span class="meta">· ${esc(obpPlural(a.executadas, "executada", "executadas"))}</span>` : ""}`;
  const falta = Number(a.faltam_metros) > 0 ? `faltam ${obpNum(Math.round(a.faltam_metros), 0)} m` : Number(a.faltam_estacas) > 0 ? `faltam ${obpPlural(a.faltam_estacas, "estaca", "estacas")}` : "100% · baixa pendente";
  return uiProgresso(a.executadas, a.previstas, falta);
}
function obpPrevisaoHTML(a, hoje){
  if(a.pronta_baixa) return '<span class="tag verde">previsto concluído</span>';
  if(!a.previsao_termino){
    const porque = typeof obrSemPrevisaoTitulo === "function" ? obrSemPrevisaoTitulo(a) : "";
    return `<span class="meta" title="${esc(porque)}">sem previsão</span>`;
  }
  const f = a.folga_dias;
  const tag = f == null ? "" : `<span class="tag ${Number(f) < 0 ? "vermelho" : "verde"}">${Number(f) < 0 ? esc(obpNum(-f, 0)) + " d de atraso" : esc(obpNum(f, 0)) + " d de folga"}</span>`;
  return `<div>${  tag}</div><div class="meta">termina ~${esc(obpDataCurta(a.previsao_termino, hoje))}</div>`;
}

function obpListaHTML(cfg){
  const c = cfg || {}, p = c.prod || {}, k = c.contagens || {}, hoje = c.hoje;
  const chips = `<div class="obp-filtros" role="group" aria-label="Filtrar obras em execução">${OBP_FILTROS_LISTA.map(f =>
    `<button type="button" class="ui-filtro${c.filtro === f.id ? " ativo" : ""}" data-obp-filtro="${esc(f.id)}" aria-pressed="${c.filtro === f.id ? "true" : "false"}">${esc(f.rotulo)} <span class="obp-cont">${esc(obpNum(k[f.id] || 0, 0))}</span></button>`).join("")}</div>`;
  const tabela = uiTabela({
    erro: c.erro || "",
    vazio: k.todas ? "Nenhuma obra com esse filtro." : "Nenhuma obra em andamento.",
    chaveLinha: "obra_id",
    linhas: c.erro ? [] : (c.linhas || []),
    colunas: [
      { chave: "obra", rotulo: "Obra", html: a => `<div class="obp-cel"><span class="ui-codigo">${esc(a.codigo || "")}</span> <strong>${esc(obpNomeSemCodigo(a))}</strong></div>${a.parada && a.ultimo_rdo ? `<span class="tag ambar">parada ${esc(obpHaDias(a.dias_sem_lancamento))}</span>` : !a.ultimo_rdo ? '<span class="tag cinza">sem diário</span>' : ""}` },
      { chave: "avanco", rotulo: "Avanço", html: obpAvancoHTML },
      { chave: "ritmo", rotulo: "Ritmo", html: obpRitmoHTML },
      { chave: "producao", rotulo: `Produção ${OBP_DIAS_PULSO} dias`, html: a => { const x = p[a.obra_id]; return x && x.metros > 0
        ? `<div><strong>${esc(obpNum(x.metros, 1))} m</strong></div><div class="meta">${esc(obpPlural(x.estacas, "estaca", "estacas"))} · ${esc(obpPlural(x.dias, "dia", "dias"))}</div>` : '<span class="meta">sem produção</span>'; } },
      { chave: "previsao", rotulo: "Previsão de término", html: a => obpPrevisaoHTML(a, hoje) },
      { chave: "ultima", rotulo: "Última atividade", html: a => a.ultimo_rdo ? `<div>${esc(obpDataCurta(a.ultimo_rdo, hoje))}</div><div class="meta">${esc(obpHaDias(a.dias_sem_lancamento))}</div>` : '<span class="meta">sem diário</span>' }
    ]
  });
  return `<div class="obp-lista">${  chips}${  tabela}</div>`;
}



function obpPainelHTML(d){
  const x = d || {}, a = x.andamento || null, hoje = x.hoje, er = x.erros || {};
  const sit = obpSituacao(a, x.obra, hoje);
  const faixa = er.andamento ? uiFaixaSituacao([], "perigo", { erro: "Não foi possível ler o andamento da obra." }) : uiFaixaSituacao(sit.frases, sit.tom);

  let kpis;
  if(er.andamento) kpis = "";
  else if(!a) kpis = uiVazio(x.obra && x.obra.status === "paralisada" ? "Obra paralisada: avanço, ritmo e previsão voltam quando ela retomar." : "Avanço, ritmo e previsão aparecem quando a obra está em andamento.");
  else {
    const r = obpRitmo(a);
    const sem = typeof obrSemPrevisaoTitulo === "function" ? obrSemPrevisaoTitulo(a) : "";
    const prevCtx = a.pronta_baixa ? "todas as previstas executadas" : a.previsao_termino
      ? (a.folga_dias == null ? "sem fim previsto na obra" : Number(a.folga_dias) < 0 ? `${obpPlural(-a.folga_dias, "dia", "dias")} de atraso` : `${obpPlural(a.folga_dias, "dia", "dias")} de folga`) : sem;
    kpis = `<div class="obp-topo"><div class="obp-anel">${  uiProgresso(a.executadas, a.previstas, "concluída", { forma: "anel", vazio: "Sem estacas previstas." })}</div><div class="ui-kpis obp-kpis">${  [
      uiKpi(`${obpNum(a.executadas, 0)} de ${obpNum(a.previstas, 0)}`, "Estacas", `${obpNum(a.metros_executados, 1)} m executados${Number(a.refuradas) ? ` · ${obpPlural(a.refuradas, "refurada", "refuradas")}` : ""}`),
      uiKpi(r.atual != null ? `${obpNum(r.atual)} m/dia` : "", "Ritmo", r.media != null ? `média da obra ${obpNum(r.media)} m/dia` : "sem diário para calcular", r.delta != null ? { delta: r.delta, texto: "vs média" } : null),
      uiKpi(a.pronta_baixa ? "concluída" : a.previsao_termino ? obpDataCurta(a.previsao_termino, hoje) : "", "Previsão de término", prevCtx),
      uiKpi(a.ultimo_rdo ? obpDataCurta(a.ultimo_rdo, hoje) : "", "Último lançamento", a.ultimo_rdo ? (a.parada ? `parada ${obpHaDias(a.dias_sem_lancamento)}` : obpHaDias(a.dias_sem_lancamento)) : "sem diário lançado")
    ].join("")}</div></div>`;
  }

  const dias = obpPulsoDias(x.pulso, hoje);
  const media = obpRitmo(a).media;
  const pulso = er.pulso ? uiPulso([], null, { erro: "Não foi possível ler a produção dos últimos dias." })
    : uiPulso(dias.map(z => z.metros), media, { rotulos: dias.map(z => obpDataCurta(z.data, hoje)), unidade: "m", vazio: "Sem produção nos últimos 14 dias." });
  const semProd = x.diasSemProducao == null ? "" : `<p class="meta obp-semprod">${x.diasSemProducao
    ? esc(`${obpPlural(x.diasSemProducao, "dia que conta", "dias que contam")} para a obra sem produção nas duas semanas (os dias úteis que o faturamento mínimo da medição olha).`)
    : "Produção em todos os dias que contam para a obra nas duas semanas."}</p>`;

  const ev = er.tempo ? null : (x.eventos || []);
  const tempo = uiLinhaTempo(ev || [], { erro: er.tempo ? "Não foi possível ler a linha do tempo." : "", tipos: OBP_TIPOS_TEMPO, filtro: x.filtroTempo || "",
    vazio: `Nada lançado nos últimos ${OBP_DIAS_TEMPO} dias.` });
  const verTudo = `<p class="obp-vertudo"><button type="button" class="ui-btn" data-obp-ir="timeline">Ver a linha do tempo inteira</button> <button type="button" class="ui-btn" data-obp-ir="rdos">Diários</button> <button type="button" class="ui-btn" data-obp-ir="estacas">Estacas</button></p>`;

  const diam = er.diametro ? uiErro("Não foi possível ler as estacas.") : !(x.porDiametro || []).length ? uiVazio("Nenhuma estaca cadastrada.")
    : (x.porDiametro || []).map(g => uiProgresso(g.executadas, g.previstas, g.diametro ? `Ø ${obpNum(g.diametro, 0)} mm` : "sem diâmetro")).join("");
  const contatos = er.contatos ? uiErro("Não foi possível ler os contatos.") : !(x.contatos || []).length ? uiVazio("Nenhum contato do cliente ligado à obra.")
    : (x.contatos || []).map(ct => uiLinhaItem(ct.nome || "Sem nome", [ct.cargo, ct.telefone, ct.email].filter(Boolean).join(" · "), "", "")).join("");
  const ob = x.obra || {};
  const end1 = [ob.logradouro, ob.numero, ob.complemento].filter(Boolean).join(", ");
  const end2 = [ob.bairro, ob.cidade ? ob.cidade + (ob.uf ? "/" + String(ob.uf).toUpperCase() : "") : "", ob.cep].filter(Boolean).join(" · ");
  const busca = [end1, ob.bairro, ob.cidade, ob.uf].filter(Boolean).join(", ");
  const endereco = !end1 && !end2 ? uiVazio("Endereço não cadastrado.")
    : `<p class="obp-end">${end1 ? esc(end1) + "<br>" : ""}${esc(end2)}</p>${busca ? `<p><a class="ui-btn" href="https://www.google.com/maps/search/?api=1&amp;query=${esc(encodeURIComponent(busca))}" target="_blank" rel="noopener noreferrer">Abrir no mapa</a></p>` : ""}`;

  return `<div class="obp-painel">${  faixa}${  kpis}
    <div class="obp-grade"><div class="obp-principal">
      ${uiSecao("maquina", "Pulso dos últimos 14 dias", pulso + semProd, "metros por dia")}
      ${uiSecao("relogio", "Linha do tempo", tempo + verTudo, `últimos ${OBP_DIAS_TEMPO} dias`)}
    </div><aside class="obp-lateral">
      ${uiSecao("check", "Avanço por diâmetro", `<div class="obp-diam">${  diam}</div>`)}
      ${uiSecao("equipe", "Contatos da obra", contatos)}
      ${uiSecao("local", "Endereço", endereco)}
    </aside></div></div>`;
}


let _obpSeq = 0;
let _obpDados = null;

async function carregarPainelObra(obraId){
  const box = $("obp-painel");
  if(!box) return;
  const seq = ++_obpSeq;
  if(!obraId){ box.innerHTML = uiVazio("Salve a obra para ver o painel."); return; }
  box.innerHTML = uiCarregando("Carregando o painel da obra…");
  const hoje = hojeISO(), iniPulso = obpSomarDias(hoje, -(OBP_DIAS_PULSO - 1)), iniTempo = obpSomarDias(hoje, -(OBP_DIAS_TEMPO - 1));
  const seguro = (p) => Promise.resolve(p).then(r => r || { data: null, error: null }, e => ({ data: null, error: e }));
  const lida = typeof obrPrevisaoLida === "function" ? obrPrevisaoLida(obraId) : null;
  const comFeriados = typeof podeVerValorObra === "function" && podeVerValorObra() && typeof obfDiaConta === "function";
  const [and, pulso, exec, diarios, ocorr, est, cont, fer] = await Promise.all([
    seguro(lida || sb.from("vw_sc_obra_andamento").select("*").eq("obra_id", obraId).maybeSingle()),
    seguro(sb.from("vw_rdo_dia").select("rdo_id,data,metros_dia,estacas_dia").eq("obra_id", obraId).gte("data", iniPulso).lte("data", hoje)),
    seguro(lerTudo(() => sb.from("rdo_execucao_estaca").select("id,estaca_numero,diametro_mm,profundidade_executada,volume_concreto_m3,perfuracao_inicio,maquina_codigo,operador_id,rdo:rdo!inner(obra_id,data)")
      .eq("rdo.obra_id", obraId).gte("rdo.data", iniTempo).is("descartada_em", null))),
    seguro(sb.from("vw_rdo_resumo").select("id,data,status,qtd_estacas_executadas,metragem_total,maquina,turno_campo").eq("obra_id", obraId).gte("data", iniTempo)),
    seguro(sb.from("ocorrencias").select("id,data,tipo,motivo,descricao,paralisado,em_razao_cliente,periodo_inicio,periodo_fim").eq("obra_id", obraId).gte("data", iniTempo)),
    seguro(lerTudo(() => sb.from("estacas").select("id,diametro_mm,status").eq("obra_id", obraId))),
    seguro(sb.from("cliente_contato_obras").select("contato_id,contato:cliente_contatos(nome,cargo,telefone,email,ativo)").eq("obra_id", obraId)),
    seguro(comFeriados ? sb.from("feriados").select("data,abrangencia,uf,codigo_ibge").gte("data", iniPulso).lte("data", hoje) : null)
  ]);

  const opIds = [...new Set((exec.data || []).map(e => e.operador_id).filter(Boolean))];
  const ops = {};
  if(opIds.length){
    const r = await seguro(sb.from("funcionarios").select("id,nome").in("id", opIds));
    (r.data || []).forEach(f => { ops[f.id] = f.nome; });
  }
  if(seq !== _obpSeq || obraId !== obraEditId) return;
  [["andamento", and], ["pulso", pulso], ["estacas do campo", exec], ["diários", diarios], ["ocorrências", ocorr], ["estacas", est], ["contatos", cont], ["feriados", fer]]
    .forEach(([n, r]) => { if(r.error) console.error("Painel da obra, " + n + ":", r.error); });
  const obra = (typeof _obrAberta !== "undefined" && _obrAberta && _obrAberta.id === obraId) ? _obrAberta : { id: obraId };
  const diasPulso = obpPulsoDias(pulso.data, hoje);
  const diasSemProducao = comFeriados && !fer.error && !pulso.error ? obpDiasSemProducao(diasPulso, hoje, iso => obfDiaConta(iso, obra, fer.data || []).conta) : null;
  _obpDados = {
    obra, hoje, andamento: and.error ? null : (and.data || null), pulso: pulso.data || [], diasSemProducao,
    eventos: obpEventos({ execucoes: exec.data, diarios: diarios.data, ocorrencias: ocorr.data, operadores: ops }), filtroTempo: "",
    porDiametro: obpPorDiametro(est.data), contatos: (cont.data || []).map(c => c.contato).filter(c => c && c.ativo !== false),
    erros: { andamento: !!and.error, pulso: !!pulso.error, tempo: !!(exec.error && diarios.error && ocorr.error), diametro: !!est.error, contatos: !!cont.error }
  };
  box.innerHTML = obpPainelHTML(_obpDados);
}
function obpCliquePainel(ev){
  const ir = ev.target.closest("[data-obp-ir]");
  if(ir){ document.querySelector(`#obr-notebook button[data-tab="${CSS.escape(ir.dataset.obpIr)}"]`)?.click(); return; }
  const t = ev.target.closest(".ui-tempo-filtros [data-tipo]");
  if(t && _obpDados){
    _obpDados.filtroTempo = t.dataset.tipo || "";
    const box = $("obp-painel");
    if(box) box.innerHTML = obpPainelHTML(_obpDados);
  }
}


let _obpLista = null;
let _obpFiltro = "todas";
function obpZerarLista(){ _obpLista = null; }
async function obpLerLista(){
  const hoje = hojeISO(), ini = obpSomarDias(hoje, -(OBP_DIAS_PULSO - 1));
  const [and, prod] = await Promise.all([
    sb.from("vw_sc_obra_andamento").select("*"),
    lerTudo(() => sb.from("vw_rdo_dia").select("rdo_id,obra_id,data,metros_dia,estacas_dia").gte("data", ini).lte("data", hoje), "rdo_id")
  ]);
  if(and.error) console.error("Obras em execução:", and.error);
  if(prod.error) console.error("Obras em execução, produção:", prod.error);
  const p = {};
  (prod.data || []).forEach(l => {
    const x = p[l.obra_id] || (p[l.obra_id] = { metros: 0, estacas: 0, dias: new Set() });
    x.metros += Number(l.metros_dia) || 0; x.estacas += Number(l.estacas_dia) || 0;
    if(Number(l.metros_dia) > 0) x.dias.add(String(l.data).slice(0, 10));
  });
  Object.values(p).forEach(x => { x.dias = x.dias.size; });
  return { linhas: and.data || [], prod: p, erro: and.error ? "Não foi possível ler o andamento das obras." : "" };
}
async function renderObrasExecucao(){
  const cont = $("obr-conteudo");
  if(!cont) return;
  if(!_obpLista){
    cont.innerHTML = uiCarregando("Carregando as obras em execução…");
    const lido = await obpLerLista();
    if(_obrView !== "execucao") return;
    _obpLista = lido;
  }
  const hoje = hojeISO();
  const etq = typeof _obrEtq !== "undefined" ? _obrEtq : {};
  const base = _obpLista.linhas.map(a => ({ ...a, rotulo: (etq[a.obra_id] && etq[a.obra_id].etiqueta) || a.nome }));
  const k = obpContagens(base, _obpLista.prod);
  const linhas = obpOrdenarAtencao(obpFiltrarLista(base, _obpFiltro, _obpLista.prod, $("obr-busca")?.value || ""));
  const cnt = $("obr-contador");
  if(cnt) cnt.textContent = `${linhas.length} de ${k.todas} em execução`;
  cont.innerHTML = obpListaHTML({ linhas, prod: _obpLista.prod, contagens: k, filtro: _obpFiltro, hoje, erro: _obpLista.erro });
}
function obpCliqueLista(ev){
  const f = ev.target.closest("[data-obp-filtro]");
  if(!f) return false;
  _obpFiltro = f.dataset.obpFiltro || "todas";
  renderObrasExecucao();
  return true;
}

let _obpVisaoInicialFeita = false;
function obpVisaoInicial(){
  if(_obpVisaoInicialFeita || typeof usuarioAtual === "undefined" || !usuarioAtual) return null;
  _obpVisaoInicialFeita = true;
  return OBP_CARGOS_EXECUCAO.includes(usuarioAtual.cargo) ? "execucao" : null;
}

function ligarObraPainel(){
  $("obp-painel")?.addEventListener("click", obpCliquePainel);
}
if(typeof document !== "undefined"){
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarObraPainel);
  else ligarObraPainel();
}


if(typeof module === "object" && module && module.exports){
  module.exports = { OBP_DIAS_PULSO, obpSituacao, obpRitmo, obpPulsoDias, obpDiasSemProducao, obpEventos, obpPorDiametro, obpOrdenarAtencao,
    obpFiltrarLista, obpContagens, obpListaHTML, obpPainelHTML };
}
