



let _ntc = null;
const NTC_DESPESAS = [["frete", "Frete (R$)"], ["icms_st", "ICMS ST (R$)"], ["outras_despesas", "Outras despesas (R$)"]];
const NTC_MOTIVO = { rascunho: "em rascunho", em_cotacao: "em cotação", aguardando_aprovacao: "aguardando aprovação", aprovado: "falta receber",
  enviado: "falta receber", parcialmente_recebido: "falta receber o resto", recebido: "NF já lançada" };



function ntcNum(v){
  let s = String(v ?? "").trim();
  if(!s) return null;
  if(s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
function ntcCent(v){ const n = ntcNum(v); return n === null ? null : Math.round(Number((n * 100).toFixed(4))); }

function ntcProp(a, b, c){ const x = BigInt(a) * BigInt(b), y = BigInt(c); return y === 0n ? 0 : Number((2n * x + y) / (2n * y)); }
function ntcValorItens(r){
  return (r.itens || []).reduce((s, i) => Number(i.quantidade_aceita) > 0
    ? s + ntcProp(Math.round(Number(i.valor_total || 0) * 1e6), 1000000 + Math.round(Number(i.ipi_percentual || 0) * 1e4), 10000000000) : s, 0);
}


function ntcDividir(recs, campos){
  const c = campos || {}, l = (recs || []).slice().sort((a, b) => a.id < b.id ? -1 : 1).map(r => ({ r, itens: ntcValorItens(r) }));
  const itens = l.reduce((s, x) => s + x.itens, 0), desp = {};
  NTC_DESPESAS.forEach(([k]) => { const v = ntcCent(c[k]); desp[k] = { nova: v, total: v === null ? l.reduce((s, x) => s + (ntcCent(x.r[k]) || 0), 0) : v }; });
  const base = itens + NTC_DESPESAS.reduce((s, [k]) => s + desp[k].total, 0), desconto = ntcCent(c.desconto) || 0;
  const soma = base - desconto, total = ntcCent(c.total_nf) || soma;
  const partes = {}; let ac = 0, acBase = 0;
  l.forEach(x => {
    const ant = ac; ac += x.itens;
    let b = x.itens;
    NTC_DESPESAS.forEach(([k]) => { const d = desp[k]; b += d.nova === null ? (ntcCent(x.r[k]) || 0) : ntcProp(d.nova, ac, itens) - ntcProp(d.nova, ant, itens); });
    const antB = acBase; acBase += b;
    partes[x.r.id] = total > 0 ? ntcProp(total, acBase, base) - ntcProp(total, antB, base) : 0;
  });
  return { itens, soma, total, dif: total - soma, partes, desp };
}
function ntcPedeJustificativa(d){ return Math.abs(d.dif) > 100; }
function ntcBrl(cent){ return brl((cent || 0) / 100); }


function ntcNfDoRec(r){ return String(r.nf_numero || "").trim() || String(r.pedido?.nf_informada || "").trim(); }
function ntcBate(nf, chave){ return !!chave && cmpDocAuxChave(nf) === chave; }
function ntcChave(){ return cmpDocAuxChave(_ntc?.campos.nf_numero); }
function ntcMarcado(r){ return _ntc.manual[r.id] ?? ntcBate(ntcNfDoRec(r), ntcChave()); }
function ntcMarcados(){ return _ntc.recs.filter(ntcMarcado); }

function ntcPedidosFora(){
  const k = ntcChave(), comRec = new Set(_ntc.recs.map(r => r.pedido_id));
  return _ntc.peds.filter(p => NTC_MOTIVO[p.status] && ntcBate(p.nf_informada, k) && !(p.status === "recebido" && comRec.has(p.id)))
    .map(p => ({ id: p.id, numero: p.numero, documento_auxiliar: p.documento_auxiliar, total: p.total, motivo: NTC_MOTIVO[p.status] }));
}
function ntcVisiveis(){
  const t = String(_ntc.busca || "").trim().toLowerCase(), k = cmpDocAuxChave(t), nf = ntcChave();
  return _ntc.recs.filter(r => !t || [r.pedido?.numero, r.pedido?.documento_auxiliar, ntcNfDoRec(r)].some(v => v && (String(v).toLowerCase().includes(t) || (k && cmpDocAuxChave(v).includes(k)))))
    .map(r => ({ r, bate: ntcBate(ntcNfDoRec(r), nf) ? 1 : 0 }))
    .sort((a, b) => b.bate - a.bate || String(b.r.data_recebimento).localeCompare(String(a.r.data_recebimento)) || (a.r.id < b.r.id ? -1 : 1)).map(x => x.r);
}


function ntcAbrir(){
  if(!cmpPodeLancarNf()) return;
  _ntc = { forn: "", campos: { parcelas: "1" }, recs: [], peds: [], manual: {}, busca: "", dups: null, xml: null, carregando: false, erro: "" };
  ntcRender();
}
async function ntcFechar(){
  if(_ntc && (_ntc.campos.nf_numero || Object.keys(_ntc.manual).length)
    && !await uiConfirmar({ titulo: "Sair sem lançar", texto: "O que foi digitado nesta nota se perde. Sair assim mesmo?", confirmar: "Sair" })) return;
  _ntc = null;
  renderCompras();
}
async function ntcCarregar(){
  const st = _ntc, forn = st?.forn;
  if(!st) return;
  st.erro = "";
  if(!forn){ st.recs = []; st.peds = []; st.carregando = false; ntcRenderLista(); return; }
  st.carregando = true; ntcRenderLista();
  const [rr, rp] = await Promise.all([
    lerTudo(() => sb.from("recebimentos")
      .select("id,pedido_id,tipo,data_recebimento,nf_numero,nf_serie,frete,icms_st,outras_despesas,itens:recebimento_itens(valor_total,ipi_percentual,quantidade_aceita,destino,obra_id,equipamento_id,centro_custo_id,destino_acessorio_id),pedido:pedidos_compra(numero,nf_informada,documento_auxiliar),titulos:titulos_pagar(id)")
      .eq("fornecedor_id", forn).eq("status", "confirmado").is("nota_compra_id", null).is("contrato_id", null).is("viagem_id", null).neq("tipo", "compra_direta")),
    lerTudo(() => sb.from("pedidos_compra").select("id,numero,status,nf_informada,documento_auxiliar,total").eq("fornecedor_id", forn).neq("status", "cancelado").not("nf_informada", "is", null))
  ]);
  if(_ntc !== st || st.forn !== forn) return;
  st.carregando = false;
  const erro = rr.error || rp.error;
  st.erro = erro ? cmpMsgErro(erro) : "";
  st.recs = erro ? [] : rr.data.filter(r => !(r.titulos || []).length);
  st.peds = erro ? [] : rp.data;
  const ids = new Set(st.recs.map(r => r.id));
  Object.keys(st.manual).forEach(id => { if(!ids.has(id)) delete st.manual[id]; });
  ntcRenderLista();
}


function ntcRender(){
  const cont = $("cmp-conteudo"); if(!cont || !_ntc) return;
  const c = _ntc.campos, campo = (id, rotulo, tipo, extra) => uiCampo({ id: "ntc-" + id, rotulo, tipo, valor: c[id] ?? "", ...extra });
  const opcoes = _cmpForns.map(f => [f.id, f.razao_social]);
  if($("cmp-contador")) $("cmp-contador").textContent = "";
  cont.innerHTML = `<div id="ntc-raiz" class="ntc">
    <div class="ntc-topo"><button type="button" class="ui-btn" id="btn-ntc-voltar">Voltar aos recebimentos</button><h3>Lançar NF de vários pedidos</h3></div>
    <div class="ntc-campos">
      <div class="ntc-larga">${uiCampo({ id: "ntc-forn", rotulo: "Fornecedor", tipo: "select", valor: _ntc.forn, opcoes, obrigatorio: true })}</div>
      ${  campo("nf_numero", "Número da NF", "text", { obrigatorio: true, placeholder: "ex.: 118823" })}
      ${  campo("nf_serie", "Série", "text")}
      ${  campo("nf_data_emissao", "Emissão", "date")}
      ${  campo("competencia", "Competência", "month", { ajuda: "Em branco, o mês da emissão." })}
      ${  campo("vencimento", "1º vencimento", "date", { obrigatorio: true })}
      ${  campo("parcelas", "Parcelas", "number")}
      <div class="ntc-larga">${  campo("nf_chave", "Chave de acesso", "text", { placeholder: "44 dígitos" })}</div>
      ${  NTC_DESPESAS.map(([k, r]) => campo(k, r, "number")).join("")}
      ${  campo("desconto", "Desconto (R$)", "number")}
      ${  campo("total_nf", "Total da NF (R$)", "number", { ajuda: "Em branco, a soma dos marcados." })}
    </div>
    <div class="ntc-xml"><button type="button" class="ui-btn" id="btn-ntc-xml">Importar XML da NF</button><input type="file" id="ntc-xml" accept=".xml,text/xml" hidden aria-label="XML da NF"><span class="meta" id="ntc-xml-info" role="status"></span></div>
    <div class="ntc-barra" id="ntc-barra"></div>
    <div id="ntc-lista"></div>
    <div id="ntc-fora"></div>
    <div class="ntc-rodape">
      <div class="ntc-somas" id="ntc-somas" role="status"></div>
      <div id="ntc-just-campo" class="ntc-just" hidden>${  campo("justificativa", "Justificativa da diferença", "text", { obrigatorio: true })}</div>
      <button type="button" class="ui-btn ui-btn-prim" id="btn-ntc-lancar">Lançar NF e gerar títulos</button>
    </div></div>`;
  delete _cmpFornCampos["ntc-forn"];
  cmpCampoFornecedor("ntc-forn");
  ["frete", "icms_st", "outras_despesas", "desconto", "total_nf"].forEach(k => { const el = $("ntc-" + k); el.step = "0.01"; el.min = "0"; });
  $("ntc-parcelas").min = "1"; $("ntc-parcelas").max = "60";
  $("ntc-forn").addEventListener("change", e => { _ntc.forn = e.target.value; _ntc.manual = {}; ntcCarregar(); });
  $("ntc-raiz").querySelector(".ntc-campos").addEventListener("input", ntcDigitou);
  $("ntc-justificativa").addEventListener("input", ntcDigitou);
  $("btn-ntc-voltar").addEventListener("click", ntcFechar);
  $("btn-ntc-xml").addEventListener("click", () => $("ntc-xml").click());
  $("ntc-xml").addEventListener("change", e => { const f = e.target.files?.[0]; e.target.value = ""; if(f) ntcImportarXml(f); });
  $("btn-ntc-lancar").addEventListener("click", () => comBotaoTravado("btn-ntc-lancar", ntcLancar));
  $("ntc-barra").innerHTML = uiFiltros({ id: "ntc-busca", busca: _ntc.busca, placeholder: "Buscar pedido, documento auxiliar ou NF" })
    + `<button type="button" class="ui-btn" data-ntc-marcar="1">Marcar os que aparecem</button><button type="button" class="ui-btn" data-ntc-marcar="0">Desmarcar todos</button>`;
  $("ntc-busca").addEventListener("input", debounce(e => { if(!_ntc) return; _ntc.busca = $("ntc-busca")?.value ?? ""; ntcRenderLista(); }, 150));
  $("ntc-barra").querySelectorAll("[data-ntc-marcar]").forEach(b => b.addEventListener("click", () => {
    const on = b.dataset.ntcMarcar === "1";
    (on ? ntcVisiveis() : _ntc.recs).forEach(r => { _ntc.manual[r.id] = on; });
    ntcRenderLista();
  }));
  $("ntc-lista").addEventListener("change", e => { const id = e.target.dataset?.ntcRec; if(!id) return; _ntc.manual[id] = e.target.checked; ntcSomas(); });
  ntcXmlInfo();
  ntcCarregar();
}
function ntcDigitou(e){
  const k = String(e.target.id || "").replace(/^ntc-/, "");
  if(!_ntc || k === "forn" || !e.target.name) return;
  _ntc.campos[k] = e.target.value;
  if(k === "nf_numero"){
    Object.keys(_ntc.manual).forEach(id => { if(!_ntc.manual[id]) delete _ntc.manual[id]; });
    ntcRenderLista();
  } else ntcSomas();
}
function ntcDestinos(r){ return [...new Set((r.itens || []).map(cmpDestinoTxt))].join(" · ") || "—"; }
function ntcLinkPedido(id, numero){ return id ? `<button type="button" class="ui-link" data-ntc-pedido="${esc(id)}">${esc(numero || "pedido")}</button>` : '<span class="meta">sem pedido</span>'; }
function ntcRenderLista(){
  if(!_ntc || !$("ntc-lista")) return;
  const st = _ntc, linhas = ntcVisiveis();
  $("ntc-lista").innerHTML = uiTabela({ erro: st.erro, carregando: st.carregando ? "Procurando os recebimentos sem NF…" : "", linhas, chaveLinha: "id",
    vazio: !st.forn ? "Escolha o fornecedor para ver os recebimentos sem NF lançada." : st.recs.length ? "Nenhum recebimento com essa busca." : "Este fornecedor não tem recebimento esperando NF.",
    colunas: [
      { chave: "id", rotulo: "Marcar", html: r => `<input type="checkbox" data-ntc-rec="${esc(r.id)}"${ntcMarcado(r) ? " checked" : ""} aria-label="Incluir ${esc(r.pedido?.numero || "recebimento")} na nota">` },
      { chave: "pedido", rotulo: "Pedido", html: r => ntcLinkPedido(r.pedido_id, r.pedido?.numero) },
      { chave: "data_recebimento", rotulo: "Recebido em", tipo: "data" },
      { chave: "aux", rotulo: "Doc. auxiliar", html: r => r.pedido?.documento_auxiliar ? esc(r.pedido.documento_auxiliar) : '<span class="meta">vazio</span>' },
      { chave: "nf", rotulo: "NF informada", html: r => esc(ntcNfDoRec(r) || "—") },
      { chave: "destino", rotulo: "Destino", html: r => esc(ntcDestinos(r)) },
      { chave: "valor", rotulo: "Valor", tipo: "num", html: r => esc(ntcBrl(ntcValorItens(r))) },
      { chave: "parte", rotulo: "Parte na nota", tipo: "num", html: r => `<span data-ntc-parte="${esc(r.id)}"></span>` }
    ] });
  const fora = st.carregando ? [] : ntcPedidosFora();
  $("ntc-fora").innerHTML = !fora.length ? "" : `<h4 class="titulo-bloco">Pedidos com esta NF que ainda não entram (${esc(fora.length)})</h4>
    <p class="meta">Só entra na nota o que já foi recebido. Resolva o pedido e atualize a tela.</p>${uiTabela({ linhas: fora, chaveLinha: "id", colunas: [
      { chave: "numero", rotulo: "Pedido", html: p => ntcLinkPedido(p.id, p.numero) },
      { chave: "motivo", rotulo: "Motivo" },
      { chave: "aux", rotulo: "Doc. auxiliar", html: p => esc(p.documento_auxiliar || "—") },
      { chave: "total", rotulo: "Total do pedido", tipo: "brl" }] })}`;
  $("ntc-raiz").querySelectorAll("[data-ntc-pedido]").forEach(b => b.addEventListener("click", () => abrirPedido(b.dataset.ntcPedido)));
  ntcSomas();
}
function ntcSomas(){
  if(!_ntc || !$("ntc-somas")) return;
  const m = ntcMarcados(), d = ntcDividir(m, _ntc.campos), semAux = m.filter(r => r.pedido_id && !String(r.pedido?.documento_auxiliar || "").trim()).length;
  document.querySelectorAll("#ntc-lista [data-ntc-parte]").forEach(el => { const v = d.partes[el.dataset.ntcParte]; el.textContent = v === undefined ? "—" : ntcBrl(v); });
  NTC_DESPESAS.forEach(([k]) => { const x = d.desp[k]; $("ntc-" + k).placeholder = x.nova === null && x.total ? `já nos recebimentos: ${ntcBrl(x.total)}` : ""; });
  const pede = m.length > 0 && ntcPedeJustificativa(d);
  $("ntc-just-campo").hidden = !pede;
  const nota = m.length === 1 ? "Com um recebimento só, use o Lançar NF do pedido." : semAux ? `${semAux} de ${m.length} sem o número do documento auxiliar: confira com a nota.` : "";
  $("ntc-somas").innerHTML = `${uiRotuloValor("Marcados", esc(String(m.length)))}${uiRotuloValor("Soma", esc(ntcBrl(d.soma)))}${uiRotuloValor("Total da nota", esc(ntcBrl(d.total)))}${uiRotuloValor("Diferença", `<span class="${pede ? "txt-perigo" : ""}">${esc(ntcBrl(d.dif))}</span>`)}${nota ? `<span class="ntc-aviso">${esc(nota)}</span>` : ""}`;
  $("btn-ntc-lancar").disabled = m.length < 2;
}


async function ntcImportarXml(file){
  const st = _ntc; if(!st) return;
  let texto, nf;
  try { texto = await file.text(); nf = cmpLerXmlNfe(texto); } catch(e){ aviso("app-aviso", e.message || String(e), "erro"); return; }
  if(_ntc !== st) return;
  const forn = _cmpForns.find(f => (f.cpf_cnpj || "").replace(/\D/g, "") === nf.emit.cnpj);
  if(!forn){ aviso("app-aviso", `O emitente ${nf.emit.nome} não está no cadastro de fornecedores.`, "erro"); return; }
  if(st.forn && st.forn !== forn.id){ aviso("app-aviso", `O XML é de ${forn.razao_social}, e o fornecedor escolhido é ${cmpForn(st.forn)}. Nada foi preenchido.`, "erro"); return; }
  if(st.forn !== forn.id){ st.forn = forn.id; st.manual = {}; }
  const t = nf.totais, v = x => x ? String(x) : "";
  Object.assign(st.campos, { nf_numero: nf.numero, nf_serie: nf.serie || "", nf_chave: nf.chave, nf_data_emissao: nf.emissao, competencia: "",
    frete: String(t.vFrete || 0), icms_st: String(t.vST || 0), outras_despesas: String(t.vOutro || 0), desconto: v(t.vDesc), total_nf: v(t.vNF) });
  st.xml = { texto, nome: file.name };
  st.dups = nf.duplicatas.length ? nf.duplicatas : null;
  if(st.dups){ st.campos.vencimento = st.dups[0].vencimento; st.campos.parcelas = String(st.dups.length); }
  ntcRender();
}

function ntcXmlInfo(){
  const st = _ntc, el = $("ntc-xml-info"); if(!st || !el) return;
  ["vencimento", "parcelas"].forEach(k => { $("ntc-" + k).disabled = !!st.dups; });
  el.innerHTML = !st.xml ? "" : `${esc(st.xml.nome)}${st.dups ? ` · duplicatas: ${esc(st.dups.map(x => `${dataBR(x.vencimento)} ${brl(x.valor)}`).join(" · "))} <button type="button" class="ui-link" id="btn-ntc-sem-dup">Digitar o vencimento</button>` : " · sem duplicatas: informe o vencimento"}`;
  $("btn-ntc-sem-dup")?.addEventListener("click", () => { _ntc.dups = null; ntcXmlInfo(); $("ntc-vencimento").focus(); });
}


function ntcDados(){
  const c = _ntc.campos, txt = k => String(c[k] ?? "").trim() || null;
  return { nf_numero: txt("nf_numero"), nf_serie: txt("nf_serie"), nf_chave: String(c.nf_chave ?? "").replace(/\D/g, "") || null,
    nf_data_emissao: txt("nf_data_emissao"), competencia: txt("competencia") ? c.competencia + "-01" : null,
    vencimento: txt("vencimento"), parcelas: Math.max(1, Math.trunc(Number(c.parcelas)) || 1), duplicatas: _ntc.dups || null,
    frete: ntcNum(c.frete), icms_st: ntcNum(c.icms_st), outras_despesas: ntcNum(c.outras_despesas), desconto: ntcNum(c.desconto),
    total_nf: ntcNum(c.total_nf), justificativa: txt("justificativa"), xml_texto: _ntc.xml?.texto || null };
}
async function ntcLancar(){
  const st = _ntc; if(!st || !cmpPodeLancarNf()) return;
  const falta = (id, msg) => { aviso("app-aviso", msg, "erro"); $(id)?.focus(); };
  const m = ntcMarcados(), d = ntcDividir(m, st.campos), p = ntcDados();
  if(m.length < 2) return falta("ntc-nf_numero", "Marque pelo menos dois recebimentos.");
  if(!cmpDocAuxChave(p.nf_numero)) return falta("ntc-nf_numero", "Informe o número da NF.");
  if(p.nf_chave && p.nf_chave.length !== 44) return falta("ntc-nf_chave", `A chave de acesso tem 44 dígitos (foram ${p.nf_chave.length}).`);
  if(!p.vencimento && !p.duplicatas) return falta("ntc-vencimento", "Informe o 1º vencimento: sem ele não nasce título a pagar.");
  if(!ntcPedeJustificativa(d)) p.justificativa = null;
  else if((p.justificativa || "").length < 5) return falta("ntc-justificativa", "Escreva a justificativa da diferença entre o total da NF e a soma.");
  if(p.total_nf === null) p.total_nf = d.total / 100;
  const n = p.duplicatas ? p.duplicatas.length : p.parcelas, quando = dataBR(p.duplicatas ? p.duplicatas[0].vencimento : p.vencimento);
  const outros = m.filter(r => { const x = ntcNfDoRec(r); return x && !ntcBate(x, ntcChave()); }).length;
  if(!await uiConfirmar({ titulo: `Lançar a NF ${p.nf_numero}`, confirmar: "Lançar NF",
    texto: `${cmpForn(st.forn)}: ${m.length} recebimentos, total ${ntcBrl(d.total)}, ${n === 1 ? "1 título com vencimento em" : n + " títulos, o primeiro em"} ${quando}.${outros ? ` Atenção: ${outros} ${outros === 1 ? "marcado tem" : "marcados têm"} outra NF informada.` : ""}` })) return;
  const { error } = await sb.rpc("nota_compra_lancar", { p_recebimentos: m.map(r => r.id), p_dados: p });
  if(error){ aviso("app-aviso", "NF não lançada: " + cmpMsgErro(error), "erro"); return; }
  aviso("app-aviso", `NF ${p.nf_numero} lançada em ${m.length} recebimentos, com ${n} título${n === 1 ? "" : "s"} a pagar.`, "ok");
  if(_ntc === st) _ntc = null;
  await cmpFetchPedidos();
  if(_cmpView === "recebimentos") renderCompras();
}
async function ntcDesfazer(nota, pedidoId){
  const v = await uiPedirValores({ titulo: `Desfazer a NF ${nota.nf_numero}`, confirmar: "Desfazer lançamento",
    texto: `O lançamento sai dos ${(nota.recebimentos || []).length} recebimentos de ${ntcPedidos(nota).length} pedido(s), os títulos são apagados e eles voltam a esperar a NF.`,
    campos: [{ id: "motivo", rotulo: "Motivo", tipo: "textarea", linhas: 2, obrigatorio: true }] });
  if(!v) return;
  const motivo = String(v.motivo || "").trim();
  if(motivo.length < 5){ aviso("app-aviso", "Escreva o motivo com pelo menos 5 letras.", "erro"); return; }
  const { error } = await sb.rpc("nota_compra_desfazer", { p_id: nota.id, p_motivo: motivo });
  if(error){ aviso("app-aviso", "Lançamento não desfeito: " + cmpMsgErro(error), "erro"); return; }
  aviso("app-aviso", `Lançamento da NF ${nota.nf_numero} desfeito.`, "ok");
  await cmpFetchPedidos();
  if(pedidoId) await abrirPedido(pedidoId);
}



function ntcPedidos(nota){
  const m = {};
  ((nota && nota.recebimentos) || []).forEach(r => { if(r.pedido_id) m[r.pedido_id] = { id: r.pedido_id, numero: r.pedido?.numero || "pedido" }; });
  return Object.values(m).sort((a, b) => a.numero < b.numero ? -1 : 1);
}

function ntcPedidosHTML(nota, link){
  const l = ntcPedidos(nota);
  if(!l.length) return '<span class="meta">sem pedido</span>';
  if(l.length === 1) return   link(l[0].id, l[0].numero);
  return `<details class="ntc-pedidos"><summary>${esc(l.length)} pedidos</summary>${  l.map(p => link(p.id, p.numero)).join(" ")}</details>`;
}
function ntcNotaTxt(nota, pedidoId){
  const outros = ntcPedidos(nota).filter(p => p.id !== pedidoId).length, n = (nota.recebimentos || []).length;
  return `NF ${nota.nf_numero}${nota.nf_serie ? "/" + nota.nf_serie : ""}, com ${outros > 1 ? `outros ${outros} pedidos` : outros ? "outro pedido" : `${n} recebimentos deste pedido`}`;
}

async function ntcDoPedido(recs){
  const ids = [...new Set((recs || []).map(r => r.nota_compra_id).filter(Boolean))];
  if(!ids.length || !podeVerContasPagar()) return { notas: [], titulos: [], error: null };
  const [n, t] = await Promise.all([
    sb.from("notas_compra").select("id,nf_numero,nf_serie,total_nf,desconto,diferenca,justificativa,recebimentos(id,pedido_id,total_nf,pedido:pedidos_compra(numero))").in("id", ids),
    sb.from("titulos_pagar").select("*").in("nota_compra_id", ids).order("vencimento")
  ]);
  return { notas: n.data || [], titulos: t.data || [], error: n.error || t.error || null };
}

function ntcNotasHTML(notas, titulos, pedidoId){
  return notas.map(n => {
    const parte = (n.recebimentos || []).filter(r => r.pedido_id === pedidoId).reduce((s, r) => s + Number(r.total_nf || 0), 0);
    const exportado = titulos.some(t => t.nota_compra_id === n.id && t.exportado_em);
    return `<div class="ntc-nota"><strong>${esc(ntcNotaTxt(n, pedidoId))}</strong>
      ${uiRotuloValor("Total da nota", esc(brl(n.total_nf)))}${uiRotuloValor("Parte deste pedido", esc(brl(parte)))}
      ${exportado ? '<span class="meta">Título já exportado: não dá mais para desfazer.</span>' : cmpPodeLancarNf() ? `<button type="button" class="ui-btn ui-btn-perigo" data-ntc-desfazer="${esc(n.id)}">Desfazer lançamento</button>` : ""}
      ${  ntcPedidosHTML(n, ntcLinkPedido)}${n.justificativa ? `<span class="meta">Diferença de ${esc(brl(n.diferenca))}: ${esc(n.justificativa)}</span>` : ""}</div>`;
  }).join("");
}
function ntcLigarNotas(cont, notas, pedidoId){
  cont.querySelectorAll("[data-ntc-pedido]").forEach(b => b.addEventListener("click", () => abrirPedido(b.dataset.ntcPedido)));
  cont.querySelectorAll("[data-ntc-desfazer]").forEach(b => b.addEventListener("click", () => comBotaoTravado(b, () => ntcDesfazer(notas.find(n => n.id === b.dataset.ntcDesfazer), pedidoId))));
}
