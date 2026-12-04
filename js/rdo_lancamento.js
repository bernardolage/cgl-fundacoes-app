










function rlaEquipeDe(ultima, atuais, ativos){
  const nome = (s) => String(s || "").trim().toLowerCase();
  const tem = new Set((atuais || []).map(e => e.funcionario_id || nome(e.nome_avulso)).filter(Boolean));
  const out = { novos: [], repetidos: 0, inativos: 0 };
  (ultima || []).forEach(e => {
    const k = e.funcionario_id || nome(e.nome_avulso);
    if(!k) return;
    if(tem.has(k)){ out.repetidos++; return; }
    if(e.funcionario_id && !ativos.has(e.funcionario_id)){ out.inativos++; return; }
    tem.add(k);
    out.novos.push({ funcionario_id: e.funcionario_id || null, nome_avulso: e.funcionario_id ? null : String(e.nome_avulso).trim(),
      funcao_no_dia: e.funcao_no_dia || null, ordem: (atuais || []).length + out.novos.length });
  });
  return out;
}

function rlaHorario(atividades, noturno){
  const pos = (h) => { const m = rgdMin(h); return m == null ? null : noturno && m < 720 ? m + 1440 : m; };
  const ini = [], fim = [];
  (atividades || []).forEach(a => {
    const i = pos(a.h_inicial), f = pos(a.h_final);
    if(i != null) ini.push(i);
    if(f != null) fim.push(i != null && f < i ? f + 1440 : f);
  });
  if(!ini.length || !fim.length) return null;
  const hh = (m) => String(Math.floor((m % 1440) / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  return { entrada: hh(Math.min(...ini)), saida: hh(Math.max(...fim)) };
}

function rlaLocalDe(estacas, numero){
  const n = rgdNormEstaca(numero);
  if(!n || !estacas) return "";
  const txt = new Set(estacas.filter(e => rgdNormEstaca(e.numero) === n).map(e => [e.local, e.bloco].filter(Boolean).join(" · ")));
  return txt.size > 1 ? "mais de um local" : txt.size ? [...txt][0] : "fora do projeto";
}

function rlaPendencias(d){
  const out = [], conta = (n, um, varios, ir) => { if(n) out.push({ txt: `${n} ${n === 1 ? um : varios}`, ir }); };
  if(!d.obra) out.push({ txt: "sem obra", ir: "#rdo-obra" });
  if(!d.maquina) out.push({ txt: "sem máquina", ir: "#rdo-equipamento" });
  if(!d.responsavel) out.push({ txt: "sem responsável", ir: "#rdo-responsavel" });
  if(!d.equipe.length) out.push({ txt: "sem equipe", ir: "#btn-rla-equipe" });
  if(!d.atividades.length) out.push({ txt: "sem atividade", ir: "#btn-rgd-texto" });
  conta(d.equipe.filter(e => !e.aus && !(e.hora_entrada && e.hora_saida)).length, "pessoa sem horário", "pessoas sem horário", "#rdo-equipe-tbody .eq-entrada:not([hidden])");
  conta(d.atividades.filter(a => !a.categoria).length, "atividade sem categoria", "atividades sem categoria", '#rgd-corpo [data-campo="categoria"]');
  conta(d.errosGrade.length, "erro na grade", "erros na grade", "#rgd-avisos");
  conta(d.execucoes.filter(e => e.estaca_numero && !e.numero_boletim_fisico).length, "estaca sem boletim", "estacas sem boletim", '#rgd-corpo [data-campo="boletim"]:not(:disabled)');
  return out;
}


let _rlaEstacas = { obra: null, lista: null };
const rlaAberto = () => !!document.querySelector('#rdo-notebook button[data-tab="lancamento"].ativo');
const rlaEhRaiz = () => $("rdo-tipo-servico")?.value === "estaca_raiz";
const rlaLocalTxt = (numero) => rlaLocalDe(_rlaEstacas.obra === ($("rdo-obra")?.value || null) ? _rlaEstacas.lista : null, numero);

function rlaAbrir(){
  rlaCarregarEstacas();
  rlaConferirNumero();
  rlaAbastecimentoAberto();
  rlaRodape();
}

function rlaAbastecimentoAberto(){
  const d = $("rdo-abast-caixa");
  if(d) d.open = !rlaAberto() || _rdoAbast.length > 0;
}
async function rlaCarregarEstacas(){
  const obra = $("rdo-obra")?.value || null;
  if(!obra || !rlaEhRaiz()) return;
  if(_rlaEstacas.obra !== obra || !_rlaEstacas.lista){
    const r = await lerTudo(() => sb.from("estacas").select("id,numero,local,bloco,diametro_mm").eq("obra_id", obra).eq("tipo", "raiz"));
    if(($("rdo-obra")?.value || null) !== obra) return;
    _rlaEstacas = { obra, lista: r.error ? null : r.data };
  }
  document.querySelectorAll("#rgd-corpo tr[data-idx]").forEach(rgdMostrarLocal);
}

async function rlaSugerirResponsavel(){
  const sel = $("rdo-responsavel"), obra = $("rdo-obra")?.value;
  if(rdoEditId || !obra || !rlaEhRaiz() || sel.value) return;
  const { data } = await sb.from("rdo").select("responsavel_id").eq("obra_id", obra).eq("tipo_servico", "estaca_raiz")
    .not("responsavel_id", "is", null).order("data", { ascending: false }).limit(1);
  const id = data?.[0]?.responsavel_id;
  if(!id || rdoEditId || sel.value || $("rdo-obra").value !== obra) return;
  sel.value = id;
  if(sel.value) $("rdo-responsavel-dica").textContent = "do último diário da obra; confira";
  rlaRodape();
}

async function rlaConferirNumero(){
  const dica = $("rdo-numero-fisico-dica"), n = $("rdo-numero-fisico")?.value.trim(), obra = $("rdo-obra")?.value, ficha = rdoEditId;
  if(!dica) return;
  dica.textContent = "";
  if(!n || !obra || !rlaEhRaiz()) return;
  let q = sb.from("rdo").select("id,data,equipamento:equipamentos(codigo)").eq("obra_id", obra).eq("numero_fisico", n).order("data").limit(3);
  if(ficha) q = q.neq("id", ficha);
  const { data } = await q;
  if(!data?.length || rdoEditId !== ficha || $("rdo-numero-fisico").value.trim() !== n || $("rdo-obra").value !== obra) return;
  dica.textContent = "Número já usado em " + data.map(r => dataBR(r.data) + (r.equipamento?.codigo ? " (" + r.equipamento.codigo + ")" : "")).join(", ") + ". Confira o papel.";
}
async function rlaPuxarEquipe(){
  const obra = $("rdo-obra")?.value, data = $("rdo-data")?.value, maq = $("rdo-equipamento")?.value || null, ficha = rdoEditId;
  if(!obra || !data){ aviso("app-aviso", "Escolha a obra e a data antes de puxar a equipe.", "erro"); return; }
  let q = sb.from("rdo").select("id,data,rdo_equipe!inner(funcionario_id,nome_avulso,funcao_no_dia,ordem)").eq("obra_id", obra).eq("tipo_servico", "estaca_raiz").lt("data", data);
  q = maq ? q.eq("equipamento_id", maq) : q.is("equipamento_id", null);
  const r = await q.order("data", { ascending: false }).limit(1);
  if(r.error){ aviso("app-aviso", "Não consegui ler a última equipe: " + r.error.message, "erro"); return; }
  if(rdoEditId !== ficha || $("rdo-obra").value !== obra) return;
  const ult = r.data?.[0];
  if(!ult){ aviso("app-aviso", `Nenhum diário anterior com equipe nesta obra ${maq ? "e máquina" : "sem máquina"}.`, "erro"); return; }
  const e = rlaEquipeDe([...ult.rdo_equipe].sort((a, b) => (a.ordem || 0) - (b.ordem || 0)), _rdoEquipe, new Set(_rdoFuncs.map(f => f.id)));
  _rdoEquipe.push(...e.novos);
  if(e.novos.length) appMarcarSujo();
  renderRdoEquipe();
  rlaRodape();
  const fora = [e.repetidos ? `${e.repetidos} já na lista` : "", e.inativos ? `${e.inativos} fora por não estar ativo no cadastro` : ""].filter(Boolean).join(", ");
  aviso("app-aviso", `Equipe do diário de ${dataBR(ult.data)}: ${e.novos.length} pessoa(s), sem horário${fora ? ` (${fora})` : ""}.`, "ok");
}
const rlaSemHorario = () => _rdoEquipe.filter(e => !e.liberado_em && !rdoStatusDia(e.status_dia)?.aus && (e.funcionario_id || e.nome_avulso) && !e.hora_entrada && !e.hora_saida);
function rlaHorarioSugerido(){ return rlaHorario(_rdoAtividades, $("rdo-turno")?.value === "noturno"); }

function rlaAplicarHorario(){
  const h = rlaHorarioSugerido();
  if(!h) return;
  rlaSemHorario().forEach(e => { e.hora_entrada = h.entrada; e.hora_saida = h.saida; });
  appMarcarSujo();
  renderRdoEquipe();
  rlaRodape();
}

function rlaRodape(){
  const el = $("rla-rodape"), hor = $("rla-horario");
  if(!el || !rlaAberto()) return;
  const h = rlaHorarioSugerido(), sem = h ? rlaSemHorario().length : 0;
  hor.innerHTML = sem ? `<span class="meta">Pelas atividades, o dia foi de ${esc(h.entrada)} a ${esc(h.saida)}.</span>
    <button type="button" class="btn-sec btn-sm" id="btn-rla-horario" title="Preenche entrada e saída só de quem está sem os dois. Confira antes de salvar: a hora extra sai daqui">Aplicar horário a ${esc(sem)} pessoa(s)</button>` : "";
  const t = rgdHorasPorCategoria(_rgdLinhas), inj = rdoTotaisInjecao(_rdoExecucoes);
  const metros = _rdoExecucoes.reduce((s, e) => s + (Number(e.profundidade_executada) || 0), 0);
  const equipe = _rdoEquipe.filter(e => e.funcionario_id || e.nome_avulso).map(e => ({ ...e, aus: !!rdoStatusDia(e.status_dia)?.aus }));
  const pend = rlaPendencias({ obra: $("rdo-obra").value, maquina: $("rdo-equipamento").value, responsavel: $("rdo-responsavel").value, equipe,
    atividades: _rdoAtividades, errosGrade: _rgdErros, execucoes: _rdoExecucoes });
  const rv = (r, v) => uiRotuloValor(r, esc(v));
  $("rla-somas").innerHTML = rv("Perfurado", num(metros) + " m") + rv("Estacas", new Set(_rdoExecucoes.map(e => rgdNormEstaca(e.estaca_numero)).filter(Boolean)).size)
    + rv("Sacos", num(inj.cimento.saco || 0)) + rv("Injetado", num(inj.vol) + " m³") + rv("Pessoas", equipe.filter(e => !e.aus).length)
    + Object.entries(RGD_CATEGORIAS).map(([k, l]) => rv(l, rgdFmt(t[k]))).join("") + rv("Total de horas", rgdFmt(t.total));
  $("rla-pend").innerHTML = pend.length ? `<span class="rotulo-caps">Falta</span>` + pend.map(p => `<button type="button" class="rla-falta" data-rla-ir="${esc(p.ir)}" title="Ir para o campo">${esc(p.txt)}</button>`).join("")
    : `<span class="meta">Nada pendente neste dia.</span>`;
}

function ligarLancamentoRDO(){
  const ficha = $("rdo-ficha");
  if(!ficha || ficha.dataset.rla) return;
  ficha.dataset.rla = "1";
  const depois = debounce(rlaRodape, 120);
  ["input", "change", "click"].forEach(ev => ficha.addEventListener(ev, depois));
  $("btn-rla-equipe")?.addEventListener("click", () => comBotaoTravado("btn-rla-equipe", rlaPuxarEquipe));
  $("btn-rla-salvar")?.addEventListener("click", () => comBotaoTravado("btn-rla-salvar", () => salvarRDO()));
  ficha.addEventListener("click", (ev) => {
    if(ev.target.closest("#btn-rla-horario")){ rlaAplicarHorario(); return; }
    const ir = ev.target.closest("[data-rla-ir]");
    const alvo = ir && document.querySelector(ir.dataset.rlaIr);
    if(alvo){ alvo.scrollIntoView({ block: "center" }); alvo.focus?.(); }
  });
  $("rdo-numero-fisico")?.addEventListener("change", () => {
    rlaConferirNumero();
    document.querySelectorAll('#rgd-corpo [data-campo="boletim"]').forEach(i => { i.placeholder = $("rdo-numero-fisico").value.trim(); });
  });
  $("rdo-responsavel")?.addEventListener("change", () => { $("rdo-responsavel-dica").textContent = ""; });
  $("rdo-obra")?.addEventListener("change", () => { rlaCarregarEstacas(); rlaConferirNumero(); rlaSugerirResponsavel(); });
  $("rdo-tipo-servico")?.addEventListener("change", () => {
    const aba = document.querySelector("#rdo-notebook button.ativo")?.dataset.tab;
    if(rlaEhRaiz() && aba === "cabecalho") ativarTabRDO("lancamento");
    else if(!rlaEhRaiz() && aba === "lancamento") ativarTabRDO("cabecalho");
    rlaSugerirResponsavel();
  });
}
if(typeof document !== "undefined" && document.addEventListener && typeof window !== "undefined")
  document.addEventListener("DOMContentLoaded", ligarLancamentoRDO);
