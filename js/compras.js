


































let _cmpView = "kanban";
let _cmpKpi = "";
let _cmpPedidos = [];
let _cmpForns = [];
let _cmpFornMap = {};
let _cmpObras = [];
let _cmpObrasConcluidas = [];
let _cmpObraMap = {};
let _cmpProdUn = {};
let _cmpEquips = [];
let _cmpEquipsBaixa = [];
let _cmpEqMap = {};
let _cmpCentros = [];
let _cmpCentroMap = {};
let _cmpAlcada = -1;
let _cmpCarregado = false;
let _cmpReqPend = 0;
let _cmpAtual = null;
let _cmpEditId = null;
let _cmpItens = [];
let _cmpRec = null;
let _cmpAvPre = null;
let _cmpParaReceber = {};
let _cmpPerfis = [];
let _cmpSrv = null;
let _cmpKpis = null;
let _cmpCarga = 0;
let _cmpCompleto = false;
let _cmpBuscaServidorIds = null;
let _cmpNfs = {};
let _cmpBasePromessa = null;
let _cmpNaturezas = [];
let _cmpNatMap = {};
let _cmpAprovPend = {};
let _cmpAprovAtual = { pend: [], assinadas: [], carregado: false };
let _cmpModoDono = false;
const _cmpObraMetodo = {};
let _cmpRecsAtual = [];
let _cmpRecsDe = null;
let _cmpEtapaEsp = {};
let _cmpEtapasResumo = null;
let _cmpCotacoes = [];
let _cmpCotEdit = null;
let _cmpConfAtual = { lista: [], pode: false, etapa: null, carregado: false };
let _cmpCategorias = null;
let _cmpViewInicial = false;
let _cmpRat = null;
let _cmpRatPadrao = [];
let _cmpRatPadraoOnde = "";
let _cmpRatPadraoFr = null;
let _cmpRatPed = [];
let _cmpRatPedDirty = false;
let _cmpRd = null;
let _cmpCotEnviar = true;

let CMP_COLS = "id,numero,status,fornecedor_id,solicitante_id,data_pedido,previsao_entrega,condicao_pagamento,local_entrega,obra_id,equipamento_id,centro_custo_id,total,codigo_externo,codigo_externo_origem,comprador_externo,responsavel_recebimento_id,compra_direta,created_at,observacoes,documento_auxiliar,nf_informada,km_informado,tipo_compra,destino_centro_custo_id,viagem_id,viagem:viagens!pedidos_compra_viagem_id_fkey(numero),compra_emergencial";

const CMP_COLS_S75G = ",compra_emergencial";
let _cmpS75g = false;

const CMP_COLS_181B = ",viagem_id,viagem:viagens!pedidos_compra_viagem_id_fkey(numero)";
let _cmp181b = false;

const CMP_COLS_S56 = ",nf_informada,km_informado";

const CMP_COLS_133 = ",tipo_compra,destino_centro_custo_id";
let _cmp133 = false;
let _cmpS72a = false;
let _cmpS56 = false;
let _cmpAceMap = {};
let _cmpAcePick = null;
let _cmpObraPeriodo = {};
let _cmpObraPeriodoOk = true;
const CMP_PRIMEIRA_CARGA_DIAS = 30;

const CMP_STATUS = {
  rascunho:              { label: "Rascunho",             cor: "cinza" },
  em_cotacao:            { label: "Em cotação",           cor: "ambar" },
  aguardando_aprovacao:  { label: "Aguardando aprovação", cor: "ambar" },
  aprovado:              { label: "Aprovado",             cor: "azul" },
  enviado:               { label: "Enviado",              cor: "azul" },
  parcialmente_recebido: { label: "Parcialmente recebido",cor: "ambar" },
  recebido:              { label: "Recebido",             cor: "verde" },
  cancelado:             { label: "Cancelado",            cor: "vermelho" }
};
const CMP_STAGES = ["rascunho","em_cotacao","aguardando_aprovacao","aprovado","enviado","parcialmente_recebido","recebido"];
const CMP_ABERTOS = ["rascunho","em_cotacao","aguardando_aprovacao","aprovado","enviado","parcialmente_recebido"];



const CMP_ETAPA = {
  rascunho:               { label: "Rascunho",               cor: "cinza" },
  em_cotacao:             { label: "Em cotação",             cor: "ambar" },
  aguardando_aprovacao:   { label: "Aguardando aprovação",   cor: "ambar" },
  aguardando_recebimento: { label: "Aguardando recebimento", cor: "azul" },
  aguardando_conferencia: { label: "Aguardando conferência", cor: "ambar" },
  aguardando_nf:          { label: "Aguardando NF",          cor: "ambar" },
  financeiro:            { label: "Financeiro",             cor: "azul" },
  finalizado:             { label: "Finalizado",             cor: "verde" },
  cancelado:              { label: "Cancelado",              cor: "vermelho" }
};
const CMP_ETAPAS_ABERTAS = ["rascunho","em_cotacao","aguardando_aprovacao","aguardando_recebimento","aguardando_conferencia","aguardando_nf","financeiro"];

const CMP_KPI_ETAPAS = { em_cotacao: ["em_cotacao"], aprovar: ["aguardando_aprovacao"], entrega: ["aguardando_recebimento","aguardando_conferencia"],
  financeiro: ["aguardando_nf","financeiro"], abertos: CMP_ETAPAS_ABERTAS, finalizados: ["finalizado"] };
function cmpEtapa(p){
  const e = _cmpEtapaEsp[p.id];
  if(e && e.etapa) return e.etapa;
  if(p.status === "recebido") return "finalizado";
  if(["aprovado","enviado","parcialmente_recebido"].includes(p.status)) return "aguardando_recebimento";
  return CMP_ETAPA[p.status] ? p.status : "cancelado";
}
function cmpEtapaTag(et){ const o = CMP_ETAPA[et] || {}; return `<span class="tag ${esc(o.cor || "cinza")}">${esc(o.label || et)}</span>`; }

function cmpEtapaExtra(p){
  const et = cmpEtapa(p), e = _cmpEtapaEsp[p.id];
  const partes = [];
  if(["aguardando_conferencia","aguardando_nf","financeiro"].includes(et)) partes.push(cmpEtapaTag(et));
  if(e && Number(e.conferencias_vencidas) > 0) partes.push(`<span class="tag vermelho" title="o solicitante não conferiu o recebimento no prazo; o pedido seguiu com aviso">sem conferência</span>`);
  return   partes.join(" ");
}


const CMP_AGUARDA_RECEB = ["aprovado","enviado","parcialmente_recebido"];
function cmpAtrasado(p){ return CMP_AGUARDA_RECEB.includes(p.status) && !!p.previsao_entrega && p.previsao_entrega < hojeISO(); }
const CMP_CAT_LBL = { peca: "Peça", pneu: "Pneu", combustivel: "Combustível", lubrificante: "Lubrificante", servico_terceiro: "Serviço de terceiro", mao_obra_interna: "Mão de obra interna", frete: "Frete", locacao: "Locação", multa: "Multa", seguro_ipva: "Seguro / IPVA", deslocamento: "Deslocamento",
  epi: "EPI", uniforme: "Uniforme",
  outro: "Outro" };
const CMP_ORIGEM_LBL = { compra: "Compra direta", estoque: "Saída de estoque", deslocamento: "Deslocamento", manutencao: "Manutenção", reparo: "Reparo caldeiraria", avulso: "Avulso", contrato: "Contrato", combustivel: "Combustível (RDO)", pedido_externo: "Pedido Odoo" };
const CMP_CENTRO_TIPO = { setor: "Setor", obra_interna: "Obra interna" };

const CMP_TIPO_LBL = { reposicao: "Reposição de estoque", aplicacao_direta: "Aplicação direta" };
const CMP_TIPO_CURTO = { reposicao: "reposição", aplicacao_direta: "aplicação direta" };
const CMP_TIPO_COR = { reposicao: "azul", aplicacao_direta: "verde" };

const CMP_METODO_LBL = { helice_continua: "Hélice contínua", escavada: "Escavada (trado)", raiz: "Estaca raiz", secante: "Hélice secante",
  hsa: "HSA", strauss: "Strauss", pre_moldada: "Pré-moldada", metalica: "Metálica", franki: "Franki", barrete: "Barrete", outro: "Outro" };
const CMP_METODO_POR_SERVICO = { helice_continua: "helice_continua", trado_mecanizado: "escavada", estaca_raiz: "raiz", helice_secante: "secante" };


function cmpPodeOperar(){
  return !!usuarioAtual && ["admin","diretor","comprador","almoxarife","gestor_acessorios","engenheiro","logistica","financeiro","mecanico","gestor_frota","gestor_manutencao"].includes(usuarioAtual.cargo);
}






const CMP_CATS_EPI = ["EPI", "EPI / UNIFORMES", "UNIFORMES"];
function cmpSoSesmt(){
  if(cmpPodeOperar() || (typeof ehSomenteLeitura === "function" && ehSomenteLeitura())) return false;
  return typeof temModuloExtra === "function" && temModuloExtra("compras_sesmt");
}



function cmpPodeCriarPedido(){
  if(cmpPodeOperar()) return true;
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return typeof temModuloExtra === "function" && temModuloExtra("compras_criar_pedido");
}

function cmpSoCriarPedido(){ return !cmpPodeOperar() && cmpPodeCriarPedido(); }
function cmpPodeReceber(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return cmpPodeOperar() || (typeof temModuloExtra === "function" && temModuloExtra("compras"))
    || usuarioAtual?.cargo === "auxiliar_almoxarifado";
}

function cmpPodeEstornar(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return cmpPodeOperar() || (typeof temModuloExtra === "function" && temModuloExtra("compras"));
}


function cmpPodeLancarNf(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return !!usuarioAtual && ["diretor","admin","financeiro","comprador"].includes(usuarioAtual.cargo);
}

function cmpBrl4(v){ return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 4 }); }
function cmpQtdCasasAviso(v){
  const dec = String(v ?? "").split(/[.,]/)[1] || "";
  if(dec.length > 3) aviso("app-aviso", "A quantidade é gravada com 3 casas; ajuste o unitário para fechar o total da NF.", "aviso");
}

let _cmpProdSrv = {};
function cmpProdutoEhServico(it){ return !!it && !!it.produto_id && _cmpProdSrv[it.produto_id] === true; }



const _cmpProdCA = {};
async function cmpCaCarregar(ids){
  const falta = [...new Set((ids || []).filter(id => id && !(id in _cmpProdCA)))];
  if(!falta.length) return;
  const { data, error } = await sb.from("produtos").select("id,ca").in("id", falta);
  if(error){ console.warn("CA dos produtos:", error.message); return; }
  falta.forEach(id => { _cmpProdCA[id] = null; });
  (data || []).forEach(p => { _cmpProdCA[p.id] = (p.ca || "").trim() || null; });
}
function cmpCaTxt(it){ return it?.produto_id ? (_cmpProdCA[it.produto_id] || "") : ""; }
function cmpCaHTML(it){ const ca = cmpCaTxt(it); return ca ? `CA ${  uiCodigo(ca)}` : ""; }
let _cmpProdPadrao = {};
function cmpProdPadraoGuardar(p){
  if(!p?.id || (!("tipo_compra_padrao" in p) && !p.categoria)) return;
  _cmpProdPadrao[p.id] = p.tipo_compra_padrao || p.categoria?.tipo_compra_padrao || null;
}
function cmpItemCostumaEstoque(it){ return !!it?.produto_id && _cmpProdPadrao[it.produto_id] === "reposicao" && !cmpProdutoEhServico(it); }
async function cmpConfirmarDiretoDeEstoque(itens){
  const l = (itens || []).filter(cmpItemCostumaEstoque);
  if(!l.length) return true;
  const nomes = l.slice(0, 6).map(it => String(semCodOdoo(it.descricao) || "").slice(0, 60)).join("; ") + (l.length > 6 ? ` e mais ${l.length - 6}` : "");
  return uiConfirmar({ titulo: "Produto de estoque", confirmar: "Lançar como aplicação direta", cancelar: "Voltar",
    texto: `Este produto costuma ir para o estoque. Lançar como aplicação direta na obra? (${nomes})` });
}
function cmpTagServico(p){ return p && p.tipo_item === "servico" ? ' <span class="tag azul" title="Serviço consumido: aplicação direta, sem estoque">serviço</span>' : ""; }
function cmpForn(id){ const f = _cmpFornMap[id]; return f ? f.razao_social : ""; }
function cmpObra(id){ const o = _cmpObraMap[id]; return o ? `${o.codigo} — ${o.nome}` : ((typeof mapaObras === "object" && mapaObras && mapaObras[id]) || ""); }
function cmpEq(id){ const e = _cmpEqMap[id]; return e ? e.codigo + (e.nome ? " · " + e.nome : "") : ""; }
function cmpCentro(id){ const c = _cmpCentroMap[id]; return c ? `${CMP_CENTRO_TIPO[c.tipo] || c.tipo}: ${c.nome}` : ""; }
function cmpTag(st){ const o = CMP_STATUS[st] || {}; return `<span class="tag ${esc(o.cor || "cinza")}">${esc(o.label || st)}</span>`; }

function cmpDestinoTxt(it){
  if(it.destino === "obra") return "Obra: " + (cmpObra(it.obra_id) || "?");
  if(it.destino === "acessorio") return "Acessório " + (cmpAce(it.destino_acessorio_id) || "?");
  if(it.destino === "equipamento") return "TAG " + (cmpEq(it.equipamento_id) || "?");
  if(it.destino === "centro_custo") return cmpCentro(it.centro_custo_id) || "Centro de custo ?";
  if(!it.destino) return "— escolher —";
  return "Almoxarifado" + (it.centro_custo_id && cmpCentro(it.centro_custo_id) ? " · p/ " + _cmpCentroMap[it.centro_custo_id].nome : "");
}
function cmpDestinoValor(it){ return it.destino === "obra" ? "obra:" + (it.obra_id || "") : it.destino === "equipamento" ? "eq:" + (it.equipamento_id || "") : it.destino === "centro_custo" ? "cc:" + (it.centro_custo_id || "") : it.destino === "acessorio" ? "ac:" + (it.destino_acessorio_id || "") : it.destino ? "estoque" : ""; }





const CMP_ACE_FAM = { helice: "Hélice contínua", raiz: "estaca raiz", secante: "Hélice secante", trado: "Trado", comum: "Comum" };
const CMP_ACE_LOCAL = { patio: "Pátio", oficina: "Oficina", equipamento: "TAG", obra: "Obra", em_transito: "Em trânsito", fornecedor: "Fornecedor", desconhecido: "Local desconhecido" };
function cmpAce(id){ const a = _cmpAceMap[id]; return a ? a.marcacao + (a.familia && CMP_ACE_FAM[a.familia] ? " · " + CMP_ACE_FAM[a.familia] : "") : ""; }
function cmpAceOnde(a){
  if(!a) return "";
  const base = CMP_ACE_LOCAL[a.local_tipo] || a.local_tipo || "";
  const ref = a.local_tipo === "equipamento" && a.local_equipamento_id ? cmpEq(a.local_equipamento_id) : a.local_tipo === "obra" && a.local_obra_id ? cmpObra(a.local_obra_id) : "";
  return [base + (ref ? " " + ref : ""), a.local_descricao].filter(Boolean).join(" · ");
}
const CMP_ACE_COLS = "id,marcacao,familia,jogo,local_tipo,local_equipamento_id,local_obra_id,local_descricao";
async function cmpCarregarAces(ids){
  const faltam = [...new Set((ids || []).filter(id => id && !_cmpAceMap[id]))];
  for(let i = 0; i < faltam.length; i += 100){
    const { data } = await sb.from("acessorios").select(CMP_ACE_COLS).in("id", faltam.slice(i, i + 100));
    (data || []).forEach(a => { _cmpAceMap[a.id] = a; });
  }
}
async function cmpBuscarAcessorios(termo){
  const t = String(termo || "").replace(/[%,()"]/g, " ").trim();
  if(t.length < 2) return [];
  const { data, error } = await sb.from("acessorios").select(CMP_ACE_COLS).eq("ativo", true).or(`marcacao.ilike.%${t}%,jogo.ilike.%${t}%`).order("marcacao").limit(40);
  if(error){ console.warn("acessorios:", error.message); return []; }
  (data || []).forEach(a => { _cmpAceMap[a.id] = a; });
  return data || [];
}

function cmpAceOptgroup(sel){
  if(!_cmpS56) return "";
  const id = String(sel || "").startsWith("ac:") ? sel.slice(3) : "";
  return `<optgroup label="Acessório">${id ? `<option value="ac:${esc(id)}" selected>Acessório ${esc(cmpAce(id) || "?")}</option>` : ""}<option value="ac:">Acessório… (buscar)</option></optgroup>`;
}
function cmpEscolherAcessorio(cb){
  if(!$("cmp-ace-modal")){ cb(null); return; }
  _cmpAcePick = cb;
  $("cmp-ace-busca").value = "";
  $("cmp-ace-lista").innerHTML = `<tr><td colspan="4" class="vazio">Digite a marcação ou o jogo (≥ 2 letras).</td></tr>`;
  $("cmp-ace-modal").style.display = "flex";
  $("cmp-ace-busca").focus();
}
function cmpAceFechar(id){
  const cb = _cmpAcePick; _cmpAcePick = null;
  if($("cmp-ace-modal")) $("cmp-ace-modal").style.display = "none";
  if(cb) cb(id || null);
}
async function cmpAceRenderBusca(){
  const termo = ($("cmp-ace-busca")?.value || "").trim();
  const tb = $("cmp-ace-lista"); if(!tb) return;
  if(termo.length < 2){ tb.innerHTML = `<tr><td colspan="4" class="vazio">Digite a marcação ou o jogo (≥ 2 letras).</td></tr>`; return; }
  const res = await cmpBuscarAcessorios(termo);
  if(($("cmp-ace-busca")?.value || "").trim() !== termo) return;
  tb.innerHTML = res.map(a => `<tr class="linha-clicavel" data-id="${esc(a.id)}"><td><strong>${esc(a.marcacao)}</strong></td><td>${esc(CMP_ACE_FAM[a.familia] || a.familia || "—")}</td><td>${esc(a.jogo || "—")}</td><td class="meta">${esc(cmpAceOnde(a) || "—")}</td></tr>`).join("")
    || `<tr><td colspan="4" class="vazio">Nenhum acessório ativo com esse texto.</td></tr>`;
  tb.querySelectorAll("tr[data-id]").forEach(tr => tr.addEventListener("click", () => cmpAceFechar(tr.dataset.id)));
}
function cmpMsgErro(e){ return String(e?.message || e || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""); }



function cmpItemBase(it){ return Math.round(Number(it.quantidade || 0) * Number(it.valor_unitario || 0) * 100) / 100; }
function cmpItemIpi(it){ return Math.round(cmpItemBase(it) * Number(it.ipi_percentual || 0)) / 100; }
function cmpItemTotal(it){ return Math.round((cmpItemBase(it) + cmpItemIpi(it)) * 100) / 100; }
function cmpSomaItens(itens){ return Math.round((itens || []).reduce((s, i) => s + cmpItemBase(i), 0) * 100) / 100; }
function cmpSomaIpi(itens){ return Math.round((itens || []).reduce((s, i) => s + cmpItemIpi(i), 0) * 100) / 100; }
function cmpPct(v){ return v === null || v === undefined || v === "" || !Number(v) ? "" : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%"; }






function cmpTemRateio(it){ return Array.isArray(it._rateio) && it._rateio.length >= 1 && cmpItemTipo(it) !== "reposicao"; }
function cmpPctFracao(f){ return (Math.round(Number(f || 0) * 10000) / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%"; }
function cmpRatLinhaValor(l){ return cmpDestinoValor({ ...l, destino: l.destino || (l.equipamento_id ? "equipamento" : "") }); }
function cmpRatLinhaTxt(l){ return cmpCustoChaveTxt(cmpRatLinhaValor(l)) + (["obra", "centro_custo"].includes(l.destino) && l.equipamento_id ? " · TAG " + (_cmpEqMap[l.equipamento_id]?.codigo || "?") : ""); }

function cmpRatEhMaquinas(it){
  if(!cmpTemRateio(it) || it._segue || !["obra", "centro_custo"].includes(it.destino)) return false;
  const onde = it.destino === "obra" ? it.obra_id : it.centro_custo_id;
  return it._rateio.every(l => l.destino === it.destino && l.equipamento_id && (it.destino === "obra" ? l.obra_id : l.centro_custo_id) === onde);
}
function cmpMaquinasTxt(lins){ return (lins || []).map(l => `${_cmpEqMap[l.equipamento_id]?.codigo || "?"} ${cmpPctFracao(l.fracao)}`).join(" · "); }
function cmpOndeTxt(it){ return it.destino === "obra" ? (_cmpObraMap[it.obra_id] ? "Obra " + cmpObraCurta(it.obra_id) : cmpObraCurta(it.obra_id)) : (cmpCentroCurto(it.centro_custo_id) || "Setor ?"); }
function cmpRateioTxt(it){
  if(cmpRatEhMaquinas(it)) return cmpOndeTxt(it) + " · " + cmpMaquinasTxt(it._rateio);
  return cmpTemRateio(it) ? it._rateio.map(r => `${cmpRatLinhaTxt(r)} ${cmpPctFracao(r.fracao)}`).join(" · ") : "";
}

function cmpNatPedeMaquina(id){
  const n = id && _cmpNatMap[id]; if(!n) return false;
  return /hotel|alimentacao|combustivel equipamento|manutencao equipamento/.test(cmpNorm(n.nome));
}
function cmpDestinoRateioHTML(it){
  if(cmpRatEhMaquinas(it)) return `<div class="meta" title="${esc(cmpRateioTxt(it))}">Máquinas: ${esc(cmpMaquinasTxt(it._rateio))}</div>`;
  if(cmpTemRateio(it)) return `<div class="meta" title="${esc(cmpRateioTxt(it))}">${it._segue ? "Segue o pedido" : `Rateado em ${esc(it._rateio.length)} ${it._rateio.length === 1 ? "destino" : "destinos"}`}</div>`;
  if(_cmpRatPed.length && cmpItemTipo(it) !== "reposicao") return `<div class="meta txt-aviso" title="Natureza só máquina: a peça fica na TAG e não segue o rateio do pedido entre obras.">fora do rateio do pedido</div>`;
  if(it.destino === "obra" && cmpNatPedeMaquina(it.natureza_id)) return `<div class="meta txt-aviso" title="Hotel, alimentação, combustível e manutenção de equipamento numa obra costumam ser de uma ou mais máquinas: use Máquinas para dividir. Por enquanto é só aviso.">sem máquina</div>`;
  return "";
}

function cmpNatSoMaquina(id){ return !!(id && _cmpNatMap[id] && _cmpNatMap[id].so_maquina); }
function cmpRatLinhaViola(l, natItem){ const v = cmpRatLinhaValor(l); return cmpNatSoMaquina(l.natureza_id || natItem) && !!v && !/^(eq|ac):/.test(v); }
const CMP_SO_MAQUINA_TXT = "Natureza só máquina (peça e manutenção): o custo vai só para TAG ou acessório, nunca para obra ou setor.";




function cmpApropriacaoLinhas(itens){
  const cent = (v) => Math.round(Number(v || 0) * 100);
  const linhas = [], porDestino = new Map(); let totalC = 0;
  (itens || []).forEach((it, idx) => {
    const valorC = cent(cmpItemTotal(it)); totalC += valorC;
    const rateado = cmpTemRateio(it);
    const txt = cmpDestinoTxt(it);
    const partes = rateado ? it._rateio.map(r => ({ destino: cmpRatLinhaTxt(r), fracao: Number(r.fracao || 0) }))
                           : [{ destino: !it.destino || txt === "— escolher —" ? "Sem destino" : txt, fracao: 1 }];
    let usadoC = 0;
    partes.forEach((p, k) => {
      const vC = k === partes.length - 1 ? valorC - usadoC : Math.round(valorC * p.fracao); usadoC += vC;
      linhas.push({ item: idx + 1, descricao: String(it.descricao || "").trim() || "(sem descrição)", tipo: cmpItemTipo(it), destino: p.destino, fracao: p.fracao, valor: vC / 100, rateio: rateado });
      const d = porDestino.get(p.destino) || { destino: p.destino, valorC: 0, itens: new Set() };
      d.valorC += vC; d.itens.add(idx); porDestino.set(p.destino, d);
    });
  });
  const resumo = [...porDestino.values()].map(d => ({ destino: d.destino, valor: d.valorC / 100, pct: totalC ? d.valorC / totalC : 0, itens: d.itens.size }))
    .sort((a, b) => b.valor - a.valor || a.destino.localeCompare(b.destino, "pt-BR"));
  return { linhas, resumo, total: totalC / 100 };
}
function cmpApropriacaoHTML(a){
  const porItem = `<table class="itens-tabela"><thead><tr><th style="width:36px;">#</th><th>Item</th><th>Tipo</th><th>Custo em</th><th class="num">%</th><th class="num">Valor</th></tr></thead>
    <tbody>${a.linhas.map((l, k) => { const primeira = !k || a.linhas[k - 1].item !== l.item;
      return `<tr><td>${primeira ? esc(l.item) : ""}</td><td>${primeira ? esc(l.descricao) + (l.rateio ? ' <span class="tag cinza">rateio</span>' : "") : ""}</td><td>${primeira ? esc(CMP_TIPO_CURTO[l.tipo] || l.tipo) : ""}</td>
      <td>${esc(l.destino)}</td><td class="num">${esc(cmpPctFracao(l.fracao))}</td><td class="num">${esc(brl(l.valor))}</td></tr>`; }).join("")}</tbody></table>`;
  const porDestino = `<table class="itens-tabela"><thead><tr><th>Custo em</th><th class="num">Itens</th><th class="num">% do pedido</th><th class="num">Valor</th></tr></thead>
    <tbody>${a.resumo.map(d => `<tr><td>${esc(d.destino)}</td><td class="num">${esc(d.itens)}</td><td class="num">${esc(cmpPctFracao(d.pct))}</td><td class="num">${esc(brl(d.valor))}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td colspan="3" style="text-align:right;font-weight:700;">Total dos itens (com IPI)</td><td class="num" style="font-weight:700;">${esc(brl(a.total))}</td></tr></tfoot></table>`;
  const corpo = `<div class="cmp-aprop-grade">
    <div><div class="rotulo-caps">Por item</div><div class="tabela-rola">${  porItem}</div></div>
    <div><div class="rotulo-caps">Por destino</div><div class="tabela-rola">${  porDestino}</div></div>
  </div><p class="meta">Frete e desconto do pedido não entram nesta conta. O rateio entre obras e destinos é definido em "Vários destinos", no Cabeçalho, ou no botão ⚖ do item.</p>`;
  return uiSecao("nota", "Apropriação do custo", corpo, `${a.resumo.length} ${a.resumo.length === 1 ? "destino" : "destinos"} · ${a.linhas.length} ${a.linhas.length === 1 ? "parcela" : "parcelas"}`);
}
function cmpRenderApropriacao(){
  const box = $("cmp-aprop"); if(!box) return;
  if(!_cmpItens.length){ box.style.display = "none"; box.innerHTML = ""; return; }
  box.innerHTML = cmpApropriacaoHTML(cmpApropriacaoLinhas(_cmpItens));
  box.style.display = "";
}
function cmpOrdenarRateio(lista){ return lista.sort((a, b) => (cmpEq(a.equipamento_id) || "").localeCompare(cmpEq(b.equipamento_id) || "", "pt-BR")); }

function cmpItemTipo(it){ return it._tipo || it.tipo_compra || (it.destino === "estoque" ? "reposicao" : "aplicacao_direta"); }
function cmpTipoTag(t){ return `<span class="tag ${esc(CMP_TIPO_COR[t] || "cinza")}">${esc(CMP_TIPO_LBL[t] || t)}</span>`; }

function cmpTipoResumo(itens){
  if(!itens || !itens.length) return "";
  const r = itens.filter(i => cmpItemTipo(i) === "reposicao").length, a = itens.length - r;
  return [r ? `${r} reposição` : "", a ? `${a} aplicação direta` : ""].filter(Boolean).join(" · ");
}

function cmpTipoPedido(p){
  if(!p.itens || !p.itens.length) return "";
  return [...new Set(p.itens.map(cmpItemTipo))].sort((a, b) => (a === "reposicao" ? -1 : 1) - (b === "reposicao" ? -1 : 1)).map(t => CMP_TIPO_CURTO[t]).join(" + ");
}





function cmpCentroCurto(id){ const c = _cmpCentroMap[id]; return c ? [c.codigo, c.nome].filter(Boolean).join(" ") : ""; }

function cmpCustoChave(it){
  if(it.destino === "estoque") return "estoque";
  if(!it.destino || cmpDestinoIncompleto(it)) return "";
  return cmpDestinoValor(it);
}
function cmpCustoChaveTxt(k){
  if(k === "estoque") return "Estoque, na saída";
  if(k.startsWith("obra:")) return cmpObra(k.slice(5)) || "Obra ?";
  if(k.startsWith("eq:")) return "TAG " + (cmpEq(k.slice(3)) || "?");
  if(k.startsWith("cc:")) return cmpCentroCurto(k.slice(3)) || "Centro de custo ?";
  if(k.startsWith("ac:")) return "Acessório " + (cmpAce(k.slice(3)) || "?");
  return k;
}

function cmpCustoDosItens(itens){
  if(!itens || !itens.length) return null;
  const chaves = new Set(); let falta = false;
  itens.forEach(it => {
    const k = cmpCustoChave(it);
    if(!k){ falta = true; return; }
    if(cmpTemRateio(it)) it._rateio.forEach(r => chaves.add(cmpRatLinhaValor(r))); else chaves.add(k);
  });
  const lst = [...chaves];
  if(falta) return { k: "falta", chaves: lst };
  return lst.length === 1 ? { k: "um", chave: lst[0], chaves: lst } : { k: "varios", chaves: lst };
}
function cmpDestinoPedidoChave(k){
  const tipo = k.startsWith("obra:") ? "obra" : k.startsWith("eq:") ? "tag" : k.startsWith("cc:") ? "centro" : "acessorio";
  return { k: tipo, id: k.slice(k.indexOf(":") + 1), txt: cmpCustoChaveTxt(k) };
}



function cmpDestinoPedido(p){
  const r = cmpCustoDosItens(p.itens);
  if(r && r.k === "um") return r.chave === "estoque" ? { k: "estoque", txt: "Estoque" } : cmpDestinoPedidoChave(r.chave);
  if(r && r.k === "varios") return { k: "varios", txt: `Vários destinos (${r.chaves.length})`, title: r.chaves.map(cmpCustoChaveTxt).join(" · ") };
  if(r && r.k === "falta") return { k: "falta", txt: "Falta definir" };
  if(p.tipo_compra === "reposicao") return { k: "estoque", txt: "Estoque" };
  if(p.equipamento_id) return cmpDestinoPedidoChave("eq:" + p.equipamento_id);
  if(p.destino_centro_custo_id) return cmpDestinoPedidoChave("cc:" + p.destino_centro_custo_id);
  if(p.obra_id) return cmpDestinoPedidoChave("obra:" + p.obra_id);
  if(p.tipo_compra === "aplicacao_direta") return { k: "varios", txt: "Vários destinos" };
  return p.itens && !p.itens.length ? { k: "falta", txt: "—" } : { k: "estoque", txt: "Estoque" };
}
function cmpDestinoPedidoTxt(p){ return cmpDestinoPedido(p).txt; }
const CMP_DEST_ICONE = { obra: "🏗️", tag: "🚜", centro: "🏢", acessorio: "🔩", estoque: "📦", varios: "🔀", falta: "⚠" };
function cmpTipoCab(){ return $("cmp-tipo")?.value || ""; }

function cmpCustoPedidoAberto(){
  const r = cmpCustoDosItens(_cmpItens), tipo = cmpTipoCab(), dv = $("cmp-dest-custo")?.value || "";
  if(r && r.k === "falta") return { txt: "Falta definir", title: "Há item de aplicação direta sem obra, TAG, setor ou acessório." };
  if(r && r.k === "um") return { txt: cmpCustoChaveTxt(r.chave) };
  if(r) return { txt: `Vários destinos (${r.chaves.length})`, title: r.chaves.map(cmpCustoChaveTxt).join(" · ") };
  if(tipo === "reposicao") return { txt: "Estoque, na saída" };
  if(tipo === "aplicacao_direta") return dv === "varios" ? { txt: "Vários destinos" } : dv ? { txt: cmpCustoChaveTxt(dv) } : { txt: "Falta definir" };
  return { txt: "—" };
}

function cmpTipoInicial(p, itens){
  if(p.tipo_compra) return p.tipo_compra;
  if(!itens.length) return "";
  return itens.every(i => cmpItemTipo(i) === "reposicao") ? "reposicao" : "aplicacao_direta";
}

function cmpDestCabDosItens(){
  const ks = new Set(_cmpItens.filter(i => cmpItemTipo(i) === "aplicacao_direta").map(cmpCustoChave).filter(Boolean));
  if(!ks.size) return null;
  const k = [...ks][0];
  return ks.size === 1 && /^(obra|eq|cc):/.test(k) ? k : "varios";
}
function cmpDestCabDoPedido(p, tipo){
  if(tipo !== "aplicacao_direta") return "";
  return p.equipamento_id ? "eq:" + p.equipamento_id : p.destino_centro_custo_id ? "cc:" + p.destino_centro_custo_id : p.obra_id ? "obra:" + p.obra_id : "";
}

function cmpDestCabDefinir(v){
  const sel = $("cmp-dest-custo"); if(!sel) return;
  sel.innerHTML = cmpDestinoDiretoOptions(v, true); sel.value = v;
  if(cmpEditavel()){
    const eqAntes = $("cmp-equip").value;
    $("cmp-equip").value = v.startsWith("eq:") ? v.slice(3) : "";
    if(v.startsWith("obra:")) $("cmp-obra").value = v.slice(5);
    if(_cmpRatPadrao.length && _cmpRatPadraoOnde !== v){ _cmpRatPadrao = []; _cmpRatPadraoFr = null; _cmpRatPadraoOnde = ""; cmpRatPadraoTxt(); }
    if($("cmp-equip").value !== eqAntes) cmpKmAtualizar();
  }
  cmpCabVisibilidade();
}

function cmpDestCabSincronizar(){
  const sel = $("cmp-dest-custo"); if(!sel || !cmpEditavel() || cmpTipoCab() !== "aplicacao_direta") return;
  const v = cmpDestCabDosItens();
  if(v === null || v === sel.value || (sel.value === "varios" && v !== "varios")) return;
  cmpDestCabDefinir(v);
}

async function cmpDestCabMudou(){
  const v = $("cmp-dest-custo").value;

  if(v === "varios" && cmpEditavel()){ cmpDestCabDefinir("varios"); cmpRdAbrir("pedido"); return; }
  if(_cmpRatPed.length){
    if(!await uiConfirmar({ titulo: "Tirar o rateio", texto: "O pedido está rateado entre obras e destinos. Tirar o rateio do pedido? Os itens que seguiam o rateio ficam com o destino escolhido agora.", confirmar: "Tirar o rateio", perigo: true })){ cmpDestCabDefinir("varios"); return; }
    cmpRatPedAplicar([]);
  }
  const ad = _cmpItens.filter(i => cmpItemTipo(i) === "aplicacao_direta");
  let alvo = ad.filter(i => !i.destino);
  if(v && v !== "varios"){
    const outros = ad.filter(i => i.destino && cmpCustoChave(i) !== v);
    if(outros.length && await uiConfirmar({ titulo: "Destino dos itens", texto: `Levar também ${outros.length} item(ns) de aplicação direta que já têm destino para ${cmpCustoChaveTxt(v)}? "Só os sem destino" preenche só os itens sem destino e os novos.`, confirmar: "Levar todos", cancelar: "Só os sem destino" })) alvo = alvo.concat(outros);
  }
  cmpDestCabDefinir(v);
  if(v && v !== "varios"){
    alvo.forEach(it => {
      const tinha = cmpTemRateio(it), d = cmpDestinoDiretoPadrao();
      Object.assign(it, d);
      if(d._rateio) it._rateio = d._rateio.map(r => ({ ...r })); else if(tinha){ it._rateio = null; it._rateioDirty = true; }
      it._segue = !!d._segue;
      if(it.destino !== "equipamento") it.horimetro = null;
      cmpNatFrotaSugerir(it);
      cmpAplicarMetodoPadrao(it);
    });
  }
  renderItensPedido(); cmpPeriodoAvisoPedidoD();
}

function cmpCabVisibilidade(){
  const tipo = cmpTipoCab(), repo = tipo === "reposicao", ad = tipo === "aplicacao_direta", ed = cmpEditavel();
  const dv = $("cmp-dest-custo")?.value || "", destObra = dv.startsWith("obra:");
  const mostra = (id, on) => { const el = $(id); if(el) el.style.display = on ? "" : "none"; };
  mostra("cmp-dest-campo", ad);
  const loc = $("cmp-local");
  if(repo && loc.value !== "base") loc.value = "base";
  loc.disabled = !ed || repo;
  loc.title = repo ? "Reposição de estoque entra pela Base Itabira." : "";
  const entregaObra = loc.value === "obra";

  const obrasRat = ad ? cmpRatPedObras() : [];
  mostra("cmp-obra-campo", !repo && !destObra && (obrasRat.length > 0 || entregaObra || (ad && (dv.startsWith("eq:") || !!$("cmp-obra").value))));
  if($("cmp-obra-rot")) $("cmp-obra-rot").textContent = obrasRat.length ? "Obras da entrega" : entregaObra ? "Obra da entrega" : "Obra (referência, não entra no custo)";
  mostra("cmp-obra", !obrasRat.length);
  const chips = $("cmp-obras-rateio");
  if(chips){
    chips.style.display = obrasRat.length ? "" : "none";
    chips.innerHTML = obrasRat.map(o => `<span class="tag azul" title="${esc(cmpObra(o.obra_id) || "")}">${esc(cmpObraCurta(o.obra_id))} · ${esc(cmpPctFracao(o.fracao))}</span>`).join(" ");
  }
  mostra("btn-cmp-rat-padrao", ed && (dv.startsWith("eq:") || destObra));
  mostra("btn-cmp-ratped", ed && ad && dv === "varios");
  const rtxt = $("cmp-ratped-txt");
  if(rtxt){ rtxt.style.display = ad && _cmpRatPed.length ? "" : "none"; rtxt.textContent = _cmpRatPed.length ? "Rateio do pedido: " + _cmpRatPed.map(l => `${cmpRatLinhaTxt(l)} ${cmpPctFracao(l.fracao)}`).join(" · ") : ""; }
  const dica = $("cmp-tipo-dica");
  if(dica) dica.textContent = repo ? "Entra no almoxarifado pela Base; o custo aparece na saída do estoque." : ad ? "O custo cai no destino de cada item, no recebimento." : "Escolha antes de lançar os itens.";
  cmpItensAddEstado();
}

function cmpItensAddEstado(){
  const sem = cmpEditavel() && !cmpTipoCab();
  ["cmp-busca-prod", "btn-cmp-prod-novo", "btn-cmp-srv-novo"].forEach(id => { const el = $(id); if(el) el.disabled = sem; });
  const b = $("cmp-busca-prod"); if(b) b.title = sem ? "Escolha o tipo de compra no Cabeçalho antes de adicionar itens." : "";
  const m = $("cmp-itens-sem-tipo"); if(m) m.style.display = sem ? "" : "none";
}

async function cmpTipoCabMudou(){
  const sel = $("cmp-tipo"), novo = sel.value, ant = sel.dataset.prev || "";
  if(novo === ant) return;
  if(!novo && _cmpItens.length){ aviso("app-aviso", "O pedido já tem itens: escolha reposição de estoque ou aplicação direta.", "erro"); sel.value = ant; return; }
  const muda = [], ficam = [];
  _cmpItens.forEach(it => {
    if(cmpItemTipo(it) === novo) return;
    if(novo === "reposicao" && (!it.produto_id || cmpProdutoEhServico(it))) ficam.push(it); else muda.push(it);
  });
  if(muda.length || ficam.length){
    const lista = l => l.slice(0, 12).map(it => String(semCodOdoo(it.descricao) || "").slice(0, 70)).join("; ") + (l.length > 12 ? `; … e mais ${l.length - 12}` : "") + ".";
    const destino = novo === "reposicao" ? "destino almoxarifado; o custo aparece na saída do estoque"
      : ($("cmp-dest-custo").value && $("cmp-dest-custo").value !== "varios" ? "destino " + cmpCustoChaveTxt($("cmp-dest-custo").value) : "o destino de cada um fica para escolher");
    const msg = `Trocar o tipo do pedido para ${CMP_TIPO_LBL[novo]}?`
      + (muda.length ? ` ${muda.length} item(ns) passam a ${CMP_TIPO_CURTO[novo]} (${destino}): ${lista(muda)}` : "")
      + (ficam.length ? ` ${ficam.length} item(ns) continuam aplicação direta, como exceção (serviço ou item sem produto do catálogo não entra no estoque): ${lista(ficam)}` : "");
    if(!await uiConfirmar({ titulo: "Trocar tipo do pedido", texto: msg, confirmar: "Trocar tipo" })){ sel.value = ant; return; }
  }
  if(novo === "aplicacao_direta" && !(await cmpConfirmarDiretoDeEstoque(muda))){ sel.value = ant; return; }
  sel.dataset.prev = novo;
  if(novo === "reposicao") cmpDestCabDefinir("");
  muda.forEach(it => cmpAplicarTipoItem(it, novo));
  cmpCabVisibilidade();
  renderItensPedido();
  if(novo === "aplicacao_direta") muda.forEach(cmpAplicarMetodoPadrao);
}
const CMP_SEM_DESTINO = { destino: null, obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null };
function cmpDestinoDiretoDoValor(v){ return v ? cmpDestinoDoValor(v) : { ...CMP_SEM_DESTINO }; }

function cmpNatRotulo(n){ return n ? (n.codigo ? n.codigo + " · " : "") + n.nome : ""; }
function cmpNatTxt(it){ return cmpNatRotulo(_cmpNatMap[it.natureza_id]) || it.natureza || ""; }
function cmpNatOptions(sel){


  const lst = _cmpNaturezas.filter(n => n.ativo || n.id === sel)
    .sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR", { sensitivity: "base" }));
  return `<option value="">— natureza —</option>` + lst.map(n => `<option value="${esc(n.id)}"${n.id === sel ? " selected" : ""}>${esc(cmpNatRotulo(n))}${n.ativo ? "" : " (inativa)"}</option>`).join("");
}


function cmpNatPadrao(tipo, catCusto){
  const ativos = _cmpNaturezas.filter(n => n.ativo);
  const porTipo = ativos.filter(n => n.tipo_compra_padrao === tipo);
  if(porTipo.length === 1) return porTipo[0].id;
  if(tipo === "aplicacao_direta" && catCusto){
    const porCat = ativos.filter(n => n.categoria_custo === catCusto && n.tipo_compra_padrao !== "reposicao");
    if(porCat.length === 1) return porCat[0].id;
  }
  return null;
}
function cmpMetodoOptions(sel){ return `<option value="">— método —</option>` + Object.entries(CMP_METODO_LBL).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join(""); }

async function cmpMetodoDaObra(obraId){
  if(!obraId) return null;
  if(Object.prototype.hasOwnProperty.call(_cmpObraMetodo, obraId)) return _cmpObraMetodo[obraId];
  const { data, error } = await sb.rpc("fn_obras_tipos_servico", { p_obra_ids: [obraId] });
  const tipos = (!error && Array.isArray(data) && data[0] && Array.isArray(data[0].tipos)) ? data[0].tipos : [];
  _cmpObraMetodo[obraId] = tipos.length === 1 ? (CMP_METODO_POR_SERVICO[tipos[0]] || null) : null;
  return _cmpObraMetodo[obraId];
}

async function cmpAplicarMetodoPadrao(it){
  if(!it || it._metAuto === false) return;
  const m = it.destino === "obra" ? await cmpMetodoDaObra(it.obra_id) : null;
  if(it._metAuto === false || (it.metodo || null) === m) return;
  it.metodo = m; it._metAuto = true;
  if(_cmpItens.includes(it)) renderItensPedido();
}
function cmpDestinoDoValor(v){
  if(v.startsWith("obra:")) return { destino: "obra", obra_id: v.slice(5) || null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null };
  if(v.startsWith("eq:")) return { destino: "equipamento", obra_id: null, equipamento_id: v.slice(3) || null, centro_custo_id: null, destino_acessorio_id: null };
  if(v.startsWith("cc:")) return { destino: "centro_custo", obra_id: null, equipamento_id: null, centro_custo_id: v.slice(3) || null, destino_acessorio_id: null };
  if(v.startsWith("ac:")) return { destino: "acessorio", obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: v.slice(3) || null };
  return { destino: "estoque", obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null };
}

function cmpDestinoIncompleto(it){
  return it.destino === "obra" && !it.obra_id || it.destino === "equipamento" && !it.equipamento_id || it.destino === "centro_custo" && !it.centro_custo_id || it.destino === "acessorio" && !it.destino_acessorio_id;
}
function cmpCentroOptions(ph, soAtivos){
  const lst = _cmpCentros.filter(c => !soAtivos || c.ativo);
  const grupo = t => lst.filter(c => c.tipo === t).map(c => `<option value="${esc(c.id)}">${esc(c.nome)}${c.ativo ? "" : " (inativo)"}</option>`).join("");
  return `<option value="">${esc(ph)}</option><optgroup label="Setores">${grupo("setor")}</optgroup><optgroup label="Obras internas">${grupo("obra_interna")}</optgroup>`;
}



function cmpObraOptgroups(sel, val, rot, rotuloAbertas){
  const op = (o, conc) => `<option value="${esc(val(o))}"${sel === val(o) ? " selected" : ""}>${esc(rot(o))}${conc ? " · concluída" : ""}</option>`;
  return `<optgroup label="${esc(rotuloAbertas || "Obras")}">${_cmpObras.map(o => op(o, false)).join("")}</optgroup>`
    + (_cmpObrasConcluidas.length ? `<optgroup label="Concluídas">${_cmpObrasConcluidas.map(o => op(o, true)).join("")}</optgroup>` : "");
}
function cmpDestinoOptions(sel, semAcessorio){
  const obras = cmpObraOptgroups(sel, o => "obra:" + o.id, o => "Obra: " + obraRotulo(o), "Aplicação direta na obra");
  const eqs = _cmpEquips.map(e => `<option value="eq:${esc(e.id)}"${sel === "eq:" + e.id ? " selected" : ""}>TAG ${esc(e.codigo)} — ${esc(e.nome || "")}</option>`).join("");
  const centros = _cmpCentros.filter(c => c.ativo || sel === "cc:" + c.id).map(c => `<option value="cc:${esc(c.id)}"${sel === "cc:" + c.id ? " selected" : ""}>${esc(CMP_CENTRO_TIPO[c.tipo] || "")}: ${esc(c.nome)}</option>`).join("");
  return `<option value="estoque"${sel === "estoque" ? " selected" : ""}>Reposição de estoque (almoxarifado)</option>${  obras}<optgroup label="Aplicação direta na TAG">${eqs}</optgroup><optgroup label="Aplicação direta no setor / obra interna">${centros}</optgroup>${semAcessorio ? "" : cmpAceOptgroup(sel)}${  cmpEqBaixaOptgroup(sel, "eq:", "TAG ")}`;
}



function cmpEqBaixaTxt(e){
  if(!e || e.ativo !== false) return "";
  const vendida = ["vendido", "vendido_reserva", "liberado_retirada"].includes(e.status);
  return (vendida ? "vendida" : "baixada") + (e.baixa_em ? " em " + dataBR(e.baixa_em) : "");
}
function cmpEqBaixaOptgroup(sel, pre, rot){
  if(!_cmpEquipsBaixa.length) return "";
  const p = pre || "";
  return `<optgroup label="Vendidas ou baixadas">${_cmpEquipsBaixa.map(e => `<option value="${esc(p + e.id)}"${sel === p + e.id ? " selected" : ""}>${esc(rot || "")}${esc(e.codigo)} — ${esc(e.nome || "")} (${esc(cmpEqBaixaTxt(e))})</option>`).join("")}</optgroup>`;
}



function cmpTagVendidaDoSelect(s){
  const v = String(s.value || "");
  const e = v.startsWith("eq:") ? _cmpEqMap[v.slice(3)] : s.id === "cmp-av-equip" ? _cmpEqMap[v] : null;
  return e && e.ativo === false ? e : null;
}
function cmpTagVendidaDataRef(s){
  const v = id => $(id)?.value || "";
  if(s.closest("#cmp-rec-modal")) return v("cmp-rec-emissao") || v("cmp-rec-data") || hojeISO();
  if(s.closest("#cmp-srv-modal")) return v("cmp-srv-data") || hojeISO();
  if(s.closest("#cmp-av-modal")) return v("cmp-av-data") || hojeISO();
  return v("cmp-data") || _cmpAtual?.data_pedido || hojeISO();
}
let _cmpTagVendidaLigado = false;
function cmpTagVendidaLigar(){
  if(_cmpTagVendidaLigado) return;
  _cmpTagVendidaLigado = true;
  const antes = new WeakMap();
  const selDe = el => el?.tagName === "SELECT" ? el : el?.classList?.contains("cmp-tag-busca") ? el.closest(".cmp-tag-campo")?.previousElementSibling : null;
  document.addEventListener("focusin", ev => { const s = selDe(ev.target); if(s?.tagName === "SELECT") antes.set(s, s.value); }, true);
  document.addEventListener("change", ev => {
    const s = ev.target;
    if(s?.tagName !== "SELECT" || s._cmpVendOk) return;
    const e = cmpTagVendidaDoSelect(s);
    if(!e || !e.baixa_em || cmpTagVendidaDataRef(s) <= e.baixa_em) return;
    ev.stopImmediatePropagation();
    const ant = antes.has(s) ? antes.get(s) : ([...s.options].find(o => o.defaultSelected)?.value ?? "");
    const venda = cmpEqBaixaTxt(e).startsWith("vendida");
    uiConfirmar({ titulo: "TAG " + (venda ? "vendida" : "baixada"), confirmar: "Usar esta TAG", cancelar: "Escolher outra",
      texto: `Máquina ${e.codigo} ${cmpEqBaixaTxt(e)}; confirme que o custo é de antes da ${venda ? "venda" : "baixa"}.` }).then(ok => {
      if(!ok){ s.value = ant; return; }
      antes.set(s, s.value);
      s._cmpVendOk = true;
      try { s.dispatchEvent(new Event("change", { bubbles: true })); } finally { s._cmpVendOk = false; }
    });
  }, true);
}


function cmpDestinoDiretoOptions(sel, cab){
  const obras = cmpObraOptgroups(sel, o => "obra:" + o.id, o => obraRotulo(o), "Obra");
  const eqs = _cmpEquips.map(e => `<option value="eq:${esc(e.id)}"${sel === "eq:" + e.id ? " selected" : ""}>TAG ${esc(e.codigo)} — ${esc(e.nome || "")}</option>`).join("");
  const centros = _cmpCentros.filter(c => c.ativo || sel === "cc:" + c.id).map(c => `<option value="cc:${esc(c.id)}"${sel === "cc:" + c.id ? " selected" : ""}>${esc(CMP_CENTRO_TIPO[c.tipo] || "")}: ${esc([c.codigo, c.nome].filter(Boolean).join(" "))}</option>`).join("");
  if(cab) return `<option value=""${sel ? "" : " selected"}>— obra, TAG ou setor —</option><option value="varios"${sel === "varios" ? " selected" : ""}>Vários destinos (ratear)</option>${  obras}<optgroup label="TAG">${eqs}</optgroup><optgroup label="Setor / obra interna">${centros}</optgroup>${  cmpEqBaixaOptgroup(sel, "eq:", "TAG ")}`;
  return `<option value=""${sel ? "" : " selected"}>— obra, TAG, centro ou acessório —</option>${  obras}<optgroup label="TAG">${eqs}</optgroup><optgroup label="Setor / obra interna">${centros}</optgroup>${cmpAceOptgroup(sel)}${  cmpEqBaixaOptgroup(sel, "eq:", "TAG ")}`;
}
function cmpCatOptions(sel){ return Object.entries(CMP_CAT_LBL).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join(""); }




function cmpUnidadeOptions(atual){
  const lista = typeof UNIDADES !== "undefined" ? UNIDADES : ["un"];
  const cur = String(atual || "un").trim();
  return lista.map(u => `<option value="${esc(u)}"${u === cur ? " selected" : ""}>${esc(u)}</option>`).join("")
    + (cur && !lista.includes(cur) ? `<option value="${esc(cur)}" selected>${esc(cur)} (antiga)</option>` : "")
    + `<option value="__outra">— outra unidade (pedir cadastro) —</option>`;
}
function cmpUnidadeCelula(it, ed){
  const un = it.unidade || "un", padrao = it.produto_id ? (_cmpProdUn[it.produto_id] || null) : null;
  const difere = padrao && padrao !== un;
  const marca = difere ? ` <span class="meta" title="Cadastro do produto: ${esc(padrao)}">≠</span>` : "";
  if(!ed) return esc(un) + marca;
  return `<select class="cmp-it" data-f="unidade" style="width:74px;"${padrao ? ` title="Cadastro do produto: ${esc(padrao)}"` : ""}>${cmpUnidadeOptions(un)}</select>${marca}`;
}
function cmpPedirUnidadeNova(it){
  const rotulo = String(it.descricao || "item do pedido").trim().slice(0, 80);
  if(typeof abrirNovoChamado !== "function"){ aviso("app-aviso", "Abra um chamado em Chamados pedindo a unidade nova.", "aviso"); return; }
  abrirNovoChamado({ modulo: "compras", modulo_label: "Compras", registro_tipo: "unidade de medida", registro_label: rotulo });
  const t = $("chamn-titulo"), d = $("chamn-descricao");
  if(t) t.value = `Unidade de medida nova para: ${rotulo}`;
  if(d) d.value = `Unidade pedida: (escreva aqui, ex.: "ton", "m³")\nItem: ${rotulo}${_cmpAtual?.numero ? ` · pedido ${_cmpAtual.numero}` : ""}.\n\nDica: a unidade entra no catálogo por migration (enum unidade_medida) e na lista do app; até lá a linha fica com a unidade anterior.`;
}

function cmpAlcadaTxt(){ return _cmpAlcada === null ? "sem limite" : _cmpAlcada < 0 ? "sem alçada de aprovação" : _cmpAlcada === 0 ? "sem alçada: todo pedido seu vai para aprovação de outra pessoa" : "até " + brl(_cmpAlcada); }

const CMP_CAT_SERVICO = ["servico_terceiro", "locacao", "frete"];
const CMP_REC_TIPO = { servico: ["serviço", "azul"], compra_direta: ["compra direta", "verde"] };
function cmpItemServico(it){ return CMP_CAT_SERVICO.includes(it.categoria_custo); }
function cmpSrvAtraso(p){ const r = _cmpParaReceber[p.id]; return !!r && r.tem_servico && !r.tem_evidencia && Number(r.dias_desde_envio || 0) > 7; }




async function cmpTravaProdutoPendente(itens){
  const ids = [...new Set((itens || []).map(i => i.produto_id).filter(Boolean))];
  if(!ids.length) return false;
  const { data, error } = await sb.from("produtos").select("id,codigo,nome,tipo_item").in("id", ids).eq("aprovacao", "pendente");
  if(error || !data) return false;
  const pend = data.filter(p => (p.tipo_item || "produto") !== "servico");
  if(!pend.length) return false;
  const varios = pend.length > 1;
  const txt = `Recebimento travado: ${varios ? "os produtos" : "o produto"} ${pend.map(p => `${p.codigo || "?"} — ${p.nome || ""}`).join(", ")} `
    + `${varios ? "aguardam" : "aguarda"} aprovação do almoxarifado. Aprovam: almoxarifado, auxiliar de almoxarifado, logística ou diretoria, `
    + "em Produtos › Aguardando aprovação. Depois de Aprovar (ou Já existe), receba de novo.";
  if(typeof prodPodeAprovar === "function" && prodPodeAprovar() && typeof abrirProduto === "function"){
    const r = await uiModal({ titulo: "Produto aguardando aprovação", texto: txt + " Você pode aprovar agora.", largura: "p",
      acoes: [{ id: "fechar", texto: "Fechar" }, { id: "abrir", texto: varios ? "Abrir o primeiro produto" : "Abrir o produto", primaria: true }] });
    if(r === "abrir" && irParaSecao("produtos")) abrirProduto(pend[0].id);
  } else aviso("app-aviso", txt, "erro");
  return true;
}

function cmpMsgRecebimento(e){ return e && e.hint === "produto_pendente" ? e.message : String(e?.message || e || "").replace(/^.*?: /, ""); }
const CMP_ANEXO_MIME = { pdf:"application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic",
  xml: "application/xml", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", txt: "text/plain" };
async function cmpEnviarAnexos(recId, files){
  const out = [];
  for(const f of files){
    const ext = (f.name.split(".").pop() || "").toLowerCase(), mime = CMP_ANEXO_MIME[ext];
    if(!mime){ await cmpRemoverAnexos(out); throw new Error(`"${f.name}": tipo não aceito. Use PDF, foto (JPG, PNG, WEBP, HEIC), Word ou Excel.`); }
    if(f.size > 20 * 1024 * 1024){ await cmpRemoverAnexos(out); throw new Error(`"${f.name}" passa de 20 MB.`); }
    const nome = f.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.\-]+/g, "_").slice(-80);
    const caminho = `${recId}/${Date.now()}_${out.length}_${nome}`;

    const corpo = f.type === mime ? f : new Blob([f], { type: mime });
    const { error } = await sb.storage.from("compras-evidencias").upload(caminho, corpo, { cacheControl: "3600", contentType: mime, upsert: false });
    if(error){ await cmpRemoverAnexos(out); throw new Error(`Falha ao enviar "${f.name}": ${error.message}`); }
    out.push({ nome: f.name, storage_path: caminho, mime_type: mime, tamanho: f.size });
  }
  return out;
}
async function cmpRemoverAnexos(lista){ if(lista && lista.length) await sb.storage.from("compras-evidencias").remove(lista.map(a => a.storage_path)); }
async function cmpAbrirAnexo(caminho, nome){
  const { data, error } = await sb.storage.from("compras-evidencias").createSignedUrl(caminho, 120, { download: nome || true });
  if(error || !data?.signedUrl){ aviso("app-aviso", "Não foi possível abrir o anexo" + (error ? ": " + error.message : "."), "erro"); return; }
  window.open(data.signedUrl, "_blank");
}






const CMP_ANX_TIPO = { boleto: ["Boleto", "ambar"], nf: ["Nota fiscal", "azul"], fatura: ["Fatura", "ambar"], orcamento: ["Orçamento", "verde"], outro: ["Outro", "cinza"] };
const CMP_ANX_FINANCEIRO = ["boleto", "nf", "fatura"];
let _cmpAnexos = [];
function cmpPodeAnexoFinanceiro(){ return !!usuarioAtual && ["diretor", "admin", "financeiro", "comprador", "auditor"].includes(usuarioAtual.cargo); }


function cmpAnxPodeExcluir(a){ return !!usuarioAtual && (["diretor", "admin"].includes(usuarioAtual.cargo) || (a.enviado_por === usuarioAtual.id && (cmpPodeOperar() || cmpAnxSoCriarRascunho()))); }


function cmpAnxSoCriarRascunho(){ return cmpSoCriarPedido() && !!_cmpAtual?.id && cmpEditavel(); }
function cmpAnxPodeEnviar(){ return cmpPodeOperar() || cmpAnxSoCriarRascunho(); }
function cmpAnxTipoPode(k){ return cmpPodeAnexoFinanceiro() || !CMP_ANX_FINANCEIRO.includes(k) || (k === "nf" && cmpAnxSoCriarRascunho()); }
function cmpAnxPreparar(novo){
  const pode = cmpAnxPodeEnviar() && !novo && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura());
  $("cmp-anx-envio").style.display = pode ? "" : "none";
  const fin = cmpPodeAnexoFinanceiro(), soCriar = cmpAnxSoCriarRascunho();
  $("cmp-anx-tipo").innerHTML = Object.entries(CMP_ANX_TIPO).filter(([k]) => cmpAnxTipoPode(k))
    .map(([k, v]) => `<option value="${esc(k)}"${k === (fin ? "boleto" : "orcamento") ? " selected" : ""}>${esc(v[0])}</option>`).join("");
  $("cmp-anx-regra").textContent = fin ? "Boleto, nota fiscal e fatura ficam visíveis só para quem acessa Contas a pagar; orçamento e outro, para quem acessa Compras."
    : soCriar ? "Você anexa orçamento, nota fiscal e outros documentos no seu rascunho. A nota fiscal fica visível só para o comprador e o financeiro (depois de enviada, ela some da sua lista)."
    : "Seu perfil anexa orçamento e outros documentos. Boleto, nota fiscal e fatura são do comprador e do financeiro.";
  $("cmp-anx-arquivo").value = "";
  _cmpAnexos = [];
  $("cmp-anx-lista").innerHTML = `<p class="vazio">${novo ? "Salve o pedido para anexar documentos." : "Carregando…"}</p>`;
}
async function cmpCarregarAnexosPedido(id){
  const { data, error } = await sb.from("pedido_compra_anexos").select("id,tipo,nome,storage_path,mime_type,tamanho,enviado_por,created_at,enviado:profiles(nome)").eq("pedido_id", id).order("created_at", { ascending: false });
  if(_cmpEditId !== id) return;
  const b = $("sb-cmp-anexos");
  if(error){

    console.warn("pedido_compra_anexos:", error.message);
    _cmpAnexos = [];
    if(b){ b.querySelector(".sb-num").textContent = 0; b.classList.add("zero"); }
    $("cmp-anx-envio").style.display = "none";
    $("cmp-anx-lista").innerHTML = `<p class="vazio">Anexos do pedido ainda não disponíveis.</p>`;
    return;
  }
  _cmpAnexos = data || [];
  if(b){ b.querySelector(".sb-num").textContent = _cmpAnexos.length; b.classList.toggle("zero", !_cmpAnexos.length); }
  cmpRenderAnexosPedido();
}
function cmpRenderAnexosPedido(){
  const cont = $("cmp-anx-lista"); if(!cont) return;
  if(!_cmpAnexos.length){ cont.innerHTML = `<p class="vazio">Nenhum anexo${cmpPodeAnexoFinanceiro() ? "" : " visível para o seu perfil"}.</p>`; return; }
  cont.innerHTML = `<div class="tabela-rola"><table><thead><tr><th>Tipo</th><th>Arquivo</th><th>Tamanho</th><th>Enviado por</th><th>Em</th><th class="col-acao"></th></tr></thead><tbody>${
    _cmpAnexos.map(a => { const t = CMP_ANX_TIPO[a.tipo] || [a.tipo, "cinza"]; return `<tr data-id="${esc(a.id)}">
      <td><span class="tag ${esc(t[1])}">${esc(t[0])}</span></td>
      <td>${(a.mime_type || "").startsWith("image/") ? "🖼️" : "📄"} ${esc(a.nome)}</td>
      <td class="meta">${a.tamanho ? Math.max(1, Math.round(Number(a.tamanho) / 1024)) + " KB" : "—"}</td>
      <td class="meta">${esc(a.enviado?.nome || "—")}</td>
      <td class="meta">${dataBR(String(a.created_at || "").slice(0, 10))}</td>
      <td class="col-acao"><button type="button" class="btn-sec btn-sm cmp-anx-baixar" title="Baixar">Baixar</button>${cmpAnxPodeExcluir(a) ? ` <button type="button" class="btn-sec btn-sm txt-perigo cmp-anx-excluir" title="Excluir">Excluir</button>` : ""}</td></tr>`; }).join("")
  }</tbody></table></div>`;
  cont.querySelectorAll(".cmp-anx-baixar").forEach(b => b.addEventListener("click", () => { const a = _cmpAnexos.find(x => x.id === b.closest("tr").dataset.id); if(a) cmpAbrirAnexo(a.storage_path, a.nome); }));
  cont.querySelectorAll(".cmp-anx-excluir").forEach(b => b.addEventListener("click", () => cmpExcluirAnexoPedido(b.closest("tr").dataset.id)));
}
async function cmpEnviarAnexosPedido(){
  const pedidoId = _cmpEditId; if(!pedidoId || !cmpAnxPodeEnviar()) return;
  const files = [...($("cmp-anx-arquivo").files || [])];
  if(!files.length){ aviso("app-aviso", "Escolha o arquivo.", "erro"); return; }
  const tipo = $("cmp-anx-tipo").value || "outro";
  if(!cmpAnxTipoPode(tipo)){ aviso("app-aviso", "Boleto, nota fiscal e fatura são anexados pelo comprador ou pelo financeiro.", "erro"); return; }


  const semLeitura = CMP_ANX_FINANCEIRO.includes(tipo) && !cmpPodeAnexoFinanceiro();
  let n = 0;
  for(const [i, f] of files.entries()){
    const ext = (f.name.split(".").pop() || "").toLowerCase(), mime = CMP_ANEXO_MIME[ext];
    if(!mime){ aviso("app-aviso", `"${f.name}": tipo não aceito. Use PDF, foto (JPG, PNG, WEBP, HEIC), XML, Word ou Excel.`, "erro"); break; }
    if(f.size > 20 * 1024 * 1024){ aviso("app-aviso", `"${f.name}" passa de 20 MB.`, "erro"); break; }
    const nome = f.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.\-]+/g, "_").slice(-80);
    const caminho = `pedidos/${pedidoId}/${Date.now()}_${i}_${nome}`;
    const linhaAnx = { pedido_id: pedidoId, tipo, nome: f.name, storage_path: caminho, mime_type: mime, tamanho: f.size, enviado_por: usuarioAtual.id };
    let lin = null, eIns = null;
    if(semLeitura){ lin = { id: crypto.randomUUID() }; ({ error: eIns } = await sb.from("pedido_compra_anexos").insert({ id: lin.id, ...linhaAnx })); }
    else ({ data: lin, error: eIns } = await sb.from("pedido_compra_anexos").insert(linhaAnx).select("id").single());
    if(eIns){ aviso("app-aviso", `Não foi possível anexar "${f.name}": ${eIns.message}`, "erro"); break; }

    const corpo = f.type === mime ? f : new Blob([f], { type: mime });
    const { error: eUp } = await sb.storage.from("compras-evidencias").upload(caminho, corpo, { cacheControl: "3600", contentType: mime, upsert: false });
    if(eUp){ await sb.from("pedido_compra_anexos").delete().eq("id", lin.id); aviso("app-aviso", `Falha ao enviar "${f.name}": ${eUp.message}`, "erro"); break; }
    n++;
  }
  if(n){ aviso("app-aviso", `${n} anexo(s) enviado(s).` + (semLeitura ? " A nota fiscal fica visível para o comprador e o financeiro." : ""), "ok"); $("cmp-anx-arquivo").value = ""; }
  await cmpCarregarAnexosPedido(pedidoId);
}
async function cmpExcluirAnexoPedido(id){
  const a = _cmpAnexos.find(x => x.id === id); if(!a || !cmpAnxPodeExcluir(a)) return;
  if(!await uiConfirmar({ titulo: "Excluir anexo", texto: `Excluir o anexo "${a.nome}"?`, confirmar: "Excluir", perigo: true })) return;

  const { error: eSt } = await sb.storage.from("compras-evidencias").remove([a.storage_path]);
  if(eSt){ aviso("app-aviso", "Não foi possível excluir o arquivo: " + eSt.message, "erro"); return; }
  const { error } = await sb.from("pedido_compra_anexos").delete().eq("id", id);
  if(error){ aviso("app-aviso", "Arquivo removido, mas o registro não: " + error.message, "erro"); }
  else aviso("app-aviso", "Anexo excluído.", "ok");
  await cmpCarregarAnexosPedido(_cmpEditId);
}




async function cmpCarregarBase(force){
  if(!force && _cmpCarregado) return;

  if(!force && _cmpBasePromessa) return _cmpBasePromessa;
  const p = cmpCarregarBaseAgora();
  _cmpBasePromessa = p;
  try { await p; } finally { if(_cmpBasePromessa === p) _cmpBasePromessa = null; }
}
async function cmpCarregarBaseAgora(){
  {
    const [fo, ob, eq, al, cc, pf, nat, s56, f133, f181b, s72a, s75g] = await Promise.all([
      sb.from("fornecedores").select("id,razao_social,nome_fantasia,cpf_cnpj,email,telefone,cidade,uf,condicao_pagamento_padrao,prazo_entrega_dias").eq("ativo", true).order("razao_social"),
      sb.from("obras").select("id,codigo,nome,status").neq("status", "cancelada").order("codigo", { ascending: false }),
      sb.from("equipamentos").select("id,codigo,nome,tipo,placa,ativo,status,baixa_em").order("codigo"),
      sb.rpc("compras_alcada_usuario"),
      sb.from("centros_custo").select("id,codigo,nome,tipo,ativo,odoo_naturezas").order("tipo", { ascending: false }).order("nome"),
      sb.from("profiles").select("id,nome,cargo").eq("ativo", true).order("nome"),
      sb.from("naturezas_custo").select("id,codigo,nome,categoria_custo,tipo_compra_padrao,odoo_nome,ativo,ordem,so_maquina").order("ordem").order("nome"),
      sb.from("pedido_compra_itens").select("destino_acessorio_id").limit(1),
      sb.from("pedidos_compra").select("tipo_compra").limit(1),
      sb.from("pedidos_compra").select("viagem_id").limit(1),
      sb.from("recebimentos").select("icms_st").limit(1),
      sb.from("pedidos_compra").select("compra_emergencial").limit(1)
    ]);
    _cmp181b = !f181b.error;
    _cmpS75g = !s75g.error;
    if(!_cmpS75g && CMP_COLS.includes(CMP_COLS_S75G)) CMP_COLS = CMP_COLS.replace(CMP_COLS_S75G, "");
    _cmpS72a = !s72a.error;
    if(!_cmp181b && CMP_COLS.includes(CMP_COLS_181B)) CMP_COLS = CMP_COLS.replace(CMP_COLS_181B, "");
    _cmpS56 = !s56.error;
    if(!_cmpS56 && CMP_COLS.includes(CMP_COLS_S56)) CMP_COLS = CMP_COLS.replace(CMP_COLS_S56, "");
    _cmp133 = !f133.error;
    if(!_cmp133 && CMP_COLS.includes(CMP_COLS_133)) CMP_COLS = CMP_COLS.replace(CMP_COLS_133, "");

    _cmpNaturezas = nat.error ? [] : (nat.data || []); _cmpNatMap = {}; _cmpNaturezas.forEach(n => _cmpNatMap[n.id] = n);
    _cmpPerfis = pf.data || [];
    _cmpCentros = cc.data || []; _cmpCentroMap = {}; _cmpCentros.forEach(c => _cmpCentroMap[c.id] = c);
    _cmpForns = fo.data || []; _cmpFornMap = {}; _cmpForns.forEach(f => _cmpFornMap[f.id] = f);
    const todasObras = ob.data || [];
    _cmpObras = todasObras.filter(o => o.status !== "concluida"); _cmpObrasConcluidas = todasObras.filter(o => o.status === "concluida");
    _cmpObraMap = {}; todasObras.forEach(o => _cmpObraMap[o.id] = o);
    const todosEq = (eq.data || []).sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), "pt-BR", { numeric: true }));
    _cmpEquips = todosEq.filter(e => e.ativo !== false); _cmpEquipsBaixa = todosEq.filter(e => e.ativo === false);
    _cmpEqMap = {}; todosEq.forEach(e => _cmpEqMap[e.id] = e);
    _cmpAlcada = al.error ? -1 : (al.data === null || al.data === undefined ? null : Number(al.data));
    cmpPreencherSelectsFixos();
    _cmpCarregado = true;
  }
}
async function carregarCompras(force){
  const cont = $("cmp-conteudo"); if(!cont) return;
  if(force || !_cmpCarregado){ cont.innerHTML = `<p class="vazio">Carregando compras…</p>`; cmpKpisCarregando(true); }



  const pKpis = cmpCarregarKpis();
  await cmpCarregarBase(force);
  const pode = cmpPodeOperar();
  ["btn-cmp-novo","btn-cmp-receber-avulso","btn-cmp-compra-direta"].forEach(id => { const b = $(id); if(b) b.style.display = pode ? "" : "none"; });
  if($("btn-cmp-novo") && (cmpSoSesmt() || cmpPodeCriarPedido())) $("btn-cmp-novo").style.display = "";
  if($("cmp-f-emerg")) $("cmp-f-emerg").hidden = !_cmpS75g;
  if($("btn-cmp-req-nova")) $("btn-cmp-req-nova").style.display = (typeof reqPodePedir === "function" && reqPodePedir()) ? "" : "none";
  if($("cmp-view-naturezas")) $("cmp-view-naturezas").style.display = cmpPodeVerNaturezas() ? "" : "none";


  if(!_cmpViewInicial){
    _cmpViewInicial = true;
    if(!pode && !cmpSoSesmt() && !cmpSoCriarPedido() && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) && _cmpView === "kanban"){
      _cmpView = "requisicoes";
      if(typeof _reqFiltroSt !== "undefined") _reqFiltroSt = "";
    }
  }
  await cmpFetchPedidos();
  await pKpis;
  cmpCarregarSync();
}

function cmpKpisCarregando(on){
  document.querySelectorAll("#cmp-painel .ind").forEach(el => { el.classList.toggle("carregando", on); if(on){ const n = el.querySelector(".num"); if(n) n.textContent = "…"; } });
  document.querySelectorAll("#cmp-views .serv-view-btn").forEach(b => b.disabled = on);
}
async function cmpCarregarKpis(){


  const [k, e] = await Promise.all([
    sb.from("vw_compras_kpis").select("*").maybeSingle(),
    cmpLerEtapas()
  ]);
  if(k.error) console.warn("vw_compras_kpis:", k.error.message);
  _cmpKpis = (!k.error && k.data) ? k.data : null;
  _cmpEtapasResumo = e;
  cmpRenderKpis();
}
async function cmpLerEtapas(){
  const linhas = [];
  for(let de = 0; linhas.length === de; de += 1000){
    const r = await sb.from("vw_compras_etapas").select("etapa,quantidade,valor,atrasados,conferencias_vencidas").range(de, de + 999);
    if(r.error){ console.warn("vw_compras_etapas:", r.error.message); return null; }
    linhas.push(...(r.data || []));
  }
  const res = {};
  linhas.forEach(l => {
    const o = res[l.etapa] = res[l.etapa] || { q: 0, v: null, atr: 0, cv: 0 };
    o.q += Number(l.quantidade || 0); o.atr += Number(l.atrasados || 0); o.cv += Number(l.conferencias_vencidas || 0);
    if(l.valor !== null && l.valor !== undefined) o.v = (o.v || 0) + Number(l.valor);
  });
  return res;
}









const CMP_SYNC_ETAPAS = ["pedidos", "fornecedores", "catalogo", "precos", "estoque"];
async function cmpCarregarSync(){
  const el = $("cmp-odoo-sync"); if(!el) return;
  const [ult, boa] = await Promise.all([
    sb.from("vw_odoo_sync_ultima").select("etapa,inicio,fim,criados,alterados,erro").in("etapa", CMP_SYNC_ETAPAS),
    sb.from("odoo_sync").select("fim").eq("etapa", "pedidos").is("erro", null).not("fim", "is", null).order("fim", { ascending: false }).limit(1).maybeSingle()
  ]);
  if(ult.error || !ult.data || !ult.data.length){ el.style.display = "none"; return; }
  const por = {}; ult.data.forEach(r => por[r.etapa] = r);
  const falhou = r => !!r.erro || (!r.fim && Date.now() - new Date(r.inicio).getTime() > 3600e3);
  const comErro = CMP_SYNC_ETAPAS.map(e => por[e]).filter(r => r && falhou(r));
  const fimBoa = boa.data?.fim ? new Date(boa.data.fim) : null;
  const velha = !fimBoa || Date.now() - fimBoa.getTime() > 36 * 3600e3;
  const hh = fimBoa ? fimBoa.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "", dd = fimBoa ? fimBoa.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "";

  const daRodada = e => { const r = por[e]; return r && !falhou(r) && r.fim && fimBoa && Math.abs(new Date(r.fim).getTime() - fimBoa.getTime()) < 3 * 3600e3 ? r : null; };
  const partes = [];
  if(daRodada("pedidos")) partes.push(`${daRodada("pedidos").criados} pedido(s) novo(s)`);
  if(daRodada("fornecedores")) partes.push(`${daRodada("fornecedores").criados} fornecedor(es) novo(s)`);
  if(daRodada("catalogo")) partes.push(`${daRodada("catalogo").criados} produto(s) novo(s)`);
  if(daRodada("estoque")) partes.push(`estoque ajustado em ${daRodada("estoque").criados} item(ns)`);
  const ruim = velha || comErro.length > 0;
  const motivo = comErro.length
    ? `<strong class="txt-perigo">erro em ${esc(comErro.map(r => r.etapa).join(", "))}</strong>${comErro[0].erro ? ` <span title="${esc(comErro[0].erro)}">(${esc(String(comErro[0].erro).slice(0, 80))})</span>` : " (interrompida)"}`
    : `<span title="a tarefa agendada CGL Odoo sync não rodou; até o corte do Odoo a rodada é manual">tarefa parada</span>`;
  el.innerHTML = `<span class="tag ${ruim ? "vermelho" : "verde"}">Odoo</span> `
    + (ruim
      ? `<strong class="txt-perigo">sem sincronizar${fimBoa ? ` desde ${esc(dd)} ${esc(hh)}` : " (nenhuma rodada de pedidos concluída)"}</strong> · ${motivo}`
      : `sincronizado às ${hh} de ${dd}`)
    + (partes.length ? " · " + esc(partes.join(" · ")) : "");
  el.style.display = "";
}







async function cmpFetchPaginas(filtro){
  const todos = [];
  for(let de = 0; todos.length === de; de += 1000){
    let q = sb.from("pedidos_compra").select(CMP_COLS + ", fornecedor:fornecedores(razao_social)")
      .order("data_pedido", { ascending: false }).order("created_at", { ascending: false }).order("id").range(de, de + 999);
    q = filtro(q);
    const pg = await q;
    if(pg.error){
      if(["42703", "PGRST200"].includes(pg.error.code) && CMP_COLS.includes(CMP_COLS_181B)){ CMP_COLS = CMP_COLS.replace(CMP_COLS_181B, ""); _cmp181b = false; return cmpFetchPaginas(filtro); }

      if(pg.error.code === "42703" && CMP_COLS.includes(CMP_COLS_S75G)){ CMP_COLS = CMP_COLS.replace(CMP_COLS_S75G, ""); _cmpS75g = false; return cmpFetchPaginas(filtro); }
      if(pg.error.code === "42703" && CMP_COLS.includes(CMP_COLS_133)){ CMP_COLS = CMP_COLS.replace(CMP_COLS_133, ""); _cmp133 = false; return cmpFetchPaginas(filtro); }
      if(pg.error.code === "42703" && CMP_COLS.includes(CMP_COLS_S56)){ CMP_COLS = CMP_COLS.replace(CMP_COLS_S56, ""); return cmpFetchPaginas(filtro); }
      return pg;
    }
    todos.push(...(pg.data || []));
  }
  return { data: todos };
}


async function cmpFetchItens(ids){
  const lotes = [];
  for(let i = 0; i < ids.length; i += 120) lotes.push(ids.slice(i, i + 120));
  const res = await Promise.all(lotes.map(async lote => {
    const out = [];
    for(let de = 0; out.length === de; de += 1000){
      const r = await sb.from("pedido_compra_itens").select("id,pedido_id,descricao,quantidade,quantidade_recebida,destino,obra_id,equipamento_id,centro_custo_id" + (_cmpS56 ? ",destino_acessorio_id" : "")).in("pedido_id", lote).order("id").range(de, de + 999);
      if(r.error) return r;
      out.push(...(r.data || []));
    }
    return { data: out };
  }));
  const erro = res.find(r => r.error);
  return erro || { data: res.flatMap(r => r.data) };
}
function cmpOrdenar(lista){
  const k = p => `${p.data_pedido || ""}|${p.created_at || ""}`;
  return lista.sort((a, b) => (k(a) < k(b) ? 1 : k(a) > k(b) ? -1 : 0));
}
async function cmpFetchPedidos(){
  const token = ++_cmpCarga;
  const dias = Number($("cmp-f-periodo")?.value || 0);
  const corte = dias ? dataLocalISO(new Date(Date.now() - dias * 864e5)) : null;
  const corte1 = dataLocalISO(new Date(Date.now() - CMP_PRIMEIRA_CARGA_DIAS * 864e5));
  const abertosIn = `status.in.(${CMP_ABERTOS.join(",")})`;
  _cmpCompleto = false;

  const [prim] = await Promise.all([
    cmpFetchPaginas(q => q.or(`data_pedido.gte.${corte1},${abertosIn}`)),
    cmpFetchEtapaEsp()
  ]);
  if(token !== _cmpCarga) return;
  if(prim.error){ aviso("app-aviso", "Erro ao carregar pedidos: " + prim.error.message, "erro"); return; }
  const porId = {}; prim.data.forEach(p => { p.itens = null; porId[p.id] = p; });

  const faltam = Object.keys(_cmpEtapaEsp).filter(id => !porId[id] && CMP_ETAPAS_ABERTAS.includes(_cmpEtapaEsp[id].etapa));
  for(let i = 0; i < faltam.length; i += 100){
    const r = await cmpFetchPaginas(q => q.in("id", faltam.slice(i, i + 100)));
    if(token !== _cmpCarga) return;
    if(!r.error) r.data.forEach(p => { if(!porId[p.id]){ p.itens = null; porId[p.id] = p; prim.data.push(p); } });
  }
  const abertos = prim.data.filter(p => CMP_ABERTOS.includes(p.status));
  const [it, nfs, pr, ap] = await Promise.all([
    cmpFetchItens(abertos.map(p => p.id)),
    cmpFetchNfs(prim.data.map(p => p.id)),
    sb.from("vw_compras_para_receber").select("pedido_id,responsavel_recebimento_id,responsavel_nome,dias_desde_envio,tem_servico,tem_evidencia"),
    sb.from("vw_pedidos_aprovacao_pendente").select("pedido_id,chave,destino_tipo,destino_rotulo,quem_assina,eu_assino,dono_meu")
  ]);
  if(token !== _cmpCarga) return;
  if(it.error){ aviso("app-aviso", "Erro ao carregar itens dos pedidos: " + it.error.message, "erro"); return; }
  abertos.forEach(p => { p.itens = []; });
  it.data.forEach(i => { const p = porId[i.pedido_id]; if(p) p.itens.push(i); });
  _cmpNfs = nfs;
  _cmpParaReceber = {}; (pr.data || []).forEach(r => _cmpParaReceber[r.pedido_id] = r);
  if(ap.error) console.warn("vw_pedidos_aprovacao_pendente:", ap.error.message);
  _cmpAprovPend = {}; (ap.data || []).forEach(a => (_cmpAprovPend[a.pedido_id] = _cmpAprovPend[a.pedido_id] || []).push(a));
  prim.data.forEach(p => { const r = _cmpParaReceber[p.id]; if(r) p._responsavel = r.responsavel_nome; });
  _cmpPedidos = cmpOrdenar(prim.data);
  const temResto = !dias || dias > CMP_PRIMEIRA_CARGA_DIAS;
  _cmpCompleto = !temResto;
  renderCompras();
  document.querySelectorAll("#cmp-views .serv-view-btn").forEach(b => b.disabled = false);

  if(temResto) cmpFetchResto(token, corte, corte1, porId);
}


async function cmpFetchEtapaEsp(){
  const out = {};
  for(let de = 0; ; de += 1000){
    const r = await sb.from("vw_compras_pedido_etapa").select("pedido_id,etapa,conferencias_pendentes,conferencias_vencidas,titulos_pendentes,proximo_vencimento")
      .or("etapa.in.(aguardando_conferencia,aguardando_nf,financeiro),conferencias_vencidas.gt.0").order("pedido_id").range(de, de + 999);
    if(r.error){ console.warn("vw_compras_pedido_etapa:", r.error.message); break; }
    (r.data || []).forEach(l => { out[l.pedido_id] = l; });
    if((r.data || []).length < 1000) break;
  }
  _cmpEtapaEsp = out;
}

async function cmpFetchResto(token, corte, corte1, porId){
  const resto = await cmpFetchPaginas(q => { q = q.lt("data_pedido", corte1).not("status", "in", `(${CMP_ABERTOS.join(",")})`); return corte ? q.gte("data_pedido", corte) : q; });
  if(token !== _cmpCarga) return;
  _cmpCompleto = true;
  if(resto.error){ aviso("app-aviso", "O restante do período não carregou: " + resto.error.message, "erro"); renderCompras(); return; }
  const novos = [];
  resto.data.forEach(p => { if(!porId[p.id]){ p.itens = null; porId[p.id] = p; _cmpPedidos.push(p); novos.push(p); } });
  cmpOrdenar(_cmpPedidos);
  if(["kanban","lista"].includes(_cmpView)) renderCompras();

  const nfs = await cmpFetchNfs(novos.map(p => p.id));
  if(token !== _cmpCarga || !Object.keys(nfs).length) return;
  Object.assign(_cmpNfs, nfs);
  if(["kanban","lista"].includes(_cmpView)) renderCompras();
}


async function cmpFetchNfs(ids){
  const out = {};
  for(let i = 0; i < ids.length; i += 100){
    const r = await sb.from("recebimentos").select("pedido_id,nf_numero,nf_serie,data_recebimento").in("pedido_id", ids.slice(i, i + 100))
      .neq("status", "cancelado").not("nf_numero", "is", null).order("data_recebimento").limit(1000);
    if(r.error){ console.warn("recebimentos (NF):", r.error.message); break; }
    (r.data || []).forEach(x => { const nf = String(x.nf_numero).trim() + (x.nf_serie ? "/" + String(x.nf_serie).trim() : ""); const l = out[x.pedido_id] = out[x.pedido_id] || []; if(nf && !l.includes(nf)) l.push(nf); });
  }
  return out;
}

function cmpNfTxt(p){
  const l = [...(_cmpNfs[p.id] || [])], inf = String(p.nf_informada || "").trim();
  if(inf && !l.includes(inf)) l.unshift(inf);
  return l.join(", ");
}

function cmpDocAuxTxt(p){ return p.documento_auxiliar ? "doc. aux. " + p.documento_auxiliar : ""; }




async function cmpBuscar(){
  const q = ($("cmp-busca")?.value || "").trim();
  if(q.length < 3){ _cmpBuscaServidorIds = null; renderCompras(); return; }
  renderCompras();
  const t = q.replace(/[%,()]/g, " ").trim();
  const mudou = () => ($("cmp-busca")?.value || "").trim() !== q;
  const [it, nf, ob, ni, da] = await Promise.all([
    sb.from("pedido_compra_itens").select("pedido_id").ilike("descricao", `%${t}%`).limit(2000),
    sb.from("recebimentos").select("pedido_id").ilike("nf_numero", `%${t}%`).neq("status", "cancelado").not("pedido_id", "is", null).limit(500),
    sb.from("pedidos_compra").select("id").ilike("observacoes", `%${t}%`).limit(500),
    _cmpS56 ? sb.from("pedidos_compra").select("id").ilike("nf_informada", `%${t}%`).limit(500) : Promise.resolve({ data: [] }),
    sb.from("pedidos_compra").select("id").ilike("documento_auxiliar", `%${t}%`).limit(500)
  ]);
  if(mudou()) return;
  const ids = new Set([...(it.data || []).map(i => i.pedido_id), ...(nf.data || []).map(r => r.pedido_id), ...(ob.data || []).map(p => p.id), ...(ni.data || []).map(p => p.id), ...(da.data || []).map(p => p.id)].filter(Boolean));

  const faltam = [...ids].filter(id => !_cmpPedidos.some(p => p.id === id));
  if(faltam.length){
    const novos = [];
    for(let i = 0; i < faltam.length; i += 100){
      const r = await cmpFetchPaginas(x => x.in("id", faltam.slice(i, i + 100)));
      if(!r.error) novos.push(...r.data);
    }
    const nfs = await cmpFetchNfs(novos.map(p => p.id));
    if(mudou()) return;
    novos.forEach(p => { if(!_cmpPedidos.some(x => x.id === p.id)){ p.itens = null; _cmpPedidos.push(p); } });
    Object.assign(_cmpNfs, nfs);
    cmpOrdenar(_cmpPedidos);
  }
  _cmpBuscaServidorIds = ids;
  renderCompras();
}

const CMP_SEM_FORN = "__sem__";
function cmpPreencherSelectsFixos(){
  const fornOpts = (ph, comSem) => `<option value="">${esc(ph)}</option>` + (comSem ? `<option value="${esc(CMP_SEM_FORN)}">Sem fornecedor</option>` : "") + _cmpForns.map(f => `<option value="${esc(f.id)}">${esc(f.razao_social)}${f.nome_fantasia && f.nome_fantasia !== f.razao_social ? " (" + esc(f.nome_fantasia) + ")" : ""}</option>`).join("");
  const obraOpts = ph => `<option value="">${esc(ph)}</option>` + cmpObraOptgroups("", o => o.id, o => obraRotulo(o), "Obras");

  const eqOpts = ph => `<option value="">${esc(ph)}</option>` + _cmpEquips.map(e => `<option value="${esc(e.id)}">${esc(e.codigo)} — ${esc(e.nome || "")}</option>`).join("") + cmpEqBaixaOptgroup("", "", "");
  const set = (id, html) => { const el = $(id); if(el){ const v = el.value; el.innerHTML = html; el.value = v; } };
  const vForn = $("cmp-forn")?.value || "";
  set("cmp-forn", fornOpts("— escolha o fornecedor —"));
  if(vForn && $("cmp-forn").value !== vForn && _cmpAtual?.fornecedor_id === vForn){ cmpFornGarantirOpcao(_cmpAtual); $("cmp-forn").value = vForn; }
  set("cmp-f-forn", fornOpts("Fornecedor", true)); set("cmp-rec-forn", fornOpts("— fornecedor —")); set("cmp-av-forn", fornOpts("— nenhum —"));
  set("cmp-cot-forn", fornOpts("— fornecedor da cotação —"));
  set("cmp-corrforn-forn", fornOpts("— fornecedor certo —"));
  set("cmp-f-etapa", `<option value="">Etapa</option>` + Object.entries(CMP_ETAPA).filter(([k]) => k !== "cancelado").map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`).join("")
    + `<option value="_atrasado">Recebimento atrasado</option>`);
  set("cmp-obra", obraOpts("— nenhuma —")); set("cmp-f-obra", obraOpts("Obra")); set("cmp-av-obra", obraOpts("— nenhuma —"));
  set("cmp-equip", eqOpts("— nenhuma —")); set("cmp-f-equip", eqOpts("TAG")); set("cmp-av-equip", eqOpts("— nenhuma —"));
  set("cmp-centro", cmpCentroOptions("— nenhum —", true)); set("cmp-av-centro", cmpCentroOptions("— nenhum —", true));
  set("cmp-resp-receb", `<option value="">— o solicitante —</option>` + _cmpPerfis.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join(""));
  const fs = $("cmp-f-status"); if(fs){ const atual = fs.value || "_abertos"; fs.innerHTML = `<option value="_abertos">Abertos</option><option value="">Todos os status</option>` + Object.entries(CMP_STATUS).map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`).join(""); fs.value = atual; }
  const ac = $("cmp-av-cat"); if(ac) ac.innerHTML = cmpCatOptions("outro");
  ["cmp-forn", "cmp-rec-forn", "cmp-av-forn", "cmp-f-forn", "cmp-cot-forn", "cmp-corrforn-forn"].forEach(cmpFornAtualizar);
  cmpCampoTag($("cmp-dest-custo"), "obra, TAG, placa ou setor…"); cmpCampoTag($("cmp-av-equip")); cmpCampoTag($("cmp-f-equip"), "TAG ou placa…");
}



function cmpFiltrados(semEmerg){
  const q = ($("cmp-busca")?.value || "").trim().toLowerCase();
  const fEm = semEmerg ? "" : ($("cmp-f-emerg")?.value || "");
  const fSt = $("cmp-f-status")?.value || "", fF = $("cmp-f-forn")?.value || "", fO = $("cmp-f-obra")?.value || "", fE = $("cmp-f-equip")?.value || "", fM = $("cmp-f-mes")?.value || "";
  const soMeus = !!$("cmp-f-meus")?.checked, eu = usuarioAtual?.id;
  const soAprovar = !!$("cmp-f-aprovar-eu")?.checked;
  const fEt = $("cmp-f-etapa")?.value || "";

  const ignoraAbertos = !!CMP_KPI_ETAPAS[_cmpKpi] || !!fEt;
  return _cmpPedidos.filter(p => {
    const casouServidor = !!(q && _cmpBuscaServidorIds && _cmpBuscaServidorIds.has(p.id));
    if(soMeus && !(_cmpParaReceber[p.id] && _cmpParaReceber[p.id].responsavel_recebimento_id === eu)) return false;
    if(soAprovar && !cmpEuAssino(p.id)) return false;


    if(fSt === "_abertos"){ if(!ignoraAbertos && !casouServidor && !CMP_ETAPAS_ABERTAS.includes(cmpEtapa(p))) return false; }
    else if(fSt && p.status !== fSt) return false;
    if(!fSt && _cmpKpi === "" && _cmpView === "kanban" && p.status === "cancelado") return false;
    if(fF === CMP_SEM_FORN){ if(p.fornecedor_id) return false; }
    else if(fF && p.fornecedor_id !== fF) return false;
    if(fEm === "sim" && !p.compra_emergencial) return false;
    if(fEm === "nao" && p.compra_emergencial) return false;
    if(fO && p.obra_id !== fO && !(p.itens || []).some(i => i.obra_id === fO)) return false;
    if(fE && p.equipamento_id !== fE && !(p.itens || []).some(i => i.equipamento_id === fE)) return false;
    if(fM && String(p.data_pedido || "").slice(0, 7) !== fM) return false;
    if(fEt === "_atrasado"){ if(!cmpAtrasado(p)) return false; }
    else if(fEt && cmpEtapa(p) !== fEt) return false;
    if(CMP_KPI_ETAPAS[_cmpKpi] && !CMP_KPI_ETAPAS[_cmpKpi].includes(cmpEtapa(p))) return false;
    if(q){
      const alvo = [p.numero, p.codigo_externo, p.comprador_externo, p.fornecedor?.razao_social, cmpObra(p.obra_id), cmpEq(p.equipamento_id), p.condicao_pagamento, cmpNfTxt(p), p.documento_auxiliar, p.observacoes, ...(p.itens || []).map(i => i.descricao)].filter(Boolean).join(" ").toLowerCase();
      if(!alvo.includes(q) && !casouServidor) return false;
    }
    return true;
  });
}



function cmpEuAssino(pedidoId){ return (_cmpAprovPend[pedidoId] || []).some(a => a.eu_assino); }




function cmpRenderKpis(){
  const set = (id, v) => { const el = $(id); if(el) el.textContent = v; };
  const nAprovar = Object.keys(_cmpAprovPend).filter(cmpEuAssino).length;
  set("cmp-kpi-aprovar-meus", nAprovar ? `(${nAprovar} para você)` : "");
  const verValor = typeof podeVerContasPagar === "function" && podeVerContasPagar();
  const vTxt = v => verValor && v !== null && v !== undefined ? brl(v) : "";
  const k = _cmpKpis, E = _cmpEtapasResumo;
  const per = $("cmp-f-periodo");
  const perTxt = per && per.value ? per.options[per.selectedIndex].text.toLowerCase() : "todo o período";
  if(_cmpCompleto){
    const fin = _cmpPedidos.filter(p => cmpEtapa(p) === "finalizado");
    set("cmp-kpi-finalizados", fin.length);
    set("cmp-kpi-finalizados-sub", [perTxt, verValor ? brl(fin.reduce((s, p) => s + Number(p.total || 0), 0)) : ""].filter(Boolean).join(" · "));
  } else { set("cmp-kpi-finalizados", "…"); set("cmp-kpi-finalizados-sub", ""); }
  if(E){
    const q = et => (E[et] ? E[et].q : 0), soma = (lst, campo) => lst.reduce((s, et) => s + (E[et] ? Number(E[et][campo] || 0) : 0), 0);
    const val = lst => (verValor && lst.some(et => E[et] && E[et].v !== null)) ? soma(lst, "v") : null;
    set("cmp-kpi-req", q("requisicao_pendente"));
    set("cmp-kpi-cotacao", q("em_cotacao")); set("cmp-kpi-cotacao-sub", vTxt(val(["em_cotacao"])));
    set("cmp-kpi-aprovar", q("aguardando_aprovacao")); set("cmp-kpi-aprovar-sub", vTxt(val(["aguardando_aprovacao"])));
    const nConf = q("aguardando_conferencia"), nAtr = soma(["aguardando_recebimento"], "atr"), meus = k ? Number(k.para_receber_meus || 0) : 0;
    set("cmp-kpi-entrega", q("aguardando_recebimento") + nConf);
    set("cmp-kpi-entrega-sub", [nConf ? `${nConf} a conferir` : "", nAtr ? `${nAtr} atrasado(s)` : "", meus ? `${meus} seus para receber` : ""].filter(Boolean).join(" · "));

    const nNf = q("aguardando_nf");
    set("cmp-kpi-financeiro", nNf + q("financeiro"));
    set("cmp-kpi-financeiro-sub", [nNf ? `${nNf} aguardando NF` : "", vTxt(val(CMP_KPI_ETAPAS.financeiro))].filter(Boolean).join(" · "));
    set("cmp-kpi-abertos", CMP_ETAPAS_ABERTAS.reduce((s, et) => s + q(et), 0)); set("cmp-kpi-valor", vTxt(val(CMP_ETAPAS_ABERTAS)));
    _cmpReqPend = q("requisicao_pendente");
  } else if(k){

    set("cmp-kpi-req", k.requisicoes_pendentes); set("cmp-kpi-cotacao", "—"); set("cmp-kpi-aprovar", k.aguardando_aprovacao);
    set("cmp-kpi-entrega", k.aguardando_entrega); set("cmp-kpi-entrega-sub", k.atrasados ? `${k.atrasados} atrasado(s)` : "");
    set("cmp-kpi-financeiro", "—"); set("cmp-kpi-abertos", k.abertos); set("cmp-kpi-valor", vTxt(k.valor_aberto));
    _cmpReqPend = Number(k.requisicoes_pendentes || 0);
  } else if(_cmpCompleto){
    const conta = lst => _cmpPedidos.filter(p => lst.includes(cmpEtapa(p))).length;
    set("cmp-kpi-req", _cmpReqPend); set("cmp-kpi-cotacao", conta(["em_cotacao"])); set("cmp-kpi-aprovar", conta(["aguardando_aprovacao"]));
    set("cmp-kpi-entrega", conta(CMP_KPI_ETAPAS.entrega)); set("cmp-kpi-financeiro", conta(CMP_KPI_ETAPAS.financeiro)); set("cmp-kpi-abertos", conta(CMP_ETAPAS_ABERTAS));
  } else return;
  document.querySelectorAll("#cmp-painel .ind").forEach(el => { if(el.dataset.kpi !== "finalizados" || _cmpCompleto) el.classList.remove("carregando"); });
}
function renderCompras(){
  const cont = $("cmp-conteudo"); if(!cont) return;
  cmpRenderKpis();
  document.querySelectorAll("#cmp-views .serv-view-btn").forEach(b => b.classList.toggle("ativo", b.dataset.view === _cmpView));
  document.querySelectorAll("#cmp-painel .ind[data-kpi]").forEach(el => el.classList.toggle("ativo", el.dataset.kpi === _cmpKpi));
  $("cmp-filtros").style.display = ["kanban","lista"].includes(_cmpView) ? "" : "none";
  if(_cmpView === "recebimentos") return renderRecebimentos();
  if(_cmpView === "requisicoes") return renderRequisicoes();
  if(_cmpView === "naturezas") return renderNaturezas();
  const dados = cmpFiltrados();
  const per = $("cmp-f-periodo");

  const nEm = $("cmp-f-emerg")?.value ? cmpFiltrados(true).filter(p => p.compra_emergencial).length : null;
  $("cmp-contador").textContent = `${dados.length} de ${_cmpPedidos.length}${nEm !== null ? ` · ${nEm} ${nEm === 1 ? "emergencial" : "emergenciais"}` : ""}${per && per.value ? " · " + per.options[per.selectedIndex].text.toLowerCase() + " e abertos" : ""}${_cmpCompleto ? "" : " · carregando o resto…"}`;
  if(!dados.length){ cont.innerHTML = `<p class="vazio">Nenhum pedido com esses filtros.</p>`; return; }
  if(_cmpView === "lista") renderComprasLista(dados); else renderComprasKanban(dados);
}

function cmpTagEmergencial(p){ return p && p.compra_emergencial ? ' <span class="tag ambar" title="Compra emergencial: já feita antes do pedido">Emergencial</span>' : ""; }
function cmpCardHTML(p){
  const atras = cmpAtrasado(p);
  const dp = cmpDestinoPedido(p), dest = `<span${dp.title ? ` title="${esc(dp.title)}"` : ""}>${esc(CMP_DEST_ICONE[dp.k] || "")} ${esc(dp.txt)}</span>`;
  const it = p.itens;
  const tipo = cmpTipoPedido(p);
  return `<div class="serv-kan-card${cmpSrvAtraso(p) ? " cmp-srv-atraso" : ""}" data-id="${esc(p.id)}"${cmpSrvAtraso(p) ? ' title="serviço sem evidência há mais de 7 dias"' : ""}>
    <div class="serv-kan-card-nome"><strong>${esc(p.numero)}</strong> <span class="meta">${p.codigo_externo ? esc(p.codigo_externo) + " · " : ""}${dataBR(p.data_pedido)}</span>${cmpEuAssino(p.id) ? ` <span class="tag ambar" title="chave de aprovação pendente que você assina">falta sua assinatura</span>` : ""}${cmpEtapaExtra(p) ? " " + cmpEtapaExtra(p) : ""}${  cmpTagEmergencial(p)}${p.viagem_id ? ` <span class="tag azul" title="Pedido gerado pela conclusão da viagem de frete terceirizado; o custo fica no rateio da viagem">Frete · ${esc(p.viagem?.numero || "viagem")}</span>` : ""}</div>
    <div>${esc(p.fornecedor?.razao_social || "— sem fornecedor —")}</div>
    <div class="meta">${  dest}${it ? ` · ${it.length} item(ns)` : ""}${tipo ? ` · ${esc(tipo)}` : ""}${cmpNfTxt(p) ? ` · NF ${esc(cmpNfTxt(p))}` : ""}${p.documento_auxiliar ? ` · ${esc(cmpDocAuxTxt(p))}` : ""}</div>
    <div class="meta" style="display:flex;justify-content:space-between;margin-top:4px;"><strong>${brl(p.total)}</strong>${p.previsao_entrega ? `<span class="${atras ? "txt-perigo" : ""}">${atras ? "⚠ " : "📅 "}${dataBR(p.previsao_entrega)}</span>` : ""}</div>
  </div>`;
}
function renderComprasKanban(dados){
  const cols = CMP_STAGES.concat(dados.some(p => p.status === "cancelado") ? ["cancelado"] : []);
  $("cmp-conteudo").innerHTML = `<div class="serv-kanban">${cols.map(st => {
    const its = dados.filter(p => p.status === st);
    return `<div class="serv-kan-col" data-status="${esc(st)}"><div class="serv-kan-col-head">${cmpTag(st)} <span class="contador">${its.length}</span>${its.length ? ` <span class="meta" data-val-sens>${brl(its.reduce((s, p) => s + Number(p.total || 0), 0))}</span>` : ""}</div>
      ${its.map(cmpCardHTML).join("") || `<p class="vazio">—</p>`}</div>`; }).join("")}</div>`;
}




const CMP_ORDEM_STATUS = CMP_STAGES.concat(["cancelado"]);


const _cmpOrdem = ordenarTabela({
  numero:     { tipo: "texto", valor: p => p.numero || "" },
  data:       { tipo: "data",  valor: p => p.data_pedido || "", dirInicial: "desc" },
  fornecedor: { tipo: "texto", valor: p => p.fornecedor?.razao_social || "" },
  nf:         { tipo: "texto", valor: p => cmpNfTxt(p) },
  destino:    { tipo: "texto", valor: p => cmpDestinoPedidoTxt(p) },
  tipo:       { tipo: "texto", valor: p => cmpTipoPedido(p) },
  total:      { tipo: "num",   valor: p => Number(p.total || 0), dirInicial: "desc" },
  previsao:   { tipo: "data",  valor: p => p.previsao_entrega || "" },
  status:     { tipo: "num",   valor: p => { const i = CMP_ORDEM_STATUS.indexOf(p.status); return i < 0 ? CMP_ORDEM_STATUS.length : i; } }
}, { chave: "cmp-ordem", padrao: { col: "data", dir: "desc" } });
function renderComprasLista(dados){
  dados = _cmpOrdem.aplicar(dados);
  dados.forEach(p => { p._dp = cmpDestinoPedido(p); });
  const th = (col, rot, extra) =>   _cmpOrdem.th(col, rot, extra);
  $("cmp-conteudo").innerHTML = `<div class="tabela-rola"><table>
    <thead><tr>${th("numero", "Número")}${th("data", "Data")}${th("fornecedor", "Fornecedor")}${th("nf", "NF", { title: "nº da NF dos recebimentos do pedido e nº do documento auxiliar" })}${th("destino", "Destino")}${th("tipo", "Tipo de compra")}<th class="num">Itens</th>${th("total", "Total", { cls: "num" })}${th("previsao", "Previsão")}${th("status", "Status")}<th>Para receber com</th></tr></thead>
    <tbody>${dados.map(p => `<tr class="linha-clicavel${cmpSrvAtraso(p) ? " cmp-srv-atraso" : ""}" data-id="${esc(p.id)}"${cmpSrvAtraso(p) ? ' title="serviço sem evidência há mais de 7 dias"' : ""}>
      <td><strong>${esc(p.numero)}</strong>${p.codigo_externo ? ` <span class="meta">${esc(p.codigo_externo)}</span>` : ""}${  cmpTagEmergencial(p)}${p.viagem_id ? ` <span class="tag azul" title="Pedido gerado pela conclusão da viagem de frete terceirizado">Frete · ${esc(p.viagem?.numero || "viagem")}</span>` : ""}</td><td>${dataBR(p.data_pedido)}</td><td>${esc(p.fornecedor?.razao_social || "—")}</td><td>${cmpNfTxt(p) ? esc(cmpNfTxt(p)) : p.documento_auxiliar ? "" : '<span class="meta">—</span>'}${p.documento_auxiliar ? ` <span class="meta">${esc(cmpDocAuxTxt(p))}</span>` : ""}</td>
      <td${p._dp.title ? ` title="${esc(p._dp.title)}"` : ""}>${p._dp.k === "obra" ? linkObra(p._dp.id, p._dp.txt) : esc(p._dp.txt)}</td>
      <td class="meta">${esc(cmpTipoPedido(p) || "—")}</td>
      <td class="num">${p.itens ? p.itens.length : "—"}</td><td class="num">${brl(p.total)}</td>
      <td class="${cmpAtrasado(p) ? "txt-perigo" : ""}">${dataBR(p.previsao_entrega)}</td>
      <td>${cmpTag(p.status)}${cmpEuAssino(p.id) ? ` <span class="tag ambar" title="chave de aprovação pendente que você assina">falta sua assinatura</span>` : ""}${cmpEtapaExtra(p) ? " " + cmpEtapaExtra(p) : ""}</td><td class="meta">${esc(p._responsavel || "")}${_cmpParaReceber[p.id]?.tem_servico ? ` <span class="tag ${_cmpParaReceber[p.id].tem_evidencia ? "verde" : "ambar"}">serviço${_cmpParaReceber[p.id].tem_evidencia ? " c/ evidência" : ""}</span>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
}


async function renderRecebimentos(){
  const cont = $("cmp-conteudo");
  if(_ntc){ if(!$("ntc-raiz")) ntcRender(); return; }
  const { data, error } = await sb.from("recebimentos").select("id,status,tipo,nf_numero,nf_serie,data_recebimento,total_nf,fornecedor_id,pedido:pedidos_compra(numero),itens:recebimento_itens(id,destino)").order("data_recebimento", { ascending: false }).limit(300);
  if(_ntc || _cmpView !== "recebimentos") return;
  if(error){ cont.innerHTML = `<p class="vazio">Erro: ${esc(error.message)}</p>`; return; }
  $("cmp-contador").textContent = `${(data || []).length} recebimento(s)`;
  const topo = cmpPodeLancarNf() ? `<div class="ntc-abrir"><button type="button" class="ui-btn" id="btn-ntc-abrir" title="Uma nota que o fornecedor emitiu para vários pedidos já recebidos: um lançamento só">Lançar NF de vários pedidos</button></div>` : "";
  if(!data?.length){ cont.innerHTML = `<p class="vazio">Nenhum recebimento ainda. Use "Receber NF" no pedido ou "Receber NF sem pedido".</p>`; return; }
  const stTag = s => s === "confirmado" ? '<span class="tag verde">Confirmado</span>' : s === "cancelado" ? '<span class="tag cinza">Cancelado</span>' : '<span class="tag ambar">Conferindo</span>';
  cont.innerHTML = `${  topo}<div class="tabela-rola"><table><thead><tr><th>Data</th><th>NF</th><th>Fornecedor</th><th>Pedido</th><th class="num">Itens</th><th>Tipo de compra</th><th class="num">Total</th><th>Status</th></tr></thead>
    <tbody>${data.map(r => { const it = r.itens || []; const d = [...new Set(it.map(i => i.destino === "estoque" ? "reposição" : "aplicação direta"))].sort().reverse().join(" + ");
      return `<tr class="linha-clicavel" data-pedido="${esc(r.pedido ? r.pedido.numero : "")}"><td>${dataBR(r.data_recebimento)}</td><td><strong>${esc(r.nf_numero || "—")}</strong>${r.nf_serie ? "/" + esc(r.nf_serie) : ""}${CMP_REC_TIPO[r.tipo] ? ` <span class="tag ${esc(CMP_REC_TIPO[r.tipo][1])}">${esc(CMP_REC_TIPO[r.tipo][0])}</span>` : ""}</td>
      <td>${esc(cmpForn(r.fornecedor_id) || "—")}</td><td>${r.pedido ? esc(r.pedido.numero) : '<span class="meta">sem pedido</span>'}</td><td class="num">${it.length}</td><td class="meta">${esc(d)}</td><td class="num">${brl(r.total_nf)}</td><td>${stTag(r.status)}</td></tr>`; }).join("")}</tbody></table></div>`;
  $("btn-ntc-abrir")?.addEventListener("click", ntcAbrir);
}





function cmpPodeEditarNaturezas(){ return !!usuarioAtual && ["diretor", "admin", "financeiro"].includes(usuarioAtual.cargo); }
function cmpPodeVerNaturezas(){ return cmpPodeEditarNaturezas() || (!!usuarioAtual && usuarioAtual.cargo === "auditor"); }
function cmpTipoPadraoOptions(sel){
  return `<option value="">— sem padrão —</option>` + Object.entries(CMP_TIPO_LBL).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
}
function renderNaturezas(){
  const cont = $("cmp-conteudo");
  if(!cmpPodeVerNaturezas()){ cont.innerHTML = `<p class="vazio">As naturezas de custo são cuidadas pelo financeiro e pela administração.</p>`; return; }
  const ed = cmpPodeEditarNaturezas() && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura());
  const dis = ed ? "" : " disabled";
  $("cmp-contador").textContent = `${_cmpNaturezas.length} natureza(s) · ${_cmpNaturezas.filter(n => n.ativo).length} ativa(s)`;
  const catOpts = sel => `<option value="">—</option>` + Object.entries(CMP_CAT_LBL).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
  cont.innerHTML = `<p class="meta" style="margin:0 0 8px;">Natureza do gasto: o 2º eixo da distribuição de cada item de compra (o 1º é o destino; o 3º, o método). O código segue o plano analítico do Odoo (ex.: 2.06.003); a categoria de custo continua como agrupador dos relatórios; o tipo padrão sugere o tipo de compra da linha.</p>
    <div class="tabela-rola"><table class="itens-tabela"><thead><tr><th style="width:110px;">Código</th><th>Nome</th><th style="width:160px;">Categoria de custo</th><th style="width:180px;">Tipo de compra padrão</th><th style="width:60px;">Ativa</th><th>Nome no Odoo</th></tr></thead>
    <tbody>${_cmpNaturezas.map(n => `<tr data-nat="${esc(n.id)}">
      <td><input class="cmp-nat" data-f="codigo" value="${esc(n.codigo || "")}" placeholder="2.06.003" style="width:100px;"${dis} /></td>
      <td><input class="cmp-nat" data-f="nome" value="${esc(n.nome)}" style="width:100%;min-width:220px;"${dis} /></td>
      <td><select class="cmp-nat" data-f="categoria_custo"${dis}>${catOpts(n.categoria_custo || "")}</select></td>
      <td><select class="cmp-nat" data-f="tipo_compra_padrao"${dis}>${cmpTipoPadraoOptions(n.tipo_compra_padrao || "")}</select></td>
      <td><input type="checkbox" class="cmp-nat" data-f="ativo"${n.ativo ? " checked" : ""}${dis} /></td>
      <td class="meta">${esc(n.odoo_nome || "—")}</td></tr>`).join("") || `<tr><td colspan="6" class="vazio">Nenhuma natureza cadastrada.</td></tr>`}</tbody>
    ${ed ? `<tfoot><tr><td><input id="cmp-nat-novo-cod" placeholder="código" style="width:100px;" /></td><td><input id="cmp-nat-novo-nome" placeholder="nova natureza" style="width:100%;min-width:220px;" /></td>
      <td><select id="cmp-nat-novo-cat">${catOpts("")}</select></td><td><select id="cmp-nat-novo-tipo">${cmpTipoPadraoOptions("")}</select></td>
      <td colspan="2"><button type="button" class="btn-sec btn-sm" id="btn-cmp-nat-add">+ Adicionar</button></td></tr></tfoot>` : ""}</table></div>`;
  if(!ed) return;
  cont.querySelectorAll(".cmp-nat").forEach(el => el.addEventListener("change", () => {
    const id = el.closest("tr").dataset.nat, f = el.dataset.f;
    cmpSalvarNatureza(id, f, el.type === "checkbox" ? el.checked : (el.value.trim() || null));
  }));
  $("btn-cmp-nat-add")?.addEventListener("click", () => comBotaoTravado("btn-cmp-nat-add", cmpNovaNatureza));
}
const CMP_NAT_CODIGO = /^[0-9]+(\.[0-9]+)*$/;
async function cmpSalvarNatureza(id, campo, valor){
  if(campo === "codigo" && valor && !CMP_NAT_CODIGO.test(valor)){ aviso("app-aviso", "Código no formato do plano do Odoo: números separados por ponto (ex.: 2.06.003).", "erro"); renderNaturezas(); return; }
  if(campo === "nome" && !valor){ aviso("app-aviso", "A natureza precisa de nome.", "erro"); renderNaturezas(); return; }
  const { data, error } = await sb.from("naturezas_custo").update({ [campo]: valor }).eq("id", id).select("id,codigo,nome,categoria_custo,tipo_compra_padrao,odoo_nome,ativo,ordem,so_maquina").single();
  if(error){ aviso("app-aviso", "Não foi possível gravar a natureza: " + (/duplicate|unique/i.test(error.message) ? "já existe outra com esse código ou nome." : error.message), "erro"); renderNaturezas(); return; }
  const i = _cmpNaturezas.findIndex(n => n.id === id); if(i >= 0) _cmpNaturezas[i] = data;
  _cmpNatMap[id] = data;
  aviso("app-aviso", `Natureza "${data.nome}" atualizada.`, "ok");
}
async function cmpNovaNatureza(){
  const nome = ($("cmp-nat-novo-nome")?.value || "").trim(), codigo = ($("cmp-nat-novo-cod")?.value || "").trim() || null;
  if(!nome){ aviso("app-aviso", "Informe o nome da natureza.", "erro"); return; }
  if(codigo && !CMP_NAT_CODIGO.test(codigo)){ aviso("app-aviso", "Código no formato do plano do Odoo: números separados por ponto (ex.: 2.06.003).", "erro"); return; }
  const ordem = _cmpNaturezas.reduce((m, n) => Math.max(m, Number(n.ordem || 0)), 0) + 10;
  const { data, error } = await sb.from("naturezas_custo").insert({ nome, codigo, categoria_custo: $("cmp-nat-novo-cat").value || null, tipo_compra_padrao: $("cmp-nat-novo-tipo").value || null, ordem })
    .select("id,codigo,nome,categoria_custo,tipo_compra_padrao,odoo_nome,ativo,ordem,so_maquina").single();
  if(error){ aviso("app-aviso", "Não foi possível criar a natureza: " + (/duplicate|unique/i.test(error.message) ? "já existe outra com esse código ou nome." : error.message), "erro"); return; }
  _cmpNaturezas.push(data); _cmpNatMap[data.id] = data;
  aviso("app-aviso", `Natureza "${data.nome}" criada.`, "ok");
  renderNaturezas();
}


function mostrarPainelCompras(){
  cmpRascGravar(); _cmpRascBase = null;
  $("cmp-ficha").style.display = "none"; $("cmp-painel").style.display = "";
  _cmpAtual = null; _cmpEditId = null; _cmpItens = [];
  _cmpAprovAtual = { pend: [], assinadas: [], carregado: false };
  _cmpCotacoes = []; _cmpCotEdit = null; _cmpConfAtual = { lista: [], pode: false, etapa: null, carregado: false };
  if(typeof ocultarHistorico === "function") ocultarHistorico("cmp-chatter");

  if(_cmpModoDono){
    _cmpModoDono = false;
    if(typeof irParaSecao === "function") irParaSecao("inicio");
    if(typeof carregarDashboard === "function") carregarDashboard();
    return;
  }
  renderCompras();
}





async function cmpAbrirParaAssinar(id){
  if(!id) return false;
  const nav = document.querySelector('.sidebar-nav button[data-secao="compras"]');
  const comMenu = !!nav && nav.style.display !== "none";
  if(comMenu){
    _cmpModoDono = false;
    if(!irParaSecao("compras")) return false;
  } else {
    const eu = usuarioAtual?.id; if(!eu) return false;
    const [{ data: pend }, { data: ass }] = await Promise.all([
      sb.from("vw_pedidos_aprovacao_pendente").select("pedido_id").eq("pedido_id", id).eq("eu_assino", true).limit(1),
      sb.from("pedido_aprovacoes").select("id").eq("pedido_id", id).eq("aprovador_id", eu).limit(1)
    ]);
    if(!(pend || []).length && !(ass || []).length){ aviso("app-aviso", "Este pedido não tem assinatura sua para fazer.", "erro"); return false; }
    _cmpModoDono = true;
    ativarSecao("compras", null);
    if($("app-secao-titulo")) $("app-secao-titulo").textContent = "Compras";
  }
  await cmpCarregarBase(false);
  await abrirPedido(id);
  return true;
}
function novoPedido(pre){
  if(!cmpPodeCriarPedido() && !cmpSoSesmt()){ aviso("app-aviso", "Seu perfil não opera compras.", "erro"); return; }
  _cmpItens = [];
  abrirFichaPedido(Object.assign({ id: null, numero: "(novo)", status: "rascunho", data_pedido: hojeISO(), local_entrega: "base", frete: 0, desconto: 0, total: 0, itens: [] }, pre || {}));
}




async function cmpDuplicarPedido(){
  const orig = _cmpAtual;
  if(!orig?.id){ aviso("app-aviso", "Salve o pedido antes de duplicar.", "erro"); return; }
  if(!cmpPodeCriarPedido() && !cmpSoSesmt()){ aviso("app-aviso", "Seu perfil não opera compras.", "erro"); return; }
  cmpRascGravar(); _cmpRascBase = null;
  const [{ data: p, error }, it] = await Promise.all([
    sb.from("pedidos_compra").select("id,numero,fornecedor_id,centro_custo_id,local_entrega,obra_id,equipamento_id,tipo_compra,destino_centro_custo_id,observacoes").eq("id", orig.id).single(),
    sb.from("pedido_compra_itens").select("*, produto:produtos(unidade,tipo_item,tipo_compra_padrao,ca,categoria:categorias_produto(tipo_compra_padrao)), funcionario:funcionarios(nome)").eq("pedido_id", orig.id).order("ordem").order("created_at")
  ]);
  if(error || !p){ aviso("app-aviso", "Não foi possível ler o pedido para duplicar" + (error ? ": " + error.message : "."), "erro"); return; }
  if(it.error){ aviso("app-aviso", "Itens não carregaram: " + it.error.message, "erro"); return; }
  const ids = (it.data || []).map(i => i.id);
  const ratC = await cmpRatCarregar(orig.id, ids), rat = ratC.porItem;
  const itens = (it.data || []).map(({ produto, funcionario, id, pedido_id, created_at, quantidade_recebida, requisicao_item_id, codigo_externo, valor_total, valor_ipi, ...i }) => {
    i.descricao = semCodOdoo(i.descricao);
    if(i.produto_id && produto?.unidade) _cmpProdUn[i.produto_id] = produto.unidade;
    if(i.produto_id) _cmpProdSrv[i.produto_id] = produto?.tipo_item === "servico";
    if(i.produto_id && produto) cmpProdPadraoGuardar({ id: i.produto_id, ...produto });
    if(i.produto_id && produto) _cmpProdCA[i.produto_id] = (produto.ca || "").trim() || null;
    const l = rat[id], novo = { ...i, _funcNome: funcionario?.nome || null, _natAuto: !i.natureza_id && !i.natureza, _metAuto: !i.metodo };
    if(l && l.linhas.length){ novo._rateio = l.linhas.map(x => ({ ...x })); novo._segue = l.segue; novo._rateioDirty = true; }
    return novo;
  });
  _cmpItens = itens;
  await cmpCarregarAces(itens.map(i => i.destino_acessorio_id));
  const { id: _i, numero, ...cab } = p;
  abrirFichaPedido(Object.assign({ id: null, numero: "(novo)", status: "rascunho", data_pedido: hojeISO(), frete: 0, desconto: 0, total: 0, itens: [] }, cab, { _dupDe: numero, _ratPed: ratC.pedido, _ratPedDirty: ratC.pedido.length > 0 }));
  aviso("app-aviso", `Rascunho novo com os itens de ${numero}. Confira e salve: o número sai ao salvar.`, "ok");
}
async function cmpDupRegistrar(id, numero){
  const { error } = await sb.rpc("chatter_publicar", { p_entidade: "pedidos_compra", p_registro_id: id, p_tipo: "nota", p_texto: `Duplicado de ${numero}.`, p_mencionados: [] });
  if(error) console.warn("histórico do pedido duplicado:", error.message);
}
async function abrirPedido(id){


  await cmpCarregarBase(false);
  const [{ data: p, error }, it] = await Promise.all([
    sb.from("pedidos_compra").select("*, fornecedor:fornecedores(razao_social), solicitante:profiles!pedidos_compra_solicitante_id_fkey(nome), aprovador:profiles!pedidos_compra_aprovador_id_fkey(nome)" + (_cmp181b ? ", viagem:viagens!pedidos_compra_viagem_id_fkey(numero)" : "")).eq("id", id).single(),
    sb.from("pedido_compra_itens").select("*, produto:produtos(unidade,tipo_item,tipo_compra_padrao,ca,categoria:categorias_produto(tipo_compra_padrao)), funcionario:funcionarios(nome)").eq("pedido_id", id).order("ordem").order("created_at")
  ]);
  if(error || !p){ aviso("app-aviso", "Não foi possível abrir o pedido" + (error ? ": " + error.message : "."), "erro"); return; }
  if(it.error){ aviso("app-aviso", "Itens não carregaram: " + it.error.message, "erro"); return; }

  const itens = (it.data || []).map(({ produto, funcionario, ...i }) => {
    i.descricao = semCodOdoo(i.descricao);
    if(i.produto_id && produto?.unidade) _cmpProdUn[i.produto_id] = produto.unidade;
    if(i.produto_id) _cmpProdSrv[i.produto_id] = produto?.tipo_item === "servico";
    if(i.produto_id && produto) cmpProdPadraoGuardar({ id: i.produto_id, ...produto });
    if(i.produto_id && produto) _cmpProdCA[i.produto_id] = (produto.ca || "").trim() || null;
    return { ...i, _funcNome: funcionario?.nome || null, _natAuto: !i.natureza_id && !i.natureza, _metAuto: !i.metodo };
  });

  const ratC = await cmpRatCarregar(id, itens.map(i => i.id));
  itens.forEach(i => { const l = ratC.porItem[i.id]; if(l && l.linhas.length){ i._rateio = l.linhas; i._segue = l.segue; } });
  p._ratPed = ratC.pedido;
  _cmpItens = itens;
  await cmpCarregarAces(itens.map(i => i.destino_acessorio_id));
  abrirFichaPedido(p);
}

let _cmpRascBase = null;
function cmpRascChave(id){ return rascunhoChave("pedido", id); }
function cmpRascEstado(){
  const ids = _cmpItens.map(i => i.produto_id).filter(Boolean);
  return { cab: cmpColetarCabecalho(), tipo: cmpTipoCab(), dest: $("cmp-dest-custo")?.value || "", itens: _cmpItens,
    un: Object.fromEntries(ids.map(id => [id, _cmpProdUn[id]])), srv: Object.fromEntries(ids.map(id => [id, _cmpProdSrv[id]])),
    pad: Object.fromEntries(ids.map(id => [id, _cmpProdPadrao[id] ?? null])),
    ratPed: _cmpRatPed, ratPedDirty: _cmpRatPedDirty };
}
function cmpRascGravar(){
  if(_cmpRascBase === null || !_cmpAtual || !cmpEditavel()) return;
  const txt = JSON.stringify(cmpRascEstado()), chave = cmpRascChave(_cmpEditId);
  if(txt === _cmpRascBase) rascunhoApagar(chave); else rascunhoGuardar(chave, JSON.parse(txt));
}
const cmpRascAgendar = debounce(cmpRascGravar, 400);



let _cmpQuemFezSeq = 0;
async function cmpRenderQuemFez(p){
  const box = $("cmp-quemfez");
  if(!box) return;
  if(!p || !p.id){ box.innerHTML = ""; return; }
  const seq = ++_cmpQuemFezSeq;
  box.innerHTML = uiSecao("equipe", "Quem fez", uiCarregando());
  const quando = iso => {
    const d = iso ? new Date(iso) : null;
    if(!d || isNaN(d.getTime())) return "";
    return `${d.toLocaleDateString("pt-BR")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  try {
    const [rRec, rLog] = await Promise.all([
      sb.from("recebimentos").select("status,nf_numero,data_recebimento,recebido_por,conferido_por,conferido_em,created_at")
        .eq("pedido_id", p.id).neq("status", "cancelado").order("created_at", { ascending: false }).limit(20),
      sb.from("registros_log").select("tipo,campo,valor_novo,autor_id,autor_nome,criado_em")
        .eq("entidade", "pedidos_compra").eq("registro_id", p.id)
        .in("tipo", ["status", "preco_item", "aplicacao_item", "criacao"]).order("criado_em", { ascending: false }).limit(200)
    ]);
    if(rRec.error) throw rRec.error;
    if(rLog.error) throw rLog.error;
    if(seq !== _cmpQuemFezSeq) return;
    const recs = rRec.data || [], logs = rLog.data || [];
    const ids = new Set([p.criado_por, p.aprovador_id, p.solicitante_id]);
    recs.forEach(r => { ids.add(r.recebido_por); ids.add(r.conferido_por); });
    const lista = [...ids].filter(Boolean);
    const nomes = new Map();
    if(lista.length){
      const { data: perf, error: ePerf } = await sb.from("profiles").select("id,nome").in("id", lista);
      if(ePerf) throw ePerf;
      (perf || []).forEach(x => nomes.set(x.id, x.nome));
    }
    if(seq !== _cmpQuemFezSeq) return;
    const nome = id => (id && nomes.get(id)) || "";
    const logCriacao = logs.find(l => l.tipo === "criacao");
    const logEnvio = logs.find(l => l.tipo === "status" && /^enviado/.test(String(l.valor_novo || "")));
    const logMud = logs.find(l => l.tipo === "preco_item" || l.tipo === "aplicacao_item");
    const rec = recs.find(r => r.recebido_por || r.data_recebimento);
    const conf = recs.find(r => r.conferido_por);
    const linhas = [];
    const add = (titulo, pessoa, hora, extra) => {
      const sub = [pessoa || "sem registro de quem", hora, extra].filter(Boolean).join(" · ");
      linhas.push(uiLinhaItem(titulo, sub));
    };
    add("Criado", nome(p.criado_por) || (logCriacao && logCriacao.autor_nome), quando(p.created_at));
    if(p.solicitante_id && p.solicitante_id !== p.criado_por) add("Solicitado", nome(p.solicitante_id), "");
    if(logEnvio || p.enviado_em) add("Enviado", logEnvio && logEnvio.autor_nome, quando((logEnvio && logEnvio.criado_em) || p.enviado_em));
    if(p.aprovador_id || p.aprovado_em) add("Aprovado", nome(p.aprovador_id), quando(p.aprovado_em));
    if(logMud) add(logMud.tipo === "preco_item" ? "Última mudança de preço" : "Última mudança de aplicação",
                   logMud.autor_nome, quando(logMud.criado_em), logMud.campo);
    if(rec) add("Recebido", nome(rec.recebido_por), rec.data_recebimento ? dataBR(rec.data_recebimento) : "", rec.nf_numero ? `NF ${rec.nf_numero}` : "");
    if(conf) add("Conferido", nome(conf.conferido_por), quando(conf.conferido_em));
    box.innerHTML = uiSecao("equipe", "Quem fez", linhas.join("") || uiVazio("Sem registro de quem fez."));
  } catch(e){
    if(seq !== _cmpQuemFezSeq) return;
    box.innerHTML = uiSecao("equipe", "Quem fez", uiErro("Não foi possível carregar quem fez: " + (e.message || e)));
  }
}
async function cmpRascOferecer(p){
  _cmpRascBase = null;
  if(!cmpEditavel()) return;
  const base = JSON.stringify(cmpRascEstado()), chave = cmpRascChave(p.id), r = p._dupDe ? null : rascunhoLer(chave);
  if(r){

    const txt = rascunhoPergunta(r.em, p.updated_at, "deste pedido").replace(/\s*OK: restaurar[\s\S]*$/, "").replace(/\s*\n+\s*/g, " ");
    const restaurar = await uiConfirmar({ titulo: "Rascunho não salvo", texto: txt, confirmar: "Restaurar rascunho", cancelar: "Descartar" });
    if(_cmpAtual !== p) return;
    if(restaurar) cmpRascRestaurar(r.dados);
    else rascunhoApagar(chave);
  }
  _cmpRascBase = base;
}
function cmpRascRestaurar(d){
  const c = d.cab || {};
  const campos = { "cmp-forn": c.fornecedor_id, "cmp-data": c.data_pedido, "cmp-prev": c.previsao_entrega, "cmp-cond": c.condicao_pagamento, "cmp-local": c.local_entrega,
    "cmp-obra": c.obra_id, "cmp-equip": c.equipamento_id, "cmp-centro": c.centro_custo_id, "cmp-resp-receb": c.responsavel_recebimento_id, "cmp-frete": c.frete, "cmp-desc": c.desconto, "cmp-obs": c.observacoes,
    "cmp-icms-st": c.icms_st, "cmp-outras": c.outras_despesas,
    "cmp-doc-aux": c.documento_auxiliar };
  Object.entries(campos).forEach(([id, v]) => { const el = $(id); if(el) el.value = v ?? ""; });
  if(Array.isArray(d.ratPed)){ _cmpRatPed = d.ratPed; _cmpRatPedDirty = !!d.ratPedDirty; }
  if(d.tipo !== undefined){ $("cmp-tipo").value = d.tipo || ""; $("cmp-tipo").dataset.prev = d.tipo || ""; cmpDestCabDefinir(d.dest || ""); }
  cmpFornAtualizar("cmp-forn"); cmpDocAuxConferir();
  Object.assign(_cmpProdUn, d.un || {}); Object.assign(_cmpProdSrv, d.srv || {}); Object.assign(_cmpProdPadrao, d.pad || {});
  _cmpItens = d.itens || [];
  renderItensPedido();
  const aces = _cmpItens.map(i => i.destino_acessorio_id).filter(Boolean);
  if(aces.length) cmpCarregarAces(aces).then(() => { if(_cmpAtual) renderItensPedido(); });
}
function cmpRascDepoisDeSalvar(id){
  rascunhoApagar(cmpRascChave(id)); rascunhoApagar(cmpRascChave(null));
  _cmpRascBase = JSON.stringify(cmpRascEstado());
}
function cmpEditavel(){
  if((_cmpAtual?.status || "rascunho") !== "rascunho") return false;
  if(cmpPodeOperar()) return true;


  return (cmpSoSesmt() || cmpSoCriarPedido()) && (!_cmpAtual?.id || _cmpAtual.criado_por === usuarioAtual?.id);
}
function abrirFichaPedido(p){
  _cmpAtual = p; _cmpEditId = p.id || null; cmpLigarModo(null);
  const novo = !p.id;
  $("cmp-painel").style.display = "none"; $("cmp-ficha").style.display = "";
  $("cmp-ficha-titulo").textContent = novo ? "Novo pedido" : `${p.numero} · ${p.fornecedor?.razao_social || cmpForn(p.fornecedor_id) || "sem fornecedor"}`;
  const ed = cmpEditavel();
  cmpFornGarantirOpcao(p); $("cmp-forn").dataset.limpo = "";
  $("cmp-forn").value = p.fornecedor_id || ""; $("cmp-data").value = p.data_pedido || hojeISO(); $("cmp-prev").value = p.previsao_entrega || "";
  $("cmp-cond").value = p.condicao_pagamento || ""; $("cmp-local").value = p.local_entrega || "base";
  $("cmp-obra").value = p.obra_id || ""; $("cmp-equip").value = p.equipamento_id || ""; $("cmp-centro").value = p.centro_custo_id || "";
  $("cmp-frete").value = p.frete ?? 0; $("cmp-desc").value = p.desconto ?? 0; $("cmp-obs").value = p.observacoes || "";

  if($("cmp-emergencial")){ $("cmp-emergencial").checked = !!p.compra_emergencial; $("cmp-emergencial-campo").hidden = !_cmpS75g; }

  if($("cmp-icms-st")){ $("cmp-icms-st").value = p.icms_st ?? 0; $("cmp-outras").value = p.outras_despesas ?? 0;
    $("cmp-icms-st-campo").hidden = !_cmpS72a; $("cmp-outras-campo").hidden = !_cmpS72a; }
  $("cmp-ficha").querySelectorAll(".odoo-tab[data-tab=cabecalho] input, .odoo-tab[data-tab=cabecalho] select, .odoo-tab[data-tab=cabecalho] textarea").forEach(el => el.disabled = !ed);


  ["cmp-cond", "cmp-frete", "cmp-desc", "cmp-icms-st", "cmp-outras"].forEach(id => { if($(id)) $(id).disabled = !ed; });
  if($("cmp-fin-campos")) $("cmp-fin-campos").style.display = ed || (typeof podeVerContasPagar === "function" && podeVerContasPagar()) ? "" : "none";

  const tipo0 = cmpTipoInicial(p, _cmpItens);
  $("cmp-tipo").value = tipo0; $("cmp-tipo").dataset.prev = tipo0;
  _cmpRatPadrao = [];

  _cmpRatPed = (p._ratPed || []).map(l => ({ ...l })); _cmpRatPedDirty = !!p._ratPedDirty; _cmpRd = null;
  if($("cmp-rd-modal")) $("cmp-rd-modal").style.display = "none";
  cmpDestCabDefinir(tipo0 === "aplicacao_direta" ? (_cmpRatPed.length ? "varios" : (cmpDestCabDosItens() || cmpDestCabDoPedido(p, tipo0))) : "");
  cmpNfKmPreparar(p);
  $("cmp-doc-aux").value = p.documento_auxiliar || ""; $("cmp-doc-aux").disabled = !(ed || cmpNfKmPode(p)); cmpDocAuxConferir();
  cmpPeriodoRender("cmp-periodo-aviso", []);
  cmpFornAtualizar("cmp-forn");

  $("cmp-resp-receb").value = p.responsavel_recebimento_id || "";
  $("cmp-resp-receb").disabled = !(ed || cmpPodeTrocarResp());
  $("cmp-itens-add").style.display = ed ? "" : "none";
  _cmpRecsAtual = []; _cmpRecsDe = null; _cmpTitsAtual = []; _cmpTitsDe = null;

  if($("btn-cmp-prod-novo")) $("btn-cmp-prod-novo").style.display = ed && cmpPodeCadastrarProduto() ? "" : "none";
  if($("btn-cmp-srv-novo")) $("btn-cmp-srv-novo").style.display = ed && cmpPodeCadastrarProduto() ? "" : "none";
  if($("cmp-prod-sem-cadastro")) $("cmp-prod-sem-cadastro").style.display = ed && !cmpPodeCadastrarProduto() ? "" : "none";
  cmpItensAddEstado();
  _cmpRatPadrao = []; _cmpRatPadraoFr = null; _cmpRatPadraoOnde = ""; _cmpRat = null; cmpRatPadraoTxt();
  cmpCabVisibilidade();
  if($("cmp-rat-modal")) $("cmp-rat-modal").style.display = "none";
  _cmpCotacoes = []; _cmpCotEdit = null; _cmpConfAtual = { lista: [], pode: false, etapa: null, carregado: false };
  if($("cmp-cot-form")) $("cmp-cot-form").style.display = "none";
  $("cmp-alcada-info").textContent = cmpSoSesmt()
    ? "Compras do SESMT: o pedido leva só EPI e uniforme do catálogo. Depois de salvo, Compras envia para aprovação (alçada e dono do custo)."
    : cmpSoCriarPedido()
    ? "Você cria o pedido e envia o rascunho que criou para aprovação; a aprovação é de Compras (alçada) e do dono do custo."
    : cmpPodeOperar()
    ? `Sua alçada de aprovação: ${cmpAlcadaTxt()}. A aprovação de compras é do aprovador definido pela diretoria; pedido acima do limite pede também a diretoria; cada obra, TAG ou centro com item de aplicação direta pede o dono do custo (engenheiro responsável da obra, gestor de manutenção ou de frota, responsável do centro). Reposição de estoque só pede a aprovação de compras.`
    : cmpPodeReceber()
    ? `Você recebe notas e abre requisições; a aprovação é do comprador e do dono do custo.`
    : `Você vê este pedido porque é dono do custo de um destino dele. Confira os itens e use "Assinar" para a sua chave.`;
  _cmpAprovAtual = { pend: [], assinadas: [], carregado: false };
  cmpRenderFaltaAssinar();
  cmpAtualizarStatusbar(p.status || "rascunho");
  cmpAtualizarChips();
  cmpAtualizarBotoes();
  renderItensPedido();
  if(!novo) cmpCarregarAprovacoes(p.id);
  cmpPeriodoAvisoPedido();
  const setSb = (id, n) => { const b = $(id); if(b){ b.querySelector(".sb-num").textContent = n || 0; b.classList.toggle("zero", !n); } };
  setSb("sb-cmp-itens", _cmpItens.length); setSb("sb-cmp-rec", 0); setSb("sb-cmp-tit", 0); setSb("sb-cmp-anexos", 0); setSb("sb-cmp-cot", 0);
  $("cmp-rec-lista").innerHTML = `<p class="vazio">${novo ? "Salve o pedido para receber." : "Carregando…"}</p>`;
  $("cmp-tit-lista").innerHTML = `<p class="vazio">—</p>`;
  if($("cmp-cot-lista")) $("cmp-cot-lista").innerHTML = `<p class="vazio">${novo ? "Salve o pedido para registrar cotações." : "Carregando…"}</p>`;
  cmpAnxPreparar(novo);
  if(!novo){ cmpCarregarFilhas(p.id); cmpCarregarAnexosPedido(p.id); cmpCarregarCotacoes(p.id); }
  if(!novo && typeof montarHistorico === "function") montarHistorico("pedidos_compra", p.id, "cmp-chatter");
  else if(typeof ocultarHistorico === "function") ocultarHistorico("cmp-chatter");
  cmpRenderQuemFez(novo ? null : p);
  cmpRascOferecer(p);
  ativarTabPedido(novo ? "cabecalho" : (_cmpItens.length ? "itens" : "cabecalho"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function cmpAtualizarStatusbar(st){
  document.querySelectorAll("#cmp-statusbar .stage").forEach(el => {
    el.classList.remove("atual","passada","cancelada");
    const i = CMP_STAGES.indexOf(st), j = CMP_STAGES.indexOf(el.dataset.status);
    if(st === "cancelado") return;
    if(j === i) el.classList.add("atual"); else if(j < i) el.classList.add("passada");
  });
  $("cmp-statusbar").title = st === "cancelado" ? "Pedido cancelado" : "Status do pedido";
}

function cmpPedIcmsSt(){ return _cmpS72a ? Number($("cmp-icms-st")?.value || 0) : 0; }
function cmpPedOutras(){ return _cmpS72a ? Number($("cmp-outras")?.value || 0) : 0; }
function cmpAtualizarChips(){
  const p = _cmpAtual; if(!p) return;
  const total = cmpSomaItens(_cmpItens) + cmpSomaIpi(_cmpItens) + Number($("cmp-frete").value || 0) - Number($("cmp-desc").value || 0)
    + cmpPedIcmsSt() + cmpPedOutras();
  cmpRenderRodapeItens();
  $("cmp-chip-num").textContent = p.numero || "(novo)";
  const chOdoo = $("cmp-chip-odoo");
  if(chOdoo){ const ext = p.codigo_externo_origem === "odoo"; chOdoo.style.display = ext ? "" : "none";
    if(ext) $("cmp-chip-odoo-txt").textContent = p.codigo_externo + (p.comprador_externo ? " · comprador " + p.comprador_externo : ""); }
  cmpFreteChip(p);
  const fornSel = $("cmp-forn").value;
  $("cmp-chip-forn").textContent = cmpForn(fornSel) || (fornSel && fornSel === p.fornecedor_id ? p.fornecedor?.razao_social : "") || "—";

  const dv = $("cmp-dest-custo")?.value || "", obraEnt = dv.startsWith("obra:") ? dv.slice(5) : $("cmp-obra").value;
  $("cmp-chip-entrega").textContent = $("cmp-local").value === "obra" ? "Obra " + (cmpObra(obraEnt) || "?") : "Base Itabira";
  const custo = cmpCustoPedidoAberto();
  $("cmp-chip-custo").textContent = custo.txt;
  $("cmp-chip-custo").closest(".chip").title = custo.title || "Onde o custo cai: o destino de cada item (obra, TAG, setor ou acessório); reposição de estoque, na saída do almoxarifado.";
  $("cmp-chip-total").textContent = brl(total);
  $("cmp-chip-prev").textContent = dataBR($("cmp-prev").value) || "—";
  const nPend = _cmpAprovAtual.carregado ? _cmpAprovAtual.pend.length : null;
  $("cmp-chip-aprov").textContent = p.status === "cancelado" ? "Cancelado" : p.aprovador ? `${p.aprovador.nome}${p.aprovado_em ? " · " + dataBR(String(p.aprovado_em).slice(0, 10)) : ""}`
    : p.status === "aguardando_aprovacao" ? (nPend ? `falta ${nPend} assinatura${nPend > 1 ? "s" : ""}` : "aguardando") : "—";
  if($("cmp-chip-tipo")){
    const tipo = cmpTipoCab(), misto = new Set(_cmpItens.map(cmpItemTipo)).size > 1;
    $("cmp-chip-tipo").textContent = (tipo ? CMP_TIPO_LBL[tipo] : (cmpTipoResumo(_cmpItens) || "—")) + (misto ? ` · misto (${cmpTipoResumo(_cmpItens)})` : "");
  }

  const chEt = $("cmp-chip-etapa");
  if(chEt){ const et = p.id ? ((_cmpConfAtual.etapa && _cmpConfAtual.etapa.etapa) || cmpEtapa(p)) : "rascunho"; chEt.textContent = (CMP_ETAPA[et] || {}).label || et; }
  cmpAtualizarChipConferencia();
  cmpPeriodoAvisoPedidoD();
}




function cmpNfKmPode(p){ return !!p?.id && _cmpS56 && cmpPodeOperar() && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) && p.status !== "cancelado"; }
function cmpNfKmPreparar(p){
  const nf = $("cmp-nf-inf");
  if(nf){
    nf.closest(".campo").style.display = _cmpS56 ? "" : "none";
    nf.value = p.nf_informada || ""; nf.disabled = !cmpNfKmPode(p);
    nf.title = p.id ? "Número da NF que o fornecedor já informou; a busca e a coluna NF passam a achar o pedido por ele." : "Salve o pedido para informar a NF.";
  }
  cmpKmAtualizar();
}
async function cmpKmAtualizar(manterData){
  cmpOsAtualizar();
  const campo = $("cmp-km-campo"), inp = $("cmp-km"), dica = $("cmp-km-dica"); if(!campo || !inp) return;
  const p = _cmpAtual, eqId = $("cmp-equip").value, eq = _cmpEqMap[eqId];
  const veic = _cmpS56 && !!p && !!eq && ["veiculo", "caminhao"].includes(eq.tipo);
  campo.style.display = veic ? "" : "none";
  if(!veic) return;
  const salvo = !!p.id && p.equipamento_id === eqId;
  inp.value = salvo && p.km_informado != null ? p.km_informado : "";
  inp.disabled = !(salvo && cmpNfKmPode(p));

  const inpData = $("cmp-km-data");
  if(inpData){ if(manterData !== true) inpData.value = (salvo && p.km_data) || p.data_pedido || ""; inpData.max = hojeISO(); inpData.disabled = inp.disabled; }
  if(dica) dica.textContent = salvo ? "…" : "Salve o pedido com esta TAG para informar o km.";
  if(!salvo || !dica) return;

  const dServ = (inpData && inpData.value) || hojeISO();
  const base = () => sb.from("equipamento_leituras").select("km,data,origem,origem_id").eq("equipamento_id", eqId).not("km", "is", null);
  const [rTodas, rAntes] = await Promise.all([
    base().order("km", { ascending: false }).limit(5),
    base().lte("data", dServ).order("km", { ascending: false }).limit(5)
  ]);
  if(_cmpAtual !== p || $("cmp-equip").value !== eqId) return;
  const fora = l => !(l.origem === "compra" && l.origem_id === p.id);
  const ult = (rTodas.error ? [] : (rTodas.data || [])).find(fora);
  const antes = (rAntes.error ? [] : (rAntes.data || [])).find(fora);
  if(!ult){ dica.textContent = "sem leitura de km anterior"; return; }
  dica.textContent = antes && (antes.km !== ult.km || antes.data !== ult.data)
    ? `até ${dataBR(dServ)}: ${num(antes.km)} km (${dataBR(antes.data)}) · mais alto: ${num(ult.km)} km em ${dataBR(ult.data)}`
    : `último: ${num(ult.km)} km em ${dataBR(ult.data)}`;
}
async function cmpSalvarNfInformada(){
  const p = _cmpAtual, inp = $("cmp-nf-inf"); if(!p?.id || !inp || inp.disabled) return;
  const v = inp.value.trim();
  if(v === String(p.nf_informada || "")) return;
  if(v.length > 60){ aviso("app-aviso", "A NF informada tem até 60 caracteres.", "erro"); return; }
  const { data, error } = await sb.rpc("pedido_definir_nf", { p_id: p.id, p_nf: v });
  if(error){ aviso("app-aviso", "NF não gravada: " + cmpMsgErro(error), "erro"); inp.value = p.nf_informada || ""; return; }
  p.nf_informada = data || null;
  const m = _cmpPedidos.find(x => x.id === p.id); if(m) m.nf_informada = p.nf_informada;
  aviso("app-aviso", p.nf_informada ? `NF ${p.nf_informada} informada no pedido ${p.numero}.` : `NF informada removida do pedido ${p.numero}.`, "ok");
  if(typeof montarHistorico === "function") montarHistorico("pedidos_compra", p.id, "cmp-chatter");
}



const cmpDocAuxChave = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^0+(?=.)/, "");
function cmpDocAuxDica(valor, outros){
  const k = cmpDocAuxChave(valor);
  if(!k) return outros.length ? "Este fornecedor costuma usar documento auxiliar. Confira se este pedido tem um." : "";
  const rep = outros.filter(o => cmpDocAuxChave(o.documento_auxiliar) === k).map(o => o.numero);
  return rep.length ? `Atenção: este número já está no ${rep.slice(0, 3).join(", ")}${rep.length > 3 ? ` e em mais ${rep.length - 3}` : ""}.` : "";
}
async function cmpDocAuxConferir(){
  const dica = $("cmp-doc-aux-dica"), inp = $("cmp-doc-aux"), p = _cmpAtual; if(!dica || !inp) return;
  const forn = $("cmp-forn").value || p?.fornecedor_id, mostrar = t => { dica.textContent = t; dica.classList.toggle("txt-perigo", t.startsWith("Atenção")); };
  if(!forn || !p || p.status === "cancelado"){ mostrar(""); return; }
  let q = sb.from("pedidos_compra").select("id,numero,documento_auxiliar").eq("fornecedor_id", forn).neq("status", "cancelado").not("documento_auxiliar", "is", null);
  if(p.id) q = q.neq("id", p.id);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(1000);
  if(_cmpAtual !== p || ($("cmp-forn").value || p.fornecedor_id) !== forn) return;
  mostrar(error ? "" : cmpDocAuxDica(inp.value, data || []));
}
async function cmpDocAuxMudou(){
  const p = _cmpAtual, inp = $("cmp-doc-aux"); if(!p || !inp || inp.disabled) return;
  if(!cmpEditavel()){
    const v = inp.value.trim();
    if(v !== String(p.documento_auxiliar || "")){
      const { data, error } = await sb.rpc("pedido_definir_documento_auxiliar", { p_id: p.id, p_doc: v });
      if(error){ aviso("app-aviso", "Documento auxiliar não gravado: " + cmpMsgErro(error), "erro"); if(_cmpAtual === p) inp.value = p.documento_auxiliar || ""; return; }
      p.documento_auxiliar = data || null;
      const m = _cmpPedidos.find(x => x.id === p.id); if(m) m.documento_auxiliar = p.documento_auxiliar;
      aviso("app-aviso", p.documento_auxiliar ? `Documento auxiliar ${p.documento_auxiliar} informado no pedido ${p.numero}.` : `Documento auxiliar removido do pedido ${p.numero}.`, "ok");
      if(typeof montarHistorico === "function") montarHistorico("pedidos_compra", p.id, "cmp-chatter");
    }
  }
  if(_cmpAtual === p) cmpDocAuxConferir();
}
async function cmpSalvarKm(){
  const p = _cmpAtual, inp = $("cmp-km"); if(!p?.id || !inp || inp.disabled || inp.value === "") return;
  const km = Number(inp.value);
  if(!(km >= 0)){ aviso("app-aviso", "Informe o km do veículo (número maior ou igual a zero).", "erro"); return; }

  const dServ = $("cmp-km-data")?.value || p.data_pedido || hojeISO();
  if(dServ > hojeISO()){ aviso("app-aviso", "A data do serviço não pode ser futura.", "erro"); return; }
  const dSalva = p.km_data || p.data_pedido || "";
  if(p.km_informado != null && Number(p.km_informado) === km && dServ === dSalva) return;
  const { data, error } = await sb.rpc("pedido_registrar_km", { p_id: p.id, p_km: km, p_data: dServ });
  if(error){ aviso("app-aviso", "km não gravado: " + cmpMsgErro(error), "erro"); inp.value = p.km_informado ?? ""; if($("cmp-km-data")) $("cmp-km-data").value = dSalva; return; }
  p.km_informado = data ?? km; p.km_data = dServ;
  const m = _cmpPedidos.find(x => x.id === p.id); if(m){ m.km_informado = p.km_informado; m.km_data = p.km_data; }
  aviso("app-aviso", `km ${num(p.km_informado)} em ${dataBR(dServ)} registrado na TAG ${cmpEq(p.equipamento_id)} (leitura de compra).`, "ok");
  cmpKmAtualizar();
  if(typeof montarHistorico === "function") montarHistorico("pedidos_compra", p.id, "cmp-chatter");
}





function cmpOsOn(p){ return !!p && Object.prototype.hasOwnProperty.call(p, "manutencao_id"); }
const CMP_OS_ST = { agendada: "aberta", em_andamento: "em execução", concluida: "concluída", cancelada: "cancelada" };
let _cmpOsDe = null;
async function cmpOsAtualizar(){
  const p = _cmpAtual, campo = $("cmp-os-campo"), sel = $("cmp-os"), dica = $("cmp-os-dica");
  const on = cmpOsOn(p), lig = on && !!p.manutencao_id;
  if($("cmp-chip-os")) $("cmp-chip-os").style.display = lig ? "" : "none";
  if($("sb-cmp-os")) $("sb-cmp-os").style.display = lig ? "" : "none";
  if(!campo || !sel) return;
  const eqId = $("cmp-equip").value;
  campo.style.display = on && (eqId || lig) ? "" : "none";
  if(!on || !(eqId || lig)) return;
  const salvo = !!p.id && p.equipamento_id === eqId, eqBusca = lig ? p.equipamento_id : eqId;
  const [ab, at] = await Promise.all([
    sb.from("manutencoes").select("id,numero,status,descricao").eq("equipamento_id", eqBusca).in("status", ["agendada", "em_andamento"]).order("created_at", { ascending: false }),
    lig ? sb.from("manutencoes").select("id,numero,status,descricao").eq("id", p.manutencao_id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  if(_cmpAtual !== p) return;
  const lista = ab.error ? [] : (ab.data || []), atual = at.data || null;
  if(atual && !lista.some(o => o.id === atual.id)) lista.unshift(atual);
  const rot = o => `${o.numero} · ${CMP_OS_ST[o.status] || o.status}${o.descricao ? " · " + String(o.descricao).slice(0, 50) : ""}`;
  sel.innerHTML = `<option value="">— sem OS —</option>` + lista.map(o => `<option value="${esc(o.id)}">${esc(rot(o))}</option>`).join("");
  sel.value = p.manutencao_id || "";
  sel.disabled = !(salvo && cmpNfKmPode(p));
  if(dica) dica.textContent = !p.id || !salvo ? "Salve o pedido com esta TAG para ligar a OS." : !lista.length ? "Nenhuma OS aberta ou em execução nesta TAG." : "";
  _cmpOsDe = p.id;
  const ch = $("cmp-chip-os-txt");
  if(ch) ch.innerHTML = atual ? `${linkManutencao(atual.id, atual.numero)} <span class="meta">${esc(CMP_OS_ST[atual.status] || atual.status)}</span>` : lig ? "OS" : "—";
  const b = $("sb-cmp-os");
  if(b){ b.querySelector(".sb-num").textContent = atual ? atual.numero : "—"; b.dataset.os = p.manutencao_id || ""; }
}
async function cmpSalvarOs(){
  const p = _cmpAtual, sel = $("cmp-os"); if(!p?.id || !sel || sel.disabled || !cmpOsOn(p)) return;
  const v = sel.value || null;
  if(v === (p.manutencao_id || null)) return;
  if(!v && !await uiConfirmar({ titulo: "Desligar da OS", texto: "Desligar o pedido da OS? As peças e o serviço recebidos por este pedido saem da aba Materiais da OS (o custo da TAG não muda).", confirmar: "Desligar", perigo: true })){ sel.value = p.manutencao_id || ""; return; }
  if(_cmpAtual !== p){ return; }
  const { error } = await sb.rpc("pedido_ligar_os", { p_pedido_id: p.id, p_manutencao_id: v });
  if(error){ aviso("app-aviso", "OS não ligada: " + cmpMsgErro(error), "erro"); sel.value = p.manutencao_id || ""; return; }
  aviso("app-aviso", v ? `Pedido ${p.numero} ligado à OS: o recebido na TAG entra na aba Materiais dela.` : `Pedido ${p.numero} desligado da OS.`, "ok");
  await abrirPedido(p.id);
}

function cmpKmFaltando(p){
  if(!_cmpS56 || !p || (cmpOsOn(p) && p.manutencao_id) || p.km_informado != null) return false;
  const eq = _cmpEqMap[$("cmp-equip").value];
  if(!eq || !["veiculo", "caminhao"].includes(eq.tipo)) return false;
  return _cmpItens.some(i => {
    const n = i.natureza_id ? _cmpNatMap[i.natureza_id] : null, txt = n ? (n.odoo_nome || n.nome) : (i.natureza || "");
    return cmpNorm(txt).trim().startsWith("manutencao");
  });
}




async function cmpObraPeriodos(ids){
  ids = [...new Set((ids || []).filter(Boolean))];
  const faltam = ids.filter(id => !Object.prototype.hasOwnProperty.call(_cmpObraPeriodo, id));
  if(faltam.length && _cmpObraPeriodoOk){
    const { data, error } = await sb.from("vw_obras_controle").select("id,codigo,data_inicio_ref,data_termino,termino_origem").in("id", faltam);
    if(error){ _cmpObraPeriodoOk = false; if(error.code !== "42703") console.warn("vw_obras_controle (período):", error.message); }
    else { faltam.forEach(id => { _cmpObraPeriodo[id] = null; }); (data || []).forEach(o => { _cmpObraPeriodo[o.id] = o; }); }
  }
  return ids.map(id => _cmpObraPeriodo[id]).filter(Boolean);
}
function cmpSomarDias(iso, n){ const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return dataLocalISO(d); }
const CMP_TERMINO_SUF = { prev: " (prev.)", calc: " (calc.)" };
function cmpPeriodoMsgs(obras, dataDoc, rotulo){
  if(!dataDoc) return [];
  return obras.map(o => {
    if(o.data_inicio_ref && dataDoc < cmpSomarDias(o.data_inicio_ref, -15)) return `Obra ${o.codigo}: início ${dataBR(o.data_inicio_ref)}; ${rotulo} é de ${dataBR(dataDoc)}.`;
    if(o.data_termino && dataDoc > cmpSomarDias(o.data_termino, 30)) return `Obra ${o.codigo}: término ${dataBR(o.data_termino)}${CMP_TERMINO_SUF[o.termino_origem] || ""}; ${rotulo} é de ${dataBR(dataDoc)}.`;
    return null;
  }).filter(Boolean);
}
function cmpPeriodoRender(elId, msgs){
  const el = $(elId); if(!el) return;
  if(!msgs.length){ el.style.display = "none"; el.innerHTML = ""; return; }
  el.innerHTML = `<div class="dist-aviso atencao" title="Data fora do período da obra (início − 15 dias a término + 30 dias): confira o destino. É só um aviso.">${  msgs.map(m => "⚠ " + esc(m)).join("<br>")}</div>`;
  el.style.display = "";
}
async function cmpPeriodoAvisoPedido(){
  const p = _cmpAtual; if(!p || !$("cmp-periodo-aviso")) return;
  const ids = [$("cmp-obra").value, ..._cmpItens.filter(i => i.destino === "obra").map(i => i.obra_id)];
  const obras = await cmpObraPeriodos(ids);
  if(_cmpAtual !== p) return;
  cmpPeriodoRender("cmp-periodo-aviso", cmpPeriodoMsgs(obras, $("cmp-data").value || p.data_pedido, "este pedido"));
}
const cmpPeriodoAvisoPedidoD = debounce(cmpPeriodoAvisoPedido, 300);
async function cmpPeriodoAvisoRec(){
  const r = _cmpRec; if(!r || !$("cmp-rec-periodo-aviso")) return;
  const ids = [r.pedido?.obra_id, ...(r.itens || []).filter(i => i.destino === "obra").map(i => i.obra_id)];
  const obras = await cmpObraPeriodos(ids);
  if(_cmpRec !== r) return;
  cmpPeriodoRender("cmp-rec-periodo-aviso", cmpPeriodoMsgs(obras, $("cmp-rec-data").value || hojeISO(), "este recebimento"));
}
const cmpPeriodoAvisoRecD = debounce(cmpPeriodoAvisoRec, 300);




function cmpDataLocal(ts){ return ts ? dataLocalISO(new Date(ts)) : ""; }
function cmpSomarDiasUteis(iso, n){
  if(!iso) return "";
  const d = new Date(iso + "T12:00:00"); let k = 0;
  while(k < n){ d.setDate(d.getDate() + 1); const s = d.getDay(); if(s !== 0 && s !== 6) k++; }
  return dataLocalISO(d);
}
async function cmpCarregarConferencias(id){
  const [lst, pode, et] = await Promise.all([
    sb.from("vw_compras_conferencias").select("recebimento_id,nf_numero,data_recebimento,confirmado_em,recebido_por_nome,conferido_por_nome,conferido_em,conferencia_obs,exigida,pendente,vencida,dias_uteis,prazo_uteis").eq("pedido_id", id).order("confirmado_em"),
    sb.rpc("compras_pode_conferir", { p_pedido: id }),
    sb.from("vw_compras_pedido_etapa").select("etapa,conferencias_pendentes,conferencias_vencidas,titulos_pendentes,proximo_vencimento").eq("pedido_id", id).maybeSingle()
  ]);
  if(_cmpEditId !== id) return;
  if(lst.error) console.warn("vw_compras_conferencias:", lst.error.message);
  _cmpConfAtual = { lista: lst.error ? [] : (lst.data || []), pode: !pode.error && pode.data === true, etapa: et.error ? null : (et.data || null), carregado: !lst.error };
  cmpAtualizarChips();
  cmpAtualizarBotoes();
}
function cmpAtualizarChipConferencia(){
  const ch = $("cmp-chip-conf"), txt = $("cmp-chip-conf-txt"); if(!ch || !txt) return;
  const p = _cmpAtual, c = _cmpConfAtual;
  const feitas = c.lista.filter(r => !r.pendente), pend = c.lista.filter(r => r.pendente);
  if(!p || !p.id || !c.carregado || (!p.exige_conferencia && !feitas.length)){ ch.style.display = "none"; return; }
  let t;
  if(!c.lista.length) t = "do solicitante, quando o almoxarifado receber";
  else if(pend.length){
    const venc = pend.filter(r => r.vencida && r.exigida).length;
    if(venc) t = `vencida: ${venc} recebimento(s) sem conferência (o pedido seguiu com aviso)`;
    else t = `aguardando o solicitante · até ${dataBR(cmpSomarDiasUteis(cmpDataLocal(pend[0].confirmado_em), Number(pend[0].prazo_uteis || 5)))}`;
  } else {
    const u = feitas[feitas.length - 1];
    t = `conferido por ${u.conferido_por_nome || "?"} em ${dataBR(cmpDataLocal(u.conferido_em))}`;
  }
  txt.textContent = t;
  ch.style.display = "";
}

async function cmpConferirRecebimentos(){
  const pend = _cmpConfAtual.lista.filter(r => r.pendente);
  if(!pend.length || !_cmpConfAtual.pode){ aviso("app-aviso", "Nada a conferir neste pedido.", "erro"); return; }
  const v = await uiPedirValores({ titulo: "Recebi e conferi", texto: `Conferir ${pend.length} recebimento(s) (${pend.map(r => r.nf_numero ? "NF " + r.nf_numero : dataBR(r.data_recebimento)).join(", ")}).`, confirmar: "Conferir",
    campos: [{ id: "obs", rotulo: "Observação (opcional; diga aqui se faltou algo ou veio com defeito)", tipo: "textarea", linhas: 2, valor: "" }] });
  if(!v) return;
  const obs = String(v.obs || "");
  for(const r of pend){
    const { error } = await sb.rpc("recebimento_conferir", { p_id: r.recebimento_id, p_obs: obs || null });
    if(error){ aviso("app-aviso", "Conferência não registrada: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); break; }
  }
  aviso("app-aviso", "Conferência registrada. Obrigado: o pedido segue para o financeiro.", "ok");
  const id = _cmpEditId;
  await cmpFetchPedidos();
  if(id) await abrirPedido(id);
}


async function cmpCarregarAprovacoes(id){
  const [pend, ass] = await Promise.all([
    sb.from("vw_pedidos_aprovacao_pendente").select("aprovacao_id,chave,destino_tipo,destino_id,destino_rotulo,quem_assina,assinantes_nomes,eu_assino,dono_meu,criado_em").eq("pedido_id", id).order("chave").order("criado_em"),
    sb.from("pedido_aprovacoes").select("id,chave,destino_tipo,destino_id,aprovado_em,aprovador:profiles(nome)").eq("pedido_id", id).not("aprovado_em", "is", null).order("aprovado_em")
  ]);
  if(_cmpEditId !== id) return;
  if(pend.error) console.warn("vw_pedidos_aprovacao_pendente:", pend.error.message);
  if(ass.error) console.warn("pedido_aprovacoes:", ass.error.message);
  await cmpCarregarAces((ass.data || []).filter(a => a.destino_tipo === "acessorio").map(a => a.destino_id));
  if(_cmpEditId !== id) return;
  _cmpAprovAtual = { pend: pend.data || [], assinadas: ass.data || [], carregado: true };
  _cmpAprovPend[id] = _cmpAprovAtual.pend.map(a => ({ ...a, pedido_id: id }));
  if(!_cmpAprovPend[id].length) delete _cmpAprovPend[id];
  cmpRenderFaltaAssinar();
  cmpAtualizarChips();
  cmpAtualizarBotoes();
}

function cmpChaveRotulo(a){
  if(a.chave === "alcada") return "aprovação de compras";
  if(a.chave === "diretoria") return "diretoria";
  const d = { destino: a.destino_tipo, obra_id: a.destino_tipo === "obra" ? a.destino_id : null, equipamento_id: a.destino_tipo === "equipamento" ? a.destino_id : null, centro_custo_id: a.destino_tipo === "centro_custo" ? a.destino_id : null,
    destino_acessorio_id: a.destino_tipo === "acessorio" ? a.destino_id : null };
  return "dono do custo · " + cmpDestinoTxt(d);
}
function cmpNomesCurtos(txt, max){
  const n = String(txt || "").split(", ").filter(Boolean);
  if(!n.length) return "ninguém ativo";
  return n.length > max ? n.slice(0, max).join(", ") + ` e mais ${n.length - max}` : n.join(", ");
}

function cmpRenderFaltaAssinar(){
  const el = $("cmp-aprov-falta"); if(!el) return;
  const p = _cmpAtual, a = _cmpAprovAtual;
  if(!p || p.status !== "aguardando_aprovacao" || !a.carregado){ el.style.display = "none"; el.innerHTML = ""; return; }
  const pend = a.pend.map(k => `<li><strong>${esc(k.quem_assina || k.chave)}</strong>: ${esc(cmpNomesCurtos(k.assinantes_nomes, 4))}${k.eu_assino ? ' <span class="tag verde">você assina</span>' : ""}</li>`).join("");
  const feitas = a.assinadas.map(k => `${esc(cmpChaveRotulo(k))} (${esc(k.aprovador?.nome || "—")}${k.aprovado_em ? ", " + dataBR(String(k.aprovado_em).slice(0, 10)) : ""})`).join("; ");
  el.innerHTML = `<div class="con-alerta"><span class="con-alerta-icone">✍️</span><div>
    <strong>${a.pend.length ? "Falta assinar" : "Nenhuma chave pendente"}</strong>${a.pend.length ? `<ul>${  pend}</ul>` : ""}
    ${feitas ? `<div class="meta">Assinado: ${feitas}</div>` : ""}</div></div>`;
  el.style.display = "";
}
function cmpAtualizarBotoes(){
  const st = _cmpAtual?.status || "rascunho", novo = !_cmpEditId, pode = cmpPodeOperar();


  const pend = _cmpAprovAtual.carregado ? _cmpAprovAtual.pend : [], minhas = pend.filter(k => k.eu_assino);
  const podeAprovar = st === "aguardando_aprovacao" && minhas.length > 0 && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura());
  const bAp = $("btn-cmp-aprovar");
  if(bAp && podeAprovar){
    const fecha = minhas.length === pend.length;
    bAp.textContent = fecha ? "Aprovar" : "Assinar";
    bAp.title = (fecha ? "Assina e aprova o pedido: " : "Assina a sua chave (o pedido continua aguardando as outras): ") + minhas.map(k => k.quem_assina).join("; ");
  }
  const leitura = typeof ehSomenteLeitura === "function" && ehSomenteLeitura();

  const dirSemRec = _cmp133 && !leitura && usuarioAtual?.cargo === "diretor" && !!_cmpEditId && _cmpRecsDe === _cmpEditId
    && !(_cmpRecsAtual || []).some(r => r.status !== "cancelado");
  const soCriar = cmpSoCriarPedido() && cmpEditavel();
  const mostra = { "btn-cmp-salvar": (pode && st === "rascunho") || (cmpSoSesmt() && cmpEditavel()) || soCriar,

    "btn-cmp-enviar-aprov": (pode || soCriar) && st === "rascunho" && !novo, "btn-cmp-aprovar": podeAprovar,
    "btn-cmp-cotacao": pode && st === "rascunho" && !novo && !leitura,
    "btn-cmp-conferir": !novo && !leitura && _cmpConfAtual.pode && _cmpConfAtual.lista.some(r => r.pendente),
    "btn-cmp-enviado": pode && st === "aprovado", "btn-cmp-receber": cmpPodeReceber() && cmpPodeLancarNf() && ["aprovado","enviado","parcialmente_recebido"].includes(st),
    "btn-cmp-receber-material": cmpPodeReceber() && ["aprovado","enviado","parcialmente_recebido"].includes(st) && cmpMateriaisPendentes().length > 0,
    "btn-cmp-receber-servico": cmpPodeReceberServico(),
    "btn-cmp-duplicar": !novo && !leitura && (pode || cmpSoSesmt() || cmpSoCriarPedido()),
    "btn-cmp-pdf": !novo && st !== "cancelado", "btn-cmp-voltar-rascunho": pode && (st === "em_cotacao" || (["aguardando_aprovacao","aprovado"].includes(st) && usuarioAtual?.cargo === "diretor") || (st === "enviado" && dirSemRec)),
    "btn-cmp-reabrir": !novo && st === "cancelado" && dirSemRec,
    "btn-cmp-pdf-sem-valor": !novo && st !== "cancelado" && st !== "em_cotacao",
    "btn-cmp-cancelar": pode && !novo && !["recebido","cancelado"].includes(st),

    "btn-cmp-corrigir-forn": !novo && !leitura && cmpPodeCorrigirForn() && !["rascunho","cancelado"].includes(st)
      && _cmpTitsDe === _cmpEditId && !(_cmpTitsAtual || []).some(t => t.exportado_em) && !(_cmpRecsAtual || []).some(r => r.nota_compra_id) };

  const frete = !!_cmpAtual?.viagem_id;
  if(frete){ mostra["btn-cmp-receber"] = false; mostra["btn-cmp-receber-material"] = false; mostra["btn-cmp-receber-servico"] = false; }
  mostra["btn-cmp-receber-frete"] = frete && !novo && cmpPodeLancarNf() && ["aprovado","enviado"].includes(st);
  Object.entries(mostra).forEach(([id, on]) => { const b = $(id); if(b) b.style.display = on ? "" : "none"; });

  const bPdf = $("btn-cmp-pdf");
  if(bPdf){
    bPdf.textContent = st === "em_cotacao" ? "Solicitação de cotação" : "PDF do pedido";
    bPdf.title = st === "em_cotacao" ? "Solicitação de cotação (sem valores): itens, quantidades, prazo e condição desejados" : "";
  }
}
function ativarTabPedido(nome){
  document.querySelectorAll("#cmp-notebook button").forEach(b => b.classList.toggle("ativo", b.dataset.tab === nome));
  document.querySelectorAll("#cmp-ficha .odoo-tab").forEach(t => t.classList.toggle("ativa", t.dataset.tab === nome));
  if(nome === "itens") $("cmp-itens")?.querySelectorAll("textarea.cmp-it").forEach(cmpCrescerTextarea);
}
async function cmpCarregarFilhas(id){
  const bLanc0 = $("btn-cmp-lancar-nf"); if(bLanc0){ bLanc0.style.display = "none"; bLanc0.dataset.rec = ""; }
  const [rec, tit] = await Promise.all([
    sb.from("recebimentos").select("id,nota_compra_id,status,tipo,nf_numero,nf_serie,nf_chave,nf_data_emissao,fornecedor_id,data_recebimento,total_nf,frete," + (_cmpS72a ? "icms_st,outras_despesas," : "") + "vencimento,parcelas,observacoes,duplicatas,itens:recebimento_itens(id,descricao,unidade,quantidade_aceita,valor_unitario_nf,destino,obra_id,equipamento_id,centro_custo_id,destino_acessorio_id,produto_id,movimentacao_estoque_id,pedido_item_id),anexos:recebimento_anexos(id,nome,storage_path)").eq("pedido_id", id).order("data_recebimento", { ascending: false }),
    sb.from("titulos_pagar").select("*, recebimento:recebimentos!inner(pedido_id)").eq("recebimento.pedido_id", id).order("vencimento"),
    cmpCarregarConferencias(id)
  ]);
  if(_cmpEditId !== id) return;
  const setSb = (bid, n) => { const b = $(bid); if(b){ b.querySelector(".sb-num").textContent = n || 0; b.classList.toggle("zero", !n); } };
  const recs = rec.data || [];
  const nc = await ntcDoPedido(recs);
  if(_cmpEditId !== id) return;
  if(nc.error && !tit.error) tit.error = nc.error;
  const tits = [...(tit.data || []), ...nc.titulos].sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
  _cmpRecsAtual = recs;
  _cmpTitsAtual = tits; _cmpTitsDe = tit.error ? null : id;
  _cmpRecsDe = rec.error ? null : id; cmpAtualizarBotoes();
  setSb("sb-cmp-rec", recs.length); setSb("sb-cmp-tit", tits.length);


  const verTit = typeof podeVerContasPagar === "function" && podeVerContasPagar() && !tit.error;
  const titsPorRec = {}; recs.forEach(r => { titsPorRec[r.id] = tits.filter(t => t.recebimento_id === r.id || (r.nota_compra_id && t.nota_compra_id === r.nota_compra_id)); });
  const acoesRec = r => {
    if(r.status !== "confirmado") return "";
    const ts = titsPorRec[r.id] || [], b = [];
    if(verTit && cmpPodeLancarNf() && !ts.length && !r.nota_compra_id) b.push(`<button type="button" class="btn-sec btn-sm cmp-rec-lancar" data-rec="${esc(r.id)}" title="Lança a NF deste recebimento (número, chave, vencimentos ou XML) e gera os títulos a pagar">Lançar NF</button>`);
    if(!r.nota_compra_id && cmpPodeEstornar() && !ts.some(t => t.exportado_em)) b.push(`<button type="button" class="btn-sec btn-sm cmp-rec-estornar" data-rec="${esc(r.id)}" title="Desfaz este recebimento: devolve o estoque, apaga os títulos ainda não exportados e o pedido volta a aguardar o recebimento" style="color:var(--perigo-txt);">Estornar</button>`);
    if(r.nota_compra_id) b.push(`<span class="tag azul" title="Para estornar ou corrigir o valor, desfaça antes o lançamento da NF na aba Financeiro">NF de vários pedidos</span>`);
    return b.join(" ");
  };

  const moverItem = (r, i) => r.status === "confirmado" && r.tipo !== "servico" && !cmpProdutoEhServico(i) && cmpPodeMoverEstoque() && i.produto_id && !i.movimentacao_estoque_id
    && i.destino && !["estoque", "acessorio"].includes(i.destino) && Number(i.quantidade_aceita || 0) > 0 && !(titsPorRec[r.id] || []).some(t => t.exportado_em)
    ? ` <button type="button" class="btn-sec btn-sm cmp-rec-mover" data-rec="${esc(r.id)}" data-item="${esc(i.id)}" title="Passa este item para o estoque: entrada com o custo da NF e o custo sai do destino atual">Mover para estoque</button>` : "";

  const corrigirValor = (r, i) => r.status === "confirmado" && i.pedido_item_id && !r.nota_compra_id && cmpPodeMoverEstoque() && !(titsPorRec[r.id] || []).some(t => t.exportado_em)
    && !(Array.isArray(r.duplicatas) && r.duplicatas.length)
    ? ` <button type="button" class="btn-sec btn-sm cmp-rec-valor" data-rec="${esc(r.id)}" data-item="${esc(i.id)}" title="Corrige o valor unitário deste item no pedido, no recebimento, na entrada do estoque e nos títulos ainda não exportados">Corrigir valor</button>` : "";

  const bLanc = $("btn-cmp-lancar-nf");
  const semNf = verTit && cmpPodeLancarNf() ? recs.filter(r => r.status === "confirmado" && !r.nota_compra_id && !(titsPorRec[r.id] || []).length) : [];
  if(bLanc){ bLanc.style.display = semNf.length ? "" : "none"; bLanc.dataset.rec = semNf.length ? semNf[semNf.length - 1].id : ""; }
  $("cmp-rec-lista").innerHTML = rec.error ? `<p class="vazio">Erro: ${esc(rec.error.message)}</p>` : !recs.length ? `<p class="vazio">Nenhum recebimento. Use "Receber material" ou "Receber NF" quando a mercadoria chegar.</p>` :
    recs.map(r => `<div class="card compacto" style="margin-bottom:10px;"><div class="lista-topo compacta"><h3>${r.tipo === "servico" ? "Serviço" : "NF"} ${esc(r.nf_numero || (r.tipo === "servico" ? "" : "—"))}${r.nf_serie ? "/" + esc(r.nf_serie) : ""}${r.status === "confirmado" && r.nf_numero && verTit && !(titsPorRec[r.id] || []).length ? ' <span class="meta">(anotada)</span>' : ""} <span class="meta">recebid${r.tipo === "servico" ? "o" : "a"} em ${dataBR(r.data_recebimento)}</span>${CMP_REC_TIPO[r.tipo] ? ` <span class="tag ${esc(CMP_REC_TIPO[r.tipo][1])}">${esc(CMP_REC_TIPO[r.tipo][0])}</span>` : ""}${r.status === "confirmado" && verTit && !(titsPorRec[r.id] || []).length ? ' <span class="tag ambar">aguardando NF</span>' : ""}</h3>
      <span style="margin-left:auto;">${  acoesRec(r)} ${r.status === "confirmado" ? '<span class="tag verde">Confirmado</span>' : r.status === "cancelado" ? '<span class="tag cinza">Cancelado</span>' : '<span class="tag ambar">Conferindo</span>'} <strong>${brl(r.total_nf)}</strong></span></div>
      <table><thead><tr><th>Item</th><th class="num">Qtd</th><th class="num">Unit.</th><th>Destino</th></tr></thead><tbody>${(r.itens || []).map(i => `<tr><td>${esc(semCodOdoo(i.descricao))}</td><td class="num">${num(i.quantidade_aceita)}</td><td class="num">${cmpBrl4(i.valor_unitario_nf)}${  corrigirValor(r, i)}</td><td class="meta">${esc(cmpDestinoTxt(i))}${  moverItem(r, i)}</td></tr>`).join("")}</tbody></table>
      ${r.observacoes ? `<p class="meta" style="margin:6px 0 0;">${esc(r.observacoes)}</p>` : ""}
      ${cmpConferenciaLinha(r.id)}
      ${(r.anexos || []).length ? `<div class="meta" style="margin-top:6px;">📎 ${r.anexos.map(a => `<a href="#" class="cmp-anexo" data-path="${esc(a.storage_path)}" data-nome="${esc(a.nome)}">${esc(a.nome)}</a>`).join(" · ")}</div>` : ""}</div>`).join("");
  $("cmp-rec-lista").querySelectorAll(".cmp-anexo").forEach(a => a.addEventListener("click", e => { e.preventDefault(); cmpAbrirAnexo(a.dataset.path, a.dataset.nome); }));
  $("cmp-rec-lista").querySelectorAll(".cmp-rec-lancar").forEach(b => b.addEventListener("click", () => abrirLancarNf(b.dataset.rec)));
  $("cmp-rec-lista").querySelectorAll(".cmp-rec-estornar").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => cmpEstornarRecebimento(b.dataset.rec))));
  $("cmp-rec-lista").querySelectorAll(".cmp-rec-mover").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => cmpMoverParaEstoque(b.dataset.rec, b.dataset.item))));
  $("cmp-rec-lista").querySelectorAll(".cmp-rec-valor").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => cmpCorrigirValorItem(b.dataset.rec, b.dataset.item))));
  cmpAtualizarChipFinanceiro(recs, tit.error ? [] : tits);
  $("cmp-tit-lista").innerHTML = (nc.notas.length ? ntcNotasHTML(nc.notas, tits, id) : "") + (!podeVerContasPagar() ? `<p class="vazio">Os títulos deste pedido ficam em Contas a pagar; seu perfil não tem acesso a esse módulo.</p>` : tit.error ? `<p class="vazio">Erro: ${esc(tit.error.message)}</p>` : !tits.length ? `<p class="vazio">Nenhum título. Eles nascem no recebimento da NF quando há vencimento informado.</p>` :
    `<div class="tabela-rola"><table><thead><tr><th>Vencimento</th><th>NF</th><th>Parcela</th><th class="num">Valor</th><th>Exportado ao financeiro</th></tr></thead><tbody>${tits.map(t => `<tr><td><strong>${dataBR(t.vencimento)}</strong></td><td>${esc(t.nf_numero || "—")}</td><td>${esc(t.parcela)}/${esc(t.total_parcelas)}</td><td class="num">${brl(t.valor)}${t.nota_compra_id ? ' <span class="meta">da nota toda</span>' : ""}</td><td>${t.exportado_em ? `<span class="tag verde">${dataBR(String(t.exportado_em).slice(0, 10))}</span>` : '<span class="tag ambar">pendente</span>'}</td></tr>`).join("")}</tbody></table></div>`);
  ntcLigarNotas($("cmp-tit-lista"), nc.notas, id);
}


function cmpConferenciaLinha(recId){
  const c = _cmpConfAtual.lista.find(x => x.recebimento_id === recId);
  if(!c) return "";
  if(!c.pendente) return `<div class="meta" style="margin-top:6px;">✔ Conferido por <strong>${esc(c.conferido_por_nome || "?")}</strong> em ${dataBR(cmpDataLocal(c.conferido_em))}${c.conferencia_obs ? " · " + esc(c.conferencia_obs) : ""}</div>`;
  if(!c.exigida) return `<div class="meta" style="margin-top:6px;">Conferência do solicitante opcional (reposição do estoque).</div>`;
  return c.vencida
    ? `<div class="meta txt-perigo" style="margin-top:6px;">Sem conferência do solicitante há ${Number(c.dias_uteis || 0)} dias úteis: o pedido seguiu com aviso na Sala de Comando.</div>`
    : `<div class="meta txt-aviso" style="margin-top:6px;">Aguardando a conferência de quem pediu (até ${dataBR(cmpSomarDiasUteis(cmpDataLocal(c.confirmado_em), Number(c.prazo_uteis || 5)))}).</div>`;
}

function cmpAtualizarChipFinanceiro(recs, tits){
  const ch = $("cmp-chip-fin"), txt = $("cmp-chip-fin-txt"); if(!ch || !txt) return;
  const conf = (recs || []).filter(r => r.status === "confirmado");
  if(!(typeof podeVerContasPagar === "function" && podeVerContasPagar()) || !conf.length){ ch.style.display = "none"; return; }
  const nfs = [...new Set(conf.map(r => r.nf_numero).filter(Boolean))];
  const pend = (tits || []).filter(t => !t.exportado_em).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)));
  txt.textContent = [nfs.length ? "NF " + nfs.join(", ") : "sem NF",
    pend.length ? `vence ${dataBR(pend[0].vencimento)} (${pend.length} a exportar)` : (tits || []).length ? "títulos exportados" : "sem título a pagar"].join(" · ");
  ch.style.display = "";
}







function cmpCotEditavel(){ return cmpPodeOperar() && ["rascunho","em_cotacao"].includes(_cmpAtual?.status) && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()); }
async function cmpCarregarCotacoes(id){
  const { data, error } = await sb.from("cotacoes")
    .select("id,fornecedor_id,status,prazo_entrega_dias,frete,condicao_pagamento,validade,observacoes,anexo_id,escolhida_em,created_at,updated_at,fornecedor:fornecedores(razao_social),itens:cotacao_itens(id,pedido_item_id,valor_unitario,ipi_percentual,icms_percentual),anexo:pedido_compra_anexos(id,nome,storage_path)")
    .eq("pedido_id", id).order("created_at");
  if(_cmpEditId !== id) return;
  const b = $("sb-cmp-cot");
  if(error){
    console.warn("cotacoes:", error.message);
    _cmpCotacoes = [];
    if(b){ b.querySelector(".sb-num").textContent = 0; b.classList.add("zero"); }
    if($("cmp-cot-lista")) $("cmp-cot-lista").innerHTML = `<p class="vazio">Cotações ainda não disponíveis.</p>`;
    return;
  }
  _cmpCotacoes = data || [];
  if(b){ b.querySelector(".sb-num").textContent = _cmpCotacoes.length; b.classList.toggle("zero", !_cmpCotacoes.length); }
  renderCotacoes();
}
function cmpCotItem(c, itemId){ return (c.itens || []).find(x => x.pedido_item_id === itemId) || null; }
function cmpCotPreco(c, itemId){ const i = cmpCotItem(c, itemId); return i && i.valor_unitario !== null && i.valor_unitario !== undefined ? Number(i.valor_unitario) : null; }

function cmpCotIpiItem(c, it){
  const v = cmpCotPreco(c, it.id); if(v === null) return 0;
  const ci = cmpCotItem(c, it.id), pct = ci && ci.ipi_percentual !== null && ci.ipi_percentual !== undefined ? Number(ci.ipi_percentual) : Number(it.ipi_percentual || 0);
  return Math.round(Math.round(v * Number(it.quantidade || 0) * 100) * pct / 100) / 100;
}
function cmpCotIpi(c){ return Math.round(_cmpItens.reduce((s, it) => s + cmpCotIpiItem(c, it), 0) * 100) / 100; }
function cmpCotTotal(c){
  return _cmpItens.reduce((s, it) => { const v = cmpCotPreco(c, it.id); return s + (v === null ? 0 : Math.round(v * Number(it.quantidade || 0) * 100) / 100); }, 0) + cmpCotIpi(c) + Number(c.frete || 0);
}
const CMP_COT_STATUS = { aberta: ["aberta", "azul"], escolhida: ["escolhida", "verde"], descartada: ["descartada", "cinza"] };
function renderCotacoes(){
  const cont = $("cmp-cot-lista"); if(!cont) return;
  const ed = cmpCotEditavel();
  const itens = _cmpItens.filter(it => it.id);

  const topo = `<div class="lista-topo compacta"><h3>Cotações <span class="contador">${_cmpCotacoes.length}</span></h3>
    ${ed ? `<label class="meta" style="display:flex;align-items:center;gap:4px;margin-left:auto;" title="Marcada: 'Fechar com este fornecedor' já manda o pedido para a aprovação (alçada e donos do custo). Desmarcada: o pedido volta a rascunho para você conferir."><input type="checkbox" id="cmp-cot-enviar"${_cmpCotEnviar ? " checked" : ""} /> ao fechar, enviar para aprovação</label>
    <button type="button" class="btn-sec btn-sm" id="btn-cmp-cot-nova">＋ Nova cotação</button>` : ""}</div>`;
  const ligarTopo = () => { $("btn-cmp-cot-nova")?.addEventListener("click", () => cmpAbrirCotacao(null)); $("cmp-cot-enviar")?.addEventListener("change", e => { _cmpCotEnviar = e.target.checked; }); };
  if(!_cmpCotacoes.length){
    cont.innerHTML = topo + `<p class="vazio">${ed ? (itens.length ? "Nenhuma cotação. Registre a proposta de cada fornecedor (1 a N)." : "Salve os itens do pedido antes de cotar.") : "Nenhuma cotação registrada."}</p>`;
    ligarTopo();
    return;
  }
  const vivas = _cmpCotacoes.filter(c => c.status !== "descartada");

  const melhor = {};
  itens.forEach(it => { const ps = vivas.map(c => cmpCotPreco(c, it.id)).filter(v => v !== null); if(ps.length) melhor[it.id] = Math.min(...ps); });
  const totais = _cmpCotacoes.map(cmpCotTotal), menorTotal = Math.min(...vivas.map(cmpCotTotal));
  const th = _cmpCotacoes.map(c => { const s = CMP_COT_STATUS[c.status] || [c.status, "cinza"];
    return `<th class="num" style="min-width:150px;"><div>${esc(c.fornecedor?.razao_social || cmpForn(c.fornecedor_id) || "?")}</div><span class="tag ${esc(s[1])}">${esc(s[0])}</span></th>`; }).join("");
  const linhas = itens.map(it => `<tr><td>${esc(semCodOdoo(it.descricao))}</td><td class="num">${num(it.quantidade)} <span class="meta">${esc(it.unidade || "un")}</span></td>${
    _cmpCotacoes.map(c => { const v = cmpCotPreco(c, it.id); const ehMelhor = v !== null && c.status !== "descartada" && v === melhor[it.id] && vivas.length > 1;
      const ci = cmpCotItem(c, it.id), imp = ci ? [ci.ipi_percentual !== null && ci.ipi_percentual !== undefined ? "IPI " + cmpPct(ci.ipi_percentual) : "", ci.icms_percentual !== null && ci.icms_percentual !== undefined ? "ICMS " + cmpPct(ci.icms_percentual) : ""].filter(Boolean).join(" · ") : "";
      return `<td class="num">${v === null ? '<span class="meta">não cotou</span>' : `${brl(v)}<div class="meta">${brl(Math.round(v * Number(it.quantidade || 0) * 100) / 100)}${imp ? " · " + esc(imp) : ""}</div>`}${ehMelhor ? ' <span class="tag verde" title="menor preço deste item entre as cotações">melhor</span>' : ""}</td>`; }).join("")}</tr>`).join("");
  const rodape = (rot, fn) => `<tr><th colspan="2" style="text-align:right;">${esc(rot)}</th>${  _cmpCotacoes.map(fn).join("")}</tr>`;
  const comIpi = _cmpCotacoes.some(c => cmpCotIpi(c) > 0);
  cont.innerHTML = topo + `<div class="tabela-rola"><table class="itens-tabela"><thead><tr><th>Item</th><th class="num">Qtd</th>${th}</tr></thead><tbody>${linhas}</tbody>
    <tfoot>
      ${comIpi ? rodape("IPI", c => `<td class="num">${brl(cmpCotIpi(c))}</td>`) : ""}
      ${rodape("Frete", c => `<td class="num">${brl(c.frete || 0)}</td>`)}
      ${rodape("Total", (c, i) => `<td class="num"><strong>${brl(totais[i])}</strong>${c.status !== "descartada" && vivas.length > 1 && totais[i] === menorTotal ? ' <span class="tag verde">menor total</span>' : ""}</td>`)}
      ${rodape("Prazo de entrega", c => `<td class="num">${c.prazo_entrega_dias !== null && c.prazo_entrega_dias !== undefined ? esc(c.prazo_entrega_dias) + " dia(s)" : "—"}</td>`)}
      ${rodape("Condição", c => `<td class="num">${esc(c.condicao_pagamento || "—")}</td>`)}
      ${rodape("Validade", c => `<td class="num">${c.validade ? dataBR(c.validade) : "—"}</td>`)}
      ${rodape("Proposta", c => `<td class="num">${c.anexo ? `<a href="#" class="cmp-cot-anexo" data-path="${esc(c.anexo.storage_path)}" data-nome="${esc(c.anexo.nome)}">📎 ${esc(c.anexo.nome)}</a>` : "—"}${c.observacoes ? `<div class="meta">${esc(c.observacoes)}</div>` : ""}</td>`)}
      ${ed ? rodape("", c => `<td class="num" data-cot="${esc(c.id)}">${c.status === "escolhida" ? '<span class="meta">pedido fechado com esta</span><br>' : `<button type="button" class="btn btn-sm cmp-cot-fechar" title="Copia fornecedor, preços, IPI/ICMS, frete, prazo e condição para o pedido; com a caixa 'enviar para aprovação' marcada, já manda para a aprovação">Fechar com este fornecedor</button><br>`}<button type="button" class="btn-sec btn-sm cmp-cot-editar" title="Editar">Editar</button> <button type="button" class="btn-sec btn-sm txt-perigo cmp-cot-excluir" title="Excluir">Excluir</button></td>`) : ""}
    </tfoot></table></div>`;
  ligarTopo();
  cont.querySelectorAll(".cmp-cot-anexo").forEach(a => a.addEventListener("click", e => { e.preventDefault(); cmpAbrirAnexo(a.dataset.path, a.dataset.nome); }));
  cont.querySelectorAll(".cmp-cot-fechar").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => cmpFecharCotacao(b.closest("td").dataset.cot))));
  cont.querySelectorAll(".cmp-cot-editar").forEach(b => b.addEventListener("click", () => cmpAbrirCotacao(_cmpCotacoes.find(c => c.id === b.closest("td").dataset.cot))));
  cont.querySelectorAll(".cmp-cot-excluir").forEach(b => b.addEventListener("click", () => cmpExcluirCotacao(b.closest("td").dataset.cot)));
}
function cmpAbrirCotacao(c){
  if(!cmpCotEditavel()) return;
  const itens = _cmpItens.filter(it => it.id);
  if(!itens.length){ aviso("app-aviso", "Salve os itens do pedido antes de cotar.", "erro"); return; }
  _cmpCotEdit = c || {};
  $("cmp-cot-form-titulo").textContent = c ? `Cotação de ${c.fornecedor?.razao_social || cmpForn(c.fornecedor_id) || "?"}` : "Nova cotação";
  $("cmp-cot-forn").value = c?.fornecedor_id || ""; $("cmp-cot-forn").disabled = !!c; cmpFornAtualizar("cmp-cot-forn");
  $("cmp-cot-prazo").value = c?.prazo_entrega_dias ?? ""; $("cmp-cot-frete").value = c?.frete ?? ""; $("cmp-cot-cond").value = c?.condicao_pagamento || "";
  $("cmp-cot-validade").value = c?.validade || ""; $("cmp-cot-obs").value = c?.observacoes || ""; $("cmp-cot-anexo").value = "";

  const pctVal = (ci, campo) => ci && ci[campo] !== null && ci[campo] !== undefined ? esc(ci[campo]) : "";
  $("cmp-cot-itens").innerHTML = itens.map(it => { const v = c ? cmpCotPreco(c, it.id) : null, ci = c ? cmpCotItem(c, it.id) : null;
    return `<tr data-item="${esc(it.id)}"><td>${esc(semCodOdoo(it.descricao))}</td><td class="num">${num(it.quantidade)} <span class="meta">${esc(it.unidade || "un")}</span></td>
      <td><input type="number" class="cmp-cot-preco" step="0.0001" min="0" value="${v === null ? "" : esc(v)}" placeholder="não cotou" style="width:120px;text-align:right;" /></td>
      <td><input type="number" class="cmp-cot-ipi" step="0.01" min="0" max="100" value="${pctVal(ci, "ipi_percentual")}" placeholder="${esc(it.ipi_percentual ?? 0)}" title="% de IPI cotado; vazio mantém o do item" style="width:76px;text-align:right;" /></td>
      <td><input type="number" class="cmp-cot-icms" step="0.01" min="0" max="100" value="${pctVal(ci, "icms_percentual")}" placeholder="${esc(it.icms_percentual ?? 0)}" title="% de ICMS cotado (informativo)" style="width:76px;text-align:right;" /></td>
      <td class="num cmp-cot-tot">${v === null ? "—" : brl(cmpCotLinhaTotal(v, it, ci ? ci.ipi_percentual : null))}</td></tr>`; }).join("");
  $("cmp-cot-itens").querySelectorAll(".cmp-cot-preco, .cmp-cot-ipi").forEach(inp => inp.addEventListener("input", () => {
    const tr = inp.closest("tr"), it = _cmpItens.find(x => x.id === tr.dataset.item), pv = tr.querySelector(".cmp-cot-preco").value, pi = tr.querySelector(".cmp-cot-ipi").value;
    const v = pv === "" ? null : Number(pv);
    tr.querySelector(".cmp-cot-tot").textContent = v === null ? "—" : brl(cmpCotLinhaTotal(v, it || {}, pi === "" ? null : Number(pi)));
  }));
  $("cmp-cot-form").style.display = "";
  $("cmp-cot-form").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function cmpCotLinhaTotal(v, it, ipiCotado){
  const base = Math.round(v * Number(it.quantidade || 0) * 100) / 100, pct = ipiCotado === null || ipiCotado === undefined ? Number(it.ipi_percentual || 0) : Number(ipiCotado);
  return base + Math.round(base * pct) / 100;
}
function cmpFecharFormCotacao(){ _cmpCotEdit = null; if($("cmp-cot-form")) $("cmp-cot-form").style.display = "none"; }
async function cmpSalvarCotacao(){
  const c = _cmpCotEdit, pedidoId = _cmpEditId; if(!c || !pedidoId || !cmpCotEditavel()) return;
  const forn = c.id ? c.fornecedor_id : $("cmp-cot-forn").value;
  if(!forn){ aviso("app-aviso", "Escolha o fornecedor da cotação.", "erro"); return; }
  if(!c.id && _cmpCotacoes.some(x => x.fornecedor_id === forn)){ aviso("app-aviso", "Este fornecedor já tem cotação neste pedido: use ✏️ para editar.", "erro"); return; }
  const prazo = $("cmp-cot-prazo").value === "" ? null : Math.round(Number($("cmp-cot-prazo").value));
  if(prazo !== null && !(prazo >= 0 && prazo <= 365)){ aviso("app-aviso", "Prazo de entrega entre 0 e 365 dias.", "erro"); return; }
  const pct = tr => { const i = tr.querySelector(".cmp-cot-ipi").value, c2 = tr.querySelector(".cmp-cot-icms").value; return { ipi_percentual: i === "" ? null : Number(i), icms_percentual: c2 === "" ? null : Number(c2) }; };
  const precos = [...$("cmp-cot-itens").querySelectorAll("tr[data-item]")].map(tr => { const v = tr.querySelector(".cmp-cot-preco").value; return { pedido_item_id: tr.dataset.item, valor_unitario: v === "" ? null : Number(v), ...pct(tr) }; });
  if(precos.some(p => p.valor_unitario !== null && !(p.valor_unitario >= 0))){ aviso("app-aviso", "Preço inválido.", "erro"); return; }
  if(precos.some(p => [p.ipi_percentual, p.icms_percentual].some(x => x !== null && !(x >= 0 && x <= 100)))){ aviso("app-aviso", "% IPI e % ICMS entre 0 e 100.", "erro"); return; }
  if(!precos.some(p => p.valor_unitario !== null)){ aviso("app-aviso", "Informe o preço de pelo menos um item.", "erro"); return; }
  const cab = { prazo_entrega_dias: prazo, frete: Number($("cmp-cot-frete").value || 0), condicao_pagamento: $("cmp-cot-cond").value.trim() || null,
    validade: $("cmp-cot-validade").value || null, observacoes: $("cmp-cot-obs").value.trim() || null };
  let cotId = c.id;
  if(cotId){
    const { error } = await sb.from("cotacoes").update(cab).eq("id", cotId);
    if(error){ aviso("app-aviso", "Cotação não salva: " + error.message, "erro"); return; }
  } else {
    const { data, error } = await sb.from("cotacoes").insert({ pedido_id: pedidoId, fornecedor_id: forn, ...cab }).select("id").single();
    if(error){ aviso("app-aviso", "Cotação não salva: " + (/duplicate|unique/i.test(error.message) ? "este fornecedor já tem cotação neste pedido." : error.message), "erro"); return; }
    cotId = data.id;
  }
  const { error: eIt } = await sb.from("cotacao_itens").upsert(precos.map(p => ({ cotacao_id: cotId, ...p })), { onConflict: "cotacao_id,pedido_item_id" });
  if(eIt){ aviso("app-aviso", "Preços da cotação não salvos: " + eIt.message, "erro"); await cmpCarregarCotacoes(pedidoId); return; }

  const f = ($("cmp-cot-anexo").files || [])[0];
  if(f){
    const ext = (f.name.split(".").pop() || "").toLowerCase(), mime = CMP_ANEXO_MIME[ext];
    if(!mime || f.size > 20 * 1024 * 1024){ aviso("app-aviso", `Cotação salva, mas a proposta "${f.name}" não foi anexada: use PDF, foto, Word ou Excel até 20 MB.`, "erro"); }
    else {
      const nome = f.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.\-]+/g, "_").slice(-80);
      const caminho = `pedidos/${pedidoId}/${Date.now()}_cot_${nome}`;
      const { data: lin, error: eIns } = await sb.from("pedido_compra_anexos").insert({ pedido_id: pedidoId, tipo: "orcamento", nome: f.name, storage_path: caminho, mime_type: mime, tamanho: f.size, enviado_por: usuarioAtual.id }).select("id").single();
      if(eIns) aviso("app-aviso", "Cotação salva, mas a proposta não foi anexada: " + eIns.message, "erro");
      else {

        const corpo = f.type === mime ? f : new Blob([f], { type: mime });
        const { error: eUp } = await sb.storage.from("compras-evidencias").upload(caminho, corpo, { cacheControl: "3600", contentType: mime, upsert: false });
        if(eUp){ await sb.from("pedido_compra_anexos").delete().eq("id", lin.id); aviso("app-aviso", "Cotação salva, mas a proposta não subiu: " + eUp.message, "erro"); }
        else await sb.from("cotacoes").update({ anexo_id: lin.id }).eq("id", cotId);
      }
    }
  }
  if(!appAvisoComErro()) aviso("app-aviso", "Cotação salva.", "ok");
  cmpFecharFormCotacao();
  await cmpCarregarCotacoes(pedidoId);
  cmpCarregarAnexosPedido(pedidoId);
}
async function cmpExcluirCotacao(id){
  const c = _cmpCotacoes.find(x => x.id === id); if(!c || !cmpCotEditavel()) return;
  if(!await uiConfirmar({ titulo: "Excluir cotação", texto: `Excluir a cotação de ${c.fornecedor?.razao_social || "?"}? A proposta anexada continua na aba Anexos.`, confirmar: "Excluir", perigo: true })) return;
  const { error } = await sb.from("cotacoes").delete().eq("id", id);
  if(error){ aviso("app-aviso", "Não foi possível excluir: " + error.message, "erro"); return; }
  aviso("app-aviso", "Cotação excluída.", "ok");
  await cmpCarregarCotacoes(_cmpEditId);
}
async function cmpFecharCotacao(id){
  const c = _cmpCotacoes.find(x => x.id === id); if(!c) return;
  const semPreco = _cmpItens.filter(it => it.id && cmpCotPreco(c, it.id) === null).length;
  const enviar = $("cmp-cot-enviar") ? !!$("cmp-cot-enviar").checked : _cmpCotEnviar;
  if(!await uiConfirmar({ titulo: "Fechar com o fornecedor", confirmar: enviar ? "Fechar e enviar" : "Fechar pedido", texto: `Fechar o pedido com ${c.fornecedor?.razao_social || "este fornecedor"} (${brl(cmpCotTotal(c))})${enviar ? " e enviar para aprovação" : ""}? Fornecedor, preços, IPI/ICMS, frete, prazo e condição da cotação vão para o pedido${semPreco ? `; ${semPreco} item(ns) sem preço nesta cotação ficam com o preço atual` : ""}. As outras cotações ficam descartadas.${enviar ? " O pedido segue para a aprovação (alçada e donos do custo)." : " O pedido volta a rascunho para você conferir."}` })) return;
  const pedidoId = _cmpEditId;
  let { data, error } = await sb.rpc("cotacao_fechar", { p_id: id, p_enviar: enviar });
  if(error && /could not find the function|p_enviar/i.test(error.message || "")){ ({ data, error } = await sb.rpc("cotacao_fechar", { p_id: id })); }
  if(error){ aviso("app-aviso", (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  aviso("app-aviso", data || "Pedido fechado com o fornecedor da cotação.", "ok");
  await cmpFetchPedidos();
  await abrirPedido(pedidoId);
  ativarTabPedido("itens");
}








function cmpProdutoAprova(){ return !!usuarioAtual && ["diretor","almoxarife","auxiliar_almoxarifado","logistica"].includes(usuarioAtual.cargo); }
function cmpPodeCadastrarProduto(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return !!usuarioAtual && (["diretor","admin","almoxarife","comprador","gestor_acessorios", "gestor_manutencao"].includes(usuarioAtual.cargo) || (typeof temModuloExtra === "function" && temModuloExtra("produtos")));
}


let _cmpProdDestino = "pedido";



let _cmpLigarIdx = null;
function cmpLigarModo(idx){
  _cmpLigarIdx = idx;
  const it = idx === null ? null : _cmpItens[idx], txt = $("cmp-ligar-txt");
  if(txt){ txt.style.display = it ? "" : "none"; txt.textContent = it ? `Ligando ao catálogo: "${String(it.descricao || "").slice(0, 70)}". Escolha o produto na busca ou use "+ Novo produto"; apague a busca para cancelar.` : ""; }
}
function cmpLigarCatalogo(idx){
  const it = _cmpItens[idx]; if(!cmpEditavel() || !it || it.produto_id) return;
  cmpLigarModo(idx);
  const inp = $("cmp-busca-prod"); if(!inp) return;
  inp.value = String(it.descricao || "").replace(/s+/g, " ").trim().slice(0, 40);
  inp.scrollIntoView({ block: "center" }); inp.focus();
  inp.dispatchEvent(new Event("input", { bubbles: true }));
}

function cmpProdutoEscolhido(p){
  const idx = _cmpLigarIdx; cmpLigarModo(null);
  const it = idx === null ? null : _cmpItens[idx];
  if(!it || it.produto_id){ cmpAddItem(p); return; }
  if(!p?.id) return;
  if(p.unidade) _cmpProdUn[p.id] = p.unidade;
  _cmpProdSrv[p.id] = p.tipo_item === "servico"; cmpProdPadraoGuardar(p);
  Object.assign(it, { produto_id: p.id, descricao: `${prodTxt(p)}` });
  renderItensPedido();
  aviso("app-aviso", `Item ligado a ${prodTxt(p)}${p.tipo_item === "servico" ? "" : ": já dá para escolher Reposição de estoque"}. Salve o pedido para gravar.`, "ok");
}
async function cmpAbrirProdutoRapido(tipo, destino){
  _cmpProdDestino = destino === "rec" ? "rec" : "pedido";
  if(!cmpPodeCadastrarProduto() || (_cmpProdDestino === "pedido" && !cmpEditavel()) || (_cmpProdDestino === "rec" && !_cmpRec)) return;
  if(_cmpCategorias === null){
    const { data } = await sb.from("categorias_produto").select("id,nome,tipo_compra_padrao,ativo").eq("ativo", true).order("nome");
    _cmpCategorias = data || [];
  }
  const servico = tipo === "servico";
  $("cmp-prod-cat").innerHTML = `<option value="">— sem categoria —</option>` + _cmpCategorias.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("");
  const unPadrao = servico ? "vb" : "un";
  $("cmp-prod-un").innerHTML = (typeof UNIDADES !== "undefined" ? UNIDADES : ["un"]).map(u => `<option value="${esc(u)}"${u === unPadrao ? " selected" : ""}>${esc(u)}</option>`).join("");
  if($("cmp-prod-tipo")) $("cmp-prod-tipo").value = servico ? "servico" : "produto";
  ["cmp-prod-nome", "cmp-prod-ncm", "cmp-prod-cod", "cmp-prod-marca", "cmp-prod-codfab"].forEach(id => { if($(id)) $(id).value = ""; });
  const aprova = cmpProdutoAprova();
  if($("cmp-prod-cat-lbl")) $("cmp-prod-cat-lbl").textContent = aprova ? "Categoria" : "Grupo (categoria) *";
  if($("cmp-prod-aprov-info")) $("cmp-prod-aprov-info").style.display = aprova ? "none" : "";
  const termo = ($(_cmpProdDestino === "rec" ? "cmp-rec-busca" : "cmp-busca-prod")?.value || "").trim();
  if(termo) $("cmp-prod-nome").value = termo.toUpperCase();
  const h3 = document.querySelector("#cmp-prod-modal h3"); if(h3) h3.textContent = servico ? "Novo serviço consumido" : "Novo produto";
  if($("cmp-prod-cod")){ $("cmp-prod-cod").value = ""; $("cmp-prod-cod").disabled = true; }
  cmpProdTipoInfo();
  $("cmp-prod-modal").style.display = "flex";
  $("cmp-prod-nome").focus();
  cmpProdSugerir();
}


let _cmpProdSugSeq = 0;
async function cmpProdSugerir(){
  const lista = $("cmp-prod-sugest"); if(!lista) return;
  const termo = ($("cmp-prod-nome")?.value || "").trim(), seq = ++_cmpProdSugSeq;
  if(termo.length < 3 && ($("cmp-prod-codfab")?.value || "").trim().length < 3){ lista.innerHTML = ""; lista.style.display = "none"; return; }
  const servico = $("cmp-prod-tipo")?.value === "servico";
  const res = (await cmpBuscarProdutos(termo)).filter(p => (p.tipo_item === "servico") === servico).slice(0, 10);

  const codfab = ($("cmp-prod-codfab")?.value || "").replace(/[%,()]/g, " ").trim();
  if(codfab.length >= 3){
    const { data } = await sb.from("produtos").select("id,codigo,nome,unidade,estoque_atual,custo_ultimo,categoria_custo,fornecedor_padrao_id,tipo_compra_padrao,tipo_item,categoria:categorias_produto(nome,tipo_compra_padrao)")
      .eq("ativo", true).ilike("codigo_fabricante", `%${codfab}%`).limit(10);
    (data || []).forEach(p => { if(!res.some(x => x.id === p.id)) res.unshift(p); });
  }
  if(seq !== _cmpProdSugSeq) return;
  if(!res.length){ lista.innerHTML = ""; lista.style.display = "none"; return; }
  lista.innerHTML = `<div class="resultado-item vazio">Já cadastrados parecidos — clique para usar</div>`
    + res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)}${cmpTagServico(p)} <span class="meta" style="float:right;">${esc(p.unidade || "un")}</span></div>`).join("");
  lista.style.display = "";
  lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => cmpProdUsarExistente(res.find(x => x.id === d.dataset.id))));
}
function cmpProdUsarExistente(p){
  if(!p) return;
  cmpFecharProdutoRapido();
  if(_cmpProdDestino === "rec" && _cmpRec){
    if($("cmp-rec-busca")){ $("cmp-rec-busca").value = ""; if($("cmp-rec-res")){ $("cmp-rec-res").innerHTML = ""; $("cmp-rec-res").style.display = "none"; } }
    cmpRecAddItem(p);
    aviso("app-aviso", `${prodTxt(p)} (já cadastrado) incluído na nota.`, "ok");
    return;
  }
  if($("cmp-busca-prod")){ $("cmp-busca-prod").value = ""; if($("cmp-res-prod")){ $("cmp-res-prod").innerHTML = ""; $("cmp-res-prod").style.display = "none"; } }
  if(_cmpLigarIdx !== null){ cmpProdutoEscolhido(p); return; }
  cmpAddItem(p);
  aviso("app-aviso", `${prodTxt(p)} (já cadastrado) incluído no pedido. Salve o pedido para gravar o item.`, "ok");
}
function cmpProdTipoInfo(){
  const info = $("cmp-prod-tipo-info"); if(!info) return;
  if($("cmp-prod-tipo")?.value === "servico"){
    info.textContent = "Serviço consumido (frete, hospedagem, locação, serviço de terceiro): aplicação direta, sem estoque; unidade sugerida vb, diária, h ou km. Não é o módulo Serviços (o que a CGL executa).";
    return;
  }
  const c = (_cmpCategorias || []).find(x => x.id === $("cmp-prod-cat").value);
  const t = c && c.tipo_compra_padrao ? CMP_TIPO_LBL[c.tipo_compra_padrao] : CMP_TIPO_LBL.aplicacao_direta;
  info.textContent = `Tipo de compra padrão: ${t}${c ? (c.tipo_compra_padrao ? " (pela categoria)" : " (a categoria não define)") : " (sem categoria)"}. O comprador ainda escolhe na linha do pedido.`;
}

function cmpProdTipoMudou(){
  const servico = $("cmp-prod-tipo")?.value === "servico", un = $("cmp-prod-un");
  if(un && ((servico && un.value === "un") || (!servico && un.value === "vb"))) un.value = servico ? "vb" : "un";
  const h3 = document.querySelector("#cmp-prod-modal h3"); if(h3) h3.textContent = servico ? "Novo serviço consumido" : "Novo produto";
  cmpProdTipoInfo();
}
function cmpFecharProdutoRapido(){ $("cmp-prod-modal").style.display = "none"; _cmpProdSugSeq++; if($("cmp-prod-sugest")){ $("cmp-prod-sugest").innerHTML = ""; $("cmp-prod-sugest").style.display = "none"; } }
async function cmpSalvarProdutoRapido(){
  const nome = $("cmp-prod-nome").value.trim();
  if(!nome){ aviso("app-aviso", "Informe o nome do produto.", "erro"); $("cmp-prod-nome").focus(); return; }
  const ncm = $("cmp-prod-ncm").value.replace(/\D/g, "");
  const tipo = $("cmp-prod-tipo")?.value === "servico" ? "servico" : "produto";

  const semNcm = tipo === "produto" && !ncm ? " Sem NCM: a nota fiscal só sai com o código." : "";
  if(ncm && ncm.length !== 8){ aviso("app-aviso", "NCM tem 8 dígitos (ex.: 8431.43.10).", "erro"); return; }
  if(!cmpProdutoAprova() && !$("cmp-prod-cat").value){ aviso("app-aviso", "Escolha o grupo (categoria) do produto: o almoxarifado aprova o cadastro por ele.", "erro"); $("cmp-prod-cat").focus(); return; }

  const { data, error } = await sb.rpc("produto_cadastro_rapido", { p_nome: nome, p_categoria_id: $("cmp-prod-cat").value || null, p_unidade: $("cmp-prod-un").value || "un",
    p_ncm: ncm || null, p_codigo: null, p_tipo_item: tipo,
    p_marca: ($("cmp-prod-marca")?.value || "").trim() || null, p_codigo_fabricante: ($("cmp-prod-codfab")?.value || "").trim() || null });
  if(error){ aviso("app-aviso", "Produto não cadastrado: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  cmpFecharProdutoRapido();
  if(data?.aprovacao === "pendente") setTimeout(() => aviso("app-aviso", `Produto ${data.codigo} aguardando aprovação do almoxarifado: o pedido pode ser aprovado; o recebimento espera a aprovação.`, "aviso"), 2500);
  if(_cmpProdDestino === "rec" && _cmpRec){
    if($("cmp-rec-busca")){ $("cmp-rec-busca").value = ""; if($("cmp-rec-res")){ $("cmp-rec-res").innerHTML = ""; $("cmp-rec-res").style.display = "none"; } }
    cmpRecAddItem(data);
    aviso("app-aviso", `${tipo === "servico" ? "Serviço" : "Produto"} ${prodTxt(data)} cadastrado e incluído na nota.${semNcm}`, semNcm ? "aviso" : "ok");
    return;
  }
  if($("cmp-busca-prod")){ $("cmp-busca-prod").value = ""; if($("cmp-res-prod")){ $("cmp-res-prod").innerHTML = ""; $("cmp-res-prod").style.display = "none"; } }
  if(_cmpLigarIdx !== null){ cmpProdutoEscolhido(data); if(semNcm) aviso("app-aviso", `Produto ${data.codigo} cadastrado.${semNcm}`, "aviso"); return; }
  cmpAddItem(data);
  aviso("app-aviso", `${tipo === "servico" ? "Serviço" : "Produto"} ${prodTxt(data)} cadastrado e incluído no pedido. Salve o pedido para gravar o item.${semNcm}`, semNcm ? "aviso" : "ok");
}





function cmpDestinoDiretoPadrao(){
  const dv = $("cmp-dest-custo")?.value || "";
  if(dv.startsWith("eq:")){
    const eq = dv.slice(3), d = cmpDestinoDoValor(dv);

    if(_cmpRatPadrao.length >= 2 && _cmpRatPadrao[0] === eq){ d._rateio = _cmpRatPadrao.map(id => ({ destino: "equipamento", equipamento_id: id, fracao: 1 / _cmpRatPadrao.length })); d._rateioDirty = true; d._segue = false; }
    return d;
  }
  if(dv.startsWith("obra:") && _cmpRatPadrao.length && _cmpRatPadraoOnde === dv){

    const d = cmpDestinoDoValor(dv), fr = _cmpRatPadraoFr || new Map();
    d._rateio = _cmpRatPadrao.map(id => ({ destino: "obra", obra_id: d.obra_id, equipamento_id: id, centro_custo_id: null, destino_acessorio_id: null, natureza_id: null, metodo: null, fracao: fr.get(id) ?? 1 / _cmpRatPadrao.length }));
    d.equipamento_id = _cmpRatPadrao[0]; d._rateioDirty = true; d._segue = false;
    return d;
  }
  if(dv.startsWith("obra:") || dv.startsWith("cc:")) return cmpDestinoDoValor(dv);

  if(dv === "varios" && _cmpRatPed.length) return { ...cmpDestinoDoValor(cmpRatLinhaValor(_cmpRatPed[0])), _rateio: _cmpRatPed.map(l => ({ ...l })), _segue: true };
  return { ...CMP_SEM_DESTINO };
}





function cmpDicaDestinoEstoque(it){
  return ["epi", "uniforme"].includes(it.categoria_custo)
    ? "EPI e uniforme entram no estoque, e o custo aparece na saída. Para identificar quem pediu, escolha o setor em \"Setor / obra interna solicitante\", no cabeçalho: com SESMT, aparece Almoxarifado · p/ SESMT."
    : "entra no almoxarifado no recebimento; o custo aparece na saída do estoque";
}
function renderItensPedido(){
  const tb = $("cmp-itens"); const ed = cmpEditavel();
  if(!_cmpItens.length){ tb.innerHTML = `<tr><td colspan="14" class="vazio">${ed ? "Adicione produtos do catálogo (serviço consumido também é produto)." : "Sem itens."}</td></tr>`; cmpAtualizarSbItens(); cmpAtualizarChips(); return; }
  tb.innerHTML = _cmpItens.map((it, idx) => {
    const tipo = cmpItemTipo(it), repo = tipo === "reposicao", srv = cmpProdutoEhServico(it);
    const externo = it.obra_externa || it.centro_custo_externo ? `<div class="meta" title="rateio do Odoo sem cadastro no app">${esc([it.obra_externa, it.centro_custo_externo].filter(Boolean).join(" · "))}</div>` : "";

    const semEstoque = !it.produto_id ? ' disabled title="item sem produto do catálogo não entra no estoque: use 🔗 Ligar ao catálogo"' : srv ? ' disabled title="serviço consumido não entra no estoque"' : "";
    const tipoCel = ed
      ? `<select class="cmp-it" data-f="_tipo" style="min-width:140px;max-width:160px;"><option value="reposicao"${repo ? " selected" : ""}${semEstoque}>${esc(CMP_TIPO_LBL.reposicao)}</option><option value="aplicacao_direta"${repo ? "" : " selected"}>${esc(CMP_TIPO_LBL.aplicacao_direta)}</option></select>`
      : cmpTipoTag(tipo);

    const cabTipo = cmpTipoCab(), excecao = cabTipo && tipo !== cabTipo
      ? ` <span class="tag ambar" title="O pedido é ${esc(CMP_TIPO_CURTO[cabTipo])} e este item é ${esc(CMP_TIPO_CURTO[tipo])}: pedido misto">exceção</span>` : "";



    const viola = !repo && cmpItemViolaSoMaquina(it);
    const avisoMaq = viola ? `<div class="meta txt-perigo" title="${esc(CMP_SO_MAQUINA_TXT)}">só TAG ou acessório (natureza só máquina)</div>` : "";

    const btnMaq = cmpMaquinasPode(it, ed) ? ` <button type="button" class="btn-sec btn-sm cmp-it-maq" title="${ed ? "Dividir o custo do item entre as máquinas da obra ou do setor (a sugestão vem dos diários do mês)" : "Ajustar a divisão entre as máquinas até o fim do mês de competência da nota, com motivo"}">${ed ? "Máquinas" : "Ajustar máquinas"}</button>` : "";
    const destinoCel = repo
      ? `<span class="meta" title="${esc(cmpDicaDestinoEstoque(it))}">${esc(cmpDestinoTxt({ destino: "estoque", centro_custo_id: ed ? $("cmp-centro").value : it.centro_custo_id }))}</span>`
      : ed ? `<select class="cmp-it${it.destino && !viola ? "" : " txt-perigo"}" data-f="destino" style="min-width:150px;max-width:190px;">${cmpDestinoDiretoOptions(cmpDestinoValor(it))}</select> <button type="button" class="btn-sec btn-sm cmp-it-rat" title="Ratear este item entre obras, TAGs, setores ou acessórios, por % ou por valor (o rateio do item vence o do pedido)">⚖</button>${  btnMaq}<div class="cmp-it-rat-txt">${cmpDestinoRateioHTML(it)}${avisoMaq}</div>`
      : esc(cmpDestinoTxt(it)) + cmpDestinoRateioHTML(it) + avisoMaq + btnMaq;
    const natCel = ed && _cmpNaturezas.length
      ? `<select class="cmp-it" data-f="natureza_id" style="min-width:150px;max-width:190px;"${it.natureza && !_cmpNatMap[it.natureza_id] ? ` title="Odoo: ${esc(it.natureza)}"` : ""}>${cmpNatOptions(it.natureza_id || "")}</select>`
      : `<span class="meta"${it.natureza ? ` title="Odoo: ${esc(it.natureza)}"` : ""}>${esc(cmpNatTxt(it) || "—")}</span>`;
    const metCel = repo ? `<span class="meta" title="o método entra na saída do estoque">—</span>`
      : ed ? `<select class="cmp-it" data-f="metodo" style="min-width:120px;max-width:140px;">${cmpMetodoOptions(it.metodo || "")}</select>`
      : `<span class="meta">${esc(CMP_METODO_LBL[it.metodo] || "—")}</span>`;

    return `<tr data-idx="${idx}">
      <td>${it.produto_id ? esc(semCodOdoo(it.descricao)) : (ed ? `<textarea class="cmp-it" data-f="descricao" rows="1" placeholder="descrição do item" style="width:100%;resize:none;overflow:hidden;min-height:34px;">${esc(semCodOdoo(it.descricao) || "")}</textarea>` : esc(semCodOdoo(it.descricao)))}${it.produto_id ? (srv ? cmpTagServico({ tipo_item: "servico" }) : "") : ' <span class="meta" title="item livre anterior ao lote S55: continua editável">livre (antigo)</span>' + (ed ? ' <button type="button" class="btn-sec btn-sm cmp-it-ligar" title="Trocar este item livre por um produto do catálogo (quantidade, preço e destino ficam); depois dá para escolher Reposição de estoque">Ligar ao catálogo</button>' : "")}${  cmpItemExtrasHTML(it, ed)}</td>
      <td>${cmpUnidadeCelula(it, ed)}</td>
      <td>${ed ? `<input type="number" step="any" min="0.001" class="cmp-it" data-f="quantidade" value="${esc(it.quantidade ?? 1)}" title="gravada com 3 casas" style="width:80px;text-align:right;" />` : num(it.quantidade)}</td>
      <td>${ed ? `<input type="number" step="0.0001" min="0" class="cmp-it" data-f="valor_unitario" value="${esc(it.valor_unitario ?? 0)}" title="até 4 casas" style="width:105px;text-align:right;" />` : cmpBrl4(it.valor_unitario)}</td>
      <td>${ed ? `<input type="number" step="0.01" min="0" max="100" class="cmp-it" data-f="ipi_percentual" value="${esc(it.ipi_percentual ?? 0)}" title="% de IPI: soma ao total e ao custo" style="width:68px;text-align:right;" />` : `<span class="meta">${esc(cmpPct(it.ipi_percentual) || "—")}</span>`}</td>
      <td>${ed ? `<input type="number" step="0.01" min="0" max="100" class="cmp-it" data-f="icms_percentual" value="${esc(it.icms_percentual ?? 0)}" title="% de ICMS: só informativo" style="width:68px;text-align:right;" />` : `<span class="meta">${esc(cmpPct(it.icms_percentual) || "—")}</span>`}</td>
      <td class="num cmp-it-total">${cmpItemTotalHTML(it)}</td>
      <td>${ed ? `<select class="cmp-it" data-f="categoria_custo">${cmpCatOptions(it.categoria_custo || "peca")}</select>` : esc(CMP_CAT_LBL[it.categoria_custo] || "—")}</td>
      <td>${tipoCel}${  excecao}</td>
      <td>${destinoCel}${!repo && it.destino === "equipamento" && it.obra_id ? `<div class="meta">obra ${esc(cmpObra(it.obra_id))}</div>` : ""}${externo}${ed && !repo && cmpItemTemHorimetro(it) ? `<div style="margin-top:3px;"><input type="number" class="cmp-it" data-f="horimetro" step="0.1" min="0" placeholder="horímetro" value="${esc(it.horimetro ?? "")}"${cmpTemRateio(it) ? ' disabled title="horímetro só em item de uma TAG"' : ' title="horímetro da máquina no abastecimento: só informação do item, não vira leitura oficial"'} style="width:110px;text-align:right;" /> <span class="meta">h</span></div>` : ""}</td>
      <td>${natCel}</td>
      <td>${metCel}</td>
      <td class="num">${it.quantidade_recebida ? num(it.quantidade_recebida) : "—"}</td>
      <td>${ed ? `<button type="button" class="btn-sec btn-sm cmp-it-rem" title="remover">×</button>` : ""}</td>
    </tr>`; }).join("");
  tb.querySelectorAll(".cmp-it").forEach(el => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", e => {
    const tr = e.target.closest("tr"), it = _cmpItens[Number(tr.dataset.idx)], f = e.target.dataset.f, v = e.target.value;
    if(f === "_tipo"){ cmpTrocarTipoItem(it, v); return; }
    if(f === "destino"){
      const tinhaRateio = cmpTemRateio(it);
      if(v === "ac:"){
        cmpEscolherAcessorio(id => {
          if(id){ Object.assign(it, cmpDestinoDoValor("ac:" + id)); cmpItemDestinoTrocado(it, tinhaRateio); cmpAplicarMetodoPadrao(it); }
          renderItensPedido();
        });
        return;
      }
      Object.assign(it, cmpDestinoDiretoDoValor(v)); e.target.classList.toggle("txt-perigo", !v);
      cmpItemDestinoTrocado(it, tinhaRateio);
      const tRat = tr.querySelector(".cmp-it-rat-txt");
      if(tRat) tRat.innerHTML = cmpDestinoRateioHTML(it) + (cmpItemViolaSoMaquina(it) ? `<div class="meta txt-perigo" title="${esc(CMP_SO_MAQUINA_TXT)}">só TAG ou acessório (natureza só máquina)</div>` : "");
      e.target.classList.toggle("txt-perigo", !v || cmpItemViolaSoMaquina(it));
      if(it.categoria_custo === "combustivel"){ if(it.destino !== "equipamento") it.horimetro = null; renderItensPedido(); }
      else if(cmpNatFrotaSugerir(it)) renderItensPedido();
      cmpAplicarMetodoPadrao(it); if(["obra", "centro_custo"].includes(it.destino) || tinhaRateio) renderItensPedido(); else cmpDestCabSincronizar(); cmpAtualizarChips(); return;
    }
    if(f === "natureza_id"){ it.natureza_id = v || null; it._natAuto = false; cmpSugerirDestinoNatureza(it); if(cmpNatSoMaquina(it.natureza_id) || cmpTemRateio(it) || it.destino === "obra") renderItensPedido(); return; }
    if(f === "horimetro"){ it.horimetro = v === "" ? null : Number(v); return; }
    if(f === "metodo"){ it.metodo = v || null; it._metAuto = false; return; }
    if(f === "unidade"){
      if(v === "__outra"){ e.target.value = it.unidade || "un"; cmpPedirUnidadeNova(it); return; }
      it.unidade = v || "un"; renderItensPedido(); return;
    }
    if(f === "categoria_custo" && it._natAuto){
      it.categoria_custo = v; it.natureza_id = cmpNatPadrao(cmpItemTipo(it), v); cmpNatFrotaSugerir(it); if(v !== "combustivel") it.horimetro = null; renderItensPedido(); return;
    }
    if(f === "categoria_custo"){ it.categoria_custo = v; if(v !== "combustivel") it.horimetro = null; renderItensPedido(); return; }
    if(["quantidade", "valor_unitario", "ipi_percentual", "icms_percentual"].includes(f)) it[f] = Number(v || 0);
    else it[f] = v;
    if(f === "quantidade") cmpQtdCasasAviso(v);
    if(e.target.tagName === "TEXTAREA") cmpCrescerTextarea(e.target);
    tr.querySelector(".cmp-it-total").innerHTML = cmpItemTotalHTML(it);
    cmpAtualizarChips();
  }));
  tb.querySelectorAll("textarea.cmp-it").forEach(cmpCrescerTextarea);
  tb.querySelectorAll(".cmp-it-ligar").forEach(b => b.addEventListener("click", e => cmpLigarCatalogo(Number(e.target.closest("tr").dataset.idx))));

  tb.querySelectorAll(".cmp-it-extra-btn").forEach(b => b.addEventListener("click", e => {
    const box = e.target.closest("td").querySelector(".cmp-it-extra-campos"); if(!box) return;
    box.style.display = ""; e.target.style.display = "none"; box.querySelector(".cmp-it-func")?.focus();
  }));
  tb.querySelectorAll(".cmp-it-func").forEach(inp => cmpLigarColaborador(inp));
  tb.querySelectorAll(".cmp-it-rat").forEach(b => b.addEventListener("click", e => cmpRdAbrir(Number(e.target.closest("tr").dataset.idx))));
  tb.querySelectorAll(".cmp-it-maq").forEach(b => b.addEventListener("click", e => cmpAbrirMaquinas(Number(e.target.closest("tr").dataset.idx))));
  tb.querySelectorAll(".cmp-it-rem").forEach(b => b.addEventListener("click", e => { _cmpItens.splice(Number(e.target.closest("tr").dataset.idx), 1); renderItensPedido(); }));
  tb.querySelectorAll('select.cmp-it[data-f="destino"]').forEach(s => cmpCampoTag(s, "obra, TAG, placa ou setor…"));
  cmpCaCarregar(_cmpItens.map(i => i.produto_id)).then(() => tb.querySelectorAll(".cmp-it-ca").forEach(d => { d.innerHTML = cmpCaHTML({ produto_id: d.dataset.prod }); }));
  cmpDestCabSincronizar();
  cmpAtualizarSbItens();
  cmpAtualizarChips();
}




function cmpItemTemHorimetro(it){ return it.categoria_custo === "combustivel" && it.destino === "equipamento"; }
function cmpItemExtrasHTML(it, ed){
  const caDiv = it.produto_id ? `<div class="meta cmp-it-ca" data-prod="${esc(it.produto_id)}" title="CA do cadastro do produto">${  cmpCaHTML(it)}</div>` : "";
  return caDiv + cmpItemExtrasCorpo(it, ed);
}
function cmpItemExtrasCorpo(it, ed){
  if(!ed){
    const l = [];
    if(it._funcNome) l.push(`<div class="meta">Colaborador: ${esc(it._funcNome)}</div>`);
    if(it.observacoes) l.push(`<div class="meta">Obs.: ${esc(it.observacoes)}</div>`);
    if(it.horimetro !== null && it.horimetro !== undefined && it.horimetro !== "") l.push(`<div class="meta" title="só informação do item; não é leitura oficial da máquina">Horímetro: ${esc(Number(it.horimetro).toLocaleString("pt-BR", { maximumFractionDigits: 1 }))} h</div>`);
    return l.join("");
  }
  const aberto = !!(it.funcionario_id || it.observacoes);
  return `<div class="cmp-it-extra">
    <button type="button" class="btn-sec btn-sm cmp-it-extra-btn" title="Colaborador (exame, EPI, uniforme) e observação do item"${aberto ? ' style="display:none;"' : ""}>＋ colaborador / obs.</button>
    <div class="cmp-it-extra-campos"${aberto ? "" : ' style="display:none;"'}>
      <div class="cmp-ri-pick"><input class="cmp-it-func" placeholder="colaborador (opcional): buscar pelo nome" value="${esc(it._funcNome || "")}" autocomplete="off" title="não sai no PDF do pedido" /><div class="autocomplete-lista" style="display:none;"></div></div>
      <textarea class="cmp-it" data-f="observacoes" rows="1" placeholder="observação do item (sai no PDF)" style="width:100%;resize:none;overflow:hidden;min-height:30px;margin-top:3px;font-size:12px;">${esc(it.observacoes || "")}</textarea>
    </div>
  </div>`;
}
let _cmpFuncs = null;
async function cmpCarregarColaboradores(){
  if(_cmpFuncs) return _cmpFuncs;
  const { data, error } = await sb.from("funcionarios").select("id,nome").eq("ativo", true).order("nome");
  if(error){ console.warn("funcionarios:", error.message); return []; }
  _cmpFuncs = data || [];
  return _cmpFuncs;
}
function cmpLigarColaborador(inp){
  const lista = inp.parentElement.querySelector(".autocomplete-lista");
  const item = () => _cmpItens[Number(inp.closest("tr")?.dataset.idx)];
  const fechar = () => { lista.innerHTML = ""; lista.style.display = "none"; };
  inp.addEventListener("input", debounce(async () => {
    const it = item(); if(!it) return;
    const termo = inp.value.trim();
    if(!termo){ it.funcionario_id = null; it._funcNome = null; fechar(); return; }
    if(termo !== it._funcNome){ it.funcionario_id = null; it._funcNome = null; }
    const base = await cmpCarregarColaboradores();
    const t = termo.toLowerCase();
    const res = base.filter(f => String(f.nome || "").toLowerCase().includes(t)).slice(0, 15);
    lista.innerHTML = res.length ? res.map(f => `<div class="resultado-item" data-id="${esc(f.id)}">${esc(f.nome)}</div>`).join("") : `<div class="resultado-item vazio">Nenhum funcionário ativo com esse nome.</div>`;
    lista.style.display = "";
    lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("mousedown", ev => {
      ev.preventDefault();
      const f = res.find(x => x.id === d.dataset.id), it2 = item(); if(!f || !it2) return;
      it2.funcionario_id = f.id; it2._funcNome = f.nome; inp.value = f.nome; inp.classList.remove("txt-perigo"); fechar();
    }));
  }, 200));
  inp.addEventListener("blur", () => {
    setTimeout(fechar, 150);
    const it = item(); if(!it) return;
    inp.classList.toggle("txt-perigo", !!inp.value.trim() && !it.funcionario_id);
    if(inp.value.trim() && !it.funcionario_id) inp.title = "escolha o colaborador na lista (texto solto não é gravado)";
  });
}


async function cmpSugerirDestinoNatureza(it){
  if(!it || cmpItemTipo(it) === "reposicao" || !it.natureza_id) return;
  const n = _cmpNatMap[it.natureza_id]; if(!n) return;
  const nomes = [n.odoo_nome, n.nome].filter(Boolean).map(x => String(x).trim().toUpperCase());
  const c = _cmpCentros.find(cc => cc.ativo && Array.isArray(cc.odoo_naturezas) && cc.odoo_naturezas.some(x => nomes.includes(String(x).trim().toUpperCase())));
  if(!c || (it.destino === "centro_custo" && it.centro_custo_id === c.id)) return;
  const rotulo = `${CMP_CENTRO_TIPO[c.tipo] || "Centro"}: ${c.nome}`;
  if(it.destino && it.destino !== "estoque"){
    if(!await uiConfirmar({ titulo: "Destino sugerido pela natureza", texto: `A natureza "${n.nome}" costuma ir para o centro ${rotulo}. Trocar o destino deste item (hoje ${cmpDestinoTxt(it)}) para ${rotulo}? "Manter" deixa o destino atual.`, confirmar: "Trocar destino", cancelar: "Manter" })) return;
    if(!_cmpItens.includes(it)) return;
  }
  const tinhaRateio = cmpTemRateio(it);
  Object.assign(it, cmpDestinoDoValor("cc:" + c.id));
  cmpItemDestinoTrocado(it, tinhaRateio);
  it.horimetro = null;
  renderItensPedido(); cmpAplicarMetodoPadrao(it);
  aviso("app-aviso", `Destino sugerido pela natureza: ${rotulo}. Dá para trocar na coluna Destino.`, "ok");
}
function cmpItemTotalHTML(it){ const ipi = cmpItemIpi(it); return brl(cmpItemTotal(it)) + (ipi ? `<div class="meta" title="IPI incluído no total do item">IPI ${brl(ipi)}</div>` : ""); }

function cmpCrescerTextarea(t){ t.style.height = "auto"; t.style.height = Math.max(34, t.scrollHeight + 2) + "px"; }

function cmpRenderRodapeItens(){
  cmpRenderApropriacao();
  const tf = $("cmp-itens-rodape"); if(!tf) return;
  if(!_cmpItens.length){ tf.innerHTML = ""; return; }
  const itens = cmpSomaItens(_cmpItens), ipi = cmpSomaIpi(_cmpItens), frete = Number($("cmp-frete").value || 0), desc = Number($("cmp-desc").value || 0);
  const linha = (rot, val, forte) => `<tr><td colspan="6" style="text-align:right;${forte ? "font-weight:700;" : ""}">${esc(rot)}</td><td class="num"${forte ? ' style="font-weight:700;"' : ""}>${esc(val)}</td><td colspan="7"></td></tr>`;
  const st = cmpPedIcmsSt(), outras = cmpPedOutras();
  tf.innerHTML = linha("Itens", brl(itens)) + (ipi ? linha("IPI", brl(ipi)) : "") + (frete ? linha("Frete", brl(frete)) : "") + (desc ? linha("Desconto", "− " + brl(desc)) : "")
    + (st ? linha("ICMS ST", brl(st)) : "") + (outras ? linha("Outras despesas", brl(outras)) : "")
    + linha("Total", brl(itens + ipi + frete - desc + st + outras), true);
}
function cmpAtualizarSbItens(){
  cmpRascAgendar();
  const sbi = $("sb-cmp-itens"); if(sbi){ sbi.querySelector(".sb-num").textContent = _cmpItens.length; sbi.classList.toggle("zero", !_cmpItens.length); } }


async function cmpTrocarTipoItem(it, tipo){
  if(tipo === "reposicao" && cmpProdutoEhServico(it)){ aviso("app-aviso", "Serviço consumido não entra no estoque: informe a obra, a TAG ou o setor.", "erro"); renderItensPedido(); return; }
  if(tipo === "aplicacao_direta" && cmpItemTipo(it) !== "aplicacao_direta" && !(await cmpConfirmarDiretoDeEstoque([it]))){ renderItensPedido(); return; }
  cmpAplicarTipoItem(it, tipo);
  renderItensPedido();
  if(tipo === "aplicacao_direta") cmpAplicarMetodoPadrao(it);
}

function cmpAplicarTipoItem(it, tipo){
  it._tipo = tipo;
  if(Array.isArray(it._rateio) && it._rateio.length){ it._rateio = null; it._segue = false; it._rateioDirty = true; }
  if(tipo === "reposicao"){
    Object.assign(it, { destino: "estoque", obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null, metodo: null, horimetro: null });
    it._metAuto = true;
  } else {
    const d = cmpDestinoDiretoPadrao();
    Object.assign(it, d);
    if(d._rateio) it._rateio = d._rateio.map(r => ({ ...r }));
    it._segue = !!d._segue;
  }
  if(it._natAuto){ it.natureza_id = cmpNatPadrao(tipo, it.categoria_custo); cmpNatFrotaSugerir(it); }
}


function cmpAddItem(p){
  if(!p?.id) return;
  if(p.unidade) _cmpProdUn[p.id] = p.unidade;
  const srv = p.tipo_item === "servico"; _cmpProdSrv[p.id] = srv; cmpProdPadraoGuardar(p);


  const cab = cmpTipoCab();
  if(!cab){ aviso("app-aviso", "Escolha o tipo de compra no Cabeçalho (reposição de estoque ou aplicação direta) antes de adicionar itens.", "erro"); ativarTabPedido("cabecalho"); return; }
  const tipo = srv ? "aplicacao_direta" : cab;
  if(srv && cab === "reposicao") aviso("app-aviso", `"${prodTxt(p)}" é serviço e não entra no estoque: ficou como aplicação direta (exceção). Escolha a obra, a TAG ou o setor na linha.`, "aviso");
  const d = tipo === "reposicao" ? { destino: "estoque", obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null } : cmpDestinoDiretoPadrao();
  const it = { produto_id: p.id, descricao: `${prodTxt(p)}`, unidade: p.unidade || "un", quantidade: 1,
    valor_unitario: Number(p.custo_ultimo || 0), categoria_custo: p.categoria_custo || (srv ? "servico_terceiro" : "peca"), ipi_percentual: 0, icms_percentual: 0, ...d, quantidade_recebida: 0,
    _tipo: tipo, natureza_id: null, _natAuto: true, metodo: null, _metAuto: true };
  it.natureza_id = cmpNatPadrao(tipo, it.categoria_custo); cmpNatFrotaSugerir(it);
  _cmpItens.push(it);
  renderItensPedido();
  if(tipo === "aplicacao_direta") cmpAplicarMetodoPadrao(it);
}







function cmpMaquinasPode(it, ed){
  if(cmpItemTipo(it) === "reposicao" || !["obra", "centro_custo"].includes(it.destino)) return false;
  if(!(it.destino === "obra" ? it.obra_id : it.centro_custo_id)) return false;
  if(cmpTemRateio(it) && !cmpRatEhMaquinas(it)) return false;
  if(ed) return true;
  return !!it.id && cmpPodeOperar() && ["aprovado", "enviado", "parcialmente_recebido", "recebido"].includes(_cmpAtual?.status);
}
async function cmpAbrirMaquinas(idx){
  const it = idx === null ? null : _cmpItens[idx]; if(idx !== null && !it) return;
  const ed = cmpEditavel();
  let onde;
  if(it){ if(!cmpMaquinasPode(it, ed)) return; onde = { destino: it.destino, id: it.destino === "obra" ? it.obra_id : it.centro_custo_id }; }
  else { const dv = $("cmp-dest-custo")?.value || ""; if(!ed || !dv.startsWith("obra:")) return; onde = { destino: "obra", id: dv.slice(5) }; }
  const modo = it && !ed ? "ajuste" : "pedido";
  const dataRef = _cmpAtual?.data_pedido || hojeISO();
  let sug = [];
  if(onde.destino === "obra"){
    const { data, error } = await sb.rpc("pedido_rateio_maquinas_sugerir", { p_obra: onde.id, p_data: dataRef });
    if(error) aviso("app-aviso", "As máquinas da obra não vieram (" + error.message + "). Marque à mão.", "aviso"); else sug = data || [];
  }
  const atual = it ? (cmpRatEhMaquinas(it) ? it._rateio : [])
                   : (_cmpRatPadraoOnde === "obra:" + onde.id ? _cmpRatPadrao.map(id => ({ equipamento_id: id, fracao: _cmpRatPadraoFr?.get(id) ?? 1 / _cmpRatPadrao.length })) : []);
  const sugeriu = !atual.length && sug.some(s => Number(s.fracao) > 0);
  const base = atual.length ? atual : sug.filter(s => Number(s.fracao) > 0).map(s => ({ equipamento_id: s.equipamento_id, fracao: Number(s.fracao) }));
  const total = it ? cmpItemBase(it) : 0;
  _cmpRat = { idx, total, onde, modo, rs: total > 0 ? new Map() : null,
    sel: new Map(base.map(r => [r.equipamento_id, Math.round(Number(r.fracao) * 10000) / 100])),
    mob: new Set(sug.filter(s => s.mobilizada).map(s => s.equipamento_id)), dias: new Map(sug.map(s => [s.equipamento_id, Number(s.dias_diario || 0)])) };
  if(_cmpRat.rs) cmpRatRsDasFracoes(_cmpRat, new Map(base.map(r => [r.equipamento_id, Number(r.fracao)])));
  const ondeTxt = onde.destino === "obra" ? "a obra " + cmpObraCurta(onde.id) : "o setor " + (cmpCentroCurto(onde.id) || "?");
  const mes = new Date(dataRef + "T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const crit = sug.find(s => Number(s.fracao) > 0)?.criterio;
  $("cmp-rat-titulo").textContent = it ? `Máquinas — ${String(semCodOdoo(it.descricao) || "item").slice(0, 60)}` : "Máquinas padrão dos itens novos";
  $("cmp-rat-ajuda").textContent = `O custo fica em ${ondeTxt} e cai em cada máquina marcada, na proporção (uma linha de custo por máquina, todas com ${onde.destino === "obra" ? "a obra" : "o setor"}). Só o dono do custo ${onde.destino === "obra" ? "da obra" : "do setor"} assina.`
    + (sugeriu ? (crit === "diario" ? ` Sugestão pelos dias de diário de cada máquina na obra em ${mes}; ajuste à vontade.` : ` Sem diário da obra em ${mes}: partes iguais entre as máquinas mobilizadas; ajuste à vontade.`) : "")
    + (modo === "ajuste" ? " Pedido aprovado: muda só a divisão entre as máquinas, até o fim do mês de competência da nota, e pede o motivo." : it ? " Gravado no Salvar." : " Os itens novos nascem com estas máquinas; ajuste item a item depois, se precisar.");
  $("btn-cmp-rat-limpar").textContent = "Sem máquina";
  $("btn-cmp-rat-ok").textContent = modo === "ajuste" ? "Gravar ajuste" : "Aplicar";
  cmpRatMostrar();
}
async function cmpMaquinasAjustar(it, linsMaq){
  const v = await uiPedirValores({ titulo: "Ajustar máquinas", texto: `${cmpOndeTxt(it)} · ${cmpMaquinasTxt(linsMaq)}. O valor, o fornecedor e ${it.destino === "obra" ? "a obra" : "o setor"} não mudam.`, confirmar: "Gravar ajuste",
    campos: [{ id: "motivo", rotulo: "Motivo do ajuste (fica no histórico do pedido)", tipo: "textarea", linhas: 2, obrigatorio: true }] });
  if(!v) return false;
  const motivo = String(v.motivo || "").trim();
  if(motivo.length < 5){ aviso("app-aviso", "Escreva o motivo do ajuste.", "erro"); return false; }
  const { error } = await sb.rpc("pedido_item_rateio_ajustar", { p_item: it.id, p_linhas: cmpRatPayload(linsMaq), p_motivo: motivo });
  if(error){ aviso("app-aviso", "Ajuste não gravado: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return false; }
  aviso("app-aviso", "Divisão entre as máquinas ajustada.", "ok");
  return true;
}



function cmpAbrirRateio(idx){
  if(idx === null && ($("cmp-dest-custo")?.value || "").startsWith("obra:")){ cmpAbrirMaquinas(null); return; }
  if(!cmpEditavel()) return;
  if($("btn-cmp-rat-limpar")) $("btn-cmp-rat-limpar").textContent = "Sem rateio";
  if($("btn-cmp-rat-ok")) $("btn-cmp-rat-ok").textContent = "Aplicar";
  const it = idx === null ? null : _cmpItens[idx]; if(idx !== null && !it) return;
  const atual = it ? (cmpTemRateio(it) ? it._rateio : (it.equipamento_id ? [{ equipamento_id: it.equipamento_id, fracao: 1 }] : []))
                   : (_cmpRatPadrao.length ? _cmpRatPadrao.map(id => ({ equipamento_id: id, fracao: 1 / _cmpRatPadrao.length })) : ($("cmp-equip").value ? [{ equipamento_id: $("cmp-equip").value, fracao: 1 }] : []));


  const total = it ? cmpItemBase(it) : 0;
  _cmpRat = { idx, total, rs: total > 0 ? new Map() : null, sel: new Map(atual.map(r => [r.equipamento_id, Math.round(Number(r.fracao) * 10000) / 100])) };
  if(_cmpRat.rs) cmpRatRsDasFracoes(_cmpRat, new Map(atual.map(r => [r.equipamento_id, Number(r.valor) > 0 ? Number(r.valor) : Number(r.fracao)])));
  $("cmp-rat-titulo").textContent = it ? `Rateio entre TAGs — ${(it.descricao || "item").slice(0, 60)}` : "TAGs padrão dos itens novos";
  $("cmp-rat-ajuda").textContent = it
    ? (total > 0
      ? `Marque as TAGs e ajuste o % ou o valor em R$ (um recalcula o outro; a última TAG fica com o resto). A soma tem de bater com o total do item, ${brl(total)}. O custo cai em cada TAG na proporção e cada TAG pede a assinatura do seu dono do custo. O rateio é gravado no Salvar.`
      : "Marque as TAGs e ajuste os percentuais (partes iguais por padrão). Sem preço no item, o rateio é só por %. O custo do item cai em cada TAG na proporção e cada TAG pede a assinatura do seu dono do custo. O rateio é gravado no Salvar.")
    : "Os itens novos de aplicação direta nascem rateados entre estas TAGs em partes iguais (a primeira vira a TAG padrão do cabeçalho). Ajuste item a item depois, se precisar.";
  cmpRatMostrar();
}
function cmpRatMostrar(){
  $("cmp-rat-busca").value = "";
  cmpRatRender();
  $("cmp-rat-modal").style.display = "flex";
  $("cmp-rat-busca").focus();
}
const cmpR2 = v => Math.round(Number(v || 0) * 100) / 100;

function cmpRatOrdem(r){
  const ord = _cmpEquips.filter(e => r.sel.has(e.id)).map(e => e.id);
  [...r.sel.keys()].forEach(id => { if(!ord.includes(id)) ord.push(id); });
  return ord;
}
function cmpRatPctDoRs(r, v){ return r.total > 0 ? Math.round(Number(v || 0) / r.total * 1000000) / 10000 : 0; }

function cmpRatRsDasFracoes(r, pesos){
  const ids = cmpRatOrdem(r), soma = ids.reduce((s, id) => s + Number(pesos.get(id) || 0), 0);
  let acc = 0;
  ids.forEach((id, i) => {
    const v = i === ids.length - 1 ? cmpR2(r.total - acc) : cmpR2(soma > 0 ? r.total * Number(pesos.get(id) || 0) / soma : 0);
    r.rs.set(id, v); r.sel.set(id, cmpRatPctDoRs(r, v)); acc = cmpR2(acc + v);
  });
}

function cmpRatAbsorver(r, editado){
  const ids = cmpRatOrdem(r); if(ids.length < 2) return;
  const ult = ids[ids.length - 1]; if(editado === ult) return;
  const outros = ids.slice(0, -1).reduce((s, id) => cmpR2(s + Number(r.rs.get(id) || 0)), 0);
  const v = cmpR2(r.total - outros);
  r.rs.set(ult, v); r.sel.set(ult, cmpRatPctDoRs(r, v));
}

function cmpRatSincInputs(editado, campo){
  const r = _cmpRat; if(!r) return;
  $("cmp-rat-lista").querySelectorAll("tr[data-eq]").forEach(tr => {
    const id = tr.dataset.eq; if(!r.sel.has(id)) return;
    const p = tr.querySelector(".cmp-rat-pct"), v = tr.querySelector(".cmp-rat-rs");
    if(p && !(id === editado && campo === "pct")) p.value = r.sel.get(id);
    if(v && r.rs && !(id === editado && campo === "rs")) v.value = (r.rs.get(id) ?? 0).toFixed(2);
  });
}
function cmpRatRender(){
  const r = _cmpRat; if(!r) return;
  const f = cmpNorm($("cmp-rat-busca").value.trim());
  const comRs = !!r.rs;
  if($("cmp-rat-th-rs")) $("cmp-rat-th-rs").style.display = comRs ? "" : "none";

  const termos = f.split(/\s+/).filter(Boolean);
  let lista = cmpEquipsPorTipo().filter(e => r.sel.has(e.id) || !termos.length || termos.every(t => cmpTagBuscaTxt(e).includes(t)));

  const mob = r.mob && r.mob.size ? r.mob : null;
  if(mob) lista = lista.filter(e => mob.has(e.id)).concat(lista.filter(e => !mob.has(e.id)));
  const grupo = (e, k) => !mob ? "" : (k === 0 && mob.has(e.id) ? `<tr><td colspan="${comRs ? 4 : 3}" class="rotulo-caps">Mobilizadas na obra</td></tr>` : "")
    + (!mob.has(e.id) && (k === 0 || mob.has(lista[k - 1].id)) ? `<tr><td colspan="${comRs ? 4 : 3}" class="rotulo-caps">Outras</td></tr>` : "");
  const dias = e => r.dias && r.dias.get(e.id) ? ` <span class="meta">${esc(r.dias.get(e.id))} dia(s) de diário no mês</span>` : "";
  $("cmp-rat-lista").innerHTML = lista.map((e, k) => { const on = r.sel.has(e.id); return `${  grupo(e, k)}<tr data-eq="${esc(e.id)}"${on ? ' class="sep-ok"' : ""}>
    <td><input type="checkbox" class="cmp-rat-chk"${on ? " checked" : ""} /></td>
    <td>TAG ${esc(e.codigo)}${e.nome ? ` <span class="meta">${esc(e.nome)}</span>` : ""} <span class="meta">${esc([e.placa, CMP_TAG_TIPO_LBL[e.tipo] || e.tipo].filter(Boolean).join(" · "))}</span>${  dias(e)}</td>
    <td>${on ? `<input type="number" class="cmp-rat-pct" min="0.0001" max="100" step="0.0001" value="${esc(r.sel.get(e.id))}" style="width:90px;text-align:right;" />` : ""}</td>
    ${comRs ? `<td>${on ? `<input type="number" class="cmp-rat-rs" min="0.01" step="0.01" value="${esc((r.rs.get(e.id) ?? 0).toFixed(2))}" style="width:110px;text-align:right;" />` : ""}</td>` : ""}</tr>`; }).join("")
    || `<tr><td colspan="${comRs ? 4 : 3}" class="vazio">Nenhuma TAG com esse texto.</td></tr>`;
  $("cmp-rat-lista").querySelectorAll(".cmp-rat-chk").forEach(cb => cb.addEventListener("change", () => {
    const id = cb.closest("tr").dataset.eq;
    if(cb.checked) r.sel.set(id, 0); else { r.sel.delete(id); if(r.rs) r.rs.delete(id); }
    cmpRatIgualar();
  }));
  $("cmp-rat-lista").querySelectorAll(".cmp-rat-pct").forEach(inp => inp.addEventListener("input", () => {
    const id = inp.closest("tr").dataset.eq, v = Number(inp.value || 0);
    r.sel.set(id, v);
    if(r.rs){ r.rs.set(id, cmpR2(r.total * v / 100)); cmpRatAbsorver(r, id); cmpRatSincInputs(id, "pct"); }
    cmpRatSoma();
  }));
  $("cmp-rat-lista").querySelectorAll(".cmp-rat-rs").forEach(inp => inp.addEventListener("input", () => {
    const id = inp.closest("tr").dataset.eq, v = cmpR2(inp.value);
    r.rs.set(id, v); r.sel.set(id, cmpRatPctDoRs(r, v));
    cmpRatAbsorver(r, id); cmpRatSincInputs(id, "rs");
    cmpRatSoma();
  }));
  cmpRatSoma();
}

function cmpRatIgualar(){
  const r = _cmpRat; if(!r) return;
  const ids = cmpRatOrdem(r), n = ids.length;
  if(n && r.rs){
    const base = Math.floor(r.total * 100 / n) / 100;
    ids.forEach((id, i) => { const v = i === n - 1 ? cmpR2(r.total - base * (n - 1)) : base; r.rs.set(id, v); r.sel.set(id, cmpRatPctDoRs(r, v)); });
  } else if(n){
    const base = Math.floor(10000 / n) / 100, resto = Math.round((100 - base * n) * 100) / 100;
    ids.forEach((id, i) => r.sel.set(id, i === n - 1 ? Math.round((base + resto) * 100) / 100 : base));
  }
  cmpRatRender();
}
function cmpRatSoma(){
  const r = _cmpRat; if(!r) return;
  if(!r.sel.size){ $("cmp-rat-soma").innerHTML = "Nenhuma TAG marcada."; return; }
  if(r.rs){
    const soma = cmpR2([...r.sel.keys()].reduce((s, id) => s + Number(r.rs.get(id) || 0), 0));
    const pct = cmpRatPctDoRs(r, soma).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    $("cmp-rat-soma").innerHTML = `${r.sel.size} TAG(s) · Soma: <strong>${brl(soma)}</strong> de ${brl(r.total)} (${esc(pct)}%)`
      + (Math.abs(soma - r.total) > 0.01 ? ' <span class="txt-aviso">(a soma tem de bater com o total do item)</span>' : "");
    return;
  }
  const soma = Math.round([...r.sel.values()].reduce((s, v) => s + Number(v || 0), 0) * 100) / 100;
  $("cmp-rat-soma").innerHTML = `${r.sel.size} TAG(s) · soma <strong>${soma.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</strong>${Math.abs(soma - 100) > 0.01 ? ' <span class="txt-aviso">(ao aplicar, as partes são ajustadas para somar 100%)</span>' : ""}`;
}
function cmpRatAplicar(){
  const r = _cmpRat; if(!r) return;
  let ids, rateio;
  if(r.rs && r.idx !== null){

    ids = cmpRatOrdem(r);
    if(!ids.length){ aviso("app-aviso", "Marque ao menos uma TAG.", "erro"); return; }
    if(ids.some(id => !(Number(r.rs.get(id)) > 0))){ aviso("app-aviso", "Os valores em R$ precisam ser maiores que zero.", "erro"); return; }
    const soma = cmpR2(ids.reduce((s, id) => s + Number(r.rs.get(id)), 0));
    if(Math.abs(soma - r.total) > 0.01){ aviso("app-aviso", `A soma do rateio (${brl(soma)}) não bate com o total do item (${brl(r.total)}). Ajuste os valores ou use Igualar.`, "erro"); return; }
    rateio = cmpOrdenarRateio(ids.map(id => ({ destino: "equipamento", equipamento_id: id, fracao: Number(r.rs.get(id)) / r.total, valor: Number(r.rs.get(id)) })));
  } else {
    ids = [...r.sel.keys()].filter(id => Number(r.sel.get(id)) > 0);
    if(r.sel.size && !ids.length){ aviso("app-aviso", "Os percentuais precisam ser maiores que zero.", "erro"); return; }
    const soma = ids.reduce((s, id) => s + Number(r.sel.get(id)), 0);
    rateio = cmpOrdenarRateio(ids.map(id => ({ destino: "equipamento", equipamento_id: id, fracao: Number(r.sel.get(id)) / soma })));
  }
  if(r.onde){
    if(!ids.length){ aviso("app-aviso", "Marque ao menos uma máquina (ou use Sem máquina).", "erro"); return; }
    const linsMaq = rateio.map(x => ({ destino: r.onde.destino, obra_id: r.onde.destino === "obra" ? r.onde.id : null, centro_custo_id: r.onde.destino === "centro_custo" ? r.onde.id : null,
      equipamento_id: x.equipamento_id, destino_acessorio_id: null, natureza_id: null, metodo: null, fracao: x.fracao, ...(x.valor !== undefined ? { valor: x.valor } : {}) }));
    if(r.idx === null){
      _cmpRatPadrao = linsMaq.map(l => l.equipamento_id); _cmpRatPadraoFr = new Map(linsMaq.map(l => [l.equipamento_id, l.fracao])); _cmpRatPadraoOnde = "obra:" + r.onde.id;
      cmpRatPadraoTxt(); cmpRatFechar(); return;
    }
    const it = _cmpItens[r.idx]; if(!it) return;
    if(r.modo === "ajuste"){ cmpRatFechar(); cmpMaquinasAjustar(it, linsMaq).then(ok => { if(ok && _cmpAtual?.id) abrirPedido(_cmpAtual.id); }); return; }
    it.equipamento_id = linsMaq[0].equipamento_id; it._rateio = linsMaq; it._segue = false; it._rateioDirty = true;
    renderItensPedido(); cmpRatFechar(); return;
  }
  if(r.idx === null){
    _cmpRatPadrao = rateio.length >= 2 ? rateio.map(x => x.equipamento_id) : [];
    _cmpRatPadraoFr = null; _cmpRatPadraoOnde = rateio.length >= 2 ? "eq:" + rateio[0].equipamento_id : "";
    if(rateio.length) cmpDestCabDefinir("eq:" + rateio[0].equipamento_id);
    cmpRatPadraoTxt(); cmpAtualizarChips();
  } else {
    const it = _cmpItens[r.idx]; if(!it) return;
    if(!ids.length){ aviso("app-aviso", "Marque ao menos uma TAG.", "erro"); return; }
    const tinha = cmpTemRateio(it);
    Object.assign(it, { destino: "equipamento", obra_id: null, equipamento_id: rateio[0].equipamento_id, centro_custo_id: null, destino_acessorio_id: null });
    it._rateio = rateio.length >= 2 ? rateio : null;
    it._rateioDirty = it._rateioDirty || tinha || rateio.length >= 2;
    renderItensPedido();
  }
  cmpRatFechar();
}
function cmpRatLimpar(){
  const r = _cmpRat; if(!r) return;
  if(r.modo === "ajuste"){ aviso("app-aviso", "Pedido aprovado: para tirar as máquinas, volte o pedido a rascunho.", "aviso"); return; }
  if(r.idx === null){ _cmpRatPadrao = []; _cmpRatPadraoFr = null; _cmpRatPadraoOnde = ""; cmpRatPadraoTxt(); }
  else { const it = _cmpItens[r.idx]; if(it && cmpTemRateio(it)){ it._rateio = null; it._rateioDirty = true; if(r.onde) it.equipamento_id = null; renderItensPedido(); } }
  cmpRatFechar();
}
function cmpRatFechar(){ _cmpRat = null; if($("cmp-rat-modal")) $("cmp-rat-modal").style.display = "none"; }
function cmpRatPadraoTxt(){
  const el = $("cmp-rat-padrao-txt"); if(!el) return;
  const txt = _cmpRatPadraoOnde.startsWith("obra:") && _cmpRatPadrao.length
    ? "Itens novos com as máquinas: " + cmpMaquinasTxt(_cmpRatPadrao.map(id => ({ equipamento_id: id, fracao: _cmpRatPadraoFr?.get(id) ?? 1 / _cmpRatPadrao.length })))
    : _cmpRatPadrao.length >= 2 ? "Itens novos rateados em partes iguais: " + _cmpRatPadrao.map(id => "TAG " + (cmpEq(id) || "?")).join(" + ") : "";
  if(txt){ el.style.display = ""; el.textContent = txt; }
  else { el.style.display = "none"; el.textContent = ""; }
}





function cmpItemViolaSoMaquina(it){
  if(!it || cmpItemTipo(it) === "reposicao") return false;
  return cmpTemRateio(it) ? it._rateio.some(l => cmpRatLinhaViola(l, it.natureza_id)) : cmpRatLinhaViola(it, it.natureza_id);
}
function cmpRatLinhaDoItem(it, fracao){
  return { destino: it.destino, equipamento_id: ["equipamento", "obra"].includes(it.destino) ? it.equipamento_id || null : null, obra_id: it.destino === "obra" ? it.obra_id || null : null,
           centro_custo_id: it.centro_custo_id || null, destino_acessorio_id: it.destino_acessorio_id || null, natureza_id: null, metodo: null, fracao: fracao ?? 1 };
}


function cmpItemDestinoTrocado(it, tinhaRateio){
  if(_cmpRatPed.length && it.destino && it.destino !== "estoque"){ it._rateio = [cmpRatLinhaDoItem(it, 1)]; it._segue = false; it._rateioDirty = true; return; }
  if(tinhaRateio){ it._rateio = null; it._segue = false; it._rateioDirty = true; }
}
function cmpObraCurta(id){ const o = _cmpObraMap[id]; return o ? o.codigo : (cmpObra(id) || "Obra ?"); }

function cmpRatPedObras(){ return _cmpRatPed.filter(l => l.destino === "obra" && l.obra_id); }


function cmpRatPedPula(it){ return _cmpRatPed.some(l => cmpRatLinhaViola(l, it.natureza_id)); }

function cmpRatPedAplicar(lins){
  _cmpRatPed = lins.map(l => ({ ...l })); _cmpRatPedDirty = true;
  const pulados = [];
  _cmpItens.filter(it => cmpItemTipo(it) === "aplicacao_direta" && (!cmpTemRateio(it) || it._segue)).forEach(it => {
    if(!_cmpRatPed.length){ if(it._segue){ it._rateio = null; it._segue = false; } return; }
    if(cmpRatPedPula(it)){ if(it._segue){ it._rateio = null; it._segue = false; } pulados.push(it); return; }
    Object.assign(it, cmpDestinoDoValor(cmpRatLinhaValor(_cmpRatPed[0])));
    it._rateio = _cmpRatPed.map(l => ({ ...l })); it._segue = true;
  });
  const obras = cmpRatPedObras();
  if(obras.length && cmpEditavel()) $("cmp-obra").value = obras[0].obra_id;
  cmpCabVisibilidade(); renderItensPedido();
  if(pulados.length) aviso("app-aviso", `${pulados.length} item(ns) de natureza só máquina não seguem o rateio do pedido e ficam na TAG: ${pulados.map(i => String(semCodOdoo(i.descricao) || "").slice(0, 40)).join(" · ")}. Use ⚖ no item para outra TAG ou acessório.`, "aviso");
}
function cmpRdTotal(alvo){

  if(alvo === "pedido") return cmpR2(_cmpItens.filter(i => cmpItemTipo(i) === "aplicacao_direta" && (!cmpTemRateio(i) || i._segue) && !cmpNatSoMaquina(i.natureza_id)).reduce((s, i) => s + cmpItemTotal(i), 0));
  const it = _cmpItens[alvo]; return it ? cmpItemTotal(it) : 0;
}
function cmpRdAbrir(alvo){
  if(!cmpEditavel()) return;
  const it = alvo === "pedido" ? null : _cmpItens[alvo]; if(alvo !== "pedido" && !it) return;
  const total = cmpRdTotal(alvo);
  const base = it ? (cmpTemRateio(it) ? it._rateio : (it.destino && it.destino !== "estoque" ? [cmpRatLinhaDoItem(it, 1)] : []))
                  : (_cmpRatPed.length ? _cmpRatPed : []);
  const lins = base.map(l => ({ dv: cmpRatLinhaValor(l), tag: l.destino === "obra" ? l.equipamento_id || "" : "", natureza_id: l.natureza_id || "", metodo: l.metodo || "", pct: Math.round(Number(l.fracao || 0) * 1000000) / 10000, rs: total > 0 ? cmpR2(total * Number(l.fracao || 0)) : 0 }));
  while(lins.length < 2) lins.push({ dv: "", tag: "", natureza_id: "", metodo: "", pct: 0, rs: 0 });
  _cmpRd = { alvo, total, linhas: lins };
  $("cmp-rd-titulo").textContent = it ? `Ratear o item — ${String(semCodOdoo(it.descricao) || "item").slice(0, 60)}` : "Ratear o pedido entre obras e destinos";
  $("cmp-rd-ajuda").textContent = (it
    ? "Cada linha leva um destino (obra, TAG, setor ou acessório) e a natureza (vazio = a do item); a linha de obra pode levar também a TAG, e o custo conta uma vez, na obra e na TAG. O método vem do item. O rateio do item vence o do pedido."
    : "Vale para todos os itens de aplicação direta. Um item que precisa ser diferente (a peça de uma máquina, por exemplo) recebe rateio próprio no ⚖. A linha de obra pode levar também a TAG. Natureza vazia = a de cada item; o método vem de cada item.")
    + (total > 0 ? ` A soma tem de dar 100% (${brl(total)}); um campo recalcula o outro e a última linha fica com o resto dos centavos.` : " Sem preço, o rateio é só por %.")
    + " O rateio é gravado no Salvar.";
  if($("btn-cmp-rd-seguir")) $("btn-cmp-rd-seguir").style.display = it && _cmpRatPed.length ? "" : "none";
  if($("btn-cmp-rd-limpar")) $("btn-cmp-rd-limpar").style.display = it && _cmpRatPed.length ? "none" : "";
  cmpRdRender();
  $("cmp-rd-modal").style.display = "flex";
}
function cmpRdNatItem(){ const r = _cmpRd; return r && r.alvo !== "pedido" ? (_cmpItens[r.alvo]?.natureza_id || null) : null; }
function cmpRdLinhaObj(l){
  const d = cmpDestinoDoValor(l.dv || "");
  return { ...d, destino: l.dv ? d.destino : "", equipamento_id: d.destino === "obra" ? l.tag || null : d.equipamento_id,
           natureza_id: l.natureza_id || null, metodo: l.metodo || null };
}

function cmpRdTagOptions(sel){
  const lista = cmpEquipsPorTipo();
  const extra = sel && !lista.some(e => e.id === sel) && _cmpEqMap[sel] ? [_cmpEqMap[sel]] : [];
  return `<option value="">— sem TAG —</option>` + extra.concat(lista).map(e => `<option value="${esc(e.id)}"${e.id === sel ? " selected" : ""}>TAG ${esc(e.codigo)} — ${esc(e.nome || "")}</option>`).join("");
}
function cmpRdRender(){
  const r = _cmpRd; if(!r) return;
  const comRs = r.total > 0, natItem = cmpRdNatItem();
  if($("cmp-rd-th-rs")) $("cmp-rd-th-rs").style.display = comRs ? "" : "none";
  $("cmp-rd-linhas").innerHTML = r.linhas.map((l, i) => {
    const viola = cmpRatLinhaViola(cmpRdLinhaObj(l), natItem);
    return `<tr data-i="${i}"${viola ? ` class="cmp-rd-erro" title="${esc(CMP_SO_MAQUINA_TXT)}"` : ""}>
      <td><select class="cmp-rd-dest" style="min-width:200px;max-width:260px;">${cmpDestinoDiretoOptions(l.dv)}</select>${viola ? `<div class="meta txt-perigo">só TAG ou acessório (natureza só máquina)</div>` : ""}</td>
      <td><select class="cmp-rd-nat" style="min-width:150px;max-width:190px;" title="Vazio = a natureza de cada item">${cmpNatOptions(l.natureza_id || "")}</select></td>
      <td class="cmp-rd-tagcel"><select class="cmp-rd-tag" title="TAG da obra (opcional): o custo conta uma vez, na obra e na TAG"${/^obra:./.test(l.dv || "") ? "" : " disabled"}>${  cmpRdTagOptions(l.tag || "")}</select></td>
      ${comRs ? `<td class="num"><input type="number" class="cmp-rd-rs" min="0" step="0.01" value="${esc(Number(l.rs || 0).toFixed(2))}" style="width:110px;text-align:right;" /></td>` : ""}
      <td class="num"><input type="number" class="cmp-rd-pct" min="0" max="100" step="0.0001" value="${esc(l.pct || 0)}" style="width:90px;text-align:right;" /></td>
      <td><button type="button" class="btn-sec btn-sm cmp-rd-rem" title="tirar esta linha">×</button></td>
    </tr>`; }).join("") || `<tr><td colspan="${comRs ? 6 : 5}" class="vazio">Nenhuma linha. Use "+ linha".</td></tr>`;
  const tb = $("cmp-rd-linhas");
  tb.querySelectorAll("tr[data-i]").forEach(tr => {
    const i = Number(tr.dataset.i), l = r.linhas[i];
    const sd = tr.querySelector(".cmp-rd-dest");
    sd.addEventListener("change", () => {
      if(sd.value === "ac:"){ cmpEscolherAcessorio(id => { if(id) l.dv = "ac:" + id; cmpRdRender(); }); return; }
      l.dv = sd.value; if(!/^obra:/.test(l.dv)) l.tag = ""; cmpRdRender();
    });
    cmpCampoTag(sd, "obra, TAG, placa ou setor…");
    tr.querySelector(".cmp-rd-nat").addEventListener("change", e => { l.natureza_id = e.target.value; cmpRdRender(); });
    const st = tr.querySelector(".cmp-rd-tag");
    st.addEventListener("change", () => { l.tag = st.value; });
    cmpCampoTag(st, /^obra:./.test(l.dv || "") ? "TAG (opcional)…" : "só na linha de obra");
    const ip = tr.querySelector(".cmp-rd-pct"), iv = tr.querySelector(".cmp-rd-rs");
    ip.addEventListener("input", () => { l.pct = Number(ip.value || 0); if(iv){ l.rs = cmpR2(r.total * l.pct / 100); iv.value = l.rs.toFixed(2); } cmpRdSoma(); });
    if(iv) iv.addEventListener("input", () => { l.rs = cmpR2(iv.value); l.pct = r.total > 0 ? Math.round(l.rs / r.total * 1000000) / 10000 : 0; ip.value = l.pct; cmpRdSoma(); });
    tr.querySelector(".cmp-rd-rem").addEventListener("click", () => { r.linhas.splice(i, 1); cmpRdRender(); });
  });
  cmpRdSoma();
}
function cmpRdSoma(){
  const r = _cmpRd; if(!r) return;
  const pct = Math.round(r.linhas.reduce((s, l) => s + Number(l.pct || 0), 0) * 10000) / 10000;
  const rs = cmpR2(r.linhas.reduce((s, l) => s + Number(l.rs || 0), 0));
  const fora = r.total > 0 ? Math.abs(rs - r.total) > 0.01 : Math.abs(pct - 100) > 0.01;
  $("cmp-rd-soma").innerHTML = `${esc(r.linhas.length)} ${r.linhas.length === 1 ? "linha" : "linhas"} · soma <strong>${esc(pct.toLocaleString("pt-BR", { maximumFractionDigits: 4 }))}%</strong>`
    + (r.total > 0 ? ` · ${esc(brl(rs))} de ${esc(brl(r.total))}` : "") + (fora ? ' <span class="txt-aviso">(a soma tem de dar 100%)</span>' : "");
}
function cmpRdIgualar(){
  const r = _cmpRd; if(!r || !r.linhas.length) return;
  const n = r.linhas.length;
  if(r.total > 0){
    const base = Math.floor(r.total * 100 / n) / 100;
    r.linhas.forEach((l, i) => { l.rs = i === n - 1 ? cmpR2(r.total - base * (n - 1)) : base; l.pct = Math.round(l.rs / r.total * 1000000) / 10000; });
  } else {
    const base = Math.floor(10000 / n) / 100;
    r.linhas.forEach((l, i) => { l.pct = i === n - 1 ? Math.round((100 - base * (n - 1)) * 100) / 100 : base; });
  }
  cmpRdRender();
}

function cmpRdResto(){
  const r = _cmpRd; if(!r || !r.linhas.length) return;
  const ult = r.linhas[r.linhas.length - 1], outros = r.linhas.slice(0, -1);
  if(r.total > 0){ ult.rs = cmpR2(r.total - outros.reduce((s, l) => s + Number(l.rs || 0), 0)); ult.pct = Math.round(ult.rs / r.total * 1000000) / 10000; }
  else ult.pct = Math.round((100 - outros.reduce((s, l) => s + Number(l.pct || 0), 0)) * 10000) / 10000;
  cmpRdRender();
}
function cmpRdAplicar(){
  const r = _cmpRd; if(!r) return;
  const natItem = cmpRdNatItem();
  const linhas = r.linhas.filter(l => l.dv || Number(l.pct) > 0 || Number(l.rs) > 0);
  if(linhas.some(l => !l.dv || l.dv === "estoque" || /:$/.test(l.dv))){ aviso("app-aviso", "Escolha o destino de cada linha (obra, TAG, setor ou acessório).", "erro"); return; }
  if(linhas.some(l => cmpRatLinhaViola(cmpRdLinhaObj(l), natItem))){ aviso("app-aviso", CMP_SO_MAQUINA_TXT + " Troque o destino da linha em vermelho.", "erro"); return; }
  let fr;
  if(r.total > 0){
    if(linhas.some(l => !(Number(l.rs) > 0))){ aviso("app-aviso", "Os valores em R$ precisam ser maiores que zero.", "erro"); return; }
    const soma = cmpR2(linhas.reduce((s, l) => s + Number(l.rs), 0));
    if(Math.abs(soma - r.total) > 0.01){ aviso("app-aviso", `A soma do rateio (${brl(soma)}) não bate com o total (${brl(r.total)}). Ajuste os valores, use Igualar ou Resto na última.`, "erro"); return; }
    fr = linhas.map(l => Number(l.rs) / soma);
  } else {
    if(linhas.some(l => !(Number(l.pct) > 0))){ aviso("app-aviso", "Os percentuais precisam ser maiores que zero.", "erro"); return; }
    const soma = linhas.reduce((s, l) => s + Number(l.pct), 0);
    if(Math.abs(soma - 100) > 0.01){ aviso("app-aviso", `A soma do rateio (${soma.toLocaleString("pt-BR")}%) tem de dar 100%. Use Igualar ou Resto na última.`, "erro"); return; }
    fr = linhas.map(l => Number(l.pct) / soma);
  }

  fr = fr.map(f => Math.round(f * 1000000) / 1000000);
  if(fr.length) fr[fr.length - 1] = Math.round((1 - fr.slice(0, -1).reduce((s, f) => s + f, 0)) * 1000000) / 1000000;
  const novas = linhas.map((l, i) => ({ ...cmpRdLinhaObj(l), fracao: fr[i], valor: r.total > 0 ? cmpR2(l.rs) : null }));
  if(r.alvo === "pedido"){
    cmpRatPedAplicar(novas);
    if(!novas.length) cmpDestCabDefinir("varios");
  } else {
    const it = _cmpItens[r.alvo]; if(!it) return;
    if(!novas.length){ aviso("app-aviso", "Inclua ao menos uma linha.", "erro"); return; }
    const tinha = cmpTemRateio(it);
    if(novas.length === 1 && !_cmpRatPed.length && !(novas[0].destino === "obra" && novas[0].equipamento_id)){
      Object.assign(it, cmpDestinoDoValor(cmpRatLinhaValor(novas[0])));
      if(novas[0].natureza_id) it.natureza_id = novas[0].natureza_id;
      if(novas[0].metodo){ it.metodo = novas[0].metodo; it._metAuto = false; }
      it._rateio = null; it._segue = false; it._rateioDirty = it._rateioDirty || tinha;
    } else {
      Object.assign(it, cmpDestinoDoValor(cmpRatLinhaValor(novas[0])));
      it._rateio = novas; it._segue = false; it._rateioDirty = true;
    }
    if(it.destino !== "equipamento") it.horimetro = null;
    renderItensPedido();
  }
  cmpRdFechar();
}

function cmpRdSeguir(){
  const r = _cmpRd; if(!r || r.alvo === "pedido") return;
  const it = _cmpItens[r.alvo]; if(!it) return;
  if(cmpRatPedPula(it)){ aviso("app-aviso", CMP_SO_MAQUINA_TXT + " Este item não pode seguir o rateio do pedido entre obras.", "erro"); return; }
  Object.assign(it, cmpDestinoDoValor(cmpRatLinhaValor(_cmpRatPed[0])));
  it._rateio = _cmpRatPed.map(l => ({ ...l })); it._segue = true; it._rateioDirty = true;
  renderItensPedido(); cmpRdFechar();
}
function cmpRdLimpar(){
  const r = _cmpRd; if(!r) return;
  if(r.alvo === "pedido"){ cmpRatPedAplicar([]); cmpDestCabDefinir("varios"); }
  else {
    const it = _cmpItens[r.alvo];
    if(it && cmpTemRateio(it)){ Object.assign(it, cmpDestinoDoValor(cmpRatLinhaValor(it._rateio[0]))); it._rateio = null; it._segue = false; it._rateioDirty = true; renderItensPedido(); }
  }
  cmpRdFechar();
}
function cmpRdFechar(){ _cmpRd = null; if($("cmp-rd-modal")) $("cmp-rd-modal").style.display = "none"; }

function cmpRatPayload(lins){
  return (lins || []).map(l => ({ destino: l.destino, equipamento_id: l.equipamento_id || null, obra_id: l.obra_id || null, centro_custo_id: l.centro_custo_id || null,
    destino_acessorio_id: l.destino_acessorio_id || null, natureza_id: l.natureza_id || null, metodo: l.metodo || null, fracao: Number(l.fracao), valor: l.valor ?? null }));
}

const CMP_RAT_COLS = "pedido_item_id,ordem,destino,equipamento_id,obra_id,centro_custo_id,destino_acessorio_id,natureza_id,metodo,fracao,valor,segue_pedido";
async function cmpRatCarregar(pedidoId, itemIds){
  const out = { porItem: {}, pedido: [] };
  const numerico = l => ({ ...l, fracao: Number(l.fracao), valor: l.valor === null ? null : Number(l.valor) });
  for(let i = 0; i < (itemIds || []).length; i += 200){
    const { data, error } = await sb.from("pedido_item_rateio").select(CMP_RAT_COLS).in("pedido_item_id", itemIds.slice(i, i + 200)).order("ordem");
    if(error){ console.warn("pedido_item_rateio:", error.message); break; }
    (data || []).forEach(r => { const x = out.porItem[r.pedido_item_id] = out.porItem[r.pedido_item_id] || { linhas: [], segue: true }; x.linhas.push(numerico(r)); if(!r.segue_pedido) x.segue = false; });
  }
  if(pedidoId){
    const { data, error } = await sb.from("pedido_rateio").select("ordem,destino,equipamento_id,obra_id,centro_custo_id,destino_acessorio_id,natureza_id,metodo,fracao,valor").eq("pedido_id", pedidoId).order("ordem");
    if(error) console.warn("pedido_rateio:", error.message); else out.pedido = (data || []).map(numerico);
  }
  return out;
}
async function cmpBuscarProdutos(termo){
  if(!termo || termo.length < 2) return [];
  const t = termo.replace(/[%,()]/g, " ").trim();


  const sesmt = cmpSoSesmt();
  let q = sb.from("produtos").select(`id,codigo,nome,unidade,estoque_atual,custo_ultimo,categoria_custo,fornecedor_padrao_id,tipo_compra_padrao,tipo_item,categoria:categorias_produto${sesmt ? "!inner" : ""}(nome,tipo_compra_padrao)`).eq("ativo", true).or(`nome.ilike.%${t}%,codigo.ilike.%${t}%`);
  if(sesmt) q = q.in("categoria.nome", CMP_CATS_EPI);
  const { data } = await q.order("nome").limit(25);
  (data || []).forEach(p => { _cmpProdSrv[p.id] = p.tipo_item === "servico"; cmpProdPadraoGuardar(p); });
  return data || [];
}
function cmpLigarBusca(inpId, listaId, aoEscolher){
  const inp = $(inpId), lista = $(listaId); if(!inp || !lista) return;
  let t = null;
  inp.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const termo = inp.value.trim();
      if(termo.length < 2){ lista.innerHTML = ""; lista.style.display = "none"; return; }
      const res = await cmpBuscarProdutos(termo);
      lista.innerHTML = res.length ? res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)}${cmpTagServico(p)} <span class="meta" style="float:right;">${p.tipo_item === "servico" ? "" : "estoque " + num(p.estoque_atual || 0) + " "}${esc(p.unidade || "un")}${p.custo_ultimo ? " · último " + brl(p.custo_ultimo) : ""}</span></div>`).join("")
        : `<div class="resultado-item vazio">Nenhum produto. Cadastre em Produtos ou use "+ Novo produto" / "+ Cadastrar serviço" (serviço consumido também é produto).</div>`;
      lista.style.display = "";
      lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => { const p = res.find(x => x.id === d.dataset.id); inp.value = ""; lista.innerHTML = ""; lista.style.display = "none"; aoEscolher(p); }));
    }, 250);
  });
}








const _cmpFornCampos = {};
function cmpNorm(s){ return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function cmpFornRotulo(f){ return f ? f.razao_social + (f.nome_fantasia && f.nome_fantasia !== f.razao_social ? ` (${f.nome_fantasia})` : "") : ""; }
function cmpCampoFornecedor(idSelect, placeholder){
  if(_cmpFornCampos[idSelect]) return _cmpFornCampos[idSelect];
  const sel = $(idSelect); if(!sel) return null;
  sel.style.display = "none";
  const wrap = document.createElement("div"); wrap.className = "forn-campo"; wrap.id = idSelect + "-busca-wrap";
  wrap.innerHTML = `<span class="forn-chip" style="display:none;"><strong></strong><button type="button" class="forn-chip-x" title="trocar o fornecedor">×</button></span>
    <input class="forn-busca" placeholder="${esc(placeholder || "razão social, fantasia ou CNPJ (≥ 2 letras)…")}" autocomplete="off" />
    <div class="autocomplete-lista" style="display:none;"></div>`;
  sel.insertAdjacentElement("afterend", wrap);
  const chip = wrap.querySelector(".forn-chip"), chipTxt = chip.querySelector("strong"), x = chip.querySelector(".forn-chip-x");
  const inp = wrap.querySelector(".forn-busca"), lista = wrap.querySelector(".autocomplete-lista");
  const fechar = () => { lista.style.display = "none"; lista.innerHTML = ""; };
  function atualizar(){
    const f = _cmpFornMap[sel.value];
    const texto = f ? cmpFornRotulo(f) : (sel.value ? (sel.options[sel.selectedIndex]?.text || sel.value) : "");
    chip.style.display = texto ? "" : "none"; chipTxt.textContent = texto;
    x.style.display = sel.disabled ? "none" : "";
    inp.style.display = texto ? "none" : ""; inp.disabled = sel.disabled;
  }
  const escolher = id => { sel.value = id || ""; inp.value = ""; fechar(); sel.dispatchEvent(new Event("change", { bubbles: true })); atualizar(); if(!id) inp.focus(); };

  const temSem = () => [...sel.options].some(o => o.value === CMP_SEM_FORN);
  const itemSem = `<div class="resultado-item" data-id="${esc(CMP_SEM_FORN)}"><strong>Sem fornecedor</strong> <span class="meta">pedidos sem fornecedor</span></div>`;
  function buscar(){
    const t = cmpNorm(inp.value.trim()), dig = t.replace(/\D/g, "");
    const comSem = temSem() && (t.length < 2 ? "sem".startsWith(t) : cmpNorm("sem fornecedor").includes(t));
    if(t.length < 2 && !comSem){ fechar(); return; }
    const res = t.length < 2 ? [] : _cmpForns.filter(f => cmpNorm(f.razao_social).includes(t) || cmpNorm(f.nome_fantasia).includes(t)
      || (dig.length >= 3 && String(f.cpf_cnpj || "").replace(/\D/g, "").includes(dig))).slice(0, 25);
    lista.innerHTML = (comSem ? itemSem : "") + (res.length
      ? res.map(f => `<div class="resultado-item" data-id="${esc(f.id)}"><strong>${esc(f.razao_social)}</strong>${f.nome_fantasia && f.nome_fantasia !== f.razao_social ? ` <span class="meta">${esc(f.nome_fantasia)}</span>` : ""}<span class="meta" style="float:right;">${esc([f.cpf_cnpj, f.cidade].filter(Boolean).join(" · "))}</span></div>`).join("")
      : (comSem ? "" : `<div class="resultado-item vazio">Nenhum fornecedor com esse nome ou CNPJ. Cadastre em Fornecedores.</div>`));
    lista.style.display = "";
    lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("mousedown", ev => { ev.preventDefault(); escolher(d.dataset.id); }));
  }
  inp.addEventListener("input", debounce(buscar, 150));
  inp.addEventListener("focus", () => { if(temSem()) buscar(); });
  inp.addEventListener("keydown", ev => {
    if(ev.key === "Enter"){ const d = lista.querySelector(".resultado-item[data-id]"); if(d){ ev.preventDefault(); escolher(d.dataset.id); } }
    if(ev.key === "Escape") fechar();
  });
  inp.addEventListener("blur", () => setTimeout(fechar, 150));
  x.addEventListener("click", () => escolher(""));
  sel.addEventListener("change", atualizar);
  _cmpFornCampos[idSelect] = { atualizar };
  atualizar();
  return _cmpFornCampos[idSelect];
}






const CMP_TAG_GRUPOS = [["caminhao", "Caminhões"], ["veiculo", "Veículos leves"], ["perfuratriz", "Perfuratrizes"], ["bomba", "Bombas"],
  ["compressor", "Compressores"], ["gerador", "Geradores"], ["escavadeira", "Escavadeiras"]];
const CMP_TAG_TIPO_LBL = { caminhao: "caminhão", veiculo: "veículo leve", perfuratriz: "perfuratriz", bomba: "bomba", compressor: "compressor",
  gerador: "gerador", escavadeira: "escavadeira", retroescavadeira: "retroescavadeira", outro: "outro" };
const CMP_TAG_GRUPO_BAIXA = 99;
let _cmpTagSoFrota = null;
function cmpEqFrota(e){ return !!e && (e.tipo === "caminhao" || e.tipo === "veiculo"); }
function cmpTagSoFrota(){ return _cmpTagSoFrota === null ? ["gestor_frota", "logistica"].includes(usuarioAtual?.cargo) : _cmpTagSoFrota; }
function cmpEqDoValor(v){ const s = String(v || ""), id = s.startsWith("eq:") ? s.slice(3) : s; return id ? (_cmpEqMap[id] || null) : null; }
function cmpTagRotulo(e){ return [e.codigo, e.nome, e.placa, CMP_TAG_TIPO_LBL[e.tipo] || e.tipo].filter(Boolean).join(" · "); }
function cmpTagBuscaTxt(e){ return cmpNorm([e.codigo, e.nome, e.placa, String(e.placa || "").replace(/\W/g, ""), CMP_TAG_TIPO_LBL[e.tipo], e.tipo].filter(Boolean).join(" ")); }
function cmpTagGrupoIdx(e){ const i = CMP_TAG_GRUPOS.findIndex(g => g[0] === e.tipo); return i < 0 ? CMP_TAG_GRUPOS.length : i; }

function cmpEquipsPorTipo(lista){ return (lista || _cmpEquips).slice().sort((a, b) => cmpTagGrupoIdx(a) - cmpTagGrupoIdx(b) || String(a.codigo).localeCompare(String(b.codigo), "pt-BR", { numeric: true })); }
function cmpCampoTag(sel, placeholder){
  if(!sel) return null;
  if(sel._cmpTag) return sel._cmpTag;
  const ph = placeholder || "TAG, nome, placa ou tipo…";
  const wrap = document.createElement("div"); wrap.className = "cmp-tag-campo";
  wrap.style.cssText = sel.style.cssText;
  sel.style.display = "none";
  wrap.innerHTML = `<input class="cmp-tag-busca" autocomplete="off" /><div class="autocomplete-lista" style="display:none;"></div>`;
  sel.insertAdjacentElement("afterend", wrap);
  const inp = wrap.querySelector("input"), lista = wrap.querySelector(".autocomplete-lista");
  let aberto = false, ents = [];
  const rotuloOpc = o => { const e = cmpEqDoValor(o.value); return e ? cmpTagRotulo(e) : o.textContent; };
  function atualizar(){
    const o = sel.options[sel.selectedIndex];
    inp.disabled = sel.disabled;
    inp.classList.toggle("txt-perigo", sel.classList.contains("txt-perigo"));
    if(aberto) return;
    inp.value = o && o.value ? rotuloOpc(o) : "";
    inp.placeholder = o && !o.value ? o.textContent : ph;
    inp.title = inp.value ? inp.value : "Digite o código, o nome, a placa ou o tipo (ex.: polo, 62, munck)";
  }

  function posicionar(){
    if(lista.style.display === "none") return;
    const r = inp.getBoundingClientRect(), h = lista.offsetHeight, abaixo = window.innerHeight - r.bottom;
    lista.style.left = Math.max(4, Math.min(r.left, window.innerWidth - lista.offsetWidth - 4)) + "px";
    lista.style.minWidth = r.width + "px";
    lista.style.top = (abaixo < h + 8 && r.top > abaixo ? Math.max(4, r.top - h - 2) : r.bottom + 2) + "px";
  }
  const fechar = () => { lista.style.display = "none"; lista.innerHTML = ""; window.removeEventListener("scroll", posicionar, true); };
  function render(){
    const termos = cmpNorm(inp.value.trim()).split(/\s+/).filter(Boolean), soFrota = cmpTagSoFrota();
    const casa = txt => termos.every(t => txt.includes(t));
    ents = [...sel.options].map(o => ({ v: o.value, o, e: cmpEqDoValor(o.value), grupo: o.parentElement?.tagName === "OPTGROUP" ? o.parentElement.label : "" }));
    const ordem = [], grupos = {}, tagGrupos = {};
    let escondidas = 0, temTag = false;
    ents.forEach((x, i) => {
      if(x.e){
        temTag = true;
        if(termos.length && !casa(cmpTagBuscaTxt(x.e))) return;
        if(soFrota && !cmpEqFrota(x.e) && x.v !== sel.value){ escondidas++; return; }
        if(!ordem.includes("__tags")) ordem.push("__tags");
        const gi = x.e.ativo === false ? CMP_TAG_GRUPO_BAIXA : cmpTagGrupoIdx(x.e);
        (tagGrupos[gi] = tagGrupos[gi] || []).push(i);
        return;
      }
      if(termos.length && !casa(cmpNorm(x.o.textContent + " " + x.grupo))) return;
      const k = "g:" + x.grupo;
      if(!grupos[k]){ grupos[k] = []; ordem.push(k); }
      grupos[k].push(i);
    });
    const item = i => { const x = ents[i], e = x.e, on = x.v === sel.value ? " ativo-sel" : "";
      return e
        ? `<div class="resultado-item${  on}" data-i="${i}"><strong>${esc(e.codigo)}</strong> ${esc(e.nome || "")}<span class="meta" style="float:right;">${esc([e.placa, CMP_TAG_TIPO_LBL[e.tipo] || e.tipo, cmpEqBaixaTxt(e)].filter(Boolean).join(" · "))}</span></div>`
        : `<div class="resultado-item${  on}" data-i="${i}">${esc(x.o.textContent)}</div>`; };
    const cab = rot => rot ? `<div class="cmp-tag-grupo rotulo-caps">${esc(rot)}</div>` : "";
    let html = temTag ? `<label class="cmp-tag-frota" title="Mostra só caminhões e veículos leves; desligue para ver as máquinas"><input type="checkbox"${soFrota ? " checked" : ""} /> Só frota (caminhões e veículos)</label>` : "";
    ordem.forEach(k => {
      if(k === "__tags"){
        Object.keys(tagGrupos).map(Number).sort((a, b) => a - b).forEach(gi => { html += cab(gi === CMP_TAG_GRUPO_BAIXA ? "Vendidas ou baixadas" : gi < CMP_TAG_GRUPOS.length ? CMP_TAG_GRUPOS[gi][1] : "Demais TAGs") + tagGrupos[gi].map(item).join(""); });
      } else html += cab(k.slice(2)) + grupos[k].map(item).join("");
    });
    if(escondidas) html += `<div class="resultado-item cmp-tag-mais" data-acao="todas">Mostrar também ${num(escondidas)} TAG(s) de máquinas</div>`;
    if(!ordem.length && !escondidas) html += `<div class="resultado-item vazio">Nada com esse texto.</div>`;
    lista.innerHTML = html; lista.style.display = "";
    posicionar(); window.addEventListener("scroll", posicionar, true);
    lista.querySelector(".cmp-tag-frota")?.addEventListener("mousedown", ev => { ev.preventDefault(); _cmpTagSoFrota = !cmpTagSoFrota(); render(); });
    lista.querySelector(".cmp-tag-mais")?.addEventListener("mousedown", ev => { ev.preventDefault(); _cmpTagSoFrota = false; render(); });
    lista.querySelectorAll(".resultado-item[data-i]").forEach(d => d.addEventListener("mousedown", ev => { ev.preventDefault(); escolher(Number(d.dataset.i)); }));
  }
  function escolher(i){
    const x = ents[i]; if(!x) return;
    aberto = false; fechar();
    const mudou = sel.value !== x.v;
    sel.value = x.v; atualizar(); inp.blur();
    if(mudou) sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  inp.addEventListener("focus", () => { if(sel.disabled) return; const atual = inp.value; aberto = true; inp.value = ""; inp.placeholder = atual || inp.placeholder; render(); });
  inp.addEventListener("input", debounce(() => { if(aberto) render(); }, 120));
  inp.addEventListener("keydown", ev => {
    const itens = [...lista.querySelectorAll(".resultado-item[data-i]")], at = lista.querySelector(".resultado-item.ativo");
    if(ev.key === "ArrowDown" || ev.key === "ArrowUp"){
      ev.preventDefault(); if(!itens.length) return;
      let n = itens.indexOf(at) + (ev.key === "ArrowDown" ? 1 : -1);
      n = Math.max(0, Math.min(itens.length - 1, n));
      at?.classList.remove("ativo"); itens[n].classList.add("ativo"); itens[n].scrollIntoView({ block: "nearest" });
    }
    if(ev.key === "Enter"){ const d = at || itens[0]; if(d){ ev.preventDefault(); escolher(Number(d.dataset.i)); } }
    if(ev.key === "Escape") inp.blur();
  });
  inp.addEventListener("blur", () => setTimeout(() => { aberto = false; fechar(); atualizar(); }, 150));

  const pv = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  Object.defineProperty(sel, "value", { configurable: true, get(){ return pv.get.call(this); }, set(v){ pv.set.call(this, v); atualizar(); } });
  new MutationObserver(atualizar).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "class"] });
  sel.addEventListener("change", atualizar);
  sel._cmpTag = { atualizar };
  atualizar();
  return sel._cmpTag;
}


const CMP_CAT_NAT_FROTA = ["peca", "lubrificante", "servico_terceiro", "outro"];
function cmpNatFrotaId(){ const n = _cmpNaturezas.find(x => x.ativo && cmpNorm(x.odoo_nome || x.nome).trim() === "manutencao veiculo"); return n ? n.id : null; }
function cmpNatFrotaSugerir(it){
  if(!it || !it._natAuto || it.destino !== "equipamento" || !cmpEqFrota(_cmpEqMap[it.equipamento_id])) return false;
  if(!CMP_CAT_NAT_FROTA.includes(it.categoria_custo || "peca")) return false;
  const id = cmpNatFrotaId(); if(!id || it.natureza_id === id) return false;
  it.natureza_id = id; return true;
}
function cmpFornAtualizar(idSelect){ const c = _cmpFornCampos[idSelect]; if(c) c.atualizar(); }


function cmpFornGarantirOpcao(p){
  const sel = $("cmp-forn"), id = p?.fornecedor_id; if(!sel || !id) return;
  if([...sel.options].some(o => o.value === id)) return;
  const o = document.createElement("option"); o.value = id; o.textContent = p.fornecedor?.razao_social || cmpForn(id) || "fornecedor do pedido";
  sel.appendChild(o);
}




function cmpColetarCabecalho(){
  const tipo = cmpTipoCab() || null, repo = tipo === "reposicao", dv = $("cmp-dest-custo")?.value || "";
  return {
    fornecedor_id: $("cmp-forn").value || null, data_pedido: $("cmp-data").value || hojeISO(), previsao_entrega: $("cmp-prev").value || null,
    condicao_pagamento: $("cmp-cond").value.trim() || null, local_entrega: repo ? "base" : $("cmp-local").value,
    obra_id: repo ? null : dv.startsWith("obra:") ? dv.slice(5) : ($("cmp-obra").value || null),
    equipamento_id: repo ? null : dv.startsWith("eq:") ? dv.slice(3) : null,
    ...(_cmp133 ? { tipo_compra: tipo, destino_centro_custo_id: !repo && dv.startsWith("cc:") ? dv.slice(3) : null } : {}),
    centro_custo_id: $("cmp-centro").value || null, documento_auxiliar: $("cmp-doc-aux").value.trim() || null,
    responsavel_recebimento_id: $("cmp-resp-receb").value || _cmpAtual?.solicitante_id || null,
    frete: Number($("cmp-frete").value || 0), desconto: Number($("cmp-desc").value || 0), observacoes: $("cmp-obs").value.trim() || null,
    ...(_cmpS72a ? { icms_st: cmpPedIcmsSt(), outras_despesas: cmpPedOutras() } : {}),
    ...(_cmpS75g && $("cmp-emergencial") ? { compra_emergencial: $("cmp-emergencial").checked } : {})
  };
}

function cmpErroSesmt(msg){ return cmpSoSesmt() && /row-level security/i.test(msg || "") ? "Compras do SESMT: o pedido leva só EPI e uniforme do catálogo." : (msg || ""); }
async function salvarPedido(silencioso){
  if(!cmpEditavel()){ if(!silencioso) aviso("app-aviso", "Este pedido não está em rascunho.", "erro"); return null; }
  const dados = cmpColetarCabecalho();


  const fornAntes = _cmpAtual?.fornecedor_id || null;
  if(fornAntes && !dados.fornecedor_id){
    const tirou = $("cmp-forn")?.dataset.limpo === "1";
    if(!["rascunho", "em_cotacao"].includes(_cmpAtual?.status || "rascunho")){ aviso("app-aviso", "O pedido já tem fornecedor e ele não pode ficar vazio nesta etapa. Use \"Corrigir fornecedor\".", "erro"); ativarTabPedido("cabecalho"); return null; }
    if(!tirou) dados.fornecedor_id = fornAntes;
  }
  if(dados.local_entrega === "obra" && !dados.obra_id){ aviso("app-aviso", "Entrega direto na obra: escolha a obra.", "erro"); ativarTabPedido("cabecalho"); return null; }
  for(const it of _cmpItens){
    if(!it.descricao || !String(it.descricao).trim()){ aviso("app-aviso", "Há item sem descrição.", "erro"); ativarTabPedido("itens"); return null; }
    if(!(Number(it.quantidade) > 0)){ aviso("app-aviso", `Quantidade inválida em "${it.descricao}".`, "erro"); ativarTabPedido("itens"); return null; }

    const tipo = cmpItemTipo(it);
    if(tipo === "aplicacao_direta" && (!it.destino || it.destino === "estoque")){ aviso("app-aviso", `"${it.descricao}" é aplicação direta: escolha a obra, a TAG, o centro de custo ou o acessório.`, "erro"); ativarTabPedido("itens"); return null; }
    if(tipo === "reposicao" && !it.produto_id){ aviso("app-aviso", `"${it.descricao}" não tem produto do catálogo e não entra no estoque: mude para aplicação direta.`, "erro"); ativarTabPedido("itens"); return null; }
    if(cmpDestinoIncompleto(it)){ aviso("app-aviso", `Destino incompleto em "${it.descricao}".`, "erro"); ativarTabPedido("itens"); return null; }

    if(tipo === "aplicacao_direta" && cmpItemViolaSoMaquina(it)){ aviso("app-aviso", `"${it.descricao}": ${CMP_SO_MAQUINA_TXT}`, "erro"); ativarTabPedido("itens"); return null; }
  }
  let id = _cmpEditId;
  if(id){
    const { error } = await sb.from("pedidos_compra").update(dados).eq("id", id);
    if(error){ aviso("app-aviso", "Erro ao salvar: " + error.message, "erro"); return null; }
  } else {
    const { data, error } = await sb.from("pedidos_compra").insert(dados).select("id").single();
    if(error){ aviso("app-aviso", "Erro ao criar o pedido: " + error.message, "erro"); return null; }
    id = data.id;
  }
  const linha = (it, i) => ({
      pedido_id: id, ordem: i, produto_id: it.produto_id || null, descricao: String(it.descricao).trim(), unidade: it.unidade || "un", quantidade: Number(it.quantidade),
      valor_unitario: Number(it.valor_unitario || 0), categoria_custo: it.categoria_custo || null, destino: it.destino || "estoque", obra_id: it.obra_id || null, equipamento_id: it.equipamento_id || null,

      centro_custo_id: it.destino === "centro_custo" ? (it.centro_custo_id || null) : (it.destino || "estoque") === "estoque" ? (dados.centro_custo_id || null) : null,

      natureza: it.natureza || null, centro_custo_externo: it.centro_custo_externo || null, obra_externa: it.obra_externa || null, codigo_externo: it.codigo_externo || null, observacoes: it.observacoes || null,

      natureza_id: it.natureza_id || null, metodo: (it.destino || "estoque") === "estoque" ? null : (it.metodo || null),

      ipi_percentual: Number(it.ipi_percentual || 0), icms_percentual: Number(it.icms_percentual || 0),

      funcionario_id: it.funcionario_id || null,
      horimetro: cmpItemTemHorimetro(it) && !cmpTemRateio(it) && it.horimetro !== null && it.horimetro !== undefined && it.horimetro !== "" && Number(it.horimetro) >= 0 ? Math.round(Number(it.horimetro) * 10) / 10 : null,

      ...(_cmpS56 ? { destino_acessorio_id: it.destino === "acessorio" ? (it.destino_acessorio_id || null) : null } : {})
    });


  const { data: atuais, error: eSel } = await sb.from("pedido_compra_itens").select("id").eq("pedido_id", id);
  if(eSel){ aviso("app-aviso", "Erro ao ler os itens gravados: " + eSel.message, "erro"); return null; }
  const gravados = new Set((atuais || []).map(r => r.id));
  const manter = new Set(_cmpItens.filter(it => it.id && gravados.has(it.id)).map(it => it.id));
  const remover = [...gravados].filter(x => !manter.has(x));
  if(remover.length){
    const { error: eDel } = await sb.from("pedido_compra_itens").delete().in("id", remover);
    if(eDel){ aviso("app-aviso", "Erro ao tirar itens do pedido: " + eDel.message, "erro"); return null; }
  }
  const comId = _cmpItens.map((it, i) => ({ it, i })).filter(x => manter.has(x.it.id));
  const res = await Promise.all(comId.map(x => sb.from("pedido_compra_itens").update(linha(x.it, x.i)).eq("id", x.it.id)));
  const eUpd = res.find(r => r.error);
  if(eUpd){ aviso("app-aviso", "Erro ao salvar itens: " + cmpErroSesmt(eUpd.error.message), "erro"); return null; }
  const novos = _cmpItens.map((it, i) => ({ it, i })).filter(x => !manter.has(x.it.id));
  if(novos.length){

    const { data: ins, error: eIns } = await sb.from("pedido_compra_itens").insert(novos.map(x => linha(x.it, x.i))).select("id,ordem");
    if(eIns){ aviso("app-aviso", "Erro ao salvar itens: " + cmpErroSesmt(eIns.message), "erro"); return null; }
    (ins || []).forEach(r => { const x = novos.find(n => n.i === r.ordem); if(x){ x.it.id = r.id; x.it._novoRat = true; } });
  }



  const limpaErro = e => (e?.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, "");
  const comModelo = _cmpRatPed.length > 0;
  for(const it of _cmpItens.filter(x => x.id && (x._rateioDirty || (x._novoRat && comModelo)))){
    if(cmpItemTipo(it) === "reposicao"){
      const { error: eDel } = await sb.from("pedido_item_rateio").delete().eq("pedido_item_id", it.id);
      if(eDel) aviso("app-aviso", `Pedido salvo, mas o rateio antigo de "${it.descricao}" não saiu: ` + limpaErro(eDel), "erro");
      else { it._rateio = null; it._segue = false; it._rateioDirty = false; }
      it._novoRat = false; continue;
    }
    if(it._segue && _cmpRatPedDirty){ it._rateioDirty = false; it._novoRat = false; continue; }
    const linhas = it._segue || !cmpTemRateio(it) ? [] : cmpRatPayload(it._rateio);
    const { error: eRat } = await sb.rpc("pedido_item_rateio_definir", { p_item: it.id, p_linhas: linhas });
    if(eRat) aviso("app-aviso", `Pedido salvo, mas o rateio de "${it.descricao}" não foi gravado: ` + limpaErro(eRat), "erro");
    else { it._rateioDirty = false; it._novoRat = false; }
  }
  if(_cmpRatPedDirty){
    const { data: rp, error: eRp } = await sb.rpc("pedido_rateio_definir", { p_pedido: id, p_linhas: cmpRatPayload(_cmpRatPed) });
    if(eRp) aviso("app-aviso", "Pedido salvo, mas o rateio do pedido não foi gravado: " + limpaErro(eRp), "erro");
    else {
      _cmpRatPedDirty = false;
      const pul = rp?.pulados || [];
      if(pul.length && !silencioso) aviso("app-aviso", `Pedido salvo. ${pul.length} item(ns) de natureza só máquina ficaram fora do rateio do pedido: ${pul.map(x => String(semCodOdoo(x.descricao) || "").slice(0, 40)).join(" · ")}.`, "aviso");
    }
  }
  if(!silencioso && !appAvisoComErro()) aviso("app-aviso", "Pedido salvo.", "ok");
  cmpRascDepoisDeSalvar(id);
  if(!_cmpEditId && _cmpAtual?._dupDe){ await cmpDupRegistrar(id, _cmpAtual._dupDe); _cmpAtual._dupDe = null; }
  _cmpEditId = id;
  return id;
}
async function cmpAcao(acao){
  if(acao === "pdf"){ return cmpPdfPedido(); }
  if(acao === "pdf_sem_valor"){ return cmpPdfPedido(true); }
  if(acao === "receber"){ return abrirRecebimento(_cmpAtual); }
  if(acao === "receber_material"){ return abrirRecebimento(_cmpAtual, "material"); }
  if(acao === "lancar_nf"){
    const id = $("btn-cmp-lancar-nf")?.dataset.rec, r = id && (_cmpRecsAtual || []).find(x => x.id === id);
    if(!r){ aviso("app-aviso", "Nenhum recebimento aguardando NF neste pedido. Veja a aba Recebimentos.", "aviso"); return; }
    return abrirLancarNf(r.id);
  }
  if(acao === "receber_servico"){ return abrirReceberServico(); }
  if(acao === "receber_frete"){ return abrirReceberFrete(); }
  if(acao === "conferir"){ return cmpConferirRecebimentos(); }
  if(acao === "corrigir_fornecedor"){ return cmpCorrFornAbrir(); }
  if(acao === "duplicar"){ return cmpDuplicarPedido(); }
  let id = _cmpEditId;
  try {
    if(acao === "em_cotacao"){

      id = await salvarPedido(true); if(!id) return;
      if(!_cmpItens.length){ aviso("app-aviso", "Adicione os itens antes de pedir cotações.", "erro"); return; }
      const { error } = await sb.rpc("pedido_mudar_status", { p_id: id, p_status: "em_cotacao" }); if(error) throw error;
      aviso("app-aviso", "Pedido em cotação. Registre as propostas na aba Cotações e feche com o fornecedor escolhido.", "ok");
      await cmpFetchPedidos();
      await abrirPedido(id);
      ativarTabPedido("cotacoes");
      return;
    } else if(acao === "enviar_aprovacao"){


      if(!cmpTipoCab()){ aviso("app-aviso", "Escolha o tipo de compra no Cabeçalho.", "erro"); ativarTabPedido("cabecalho"); return; }
      if(cmpTipoCab() === "aplicacao_direta" && !$("cmp-dest-custo").value){ aviso("app-aviso", "Escolha o destino do custo no Cabeçalho (obra, TAG, setor ou Vários destinos, um por item).", "erro"); ativarTabPedido("cabecalho"); return; }
      const semNat = _cmpItens.filter(i => cmpItemTipo(i) === "aplicacao_direta" && !i.natureza_id && !i.natureza).length;
      if(semNat && !await uiConfirmar({ titulo: "Itens sem natureza", texto: `${semNat} item(ns) de aplicação direta sem natureza do gasto. Enviar para aprovação assim mesmo?`, confirmar: "Enviar assim mesmo" })){ ativarTabPedido("itens"); return; }

      if(!(await cmpConfirmarDiretoDeEstoque(_cmpItens.filter(i => cmpItemTipo(i) === "aplicacao_direta")))){ ativarTabPedido("itens"); return; }

      if(cmpKmFaltando(_cmpAtual)){
        const sid = await salvarPedido(true); if(!sid) return;
        await abrirPedido(sid);
        aviso("app-aviso", "Compra de manutenção da frota sem OS: informe o km do veículo no Cabeçalho antes de enviar (ou ligue o pedido à OS).", "erro");
        ativarTabPedido("cabecalho"); $("cmp-km")?.focus(); return;
      }
      id = await salvarPedido(true); if(!id) return;
      const { data, error } = await sb.rpc("pedido_enviar_aprovacao", { p_id: id }); if(error) throw error;
      if(data === "aprovado") aviso("app-aviso", "Pedido aprovado: a sua assinatura fechou todas as chaves. Marque como enviado quando mandar ao fornecedor.", "ok");
      else {
        const { data: falta } = await sb.from("vw_pedidos_aprovacao_pendente").select("quem_assina").eq("pedido_id", id).order("chave");
        aviso("app-aviso", "Pedido enviado para aprovação." + ((falta || []).length ? " Falta assinar: " + falta.map(f => f.quem_assina).join("; ") + "." : ""), "ok");
      }
    } else if(acao === "aprovar"){

      const { data, error } = await sb.rpc("pedido_aprovar", { p_id: id }); if(error) throw error;
      aviso("app-aviso", typeof data === "string" && data ? data : "Assinatura registrada.", "ok");
    } else if(acao === "enviado"){
      const { error } = await sb.rpc("pedido_mudar_status", { p_id: id, p_status: "enviado" }); if(error) throw error;
      aviso("app-aviso", "Pedido marcado como enviado ao fornecedor.", "ok");
    } else if(acao === "rascunho"){

      const enviado = _cmpAtual?.status === "enviado";
      if(enviado && !await uiConfirmar({ titulo: "Voltar a rascunho", texto: `O pedido ${_cmpAtual.numero} já foi enviado ao fornecedor. Ele volta a rascunho e, depois de corrigido, passa por nova aprovação. Depois de aprovado de novo, mande o PDF corrigido ao fornecedor. Voltar a rascunho?`, confirmar: "Voltar a rascunho", perigo: true })) return;
      const { error } = await sb.rpc("pedido_mudar_status", { p_id: id, p_status: "rascunho" }); if(error) throw error;
      aviso("app-aviso", enviado ? "Pedido voltou para rascunho. Depois de corrigir e aprovar, mande o PDF novo ao fornecedor." : "Pedido voltou para rascunho.", "ok");
    } else if(acao === "reabrir"){

      const v = await uiPedirValores({ titulo: "Reabrir pedido", texto: `Reabrir o pedido ${_cmpAtual?.numero || ""} em rascunho, no mesmo número. Depois de corrigido ele passa por nova aprovação.`, confirmar: "Reabrir",
        campos: [{ id: "motivo", rotulo: "Motivo da reabertura (fica no histórico)", tipo: "textarea", linhas: 2, obrigatorio: true }] });
      if(!v) return;
      const motivo = String(v.motivo || "");
      if(motivo.trim().length < 5){ aviso("app-aviso", "Informe o motivo da reabertura.", "erro"); return; }
      const { data, error } = await sb.rpc("pedido_reabrir", { p_id: id, p_motivo: motivo.trim() }); if(error) throw error;
      const av = data && data.aviso;
      aviso("app-aviso", `Pedido ${(data && data.numero) || ""} reaberto em rascunho: corrija e envie para aprovação de novo.` + (av ? " Atenção: " + av : ""), av ? "aviso" : "ok");
    } else if(acao === "cancelar"){
      const v = await uiPedirValores({ titulo: "Cancelar pedido", texto: `Cancelar o pedido ${_cmpAtual?.numero || ""}?`, confirmar: "Cancelar pedido", cancelar: "Voltar",
        campos: [{ id: "motivo", rotulo: "Motivo do cancelamento", tipo: "textarea", linhas: 2 }] });
      if(!v) return;
      const motivo = String(v.motivo || "");
      const { error } = await sb.rpc("pedido_mudar_status", { p_id: id, p_status: "cancelado", p_motivo: motivo || null }); if(error) throw error;
      aviso("app-aviso", "Pedido cancelado.", "ok");
    }
  } catch(e){


    aviso("app-aviso", (e.message || String(e)).replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return;
  }
  await cmpFetchPedidos();
  await abrirPedido(id);
}





const CMP_REC_FISCAIS = ["cmp-rec-nf", "cmp-rec-serie", "cmp-rec-chave", "cmp-rec-emissao", "cmp-rec-frete", "cmp-rec-venc", "cmp-rec-parc", "cmp-rec-total"];

const CMP_REC_ANOTAVEIS = ["cmp-rec-nf", "cmp-rec-serie", "cmp-rec-emissao", "cmp-rec-total"];


let _cmpRecCompEd = false;
function cmpRecCompSync(base){
  const c = $("cmp-rec-comp"); if(!c || _cmpRecCompEd) return;
  c.value = String($("cmp-rec-emissao").value || base || $("cmp-rec-data").value || hojeISO()).slice(0, 7);
}
document.addEventListener("input", e => {
  const id = e.target?.id;
  if(id === "cmp-rec-comp") _cmpRecCompEd = !!e.target.value;
  else if(id === "cmp-rec-emissao" || id === "cmp-rec-data") cmpRecCompSync();
});
function cmpRecModoCampos(modo){
  const material = modo === "material", lancar = modo === "lancar_nf";
  const cc = $("cmp-rec-comp")?.closest(".campo"); if(cc) cc.style.display = material || modo === "compra_direta" ? "none" : "";
  _cmpRecCompEd = false;
  CMP_REC_FISCAIS.forEach(id => { const c = $(id)?.closest(".campo"); if(c) c.style.display = material && !CMP_REC_ANOTAVEIS.includes(id) ? "none" : ""; });
  const anot = $("cmp-rec-anot"); if(anot){ anot.textContent = ""; anot.style.display = "none"; }
  const z = $("cmp-rec-xml-zona"); if(z) z.style.display = material ? "none" : "";
  ["cmp-rec-data", "cmp-rec-obs"].forEach(id => { const c = $(id)?.closest(".campo"); if(c) c.style.display = lancar ? "none" : ""; });
  const add = $("cmp-rec-add"); if(add) add.style.display = lancar ? "none" : "";


  const semDesp = !_cmpS72a || material || modo === "compra_direta";
  ["cmp-rec-icms-st", "cmp-rec-outras"].forEach(id => { const c = $(id + "-campo"); if(c) c.hidden = semDesp; if($(id)){ $(id).value = ""; $(id).placeholder = ""; } });
}



function cmpRecDespPedido(){
  const r = _cmpRec, p = r?.pedido, zero = { st: 0, out: 0 };
  if(!_cmpS72a || !p || r.modo === "lancar_nf") return zero;
  const st = Number(p.icms_st || 0), out = Number(p.outras_despesas || 0);
  if(!(st + out)) return zero;
  const ja = (_cmpRecsAtual || []).filter(x => x.status === "confirmado")
    .reduce((a, x) => ({ st: a.st + Number(x.icms_st || 0), out: a.out + Number(x.outras_despesas || 0) }), { st: 0, out: 0 });
  const itensPed = _cmpItens || [];
  const totItens = itensPed.reduce((s, it) => s + Math.round(Number(it.quantidade || 0) * Number(it.valor_unitario || 0) * 100) / 100, 0);
  const qtdRec = id => (r.itens || []).filter(x => x.pedido_item_id === id).reduce((s, x) => s + Number(x.quantidade_nf || 0), 0);
  const base = itensPed.reduce((s, it) => s + qtdRec(it.id) * Number(it.valor_unitario || 0), 0);
  const fecha = itensPed.length > 0 && itensPed.every(it => Number(it.quantidade_recebida || 0) + qtdRec(it.id) >= Number(it.quantidade || 0));
  const fr = totItens > 0 ? Math.min(base / totItens, 1) : 0;
  const parte = (v, j) => { const saldo = Math.max(0, Math.round((v - j) * 100) / 100); return fecha ? saldo : Math.min(Math.round(v * fr * 100) / 100, saldo); };
  return { st: parte(st, ja.st), out: parte(out, ja.out) };
}

function cmpRecDesp(){
  if(!_cmpS72a || $("cmp-rec-icms-st-campo")?.hidden) return { st: 0, out: 0 };
  const ped = cmpRecDespPedido(), v = id => $(id).value === "" ? null : Number($(id).value || 0);
  $("cmp-rec-icms-st").placeholder = ped.st ? `do pedido: ${brl(ped.st)}` : "";
  $("cmp-rec-outras").placeholder = ped.out ? `do pedido: ${brl(ped.out)}` : "";
  return { st: v("cmp-rec-icms-st") ?? ped.st, out: v("cmp-rec-outras") ?? ped.out };
}
function abrirRecebimento(pedido, modo){
  const semPedido = !pedido;
  const direta = modo === "compra_direta";
  const material = modo === "material" && !semPedido;

  if(!cmpPodeReceber() || ((semPedido || direta) && !cmpPodeOperar())) return;
  if($("btn-cmp-rec-prod-novo")) $("btn-cmp-rec-prod-novo").style.display = cmpPodeCadastrarProduto() ? "" : "none";
  _cmpRec = { pedido: pedido || null, itens: [], xml: null, duplicatas: null, modo: direta ? "compra_direta" : material ? "material" : "nf", sobras: [] };
  cmpRecModoCampos(_cmpRec.modo);
  cmpPeriodoRender("cmp-rec-periodo-aviso", []);
  $("cmp-rec-anexos-campo").style.display = direta ? "" : "none"; $("cmp-rec-anexos").value = "";
  $("cmp-rec-th-pend").textContent = direta ? "Categoria" : "Pendente";
  $("btn-cmp-rec-confirmar").textContent = direta ? "Registrar compra" : material ? "Confirmar recebimento do material" : "Confirmar recebimento";

  $("cmp-rec-ajuda").textContent = direta
    ? "Compra já feita, com a nota na mão. Registrar cria o pedido já recebido, dá entrada no almoxarifado (reposição de estoque) ou lança o custo no destino (aplicação direta: obra, TAG ou setor) e gera os títulos a pagar. Acima da sua alçada, vai para aprovação."
    : material
    ? "Recebimento do material (a NF é opcional): Quantidade = o que chegou; o que não veio fica pendente para o próximo recebimento. Confirmar dá entrada no almoxarifado ou lança o custo no destino e baixa o pedido; o pedido fica em \"Aguardando NF\" até o financeiro lançar a nota e os títulos (\"🧾 Lançar NF\" na aba Recebimentos)."
    : "Quantidade = o que chegou; o que não veio fica pendente para o próximo recebimento. Confirmar dá entrada no almoxarifado (reposição de estoque) ou lança o custo no destino (aplicação direta), baixa o pedido e cria os títulos a pagar. O tipo de compra dos itens do pedido vem aprovado e não muda aqui.";
  if(material && $("cmp-rec-anot")){
    $("cmp-rec-anot").textContent = "Nota na mão (opcional): anote número, série, emissão e total. O financeiro confere ao lançar a NF; o vencimento e o título continuam no \"🧾 Lançar NF\".";
    $("cmp-rec-anot").style.display = "";
  }
  $("cmp-rec-xml").value = "";
  $("cmp-rec-xml-info").textContent = "Clique ou arraste o XML aqui. Preenche cabeçalho, duplicatas e itens; casa os produtos por código do fornecedor, EAN e pedido.";
  $("cmp-rec-titulo").textContent = direta ? "Compra direta (nota na mão)" : semPedido ? "Receber NF sem pedido" : material ? `Receber material — pedido ${pedido.numero}` : `Receber NF — pedido ${pedido.numero}`;
  $("cmp-rec-forn").value = pedido?.fornecedor_id || ""; $("cmp-rec-forn").disabled = !semPedido; cmpFornAtualizar("cmp-rec-forn");
  if($("cmp-rec-contrato")) $("cmp-rec-contrato").value = "";
  cmpRecPreencherContratos();
  ["cmp-rec-nf","cmp-rec-chave","cmp-rec-emissao","cmp-rec-frete","cmp-rec-venc","cmp-rec-total","cmp-rec-obs"].forEach(id => $(id).value = "");
  $("cmp-rec-serie").value = "1"; $("cmp-rec-parc").value = "1"; $("cmp-rec-data").value = hojeISO();
  cmpRecCompSync();
  if(pedido && pedido.condicao_pagamento && /(\d+)\s*dias?/i.test(pedido.condicao_pagamento)){
    const dias = Number(RegExp.$1); const d = new Date(); d.setDate(d.getDate() + dias); $("cmp-rec-venc").value = dataLocalISO(d);
    const parc = (pedido.condicao_pagamento.match(/\d+/g) || []).length; if(parc > 1) $("cmp-rec-parc").value = parc;
  }
  if(pedido){
    _cmpItens.forEach(it => {
      const pend = Number(it.quantidade || 0) - Number(it.quantidade_recebida || 0);
      if(pend <= 0) return;
      _cmpRec.itens.push({ pedido_item_id: it.id, produto_id: it.produto_id, descricao: it.descricao, unidade: it.unidade, pendente: pend, quantidade_nf: pend, valor_unitario_nf: Number(it.valor_unitario || 0),
        _vuPedido: Number(it.valor_unitario || 0),
        categoria_custo: it.categoria_custo, destino: it.destino, obra_id: it.obra_id, equipamento_id: it.equipamento_id, centro_custo_id: it.centro_custo_id || null,
        destino_acessorio_id: it.destino_acessorio_id || null,
        ipi_percentual: Number(it.ipi_percentual || 0), icms_percentual: Number(it.icms_percentual || 0) });
    });
  }
  renderItensRecebimento();
  $("cmp-rec-modal").style.display = "flex";
}
function fecharRecebimento(){ $("cmp-rec-modal").style.display = "none"; _cmpRec = null; const b = $("btn-cmp-rec-confirmar"); if(b){ b.disabled = false; b.title = ""; } }



function abrirLancarNf(recId){
  const r = (_cmpRecsAtual || []).find(x => x.id === recId);
  if(!r || !cmpPodeLancarNf() || !_cmpAtual) return;
  _cmpRec = { pedido: _cmpAtual, itens: (r.itens || []).map(i => ({ ...i, quantidade_nf: Number(i.quantidade_aceita || 0), valor_unitario_nf: Number(i.valor_unitario_nf || 0) })),
    xml: null, duplicatas: null, modo: "lancar_nf", sobras: [], recId: r.id };
  cmpRecModoCampos("lancar_nf");
  cmpPeriodoRender("cmp-rec-periodo-aviso", []);
  $("cmp-rec-anexos-campo").style.display = "none"; $("cmp-rec-anexos").value = "";
  if($("cmp-rec-contrato-campo")) $("cmp-rec-contrato-campo").style.display = "none";
  $("cmp-rec-th-pend").textContent = "Pendente";
  $("btn-cmp-rec-confirmar").textContent = "Lançar NF e gerar títulos";
  $("cmp-rec-ajuda").textContent = `${r.tipo === "servico" ? "Serviço" : "Material"} recebido em ${dataBR(r.data_recebimento)}. Informe a NF (ou importe o XML) e o vencimento: os títulos a pagar nascem agora. Quantidades e valores dos itens não mudam aqui; se a nota não bate com o que chegou, estorne o recebimento e receba de novo.`;
  $("cmp-rec-titulo").textContent = `Lançar NF — pedido ${_cmpAtual.numero}`;
  $("cmp-rec-xml").value = "";
  $("cmp-rec-xml-info").textContent = "Clique ou arraste o XML aqui. Preenche número, série, chave, emissão, frete, total e duplicatas; os itens recebidos não mudam.";
  $("cmp-rec-forn").value = r.fornecedor_id || _cmpAtual.fornecedor_id || ""; $("cmp-rec-forn").disabled = true; cmpFornAtualizar("cmp-rec-forn");
  $("cmp-rec-nf").value = r.nf_numero || ""; $("cmp-rec-serie").value = r.nf_serie || "1"; $("cmp-rec-chave").value = r.nf_chave || "";

  _cmpRec.anot = r.nf_numero ? { nf: r.nf_numero, serie: r.nf_serie || "", emissao: r.nf_data_emissao || "", total: Number(r.total_nf) > 0 ? Number(r.total_nf) : null } : null;
  $("cmp-rec-emissao").value = r.nf_data_emissao || ""; $("cmp-rec-frete").value = Number(r.frete) ? r.frete : "";
  $("cmp-rec-total").value = Number(r.total_nf) > 0 ? r.total_nf : "";
  if(_cmpS72a){ $("cmp-rec-icms-st").value = Number(r.icms_st) ? r.icms_st : ""; $("cmp-rec-outras").value = Number(r.outras_despesas) ? r.outras_despesas : ""; }
  if(_cmpRec.anot && $("cmp-rec-anot")){
    const a = _cmpRec.anot;
    $("cmp-rec-anot").textContent = `Anotado no recebimento: NF ${a.nf}${a.serie ? "/" + a.serie : ""}${a.emissao ? " · emissão " + dataBR(a.emissao) : ""}${a.total != null ? " · " + brl(a.total) : ""}. Confira com a nota antes de lançar.`;
    $("cmp-rec-anot").style.display = "";
  }
  $("cmp-rec-venc").value = ""; $("cmp-rec-parc").value = "1"; $("cmp-rec-obs").value = ""; $("cmp-rec-data").value = r.data_recebimento || hojeISO();
  cmpRecCompSync(r.data_recebimento);
  const cond = _cmpAtual.condicao_pagamento;
  if(cond && /(\d+)\s*dias?/i.test(cond)){
    const d = new Date(); d.setDate(d.getDate() + Number(RegExp.$1)); $("cmp-rec-venc").value = dataLocalISO(d);
    const parc = (cond.match(/\d+/g) || []).length; if(parc > 1) $("cmp-rec-parc").value = parc;
  }
  renderItensRecebimento();
  $("cmp-rec-modal").style.display = "flex";
}
async function cmpConfirmarLancarNf(){
  const r = _cmpRec; if(!r?.recId) return;
  const nf = $("cmp-rec-nf").value.trim();
  if(!nf){ aviso("app-aviso", "Informe o número da NF.", "erro"); $("cmp-rec-nf").focus(); return; }
  const venc = $("cmp-rec-venc").value || null;
  const dups = Array.isArray(r.duplicatas) && r.duplicatas.length ? r.duplicatas : null;
  if(!venc && !dups){ aviso("app-aviso", "Informe o 1º vencimento (ou importe o XML com as duplicatas): sem ele não nasce título a pagar.", "erro"); return; }
  const dados = { nf_numero: nf, nf_serie: $("cmp-rec-serie").value.trim() || null, nf_chave: $("cmp-rec-chave").value.replace(/\D/g, "") || null,
    nf_data_emissao: $("cmp-rec-emissao").value || null, vencimento: venc, parcelas: Math.max(1, Number($("cmp-rec-parc").value || 1)), duplicatas: dups,
    frete: Number($("cmp-rec-frete").value || 0), total_nf: Number($("cmp-rec-total").value || 0) || null, xml_texto: r.xml?.texto || null,
    competencia: $("cmp-rec-comp")?.value ? $("cmp-rec-comp").value + "-01" : null };
  if(_cmpS72a){ dados.icms_st = Number($("cmp-rec-icms-st").value || 0); dados.outras_despesas = Number($("cmp-rec-outras").value || 0); }

  if(r.anot){
    const normNf = v => String(v || "").trim().toUpperCase().replace(/^0+/, "");
    const difs = [];
    if(normNf(r.anot.nf) !== normNf(nf)) difs.push(`número: anotado ${r.anot.nf}, lançando ${nf}`);
    if(r.anot.total != null && dados.total_nf != null && Math.round(r.anot.total * 100) !== Math.round(dados.total_nf * 100)) difs.push(`total: anotado ${brl(r.anot.total)}, lançando ${brl(dados.total_nf)}`);
    if(difs.length && !await uiConfirmar({ titulo: "NF diferente da anotada", texto: `A NF lançada difere do que foi anotado no recebimento: ${difs.join("; ")}. Vale o que você está lançando e o histórico guarda os dois. Lançar assim mesmo?`, confirmar: "Lançar assim mesmo" })) return;
  }
  const { data, error } = await sb.rpc("recebimento_lancar_nf", { p_id: r.recId, p_dados: dados });
  if(error){ aviso("app-aviso", "NF não lançada: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  aviso("app-aviso", `NF ${nf} lançada: ${Number(data || 0)} título(s) a pagar gerado(s).`, "ok");
  const pid = r.pedido?.id;
  fecharRecebimento();
  await cmpFetchPedidos();
  if(pid) await abrirPedido(pid);
}


async function cmpEstornarRecebimento(recId){
  const r = (_cmpRecsAtual || []).find(x => x.id === recId); if(!r) return;
  const rot = r.nf_numero ? `NF ${r.nf_numero}` : `recebimento de ${dataBR(r.data_recebimento)}`;
  const v = await uiPedirValores({ titulo: "Estornar recebimento", texto: `Estornar o ${rot}? O estoque volta, os títulos ainda não exportados são apagados e o pedido volta a aguardar o recebimento.`, confirmar: "Estornar",
    campos: [{ id: "motivo", rotulo: "Motivo do estorno", tipo: "textarea", linhas: 2, obrigatorio: true }] });
  if(!v) return;
  const motivo = String(v.motivo || "");
  if(!motivo.trim()){ aviso("app-aviso", "Informe o motivo do estorno.", "erro"); return; }
  const { error } = await sb.rpc("recebimento_estornar", { p_id: recId, p_motivo: motivo.trim() });
  if(error){ aviso("app-aviso", "Recebimento não estornado: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  aviso("app-aviso", `${rot.charAt(0).toUpperCase() + rot.slice(1)} estornado. Receba de novo o que chegou de fato.`, "ok");
  if(typeof aceInvalidar === "function") aceInvalidar();
  if(typeof carregarProdutos === "function") carregarProdutos();
  const pid = _cmpAtual?.id;
  await cmpFetchPedidos();
  if(pid) await abrirPedido(pid);
}



function cmpPodeMoverEstoque(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return ["diretor", "financeiro"].includes(usuarioAtual?.cargo);
}
async function cmpMoverParaEstoque(recId, itemId){
  const r = (_cmpRecsAtual || []).find(x => x.id === recId), i = (r?.itens || []).find(x => x.id === itemId);
  if(!r || !i) return;
  const rot = r.nf_numero ? `NF ${r.nf_numero}` : `recebimento de ${dataBR(r.data_recebimento)}`;
  const v = await uiPedirValores({ titulo: "Mover para o estoque", confirmar: "Mover para estoque",
    texto: `${semCodOdoo(i.descricao) || "Item"} (${num(i.quantidade_aceita)} × ${cmpBrl4(i.valor_unitario_nf)}, ${rot}) hoje está em ${cmpDestinoTxt(i) || "aplicação direta"}. Ele entra no estoque com o custo da NF e o custo sai desse destino. A NF, a competência e os títulos não mudam.`,
    campos: [{ id: "motivo", rotulo: "Motivo", tipo: "textarea", linhas: 2, obrigatorio: true, placeholder: "Ex.: uniforme é reposição de estoque" }] });
  if(!v) return;
  const motivo = String(v.motivo || "").trim();
  if(motivo.length < 5){ aviso("app-aviso", "Informe o motivo de mover o item para o estoque (5 letras ou mais).", "erro"); return; }
  const { error } = await sb.rpc("recebimento_item_reclassificar_estoque", { p_rec_item: itemId, p_motivo: motivo });
  if(error){ aviso("app-aviso", "Item não movido: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  aviso("app-aviso", "Item movido para o estoque: a entrada foi lançada com o custo da NF.", "ok");
  if(typeof carregarProdutos === "function") carregarProdutos();
  const pid = _cmpAtual?.id;
  await cmpFetchPedidos();
  if(pid) await abrirPedido(pid);
}




async function cmpContarSaidasCustoAntigo(movId){
  if(!movId) return 0;
  const { data: m, error } = await sb.from("movimentacoes_estoque").select("produto_id,created_at,custo_unitario").eq("id", movId).maybeSingle();
  if(error || !m || !(Number(m.custo_unitario) > 0)) return 0;
  const { count } = await sb.from("movimentacoes_estoque").select("id", { count: "exact", head: true })
    .eq("produto_id", m.produto_id).eq("tipo", "saida").is("estorno_de", null).gt("created_at", m.created_at).eq("custo_unitario", m.custo_unitario);
  return count || 0;
}
async function cmpCorrigirValorItem(recId, itemId){
  const r = (_cmpRecsAtual || []).find(x => x.id === recId), i = (r?.itens || []).find(x => x.id === itemId);
  if(!r || !i || !i.pedido_item_id) return;
  const nSai = await cmpContarSaidasCustoAntigo(i.movimentacao_estoque_id);
  const nTit = (_cmpTitsAtual || []).filter(t => t.recebimento_id === r.id && !t.exportado_em).length;
  const muda = [i.movimentacao_estoque_id ? "a entrada no estoque" : "", nTit ? `${nTit} título(s) ainda não exportado(s), refeitos com o valor novo` : "",
    r.nf_numero ? "" : "o total do recebimento"].filter(Boolean);
  const campos = [
    { id: "valor", rotulo: "Novo valor unitário (R$)", tipo: "number", obrigatorio: true, placeholder: String(i.valor_unitario_nf ?? "") },
    { id: "motivo", rotulo: "Motivo", tipo: "textarea", linhas: 2, obrigatorio: true, placeholder: "Ex.: a NF veio a R$ 190 por unidade" }
  ];
  if(nSai) campos.push({ id: "saidas", rotulo: `Saídas feitas depois com o custo antigo: ${nSai}`, tipo: "select", valor: "nao",
    opcoes: [["nao", "Manter o custo antigo nas saídas"], ["sim", `Também corrigir as ${nSai} saída(s) feitas depois com o custo antigo`]] });
  const v = await uiPedirValores({ titulo: "Corrigir valor do item", confirmar: "Corrigir valor",
    texto: `${semCodOdoo(i.descricao) || "Item"}: ${num(i.quantidade_aceita)} × ${cmpBrl4(i.valor_unitario_nf)}. O valor muda no pedido e neste recebimento${muda.length ? ", em " + muda.join(", ") : ""}. ${nSai ? `Há ${nSai} saída(s) feita(s) depois com o custo antigo: por padrão elas ficam como estão.` : "Nenhuma saída feita depois com o custo antigo."}`,
    campos });
  if(!v) return;
  const novo = Number(String(v.valor || "").replace(",", "."));
  if(!(novo > 0)){ aviso("app-aviso", "Informe o novo valor unitário (maior que zero).", "erro"); return; }
  const motivo = String(v.motivo || "").trim();
  if(motivo.length < 5){ aviso("app-aviso", "Informe o motivo da correção (5 letras ou mais).", "erro"); return; }
  const { data, error } = await sb.rpc("pedido_item_corrigir_valor", { p_item: i.pedido_item_id, p_novo: novo, p_motivo: motivo, p_revalorar_saidas: v.saidas === "sim" });
  if(error){ aviso("app-aviso", "Valor não corrigido: " + (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})\s*:\s*/, ""), "erro"); return; }
  const d = data || {};
  aviso("app-aviso", `Valor corrigido para ${cmpBrl4(novo)}: ${Number(d.entradas || 0)} entrada(s) no estoque, ${Number(d.titulos_refeitos || 0)} título(s) refeito(s), ${Number(d.saidas_revaloradas || 0)} de ${Number(d.saidas_custo_antigo || 0)} saída(s) com o custo antigo corrigida(s).`, "ok");
  if(typeof carregarProdutos === "function") carregarProdutos();
  const pid = _cmpAtual?.id;
  await cmpFetchPedidos();
  if(pid) await abrirPedido(pid);
}



let _cmpContratosForn = null;
async function cmpRecPreencherContratos(){
  const campo = $("cmp-rec-contrato-campo"), sel = $("cmp-rec-contrato"); if(!campo || !sel) return;
  if(_cmpRec?.pedido || _cmpRec?.modo === "compra_direta"){ campo.style.display = "none"; sel.value = ""; return; }
  if(_cmpContratosForn === null){
    const { data } = await sb.from("contratos").select("id,numero,descricao,fornecedor_id,categoria").eq("natureza", "fornecedor").in("status", ["vigente","renovado"]).order("numero");
    _cmpContratosForn = data || [];
  }
  const forn = $("cmp-rec-forn").value;
  const lista = _cmpContratosForn.filter(c => !forn || c.fornecedor_id === forn);
  const atual = sel.value;
  sel.innerHTML = `<option value="">— não é NF de contrato —</option>` + lista.map(c => `<option value="${esc(c.id)}">${esc(c.numero)} — ${esc(c.descricao || (typeof CONTRATO_CATEGORIA === "object" && CONTRATO_CATEGORIA[c.categoria]) || "")}</option>`).join("");
  if([...sel.options].some(o => o.value === atual)) sel.value = atual;
  campo.style.display = lista.length ? "" : "none";
}




const CMP_UN_EQUIV = { und: "un", unid: "un", unidade: "un", u: "un", pc: "un", "pç": "un", pca: "un", "pça": "un", pcs: "un", peca: "un", "peça": "un",
  lt: "l", litro: "l", mt: "m", metro: "m", kgs: "kg", quilo: "kg", caixa: "cx" };
function cmpUnNorm(u){ const s = String(u || "un").trim().toLowerCase().replace(/\.$/, ""); return CMP_UN_EQUIV[s] || s; }
function cmpRiPedeFator(it){ return !!it && it.quantidade_xml != null && cmpUnNorm(it.unidade_xml) !== cmpUnNorm(it.unidade); }
function cmpRiConverter(it){
  if(it.quantidade_xml == null) return;
  const pede = cmpRiPedeFator(it);
  if(!pede) it.fator_conversao = 1;
  const f = Number(it.fator_conversao);
  if(f > 0){
    it.quantidade_nf = Math.round(Number(it.quantidade_xml || 0) * f * 1e6) / 1e6;
    it.valor_unitario_nf = Math.round(Number(it.valor_unitario_xml || 0) / f * 1e6) / 1e6;
  } else { it.quantidade_nf = null; it.valor_unitario_nf = null; }
}
const CMP_RI_XML_CAMPOS = ["unidade_xml", "quantidade_xml", "valor_unitario_xml", "fator_conversao", "descricao_xml", "codigo_fornecedor", "ean", "ncm", "cfop"];

function cmpRiLimparXml(x){
  if(x.quantidade_xml != null || x._naoVeio){ x.quantidade_nf = x.pendente; if(x._vuPedido != null) x.valor_unitario_nf = x._vuPedido; }
  CMP_RI_XML_CAMPOS.forEach(k => { x[k] = null; });
  x._naoVeio = false; x._assoc = false; x._fatorAprendido = false; x.casamento = null;
}

function cmpRiAplicarXml(x, d, cas){
  const eanOk = d.cEAN && !/sem\s*gtin/i.test(d.cEAN) ? d.cEAN : null;
  Object.assign(x, { codigo_fornecedor: d.cProd || null, ean: eanOk, ncm: d.ncm || null, cfop: d.cfop || null, descricao_xml: d.xProd || null,
    unidade_xml: (d.uCom || "un").toLowerCase().slice(0, 8), quantidade_xml: Number(d.qCom || 0), valor_unitario_xml: Number(d.vUnCom || 0), casamento: cas, _naoVeio: false });
  if(Number(d.pIPI)) x.ipi_percentual = Number(d.pIPI);
  if(Number(d.pICMS)) x.icms_percentual = Number(d.pICMS);
  const m = _cmpRec?._xmlMap || {}, prod = (m.cod || {})[d.cProd], ap = (m.fator || {})[d.cProd];
  const aprendido = prod && prod.id === x.produto_id && ap && ap.fator > 0 && ap.un && cmpUnNorm(ap.un) === cmpUnNorm(x.unidade_xml) ? ap.fator : 0;
  const pede = cmpRiPedeFator(x);
  x.fator_conversao = pede ? (aprendido || null) : 1;
  x._fatorAprendido = pede && aprendido > 0;
  cmpRiConverter(x);
}

function cmpRiLinhaLivreDoXml(d){
  const m = _cmpRec?._xmlMap || {}, mapCod = m.cod || {}, mapEan = m.ean || {};
  let prod = mapCod[d.cProd] || null, cas = prod ? "codigo" : null;
  const eanOk = d.cEAN && !/sem\s*gtin/i.test(d.cEAN) ? d.cEAN : null;
  if(!prod && eanOk && mapEan[eanOk]){ prod = mapEan[eanOk]; cas = "ean"; }
  return { pedido_item_id: null, produto_id: prod?.id || null, produto_txt: prod ? `${prodTxt(prod)}` : "", casamento: cas, livre: false,
    descricao: d.xProd, codigo_fornecedor: d.cProd || null, ean: eanOk, ncm: d.ncm || null, cfop: d.cfop || null,
    unidade: (d.uCom || "un").toLowerCase().slice(0, 8), pendente: null, quantidade_nf: d.qCom, valor_unitario_nf: d.vUnCom,
    categoria_custo: prod?.categoria_custo || "peca", ipi_percentual: d.pIPI || 0, icms_percentual: d.pICMS || 0, ...(m.destPadrao || { destino: "estoque", obra_id: null, equipamento_id: null, centro_custo_id: null, destino_acessorio_id: null }) };
}
function cmpRiConvTxt(it){
  if(it.quantidade_xml == null) return "";
  const f = Number(it.fator_conversao);
  if(!(f > 0)) return `<span class="txt-perigo">${esc(num(it.quantidade_xml))} ${esc(it.unidade_xml || "")} na NF: informe o fator para converter em ${esc(it.unidade || "un")}</span>`;
  if(!cmpRiPedeFator(it)) return "";
  return esc(`${num(it.quantidade_xml)} ${it.unidade_xml} × ${num(f)} = ${num(it.quantidade_nf)} ${it.unidade || "un"} · ${brl(it.valor_unitario_nf)}/${it.unidade || "un"}`);
}
function cmpRiDicaFator(it){
  const pend = Number(it.pendente), qx = Number(it.quantidade_xml);
  if(!(pend > 0) || !(qx > 0)) return "";
  const q = Math.round(pend / qx * 1e6) / 1e6;
  if(!Number.isInteger(q) || q < 1 || q === Number(it.fator_conversao)) return "";
  return `<div class="meta">pedido ${esc(num(pend))} ${esc(it.unidade || "un")} ÷ NF ${esc(num(qx))} ${esc(it.unidade_xml || "")} = ${esc(q)}? <button type="button" class="btn-sec btn-sm cmp-ri-fator-usar" data-v="${esc(q)}">usar ${esc(q)}</button></div>`;
}
function cmpRiFatorCel(it){
  if(!cmpRiPedeFator(it)) return `<span class="meta">—</span>`;
  const falta = !(Number(it.fator_conversao) > 0);
  return `<input type="number" step="any" min="0.000001" class="cmp-ri${falta ? " txt-perigo" : ""}" data-f="fator_conversao" value="${esc(it.fator_conversao ?? "")}" placeholder="fator" title="quantos ${esc(it.unidade || "un")} vêm em 1 ${esc(it.unidade_xml || "")} da NF" style="width:80px;text-align:right;" />`
    + (it._fatorAprendido ? `<div class="meta" title="fator gravado no último recebimento deste código do fornecedor">aprendido</div>` : "") + cmpRiDicaFator(it);
}
function renderItensRecebimento(){
  const tb = $("cmp-rec-itens"); const its = _cmpRec?.itens || [];
  if(_cmpRec?.modo === "lancar_nf"){
    if($("cmp-rec-th-fator")) $("cmp-rec-th-fator").style.display = "none";
    tb.innerHTML = its.length ? its.map(it => `<tr><td><strong>${esc(semCodOdoo(it.descricao))}</strong></td><td>${esc(it.unidade || "un")}</td><td class="num">—</td>
      <td class="num">${num(it.quantidade_nf)}</td><td class="num">${cmpBrl4(it.valor_unitario_nf)}</td><td class="num">${brl(Number(it.quantidade_nf || 0) * Number(it.valor_unitario_nf || 0))}</td>
      <td>${cmpTipoTag(it.destino === "estoque" ? "reposicao" : "aplicacao_direta")}</td><td class="meta">${esc(cmpDestinoTxt(it))}</td><td></td></tr>`).join("")
      : `<tr><td colspan="9" class="vazio">Sem itens.</td></tr>`;
    if($("cmp-rec-sobras")){ $("cmp-rec-sobras").style.display = "none"; $("cmp-rec-sobras").innerHTML = ""; }
    cmpRecSoma();
    return;
  }
  const comFator = its.some(cmpRiPedeFator);
  if($("cmp-rec-th-fator")) $("cmp-rec-th-fator").style.display = comFator ? "" : "none";
  if(!its.length){ tb.innerHTML = `<tr><td colspan="10" class="vazio">${_cmpRec?.pedido ? "Tudo deste pedido já foi recebido. Adicione itens fora do pedido se a nota trouxer." : "Adicione os itens da nota."}</td></tr>`; }
  else tb.innerHTML = its.map((it, idx) => { const xml = it.quantidade_xml != null; return `<tr data-idx="${idx}">
      <td>${it.livre && !it.produto_id ? `<input class="cmp-ri" data-f="descricao" value="${esc(semCodOdoo(it.descricao) || "")}" placeholder="descrição na nota" style="width:100%;" />` : `<strong>${esc(semCodOdoo(it.descricao))}</strong>`}${it.codigo_fornecedor ? ` <span class="meta">cód. ${esc(it.codigo_fornecedor)}</span>` : ""}${cmpRiBadge(it)}
        ${xml && it.descricao_xml && it.descricao_xml !== it.descricao ? `<div class="meta">NF: ${esc(it.descricao_xml)}</div>` : ""}
        ${it._naoVeio ? `<div class="meta txt-aviso">não veio nesta NF: fica pendente no pedido (informe a quantidade se veio)</div>` : ""}
        ${it.pedido_item_id && it.produto_id && (it.casamento !== "manual" || it._assoc) ? (it.produto_txt && it.produto_txt !== it.descricao ? `<div class="meta">→ ${esc(it.produto_txt)}</div>` : "") : `<div class="cmp-ri-pick"><input class="cmp-ri-prod" placeholder="casar com produto do catálogo…" value="${esc(it.produto_txt || "")}" autocomplete="off" /><div class="autocomplete-lista" style="display:none;"></div></div>`}
        ${xml ? `<div class="meta cmp-ri-conv">${  cmpRiConvTxt(it)}</div>` : ""}</td>
      <td>${esc(it.unidade || "un")}${xml && cmpRiPedeFator(it) ? `<div class="meta">NF: ${esc(it.unidade_xml)}</div>` : ""}</td>
      <td class="num">${_cmpRec?.modo === "compra_direta" ? `<select class="cmp-ri" data-f="categoria_custo" style="max-width:120px;">${cmpCatOptions(it.categoria_custo || "peca")}</select>` : it.pendente != null ? num(it.pendente) : "—"}</td>
      <td><input type="number" step="any" min="0" class="cmp-ri" data-f="${xml ? "quantidade_xml" : "quantidade_nf"}" value="${esc(xml ? it.quantidade_xml : (it.quantidade_nf ?? 0))}"${xml ? ` title="quantidade na unidade da NF (${esc(it.unidade_xml || "")})"` : ""} style="width:80px;text-align:right;" /></td>
      <td><input type="number" step="0.0001" min="0" class="cmp-ri" data-f="${xml ? "valor_unitario_xml" : "valor_unitario_nf"}" value="${esc(xml ? it.valor_unitario_xml : (it.valor_unitario_nf ?? 0))}"${xml ? ` title="unitário na unidade da NF (${esc(it.unidade_xml || "")})"` : ""} style="width:100px;text-align:right;" /></td>
      ${comFator ? `<td>${  cmpRiFatorCel(it)}</td>` : ""}
      <td class="num cmp-ri-total">${cmpRiTotalHTML(it)}</td>
      ${cmpRecTipoDestinoCel(it)}
      <td><button type="button" class="btn-sec btn-sm cmp-ri-rem" title="tirar da nota">×</button></td>
    </tr>`; }).join("");
  tb.querySelectorAll(".cmp-ri").forEach(el => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", e => {
    const tr = e.target.closest("tr"), it = _cmpRec.itens[Number(tr.dataset.idx)], f = e.target.dataset.f;
    if(f === "destino"){
      if(e.target.value === "ac:"){
        cmpEscolherAcessorio(id => { if(id) Object.assign(it, cmpDestinoDoValor("ac:" + id)); renderItensRecebimento(); });
        return;
      }
      Object.assign(it, cmpDestinoDoValor(e.target.value)); renderItensRecebimento(); return;
    }
    else if(f === "descricao" || f === "categoria_custo") it[f] = e.target.value;
    else if(f === "fator_conversao"){ it.fator_conversao = e.target.value === "" ? null : Number(e.target.value); it._fatorAprendido = false; e.target.classList.toggle("txt-perigo", !(Number(it.fator_conversao) > 0)); }
    else it[f] = Number(e.target.value || 0);
    if(f === "quantidade_nf" || f === "quantidade_xml") cmpQtdCasasAviso(e.target.value);
    cmpRiConverter(it);
    const conv = tr.querySelector(".cmp-ri-conv"); if(conv) conv.innerHTML = cmpRiConvTxt(it);
    tr.querySelector(".cmp-ri-total").innerHTML = cmpRiTotalHTML(it);
    cmpRecSoma();
  }));
  tb.querySelectorAll(".cmp-ri-fator-usar").forEach(b => b.addEventListener("click", e => {
    const it = _cmpRec.itens[Number(e.target.closest("tr").dataset.idx)]; if(!it) return;
    it.fator_conversao = Number(b.dataset.v); it._fatorAprendido = false; cmpRiConverter(it); renderItensRecebimento();
  }));
  tb.querySelectorAll(".cmp-ri-rem").forEach(b => b.addEventListener("click", e => { _cmpRec.itens.splice(Number(e.target.closest("tr").dataset.idx), 1); renderItensRecebimento(); }));
  tb.querySelectorAll('select.cmp-ri[data-f="destino"]').forEach(s => cmpCampoTag(s, "obra, TAG, placa ou setor…"));
  tb.querySelectorAll("tr[data-idx]").forEach(tr => { const inp = tr.querySelector(".cmp-ri-prod"); if(inp) cmpRiPicker(tr, inp); });
  cmpRecRenderSobras();
  cmpRecSoma();
  cmpPeriodoAvisoRecD();
}


function cmpRecRenderSobras(){
  const el = $("cmp-rec-sobras"); if(!el) return;
  const s = _cmpRec?.sobras || [];
  if(!s.length){ el.style.display = "none"; el.innerHTML = ""; return; }
  const livres = (_cmpRec.itens || []).map((x, i) => ({ x, i })).filter(o => o.x.pedido_item_id && o.x.quantidade_xml == null);
  const opts = `<option value="">— associar a um item do pedido —</option>` + livres.map(o => `<option value="${esc(o.i)}">${esc(o.x.descricao)} (pendente ${esc(num(o.x.pendente))} ${esc(o.x.unidade || "un")})</option>`).join("");
  el.innerHTML = `<div class="dist-aviso atencao"><strong>${esc(s.length)} linha(s) da NF sem item do pedido</strong>: não entram no estoque até serem associadas a um item, recebidas fora do pedido ou descartadas.
    <ul>${s.map((d, k) => `<li data-k="${esc(k)}">${d.cProd ? `<span class="meta">cód. ${esc(d.cProd)}</span> ` : ""}<strong>${esc(d.xProd)}</strong> · ${esc(num(d.qCom))} ${esc(d.uCom || "un")} × ${brl(d.vUnCom)}
      <select class="cmp-rs-assoc" style="max-width:300px;"${livres.length ? "" : " disabled"}>${  opts}</select>
      <button type="button" class="btn-sec btn-sm cmp-rs-fora" title="entra como linha da nota fora do pedido (case com um produto do catálogo)">receber fora do pedido</button>
      <button type="button" class="btn-sec btn-sm cmp-rs-desc" title="não entra neste recebimento">descartar</button></li>`).join("")}</ul></div>`;
  el.style.display = "";
  const k = n => Number(n.closest("li").dataset.k);
  el.querySelectorAll(".cmp-rs-assoc").forEach(sel => sel.addEventListener("change", () => {
    const row = _cmpRec.itens[Number(sel.value)], d = s[k(sel)]; if(!row || !d) return;
    cmpRiAplicarXml(row, d, "manual"); row._assoc = true;
    s.splice(k(sel), 1); renderItensRecebimento();
  }));
  el.querySelectorAll(".cmp-rs-fora").forEach(b => b.addEventListener("click", () => {
    const d = s[k(b)]; if(!d) return;
    const linha = cmpRiLinhaLivreDoXml(d); linha._doXml = true;
    s.splice(k(b), 1); _cmpRec.itens.push(linha); renderItensRecebimento();
  }));
  el.querySelectorAll(".cmp-rs-desc").forEach(b => b.addEventListener("click", () => { s.splice(k(b), 1); renderItensRecebimento(); }));
}




function cmpRiTotalHTML(it){ return brl(Number(it.quantidade_nf || 0) * Number(it.valor_unitario_nf || 0)) + (Number(it.ipi_percentual) ? `<div class="meta" title="IPI do item (do pedido ou do XML da NF): entra no custo">IPI ${esc(cmpPct(it.ipi_percentual))}</div>` : ""); }
function cmpRecTipoDestinoCel(it){
  const tipo = it.destino === "estoque" ? "reposicao" : "aplicacao_direta";
  const alerta = tipo === "reposicao" && !it.produto_id ? '<div class="meta txt-perigo">reposição sem produto do catálogo: case com um produto</div>'
    : !it.produto_id ? (it.pedido_item_id ? '<div class="meta" title="item livre anterior ao lote S55: recebe como aplicação direta">item livre antigo do pedido</div>' : '<div class="meta txt-perigo" title="lote S55: toda linha da nota casa com um produto do catálogo">sem produto: case ou cadastre antes de confirmar</div>') : "";
  if(it.pedido_item_id) return `<td>${cmpTipoTag(tipo)}</td><td><span class="meta" title="tipo de compra e destino aprovados no pedido">${esc(cmpDestinoTxt(it))}</span>${alerta}</td>`;

  const v = cmpDestinoValor(it), incompleto = /:$/.test(v);

  return `<td>${cmpTipoTag(tipo)}</td><td><select class="cmp-ri${incompleto ? " txt-perigo" : ""}" data-f="destino" style="max-width:280px;">${incompleto ? `<option value="${esc(v)}" selected>— escolha obra, TAG ou centro —</option>` : ""}${cmpDestinoOptions(v, _cmpRec?.modo === "compra_direta")}</select>${alerta}</td>`;
}
function cmpRiBadge(it){
  const m = { codigo: ["casado por código", "verde"], ean: ["casado por EAN", "verde"], pedido: ["do pedido", "azul"], manual: ["casado à mão", "verde"] };
  if(it.casamento && m[it.casamento]) return ` <span class="tag ${esc(m[it.casamento][1])} cmp-ri-badge">${esc(m[it.casamento][0])}</span>`;
  if(it.produto_id) return "";
  return ` <span class="tag ambar cmp-ri-badge">sem produto</span>`;
}

function cmpRiPicker(tr, inp){
  const lista = tr.querySelector(".cmp-ri-pick .autocomplete-lista"); let t = null;
  const it = () => _cmpRec.itens[Number(tr.dataset.idx)];
  inp.addEventListener("input", () => {
    clearTimeout(t);
    const x = it(); if(!x) return;
    if(!inp.value.trim() && x.produto_id){ x.produto_id = null; x.produto_txt = ""; x.casamento = null; if(x.destino === "estoque" && !x.pedido_item_id){   } renderItensRecebimento(); return; }
    t = setTimeout(async () => {
      const termo = inp.value.trim(); if(termo.length < 2){ lista.style.display = "none"; return; }
      const res = await cmpBuscarProdutos(termo);
      lista.innerHTML = res.length ? res.map(p => `<div class="resultado-item" data-id="${esc(p.id)}">${  prodBuscaHtml(p, res)} <span class="meta" style="float:right;">${num(p.estoque_atual || 0)} ${esc(p.unidade || "un")}</span></div>`).join("") : `<div class="resultado-item vazio">Nenhum produto. Cadastre em Produtos ou mande para obra, TAG ou setor (aplicação direta).</div>`;
      lista.style.display = "";
      lista.querySelectorAll(".resultado-item[data-id]").forEach(d => d.addEventListener("click", () => {
        const p = res.find(y => y.id === d.dataset.id); const x2 = it(); if(!p || !x2) return;


        if(x2.pedido_item_id){
          const pi = _cmpItens.find(i => i.id === x2.pedido_item_id);
          if(pi && pi.produto_id && pi.produto_id !== p.id){
            const pe = (_cmpRec._pend || []).find(i => i.id === x2.pedido_item_id); if(pe) pe._usado = false;
            x2.pedido_item_id = null; x2.pendente = null; x2._assoc = false;
          }
        }
        x2.produto_id = p.id; x2.produto_txt = `${prodTxt(p)}`; x2.casamento = "manual"; if(!x2.categoria_custo || x2.categoria_custo === "peca") x2.categoria_custo = p.categoria_custo || "peca";
        if(x2.livre && (!x2.descricao || !x2.descricao.trim())) x2.descricao = x2.produto_txt;
        if(_cmpRec.pedido && !x2.pedido_item_id) cmpLigarItemAoPedido(x2, cmpPedidoPendentes());
        renderItensRecebimento();
      }));
    }, 250);
  });
  inp.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
}
function cmpRecSoma(){
  const desp = cmpRecDesp();
  const s = (_cmpRec?.itens || []).reduce((a, it) => a + Number(it.quantidade_nf || 0) * Number(it.valor_unitario_nf || 0), 0) + Number($("cmp-rec-frete").value || 0)
    + desp.st + desp.out;
  $("cmp-rec-soma").textContent = desp.st + desp.out ? `Total dos itens + frete + ICMS ST e outras despesas: ${brl(s)}` : `Total dos itens + frete: ${brl(s)}`;

  const b = $("btn-cmp-rec-confirmar");
  if(b && _cmpRec){
    const falta = (_cmpRec.itens || []).filter(it => cmpRiPedeFator(it) && !(Number(it.fator_conversao) > 0)).length;
    b.disabled = falta > 0; b.title = falta ? `${falta} linha(s) sem o fator de conversão (a NF vem em outra unidade)` : "";
  }
}


function cmpRecAddItem(p){
  if(!p?.id) return;
  const srv = p.tipo_item === "servico"; _cmpProdSrv[p.id] = srv; cmpProdPadraoGuardar(p);
  const d = _cmpRec.pedido ? cmpDestinoDoValor(cmpDestinoPadraoDe(_cmpRec.pedido)) : _cmpRec.os ? cmpDestinoDoValor("eq:" + _cmpRec.os.equipamento_id) : { destino: "estoque", obra_id: null, equipamento_id: null };
  if(srv && d.destino === "estoque"){ d.destino = "obra"; d.obra_id = _cmpRec.pedido?.obra_id || null; }
  _cmpRec.itens.push({ pedido_item_id: null, produto_id: p.id, produto_txt: `${prodTxt(p)}`, casamento: "manual", livre: false, descricao: `${prodTxt(p)}`, unidade: p.unidade || "un", pendente: null, quantidade_nf: 1,
    valor_unitario_nf: Number(p.custo_ultimo || 0), categoria_custo: p.categoria_custo || (srv ? "servico_terceiro" : "peca"), ...d });
  renderItensRecebimento();
}


function cmpDestinoPadraoDe(p){
  if(p.tipo_compra === "reposicao") return "estoque";
  if(p.equipamento_id) return "eq:" + p.equipamento_id;
  if(p.destino_centro_custo_id) return "cc:" + p.destino_centro_custo_id;
  if(p.obra_id && (p.tipo_compra === "aplicacao_direta" || p.local_entrega === "obra")) return "obra:" + p.obra_id;
  return "estoque";
}
async function confirmarRecebimento(){
  const r = _cmpRec; if(!r) return;
  if(r.modo === "compra_direta") return registrarCompraDireta();
  if(r.modo === "lancar_nf") return cmpConfirmarLancarNf();
  const material = r.modo === "material";
  const forn = $("cmp-rec-forn").value;
  if(!forn){ aviso("app-aviso", "Informe o fornecedor.", "erro"); return; }

  if((r.sobras || []).length){ aviso("app-aviso", `${r.sobras.length} linha(s) da NF sem item do pedido: associe a um item, receba fora do pedido ou descarte antes de confirmar.`, "erro"); return; }
  const semFator = r.itens.find(it => cmpRiPedeFator(it) && !(Number(it.fator_conversao) > 0));
  if(semFator){ aviso("app-aviso", `Informe o fator de conversão de "${semFator.descricao}": a NF vem em ${semFator.unidade_xml} e o item é em ${semFator.unidade || "un"}.`, "erro"); return; }
  const itens = r.itens.filter(it => Number(it.quantidade_nf) > 0);
  if(!itens.length){ aviso("app-aviso", "Nenhum item com quantidade.", "erro"); return; }
  for(const it of itens){
    if(!it.descricao || !it.descricao.trim()){ aviso("app-aviso", "Há item sem descrição.", "erro"); return; }


    if(!it.produto_id && !it.pedido_item_id){ aviso("app-aviso", `"${it.descricao}" não tem produto do catálogo: case a linha da NF com um produto (campo abaixo do item) ou cadastre-o com "+ Cadastrar produto / serviço".`, "erro"); return; }
    if(it.destino === "estoque" && !it.produto_id){ aviso("app-aviso", `"${it.descricao}" é reposição de estoque e não tem produto do catálogo: case com um produto (campo abaixo do item) antes de confirmar.`, "erro"); return; }
    if(it.destino === "estoque" && cmpProdutoEhServico(it)){ aviso("app-aviso", `"${it.descricao}" é serviço consumido: não entra no estoque, informe obra, TAG ou setor.`, "erro"); return; }
    if(cmpDestinoIncompleto(it)){ aviso("app-aviso", `Destino incompleto em "${it.descricao}".`, "erro"); return; }
    if(it.pendente != null && Number(it.quantidade_nf) > it.pendente * 1.1 && !await uiConfirmar({ titulo: "Quantidade acima do pendente", texto: `"${it.descricao}": a nota traz ${num(it.quantidade_nf)} e o pedido tem ${num(it.pendente)} pendente. Receber assim mesmo?`, confirmar: "Receber assim mesmo" })) return;
  }
  if(await cmpTravaProdutoPendente(itens)) return;

  const zero = itens.filter(it => !(Number(it.valor_unitario_nf) > 0)).length;
  if(zero && !await uiConfirmar({ titulo: "Linhas com valor zero", texto: `${zero} linha(s) com valor zero. Se o item não veio, zere a QUANTIDADE, não o valor. Confirmar mesmo assim?`, confirmar: "Confirmar assim mesmo" })) return;
  const nfNum = $("cmp-rec-nf").value.trim() || null;
  if(material && !nfNum && ($("cmp-rec-emissao").value || Number($("cmp-rec-total").value || 0))){
    aviso("app-aviso", "Para anotar a nota, informe o número da NF (ou apague emissão e total).", "erro"); $("cmp-rec-nf").focus(); return;
  }
  const venc = material ? null : ($("cmp-rec-venc").value || null);
  const dups = !material && Array.isArray(r.duplicatas) && r.duplicatas.length ? r.duplicatas : null;
  if(!material){
    if(!nfNum && !r.pedido?.nf_informada && !await uiConfirmar({ titulo: "Recebimento sem NF", texto: "Recebimento sem número de NF. Se a nota ainda não chegou, use \"📦 Receber material\": o financeiro lança a NF depois. Confirmar mesmo assim?", confirmar: "Confirmar assim mesmo" })) return;
    if(!venc && !dups && !await uiConfirmar({ titulo: "Sem vencimento", texto: "Sem vencimento não é gerado título a pagar para o financeiro. Continuar mesmo assim?", confirmar: "Continuar assim mesmo" })) return;
  }
  const cab = {
    pedido_id: r.pedido?.id || null, fornecedor_id: forn, nf_numero: nfNum, nf_serie: material && !nfNum ? null : ($("cmp-rec-serie").value.trim() || null),
    nf_chave: material ? null : ($("cmp-rec-chave").value.replace(/\D/g, "") || null), nf_data_emissao: material && !nfNum ? null : ($("cmp-rec-emissao").value || null), data_recebimento: $("cmp-rec-data").value || hojeISO(),
    frete: material ? 0 : Number($("cmp-rec-frete").value || 0), vencimento: venc, parcelas: material ? 1 : Math.max(1, Number($("cmp-rec-parc").value || 1)), total_nf: material && !nfNum ? 0 : Number($("cmp-rec-total").value || 0), observacoes: $("cmp-rec-obs").value.trim() || null,
    duplicatas: dups, xml_texto: material ? null : (r.xml?.texto || null),
    contrato_id: (!r.pedido && $("cmp-rec-contrato")?.value) || null,
    ...(!material && _cmpRecCompEd && $("cmp-rec-comp")?.value ? { competencia: $("cmp-rec-comp").value + "-01" } : {}),

    ...(_cmpS72a && !material && ($("cmp-rec-icms-st").value !== "" || $("cmp-rec-outras").value !== "")
      ? (d => ({ icms_st: d.st, outras_despesas: d.out }))(cmpRecDesp()) : {})
  };
  const { data: rec, error } = await sb.from("recebimentos").insert(cab).select("id").single();
  if(error){ aviso("app-aviso", "Erro ao criar o recebimento: " + error.message, "erro"); return; }
  const { error: eIt } = await sb.from("recebimento_itens").insert(itens.map(it => ({
    recebimento_id: rec.id, pedido_item_id: it.pedido_item_id || null, produto_id: it.produto_id || null, descricao: it.descricao.trim(), unidade: it.unidade || "un",
    quantidade_nf: Number(it.quantidade_nf), valor_unitario_nf: Number(it.valor_unitario_nf || 0), quantidade_aceita: Number(it.quantidade_nf),
    categoria_custo: it.categoria_custo || null, destino: it.destino || "estoque", obra_id: it.obra_id || null, equipamento_id: it.equipamento_id || null,
    centro_custo_id: it.centro_custo_id || null,
    codigo_fornecedor: it.codigo_fornecedor || null, ean: it.ean || null, ncm: it.ncm || null, cfop: it.cfop || null, casamento: it.casamento || null,
    ipi_percentual: Number(it.ipi_percentual || 0), icms_percentual: Number(it.icms_percentual || 0),


    ...(_cmpS56 ? { unidade_xml: it.quantidade_xml != null ? (it.unidade_xml || null) : null, quantidade_xml: it.quantidade_xml != null ? Number(it.quantidade_xml) : null,
      valor_unitario_xml: it.quantidade_xml != null ? Number(it.valor_unitario_xml || 0) : null, fator_conversao: it.quantidade_xml != null ? Number(it.fator_conversao) : 1,
      destino_acessorio_id: it.destino === "acessorio" ? (it.destino_acessorio_id || null) : null } : {})
  })));
  if(eIt){ await sb.from("recebimentos").delete().eq("id", rec.id); aviso("app-aviso", "Erro nos itens do recebimento: " + eIt.message, "erro"); return; }
  const { error: eRpc } = await sb.rpc("recebimento_confirmar", { p_id: rec.id });
  if(eRpc){ await sb.from("recebimentos").delete().eq("id", rec.id); aviso("app-aviso", "Recebimento não confirmado: " + cmpMsgRecebimento(eRpc), "erro"); return; }
  aviso("app-aviso", (material ? "Material recebido: estoque/custos atualizados. O pedido fica em \"Aguardando NF\" até o financeiro lançar a nota." : "Recebimento confirmado: estoque/custos atualizados" + (venc || dups ? " e títulos gerados." : "."))
    + (r.pedido?.exige_conferencia ? " Falta quem fez a requisição conferir o material (\"Recebi e conferi\")." : ""), "ok");
  fecharRecebimento();
  if(typeof aceInvalidar === "function") aceInvalidar();
  if(typeof carregarProdutos === "function") carregarProdutos();
  await cmpFetchPedidos();
  if(r.pedido?.id) await abrirPedido(r.pedido.id); else renderCompras();
}






function abrirCompraDireta(){
  if(!cmpPodeOperar()){ aviso("app-aviso", "Seu perfil não opera compras.", "erro"); return; }
  _cmpItens = [];
  abrirRecebimento(null, "compra_direta");
}


function abrirCompraDiretaOS(os){
  if(!cmpPodeOperar()){ aviso("app-aviso", "Seu perfil não opera compras.", "erro"); return; }
  _cmpItens = [];
  abrirRecebimento(null, "compra_direta");
  if(!_cmpRec) return;
  _cmpRec.os = os;
  $("cmp-rec-titulo").textContent = `Nota da oficina · ${os.numero} · TAG ${os.codigo || ""}`;
}
async function registrarCompraDireta(){
  const r = _cmpRec; if(!r) return;
  const forn = $("cmp-rec-forn").value;
  if(!forn){ aviso("app-aviso", "Informe o fornecedor (o XML preenche; emitente novo: \"Cadastrar a partir da NF\").", "erro"); return; }
  const itens = r.itens.filter(it => Number(it.quantidade_nf) > 0);
  if(!itens.length){ aviso("app-aviso", "Nenhum item com quantidade.", "erro"); return; }
  for(const it of itens){
    if(!it.descricao || !it.descricao.trim()){ aviso("app-aviso", "Há item sem descrição.", "erro"); return; }
    if(!it.produto_id){ aviso("app-aviso", `"${it.descricao}" não tem produto do catálogo: case a linha da NF com um produto ou cadastre-o com "+ Cadastrar produto / serviço" (o item livre saiu no lote S55).`, "erro"); return; }
    if(it.destino === "estoque" && (cmpItemServico(it) || cmpProdutoEhServico(it))){ aviso("app-aviso", `"${it.descricao}" é serviço: o custo vai para obra, TAG ou setor, não para o estoque.`, "erro"); return; }
    if(cmpDestinoIncompleto(it)){ aviso("app-aviso", `Destino incompleto em "${it.descricao}".`, "erro"); return; }
  }
  const nf = $("cmp-rec-nf").value.trim(), files = [...($("cmp-rec-anexos")?.files || [])];
  if(!r.xml && (!nf || !files.length)){ aviso("app-aviso", "Compra direta exige a nota: importe o XML, ou informe o número da NF e anexe o PDF ou a foto. Sem nota, lance como custo avulso.", "erro"); return; }
  const venc = $("cmp-rec-venc").value || null;
  const dups = Array.isArray(r.duplicatas) && r.duplicatas.length ? r.duplicatas : null;
  if(!venc && !dups && !await uiConfirmar({ titulo: "Sem vencimento", texto: "Sem vencimento não é gerado título a pagar para o financeiro. Continuar mesmo assim?", confirmar: "Continuar assim mesmo" })) return;
  const recId = crypto.randomUUID();
  let anexos = [];
  try { anexos = await cmpEnviarAnexos(recId, files); } catch(e){ aviso("app-aviso", e.message || String(e), "erro"); return; }
  const frete = Number($("cmp-rec-frete").value || 0), obs = $("cmp-rec-obs").value.trim() || null;
  const cab = { fornecedor_id: forn, data_pedido: $("cmp-rec-emissao").value || $("cmp-rec-data").value || hojeISO(), frete, observacoes: obs };
  const its = itens.map(it => ({ produto_id: it.produto_id || null, descricao: it.descricao.trim(), unidade: it.unidade || "un", quantidade: Number(it.quantidade_nf),
    valor_unitario: Number(it.valor_unitario_nf || 0), categoria_custo: it.categoria_custo || null, destino: it.destino || "estoque", obra_id: it.obra_id || null,
    equipamento_id: it.equipamento_id || null, centro_custo_id: it.centro_custo_id || null, codigo_fornecedor: it.codigo_fornecedor || null, ean: it.ean || null,
    ncm: it.ncm || null, cfop: it.cfop || null, casamento: it.casamento || null }));
  const rec = { id: recId, nf_numero: nf || null, nf_serie: $("cmp-rec-serie").value.trim() || null, nf_chave: $("cmp-rec-chave").value.replace(/\D/g, "") || null,
    nf_data_emissao: $("cmp-rec-emissao").value || null, data_recebimento: $("cmp-rec-data").value || hojeISO(), frete, vencimento: venc,
    parcelas: Math.max(1, Number($("cmp-rec-parc").value || 1)), total_nf: Number($("cmp-rec-total").value || 0), observacoes: obs, duplicatas: dups,
    xml_texto: r.xml?.texto || null, anexos };
  const { data, error } = await sb.rpc("compra_direta_registrar", { p_cabecalho: cab, p_itens: its, p_recebimento: rec });
  if(error){ await cmpRemoverAnexos(anexos); aviso("app-aviso", "Compra não registrada: " + error.message.replace(/^.*?: /, ""), "erro"); return; }
  const os = r.os || null;
  if(os && data?.pedido_id){
    const { error: eOs } = await sb.rpc("pedido_ligar_os", { p_pedido_id: data.pedido_id, p_manutencao_id: os.id });
    if(eOs){ fecharRecebimento(); await cmpFetchPedidos(); await abrirPedido(data.pedido_id); aviso("app-aviso", `Compra registrada, mas não foi ligada à ${os.numero}: ${cmpMsgErro(eOs)} Ligue pelo campo OS do Cabeçalho.`, "erro"); return; }
  }
  if(data?.status === "aguardando_aprovacao")
    aviso("app-aviso", `Compra registrada acima da sua alçada (${cmpAlcadaTxt()}): o pedido foi para aprovação. Estoque, custo e títulos entram quando quem tem alçada aprovar.`, "ok");
  else aviso("app-aviso", "Compra direta registrada: pedido recebido, estoque/custos atualizados" + (venc || dups ? " e títulos gerados." : "."), "ok");
  if(os && data?.status !== "aguardando_aprovacao") aviso("app-aviso", `Nota da oficina registrada e ligada à ${os.numero}: o que entrou na TAG está na aba Materiais da OS` + (venc || dups ? "; títulos gerados." : "."), "ok");
  fecharRecebimento();
  if(typeof aceInvalidar === "function") aceInvalidar();
  if(typeof carregarProdutos === "function") carregarProdutos();
  await cmpFetchPedidos();
  if(data?.pedido_id) await abrirPedido(data.pedido_id); else renderCompras();
}




function cmpPodeTrocarResp(){
  const p = _cmpAtual; if(!p || !cmpPodeOperar() || p.status === "cancelado") return false;
  return ["admin","diretor","comprador"].includes(usuarioAtual?.cargo) || (!!p.criado_por && p.criado_por === usuarioAtual?.id);
}


let _cmpTitsAtual = [], _cmpTitsDe = null;
function cmpPodeCorrigirForn(){
  if(typeof ehSomenteLeitura === "function" && ehSomenteLeitura()) return false;
  return ["admin","diretor","comprador","financeiro"].includes(usuarioAtual?.cargo);
}
function cmpCorrFornAbrir(){
  const p = _cmpAtual; if(!p?.id) return;
  $("cmp-corrforn-ajuda").textContent = `Pedido ${p.numero || ""}, hoje com ${cmpForn(p.fornecedor_id) || "sem fornecedor"}. O recebimento e os títulos a pagar ainda não exportados passam para o fornecedor escolhido.`;
  $("cmp-corrforn-forn").value = ""; cmpFornAtualizar("cmp-corrforn-forn");
  $("cmp-corrforn-motivo").value = "";
  $("cmp-corrforn-modal").style.display = "";
}
function cmpCorrFornFechar(){ $("cmp-corrforn-modal").style.display = "none"; }
async function cmpCorrFornSalvar(){
  const id = _cmpEditId, forn = $("cmp-corrforn-forn").value, motivo = $("cmp-corrforn-motivo").value.trim();
  if(!id) return;
  if(!forn){ aviso("app-aviso", "Escolha o fornecedor certo.", "erro"); return; }
  if(motivo.length < 5){ aviso("app-aviso", "Informe o motivo da correção.", "erro"); return; }
  const { data, error } = await sb.rpc("pedido_corrigir_fornecedor", { p_id: id, p_fornecedor: forn, p_motivo: motivo });
  if(error){ aviso("app-aviso", (error.message || "").replace(/^(?:ERROR|ERRO|[0-9A-Z]{5})s*:s*/, ""), "erro"); return; }
  cmpCorrFornFechar();
  aviso("app-aviso", `Fornecedor corrigido: ${Number(data?.recebimentos || 0)} recebimento(s) e ${Number(data?.titulos || 0)} título(s) acertados.`, "ok");
  await cmpFetchPedidos();
  await abrirPedido(id);
}
function cmpServicosPendentes(){ return _cmpItens.filter(i => i.id && cmpItemServico(i) && Number(i.quantidade_recebida || 0) < Number(i.quantidade || 0)); }

function cmpMateriaisPendentes(){ return _cmpItens.filter(i => i.id && !cmpItemServico(i) && Number(i.quantidade_recebida || 0) < Number(i.quantidade || 0)); }
function cmpPodeReceberServico(){
  const p = _cmpAtual; if(!p?.id || !cmpPodeOperar()) return false;
  if(!["aprovado","enviado","parcialmente_recebido"].includes(p.status) || !cmpServicosPendentes().length) return false;
  const eu = usuarioAtual?.id;
  return eu === p.responsavel_recebimento_id || eu === p.criado_por || ["admin","diretor"].includes(usuarioAtual?.cargo)
    || _cmpAlcada === null || (_cmpAlcada >= 0 && Number(p.total || 0) <= _cmpAlcada);
}
function abrirReceberServico(){
  const p = _cmpAtual; if(!cmpPodeReceberServico()) return;
  _cmpSrv = { pedido: p, itens: cmpServicosPendentes().map(i => {
    const pend = Number(i.quantidade || 0) - Number(i.quantidade_recebida || 0);
    let d = { destino: i.destino, obra_id: i.obra_id || null, equipamento_id: i.equipamento_id || null, centro_custo_id: i.centro_custo_id || null, destino_acessorio_id: i.destino_acessorio_id || null };
    if(d.destino === "estoque") d = cmpDestinoDoValor(cmpDestinoPadraoDe(p));
    return { pedido_item_id: i.id, produto_id: i.produto_id || null, descricao: i.descricao, unidade: i.unidade || "un", pendente: pend, quantidade: pend,
      valor: Math.round(pend * Number(i.valor_unitario || 0) * 100) / 100, categoria_custo: i.categoria_custo, ...d };
  }) };
  $("cmp-srv-titulo").textContent = `Receber serviço — pedido ${p.numero}`;

  $("cmp-srv-data").value = hojeISO(); $("cmp-srv-desc").value = ""; $("cmp-srv-anexos").value = "";
  ["cmp-srv-nf", "cmp-srv-serie", "cmp-srv-emissao", "cmp-srv-total"].forEach(id => { if($(id)) $(id).value = id === "cmp-srv-serie" ? "1" : ""; });
  renderServicoItens();
  $("cmp-srv-modal").style.display = "flex";
}
function fecharReceberServico(){ $("cmp-srv-modal").style.display = "none"; _cmpSrv = null; }
function renderServicoItens(){
  const tb = $("cmp-srv-itens"); const its = _cmpSrv?.itens || [];
  tb.innerHTML = its.map((it, i) => `<tr data-i="${i}">
    <td><strong>${esc(semCodOdoo(it.descricao))}</strong> <span class="meta">${esc(CMP_CAT_LBL[it.categoria_custo] || "")}</span></td>
    <td class="num">${num(it.pendente)} <span class="meta">${esc(it.unidade)}</span></td>
    <td><input type="number" class="cmp-srv-q" step="any" min="0" value="${esc(it.quantidade)}" style="width:80px;text-align:right;" /></td>
    <td><input type="number" class="cmp-srv-v" step="0.0001" min="0" value="${esc(it.valor)}" style="width:110px;text-align:right;" /></td>
    <td><select class="cmp-srv-d" style="max-width:230px;">${cmpDestinoOptions(cmpDestinoValor(it))}</select>${it.destino === "estoque" ? '<div class="meta txt-perigo">escolha obra, TAG ou setor</div>' : ""}</td></tr>`).join("")
    || `<tr><td colspan="5" class="vazio">Nenhum serviço pendente neste pedido.</td></tr>`;
  tb.querySelectorAll(".cmp-srv-q").forEach(el => el.addEventListener("input", e => { const it = _cmpSrv.itens[Number(e.target.closest("tr").dataset.i)]; it.quantidade = Number(e.target.value || 0); cmpQtdCasasAviso(e.target.value); cmpSrvSoma(); }));
  tb.querySelectorAll(".cmp-srv-v").forEach(el => el.addEventListener("input", e => { const it = _cmpSrv.itens[Number(e.target.closest("tr").dataset.i)]; it.valor = Number(e.target.value || 0); cmpSrvSoma(); }));
  tb.querySelectorAll(".cmp-srv-d").forEach(el => el.addEventListener("change", e => {
    const it = _cmpSrv.itens[Number(e.target.closest("tr").dataset.i)];
    if(e.target.value === "ac:"){ cmpEscolherAcessorio(id => { if(id) Object.assign(it, cmpDestinoDoValor("ac:" + id)); renderServicoItens(); }); return; }
    Object.assign(it, cmpDestinoDoValor(e.target.value)); renderServicoItens();
  }));
  tb.querySelectorAll(".cmp-srv-d").forEach(s => cmpCampoTag(s, "obra, TAG, placa ou setor…"));
  cmpSrvSoma();
}
function cmpSrvSoma(){ $("cmp-srv-soma").textContent = "Total: " + brl((_cmpSrv?.itens || []).filter(i => i.quantidade > 0).reduce((s, i) => s + Number(i.valor || 0), 0)); }
async function confirmarServico(){
  const s = _cmpSrv; if(!s) return;
  const p = s.pedido, desc = $("cmp-srv-desc").value.trim(), files = [...($("cmp-srv-anexos").files || [])];
  const itens = s.itens.filter(i => Number(i.quantidade) > 0);
  if(!itens.length){ aviso("app-aviso", "Informe a quantidade recebida de pelo menos um serviço.", "erro"); return; }


  const nfAnot = ($("cmp-srv-nf")?.value || "").trim() || null, totAnot = Number($("cmp-srv-total")?.value || 0);
  if(!nfAnot && ($("cmp-srv-emissao")?.value || totAnot)){ aviso("app-aviso", "Para anotar a nota, informe o número da NF (ou apague emissão e total).", "erro"); $("cmp-srv-nf").focus(); return; }
  for(const it of itens){
    if(it.destino === "estoque"){ aviso("app-aviso", `"${it.descricao}": serviço não entra no estoque. Escolha a obra, a TAG ou o setor.`, "erro"); return; }
    if(cmpDestinoIncompleto(it)){ aviso("app-aviso", `Destino incompleto em "${it.descricao}".`, "erro"); return; }
    if(Number(it.quantidade) > it.pendente * 1.1 && !await uiConfirmar({ titulo: "Quantidade acima do pendente", texto: `"${it.descricao}": recebendo ${num(it.quantidade)} e o pedido tem ${num(it.pendente)} pendente. Continuar?`, confirmar: "Continuar" })) return;
  }
  if(await cmpTravaProdutoPendente(itens)) return;
  const recId = crypto.randomUUID();
  let anexos = [];
  try { anexos = await cmpEnviarAnexos(recId, files); } catch(e){ aviso("app-aviso", e.message || String(e), "erro"); return; }
  const total = Math.round(itens.reduce((t, i) => t + Number(i.valor || 0), 0) * 100) / 100;
  const desfazer = async () => { await sb.from("recebimentos").delete().eq("id", recId); await cmpRemoverAnexos(anexos); };


  const { error } = await sb.from("recebimentos").insert({ id: recId, pedido_id: p.id, fornecedor_id: p.fornecedor_id, tipo: "servico",
    data_recebimento: $("cmp-srv-data").value || hojeISO(), parcelas: 1, total_nf: nfAnot && totAnot > 0 ? Math.round(totAnot * 100) / 100 : total, observacoes: desc || ("Serviço recebido: " + itens.map(i => i.descricao).join("; ")).slice(0, 500),
    nf_numero: nfAnot, nf_serie: nfAnot ? (($("cmp-srv-serie")?.value || "").trim() || null) : null, nf_data_emissao: nfAnot ? ($("cmp-srv-emissao")?.value || null) : null });
  if(error){ await cmpRemoverAnexos(anexos); aviso("app-aviso", "Erro ao criar o recebimento: " + error.message, "erro"); return; }
  const { error: eIt } = await sb.from("recebimento_itens").insert(itens.map(it => ({
    recebimento_id: recId, pedido_item_id: it.pedido_item_id, produto_id: it.produto_id || null, descricao: it.descricao, unidade: it.unidade, quantidade_nf: Number(it.quantidade),
    valor_unitario_nf: Math.round(Number(it.valor || 0) / Number(it.quantidade) * 10000) / 10000, quantidade_aceita: Number(it.quantidade),
    categoria_custo: it.categoria_custo || null, destino: it.destino, obra_id: it.obra_id || null, equipamento_id: it.equipamento_id || null,
    centro_custo_id: it.destino === "centro_custo" ? it.centro_custo_id : null,
    ...(_cmpS56 ? { destino_acessorio_id: it.destino === "acessorio" ? (it.destino_acessorio_id || null) : null } : {}) })));
  if(eIt){ await desfazer(); aviso("app-aviso", "Erro nos itens do recebimento: " + eIt.message, "erro"); return; }
  if(anexos.length){
    const { error: eAn } = await sb.from("recebimento_anexos").insert(anexos.map(a => ({ recebimento_id: recId, ...a })));
    if(eAn){ await desfazer(); aviso("app-aviso", "Erro ao registrar a evidência: " + eAn.message, "erro"); return; }
  }
  const { error: eRpc } = await sb.rpc("recebimento_confirmar", { p_id: recId });
  if(eRpc){ await desfazer(); aviso("app-aviso", "Serviço não recebido: " + cmpMsgRecebimento(eRpc), "erro"); return; }
  aviso("app-aviso", `Serviço recebido${anexos.length ? " com evidência" : ""}: custo lançado. A NF e o título saem em Lançar NF.`, "ok");
  fecharReceberServico();
  await cmpFetchPedidos();
  await abrirPedido(p.id);
}





let _cmpFreteRateioDe = null;
async function cmpFreteChip(p){
  const ch = $("cmp-chip-frete"), chR = $("cmp-chip-frete-rateio"); if(!ch) return;
  const on = !!p?.viagem_id;
  ch.style.display = on ? "" : "none";
  if(!on){ if(chR) chR.style.display = "none"; _cmpFreteRateioDe = null; return; }
  const b = $("cmp-chip-frete-vg"); b.textContent = p.viagem?.numero || "abrir viagem"; b.dataset.vg = p.viagem_id;
  if(!chR || _cmpFreteRateioDe === p.id) return;
  _cmpFreteRateioDe = p.id;
  const { data, error } = await sb.from("vw_viagem_obras").select("obra_id,fracao").eq("viagem_id", p.viagem_id);
  if(_cmpAtual?.id !== p.id) return;
  if(error || !(data || []).length){ chR.style.display = "none"; return; }
  $("cmp-chip-frete-rateio-txt").textContent = data.map(r => `${cmpObra(r.obra_id) || "obra"} ${Math.round(Number(r.fracao || 0) * 100)}%`).join(" · ");
  chR.style.display = "";
}
function cmpFreteVencDoPedido(p){
  const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(p?.condicao_pagamento || "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}
function abrirReceberFrete(){
  const p = _cmpAtual; if(!p?.viagem_id || !cmpPodeLancarNf()) return;
  $("cmp-frete-titulo").textContent = `Receber frete — pedido ${p.numero}${p.viagem?.numero ? " · " + p.viagem.numero : ""}`;
  $("cmp-frete-semcte").checked = false;
  ["cmp-frete-num", "cmp-frete-chave", "cmp-frete-emissao"].forEach(id => { $(id).value = ""; $(id).disabled = false; });
  $("cmp-frete-data").value = hojeISO();
  $("cmp-frete-venc").value = cmpFreteVencDoPedido(p);
  $("cmp-frete-total").textContent = "Total: " + brl(p.total);
  $("cmp-frete-modal").style.display = "";
  $("cmp-frete-num").focus();
}
function fecharReceberFrete(){ $("cmp-frete-modal").style.display = "none"; }
function cmpFreteSemCteTrocar(){
  const sem = $("cmp-frete-semcte").checked;
  ["cmp-frete-num", "cmp-frete-chave", "cmp-frete-emissao"].forEach(id => { if(sem) $(id).value = ""; $(id).disabled = sem; });
}
async function confirmarReceberFrete(){
  const p = _cmpAtual; if(!p?.viagem_id) return;
  const sem = $("cmp-frete-semcte").checked, num = $("cmp-frete-num").value.trim(), chave = $("cmp-frete-chave").value.replace(/\D/g, "");
  const venc = $("cmp-frete-venc").value;
  if(!sem && !num){ aviso("app-aviso", "Informe o número do CT-e ou marque \"Sem CT-e\".", "erro"); $("cmp-frete-num").focus(); return; }
  if(chave && chave.length !== 44){ aviso("app-aviso", `A chave do CT-e tem 44 dígitos (foram ${chave.length}).`, "erro"); $("cmp-frete-chave").focus(); return; }
  if(!venc){ aviso("app-aviso", "Informe o vencimento: sem ele não nasce o título a pagar.", "erro"); $("cmp-frete-venc").focus(); return; }
  const dados = { sem_cte: sem, vencimento: venc, data_recebimento: $("cmp-frete-data").value || hojeISO() };
  if(!sem){ dados.cte_numero = num; if(chave) dados.cte_chave = chave; if($("cmp-frete-emissao").value) dados.cte_emissao = $("cmp-frete-emissao").value; }
  const { data, error } = await sb.rpc("pedido_frete_receber", { p_pedido_id: p.id, p_dados: dados });
  if(error){ aviso("app-aviso", "Frete não recebido: " + error.message, "erro"); return; }
  const n = Number(data?.titulos || 0);
  aviso("app-aviso", `Frete recebido${sem ? " (Sem CT-e)" : " com o CT-e " + num}: ${n} título${n === 1 ? "" : "s"} a pagar gerado${n === 1 ? "" : "s"}.`, "ok");
  fecharReceberFrete();
  await cmpFetchPedidos();
  await abrirPedido(p.id);
}


function cmpLerXmlNfe(text){
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if(doc.getElementsByTagName("parsererror").length) throw new Error("O arquivo não é um XML válido.");
  const first = (el, tag) => el ? el.getElementsByTagNameNS("*", tag)[0] : null;
  const g = (el, tag) => { const n = first(el, tag); return n ? n.textContent.trim() : ""; };
  const inf = first(doc, "infNFe");
  if(!inf) throw new Error("Não é um XML de NF-e (infNFe não encontrado). Eventos e cancelamentos não servem aqui.");
  const ide = first(inf, "ide"), emit = first(inf, "emit"), dest = first(inf, "dest"), tot = first(inf, "ICMSTot"), ender = first(emit, "enderEmit");
  const chave = (inf.getAttribute("Id") || "").replace(/^NFe/i, "") || g(doc, "chNFe");
  const itens = [...inf.getElementsByTagNameNS("*", "det")].map(d => { const p = first(d, "prod"), imp = first(d, "imposto"); return {
    nItem: d.getAttribute("nItem"), cProd: g(p, "cProd"), cEAN: g(p, "cEAN") || g(p, "cEANTrib"), xProd: g(p, "xProd"), ncm: g(p, "NCM"), cfop: g(p, "CFOP"),
    uCom: g(p, "uCom"), qCom: Number(g(p, "qCom") || 0), vUnCom: Number(g(p, "vUnCom") || 0), vProd: Number(g(p, "vProd") || 0),
    pIPI: Number(g(first(imp, "IPI"), "pIPI") || 0), pICMS: Number(g(first(imp, "ICMS"), "pICMS") || 0) }; });
  const duplicatas = [...inf.getElementsByTagNameNS("*", "dup")].map(d => ({ n: g(d, "nDup"), vencimento: g(d, "dVenc"), valor: Number(g(d, "vDup") || 0) })).filter(d => d.vencimento && d.valor > 0);
  return {
    chave, numero: g(ide, "nNF"), serie: g(ide, "serie"), emissao: (g(ide, "dhEmi") || g(ide, "dEmi")).slice(0, 10), natureza: g(ide, "natOp"),
    emit: { cnpj: (g(emit, "CNPJ") || g(emit, "CPF")).replace(/\D/g, ""), nome: g(emit, "xNome"), fantasia: g(emit, "xFant"), ie: g(emit, "IE"), fone: g(ender, "fone"), cidade: g(ender, "xMun"), uf: g(ender, "UF"), cep: g(ender, "CEP"), logradouro: g(ender, "xLgr"), numero: g(ender, "nro"), bairro: g(ender, "xBairro") },
    dest_cnpj: (g(dest, "CNPJ") || g(dest, "CPF")).replace(/\D/g, ""),
    totais: { vNF: Number(g(tot, "vNF") || 0), vProd: Number(g(tot, "vProd") || 0), vFrete: Number(g(tot, "vFrete") || 0), vDesc: Number(g(tot, "vDesc") || 0), vIPI: Number(g(tot, "vIPI") || 0), vST: Number(g(tot, "vST") || 0), vOutro: Number(g(tot, "vOutro") || 0) },
    itens, duplicatas
  };
}
function cmpPedidoPendentes(){
  if(!_cmpRec?.pedido) return [];
  if(!_cmpRec._pend) _cmpRec._pend = _cmpItens.filter(it => Number(it.quantidade || 0) - Number(it.quantidade_recebida || 0) > 0).map(it => ({ ...it, _usado: _cmpRec.itens.some(x => x.pedido_item_id === it.id) }));
  return _cmpRec._pend;
}
function cmpTokens(s){ return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(w => w.length > 2); }

function cmpLigarItemAoPedido(it, pend){
  if(!pend || !pend.length || it.pedido_item_id) return false;
  let p = it.produto_id ? pend.find(x => !x._usado && x.produto_id === it.produto_id) : null;
  if(!p){
    const tk = cmpTokens(it.descricao); if(tk.length){
      let melhor = null, score = 0;
      pend.filter(x => !x._usado && !x.produto_id).forEach(x => { const t2 = cmpTokens(x.descricao); const inter = tk.filter(w => t2.includes(w)).length; if(inter >= Math.min(2, t2.length) && inter > score){ score = inter; melhor = x; } });
      p = melhor;
    }
  }
  if(!p) return false;
  it.pedido_item_id = p.id; it.pendente = Number(p.quantidade || 0) - Number(p.quantidade_recebida || 0);
  it.destino = p.destino || it.destino; it.obra_id = p.obra_id || null; it.equipamento_id = p.equipamento_id || null;
  it.centro_custo_id = p.centro_custo_id || null; it.destino_acessorio_id = p.destino_acessorio_id || null;
  if(p.categoria_custo) it.categoria_custo = p.categoria_custo;
  if(!Number(it.ipi_percentual)) it.ipi_percentual = Number(p.ipi_percentual || 0);
  if(!Number(it.icms_percentual)) it.icms_percentual = Number(p.icms_percentual || 0);
  if(!it.produto_id && p.produto_id){ it.produto_id = p.produto_id; it.produto_txt = p.descricao; it.casamento = "pedido"; }
  if(!it.casamento) it.casamento = "pedido";
  p._usado = true;
  return true;
}
async function cmpImportarXml(file){
  if(!_cmpRec || !file) return;
  const info = $("cmp-rec-xml-info");
  let texto, nf;
  try { texto = await file.text(); nf = cmpLerXmlNfe(texto); } catch(e){ aviso("app-aviso", e.message || String(e), "erro"); return; }
  info.textContent = "Lendo a nota…";
  _cmpRec.xml = { texto, chave: nf.chave, nome: file.name }; _cmpRec._pend = null;

  $("cmp-rec-nf").value = nf.numero; $("cmp-rec-serie").value = nf.serie || "1"; $("cmp-rec-chave").value = nf.chave; $("cmp-rec-emissao").value = nf.emissao;
  cmpRecCompSync();
  $("cmp-rec-frete").value = nf.totais.vFrete || ""; $("cmp-rec-total").value = nf.totais.vNF || "";

  const despXml = _cmpS72a && !$("cmp-rec-icms-st-campo")?.hidden ? (nf.totais.vST || 0) + (nf.totais.vOutro || 0) : 0;
  if(_cmpS72a && !$("cmp-rec-icms-st-campo")?.hidden){ $("cmp-rec-icms-st").value = nf.totais.vST || ""; $("cmp-rec-outras").value = nf.totais.vOutro || ""; }
  if(nf.duplicatas.length){ _cmpRec.duplicatas = nf.duplicatas; $("cmp-rec-venc").value = nf.duplicatas[0].vencimento; $("cmp-rec-parc").value = nf.duplicatas.length; }
  else { _cmpRec.duplicatas = null; }

  const forn = _cmpForns.find(f => (f.cpf_cnpj || "").replace(/\D/g, "") === nf.emit.cnpj);
  const avisos = [];
  if(forn){
    if(_cmpRec.pedido && _cmpRec.pedido.fornecedor_id && _cmpRec.pedido.fornecedor_id !== forn.id) avisos.push(`⚠ a nota é de <strong>${esc(forn.razao_social)}</strong>, mas o pedido é de ${esc(cmpForn(_cmpRec.pedido.fornecedor_id))}`);
    if(!_cmpRec.pedido){ $("cmp-rec-forn").value = forn.id; cmpFornAtualizar("cmp-rec-forn"); cmpRecPreencherContratos(); }
  }

  if(nf.chave){ const { data: dupNf } = await sb.from("recebimentos").select("id,status").eq("nf_chave", nf.chave).neq("status", "cancelado").limit(1); if(dupNf?.length) avisos.push(`⚠ <strong>esta chave de acesso já tem um recebimento registrado</strong>. Confira antes de confirmar de novo`); }

  if(_cmpRec.modo === "lancar_nf"){
    if(!forn) avisos.push(`⚠ emitente ${esc(nf.emit.nome)} (${esc(nf.emit.cnpj)}) não está no cadastro de fornecedores`);
    const recebido = (_cmpRec.itens || []).reduce((s, it) => s + Number(it.quantidade_nf || 0) * Number(it.valor_unitario_nf || 0), 0);
    const difR = nf.totais.vNF - recebido - (nf.totais.vFrete || 0) - despXml;
    info.innerHTML = `✔ NF <strong>${esc(nf.numero)}</strong> de <strong>${esc(nf.emit.nome)}</strong> · total ${brl(nf.totais.vNF)}`
      + (nf.duplicatas.length ? ` · ${nf.duplicatas.length} duplicata(s)` : " · sem duplicatas no XML: informe o vencimento")
      + (Math.abs(difR) >= 0.05 ? ` · <strong>o total da NF difere do material recebido + frete em ${brl(difR)}</strong> (IPI/ST/desconto ou quantidade diferente: confira antes de lançar)` : "")
      + (avisos.length ? "<br>" + avisos.join("<br>") : "");
    cmpRecSoma();
    return;
  }


  const codSel = "codigo_fornecedor,produto:produtos(id,codigo,nome,unidade,custo_ultimo,categoria_custo,ativo)";
  const [cod0, ean] = await Promise.all([
    forn ? sb.from("produto_fornecedor_codigos").select(codSel + ",fator_conversao,unidade_fornecedor").eq("fornecedor_id", forn.id) : Promise.resolve({ data: [] }),
    (() => { const eans = nf.itens.map(i => i.cEAN).filter(e => e && !/sem\s*gtin/i.test(e)); return eans.length ? sb.from("produtos").select("id,codigo,nome,unidade,custo_ultimo,categoria_custo,codigo_barras").eq("ativo", true).in("codigo_barras", eans) : Promise.resolve({ data: [] }); })()
  ]);
  const cod = cod0.error && forn ? await sb.from("produto_fornecedor_codigos").select(codSel).eq("fornecedor_id", forn.id) : cod0;
  const mapCod = {}, mapFator = {};
  (cod.data || []).forEach(c => { if(c.produto && c.produto.ativo !== false){ mapCod[c.codigo_fornecedor] = c.produto; mapFator[c.codigo_fornecedor] = { fator: Number(c.fator_conversao || 0), un: c.unidade_fornecedor || null }; } });
  const mapEan = {}; (ean.data || []).forEach(p => mapEan[p.codigo_barras] = p);
  const destPadrao = cmpDestinoDoValor(_cmpRec.pedido ? cmpDestinoPadraoDe(_cmpRec.pedido) : _cmpRec.os ? "eq:" + _cmpRec.os.equipamento_id : "estoque");
  _cmpRec._xmlMap = { cod: mapCod, ean: mapEan, fator: mapFator, destPadrao };
  const somaItens = nf.itens.reduce((s, d) => s + d.qCom * d.vUnCom, 0);
  const dif = nf.totais.vNF - somaItens - (nf.totais.vFrete || 0) - despXml;
  let resumo;
  if(_cmpRec.pedido){




    _cmpRec.itens = _cmpRec.itens.filter(x => !x._doXml);
    const linhas = _cmpRec.itens.filter(x => x.pedido_item_id);
    linhas.forEach(cmpRiLimparXml);
    const sobras = [];
    nf.itens.forEach(d => {
      const eanOk = d.cEAN && !/sem\s*gtin/i.test(d.cEAN) ? d.cEAN : null;
      const pc = mapCod[d.cProd] || null, pe = eanOk ? mapEan[eanOk] || null : null;
      const livres = linhas.filter(x => x.quantidade_xml == null);
      let row = null, cas = null;
      if(pc){ row = livres.find(x => x.produto_id === pc.id) || null; if(row) cas = "codigo"; }
      if(!row && pe){ row = livres.find(x => x.produto_id === pe.id) || null; if(row) cas = "ean"; }
      if(!row){
        const tk = cmpTokens(d.xProd); let score = 0;
        if(tk.length) livres.forEach(x => { const t2 = cmpTokens(x.descricao); const inter = tk.filter(w => t2.includes(w)).length; if(inter >= Math.min(2, t2.length) && inter > score){ score = inter; row = x; } });
        if(row) cas = "pedido";
      }
      if(row) cmpRiAplicarXml(row, d, cas);
      else sobras.push(d);
    });
    linhas.forEach(x => { if(x.quantidade_xml == null){ x.quantidade_nf = 0; x._naoVeio = true; } });
    _cmpRec.sobras = sobras;
    const assoc = linhas.filter(x => x.quantidade_xml != null).length, naoVieram = linhas.filter(x => x._naoVeio).length;
    const semFator = linhas.filter(x => cmpRiPedeFator(x) && !(Number(x.fator_conversao) > 0)).length;
    resumo = `${assoc} de ${nf.itens.length} linha(s) associada(s) aos itens do pedido`
      + (sobras.length ? `, <strong>${sobras.length} sem item do pedido</strong> (quadro abaixo da tabela)` : "")
      + (semFator ? ` · <strong>${semFator} pede(m) o fator de conversão</strong> (unidade da NF diferente da do item)` : "")
      + (naoVieram ? ` · ${naoVieram} item(ns) do pedido não vieram nesta nota (ficam pendentes)` : "");
  } else {
    _cmpRec.sobras = [];
    _cmpRec.itens = nf.itens.map(d => cmpRiLinhaLivreDoXml(d));
    const casados = _cmpRec.itens.filter(i => i.produto_id).length, semProd = _cmpRec.itens.length - casados;
    resumo = `${esc(nf.itens.length)} item(ns): ${esc(casados)} casado(s) com o catálogo${semProd ? `, <strong>${esc(semProd)} para casar</strong> (ou cadastrar com "+ Cadastrar produto / serviço")` : ""}`;
  }
  info.innerHTML = `✔ NF <strong>${esc(nf.numero)}</strong> de <strong>${esc(nf.emit.nome)}</strong> (${esc(nf.emit.cnpj)}) · ${  resumo}`
    + (nf.duplicatas.length ? ` · ${nf.duplicatas.length} duplicata(s)` : " · sem duplicatas no XML: informe o vencimento")
    + (Math.abs(dif) >= 0.05 ? ` · total da NF ${brl(nf.totais.vNF)} difere dos itens + frete em ${brl(dif)} (IPI/ST/desconto)` : "")
    + (!forn ? (cmpPodeOperar() ? `<br>⚠ Emitente não está no cadastro de fornecedores. <button type="button" class="btn-sec btn-sm" id="btn-cmp-rec-criar-forn">Cadastrar a partir da NF</button>`
                                 : `<br>⚠ Emitente não está no cadastro de fornecedores: peça ao Julio ou ao comprador o cadastro antes de receber.`) : "")
    + (avisos.length ? "<br>" + avisos.join("<br>") : "");
  $("btn-cmp-rec-criar-forn")?.addEventListener("click", () => comBotaoTravado("btn-cmp-rec-criar-forn", () => cmpCriarFornecedorDaNf(nf.emit)));
  renderItensRecebimento();
}
async function cmpCriarFornecedorDaNf(e){

  const doc = String(e.cnpj || "").replace(/\D/g, "");
  const reg = { razao_social: e.nome || "Fornecedor da NF", nome_fantasia: e.fantasia || null, cpf_cnpj: doc || null, inscricao_estadual: e.ie || null, telefone: e.fone || null,
    cidade: e.cidade || null, uf: e.uf ? e.uf.toLowerCase() : null, cep: e.cep || null, logradouro: e.logradouro || null, numero: e.numero || null, bairro: e.bairro || null,
    tipo_pessoa: doc.length === 11 ? "fisica" : "juridica", observacoes: "Cadastrado a partir do XML da NF-e em " + dataBR(hojeISO()) };
  const { data, error } = await sb.from("fornecedores").insert(reg).select("id,razao_social,nome_fantasia,cpf_cnpj,email,telefone,cidade,uf,condicao_pagamento_padrao,prazo_entrega_dias").single();
  if(error){ aviso("app-aviso", "Não foi possível cadastrar o fornecedor: " + error.message, "erro"); return; }
  _cmpForns.push(data); _cmpFornMap[data.id] = data; _cmpForns.sort((a, b) => a.razao_social.localeCompare(b.razao_social));
  cmpPreencherSelectsFixos();
  if(!_cmpRec?.pedido){ $("cmp-rec-forn").value = data.id; cmpFornAtualizar("cmp-rec-forn"); }
  if(typeof mapaFornecedores === "object" && mapaFornecedores) mapaFornecedores[data.id] = data.razao_social;
  $("btn-cmp-rec-criar-forn")?.closest("span, div")?.querySelector("#btn-cmp-rec-criar-forn")?.remove();
  aviso("app-aviso", `Fornecedor ${data.razao_social} cadastrado.`, "ok");
}


async function abrirCustoAvulso(pre, depois){
  if(!cmpPodeOperar()){ aviso("app-aviso", "Seu perfil não lança custos.", "erro"); return; }
  _cmpAvPre = depois || null;
  await cmpCarregarBase(false);
  $("cmp-av-data").value = hojeISO(); $("cmp-av-cat").value = pre?.categoria || "outro"; $("cmp-av-valor").value = "";
  $("cmp-av-equip").value = pre?.equipamento_id || ""; $("cmp-av-obra").value = pre?.obra_id || ""; if($("cmp-av-centro")) $("cmp-av-centro").value = pre?.centro_custo_id || ""; $("cmp-av-forn").value = ""; cmpFornAtualizar("cmp-av-forn"); if($("cmp-av-jogo")) $("cmp-av-jogo").value = pre?.acessorio_jogo || "";
  $("cmp-av-desc").value = ""; $("cmp-av-doc").value = ""; if($("cmp-av-venc")) $("cmp-av-venc").value = "";
  $("cmp-av-modal").style.display = "flex";
  setTimeout(() => { if(pre?.equipamento_id && $("cmp-av-equip")) $("cmp-av-equip").value = pre.equipamento_id; if(pre?.obra_id && $("cmp-av-obra")) $("cmp-av-obra").value = pre.obra_id; if(pre?.centro_custo_id && $("cmp-av-centro")) $("cmp-av-centro").value = pre.centro_custo_id; }, 300);
}
function fecharCustoAvulso(){ $("cmp-av-modal").style.display = "none"; }
async function salvarCustoAvulso(){
  const reg = { data: $("cmp-av-data").value || hojeISO(), categoria: $("cmp-av-cat").value, valor: Number($("cmp-av-valor").value), equipamento_id: $("cmp-av-equip").value || null, obra_id: $("cmp-av-obra").value || null,
    centro_custo_id: $("cmp-av-centro")?.value || null,
    fornecedor_id: $("cmp-av-forn").value || null, acessorio_jogo: ($("cmp-av-jogo")?.value || "").trim().toUpperCase() || null, descricao: $("cmp-av-desc").value.trim(), documento: $("cmp-av-doc").value.trim() || null,
    vencimento: $("cmp-av-venc")?.value || null };
  if(!(reg.valor >= 0) || $("cmp-av-valor").value === ""){ aviso("app-aviso", "Informe o valor.", "erro"); return; }
  if(!reg.descricao){ aviso("app-aviso", "Informe a descrição.", "erro"); return; }
  if(!reg.equipamento_id && !reg.obra_id && !reg.acessorio_jogo && !reg.centro_custo_id){ aviso("app-aviso", "Informe a TAG, a obra, o setor / obra interna ou o jogo de acessórios.", "erro"); return; }
  const { error } = await sb.from("custos_avulsos").insert(reg);
  if(error){ aviso("app-aviso", "Não foi possível lançar: " + error.message, "erro"); return; }
  aviso("app-aviso", reg.vencimento ? "Custo lançado e título a pagar gerado." : "Custo lançado (sem vencimento: não gera título a pagar).", "ok");
  fecharCustoAvulso();
  if(_cmpAvPre) _cmpAvPre();
}








let _custosMesModo = "competencia";
async function custosRender(containerId, filtro, cbTotal){
  const c = $(containerId); if(!c) return;



  const abaBtn = c.closest(".odoo-body")?.previousElementSibling?.querySelector?.('button[data-tab="custos"]');
  const leAuditor = typeof ehSomenteLeitura === "function" && ehSomenteLeitura();
  if(!cmpPodeOperar() && !leAuditor){ if(abaBtn) abaBtn.style.display = "none"; c.innerHTML = `<p class="vazio">Seu perfil não vê custos.</p>`; return; }
  if(abaBtn) abaBtn.style.display = "";
  c.innerHTML = `<p class="vazio">Carregando custos…</p>`;
  const aplicar = q => {
    if(filtro.equipamento_id) q = q.eq("equipamento_id", filtro.equipamento_id);
    if(filtro.obra_id) q = q.eq("obra_id", filtro.obra_id);
    if(filtro.centro_custo_id) q = q.eq("centro_custo_id", filtro.centro_custo_id);
    return q;
  };
  const verCaixa = typeof podeVerContasPagar === "function" && podeVerContasPagar();


  const verPerna = !!filtro.obra_id && typeof podeVerValorObra === "function" && podeVerValorObra();
  const [rCus, rComp, rCx, rPerna] = await Promise.all([


    lerTudo(() => aplicar(sb.from("vw_custos").select("*")), ["categoria", "data", "origem", "origem_id", "valor"]),
    lerTudo(() => aplicar(sb.from("vw_custos_comprometido").select("pedido_id,pedido_numero,valor")), ["pedido_item_id", "equipamento_id"]),
    verCaixa ? lerTudo(() => aplicar(sb.from("vw_custos_caixa_previsto").select("mes_vencimento,valor")), ["titulo_id", "recebimento_item_id", "equipamento_id"])
             : Promise.resolve({ data: [], error: { pulado: true } }),
    verPerna ? sb.from("vw_mobilizacao_resultado").select("perna,viagem_ids").eq("obra_id", filtro.obra_id) : Promise.resolve({ data: [] })
  ]);
  const pernaDaViagem = {};
  if(!rPerna.error) (rPerna.data || []).forEach(r => (r.viagem_ids || []).forEach(id => { pernaDaViagem[id] = r.perna; }));
  const PERNA_LBL = { ida: "ida", volta: "volta" };
  const { data, error } = rCus;
  if(error){ c.innerHTML = `<p class="vazio">Erro ao carregar custos: ${esc(error.message)}</p>`; return; }
  const linhas = (data || []).sort((a, b) => String(b.data || "").localeCompare(String(a.data || "")));
  const comp = rComp.error ? null : (rComp.data || []);
  const caixa = rCx.error ? null : (rCx.data || []);
  const total = linhas.reduce((s, l) => s + Number(l.valor || 0), 0);

  const moRestrita = linhas.some(l => l.valor == null);
  if(cbTotal) cbTotal(total);
  const pode = cmpPodeOperar() && !leAuditor;
  const mesBR = m => m ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : "";
  const porCat = {}; linhas.forEach(l => porCat[l.categoria] = (porCat[l.categoria] || 0) + Number(l.valor || 0));
  const porPerna = {}; linhas.filter(l => l.origem === "deslocamento").forEach(l => { const p = pernaDaViagem[l.origem_id] || "sem"; porPerna[p] = (porPerna[p] || 0) + Number(l.valor || 0); });
  const blocoPerna = verPerna && (porPerna.ida || porPerna.volta)
    ? `<div><div class="mov-ace-sug-grupo-t" title="Custo de deslocamento das viagens ligadas a uma mobilização, pela perna">Deslocamento por perna</div>${[["ida", "Ida (mobilização)"], ["volta", "Volta (desmobilização)"], ["sem", "Sem mobilização"]].filter(([k]) => porPerna[k]).map(([k, rot]) => `<div class="custos-linha"><span>${esc(rot)}</span><strong>${brl(porPerna[k])}</strong></div>`).join("")}</div>`
    : "";
  const temComp = linhas.some(l => l.competencia !== undefined);
  const blocoMes = () => {
    const porComp = temComp && _custosMesModo === "competencia";
    const porMes = {};
    linhas.forEach(l => { const m = String((porComp ? l.competencia || l.data : l.data) || "").slice(0, 7); porMes[m] = (porMes[m] || 0) + Number(l.valor || 0); });
    const meses = Object.keys(porMes).sort().reverse().slice(0, 12);
    const toggle = temComp ? `<div class="serv-views" role="group" aria-label="Agrupar por mês" style="flex-wrap:wrap;margin:2px 0 6px;">${[["competencia", "Competência"], ["data", "Data do lançamento"]].map(([v, rot]) =>
      `<button type="button" class="serv-view-btn${_custosMesModo === v ? " ativo" : ""}" data-custos-mes="${esc(v)}" aria-pressed="${_custosMesModo === v}">${esc(rot)}</button>`).join("")}</div>` : "";
    return `<div class="mov-ace-sug-grupo-t">Por mês</div>${toggle}${meses.map(m => `<div class="custos-linha"><span>${esc(mesBR(m))}</span><strong>${brl(porMes[m])}</strong></div>`).join("")}`;
  };
  let blocoComp = "";
  if(comp){
    const porPed = {}; comp.forEach(x => { const k = x.pedido_numero || "—"; porPed[k] = (porPed[k] || 0) + Number(x.valor || 0); });
    const peds = Object.entries(porPed).sort((a, b) => b[1] - a[1]);
    const totComp = comp.reduce((s, x) => s + Number(x.valor || 0), 0);
    blocoComp = `<div><div class="mov-ace-sug-grupo-t">Comprometido</div><div class="meta">Contratado, ainda não recebido</div>
      ${peds.length ? peds.slice(0, 8).map(([k, v]) => `<div class="custos-linha"><span>${esc(k)}</span><strong>${brl(v)}</strong></div>`).join("")
        + (peds.length > 8 ? `<div class="meta">e mais ${peds.length - 8} pedido(s)</div>` : "")
        + `<div class="custos-linha"><span>Total comprometido</span><strong>${brl(totComp)}</strong></div>`
        : `<div class="meta">Nenhum pedido aprovado esperando entrega.</div>`}</div>`;
  }
  let blocoCaixa = "";
  if(caixa){
    const porVenc = {}; caixa.forEach(x => { const m = String(x.mes_vencimento || "").slice(0, 7); porVenc[m] = (porVenc[m] || 0) + Number(x.valor || 0); });
    const mesesV = Object.keys(porVenc).sort().reverse().slice(0, 12);
    blocoCaixa = `<div><div class="mov-ace-sug-grupo-t">Caixa previsto</div><div class="meta">Por vencimento dos títulos de NF</div>
      ${mesesV.length ? mesesV.map(m => `<div class="custos-linha"><span>${esc(mesBR(m))} <span class="meta">previsto</span></span><strong>${brl(porVenc[m])}</strong></div>`).join("")
        : `<div class="meta">Nenhum título de NF com vencimento.</div>`}</div>`;
  }
  const nomeForn = id => (typeof _cmpFornMap === "object" && _cmpFornMap[id]?.razao_social) || (typeof mapaFornecedores === "object" && mapaFornecedores && mapaFornecedores[id]) || "";
  const nomeObra = id => cmpObra(id) || "";
  const nomeEq = id => cmpEq(id) || (typeof aceEqTag === "function" ? aceEqTag(id) : "");
  const temResumo = linhas.length || (comp && comp.length) || (caixa && caixa.length);
  c.innerHTML = `
    <div class="lista-topo compacta"><h3>Custos <span class="meta">${linhas.length} lançamento(s)</span></h3>
      <strong style="margin-left:auto;" data-val-sens>Total ${brl(total)}${moRestrita ? ` <span class="meta" title="Os lançamentos de mão de obra entram sem valor: o seu perfil não vê o custo da mão de obra">mão de obra restrita</span>` : ""}</strong>
      ${pode ? `<button type="button" class="btn-sec btn-sm" id="${esc(containerId)}-av">＋ Custo avulso</button>` : ""}
      ${linhas.length ? `<button type="button" class="btn-sec btn-sm" id="${esc(containerId)}-xls">Excel</button>` : ""}
    </div>
    ${temResumo ? `<div class="custos-resumo">
      ${  blocoComp}
      ${linhas.length ? `<div><div class="mov-ace-sug-grupo-t">Por categoria</div>${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="custos-linha"><span>${esc(CMP_CAT_LBL[k] || k)}</span><strong>${brl(v)}</strong></div>`).join("")}</div>
      <div id="${esc(containerId)}-mes">${  blocoMes()}</div>` : ""}
      ${  blocoCaixa}
      ${  blocoPerna}
    </div>` : ""}
    ${linhas.length ? `<div class="tabela-rola"><table><thead><tr><th>Data</th><th>Origem</th><th>Categoria</th><th>Descrição</th><th>${filtro.equipamento_id ? "Obra" : filtro.centro_custo_id ? "Obra / TAG" : "TAG"}</th><th>Fornecedor</th><th>Doc.</th><th class="num">Valor</th></tr></thead>
      <tbody>${linhas.slice(0, 500).map(l => `<tr><td>${dataBR(l.data)}</td><td><span class="tag ${l.origem === "avulso" ? "ambar" : l.origem === "compra" ? "azul" : l.origem === "contrato" ? "verde" : l.origem === "combustivel" ? "ambar" : "cinza"}">${esc(CMP_ORIGEM_LBL[l.origem] || l.origem)}${l.origem === "deslocamento" && pernaDaViagem[l.origem_id] ? " · " + esc(PERNA_LBL[pernaDaViagem[l.origem_id]]) : ""}</span></td>
        <td>${esc(CMP_CAT_LBL[l.categoria] || l.categoria)}</td><td>${esc(semCodOdoo(l.descricao) || "")}</td>
        <td>${filtro.equipamento_id ? (l.obra_id ? linkObra(l.obra_id, nomeObra(l.obra_id) || "obra") : "—") : filtro.centro_custo_id ? (l.obra_id ? linkObra(l.obra_id, nomeObra(l.obra_id) || "obra") : esc(nomeEq(l.equipamento_id) || "—")) : esc(nomeEq(l.equipamento_id) || "—")}</td>
        <td>${esc(nomeForn(l.fornecedor_id) || "—")}</td><td class="meta">${esc(l.documento || "")}</td><td class="num">${l.valor == null ? `<span class="meta" title="Mão de obra restrita ao seu perfil">—</span>` : brl(l.valor)}</td></tr>`).join("")}</tbody></table></div>
    ${linhas.length > 500 ? `<p class="meta">Mostrando 500 de ${linhas.length}. Use o Excel para a lista completa.</p>` : ""}`
    : `<p class="vazio">Nenhum custo registrado${filtro.equipamento_id ? " para esta TAG" : filtro.centro_custo_id ? " para este centro" : " para esta obra"}. Os custos nascem do recebimento de compra direta, da saída de estoque, de deslocamentos, manutenções, reparos e lançamentos avulsos.</p>`}`;

  $(`${containerId}-mes`)?.addEventListener("click", e => {
    const b = e.target.closest("[data-custos-mes]"); if(!b) return;
    _custosMesModo = b.dataset.custosMes;
    $(`${containerId}-mes`).innerHTML = blocoMes();
  });
  $(`${containerId}-av`)?.addEventListener("click", () => abrirCustoAvulso({ equipamento_id: filtro.equipamento_id || "", obra_id: filtro.obra_id || "", centro_custo_id: filtro.centro_custo_id || "" }, () => custosRender(containerId, filtro, cbTotal)));
  $(`${containerId}-xls`)?.addEventListener("click", () => {
    const rows = linhas.map(l => ({ Data: dataBR(l.data), "Competência": mesBR(String(l.competencia || "").slice(0, 7)), Origem: CMP_ORIGEM_LBL[l.origem] || l.origem, Categoria: CMP_CAT_LBL[l.categoria] || l.categoria, Descrição: l.descricao || "", TAG: nomeEq(l.equipamento_id), Obra: nomeObra(l.obra_id), Fornecedor: nomeForn(l.fornecedor_id), Documento: l.documento || "", Quantidade: Number(l.quantidade || 0), Valor: Number(l.valor || 0) }));
    if(typeof XLSX === "undefined"){ aviso("app-aviso", "Biblioteca de planilha não carregada.", "erro"); return; }
    const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "CUSTOS"); XLSX.writeFile(wb, `custos_${hojeISO()}.xlsx`);
  });
}






async function cmpPdfPedido(semValores){
  const p = _cmpAtual; if(!p?.id) return;
  const f = _cmpFornMap[p.fornecedor_id] || (p.fornecedor?.razao_social ? { razao_social: p.fornecedor.razao_social } : {});
  const itens = _cmpItens;
  await cmpCaCarregar(itens.map(i => i.produto_id));
  const cotacao = p.status === "em_cotacao";
  semValores = semValores === true || cotacao;

  const totItens = cmpSomaItens(itens), totIpi = cmpSomaIpi(itens);
  const total = totItens + totIpi + Number(p.frete || 0) - Number(p.desconto || 0) + Number(p.icms_st || 0) + Number(p.outras_despesas || 0);
  const cel = (txt, extra) => `<td style="border:1px solid #ccd;padding:5px;${esc(extra || "")}">${  txt}</td>`;
  const th = (txt, extra) => `<th style="border:1px solid #ccd;padding:5px;${esc(extra || "")}">${esc(txt)}</th>`;
  const titulo = semValores ? (cotacao ? `SOLICITAÇÃO DE COTAÇÃO ${esc(p.numero)}` : `PEDIDO DE COMPRA ${esc(p.numero)} — sem valores`) : `PEDIDO DE COMPRA ${esc(p.numero)}`;
  const temForn = !!(f.razao_social);
  const blocoForn = temForn
    ? `<strong>Fornecedor</strong><br>${esc(f.razao_social || "")}<br>${f.cpf_cnpj ? "CNPJ/CPF: " + esc(f.cpf_cnpj) + "<br>" : ""}${esc([f.cidade, f.uf].filter(Boolean).join("/"))}<br>${esc(f.telefone || "")} ${esc(f.email || "")}`
    : `<strong>A quem interessar</strong><br>Pedido em cotação: fornecedor a definir`;

  const descItem = i => esc(semCodOdoo(i.descricao)) + (cmpCaTxt(i) ? ` <strong>— CA ${esc(cmpCaTxt(i))}</strong>` : "") + (cmpTemRateio(i) ? `<div style="font-size:10px;color:#444;">Rateio: ${esc(cmpRateioTxt(i))}</div>` : "")
    + (i.observacoes ? `<div style="font-size:10px;color:#444;">${esc(i.observacoes).replace(/\n/g, "<br>")}</div>` : "")
    + (cmpItemTemHorimetro(i) && i.horimetro !== null && i.horimetro !== undefined && i.horimetro !== "" ? `<div style="font-size:10px;color:#444;">Horímetro: ${esc(Number(i.horimetro).toLocaleString("pt-BR", { maximumFractionDigits: 1 }))} h</div>` : "");
  const linhaItem = (i, k) => semValores
    ? `<tr>${cel(k + 1)}${cel(descItem(i))}${cel(esc(i.unidade || "un"), "text-align:center;")}${cel(num(i.quantidade), "text-align:right;")}</tr>`
    : `<tr>${cel(k + 1)}${cel(descItem(i))}${cel(esc(i.unidade || "un"), "text-align:center;")}${cel(num(i.quantidade), "text-align:right;")}${cel(cmpBrl4(i.valor_unitario), "text-align:right;")}${cel(cmpPct(i.ipi_percentual) || "—", "text-align:right;")}${cel(cmpPct(i.icms_percentual) || "—", "text-align:right;")}${cel(brl(cmpItemTotal(i)), "text-align:right;")}</tr>`;
  const cabecalhoTabela = semValores
    ? `<tr style="background:#eef3fa;">${th("#", "text-align:left;")}${th("Descrição", "text-align:left;")}${th("Un")}${th("Qtd", "text-align:right;")}</tr>`
    : `<tr style="background:#eef3fa;">${th("#", "text-align:left;")}${th("Descrição", "text-align:left;")}${th("Un")}${th("Qtd", "text-align:right;")}${th("Unitário", "text-align:right;")}${th("% IPI", "text-align:right;")}${th("% ICMS", "text-align:right;")}${th("Total com IPI", "text-align:right;")}</tr>`;

  const linhaTot = (rot, val) => `<tr><td colspan="7" style="padding:4px;text-align:right;">${esc(rot)}</td><td style="padding:4px;text-align:right;">${esc(val)}</td></tr>`;
  const rodapeTabela = semValores ? "" : `<tfoot>${linhaTot("Itens", brl(totItens))}${totIpi ? linhaTot("IPI", brl(totIpi)) : ""}${Number(p.frete) ? linhaTot("Frete", brl(p.frete)) : ""}${Number(p.desconto) ? linhaTot("Desconto", "− " + brl(p.desconto)) : ""}${Number(p.icms_st) ? linhaTot("ICMS ST", brl(p.icms_st)) : ""}${Number(p.outras_despesas) ? linhaTot("Outras despesas", brl(p.outras_despesas)) : ""}
        <tr><td colspan="7" style="padding:6px;text-align:right;font-weight:700;">TOTAL</td><td style="padding:6px;text-align:right;font-weight:700;">${brl(total)}</td></tr></tfoot>`;
  const rodapeTexto = semValores
    ? `Favor informar preço unitário, IPI/ICMS, frete, prazo de entrega, condição de pagamento e validade da proposta, citando o número acima. Contato: ${esc(usuarioAtual?.nome || "")}.`
    : `Favor mencionar o número do pedido na nota fiscal. Entregas na base: seg–sex 7h–17h. ${p.aprovador ? "Aprovado por " + esc(p.aprovador.nome) + (p.aprovado_em ? " em " + dataBR(String(p.aprovado_em).slice(0, 10)) : "") + "." : ""}`;

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1B5FA8;padding-bottom:8px;">
      <div>${pdfCabecalhoHTML("", "Itabira/MG")}</div>
      <div style="text-align:right;"><div style="font-size:16px;font-weight:700;">${  titulo}</div><div>Data: ${dataBR(p.data_pedido)}</div>${p.previsao_entrega ? `<div>${semValores ? "Prazo desejado" : "Entrega prevista"}: ${dataBR(p.previsao_entrega)}</div>` : ""}</div>
    </div>
    <table style="width:100%;margin:10px 0;font-size:12px;"><tr>
      <td style="vertical-align:top;width:50%;">${blocoForn}</td>
      <td style="vertical-align:top;"><strong>Entrega</strong><br>${p.local_entrega === "obra" ? "Direto na obra: " + esc(cmpObra(p.obra_id)) : "Base CGL — Itabira/MG"}${p.equipamento_id ? "<br>Equipamento: TAG " + esc(cmpEq(p.equipamento_id)) : ""}<br><strong>${semValores ? "Condição de pagamento desejada" : "Condição de pagamento"}:</strong> ${esc(p.condicao_pagamento || "a combinar")}${p.documento_auxiliar && !cotacao ? `<br><strong>Documento auxiliar:</strong> ${esc(p.documento_auxiliar)}` : ""}</td>
    </tr></table>
    <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
      <thead>${cabecalhoTabela}</thead>
      <tbody>${itens.map(linhaItem).join("")}</tbody>
      ${rodapeTabela}
    </table>
    ${p.observacoes ? `<p style="margin-top:10px;"><strong>Observações:</strong> ${esc(p.observacoes).replace(/\n/g, "<br>")}</p>` : ""}
    <p style="margin-top:14px;font-size:11px;color:#444;">${rodapeTexto}</p>
    ${pdfRodapeHTML()}
  </div>`;
  const wrap = document.createElement("div"); wrap.innerHTML = html;
  const arquivo = semValores ? (cotacao ? `Cotacao_${p.numero}.pdf` : `Pedido_${p.numero}_sem_valores.pdf`) : `Pedido_${p.numero}.pdf`;
  if(typeof html2pdf === "undefined"){
    const w = window.open("", "_blank"); if(!w){ aviso("app-aviso", "Permita pop-ups para imprimir.", "erro"); return; }
    w.document.write(`<html><head><title>${esc(p.numero)}</title><style>@page { size: A4; margin: 14mm; }</style></head><body>${  html}</body></html>`); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); return;
  }
  try {
    await pdfGerar(wrap, { filename: arquivo, largura: 182, topo: 14 });
  } catch(e){ aviso("app-aviso", "Erro ao gerar o PDF: " + (e.message || e), "erro"); }
}


function ligarCompras(){
  if(!$("sec-compras")) return;
  cmpTagVendidaLigar();
  document.querySelector('nav button[data-secao="compras"]')?.addEventListener("click", () => carregarCompras(false));
  document.querySelectorAll("#cmp-views .serv-view-btn").forEach(b => b.addEventListener("click", () => { _cmpView = b.dataset.view; renderCompras(); }));
  document.querySelectorAll("#cmp-painel .ind[data-kpi]").forEach(el => el.addEventListener("click", () => {
    const k = el.dataset.kpi;
    if(k === "requisicoes"){ _cmpView = "requisicoes"; _reqFiltroSt = "pendente"; renderCompras(); return; }
    _cmpKpi = (_cmpKpi === k) ? "" : k; if(!["kanban","lista"].includes(_cmpView)) _cmpView = "kanban"; renderCompras();
  }));
  ["cmp-f-status","cmp-f-forn","cmp-f-emerg","cmp-f-obra","cmp-f-equip","cmp-f-mes","cmp-f-etapa"].forEach(id => $(id)?.addEventListener("change", renderCompras));
  $("cmp-f-periodo")?.addEventListener("change", async () => { $("cmp-conteudo").innerHTML = `<p class="vazio">Carregando compras…</p>`; await cmpFetchPedidos(); });
  $("cmp-busca")?.addEventListener("input", debounce(cmpBuscar, 250));
  $("btn-cmp-atualizar")?.addEventListener("click", () => carregarCompras(true));
  $("btn-cmp-novo")?.addEventListener("click", () => novoPedido());
  $("btn-cmp-receber-avulso")?.addEventListener("click", () => { _cmpItens = []; abrirRecebimento(null); });

  $("btn-cmp-compra-direta")?.addEventListener("click", abrirCompraDireta);
  $("cmp-f-meus")?.addEventListener("change", renderCompras);
  $("cmp-f-aprovar-eu")?.addEventListener("change", renderCompras);
  $("btn-cmp-srv-fechar")?.addEventListener("click", fecharReceberServico);

  $("btn-cmp-frete-fechar")?.addEventListener("click", fecharReceberFrete);
  $("cmp-frete-semcte")?.addEventListener("change", cmpFreteSemCteTrocar);
  $("btn-cmp-frete-confirmar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-frete-confirmar", confirmarReceberFrete));
  $("cmp-chip-frete-vg")?.addEventListener("click", e => {
    const vg = e.currentTarget.dataset.vg; if(!vg) return;
    if(irParaSecao("frota") && typeof abrirViagem === "function"){
      abrirViagem(vg, null).then(() => document.querySelector('#vg-notebook button[data-tab="custo"]')?.click());
    }
  });
  $("btn-cmp-srv-confirmar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-srv-confirmar", confirmarServico));
  $("cmp-resp-receb")?.addEventListener("change", async () => {
    if(!_cmpEditId || cmpEditavel()) return;
    const v = $("cmp-resp-receb").value || _cmpAtual?.solicitante_id || null;
    const { error } = await sb.from("pedidos_compra").update({ responsavel_recebimento_id: v }).eq("id", _cmpEditId);
    if(error){ aviso("app-aviso", "Não foi possível trocar o responsável: " + error.message, "erro"); return; }
    if(_cmpAtual) _cmpAtual.responsavel_recebimento_id = v;
    aviso("app-aviso", "Responsável pelo recebimento atualizado.", "ok");
    cmpAtualizarBotoes(); await cmpFetchPedidos();
  });
  _cmpOrdem.ligar("cmp-conteudo", renderCompras);
  $("cmp-conteudo")?.addEventListener("click", e => {
    if(e.target.closest("a.link-obra") || e.target.closest("button") || e.target.closest("input,label")) return;
    if(e.target.closest("tr[data-req]")) return;
    const el = e.target.closest("[data-id]"); if(el){ abrirPedido(el.dataset.id); return; }
    const tr = e.target.closest("tr[data-pedido]"); if(tr && tr.dataset.pedido){ const p = _cmpPedidos.find(x => x.numero === tr.dataset.pedido); if(p) abrirPedido(p.id); }
  });


  ["input", "change"].forEach(ev => $("cmp-ficha")?.addEventListener(ev, cmpRascAgendar));
  $("btn-cmp-voltar")?.addEventListener("click", mostrarPainelCompras);
  $("btn-cmp-salvar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-salvar", async () => { const id = await salvarPedido(false); if(id){ await cmpFetchPedidos(); await abrirPedido(id); } }));
  document.querySelectorAll("#cmp-ficha .cmp-acao").forEach(b => b.addEventListener("click", () => comBotaoTravado(b.id, () => cmpAcao(b.dataset.acao))));
  document.querySelectorAll("#cmp-notebook button").forEach(b => b.addEventListener("click", () => ativarTabPedido(b.dataset.tab)));

  $("cmp-itens")?.addEventListener("change", () => setTimeout(cmpRenderApropriacao, 0));
  document.querySelectorAll("#cmp-ficha .sb-btn[data-goto-tab]").forEach(b => b.addEventListener("click", () => ativarTabPedido(b.dataset.gotoTab)));
  $("btn-cmp-anx-enviar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-anx-enviar", cmpEnviarAnexosPedido));
  ["cmp-forn","cmp-local","cmp-obra","cmp-equip","cmp-prev"].forEach(id => $(id)?.addEventListener("change", cmpAtualizarChips));

  $("cmp-tipo")?.addEventListener("change", cmpTipoCabMudou);
  $("cmp-dest-custo")?.addEventListener("change", cmpDestCabMudou);
  $("cmp-local")?.addEventListener("change", () => { cmpCabVisibilidade(); cmpAtualizarChips(); });

  $("cmp-nf-inf")?.addEventListener("change", debounce(cmpSalvarNfInformada, 300));
  $("cmp-doc-aux")?.addEventListener("change", debounce(cmpDocAuxMudou, 300));
  $("cmp-forn")?.addEventListener("change", cmpDocAuxConferir);
  $("cmp-km")?.addEventListener("change", cmpSalvarKm);
  $("cmp-km-data")?.addEventListener("change", () => { if($("cmp-km")?.value === "") cmpKmAtualizar(true); else cmpSalvarKm(); });
  $("cmp-os")?.addEventListener("change", cmpSalvarOs);
  $("sb-cmp-os")?.addEventListener("click", e => {
    const os = e.currentTarget.dataset.os; if(!os) return;
    if(irParaSecao("manutencao") && typeof abrirManutencao === "function") abrirManutencao(os);
  });
  $("cmp-equip")?.addEventListener("change", cmpKmAtualizar);
  $("cmp-data")?.addEventListener("change", cmpPeriodoAvisoPedidoD);
  $("cmp-rec-data")?.addEventListener("change", cmpPeriodoAvisoRecD);
  $("cmp-ace-busca")?.addEventListener("input", debounce(cmpAceRenderBusca, 250));
  $("btn-cmp-ace-fechar")?.addEventListener("click", () => cmpAceFechar(null));
  $("cmp-ace-modal")?.addEventListener("click", e => { if(e.target.id === "cmp-ace-modal") cmpAceFechar(null); });
  ["cmp-frete","cmp-desc","cmp-icms-st","cmp-outras"].forEach(id => $(id)?.addEventListener("input", cmpAtualizarChips));
  $("cmp-forn")?.addEventListener("change", e => { e.target.dataset.limpo = e.target.value ? "" : "1"; });
  $("cmp-forn")?.addEventListener("change", () => { const f = _cmpFornMap[$("cmp-forn").value]; if(f?.condicao_pagamento_padrao && !$("cmp-cond").value) $("cmp-cond").value = f.condicao_pagamento_padrao;
    if(f?.prazo_entrega_dias && !$("cmp-prev").value){ const d = new Date(); d.setDate(d.getDate() + Number(f.prazo_entrega_dias)); $("cmp-prev").value = dataLocalISO(d); cmpAtualizarChips(); } });
  cmpLigarBusca("cmp-busca-prod", "cmp-res-prod", p => cmpProdutoEscolhido(p));
  $("cmp-busca-prod")?.addEventListener("input", e => { if(!e.target.value.trim() && _cmpLigarIdx !== null) cmpLigarModo(null); });

  $("btn-cmp-srv-novo")?.addEventListener("click", () => cmpAbrirProdutoRapido("servico"));
  $("btn-cmp-rec-prod-novo")?.addEventListener("click", () => cmpAbrirProdutoRapido("produto", "rec"));
  $("cmp-prod-tipo")?.addEventListener("change", () => { cmpProdTipoMudou(); cmpProdSugerir(); });
  $("cmp-prod-nome")?.addEventListener("input", debounce(cmpProdSugerir, 300));
  $("cmp-prod-codfab")?.addEventListener("input", debounce(cmpProdSugerir, 300));

  $("btn-cmp-rat-padrao")?.addEventListener("click", () => cmpAbrirRateio(null));
  $("cmp-equip")?.addEventListener("change", () => { if(_cmpRatPadrao.length && _cmpRatPadraoOnde.startsWith("eq:") && _cmpRatPadrao[0] !== $("cmp-equip").value){ _cmpRatPadrao = []; _cmpRatPadraoOnde = ""; cmpRatPadraoTxt(); } });
  $("btn-cmp-rat-fechar")?.addEventListener("click", cmpRatFechar);
  $("btn-cmp-rat-ok")?.addEventListener("click", cmpRatAplicar);
  $("btn-cmp-rat-igualar")?.addEventListener("click", cmpRatIgualar);
  $("btn-cmp-rat-limpar")?.addEventListener("click", cmpRatLimpar);
  $("cmp-rat-busca")?.addEventListener("input", debounce(cmpRatRender, 150));
  $("cmp-rat-modal")?.addEventListener("click", e => { if(e.target.id === "cmp-rat-modal") cmpRatFechar(); });

  $("btn-cmp-ratped")?.addEventListener("click", () => cmpRdAbrir("pedido"));
  $("btn-cmp-rd-add")?.addEventListener("click", () => { if(_cmpRd){ _cmpRd.linhas.push({ dv: "", tag: "", natureza_id: "", metodo: "", pct: 0, rs: 0 }); cmpRdRender(); } });
  $("btn-cmp-rd-igualar")?.addEventListener("click", cmpRdIgualar);
  $("btn-cmp-rd-resto")?.addEventListener("click", cmpRdResto);
  $("btn-cmp-rd-seguir")?.addEventListener("click", cmpRdSeguir);
  $("btn-cmp-rd-limpar")?.addEventListener("click", cmpRdLimpar);
  $("btn-cmp-rd-ok")?.addEventListener("click", cmpRdAplicar);
  $("btn-cmp-rd-fechar")?.addEventListener("click", cmpRdFechar);
  $("cmp-rd-modal")?.addEventListener("click", e => { if(e.target.id === "cmp-rd-modal") cmpRdFechar(); });
  ["cmp-forn", "cmp-rec-forn", "cmp-av-forn", "cmp-cot-forn", "cmp-corrforn-forn"].forEach(id => cmpCampoFornecedor(id));
  $("btn-cmp-corrforn-fechar")?.addEventListener("click", cmpCorrFornFechar);
  $("btn-cmp-corrforn-cancelar")?.addEventListener("click", cmpCorrFornFechar);
  $("btn-cmp-corrforn-ok")?.addEventListener("click", () => comBotaoTravado("btn-cmp-corrforn-ok", cmpCorrFornSalvar));
  $("cmp-corrforn-modal")?.addEventListener("click", e => { if(e.target.id === "cmp-corrforn-modal") cmpCorrFornFechar(); });

  $("btn-cmp-cot-salvar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-cot-salvar", cmpSalvarCotacao));
  $("btn-cmp-cot-cancelar")?.addEventListener("click", cmpFecharFormCotacao);
  $("btn-cmp-prod-novo")?.addEventListener("click", () => cmpAbrirProdutoRapido("produto"));
  $("btn-cmp-prod-fechar")?.addEventListener("click", cmpFecharProdutoRapido);
  $("btn-cmp-prod-salvar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-prod-salvar", cmpSalvarProdutoRapido));
  $("cmp-prod-cat")?.addEventListener("change", cmpProdTipoInfo);
  cmpCampoFornecedor("cmp-f-forn", "Fornecedor (nome ou CNPJ)…");


  $("btn-cmp-rec-fechar")?.addEventListener("click", fecharRecebimento);
  $("btn-cmp-rec-confirmar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-rec-confirmar", confirmarRecebimento));
  ["cmp-rec-frete", "cmp-rec-icms-st", "cmp-rec-outras"].forEach(id => $(id)?.addEventListener("input", cmpRecSoma));
  $("cmp-rec-forn")?.addEventListener("change", cmpRecPreencherContratos);
  $("btn-cmp-rec-xml")?.addEventListener("click", () => $("cmp-rec-xml").click());
  $("cmp-rec-xml")?.addEventListener("change", e => { const f = e.target.files && e.target.files[0]; if(f) cmpImportarXml(f); });
  const zona = $("cmp-rec-xml-zona");
  if(zona){
    ["dragenter","dragover"].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.add("arrastando"); }));
    ["dragleave","drop"].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.remove("arrastando"); }));
    zona.addEventListener("drop", e => { const f = e.dataTransfer?.files && e.dataTransfer.files[0]; if(f) cmpImportarXml(f); });
  }
  cmpLigarBusca("cmp-rec-busca", "cmp-rec-res", p => cmpRecAddItem(p));


  $("btn-cmp-av-fechar")?.addEventListener("click", fecharCustoAvulso);
  $("btn-cmp-av-salvar")?.addEventListener("click", () => comBotaoTravado("btn-cmp-av-salvar", salvarCustoAvulso));
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarCompras);
else ligarCompras();
