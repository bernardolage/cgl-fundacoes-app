














let _capTitulos = [];
let _capFiltroVenc = "";
let _capFiltroOrigem = "";
const CAP_ORIGEM_LBL = { nf_compra: "NF de compra", contrato: "Contrato", avulso: "Avulso", viagem: "Viagem" };
const CAP_ORIGEM_COR = { contrato: "verde", avulso: "ambar", viagem: "cinza" };

function capLadoViagem(v, lado){
  if(!v) return "";
  const tipo = v[lado + "_tipo"], obraId = v[lado + "_obra_id"], desc = v[lado + "_descricao"];
  const loc = (typeof VG_LOC === "object" && VG_LOC) || { base: "Base CGL", obra: "Obra", cliente: "Cliente", fornecedor_manutencao: "Fornecedor / manutenção" };
  if((tipo === "obra" || tipo === "cliente") && obraId) return cmpObra(obraId) || desc || loc[tipo] || tipo;
  return desc || loc[tipo] || tipo || "—";
}
function capViagemTxt(t){ const v = t.viagem; return v ? `${v.numero} · ${capLadoViagem(v, "origem")} → ${capLadoViagem(v, "destino")}` : "viagem"; }
let _capIncluirExp = false;
let _capView = "titulos";
let _capLote = null;

function capPodeExportar(){ return !!usuarioAtual && ["admin","diretor","financeiro","comprador"].includes(usuarioAtual.cargo); }
function capSoma(lista){ return Math.round(lista.reduce((s, t) => s + Number(t.valor || 0), 0) * 100) / 100; }
function capDaqui(dias){ const d = new Date(); d.setDate(d.getDate() + dias); return dataLocalISO(d); }


async function capKpis(){
  const bloco = $("cap-indicadores"); if(!bloco) return;
  if(!podeVerContasPagar()){ bloco.style.display = "none"; return; }
  bloco.style.display = "";
  const hoje = hojeISO(), lim = capDaqui(30);
  const { data, error } = await lerTudo(() => sb.from("titulos_pagar").select("valor,vencimento").is("exportado_em", null));
  const pend = data || [];
  const set = (id, v) => { const el = $(id); if(el) el.textContent = v; };
  if(error){
    ["cap-kpi-titulos", "cap-kpi-titulos-valor", "cap-kpi-vencidos", "cap-kpi-30"].forEach(id => set(id, "—"));
    aviso("app-aviso", "Não foi possível ler os indicadores de Contas a pagar: " + error.message, "erro");
  } else {
    set("cap-kpi-titulos", pend.length);
    set("cap-kpi-titulos-valor", brl(capSoma(pend)));
    set("cap-kpi-vencidos", pend.filter(t => t.vencimento < hoje).length);
    set("cap-kpi-30", brl(capSoma(pend.filter(t => t.vencimento >= hoje && t.vencimento <= lim))));
  }
  set("cap-kpi-contratos", (typeof _contratos === "object" && _contratos ? _contratos : []).filter(c => c.natureza === "fornecedor" && typeof contratoEmAlerta === "function" && contratoEmAlerta(c)).length);
}


function capAtivarView(view){
  document.querySelectorAll("#cap-views [data-view]").forEach(x => x.classList.toggle("ativo", x.dataset.view === view));
  _capView = view;
  renderContasPagar();
}

function renderContasPagar(){
  capKpis();
  if(_capView !== "titulos") _capLote = null;
  return _capView === "titulos" ? renderTitulosPagar() : _capView === "exportacoes" ? renderExportacoes() : renderCustosAvulsosCap();
}

function capAbrirContrato(id){
  if(irParaSecao("contratos") && typeof abrirContrato === "function") abrirContrato(id);
}


async function renderTitulosPagar(){
  const cont = $("cap-conteudo"); if(!cont) return;
  if($("cap-lista-titulo")) $("cap-lista-titulo").textContent = "A pagar";
  if(!podeVerContasPagar()){ cont.innerHTML = `<p class="vazio">Seu perfil não tem acesso às contas a pagar.</p>`; return; }
  await cmpCarregarBase(false);
  const hoje = hojeISO();
  const montar = () => {
  let q = sb.from("titulos_pagar").select("*, recebimento:recebimentos(pedido_id, pedido:pedidos_compra(numero)), nota:notas_compra(recebimentos(pedido_id, pedido:pedidos_compra(numero))), contrato:contratos(numero), viagem:viagens(id,numero,finalidade,origem_tipo,origem_obra_id,origem_descricao,destino_tipo,destino_obra_id,destino_descricao,transportador_placa)").order("vencimento");
  if(_capFiltroOrigem) q = q.eq("origem", _capFiltroOrigem);
  if(_capLote) q = q.eq("exportacao_id", _capLote.id);
  else if(!_capIncluirExp) q = q.is("exportado_em", null);
  if(_capFiltroVenc === "vencidos") q = q.lt("vencimento", hoje);
  if(_capFiltroVenc === "30") q = q.gte("vencimento", hoje).lte("vencimento", capDaqui(30));
  return q;
  };
  const { data, error } = await lerTudo(montar);
  if(error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  _capTitulos = data || [];
  const pend = _capTitulos.filter(t => !t.exportado_em);
  if($("cap-contador")) $("cap-contador").textContent = `${_capTitulos.length} título(s)`;
  const podeExp = capPodeExportar();
  cont.innerHTML = `<div class="lista-topo compacta">
      <span class="meta">Títulos gerados no recebimento das notas (Compras), pelos contratos recorrentes e pelos fretes terceirizados de Logística (origem Viagem). O pagamento é feito no Compor 90; daqui sai o arquivo do que pagar.</span>
      <select id="cap-f-origem" style="margin-left:auto;"><option value="">Todas as origens</option>${Object.entries(CAP_ORIGEM_LBL).map(([k, v]) => `<option value="${esc(k)}"${_capFiltroOrigem === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>
      <select id="cap-f-venc">
        <option value=""${_capFiltroVenc === "" ? " selected" : ""}>Qualquer vencimento</option>
        <option value="vencidos"${_capFiltroVenc === "vencidos" ? " selected" : ""}>Já vencidos</option>
        <option value="30"${_capFiltroVenc === "30" ? " selected" : ""}>Vencem em até 30 dias</option>
      </select>
      <label class="check-inline"><input type="checkbox" id="cap-incluir-exp" ${_capIncluirExp ? "checked" : ""}/> mostrar já exportados</label>
      ${_capLote ? `<span class="tag azul">Lote de ${esc(capDataHora(_capLote.gerado_em))} <button type="button" class="btn-sec btn-sm" id="btn-cap-lote-sair" title="voltar para todos os títulos">✕</button></span> <button type="button" class="btn-sec" id="btn-cap-lote-baixar">Baixar este lote de novo</button>` : ""}
      ${podeExp && !_capLote ? `<button type="button" class="btn" id="btn-cap-exportar" ${pend.length ? "" : "disabled"}>Exportar ${pend.length} não exportado(s) (CSV)</button>` : ""}
    </div>
    ${!_capTitulos.length ? `<p class="vazio">Nenhum título ${_capIncluirExp ? "" : "pendente de exportação"}${_capFiltroVenc ? " nesse vencimento" : ""}.</p>` : `<div class="tabela-rola"><table>
    <thead><tr><th>Vencimento</th><th>Origem</th><th>Fornecedor</th><th>Documento</th><th>Pedido</th><th>Parcela</th><th class="num">Valor</th><th>Obra</th><th>TAG</th><th>Exportado</th></tr></thead>
    <tbody>${_capTitulos.map(t => { const venc = !t.exportado_em && t.vencimento < hoje; const ped = t.recebimento?.pedido;
      const doc = t.origem === "contrato" ? `<a href="#" class="cap-contrato" data-contrato-id="${esc(t.contrato_id)}">${esc(t.contrato?.numero || "contrato")}</a>${t.competencia ? ` <span class="meta">${esc(String(t.competencia).slice(5, 7))}/${esc(String(t.competencia).slice(0, 4))}</span>` : ""}`
        : t.origem === "viagem" ? `${linkViagem(t.viagem_id, t.viagem?.numero || "viagem")} <span class="meta" title="${esc(t.observacoes || "")}">${esc(capLadoViagem(t.viagem, "origem"))} → ${esc(capLadoViagem(t.viagem, "destino"))}${t.nf_numero ? " · " + esc(t.nf_numero) : ""}${t.viagem?.transportador_placa ? " · " + esc(t.viagem.transportador_placa) : ""}</span>`
        : t.origem === "avulso" ? esc(t.nf_numero || t.observacoes || "—") : esc(t.nf_numero || "—");
      const linkPed = (id, n) => `<a href="#" class="cap-pedido" data-pedido-id="${esc(id)}">${esc(n)}</a>`;
      return `<tr><td class="${venc ? "txt-perigo" : ""}"><strong>${dataBR(t.vencimento)}</strong>${venc ? " ⚠" : ""}</td><td><span class="tag ${esc(CAP_ORIGEM_COR[t.origem] || "azul")}">${esc(CAP_ORIGEM_LBL[t.origem] || t.origem)}</span></td><td>${esc(cmpForn(t.fornecedor_id) || "—")}</td><td>${doc}</td>
      <td>${t.nota ?   ntcPedidosHTML(t.nota, linkPed) : ped ? linkPed(t.recebimento.pedido_id, ped.numero) : '<span class="meta">sem pedido</span>'}</td><td>${esc(t.parcela)}/${esc(t.total_parcelas)}</td>
      <td class="num">${brl(t.valor)}</td><td>${t.obra_id ? linkObra(t.obra_id, cmpObra(t.obra_id)) : "—"}</td><td>${t.equipamento_id ? esc(cmpEq(t.equipamento_id)) : "—"}</td>
      <td>${t.exportado_em ? `<span class="tag verde">${dataBR(String(t.exportado_em).slice(0, 10))}</span>` : '<span class="tag ambar">pendente</span>'}</td></tr>`; }).join("")}</tbody>
    <tfoot><tr><td colspan="6"><strong>Total</strong></td><td class="num"><strong>${brl(capSoma(_capTitulos))}</strong></td><td colspan="3"></td></tr></tfoot></table></div>`}`;
  $("cap-f-origem")?.addEventListener("change", e => { _capFiltroOrigem = e.target.value; renderTitulosPagar(); });
  cont.querySelectorAll("a.cap-contrato").forEach(a => a.addEventListener("click", e => { e.preventDefault(); capAbrirContrato(a.dataset.contratoId); }));
  $("cap-f-venc")?.addEventListener("change", e => { _capFiltroVenc = e.target.value; renderTitulosPagar(); });
  $("cap-incluir-exp")?.addEventListener("change", e => { _capIncluirExp = e.target.checked; renderTitulosPagar(); });
  $("btn-cap-exportar")?.addEventListener("click", () => comBotaoTravado("btn-cap-exportar", exportarTitulos));
  $("btn-cap-lote-sair")?.addEventListener("click", () => { _capLote = null; _capIncluirExp = false; renderTitulosPagar(); });
  $("btn-cap-lote-baixar")?.addEventListener("click", () => capBaixarCsv(_capTitulos, _capLote.arquivo || `titulos_a_pagar_${String(_capLote.gerado_em).slice(0, 10)}.csv`));
  cont.querySelectorAll("a.cap-pedido").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    if(irParaSecao("compras") && typeof abrirPedido === "function") abrirPedido(a.dataset.pedidoId);
  }));
}

function capDataHora(ts){ return ts ? new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; }


function capBaixarCsv(lista, nomeArquivo){
  const num2 = v => Number(v || 0).toFixed(2).replace(".", ",");
  const cab = ["Fornecedor","CNPJ/CPF","Documento","Parcela","Total parcelas","Emissao","Vencimento","Valor","Obra","TAG","Observacoes","Origem"];
  const linhas = lista.map(t => { const f = _cmpFornMap[t.fornecedor_id] || {}; const o = _cmpObraMap[t.obra_id];
    const doc = t.origem === "contrato" ? `Contrato ${t.contrato?.numero || ""}${t.competencia ? " " + String(t.competencia).slice(5, 7) + "/" + String(t.competencia).slice(0, 4) : ""}`
      : t.origem === "viagem" ? `Viagem ${capViagemTxt(t)}${t.nf_numero ? " · " + t.nf_numero : ""}`
      : (t.nf_numero || "");
    return [f.razao_social || "", f.cpf_cnpj || "", doc, t.parcela, t.total_parcelas, dataBR(t.emissao), dataBR(t.vencimento), num2(t.valor), o ? `${o.codigo} — ${o.nome}` : "", cmpEq(t.equipamento_id), t.observacoes || "", CAP_ORIGEM_LBL[t.origem] || t.origem || ""].map(csvCel).join(";"); });
  const csv = "\uFEFF" + cab.join(";") + "\n" + linhas.join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = nomeArquivo; a.click();
}




async function exportarTitulos(){
  const pend = _capTitulos.filter(t => !t.exportado_em);
  if(!pend.length) return;
  const arquivo = `titulos_a_pagar_${hojeISO()}_${new Date().toTimeString().slice(0, 5).replace(":", "")}.csv`;
  if(!await uiConfirmar({ titulo: "Exportar títulos", texto: `Exportar ${pend.length} título(s)? Depois de confirmar, eles ficam registrados como um lote na visão Exportações e o arquivo ${arquivo} é gerado.`, confirmar: "Exportar" })) return;
  const { data: lote, error } = await sb.rpc("titulos_exportar_lote", { p_ids: pend.map(t => t.id), p_arquivo: arquivo });
  if(error){ aviso("app-aviso", "Não foi possível exportar; nenhum arquivo foi gerado: " + error.message, "erro"); return; }
  const marcados = new Set(lote?.ids || []);
  capBaixarCsv(pend.filter(t => marcados.has(t.id)), arquivo);
  aviso("app-aviso", `${marcados.size} título(s) exportado(s) no lote ${arquivo}. Se o arquivo não baixar, ele está na visão Exportações.`, "ok");
  renderContasPagar();
}


async function renderExportacoes(){
  const cont = $("cap-conteudo"); if(!cont) return;
  if($("cap-lista-titulo")) $("cap-lista-titulo").textContent = "Exportações";
  if(!podeVerContasPagar()){ cont.innerHTML = `<p class="vazio">Seu perfil não tem acesso às contas a pagar.</p>`; return; }
  const { data, error } = await sb.from("titulos_exportacoes").select("*, autor:profiles(nome)").order("gerado_em", { ascending: false }).limit(300);
  if(error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  const lotes = data || [];
  if($("cap-contador")) $("cap-contador").textContent = `${lotes.length} lote(s)`;
  if(!lotes.length){ cont.innerHTML = `<p class="vazio">Nenhuma exportação ainda. Na visão "A pagar", o botão Exportar gera o arquivo e registra o lote aqui.</p>`; return; }
  cont.innerHTML = `<p class="meta">Cada exportação para o Compor 90 fica registrada como um lote. Clique no lote para ver os títulos e baixar o mesmo arquivo de novo.</p>
    <div class="tabela-rola"><table><thead><tr><th>Gerado em</th><th>Por</th><th class="num">Títulos</th><th class="num">Valor</th><th>Arquivo</th></tr></thead>
    <tbody>${lotes.map(l => `<tr class="cap-lote" data-lote="${esc(l.id)}" style="cursor:pointer;"><td><strong>${esc(capDataHora(l.gerado_em))}</strong></td><td>${esc(l.autor?.nome || "—")}</td><td class="num">${esc(l.quantidade)}</td><td class="num">${brl(l.valor_total)}</td><td class="meta">${esc(l.arquivo || "—")}</td></tr>`).join("")}</tbody></table></div>`;
  cont.querySelectorAll("tr.cap-lote").forEach(tr => tr.addEventListener("click", () => {
    _capLote = lotes.find(l => l.id === tr.dataset.lote) || null; _capFiltroVenc = ""; _capFiltroOrigem = "";
    capAtivarView("titulos");
  }));
}

async function renderCustosAvulsosCap(){
  const cont = $("cap-conteudo"); if(!cont) return;
  if($("cap-lista-titulo")) $("cap-lista-titulo").textContent = "Lançamentos avulsos";
  await cmpCarregarBase(false);
  const { data, error } = await sb.from("custos_avulsos").select("*").order("data", { ascending: false }).limit(500);
  if(error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  if($("cap-contador")) $("cap-contador").textContent = `${(data || []).length} lançamento(s)`;
  if(!data?.length){ cont.innerHTML = `<p class="vazio">Nenhum lançamento avulso. Use "＋ Custo avulso" para multa, IPVA, seguro, locação… Com vencimento, o lançamento vira também título a pagar.</p>`; return; }
  const podeApagar = !!usuarioAtual && ["admin","diretor","financeiro"].includes(usuarioAtual.cargo);
  cont.innerHTML = `<div class="tabela-rola"><table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>TAG</th><th>Obra</th><th>Fornecedor</th><th>Documento</th><th>Vencimento</th><th class="num">Valor</th>${podeApagar ? "<th></th>" : ""}</tr></thead>
    <tbody>${data.map(c => `<tr><td>${dataBR(c.data)}</td><td>${esc(CMP_CAT_LBL[c.categoria] || c.categoria)}</td><td>${esc(semCodOdoo(c.descricao))}</td><td>${esc(cmpEq(c.equipamento_id) || (c.acessorio_jogo ? "jogo " + c.acessorio_jogo : "—"))}</td>
      <td>${c.obra_id ? linkObra(c.obra_id, cmpObra(c.obra_id)) : "—"}</td><td>${esc(cmpForn(c.fornecedor_id) || "—")}</td><td>${esc(c.documento || "—")}</td><td>${c.vencimento ? dataBR(c.vencimento) : '<span class="meta">sem título</span>'}</td><td class="num">${brl(c.valor)}</td>
      ${podeApagar ? `<td><button type="button" class="btn-sec btn-sm" data-del-av="${esc(c.id)}" title="excluir">✕</button></td>` : ""}</tr>`).join("")}</tbody>
    <tfoot><tr><td colspan="8"><strong>Total</strong></td><td class="num"><strong>${brl(data.reduce((s, c) => s + Number(c.valor || 0), 0))}</strong></td>${podeApagar ? "<td></td>" : ""}</tr></tfoot></table></div>`;
  cont.querySelectorAll("[data-del-av]").forEach(b => b.addEventListener("click", async () => {
    if(!await uiConfirmar({ titulo: "Excluir custo avulso", texto: "Excluir este custo avulso?", confirmar: "Excluir", perigo: true })) return;
    const { error } = await sb.from("custos_avulsos").delete().eq("id", b.dataset.delAv);
    if(error){ aviso("app-aviso", "Não foi possível excluir: " + error.message, "erro"); return; }
    renderCustosAvulsosCap();
  }));
}


function ligarContasPagar(){
  if(!$("cap-painel")) return;
  document.querySelectorAll("#cap-views [data-view]").forEach(b => b.addEventListener("click", () => capAtivarView(b.dataset.view)));
  document.querySelector('nav button[data-secao="contaspagar"]')?.addEventListener("click", () => capAtivarView(_capView));
  document.querySelectorAll("#cap-indicadores .ind[data-kpi]").forEach(el => el.addEventListener("click", () => {
    const k = el.dataset.kpi;
    if(k === "contratos"){
      if(!irParaSecao("contratos")) return;
      if(typeof _conLado !== "undefined" && podeVerContratosDespesa() && podeVerContratosReceita()) _conLado = "despesa";
      if($("con-f-vencimento")) $("con-f-vencimento").value = "30";
      renderContratos(); return;
    }
    _capFiltroVenc = k === "vencidos" ? "vencidos" : k === "30" ? "30" : "";
    _capIncluirExp = false; _capFiltroOrigem = ""; _capLote = null;
    capAtivarView("titulos");
  }));
  $("btn-cap-custo-avulso")?.addEventListener("click", () => abrirCustoAvulso({}, () => capAtivarView("avulsos")));
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarContasPagar);
else ligarContasPagar();
