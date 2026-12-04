








let _estTipo = "entrada";
let _estProd = null;
let _estHist = [];
let _estHistTipo = "";
let _estHistVinculos = new Map();
let _estRep = [];
let _estProdMap = {};
let _estObras = [];
let _estEquips = [];
let _estCtrlProd = null;
let _estCarregado = false;
let _estCentros = [];
let _balItens = [];
let _balRetirante = null;
let _balFuncs = null;
let _balHoje = [];
let _balHojeVinculos = new Map();
let _balDestinoOrigem = "";
let _balAlocCache = {};
let _balS56 = false;
let _balAceMap = {};
const BAL_ACE_FAM = { helice: "Hélice contínua", raiz: "estaca raiz", secante: "Hélice secante", trado: "Trado", comum: "Comum" };
const BAL_ACE_COND = { bom_estado: "bom estado", precisa_manutencao: "precisa de manutenção", em_manutencao: "em manutenção",
  sem_marcacao: "sem marcação", sem_avaliacao: "sem avaliação", sucata: "sucata", baixado: "baixado" };
let _balVincPre = null;

let _balOsRpc = null;
let _balAceRpc = null;

const EST_TIPO_LBL = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste", devolucao: "Devolução", transferencia: "Transferência" };
const EST_TIPO_COR = { entrada: "verde", saida: "ambar", ajuste: "azul", devolucao: "verde", transferencia: "cinza" };
const EST_AJUDA = {
  entrada: "Compra ou recebimento: soma ao estoque e atualiza o custo do produto. Saída é no quadro \"Saída de material\", acima.",
  ajuste: "Inventário: informe a quantidade CONTADA; o sistema lança a diferença para o estoque ficar igual à contagem."
};

function estPodeEditar(){


  return !!usuarioAtual && ["admin","diretor","almoxarife","comprador","gestor_acessorios", "gestor_manutencao","logistica","auxiliar_almoxarifado"].includes(usuarioAtual.cargo);
}


function balSoEpi(){ return !estPodeEditar() && typeof sstPodeOperar === "function" && sstPodeOperar(); }



function estPodeContar(p){
  if(estPodeEditar()) return true;
  if(!balSoEpi()) return false;
  return p === undefined ? true : balEhEpiAloc(p);
}



const EST_CARDS_EPI = ["bal-card", "est-ent-card", "epi-card"];
const _estMarcas = {};
let _estCardsLocal = "estoque";
function estMoverCardsEpi(alvo){
  const destino = alvo === "sesmt" ? $("sst-epi-aba") : null;
  if(alvo === "sesmt" && !destino) return;
  const local = destino ? "sesmt" : "estoque";
  if(local === _estCardsLocal) return;
  EST_CARDS_EPI.forEach(id => {
    const card = $(id); if(!card) return;
    if(!_estMarcas[id]){ _estMarcas[id] = document.createComment(" lugar do " + id + " no Estoque "); card.parentNode.insertBefore(_estMarcas[id], card); }
    if(destino) destino.appendChild(card);
    else _estMarcas[id].parentNode.insertBefore(card, _estMarcas[id]);
  });
  _estCardsLocal = local;
}
function estProdTxt(p){ return p ? `${prodTxt(p)}` : "—"; }

function estChipOdoo(p){
  if(!p || !p.odoo_saldo_em) return "";
  const d = new Date(p.odoo_saldo_em);
  return ` <span class="tag azul" title="saldo copiado do Odoo (WH/Estoque, SESMT, Usinagem) até o corte">saldo do Odoo em ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span>`;
}


async function carregarEstoque(force){
  if(!$("est-reposicao")) return;
  if(force || !_estCarregado){
    const [fo, ob, eq, cc, s56] = await Promise.all([
      sb.from("fornecedores").select("id,razao_social").eq("ativo", true).order("razao_social"),
      sb.from("obras").select("id,codigo,nome,status").in("status", ["em_andamento","planejada","paralisada"]).order("codigo", { ascending: false }),
      sb.from("equipamentos").select("id,codigo,nome,tipo").eq("ativo", true).not("tipo", "in", "(caminhao,veiculo)").order("codigo"),
      sb.from("centros_custo").select("id,nome,tipo").eq("ativo", true).order("tipo", { ascending: false }).order("nome"),
      sb.from("movimentacoes_estoque").select("destino_acessorio_id").limit(1)
    ]);
    _balS56 = !s56.error;
    _estCentros = cc.data || [];
    $("ent-fornecedor").innerHTML = '<option value="">— não informado —</option>' + (fo.data || []).map(f => `<option value="${esc(f.id)}">${esc(f.razao_social)}</option>`).join("");
    _estObras = ob.data || []; _estEquips = (eq.data || []).sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), "pt-BR", { numeric: true }));

    balPreencherDestino();
    _estCarregado = true;
  }
  const pode = estPodeEditar();
  ["btn-est-controlar"].forEach(id => { const b = $(id); if(b) b.style.display = pode ? "" : "none"; });
  const soEpi = balSoEpi();
  const epiFora = soEpi && _estCardsLocal !== "sesmt";
  if($("bal-card")){ $("bal-card").style.display = pode || soEpi ? "" : "none"; $("bal-card").hidden = epiFora; }
  if($("est-epi-aviso")) $("est-epi-aviso").hidden = !epiFora;
  if($("est-ent-card")) $("est-ent-card").hidden = !estPodeContar();
  if(soEpi){
    if($("bal-titulo")) $("bal-titulo").textContent = "Saída de EPI e uniforme";
    if($("bal-ajuda")) $("bal-ajuda").textContent = "entrega ao colaborador: o custo cai na obra, na TAG ou no setor e o item vai para a ficha de EPI de quem retira";
    if($("bal-item")) $("bal-item").placeholder = "bipe o código ou digite um EPI ou uniforme…";
  }
  if($("est-dev-card")) $("est-dev-card").style.display = pode ? "" : "none";
  estAplicarTipo();

  if(typeof epiAplicarVisibilidade === "function"){ epiAplicarVisibilidade(); if(podeVerEpi()) epiRenderRelatorio("epi-conteudo"); }
  if(typeof epcCarregar === "function") epcCarregar();
  if($("epi-card")) $("epi-card").hidden = epiFora;
  await Promise.all([carregarReposicao(), carregarUltimasEntradas(), pode || soEpi ? carregarSaidasHoje() : null, balOsPreparar(), carregarPendenciasEstoque()]);
}






let _estPend = [];
function estPodeDecidir(){ return !!usuarioAtual && ["diretor", "admin"].includes(usuarioAtual.cargo); }
function estMsgAjuste(r){
  if(!r) return "Contagem lançada.";
  if(r.situacao === "pendente") return "Contagem enviada ao diretor: o estoque muda quando ele aprovar.";
  if(r.situacao === "sem_diferenca") return "A contagem é igual ao estoque atual. Nada a lançar.";
  return r.primeira ? "Primeira atualização de estoque registrada: estoque igual à contagem." : "Contagem lançada — estoque ajustado.";
}
async function carregarPendenciasEstoque(){
  const card = $("est-pend-card"), cont = $("est-pend-conteudo"); if(!card || !cont) return;
  const dir = estPodeDecidir();
  let q = sb.from("estoque_pendencias")
    .select("id,tipo,setor,prazo,quantidade,saldo_antes,justificativa,created_at,produto:produtos(id,codigo,nome,unidade,estoque_atual,estoque_minimo,estoque_ideal,controle_reposicao,custo_ultimo,odoo_saldo_em,estoque_atualizado_em)")
    .eq("situacao", "aberta").order("created_at");
  q = dir ? q.in("tipo", ["ajuste", "saida_rascunho"]) : q.eq("tipo", "atualizar_estoque");
  const { data, error } = await q;
  if(error){ card.style.display = "none"; return; }
  const sesmt = typeof sstPodeOperar === "function" && sstPodeOperar();
  _estPend = (data || []).filter(e => dir || (e.setor === "sesmt" ? sesmt : estPodeEditar()));
  card.style.display = _estPend.length ? "" : "none";
  $("est-pend-contador").textContent = _estPend.length ? String(_estPend.length) : "";
  $("est-pend-ajuda").textContent = dir
    ? "contagem da segunda em diante e saída sem saldo depois da contagem: aprovar ou recusar"
    : "saída sem saldo antes da primeira contagem: contar o produto em até 7 dias";
  cont.innerHTML = `<div class="tabela-rola"><table class="itens-tabela"><thead><tr><th>Produto</th><th>${dir ? "Pedido" : "Prazo"}</th><th class="num">Saldo no app</th><th>${dir ? "Justificativa" : "Setor"}</th><th class="col-acao"></th></tr></thead>
    <tbody>${  _estPend.map(estPendLinha).join("")}</tbody></table></div>`;
  cont.querySelectorAll("[data-pend-acao]").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => estPendAcao(b.dataset.pendAcao, b.dataset.id))));
}
function estPendLinha(e){
  const p = e.produto || {};
  const saldo = `${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}`;
  if(e.tipo === "atualizar_estoque"){
    const vencida = !!e.prazo && e.prazo < hojeISO();
    return `<tr><td>${esc(prodTxt(p))}</td>
      <td><span class="tag ${vencida ? "vermelho" : "ambar"}">${vencida ? "vencida em" : "até"} ${dataBR(e.prazo)}</span></td>
      <td class="num">${  saldo}</td><td>${e.setor === "sesmt" ? "SESMT" : "Almoxarifado"}</td>
      <td class="col-acao"><button type="button" class="btn-sec btn-sm" data-pend-acao="contar" data-id="${esc(e.id)}" title="lança a primeira contagem do produto: o estoque fica igual ao contado">Contar</button></td></tr>`;
  }
  const rasc = e.tipo === "saida_rascunho";
  const pedido = rasc
    ? `saída de ${num(e.quantidade)} com saldo ${num(e.saldo_antes)}`
    : `contou ${num(e.quantidade)} (antes ${num(e.saldo_antes)}; diferença ${num(Number(e.quantidade) - Number(e.saldo_antes))})`;
  return `<tr><td>${esc(prodTxt(p))}</td>
    <td><span class="tag ${rasc ? "vermelho" : "azul"}">${rasc ? "saída em rascunho" : "contagem"}</span> ${  pedido} <span class="meta">${dataBR(String(e.created_at || "").slice(0, 10))}</span></td>
    <td class="num">${  saldo}</td><td>${esc(e.justificativa || "")}</td>
    <td class="col-acao" style="white-space:nowrap;"><button type="button" class="btn-sec btn-sm" data-pend-acao="aprovar" data-id="${esc(e.id)}" title="${rasc ? "baixa a saída do estoque" : "lança a diferença no estoque"}">Aprovar</button>
      <button type="button" class="btn-sec btn-sm" data-pend-acao="recusar" data-id="${esc(e.id)}" title="não mexe no estoque; fica registrado">Recusar</button></td></tr>`;
}
async function estPendAcao(acao, id){
  const e = _estPend.find(x => x.id === id); if(!e) return;
  const p = e.produto || {};
  if(acao === "contar"){
    const r = await uiPedirValores({ titulo: "Lançar contagem", texto: `Quantidade contada de ${prodTxt(p)} (${p.unidade || "un"}). Saldo no app: ${num(p.estoque_atual || 0)}.`, confirmar: "Lançar contagem",
      campos: [{ id: "qtd", rotulo: `Quantidade contada (${p.unidade || "un"})`, tipo: "number", obrigatorio: true }] });
    if(!r) return;
    const v = r.qtd;
    const n = Number(String(v).replace(",", "."));
    if(String(v).trim() === "" || isNaN(n) || n < 0){ aviso("app-aviso", "Informe a quantidade contada.", "erro"); return; }
    const { data, error } = await sb.rpc("estoque_ajustar", { p_produto: p.id, p_contada: n, p_documento: "Inventário" });
    if(error){ aviso("app-aviso", "Contagem não lançada: " + error.message, "erro"); return; }
    aviso("app-aviso", estMsgAjuste(data), "ok");
  } else {
    const aprovar = acao === "aprovar";
    let motivo = null;
    if(!aprovar){
      const r = await uiPedirValores({ titulo: "Recusar", confirmar: "Recusar", campos: [{ id: "motivo", rotulo: "Motivo da recusa (opcional)", tipo: "textarea", linhas: 2 }] });
      if(!r) return;
      motivo = r.motivo;
    }
    const { error } = await sb.rpc("estoque_pendencia_decidir", { p_id: id, p_aprovar: aprovar, p_motivo: motivo || null });
    if(error){ aviso("app-aviso", "Não foi possível decidir: " + error.message, "erro"); return; }
    aviso("app-aviso", !aprovar ? "Recusado: o estoque não mudou e a decisão ficou registrada."
      : e.tipo === "saida_rascunho" ? "Saída aprovada: o estoque foi baixado." : "Contagem aprovada: o estoque foi ajustado.", "ok");
  }
  if(typeof carregarProdutos === "function") carregarProdutos();
  if(typeof carregarDashboard === "function") carregarDashboard();
  await Promise.all([carregarPendenciasEstoque(), carregarReposicao(), carregarUltimasEntradas()]);
}

async function estAbrirPendencias(){
  if(typeof irParaSecao === "function" && !irParaSecao("estoque")) return;
  await carregarPendenciasEstoque();
  $("est-pend-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
}













const BAL_METODOS = [["helice_continua", "Hélice contínua"], ["escavada", "Trado mecanizado (escavada)"], ["raiz", "Raiz"],
  ["secante", "Hélice secante"], ["hsa", "HSA"], ["strauss", "Strauss"], ["pre_moldada", "Pré-moldada"], ["outro", "Outro"]];
function balPreencherDestino(){
  const sel = $("bal-destino"); if(!sel) return;
  const obras = _estObras.filter(o => o.status === "em_andamento");
  const grupo = t => _estCentros.filter(c => c.tipo === t).map(c => `<option value="cc:${esc(c.id)}">${esc(c.nome)}</option>`).join("");
  sel.innerHTML = `<option value="">— obra, TAG ou setor —</option>`
    + `<optgroup label="Obra em andamento">${obras.map(o => `<option value="obra:${esc(o.id)}">${esc(o.codigo)} — ${esc(o.nome)}</option>`).join("")}</optgroup>`
    + `<optgroup label="TAG">${_estEquips.map(e => `<option value="eq:${esc(e.id)}">${esc(e.codigo)} — ${esc(e.nome || "")}</option>`).join("")}</optgroup>`
    + `<optgroup label="Setor">${grupo("setor")}</optgroup><optgroup label="Obra interna">${grupo("obra_interna")}</optgroup>`
    + (_balS56 && !balSoEpi() ? `<optgroup label="Acessório" data-ace="1"><option value="ac:">Acessório… (buscar)</option></optgroup>` : "");
  const met = $("bal-metodo");
  if(met) met.innerHTML = `<option value="">— sem método —</option>` + BAL_METODOS.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
  balAplicarMetodo();
}

function balAplicarMetodo(){
  const met = $("bal-metodo"), dv = $("bal-destino")?.value || ""; if(!met) return;
  const obra = dv.startsWith("obra:");
  met.disabled = !obra;
  if(!obra) met.value = "";
  const campo = $("bal-metodo-campo"); if(campo) campo.style.display = obra ? "" : "none";

  if(_balVincPre && !_balVincPre.livre && _balVincPre.dv !== dv){ _balVincPre = null; const b = $("bal-os-busca"); if(b) b.value = ""; }
  balCarregarVinculos(dv, "bal-vinc", "bal-vinc-campo", _balVincPre && !_balVincPre.livre ? _balVincPre.valor : "");
}







function balOsDestinoTxt(v){ return v.acessorio_marcacao ? "Acessório " + v.acessorio_marcacao : v.equipamento_codigo ? "TAG " + v.equipamento_codigo : ""; }
async function balOsPreparar(){
  const campo = $("bal-os-campo"); if(!campo) return;
  if(balSoEpi() || !estPodeEditar()){ campo.style.display = "none"; return; }
  if(_balOsRpc === null){
    const { error } = await sb.rpc("estoque_saida_vinculos_busca", { p_texto: "sem-resultado-de-proposito" });
    _balOsRpc = !error;
  }
  campo.style.display = _balOsRpc ? "" : "none";
}
async function balOsBuscar(){
  const inp = $("bal-os-busca"), res = $("bal-os-res"); if(!inp || !res) return;
  const t = inp.value.trim();
  if(_balVincPre?.livre && inp.value !== _balVincPre.texto) _balVincPre = null;
  if(t.length < 2){ res.style.display = "none"; return; }
  const { data, error } = await sb.rpc("estoque_saida_vinculos_busca", { p_texto: t });
  if(inp.value.trim() !== t) return;
  const lst = error ? [] : (data || []);
  res.innerHTML = lst.map(v => `<div class="resultado-item" data-id="${esc(v.id)}"><strong>${esc(v.numero || balVincSemNumero(v.tipo))}</strong> <span class="meta">${v.tipo === "fabricacao" ? "OF · " : ""}${esc(balOsDestinoTxt(v))}${v.descricao ? " · " + esc(v.descricao) : ""}</span></div>`).join("")
    || `<div class="resultado-item vazio">${error ? "Não foi possível buscar agora." : "Nenhuma OS, reparo ou OF aberta com esse texto."}</div>`;
  res.style.display = "";
  res.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("mousedown", e => {
    e.preventDefault();
    const v = lst.find(x => x.id === d.dataset.id); if(v) balOsEscolher(v);
  }));
}

function balGarantirTag(id, codigo){
  const sel = $("bal-destino"), v = "eq:" + id; if(!sel || [...sel.options].some(o => o.value === v)) return;
  const g = sel.querySelector('optgroup[label="TAG"]'); if(!g) return;
  const o = document.createElement("option"); o.value = v; o.textContent = codigo || "TAG"; g.appendChild(o);
}
function balOsEscolher(v){
  const sel = $("bal-destino"); if(!sel || !v) return;
  if(v.tipo === "fabricacao" && !v.equipamento_id){
    if($("bal-os-res")) $("bal-os-res").style.display = "none";
    const inp = $("bal-os-busca"), texto = ["OF " + (v.numero || "sem número"), v.descricao].filter(Boolean).join(" · ");
    if(inp) inp.value = texto;
    _balVincPre = { livre: true, valor: "of:" + v.id, texto };
    if(!sel.value) aviso("app-aviso", "OF escolhida: agora escolha o destino da peça (setor, TAG ou obra).", "ok");
    return;
  }
  let dv = "";
  if(v.acessorio_id && sel.querySelector("optgroup[data-ace]")){
    dv = "ac:" + v.acessorio_id;
    balGarantirAce({ id: v.acessorio_id, marcacao: v.acessorio_marcacao, familia: v.acessorio_familia });
  } else if(v.equipamento_id){
    dv = "eq:" + v.equipamento_id;
    balGarantirTag(v.equipamento_id, v.equipamento_codigo); sel.value = dv;
  }
  if($("bal-os-res")) $("bal-os-res").style.display = "none";
  if(!dv || sel.value !== dv){ aviso("app-aviso", "Não foi possível preencher o destino desta OS ou reparo. Escolha o destino na lista.", "erro"); return; }
  _balVincPre = { dv, valor: balVincValor(v) };
  _balDestinoOrigem = "manual"; balAceMostrar(false);
  const inp = $("bal-os-busca"); if(inp) inp.value = [v.numero, balOsDestinoTxt(v)].filter(Boolean).join(" · ");
  balAplicarMetodo(); balAtualizarDestinoAloc();
}



async function balCarregarSemanas(){
  const box = $("bal-semanas"); if(!box) return;
  if(!estPodeEditar()){ box.style.display = "none"; return; }
  const { data, error } = await sb.rpc("estoque_saida_vinculo_semanas", { p_semanas: 6 });
  const lst = error ? [] : (data || []).filter(s => Number(s.saidas) > 0);
  if(!lst.length){ box.style.display = "none"; box.innerHTML = ""; return; }
  const pct = s => { const base = Number(s.com_vinculo) + Number(s.sem_os); return base ? Math.round(100 * Number(s.com_vinculo) / base) + "%" : "—"; };
  box.innerHTML = `<div class="lista-topo compacta"><h3>OS ou reparo nas saídas, por semana</h3><span class="meta">saídas para TAG ou acessório desde 09/11/2026, sem EPI · “Sem OS” = havia OS ou reparo no período e a saída ficou sem vínculo</span></div>
    <div class="tabela-rola"><table class="itens-tabela"><thead><tr><th>Semana de</th><th class="num">Saídas</th><th class="num">Com OS ou reparo</th><th class="num">Sem OS</th><th class="num">Sem OS nem reparo no período</th><th class="num">Vinculadas quando havia</th></tr></thead>
    <tbody>${lst.map(s => `<tr><td>${dataBR(s.semana)}</td><td class="num">${Number(s.saidas)}</td><td class="num">${Number(s.com_vinculo)}</td><td class="num">${Number(s.sem_os)}</td><td class="num">${Number(s.sem_candidato)}</td><td class="num">${esc(pct(s))}</td></tr>`).join("")}</tbody></table></div>`;
  box.style.display = "";
}





function balVincSemNumero(tipo){ return tipo === "manutencao" ? "OS sem número" : tipo === "fabricacao" ? "OF sem número" : "Reparo sem número"; }
function balVincRotulo(v){ return `${v.numero ? (v.tipo === "fabricacao" ? "OF " : "") + v.numero : balVincSemNumero(v.tipo)}${v.descricao ? " · " + v.descricao : ""}`; }
function balVincValor(v){ return (v.tipo === "manutencao" ? "os:" : v.tipo === "fabricacao" ? "of:" : "rep:") + v.id; }
function balVincDoValor(v){ return v.startsWith("os:") ? { manutencao_id: v.slice(3) } : v.startsWith("rep:") ? { reparo_id: v.slice(4) } : v.startsWith("of:") ? { fabricacao_id: v.slice(3) } : v === "sem" ? { sem_vinculo: true } : {}; }

function balVincAtual(m){ const v = _balHojeVinculos.get(m.id); return v?.tipo === "manutencao" ? "os:" + v.ref_id : v?.tipo === "reparo" ? "rep:" + v.ref_id : v?.tipo === "fabricacao" ? "of:" + v.ref_id : "sem"; }
async function balCarregarVinculos(dv, selId, campoId, atual){
  const sel = $(selId), campo = $(campoId); if(!sel || !campo) return;
  const eq = String(dv || "").startsWith("eq:") ? dv.slice(3) : null;
  const ac = String(dv || "").startsWith("ac:") && dv.length > 3 ? dv.slice(3) : null;
  const seq = `${dv}|${Date.now()}|${Math.random()}`; sel.dataset.seq = seq;
  const esconder = () => { campo.style.display = "none"; sel.innerHTML = ""; };
  if((!eq && !ac) || balSoEpi()){ esconder(); return; }
  const { data, error } = await sb.rpc("estoque_saida_vinculos_abertos", { p_equipamento: eq, p_acessorio: ac });
  if(sel.dataset.seq !== seq) return;
  if(error || !(data || []).length){ esconder(); return; }
  const marca = val => val === atual ? " selected" : "";
  sel.innerHTML = `<option value="">— escolha —</option>`
    + data.map(v => `<option value="${esc(balVincValor(v))}"${marca(balVincValor(v))}>${esc(balVincRotulo(v))}</option>`).join("")
    + `<option value="sem"${marca("sem")}>Sem OS (a peça não é de OS nem de reparo)</option>`;
  campo.style.display = "";
}


const BAL_CATEGORIAS_EPI = ["EPI / UNIFORMES", "EPI", "UNIFORMES"];
function balEhEpiAloc(p){
  if(!p) return false;
  if(p.categoria_custo === "epi" || p.categoria_custo === "uniforme") return true;
  return BAL_CATEGORIAS_EPI.includes(String(p.categoria?.nome || "").trim().toUpperCase());
}
async function balDestinoEpi(funcId){
  if(!funcId) return null;
  if(Object.prototype.hasOwnProperty.call(_balAlocCache, funcId)) return _balAlocCache[funcId];
  const { data, error } = await sb.rpc("estoque_destino_epi", { p_funcionario_id: funcId });
  if(error) return null;
  _balAlocCache[funcId] = data || null;
  return _balAlocCache[funcId];
}

function balGarantirOpcao(valor, rotulo){
  const sel = $("bal-destino"); if(!sel || [...sel.options].some(o => o.value === valor)) return;
  let g = sel.querySelector("optgroup[data-aloc]");
  if(!g){ g = document.createElement("optgroup"); g.label = "Pela alocação"; g.dataset.aloc = "1"; sel.insertBefore(g, sel.children[1] || null); }
  const o = document.createElement("option"); o.value = valor; o.textContent = rotulo; g.appendChild(o);
}
function balDiaMes(iso){ const s = String(iso || ""); return s.length >= 10 ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : s; }
async function balAtualizarDestinoAloc(){
  const box = $("bal-destino-aloc"), sel = $("bal-destino"); if(!box || !sel) return;
  const ret = _balRetirante;
  if(!ret || !_balItens.some(i => balEhEpiAloc(i.p))){
    box.style.display = "none"; box.innerHTML = "";
    if(_balDestinoOrigem === "alocacao"){ sel.value = ""; _balDestinoOrigem = ""; balAplicarMetodo(); }
    return;
  }
  const d = await balDestinoEpi(ret.id);
  if(_balRetirante !== ret) return;
  if(!d){ box.style.display = "none"; box.innerHTML = ""; return; }
  let valor = "", rotulo = "", txt = "";
  if(d.origem === "alocacao"){
    valor = "obra:" + d.obra_id; rotulo = `${d.obra_codigo || ""} — ${d.obra_nome || ""}`;
    txt = `destino pela alocação: <strong>${esc(ret.nome)} · obra ${esc(d.obra_codigo || "?")} desde ${esc(balDiaMes(d.desde))}</strong>`;
  } else if(d.origem === "sesmt"){
    valor = "cc:" + d.centro_custo_id; rotulo = d.centro_nome || "SESMT";
    const semObra = d.alocacao_id && d.equipamento_codigo;
    txt = `destino: <strong>${esc(d.centro_nome || "SESMT")} (sem alocação${semObra ? " em obra" : ""})</strong>`
      + ` <span class="txt-aviso">· ${esc(ret.nome)} ${semObra ? "está alocado só na TAG " + esc(d.equipamento_codigo) : "não tem alocação vigente"}</span>`;
  } else {
    txt = `<span class="txt-aviso">${esc(ret.nome)} sem alocação vigente e sem centro SESMT cadastrado: escolha o destino</span>`;
  }
  const manual = _balDestinoOrigem === "manual" && !!sel.value && sel.value !== valor;
  if(valor && !manual){
    balGarantirOpcao(valor, rotulo);
    sel.value = valor; _balDestinoOrigem = "alocacao"; balAplicarMetodo();
  }
  box.innerHTML = txt + (manual ? ' · <span class="txt-aviso">destino trocado à mão</span>' : "");
  box.style.display = "";
}



function balAceRotulo(a){ return a ? `Acessório ${a.marcacao}${BAL_ACE_FAM[a.familia] ? " · " + BAL_ACE_FAM[a.familia] : ""}` : "Acessório"; }
function balGarantirAce(a){
  const sel = $("bal-destino"), g = sel?.querySelector("optgroup[data-ace]"); if(!sel || !g || !a) return;
  _balAceMap[a.id] = a;
  const v = "ac:" + a.id;
  if(![...sel.options].some(o => o.value === v)){ const o = document.createElement("option"); o.value = v; o.textContent = balAceRotulo(a); g.appendChild(o); }
  sel.value = v;
}
function balAceMostrar(on){
  const c = $("bal-ace-campo"); if(!c) return;
  c.style.display = on ? "" : "none";
  if(on){ $("bal-ace-busca").value = ""; $("bal-ace-res").style.display = "none"; $("bal-ace-busca").focus(); }
}

function balAceDetalhe(a){
  return [a.modelo || BAL_ACE_FAM[a.familia] || a.familia, a.diametro_mm ? "Ø" + a.diametro_mm : "", BAL_ACE_COND[a.condicao] || "",
    a.local_rotulo || "", a.jogo ? "jogo " + a.jogo : ""].filter(Boolean).join(" · ");
}
async function balAceBuscar(){
  const t = ($("bal-ace-busca")?.value || "").replace(/[%,()"]/g, " ").trim(), res = $("bal-ace-res"); if(!res) return;
  if(t.length < 2){ res.style.display = "none"; return; }


  let lst = null;
  if(_balAceRpc !== false){
    const r = await sb.rpc("estoque_acessorios_busca", { p_texto: t, p_equipamento: null });
    if(r.error){ if(r.error.code === "PGRST202" || r.error.code === "42883") _balAceRpc = false; }
    else { _balAceRpc = true; lst = r.data || []; }
  }
  if(lst === null){
    const { data, error } = await sb.from("acessorios").select("id,marcacao,familia,jogo").eq("ativo", true).or(`marcacao.ilike.%${t}%,jogo.ilike.%${t}%`).order("marcacao").limit(30);
    lst = error ? [] : (data || []);
  }
  if(($("bal-ace-busca")?.value || "").replace(/[%,()"]/g, " ").trim() !== t) return;
  res.innerHTML = lst.map(a => `<div class="resultado-item" data-id="${esc(a.id)}"><strong>${esc(a.marcacao)}</strong> <span class="meta">${esc(balAceDetalhe(a))}</span>${a.reparo_aberto ? ' <span class="tag ambar">reparo aberto</span>' : ""}</div>`).join("")
    || `<div class="resultado-item vazio">Nenhum acessório ativo com esse texto. Tente o tipo e o diâmetro (ex.: “ponta 800”).</div>`;
  res.style.display = "";
  res.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("mousedown", e => {
    e.preventDefault();
    const a = lst.find(x => x.id === d.dataset.id); if(!a) return;
    balGarantirAce(a); balAceMostrar(false); _balDestinoOrigem = "manual"; balAplicarMetodo(); balAtualizarDestinoAloc();
  }));
}

function balDestinoDoValor(dv){
  return dv.startsWith("obra:") ? { obra_id: dv.slice(5) } : dv.startsWith("eq:") ? { equipamento_id: dv.slice(3) } : dv.startsWith("ac:") ? { acessorio_id: dv.slice(3) } : { centro_custo_id: dv.slice(3) };
}
function balDestinoTxt(m){
  if(m.destino_acessorio_id) return balAceRotulo(_balAceMap[m.destino_acessorio_id]);
  if(m.obra_id){ const o = _estObras.find(x => x.id === m.obra_id); return "Obra " + (o ? o.codigo : ((typeof mapaObras === "object" && mapaObras && mapaObras[m.obra_id]) || "")); }
  if(m.equipamento_id){ const e = _estEquips.find(x => x.id === m.equipamento_id); return "TAG " + (e ? e.codigo : ""); }
  if(m.centro_custo_id){ const c = _estCentros.find(x => x.id === m.centro_custo_id); return c ? c.nome : "Setor"; }
  return "—";
}
async function balCarregarFuncionarios(){
  if(_balFuncs) return _balFuncs;
  const { data, error } = await sb.from("funcionarios").select("id,nome,funcao,matricula").eq("ativo", true).order("nome");
  if(error){ aviso("app-aviso", "Funcionários não carregaram: " + error.message, "erro"); return []; }
  _balFuncs = data || [];
  return _balFuncs;
}
function balLigarRetirante(){
  const inp = $("bal-retirante"), lista = $("bal-retirante-res"); if(!inp || !lista) return;
  inp.addEventListener("input", debounce(async () => {
    const tinha = !!_balRetirante;
    _balRetirante = null;
    if(tinha) balAtualizarDestinoAloc();
    const q = semAcentoBal(inp.value.trim());
    if(q.length < 2){ lista.style.display = "none"; return; }
    const fs = (await balCarregarFuncionarios()).filter(f => semAcentoBal(`${f.nome} ${f.matricula || ""}`).includes(q)).slice(0, 15);
    lista.innerHTML = fs.length ? fs.map(f => `<div class="resultado-item" data-id="${esc(f.id)}"><strong>${esc(f.nome)}</strong> <span class="meta">${esc(f.funcao || "")}${f.matricula ? " · mat. " + esc(f.matricula) : ""}</span></div>`).join("")
      : `<div class="resultado-item vazio">Nenhum funcionário ativo com esse nome.</div>`;
    lista.style.display = "";
    lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => {
      _balRetirante = fs.find(f => f.id === d.dataset.id) || null;
      inp.value = _balRetirante ? _balRetirante.nome : ""; lista.style.display = "none";
      balAtualizarDestinoAloc();
      $("bal-item")?.focus();
    }));
  }, 200));
  inp.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
}
function semAcentoBal(s){ return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
const BAL_COLS = "id,codigo,nome,unidade,estoque_atual,controle_reposicao,custo_ultimo,codigo_barras,ca,categoria_custo,categoria:categorias_produto(nome)";
function balEhEpi(p){ return balEhEpiAloc(p); }

function balMovEhEpi(m){ return !!m && (["epi", "uniforme"].includes(m.categoria_custo) || ["epi", "uniforme"].includes(m.produto?.categoria_custo)); }

const EST_BUSCA_FALHOU = `<div class="resultado-item vazio">Não foi possível buscar. Tente de novo.</div>`;
async function balBuscar(termo){
  const t = termoSeguro(termo); if(t.length < 2) return [];
  const soEpi = balSoEpi();
  const { data, error } = await sb.from("produtos").select(BAL_COLS).eq("ativo", true).eq("tipo_item", "produto")
    .or(`nome.ilike.%${t}%,codigo.ilike.%${t}%,codigo_barras.eq.${t},ca.eq.${t}`)
   .order("nome").limit(soEpi ? 500 : 25);
  if(error) return null;
  return soEpi ? (data || []).filter(balEhEpi).slice(0, 25) : (data || []);
}

async function balEnter(){
  const inp = $("bal-item"), t = inp.value.trim(); if(!t) return;
  const x = termoSeguro(t); if(!x) return;
  const { data, error } = await sb.from("produtos").select(BAL_COLS).eq("ativo", true).eq("tipo_item", "produto").or(`codigo.eq.${x},codigo_barras.eq.${x}`).limit(2);
  if(error){ balMostrarLista(null); return; }
  let p = (data || []).length === 1 ? data[0] : null;
  if(!p){ const res = await balBuscar(t); if(res && res.length === 1) p = res[0]; else { balMostrarLista(res); return; } }
  balAddItem(p);
}
function balMostrarLista(res){
  const lista = $("bal-item-res"); if(!lista) return;
  lista.innerHTML = !res ? EST_BUSCA_FALHOU : res.length ? res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)} <span class="meta" style="float:right;">${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}${p.controle_reposicao ? " · reposição" : ""}</span></div>`).join("")
    : `<div class="resultado-item vazio">${balSoEpi() ? "Nenhum EPI ou uniforme com esse código ou nome." : "Nenhum produto com esse código ou nome."}</div>`;
  lista.style.display = "";
  lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => balAddItem(res.find(x => x.id === d.dataset.id))));
}
function balAddItem(p){
  if(!p) return;
  if(balSoEpi() && !balEhEpi(p)){ aviso("app-aviso", `O balcão do SESMT é só para EPI e uniforme: ${p.codigo} não é.`, "erro"); return; }
  const ja = _balItens.find(i => i.p.id === p.id);
  if(ja) ja.quantidade = Number(ja.quantidade || 0) + 1; else _balItens.push({ p, quantidade: 1, observacoes: "" });
  const inp = $("bal-item"); inp.value = ""; $("bal-item-res").style.display = "none"; inp.focus();
  renderBalItens();
  estSugerirCentro(p.id);
}
function renderBalItens(){
  const tb = $("bal-itens"); if(!tb) return;
  $("bal-contador").textContent = _balItens.length ? `${_balItens.length} item(ns)` : "";
  balAtualizarDestinoAloc();
  if(!_balItens.length){ tb.innerHTML = `<tr><td colspan="6" class="vazio">Nenhum item. Bipe ou busque acima.</td></tr>`; return; }
  tb.innerHTML = _balItens.map((it, i) => { const saldo = Number(it.p.estoque_atual || 0), falta = Number(it.quantidade || 0) > saldo;

    const semCusto = !(Number(it.p.custo_ultimo) > 0) ? ' <span class="tag ambar" title="Produto sem custo: a saída vai a R$ 0,00, ou é recusada com a trava ligada. Quem define o custo é o almoxarife ou Compras.">sem custo</span>' : "";
    return `<tr data-i="${i}" class="${falta && it.p.controle_reposicao ? "est-rep-critico" : ""}">
      <td><strong>${esc(it.p.codigo)}</strong></td><td>${esc(it.p.nome)}${balEhEpi(it.p) ? (it.p.categoria_custo === "uniforme" ? ' <span class="tag cinza" title="uniforme: exige quem retira e entra na ficha do colaborador">uniforme</span>' : ' <span class="tag azul" title="EPI: exige quem retira e entra na ficha de EPI do colaborador">EPI</span>') : ""}${  semCusto}</td>
      <td class="num">${num(saldo)} <span class="meta">${esc(it.p.unidade || "un")}</span>${falta ? `<div class="meta ${it.p.controle_reposicao ? "txt-perigo" : ""}">${it.p.controle_reposicao ? "saldo insuficiente" : "vai ficar negativo"}</div>` : ""}</td>
      <td><input type="number" class="bal-q" step="0.001" min="0.001" value="${esc(it.quantidade)}" style="width:86px;text-align:right;" /></td>
      <td><input class="bal-o" value="${esc(it.observacoes || "")}" placeholder="opcional" style="width:100%;" /></td>
      <td><button type="button" class="btn-sec btn-sm bal-rem" title="tirar">×</button></td></tr>`; }).join("");
  tb.querySelectorAll(".bal-q").forEach(el => el.addEventListener("change", e => { _balItens[Number(e.target.closest("tr").dataset.i)].quantidade = Number(e.target.value || 0); renderBalItens(); }));
  tb.querySelectorAll(".bal-o").forEach(el => el.addEventListener("input", e => { _balItens[Number(e.target.closest("tr").dataset.i)].observacoes = e.target.value; }));
  tb.querySelectorAll(".bal-rem").forEach(el => el.addEventListener("click", e => { _balItens.splice(Number(e.target.closest("tr").dataset.i), 1); renderBalItens(); }));
}
async function registrarSaidaBalcao(){
  if(!estPodeEditar() && !balSoEpi()){ aviso("app-aviso", "Seu perfil não movimenta estoque.", "erro"); return; }

  const epis = _balItens.filter(i => balEhEpi(i.p));
  if(!_balRetirante && $("bal-retirante").value.trim()){ aviso("app-aviso", "Escolha quem retira na lista de nomes (ou apague o campo).", "erro"); $("bal-retirante").focus(); return; }
  if(!_balRetirante && epis.length){ aviso("app-aviso", `Informe quem retira: ${epis.map(i => i.p.codigo).join(", ")} ${epis.length > 1 ? "são EPI ou uniforme" : "é EPI ou uniforme"} e a entrega vai para a ficha do colaborador.`, "erro"); $("bal-retirante").focus(); return; }
  const dv = $("bal-destino").value;
  if(!dv){ aviso("app-aviso", "Escolha o destino: obra, TAG, setor ou acessório.", "erro"); $("bal-destino").focus(); return; }
  if(dv === "ac:"){ aviso("app-aviso", "Escolha o acessório na busca abaixo do destino.", "erro"); balAceMostrar(true); return; }
  if(!_balItens.length){ aviso("app-aviso", "Adicione pelo menos um item.", "erro"); $("bal-item").focus(); return; }
  if(_balItens.some(i => !(Number(i.quantidade) > 0))){ aviso("app-aviso", "Há item sem quantidade.", "erro"); return; }
  const destino = balDestinoDoValor(dv);
  const met = $("bal-metodo")?.value || "";
  if(met && destino.obra_id) destino.metodo = met;

  const soEpi = _balItens.every(i => balEhEpiAloc(i.p));
  const ofLivre = _balVincPre?.livre && !soEpi ? _balVincPre.valor : "";
  if(ofLivre){
    const vinc = $("bal-vinc-campo")?.style.display !== "none" ? ($("bal-vinc")?.value || "") : "";
    if(vinc && vinc !== ofLivre){ aviso("app-aviso", "Escolha só um vínculo: a OF da busca ou a opção em “OS ou reparo desta saída” (apague a busca para usar a outra).", "erro"); return; }
    Object.assign(destino, balVincDoValor(ofLivre));
  } else if($("bal-vinc-campo")?.style.display !== "none" && !soEpi){
    const vinc = $("bal-vinc")?.value || "";
    if(!vinc){ aviso("app-aviso", "Escolha em “OS ou reparo desta saída”: a OS, o reparo ou “Sem OS”.", "erro"); $("bal-vinc")?.focus(); return; }
    Object.assign(destino, balVincDoValor(vinc));
  }
  const itens = _balItens.slice(), retirante = _balRetirante;
  const { data, error } = await sb.rpc("estoque_saida_registrar", {
    p_retirante_id: retirante ? retirante.id : null, p_destino: destino,
    p_itens: itens.map(i => ({ produto_id: i.p.id, quantidade: Number(i.quantidade), observacoes: i.observacoes || null })),
    p_documento: $("bal-doc").value.trim() || null
  });
  if(error){


    const semCusto = String(error.hint || "").match(/^sem_custo:([0-9a-f-]{36})$/i);
    const it = semCusto ? itens.find(x => x.p.id === semCusto[1]) : null;
    if(it && typeof prodDefinirCusto === "function"){
      if(await prodDefinirCusto(it.p)){
        const { data: pr } = await sb.from("produtos").select("custo_ultimo").eq("id", it.p.id).maybeSingle();
        it.p.custo_ultimo = pr?.custo_ultimo ?? it.p.custo_ultimo;
        renderBalItens();
        return registrarSaidaBalcao();
      }
      return;
    }
    if(String(error.hint || "") === "vinculo_obrigatorio") balAplicarMetodo();
    aviso("app-aviso", "Saída não registrada: " + error.message.replace(/^.*?: /, ""), "erro"); return;
  }
  const ids = data || [];

  const rasc = itens.filter((it, k) => !ids[k]).map(it => it.p.codigo), n = ids.length - rasc.length;
  if(rasc.length) aviso("app-aviso", (n ? "Saída registrada: " + n + " item(ns). " : "") + rasc.join(", ") + " sem saldo: a saída ficou em rascunho para a diretoria aprovar. Urgente regularizar a contagem de estoque deste produto: é a segunda vez que se dá saída sem quantidade em estoque.", "erro");
  else aviso("app-aviso", `Saída registrada: ${n} item(ns)${retirante ? " para " + retirante.nome : ""} · ${$("bal-destino").selectedOptions[0]?.textContent || ""}.`, "ok");
  _balVincPre = null; if($("bal-os-busca")) $("bal-os-busca").value = "";
  _balItens = []; _balRetirante = null; $("bal-retirante").value = ""; $("bal-doc").value = ""; $("bal-destino").value = ""; balAceMostrar(false);
  _balDestinoOrigem = ""; _balAlocCache = {}; $("bal-destino").querySelector("optgroup[data-aloc]")?.remove(); balAplicarMetodo();
  renderBalItens();

  const assinar = retirante ? itens.map((it, k) => ({ it, id: ids[k] })).filter(x => x.id && balEhEpi(x.it.p)) : [];
  if(assinar.length && typeof epiAbrirAssinatura === "function"){
    epiAbrirAssinatura({ funcionarioId: retirante.id, funcionarioNome: retirante.nome,
      itens: assinar.map(x => ({ id: x.id, descricao: `${num(x.it.quantidade)} ${x.it.p.unidade || "un"} · ${prodTxt(x.it.p)}` })),
      aoConcluir: () => carregarSaidasHoje() });
  }
  if(typeof carregarProdutos === "function") carregarProdutos();
  await Promise.all([carregarSaidasHoje(), carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
}
async function carregarSaidasHoje(){
  const cont = $("bal-hoje"); if(!cont) return;
  balCarregarSemanas();
  const desde = new Date(hojeISO() + "T00:00:00").toISOString();
  const COLS = "id,quantidade,custo_unitario,obra_id,equipamento_id,centro_custo_id,documento,observacoes,categoria_custo,created_at,registrado_por,produto:produtos(codigo,nome,unidade,categoria_custo),retirante:funcionarios!movimentacoes_estoque_responsavel_id_fkey(nome)";
  const saidas = cols => sb.from("movimentacoes_estoque").select(cols).eq("tipo", "saida").gte("created_at", desde).order("created_at", { ascending: false }).limit(300);
  const semColuna = r => r.error && ["42703", "PGRST204"].includes(r.error.code);
  let [sa, es] = await Promise.all([
    saidas(COLS + ",funcionario_id,assinatura_em,corrige_de" + (_balS56 ? ",destino_acessorio_id" : "")),
    sb.from("movimentacoes_estoque").select("estorno_de").not("estorno_de", "is", null).gte("created_at", desde)
  ]);
  if(semColuna(sa)) sa = await saidas(COLS + ",funcionario_id,assinatura_em");
  if(semColuna(sa)) sa = await saidas(COLS);
  if(sa.error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(sa.error.message)}</p>`; return; }
  const aceIds = [...new Set((sa.data || []).map(m => m.destino_acessorio_id).filter(id => id && !_balAceMap[id]))];
  if(aceIds.length){ const { data: ac } = await sb.from("acessorios").select("id,marcacao,familia").in("id", aceIds); (ac || []).forEach(x => { _balAceMap[x.id] = x; }); }
  const estornadas = new Set((es.data || []).map(e => e.estorno_de));
  const corrigidas = new Set((sa.data || []).map(m => m.corrige_de).filter(Boolean));
  _balHoje = (sa.data || []).map(m => ({ ...m, estornada: estornadas.has(m.id), corrigida: corrigidas.has(m.id) }));
  if(balSoEpi()) _balHoje = _balHoje.filter(balMovEhEpi);
  if(_balEdit && !_balHoje.some(m => m.id === _balEdit)) _balEdit = null;
  _balHojeVinculos = await carregarVinculosSaida(_balHoje.map(m => m.id));
  renderSaidasHoje();
}




let _balEdit = null;
function balDestinoValor(m){ return m.destino_acessorio_id ? "ac:" + m.destino_acessorio_id : m.obra_id ? "obra:" + m.obra_id : m.equipamento_id ? "eq:" + m.equipamento_id : m.centro_custo_id ? "cc:" + m.centro_custo_id : ""; }
function balDestinoOptions(atual, rotuloAtual){
  const sel = $("bal-destino"); if(!sel) return "";
  const clone = sel.cloneNode(true);
  clone.querySelector("optgroup[data-aloc]")?.remove();
  clone.querySelector('option[value="ac:"]')?.remove();
  if(atual && ![...clone.options].some(o => o.value === atual)){
    const o = document.createElement("option"); o.value = atual; o.textContent = rotuloAtual || "destino atual";
    clone.insertBefore(o, clone.children[1] || null);
  }
  [...clone.options].forEach(o => { if(o.value === atual) o.setAttribute("selected", ""); else o.removeAttribute("selected"); });
  return   clone.innerHTML;
}
function balEditarHTML(m){
  const atual = balDestinoValor(m);
  return `<td colspan="6">
      <div class="grade grade-3" style="margin:2px 0;">
        <div class="campo"><label>Item</label><div>${esc(prodTxt(m.produto))}${m.retirante?.nome ? ` <span class="meta">· retirante ${esc(m.retirante.nome)} (não muda)</span>` : ""}</div></div>
        <div class="campo"><label>Quantidade <span class="meta">(${esc(m.produto?.unidade || "un")})</span></label><input type="number" id="bal-ed-qtd" step="0.001" min="0.001" value="${esc(Math.abs(m.quantidade || 0))}" style="width:110px;text-align:right;" /></div>
        <div class="campo"><label>Destino</label><select id="bal-ed-destino">${balDestinoOptions(atual, balDestinoTxt(m))}</select></div>
        <div class="campo" id="bal-ed-vinc-campo" style="display:none;"><label>OS ou reparo desta saída *</label><select id="bal-ed-vinc"></select></div>
        <div class="campo"><label>Documento</label><input id="bal-ed-doc" value="${esc(m.documento || "")}" placeholder="Saída no balcão" /></div>
        <div class="campo largo"><label>Observação</label><input id="bal-ed-obs" value="${esc(m.observacoes || "")}" placeholder="opcional" /></div>
      </div></td>
    <td><button type="button" class="btn btn-sm bal-ed-salvar" data-id="${esc(m.id)}">Salvar</button> <button type="button" class="btn-sec btn-sm bal-ed-cancelar">Cancelar</button></td>`;
}
async function balSalvarEdicao(id){
  const m = _balHoje.find(x => x.id === id); if(!m) return;
  const qtd = Number($("bal-ed-qtd")?.value || 0);
  if(!(qtd > 0)){ aviso("app-aviso", "Informe a quantidade.", "erro"); $("bal-ed-qtd")?.focus(); return; }
  const dv = $("bal-ed-destino")?.value || "";
  if(!dv){ aviso("app-aviso", "Escolha o destino: obra, TAG, setor ou acessório.", "erro"); $("bal-ed-destino")?.focus(); return; }
  const destino = balDestinoDoValor(dv);

  if($("bal-ed-vinc-campo")?.style.display !== "none" && !balMovEhEpi(m)){
    const vinc = $("bal-ed-vinc")?.value || "";
    if(!vinc){ aviso("app-aviso", "Escolha em “OS ou reparo desta saída”: a OS, o reparo ou “Sem OS”.", "erro"); $("bal-ed-vinc")?.focus(); return; }
    Object.assign(destino, balVincDoValor(vinc));
  }
  const { error } = await sb.rpc("estoque_saida_corrigir", { p_id: id, p_quantidade: qtd, p_destino: destino,
    p_documento: ($("bal-ed-doc")?.value || "").trim(), p_observacoes: ($("bal-ed-obs")?.value || "").trim() });
  if(error){ aviso("app-aviso", "Não foi possível corrigir: " + error.message.replace(/^.*?: /, ""), "erro"); return; }
  _balEdit = null;
  aviso("app-aviso", "Saída corrigida: a original ficou estornada e a nova vale no estoque e no custo.", "ok");
  if(typeof carregarProdutos === "function") carregarProdutos();
  await Promise.all([carregarSaidasHoje(), carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
}
function renderSaidasHoje(){
  const cont = $("bal-hoje"); if(!cont) return;
  const valendo = _balHoje.filter(m => !m.estornada);
  $("bal-hoje-contador").textContent = _balHoje.length ? `${valendo.length} · ${brl(valendo.reduce((s, m) => s + Number(m.quantidade || 0) * Number(m.custo_unitario || 0), 0))}` : "";
  if(!_balHoje.length){ cont.innerHTML = `<p class="vazio">Nenhuma saída hoje.</p>`; return; }
  const admin = !!usuarioAtual && ["admin","diretor"].includes(usuarioAtual.cargo);
  const hora = m => new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });


  const assinaTag = m => (m.estornada || !balMovEhEpi(m) || !m.funcionario_id) ? ""
    : m.assinatura_em ? ' <span class="tag verde" title="recebimento assinado · para corrigir, desfaça e lance de novo, colhendo nova assinatura">assinado</span>'
    : ` <button type="button" class="btn-sec btn-sm bal-assinar" data-id="${esc(m.id)}" title="colher a assinatura do recebimento">assinar</button>`;

  const marca = m => {
    if(m.estornada) return `<span class="tag cinza">${m.corrigida ? "corrigida" : "desfeita"}</span>`;
    if(!m.corrige_de) return "";
    const o = _balHoje.find(x => x.id === m.corrige_de);
    return ` <span class="tag azul" title="corrige a saída das ${o ? hora(o) : "—"}">correção</span>`;
  };
  cont.innerHTML = `<div class="tabela-rola"><table><thead><tr><th>Hora</th><th>Retirante</th><th>Item</th><th class="num">Qtd</th><th class="num">Custo</th><th>Destino</th><th>Documento / obs.</th><th></th></tr></thead>
    <tbody>${_balHoje.map(m => { const min = (Date.now() - new Date(m.created_at).getTime()) / 60000;
      const podeDesfazer = !m.estornada && min < 10 && (m.registrado_por === usuarioAtual?.id || admin);
      const podeEditar = podeDesfazer && !m.assinatura_em && !balSoEpi();
      if(_balEdit === m.id && podeEditar) return `<tr><td>${hora(m)}</td>${balEditarHTML(m)}</tr>`;
      return `<tr${m.estornada ? ' class="meta" style="text-decoration:line-through;"' : ""}>
        <td>${hora(m)}</td><td>${esc(m.retirante?.nome || "—")}</td>
        <td>${esc(m.produto ? prodTxt(m.produto) : "—")}${balMovEhEpi(m) ? (m.categoria_custo === "uniforme" ? ' <span class="tag cinza">uniforme</span>' : ' <span class="tag azul">EPI</span>') : ""}${assinaTag(m)}${m.estornada ? "" : marca(m)}</td>
        <td class="num">${num(Math.abs(m.quantidade || 0))} <span class="meta">${esc(m.produto?.unidade || "")}</span></td>
        <td class="num">${brl(Math.abs(Number(m.quantidade || 0)) * Number(m.custo_unitario || 0))}</td>
        <td>${esc(balDestinoTxt(m))}</td><td class="meta">${  [linkDocumentoSaida(m, _balHojeVinculos.get(m.id)), esc(m.observacoes || "")].filter(Boolean).join(" · ")}</td>
        <td style="white-space:nowrap;">${m.estornada ? marca(m) : podeDesfazer ? `${podeEditar ? `<button type="button" class="btn-sec btn-sm bal-editar" data-id="${esc(m.id)}" title="corrigir quantidade, destino, documento ou observação (até 10 min)">✎ Editar</button> ` : ""}<button type="button" class="btn-sec btn-sm bal-desfazer" data-id="${esc(m.id)}" title="desfazer (até 10 min)">Desfazer</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
  const emEdicao = _balEdit && _balHoje.find(x => x.id === _balEdit);
  if(emEdicao && $("bal-ed-destino")){
    balCarregarVinculos(balDestinoValor(emEdicao), "bal-ed-vinc", "bal-ed-vinc-campo", balVincAtual(emEdicao));
    $("bal-ed-destino").addEventListener("change", e => balCarregarVinculos(e.target.value, "bal-ed-vinc", "bal-ed-vinc-campo",
      e.target.value === balDestinoValor(emEdicao) ? balVincAtual(emEdicao) : ""));
  }
  cont.querySelectorAll(".bal-editar").forEach(b => b.addEventListener("click", () => { _balEdit = b.dataset.id; renderSaidasHoje(); $("bal-ed-qtd")?.focus(); }));
  cont.querySelectorAll(".bal-ed-cancelar").forEach(b => b.addEventListener("click", () => { _balEdit = null; renderSaidasHoje(); }));
  cont.querySelectorAll(".bal-ed-salvar").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => balSalvarEdicao(b.dataset.id))));
  cont.querySelectorAll(".bal-assinar").forEach(b => b.addEventListener("click", () => {
    const m = _balHoje.find(x => x.id === b.dataset.id); if(!m || typeof epiAbrirAssinatura !== "function") return;

    const lote = _balHoje.filter(x => !x.estornada && x.funcionario_id === m.funcionario_id && balMovEhEpi(x) && !x.assinatura_em);
    epiAbrirAssinatura({ funcionarioId: m.funcionario_id, funcionarioNome: m.retirante?.nome,
      itens: lote.map(x => ({ id: x.id, descricao: `${num(Math.abs(x.quantidade || 0))} ${x.produto?.unidade || ""} · ${prodTxt(x.produto)}` })),
      aoConcluir: () => carregarSaidasHoje() });
  }));
  cont.querySelectorAll(".bal-desfazer").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, async () => {
    if(!await uiConfirmar({ titulo: "Desfazer saída", texto: "Desfazer esta saída? O material volta ao estoque e o custo sai do destino.", confirmar: "Desfazer", perigo: true })) return;
    const { error } = await sb.rpc("estoque_saida_desfazer", { p_id: b.dataset.id });
    if(error){ aviso("app-aviso", "Não foi possível desfazer: " + error.message.replace(/^.*?: /, ""), "erro"); return; }
    aviso("app-aviso", "Saída desfeita: material de volta ao estoque.", "ok");
    if(typeof carregarProdutos === "function") carregarProdutos();
    await Promise.all([carregarSaidasHoje(), carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
  })));
}





let _devItens = [], _devQuem = null, _devObras = null;
const _devCusto = new Map();
async function devAbrir(){
  const b = $("est-dev-body"); if(!b) return;
  const abre = b.style.display === "none"; b.style.display = abre ? "" : "none";
  $("btn-est-dev-toggle").textContent = abre ? "▾ fechar" : "▸ registrar devolução";
  if(abre && !_devObras){
    const { data } = await sb.from("obras").select("id,codigo,nome,status").order("codigo", { ascending: false });
    _devObras = data || [];
    $("est-dev-obra").innerHTML = `<option value="">— obra —</option>` + _devObras.map(o => `<option value="${esc(o.id)}">${esc(o.codigo)} — ${esc(o.nome)}${o.status && o.status !== "em_andamento" ? " (" + esc(String(o.status).replace(/_/g, " ")) + ")" : ""}</option>`).join("");
  }
  if(abre) $("est-dev-obra").focus();
}
function devMostrarLista(res){
  const lista = $("est-dev-item-res"); if(!lista) return;
  lista.innerHTML = !res ? EST_BUSCA_FALHOU : res.length ? res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)} <span class="meta" style="float:right;">${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}</span></div>`).join("")
    : `<div class="resultado-item vazio">Nenhum produto com esse código ou nome.</div>`;
  lista.style.display = "";
  lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => devAddItem(res.find(x => x.id === d.dataset.id))));
}
function devAddItem(p, qtd){
  if(!p) return;
  const ja = _devItens.find(i => i.p.id === p.id);
  if(ja) ja.quantidade = Number(ja.quantidade || 0) + Number(qtd || 1); else _devItens.push({ p, quantidade: Number(qtd || 1), observacoes: "" });
  const inp = $("est-dev-item"); if(inp){ inp.value = ""; $("est-dev-item-res").style.display = "none"; }
  renderDevItens();
}
function renderDevItens(){
  const tb = $("est-dev-itens"); if(!tb) return;
  $("est-dev-contador").textContent = _devItens.length ? `${_devItens.length} item(ns)` : "";
  if(!_devItens.length){ tb.innerHTML = `<tr><td colspan="6" class="vazio">Nenhum item. Bipe, busque acima ou use "Ver o que foi para a obra".</td></tr>`; return; }
  tb.innerHTML = _devItens.map((it, i) => `<tr data-i="${i}">
      <td><strong>${esc(it.p.codigo)}</strong></td><td>${esc(it.p.nome)}<br><span class="meta dev-custo" data-i="${i}"></span></td>
      <td class="num">${num(it.p.estoque_atual || 0)} <span class="meta">${esc(it.p.unidade || "un")}</span></td>
      <td><input type="number" class="dev-q" step="0.001" min="0.001" value="${esc(it.quantidade)}" style="width:86px;text-align:right;" /></td>
      <td><input class="dev-o" value="${esc(it.observacoes || "")}" placeholder="opcional" style="width:100%;" /></td>
      <td><button type="button" class="btn-sec btn-sm dev-rem" title="tirar">×</button></td></tr>`).join("");
  tb.querySelectorAll(".dev-q").forEach(el => el.addEventListener("change", e => { _devItens[Number(e.target.closest("tr").dataset.i)].quantidade = Number(e.target.value || 0); devMostrarCustos(); }));
  tb.querySelectorAll(".dev-o").forEach(el => el.addEventListener("input", e => { _devItens[Number(e.target.closest("tr").dataset.i)].observacoes = e.target.value; }));
  tb.querySelectorAll(".dev-rem").forEach(el => el.addEventListener("click", e => { _devItens.splice(Number(e.target.closest("tr").dataset.i), 1); renderDevItens(); }));
  devMostrarCustos();
}


async function devMostrarCustos(){
  const obra = $("est-dev-obra")?.value;
  const spans = [...document.querySelectorAll("#est-dev-itens .dev-custo")];
  if(!obra){ spans.forEach(s => { s.textContent = ""; }); return; }
  for(const s of spans){
    const it = _devItens[Number(s.dataset.i)]; if(!it) continue;
    const chave = obra + "|" + it.p.id;
    if(!_devCusto.has(chave)){
      const { data, error } = await sb.rpc("estoque_devolucao_custo", { p_obra: obra, p_produto: it.p.id });
      if(error){ s.textContent = ""; continue; }
      _devCusto.set(chave, (data || [])[0] || null);
    }
    const c = _devCusto.get(chave); if(!c){ s.textContent = ""; continue; }
    const un = it.p.unidade || "un", qtd = Number(it.quantidade || 0), custo = Number(c.custo_unitario || 0);
    if(c.origem === "saidas_obra"){
      const saldo = Number(c.saldo_valor || 0);
      s.textContent = custo * qtd > saldo
        ? `Sai da obra ${brl(saldo)} no total: é o que ainda está lançado nela (média das saídas: ${brl(custo)}/${un}).`
        : `Sai da obra a ${brl(custo)}/${un} (média das saídas para esta obra).`;
    } else {
      s.textContent = `Sem saída para esta obra: sai a ${brl(custo)}/${un} (último custo do produto).`;
    }
  }
}

async function devVerSaidas(){
  const obra = $("est-dev-obra").value, box = $("est-dev-saidas");
  if(!obra){ aviso("app-aviso", "Escolha a obra.", "erro"); $("est-dev-obra").focus(); return; }
  const desde = dataLocalISO(new Date(Date.now() - 180 * 864e5));
  const { data, error } = await lerTudo(() => sb.from("movimentacoes_estoque").select("produto_id,tipo,quantidade,produto:produtos(" + BAL_COLS + ")")
    .eq("obra_id", obra).in("tipo", ["saida", "devolucao"]).gte("created_at", desde + "T00:00:00"));
  box.style.display = "";
  if(error){ box.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  const por = {};
  (data || []).forEach(m => { const o = por[m.produto_id] || (por[m.produto_id] = { p: m.produto, enviado: 0, voltou: 0 }); o[m.tipo === "saida" ? "enviado" : "voltou"] += Math.abs(Number(m.quantidade || 0)); });
  const lista = Object.values(por).filter(o => o.p && o.enviado - o.voltou > 0).sort((a, b) => String(a.p.nome).localeCompare(String(b.p.nome), "pt-BR"));
  box.innerHTML = lista.length ? `<p class="meta">Foi para a obra nos últimos 180 dias e ainda não voltou (saídas menos devoluções): clique para devolver.</p><div class="tabela-rola"><table class="itens-tabela"><thead><tr><th>Código</th><th>Item</th><th class="num">Enviado</th><th class="num">Voltou</th><th class="num">Em obra</th><th class="col-acao"></th></tr></thead>
    <tbody>${lista.map((o, i) => `<tr><td><strong>${esc(o.p.codigo)}</strong></td><td>${esc(o.p.nome)}</td><td class="num">${num(o.enviado)}</td><td class="num">${num(o.voltou)}</td><td class="num">${num(o.enviado - o.voltou)} <span class="meta">${esc(o.p.unidade || "un")}</span></td><td><button type="button" class="btn-sec btn-sm dev-sai-add" data-i="${i}">+ devolver</button></td></tr>`).join("")}</tbody></table></div>`
    : `<p class="vazio">Nenhuma saída de estoque registrada para esta obra nos últimos 180 dias (ou tudo já voltou).</p>`;
  box.querySelectorAll(".dev-sai-add").forEach(b => b.addEventListener("click", () => { const o = lista[Number(b.dataset.i)]; devAddItem(o.p, o.enviado - o.voltou); }));
}
async function registrarDevolucaoObra(){
  if(!estPodeEditar()){ aviso("app-aviso", "Seu perfil não movimenta estoque.", "erro"); return; }
  const obra = $("est-dev-obra").value;
  if(!obra){ aviso("app-aviso", "Escolha a obra de onde o material voltou.", "erro"); $("est-dev-obra").focus(); return; }
  if(!_devItens.length){ aviso("app-aviso", "Adicione pelo menos um item.", "erro"); $("est-dev-item").focus(); return; }
  if(_devItens.some(i => !(Number(i.quantidade) > 0))){ aviso("app-aviso", "Há item sem quantidade.", "erro"); return; }
  const { data, error } = await sb.rpc("estoque_devolucao_registrar", {
    p_obra_id: obra, p_quem_trouxe: _devQuem ? _devQuem.id : null,
    p_itens: _devItens.map(i => ({ produto_id: i.p.id, quantidade: Number(i.quantidade), observacoes: i.observacoes || null }))
  });
  if(error){ aviso("app-aviso", "Devolução não registrada: " + error.message.replace(/^.*?: /, ""), "erro"); return; }
  aviso("app-aviso", `Devolução registrada: ${(data || []).length} item(ns) de volta ao estoque${_devQuem ? " (trouxe " + _devQuem.nome + ")" : ""}.`, "ok");
  _devItens = []; _devQuem = null; _devCusto.clear(); $("est-dev-quem").value = ""; $("est-dev-saidas").style.display = "none";
  renderDevItens();
  if($("sec-produtos")?.classList.contains("ativa") && typeof carregarProdutos === "function") carregarProdutos();
  await Promise.all([carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
}
function devLigar(){
  const inp = $("est-dev-quem"), lista = $("est-dev-quem-res"); if(!inp || !lista) return;
  inp.addEventListener("input", debounce(async () => {
    _devQuem = null;
    const q = semAcentoBal(inp.value.trim()); if(q.length < 2){ lista.style.display = "none"; return; }
    const fs = (await balCarregarFuncionarios()).filter(f => semAcentoBal(`${f.nome} ${f.matricula || ""}`).includes(q)).slice(0, 15);
    lista.innerHTML = fs.length ? fs.map(f => `<div class="resultado-item" data-id="${esc(f.id)}"><strong>${esc(f.nome)}</strong> <span class="meta">${esc(f.funcao || "")}</span></div>`).join("")
      : `<div class="resultado-item vazio">Nenhum funcionário ativo com esse nome.</div>`;
    lista.style.display = "";
    lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => { _devQuem = fs.find(f => f.id === d.dataset.id) || null; inp.value = _devQuem ? _devQuem.nome : ""; lista.style.display = "none"; $("est-dev-item")?.focus(); }));
  }, 200));
  inp.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
  $("btn-est-dev-toggle")?.addEventListener("click", devAbrir);
  $("est-dev-obra")?.addEventListener("change", devMostrarCustos);
  $("est-dev-item")?.addEventListener("keydown", async e => {
    if(e.key !== "Enter") return; e.preventDefault();
    const t = $("est-dev-item").value.trim(); if(!t) return;
    const res = await balBuscar(t);
    if(!res){ devMostrarLista(null); return; }
    const exato = res.filter(p => p.codigo === t || p.codigo_barras === t);
    const p = exato.length === 1 ? exato[0] : res.length === 1 ? res[0] : null;
    if(p) devAddItem(p); else devMostrarLista(res);
  });
  $("est-dev-item")?.addEventListener("input", debounce(async () => { const t = $("est-dev-item").value.trim(); if(t.length < 2){ $("est-dev-item-res").style.display = "none"; return; } devMostrarLista(await balBuscar(t)); }, 250));
  $("est-dev-item")?.addEventListener("blur", () => setTimeout(() => { if($("est-dev-item-res")) $("est-dev-item-res").style.display = "none"; }, 200));
  $("btn-est-dev-saidas")?.addEventListener("click", () => comBotaoTravado("btn-est-dev-saidas", devVerSaidas));
  $("btn-est-dev-registrar")?.addEventListener("click", () => comBotaoTravado("btn-est-dev-registrar", registrarDevolucaoObra));
}

async function carregarFornecedores(){
  const sel = $("ent-fornecedor"); if(!sel) return;
  const { data } = await lerFornecedoresAtivos();
  sel.innerHTML = '<option value="">— não informado —</option>' + (data || []).map(f => `<option value="${esc(f.id)}">${esc(f.razao_social)}</option>`).join("");
}


function estAplicarTipo(){

  if(!estPodeEditar() && estPodeContar()) _estTipo = "ajuste";
  const bEnt = document.querySelector('#est-tipos .serv-view-btn[data-tipo="entrada"]'); if(bEnt) bEnt.hidden = !estPodeEditar();
  $("btn-registrar-entrada").hidden = _estTipo === "entrada" ? !estPodeEditar() : !estPodeContar();
  document.querySelectorAll("#est-tipos .serv-view-btn").forEach(b => b.classList.toggle("ativo", b.dataset.tipo === _estTipo));
  $("est-tipo-ajuda").textContent = EST_AJUDA[_estTipo] || "";
  document.querySelectorAll(".est-so-entrada").forEach(el => el.style.display = _estTipo === "entrada" ? "" : "none");
  $("est-qtd-label").textContent = _estTipo === "ajuste" ? "Quantidade contada *" : "Quantidade *";
  $("btn-registrar-entrada").textContent = _estTipo === "entrada" ? "Registrar entrada" : "Lançar contagem";
  estMostrarProdInfo();
}
function estMostrarProdInfo(){
  const el = $("est-prod-info"); if(!el) return;
  if(!_estProd){ el.textContent = ""; return; }
  const p = _estProd;
  el.innerHTML = `${  prodBuscaHtml(p)} · estoque atual <strong>${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}</strong>` +
    (p.custo_ultimo ? ` · último custo ${brl(p.custo_ultimo)}` : "") +
    (p.controle_reposicao ? ` · <span class="tag azul">reposição</span> mín. ${num(p.estoque_minimo || 0)} · ideal ${p.estoque_ideal != null ? num(p.estoque_ideal) : "—"}` : "") +
    estChipOdoo(p) +
    (_estTipo === "ajuste" ? (p.estoque_atualizado_em
      ? ` · <span class="meta">já contado em ${dataBR(String(p.estoque_atualizado_em).slice(0, 10))}: a nova contagem precisa de justificativa em Observações e espera o diretor</span>`
      : ` · <span class="meta">primeira contagem no app: o estoque fica igual ao contado na hora</span>`) : "") +
    (_estTipo === "ajuste" && !estPodeContar(p) ? ` · <span class="tag ambar">não é EPI nem uniforme: o SESMT conta só EPI e uniforme</span>` : "");
}
async function estBuscarProdutos(termo){
  if(!termo || termo.length < 2) return [];
  const t = termoSeguro(termo); if(t.length < 2) return [];
  const { data, error } = await sb.from("produtos")
    .select("id,codigo,nome,unidade,estoque_atual,estoque_minimo,estoque_ideal,controle_reposicao,custo_ultimo,odoo_saldo_em,estoque_atualizado_em,ca,categoria_custo,categoria:categorias_produto(nome)")
    .eq("ativo", true).eq("tipo_item", "produto").or(`nome.ilike.%${t}%,codigo.ilike.%${t}%,ca.eq.${t}`).order("nome").limit(25);
  return error ? null : data || [];
}
function estLigarBuscaProduto(inpId, listaId, aoEscolher){
  const inp = $(inpId), lista = $(listaId); if(!inp || !lista) return;
  let t = null;
  inp.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const termo = inp.value.trim();
      if(termo.length < 2){ lista.innerHTML = ""; lista.style.display = "none"; return; }
      const res = await estBuscarProdutos(termo);
      lista.innerHTML = !res ? EST_BUSCA_FALHOU : res.length ? res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)} <span class="meta" style="float:right;">${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}${p.controle_reposicao ? " · reposição" : ""}</span></div>`).join("")
        : `<div class="resultado-item vazio">Nenhum produto encontrado. Cadastre em Produtos.</div>`;
      lista.style.display = "";
      lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => {
        const p = res.find(x => x.id === d.dataset.id);
        inp.value = estProdTxt(p); lista.innerHTML = ""; lista.style.display = "none";
        aoEscolher(p);
      }));
    }, 250);
  });
}
function estSelecionarProduto(p){
  _estProd = p || null;
  const sel = $("ent-produto");
  if(sel){ sel.innerHTML = p ? `<option value="${esc(p.id)}" selected>${esc(estProdTxt(p))}</option>` : ""; }
  estMostrarProdInfo();
}


async function estSugerirCentro(produtoId){
  const sel = $("bal-destino"); if(!sel || sel.value) return;
  const { data } = await sb.from("pedido_compra_itens").select("centro_custo_id").eq("produto_id", produtoId).not("centro_custo_id", "is", null).order("created_at", { ascending: false }).limit(1);
  const c = data && data[0] && data[0].centro_custo_id;
  if(c && !sel.value && [...sel.options].some(o => o.value === "cc:" + c)){ sel.value = "cc:" + c; _balDestinoOrigem = "sugestao"; balAplicarMetodo(); }
}

function estPrepararMovimento(tipo, p){
  if(tipo === "saida"){
    balAddItem(p);
    $("bal-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  _estTipo = tipo; estAplicarTipo();
  $("est-busca-prod").value = estProdTxt(p); estSelecionarProduto(p);
  $("ent-qtd").value = tipo === "ajuste" ? (p.estoque_atual ?? "") : "";
  $("ent-qtd").focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function registrarEntrada(){

  if(_estTipo === "entrada" ? !estPodeEditar() : !estPodeContar()){ aviso("app-aviso", "Seu perfil não movimenta estoque.", "erro"); return; }
  if(!_estProd){ aviso("app-aviso", "Escolha um produto.", "erro"); $("est-busca-prod").focus(); return; }
  if(_estTipo === "ajuste" && !estPodeContar(_estProd)){ aviso("app-aviso", "O SESMT conta só EPI e uniforme.", "erro"); return; }
  const qtdInformada = Number($("ent-qtd").value);
  if($("ent-qtd").value === "" || isNaN(qtdInformada) || qtdInformada < 0){ aviso("app-aviso", "Informe a quantidade.", "erro"); return; }
  const reg = {
    produto_id: _estProd.id, tipo: _estTipo, quantidade: qtdInformada,
    custo_unitario: 0, fornecedor_id: null, obra_id: null, equipamento_id: null,
    documento: $("ent-doc").value.trim() || null, observacoes: $("est-mov-obs").value.trim() || null
  };
  if(_estTipo === "entrada"){
    if(qtdInformada <= 0){ aviso("app-aviso", "Informe a quantidade.", "erro"); return; }
    reg.custo_unitario = Number($("ent-custo").value);
    if(!(reg.custo_unitario >= 0) || $("ent-custo").value === ""){ aviso("app-aviso", "Informe o custo unitário.", "erro"); return; }
    reg.fornecedor_id = $("ent-fornecedor").value || null;
  }
  if(_estTipo === "ajuste"){


    const { data: r, error } = await sb.rpc("estoque_ajustar", { p_produto: _estProd.id, p_contada: qtdInformada,
      p_justificativa: reg.observacoes, p_documento: reg.documento });
    if(error){
      aviso("app-aviso", "Contagem não lançada: " + error.message, "erro");
      if(error.hint === "justificativa_obrigatoria") $("est-mov-obs").focus();
      return;
    }
    aviso("app-aviso", estMsgAjuste(r), "ok");
  } else {
    const { error } = await sb.from("movimentacoes_estoque").insert(reg);
    if(error){ aviso("app-aviso", "Não foi possível registrar: " + error.message, "erro"); return; }
    aviso("app-aviso", "Entrada registrada — estoque e custo atualizados.", "ok");
  }
  ["ent-qtd","ent-custo","ent-doc","est-mov-obs","est-busca-prod"].forEach(id => { const el = $(id); if(el) el.value = ""; });
  estSelecionarProduto(null);
  if(typeof carregarProdutos === "function") await carregarProdutos();
  if(typeof carregarDashboard === "function") await carregarDashboard();
  await Promise.all([carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
}

async function criarNovoFornecedorRapido(){
  const r = await uiPedirValores({ titulo: "Novo fornecedor", confirmar: "Criar fornecedor", campos: [{ id: "nome", rotulo: "Razão social do novo fornecedor", obrigatorio: true }] });
  const nome = r ? String(r.nome || "").trim() : "";
  if(!nome) return;
  const { error } = await sb.from("fornecedores").insert({ razao_social: nome.trim() });
  if(error){ aviso("app-aviso", "Erro ao criar fornecedor: " + error.message, "erro"); return; }
  _estCarregado = false; await carregarEstoque(true);
  aviso("app-aviso", "Fornecedor criado.", "ok");
}


function estAComprar(p){
  const alvo = p.estoque_ideal != null ? Number(p.estoque_ideal) : Number(p.estoque_minimo || 0);
  return Math.max(0, alvo - Number(p.estoque_atual || 0));
}
function estSituacao(p){
  const atual = Number(p.estoque_atual || 0), min = Number(p.estoque_minimo || 0), ideal = p.estoque_ideal != null ? Number(p.estoque_ideal) : null;
  if(atual <= 0 && (ideal > 0 || min > 0)) return ["zerado", "vermelho"];
  if(min > 0 && atual <= min) return ["abaixo do mínimo", "vermelho"];
  if(ideal != null && atual < ideal) return ["abaixo do ideal", "ambar"];
  return ["ok", "verde"];
}
async function carregarReposicao(){
  const cont = $("est-reposicao"); if(!cont) return;
  const { data, error } = await sb.from("produtos")
    .select("id,codigo,nome,unidade,estoque_atual,estoque_minimo,estoque_ideal,controle_reposicao,custo_ultimo,localizacao,odoo_saldo_em,codigo_barras,categoria_custo,categoria_id,categoria:categorias_produto(nome)")
    .eq("controle_reposicao", true).eq("ativo", true).eq("tipo_item", "produto").order("nome");
  if(error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  _estRep = data || [];
  renderReposicao();
}
function estRepFiltrados(){
  const q = ($("est-rep-busca")?.value || "").trim().toLowerCase();
  const soFalta = !!$("est-rep-so-falta")?.checked;
  const cat = $("est-rep-categoria")?.value || "";
  return _estRep.filter(p => (!cat || p.categoria_id === cat) && (!q || `${p.codigo} ${p.nome}`.toLowerCase().includes(q)) && (!soFalta || estAComprar(p) > 0));
}

function estRepPreencherCategorias(){
  const sel = $("est-rep-categoria"); if(!sel) return;
  const atual = sel.value, cats = new Map();
  _estRep.forEach(p => { if(p.categoria_id) cats.set(p.categoria_id, p.categoria?.nome || "—"); });
  sel.innerHTML = `<option value="">Todas as categorias</option>` + [...cats].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
    .map(([id, nome]) => `<option value="${esc(id)}">${esc(nome)}</option>`).join("");
  sel.value = cats.has(atual) ? atual : "";
}
function renderReposicao(){
  const cont = $("est-reposicao"); if(!cont) return;
  estRepPreencherCategorias();
  const lista = estRepFiltrados();
  const cat = $("est-rep-categoria")?.value || "", base = cat ? _estRep.filter(p => p.categoria_id === cat) : _estRep;
  const falta = base.filter(p => estAComprar(p) > 0).length;
  $("est-rep-contador").textContent = `${base.length} item(ns) · ${falta} a repor`;
  if(!_estRep.length){ cont.innerHTML = `<p class="vazio">Nenhum item controlado. Use <em>+ Controlar item</em> ou marque "Controlar na lista de reposição" na ficha do produto.</p>`; return; }
  if(!lista.length){ cont.innerHTML = `<p class="vazio">Nada com esse filtro.</p>`; return; }
  const pode = estPodeEditar();
  cont.innerHTML = `<div class="tabela-rola"><table class="est-rep-tabela">
    <thead><tr><th>Código</th><th>Item</th><th class="num">Atual</th><th class="num">Mínimo</th><th class="num">Ideal</th><th class="num">A comprar</th><th>Situação</th>${pode ? "<th></th>" : ""}</tr></thead>
    <tbody>${lista.map(p => { const [sit, cor] = estSituacao(p); const ac = estAComprar(p); return `<tr class="${cor === "vermelho" ? "est-rep-critico" : ""}" data-id="${esc(p.id)}">
      <td><strong>${esc(p.codigo)}</strong></td>
      <td>${esc(p.nome)}${p.localizacao ? ` <span class="meta">· ${esc(p.localizacao)}</span>` : ""}${estChipOdoo(p)}</td>
      <td class="num"><strong>${num(p.estoque_atual || 0)}</strong> <span class="meta">${esc(p.unidade || "un")}</span></td>
      <td class="num">${pode ? `<input type="number" class="est-rep-min" data-id="${esc(p.id)}" value="${esc(p.estoque_minimo ?? 0)}" min="0" step="1" style="width:64px;text-align:right;" />` : num(p.estoque_minimo || 0)}</td>
      <td class="num">${pode ? `<input type="number" class="est-rep-ideal" data-id="${esc(p.id)}" value="${esc(p.estoque_ideal ?? "")}" min="0" step="1" style="width:64px;text-align:right;" />` : (p.estoque_ideal != null ? num(p.estoque_ideal) : "—")}</td>
      <td class="num">${ac > 0 ? `<strong>${num(ac)}</strong>` : "—"}</td>
      <td><span class="tag ${esc(cor)}">${esc(sit)}</span></td>
      ${pode ? `<td style="white-space:nowrap;"><button type="button" class="btn-sec btn-sm" data-mov="entrada" data-id="${esc(p.id)}" title="registrar entrada">＋</button> <button type="button" class="btn-sec btn-sm" data-mov="saida" data-id="${esc(p.id)}" title="registrar saída">－</button> <button type="button" class="btn-sec btn-sm" data-mov="ajuste" data-id="${esc(p.id)}" title="lançar contagem">Contagem</button> <button type="button" class="btn-sec btn-sm" data-mov="tirar" data-id="${esc(p.id)}" title="tirar da lista de reposição">✕</button></td>` : ""}
    </tr>`; }).join("")}</tbody></table></div>`;
  cont.querySelectorAll(".est-rep-min, .est-rep-ideal").forEach(inp => inp.addEventListener("change", async () => {
    const campo = inp.classList.contains("est-rep-min") ? "estoque_minimo" : "estoque_ideal";
    const v = inp.value === "" ? (campo === "estoque_minimo" ? 0 : null) : Number(inp.value);
    const { error } = await sb.from("produtos").update({ [campo]: v }).eq("id", inp.dataset.id);
    if(error){ aviso("app-aviso", "Não foi possível salvar: " + error.message, "erro"); return; }
    const p = _estRep.find(x => x.id === inp.dataset.id); if(p) p[campo] = v;
    renderReposicao();
  }));
  cont.querySelectorAll("button[data-mov]").forEach(b => b.addEventListener("click", async () => {
    const p = _estRep.find(x => x.id === b.dataset.id); if(!p) return;
    if(b.dataset.mov === "tirar"){
      if(!await uiConfirmar({ titulo: "Tirar da reposição", texto: `Tirar ${p.codigo} da lista de reposição? O produto continua no cadastro.`, confirmar: "Tirar da lista", perigo: true })) return;
      const { error } = await sb.from("produtos").update({ controle_reposicao: false }).eq("id", p.id);
      if(error){ aviso("app-aviso", "Não foi possível: " + error.message, "erro"); return; }
      await carregarReposicao(); return;
    }
    estPrepararMovimento(b.dataset.mov, p);
  }));
}
function estGerarListaCompra(){
  const itens = _estRep.filter(p => estAComprar(p) > 0).map(p => ({
    "Código": p.codigo, "Item": p.nome, "Un": p.unidade || "un", "Estoque atual": Number(p.estoque_atual || 0),
    "Mínimo": Number(p.estoque_minimo || 0), "Ideal": p.estoque_ideal != null ? Number(p.estoque_ideal) : "", "A comprar": estAComprar(p),
    "Último custo": Number(p.custo_ultimo || 0), "Estimativa": Number(((p.custo_ultimo || 0) * estAComprar(p)).toFixed(2))
  }));
  if(!itens.length){ aviso("app-aviso", "Nada a comprar: todos os itens controlados estão no ideal.", "ok"); return; }
  const nome = `lista_compra_${hojeISO()}`;
  if(typeof XLSX !== "undefined"){
    const ws = XLSX.utils.json_to_sheet(itens);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "LISTA DE COMPRA");
    XLSX.writeFile(wb, nome + ".xlsx");
  } else {
    const cab = Object.keys(itens[0]);
    const csv = [cab.join(";"), ...itens.map(i => cab.map(k => csvCel(i[k])).join(";"))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })); a.download = nome + ".csv"; a.click();
  }
  aviso("app-aviso", `Lista de compra gerada: ${itens.length} item(ns), ${brl(itens.reduce((s, i) => s + i["Estimativa"], 0))} estimados pelo último custo.`, "ok");
}


function abrirControlarItem(){
  if(!estPodeEditar()) return;
  _estCtrlProd = null;
  $("est-ctrl-busca").value = ""; $("est-ctrl-res").innerHTML = ""; $("est-ctrl-res").style.display = "none";
  $("est-ctrl-info").textContent = "Nenhum produto escolhido.";
  $("est-ctrl-min").value = ""; $("est-ctrl-ideal").value = ""; $("est-ctrl-contagem").value = "";
  $("est-ctrl-modal").style.display = "flex";
}
function fecharControlarItem(){ $("est-ctrl-modal").style.display = "none"; }
async function salvarControlarItem(){
  const p = _estCtrlProd;
  if(!p){ aviso("app-aviso", "Escolha o produto.", "erro"); return; }
  const min = $("est-ctrl-min").value === "" ? 0 : Number($("est-ctrl-min").value);
  const ideal = $("est-ctrl-ideal").value === "" ? null : Number($("est-ctrl-ideal").value);
  const { error } = await sb.from("produtos").update({ controle_reposicao: true, estoque_minimo: min, estoque_ideal: ideal }).eq("id", p.id);
  if(error){ aviso("app-aviso", "Não foi possível controlar o item: " + error.message, "erro"); return; }
  if($("est-ctrl-contagem").value !== ""){


    const { error: e2 } = await sb.rpc("estoque_ajustar", { p_produto: p.id, p_contada: Number($("est-ctrl-contagem").value), p_documento: "Inventário inicial" });
    if(e2) aviso("app-aviso", "Item controlado, mas a contagem não foi lançada: " + e2.message + (e2.hint === "justificativa_obrigatoria" ? " Lance pela Contagem, com a justificativa." : ""), "erro");
  }
  aviso("app-aviso", `${p.codigo} entrou na lista de reposição.`, "ok");
  fecharControlarItem();
  if(typeof carregarProdutos === "function") carregarProdutos();
  await Promise.all([carregarReposicao(), carregarUltimasEntradas(), carregarPendenciasEstoque()]);
}


async function carregarUltimasEntradas(){
  let q = sb.from("movimentacoes_estoque")
    .select("id,produto_id,tipo,quantidade,custo_unitario,custo_total,fornecedor_id,obra_id,equipamento_id,documento,observacoes,data_movimentacao,produto:produtos(codigo,nome,unidade)")
    .order("data_movimentacao", { ascending: false }).limit(_estHistTipo === "odoo" ? 1000 : 100);

  if(_estHistTipo === "odoo") q = q.eq("tipo", "ajuste").eq("documento", "Odoo sync " + hojeISO());
  else if(_estHistTipo) q = q.eq("tipo", _estHistTipo);
  const { data, error } = await q;
  _estHist = error ? [] : (data || []);
  if(error) console.warn("movimentos de estoque:", error.message);
  _estHistVinculos = await carregarVinculosSaida(_estHist.filter(m => m.tipo === "saida").map(m => m.id));
  renderUltimasEntradas();
}
function renderUltimasEntradas(){
  const cont = $("ent-historico"); if(!cont) return;
  document.querySelectorAll("#est-hist-tipos .serv-view-btn").forEach(b => b.classList.toggle("ativo", b.dataset.tipo === _estHistTipo));
  const termo = ($("ent-busca")?.value || "").trim().toLowerCase();
  const obraTxt = id => { const o = _estObras.find(x => x.id === id); return o ? `${o.codigo} — ${o.nome}` : ((typeof mapaObras === "object" && mapaObras && mapaObras[id]) || ""); };
  const eqTxt = id => { const e = _estEquips.find(x => x.id === id); return e ? e.codigo : ""; };
  const prodTxt = m => m.produto ? `${prodTxt(m.produto)}` : (_estProdMap[m.produto_id] || "—");
  const filtradas = _estHist.filter(m => {
    if(!termo) return true;
    return [prodTxt(m), mapaFornecedores[m.fornecedor_id], obraTxt(m.obra_id), m.equipamento_id ? "tag " + eqTxt(m.equipamento_id) : "", EST_TIPO_LBL[m.tipo], m.documento, m.observacoes].filter(Boolean).join(" ").toLowerCase().includes(termo);
  });
  if(!filtradas.length){ cont.innerHTML = `<p class="vazio">Nenhum movimento.</p>`; return; }
  cont.innerHTML = `<div class="tabela-rola"><table>
    <thead><tr><th>Data</th><th>Tipo</th><th>Produto</th><th class="num">Qtd</th><th class="num">Custo unit.</th><th>Fornecedor / destino</th><th>Documento</th><th>Obs.</th></tr></thead>
    <tbody>${filtradas.map(m => {
      const d = new Date(m.data_movimentacao);

      const destino = m.tipo === "entrada" ? esc(mapaFornecedores[m.fornecedor_id] || "—")
        : [m.obra_id ? linkObra(m.obra_id, obraTxt(m.obra_id) || "obra") : "", m.equipamento_id ? "TAG " + esc(eqTxt(m.equipamento_id)) : ""].filter(Boolean).join(" · ") || "—";
      const q = Number(m.quantidade || 0);
      return `<tr>
        <td>${isNaN(d) ? "—" : esc(d.toLocaleDateString("pt-BR"))}</td>
        <td><span class="tag ${esc(EST_TIPO_COR[m.tipo] || "cinza")}">${esc(EST_TIPO_LBL[m.tipo] || m.tipo)}</span></td>
        <td>${esc(prodTxt(m))}</td>
        <td class="num">${m.tipo === "saida" || q < 0 ? "−" : (m.tipo === "ajuste" ? "+" : "")}${num(Math.abs(q))} <span class="meta">${esc(m.produto?.unidade || "")}</span></td>
        <td class="num">${m.custo_unitario ? brl(m.custo_unitario) : "—"}</td>
        <td>${  destino}</td>
        <td>${linkDocumentoSaida(m, _estHistVinculos.get(m.id)) || "—"}</td>
        <td class="meta">${esc(m.observacoes || "")}</td>
      </tr>`; }).join("")}</tbody></table></div>`;
}


function ligarEstoque(){
  if(!$("sec-estoque")) return;
  $("btn-registrar-entrada")?.addEventListener("click", () => comBotaoTravado("btn-registrar-entrada", registrarEntrada));
  $("btn-novo-forn")?.addEventListener("click", criarNovoFornecedorRapido);
  $("ent-busca")?.addEventListener("input", debounce(renderUltimasEntradas));
  document.querySelectorAll("#est-tipos .serv-view-btn").forEach(b => b.addEventListener("click", () => { _estTipo = b.dataset.tipo; estAplicarTipo(); }));
  document.querySelectorAll("#est-hist-tipos .serv-view-btn").forEach(b => b.addEventListener("click", () => { _estHistTipo = b.dataset.tipo; carregarUltimasEntradas(); }));
  estLigarBuscaProduto("est-busca-prod", "est-res-prod", estSelecionarProduto);
  estLigarBuscaProduto("est-ctrl-busca", "est-ctrl-res", p => {
    _estCtrlProd = p;
    $("est-ctrl-info").innerHTML = `${  prodBuscaHtml(p)} · atual ${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}${p.controle_reposicao ? " · já controlado (vai atualizar mínimo/ideal)" : ""}`;
    $("est-ctrl-min").value = p.estoque_minimo ?? ""; $("est-ctrl-ideal").value = p.estoque_ideal ?? "";
  });
  $("est-busca-prod")?.addEventListener("input", () => { if(_estProd && $("est-busca-prod").value !== estProdTxt(_estProd)) estSelecionarProduto(null); });
  $("est-rep-busca")?.addEventListener("input", debounce(renderReposicao));
  $("est-rep-so-falta")?.addEventListener("change", renderReposicao);
  $("est-rep-categoria")?.addEventListener("change", renderReposicao);
  $("est-rep-ver-inventario")?.addEventListener("click", e => { e.preventDefault(); prodAbrirInventario($("est-rep-categoria")?.value || ""); });
  $("btn-est-lista-compra")?.addEventListener("click", estGerarListaCompra);
  $("btn-est-controlar")?.addEventListener("click", abrirControlarItem);
  $("btn-est-ctrl-fechar")?.addEventListener("click", fecharControlarItem);
  $("btn-est-ctrl-salvar")?.addEventListener("click", () => comBotaoTravado("btn-est-ctrl-salvar", salvarControlarItem));

  balLigarRetirante();

  $("bal-destino")?.addEventListener("change", () => { _balDestinoOrigem = "manual"; balAceMostrar($("bal-destino").value === "ac:"); balAplicarMetodo(); balAtualizarDestinoAloc(); });
  $("bal-os-busca")?.addEventListener("input", debounce(balOsBuscar, 250));
  $("bal-os-busca")?.addEventListener("blur", () => setTimeout(() => { if($("bal-os-res")) $("bal-os-res").style.display = "none"; }, 200));
  $("bal-ace-busca")?.addEventListener("input", debounce(balAceBuscar, 250));
  $("bal-ace-busca")?.addEventListener("blur", () => setTimeout(() => { if($("bal-ace-res")) $("bal-ace-res").style.display = "none"; }, 200));
  $("bal-item")?.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); balEnter(); } });
  $("bal-item")?.addEventListener("input", debounce(async () => { const t = $("bal-item").value.trim(); if(t.length < 2){ $("bal-item-res").style.display = "none"; return; } balMostrarLista(await balBuscar(t)); }, 250));
  $("bal-item")?.addEventListener("blur", () => setTimeout(() => { if($("bal-item-res")) $("bal-item-res").style.display = "none"; }, 200));
  $("btn-bal-registrar")?.addEventListener("click", () => comBotaoTravado("btn-bal-registrar", registrarSaidaBalcao));
  devLigar();

  document.querySelector('nav button[data-secao="estoque"]')?.addEventListener("click", () => { estMoverCardsEpi("estoque"); carregarEstoque(false); });
  $("est-epi-link")?.addEventListener("click", (e) => { e.preventDefault(); if(typeof sstAbrirEpi === "function") sstAbrirEpi(); });
}

if(document.readyState === "loading"){
  document.addEventListener("DOMContentLoaded", ligarEstoque);
} else {
  ligarEstoque();
}
