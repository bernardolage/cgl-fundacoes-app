








let _servCarregado = false;
let _servCategorias = [];
let _servServicos   = [];
let _servVariantes  = [];
let _servPrecos     = {};
let _servView       = "lista";
let _servModeloItens = [];
let _servModeloSel   = { tipo: "helice", obra: "", regime: "" };
let servEditId      = null;


const SERV_NATUREZA = {
  mobilizacao:        "Mobilização",
  verba:              "Verba administrativa",
  execucao:           "Execução",
  execucao_acessoria: "Execução acessória",
  locacao_equipto:    "Locação de equipamento",
  insumo:             "Insumo",
  imposto:            "Imposto",
  item_diario:        "Item diário"
};
const SERV_NAT_COR = {
  execucao:"azul", execucao_acessoria:"azul", mobilizacao:"ambar",
  locacao_equipto:"verde", verba:"cinza", insumo:"cinza",
  imposto:"vermelho", item_diario:"ambar"
};
const SERV_TIPO_OBRA = {
  convencional:"Convencional", industrial:"Industrial", especial:"Especial"
};
function corTipoObra(t){
  return t === "industrial" ? "ambar" : t === "especial" ? "azul" : "cinza";
}


const servCatById = (id) => _servCategorias.find(c => c.id === id);
const servById    = (id) => _servServicos.find(s => s.id === id);


function servCatRaiz(catId){
  let c = servCatById(catId), guarda = 0;
  while(c && c.parent_id && guarda < 6){ c = servCatById(c.parent_id); guarda++; }
  return c || null;
}

function servCatCaminho(catId){
  const partes = []; let c = servCatById(catId), guarda = 0;
  while(c && guarda < 6){
    partes.unshift(c.nome);
    c = c.parent_id ? servCatById(c.parent_id) : null;
    guarda++;
  }
  return partes.join(" › ");
}

function precoVariante(id){
  const p = _servPrecos[id];
  return p && p.preco_referencia != null ? Number(p.preco_referencia) : null;
}


async function carregarCatalogoServicos(){
  const cont = $("serv-conteudo");
  if(cont) cont.innerHTML = `<p class="vazio">Carregando catálogo...</p>`;
  const [cat, srv, vrt, prc, mod] = await Promise.all([
    sb.from("categorias_servico").select("*").order("ordem_exibicao"),
    sb.from("servicos").select("*").order("ordem_exibicao", { nullsFirst: false }).order("codigo"),
    sb.from("servico_variantes").select("*").order("codigo"),
    sb.from("servico_precos").select("*").order("vigente_desde", { ascending:false }),
    sb.from("orcamento_modelo_itens").select("*").order("ordem")
  ]);
  _servModeloItens = mod.error ? [] : (mod.data || []);
  if(cat.error || srv.error || vrt.error){
    if(cont) cont.innerHTML = `<p class="vazio">Erro ao carregar o catálogo de serviços.</p>`;
    return;
  }
  _servCategorias = cat.data || [];
  _servServicos   = srv.data || [];
  _servVariantes  = vrt.data || [];
  _servPrecos = {};

  (prc.data || []).forEach(p => { if(!_servPrecos[p.variante_id]) _servPrecos[p.variante_id] = p; });
  _servCarregado = true;
  preencherFiltrosServ();

  $("btn-serv-novo").hidden = !servPodeOrdenar();
  $("btn-serv-nova-var").hidden = !servPodeOrdenar();
  renderServicos();
}


function preencherFiltrosServ(){
  const raizes = _servCategorias
    .filter(c => c.nivel === 1)
    .sort((a,b) => (a.ordem_exibicao||0) - (b.ordem_exibicao||0));
  $("serv-f-categoria").innerHTML = `<option value="">Todas as categorias</option>` +
    raizes.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("");
  $("serv-f-natureza").innerHTML = `<option value="">Todas as naturezas</option>` +
    Object.entries(SERV_NATUREZA).map(([v,l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
  $("serv-f-tipoobra").innerHTML = `<option value="">Todos os tipos de obra</option>` +
    Object.entries(SERV_TIPO_OBRA).map(([v,l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
}


function variantesFiltradas(){
  const termo = ($("serv-busca").value || "").trim().toLowerCase();
  const fCat  = $("serv-f-categoria").value;
  const fNat  = $("serv-f-natureza").value;
  const fObra = $("serv-f-tipoobra").value;
  const fMet  = $("serv-f-metodo")?.value || "";
  return _servVariantes
    .map(v => {
      const s = servById(v.servico_id);
      const raiz = s ? servCatRaiz(s.categoria_id) : null;
      return { v, s, raiz };
    })
    .filter(({ v, s, raiz }) => {
      if(!s) return false;
      if(fCat  && (!raiz || raiz.id !== fCat)) return false;
      if(fNat  && s.natureza !== fNat) return false;
      if(fObra && v.tipo_obra !== fObra) return false;
      if(fMet){
        const m = servMetodosVar(v, s);
        if(fMet === "_comum" ? m.length : !m.includes(fMet)) return false;
      }
      if(termo){
        const alvo = `${v.codigo} ${v.nome} ${s.nome}`.toLowerCase();
        if(!alvo.includes(termo)) return false;
      }
      return true;
    });
}






function servOrdenar(grupos){
  const o = s => s.ordem_exibicao == null ? Infinity : Number(s.ordem_exibicao);
  return grupos.sort((a, b) => (o(a.s) - o(b.s)) || String(a.s.codigo || "").localeCompare(String(b.s.codigo || ""), "pt-BR"));
}
function servPodeOrdenar(){
  return !!usuarioAtual && ["diretor", "comercial"].includes(usuarioAtual.cargo) && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura());
}
async function servMoverOrdem(servId, passo){
  if(!servPodeOrdenar()) return;
  const s = servById(servId); if(!s) return;
  const rOrd = x => { const r = servCatRaiz(x.categoria_id); return r ? Number(r.ordem_exibicao || 0) : Infinity; };
  const rId = x => servCatRaiz(x.categoria_id)?.id || "";
  const o = x => x.ordem_exibicao == null ? Infinity : Number(x.ordem_exibicao);
  const todos = _servServicos.slice().sort((a, b) => (rOrd(a) - rOrd(b)) || String(rId(a)).localeCompare(String(rId(b))) || (o(a) - o(b)) || String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt-BR"));
  const i = todos.findIndex(x => x.id === servId), j = i + passo;
  if(i < 0 || j < 0 || j >= todos.length || rId(todos[j]) !== rId(s)) return;
  [todos[i], todos[j]] = [todos[j], todos[i]];
  const mudar = todos.map((x, k) => ({ x, nova: (k + 1) * 10 })).filter(m => Number(m.x.ordem_exibicao) !== m.nova);
  const res = await Promise.all(mudar.map(m => sb.from("servicos").update({ ordem_exibicao: m.nova }).eq("id", m.x.id).select("id")));
  const erro = res.find(r => r.error || !(r.data || []).length);
  if(erro){ aviso("app-aviso", "Não foi possível gravar a ordem" + (erro.error ? ": " + erro.error.message : " (sem permissão para gravar o catálogo).") , "erro"); await carregarCatalogoServicos(); return; }
  mudar.forEach(m => { m.x.ordem_exibicao = m.nova; });
  renderServicos();
  document.querySelector(`[data-serv="${CSS.escape(servId)}"][data-serv-ordem="${passo}"]`)?.focus();
}


function renderServicos(){
  if(!_servCarregado) return;
  if(_servView === "itens_padrao"){ renderServItensPadrao(); return; }
  const dados = variantesFiltradas();
  $("serv-contador").textContent = `${dados.length} de ${_servVariantes.length}`;
  if(_servView === "kanban")        renderServKanban(dados);
  else if(_servView === "catalogo") renderServCatalogo(dados);
  else                              renderServLista(dados);
}



function servUnidadeVarHtml(v, s){
  if(v.unidade) return esc(v.unidade);
  const su = s && s.unidade;
  return su ? `${esc(su)} <span class="u-txt-fraco">(do serviço)</span>` : "—";
}


function renderServLista(dados){
  const cont = $("serv-conteudo");
  if(!dados.length){
    cont.innerHTML = `<p class="vazio">Nenhum serviço encontrado para os filtros.</p>`;
    return;
  }
  const linhas = dados.map(({ v, s, raiz }) => {
    const preco = precoVariante(v.id);
    return `<tr class="linha-clicavel" data-id="${esc(v.id)}">
      <td>${esc(v.codigo)}</td>
      <td>${esc(v.nome)}${v.ativo===false && v.aprovacao!=="rejeitado"?' <span class="tag cinza">inativa</span>':''}${  servTagLinha(v, s)}</td>
      <td>${esc(s.nome)}</td>
      <td>${  servMetodosTags(servMetodosVar(v, s))}</td>
      <td>${esc(raiz ? raiz.nome : "—")}</td>
      <td><span class="tag ${corTipoObra(v.tipo_obra)}">${esc(SERV_TIPO_OBRA[v.tipo_obra]||v.tipo_obra||"—")}</span></td>
      <td>${  servUnidadeVarHtml(v, s)}</td>
      <td class="num">${preco!=null ? brl(preco) : '<span class="tag cinza">sem preço</span>'}</td>
    </tr>`;
  }).join("");
  cont.innerHTML = `<div class="tabela-rola"><table>
    <thead><tr>
      <th>Código</th><th>Variante</th><th>Serviço</th><th>Métodos</th><th>Categoria</th>
      <th>Tipo de obra</th><th>Un.</th><th class="num">Preço ref.</th>
    </tr></thead>
    <tbody>${linhas}</tbody></table></div>`;
}


function agruparPorServico(dados){
  const grupos = {};
  dados.forEach(d => {
    if(!grupos[d.v.servico_id]) grupos[d.v.servico_id] = { s:d.s, raiz:d.raiz, vars:[] };
    grupos[d.v.servico_id].vars.push(d.v);
  });
  return grupos;
}


function faixaPreco(vars){
  const precos = vars.map(v => precoVariante(v.id)).filter(x => x != null);
  if(!precos.length) return "sem preço";
  const min = Math.min(...precos), max = Math.max(...precos);
  return min === max ? brl(min) : `${brl(min)} – ${brl(max)}`;
}


function renderServKanban(dados){
  const cont = $("serv-conteudo");
  const grupos = agruparPorServico(dados);
  const raizes = _servCategorias
    .filter(c => c.nivel === 1)
    .sort((a,b) => (a.ordem_exibicao||0) - (b.ordem_exibicao||0));
  const colunas = raizes.map(r => {
    const servs = servOrdenar(Object.values(grupos).filter(g => g.raiz && g.raiz.id === r.id));
    if(!servs.length) return "";
    const cards = servs.map(g => `
      <div class="serv-kan-card">
        <div class="serv-kan-card-nome">${esc(g.s.nome)}${  servTagAprov(g.s)}</div>
        <div class="serv-kan-card-meta">
          <span class="tag ${esc(SERV_NAT_COR[g.s.natureza]||'cinza')}">${esc(SERV_NATUREZA[g.s.natureza]||g.s.natureza)}</span>
        </div>
        <div class="serv-kan-card-rod">
          <span>${g.vars.length} variante${g.vars.length>1?'s':''}</span>
          <strong>${faixaPreco(g.vars)}</strong>
        </div>
      </div>`).join("");
    return `<div class="serv-kan-col">
      <div class="serv-kan-col-head">${esc(r.nome)}<span>${servs.length}</span></div>
      ${cards}
    </div>`;
  }).join("");
  cont.innerHTML = colunas.trim()
    ? `<div class="serv-kanban">${colunas}</div>`
    : `<p class="vazio">Nenhum serviço encontrado para os filtros.</p>`;
}


function renderServCatalogo(dados){
  const cont = $("serv-conteudo");
  const grupos = agruparPorServico(dados);
  const raizes = _servCategorias
    .filter(c => c.nivel === 1)
    .sort((a,b) => (a.ordem_exibicao||0) - (b.ordem_exibicao||0));
  let html = "";
  raizes.forEach(r => {
    const servs = servOrdenar(Object.values(grupos).filter(g => g.raiz && g.raiz.id === r.id));
    if(!servs.length) return;
    html += `<div class="serv-cat-grupo">
      <div class="serv-cat-head">${esc(r.nome)}<span>${servs.length} serviço${servs.length>1?'s':''}</span></div>`;
    servs.forEach(g => {
      const linhas = g.vars.map(v => {
        const preco = precoVariante(v.id);
        return `<tr class="linha-clicavel" data-id="${esc(v.id)}">
          <td>${esc(v.codigo)}</td>
          <td>${esc(v.nome)}${  servTagAprov(v)}</td>
          <td><span class="tag ${corTipoObra(v.tipo_obra)}">${esc(SERV_TIPO_OBRA[v.tipo_obra]||v.tipo_obra||"—")}</span></td>
          <td>${  servUnidadeVarHtml(v, g.s)}</td>
          <td class="num">${preco!=null ? brl(preco) : '<span class="tag cinza">—</span>'}</td>
        </tr>`;
      }).join("");
      html += `<div class="serv-serv-card">
        <div class="serv-serv-head">
          <div>
            ${servPodeOrdenar() ? `<span class="serv-ordem"><button type="button" class="btn-ordem" data-serv-ordem="-1" data-serv="${esc(g.s.id)}" title="Subir este serviço na ordem padrão (vale para o seletor do orçamento)" aria-label="Subir serviço">▲</button><button type="button" class="btn-ordem" data-serv-ordem="1" data-serv="${esc(g.s.id)}" title="Descer este serviço na ordem padrão (vale para o seletor do orçamento)" aria-label="Descer serviço">▼</button></span>` : ""}
            <strong>${esc(g.s.nome)}</strong>${  servTagAprov(g.s)}
            <span class="serv-caminho" title="Unidade do serviço: vale para as variantes sem unidade própria">${esc(servCatCaminho(g.s.categoria_id))} · ${esc(g.s.unidade||"")}</span>
          </div>
          <span class="tag ${esc(SERV_NAT_COR[g.s.natureza]||'cinza')}">${esc(SERV_NATUREZA[g.s.natureza]||g.s.natureza)}</span>
        </div>
        <div class="tabela-rola"><table>
          <thead><tr><th>Código</th><th>Variante</th><th>Tipo de obra</th><th>Un.</th><th class="num">Preço ref.</th></tr></thead>
          <tbody>${linhas}</tbody></table></div>
      </div>`;
    });
    html += `</div>`;
  });
  cont.innerHTML = html || `<p class="vazio">Nenhum serviço encontrado para os filtros.</p>`;
}


function mostrarPainelServ(){
  $("serv-ficha").style.display = "none";
  $("serv-painel").style.display = "block";
}

function abrirFichaServ(id){
  const v = _servVariantes.find(x => x.id === id);
  if(!v) return;
  servEditId = id;
  const s = servById(v.servico_id);
  const p = _servPrecos[id] || {};

  $("serv-tipoobra").innerHTML = Object.entries(SERV_TIPO_OBRA)
    .map(([val,l]) => `<option value="${esc(val)}">${esc(l)}</option>`).join("");

  $("serv-ficha-contexto").innerHTML = s ? `
    <div><span>Serviço</span><strong>${esc(s.nome)}</strong></div>
    <div><span>Categoria</span><strong>${esc(servCatCaminho(s.categoria_id))}</strong></div>
    <div><span>Natureza</span><strong>${esc(SERV_NATUREZA[s.natureza]||s.natureza)}</strong></div>
    <div><span>Unidade</span><strong>${  servUnidadeVarHtml(v, s)}</strong></div>` : "";


  const listaUn = (typeof UNIDADES !== "undefined" ? UNIDADES : []).slice();
  if(v.unidade && !listaUn.includes(v.unidade)) listaUn.push(v.unidade);
  $("serv-unidade").innerHTML = `<option value="">— a do serviço (${esc((s && s.unidade) || "sem unidade")}) —</option>`
    + listaUn.map(u => `<option value="${esc(u)}">${esc(u)}</option>`).join("");
  $("serv-unidade").value = v.unidade || "";

  $("serv-codigo").value   = v.codigo || "";
  $("serv-nome").value     = v.nome || "";
  $("serv-tipoobra").value = v.tipo_obra || "convencional";
  $("serv-diam").value     = v.diametro_mm ?? "";
  $("serv-profmin").value  = v.faixa_prof_min ?? "";
  $("serv-profmax").value  = v.faixa_prof_max ?? "";
  $("serv-desc").value     = v.descricao || "";
  $("serv-preco").value    = p.preco_referencia ?? "";
  $("serv-custo").value    = p.custo_estimado ?? "";
  $("serv-margem").value   = p.margem_minima_pct ?? "";
  $("serv-obs").value      = v.observacoes || "";

  $("serv-obs-proposta").value = (s && s.observacoes_padrao) || "";
  $("serv-nota-interna").value = (s && s.nota_interna) || "";
  ["serv-obs-proposta", "serv-nota-interna"].forEach(idc => { $(idc).disabled = !s || !servPodeOrdenar(); });
  servPreencherEstrutura(s);
  servPreencherMetodos(v, s);
  $("serv-ativo").checked  = v.ativo !== false;
  $("serv-ficha-titulo").textContent = v.nome || "Editar serviço";
  servRenderAprovacao(v, s);

  $("serv-painel").style.display = "none";
  $("serv-ficha").style.display = "block";
  $("serv-nome").focus();

  if(s && typeof montarHistorico === "function") montarHistorico("servicos", s.id, "serv-historico");
}


document.querySelectorAll(".serv-view-btn").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".serv-view-btn").forEach(x => x.classList.remove("ativo"));
    b.classList.add("ativo");
    _servView = b.dataset.view;
    renderServicos();
  });
});

["serv-busca","serv-f-categoria","serv-f-natureza","serv-f-tipoobra","serv-f-metodo"].forEach(id => {
  const el = $(id);
  if(el) el.addEventListener(id === "serv-busca" ? "input" : "change", id === "serv-busca" ? debounce(renderServicos, 250) : renderServicos);
});

$("serv-conteudo").addEventListener("click", (e) => {
  const seta = e.target.closest("[data-serv-ordem]");
  if(seta){ servMoverOrdem(seta.dataset.serv, Number(seta.dataset.servOrdem)); return; }
  const tr = e.target.closest("tr.linha-clicavel");
  if(tr) abrirFichaServ(tr.dataset.id);
});

$("btn-voltar-serv").addEventListener("click", mostrarPainelServ);


const navServicos = document.querySelector('nav button[data-secao="servicos"]');
if(navServicos) navServicos.addEventListener("click", () => {
  mostrarPainelServ();
  if(!_servCarregado) carregarCatalogoServicos();
});


$("form-servico").addEventListener("submit", async (e) => {
  e.preventDefault();
  if(!servEditId) return;


  const pmin = $("serv-profmin").value !== "" ? Number($("serv-profmin").value) : null;
  const pmax = $("serv-profmax").value !== "" ? Number($("serv-profmax").value) : null;
  if((pmin === null) !== (pmax === null)){
    aviso("app-aviso","Preencha as duas profundidades (mínima e máxima) ou deixe ambas em branco.","erro");
    return;
  }
  if(pmin !== null && pmax !== null && pmin >= pmax){
    aviso("app-aviso","A profundidade mínima deve ser menor que a máxima.","erro");
    return;
  }


  const regVar = {
    nome:           $("serv-nome").value.trim(),
    descricao:      $("serv-desc").value.trim() || null,
    tipo_obra:      $("serv-tipoobra").value,
    unidade:        $("serv-unidade").value || null,
    diametro_mm:    $("serv-diam").value !== "" ? Number($("serv-diam").value) : null,
    faixa_prof_min: pmin,
    faixa_prof_max: pmax,
    observacoes:    $("serv-obs").value.trim() || null,
    ativo:          $("serv-ativo").checked
  };
  if(servPodeOrdenar()){ const mv = servMetodosMarcados("serv-var-metodos"); regVar.metodos = mv.length ? mv : null; }
  const rv = await sb.from("servico_variantes").update(regVar).eq("id", servEditId);
  if(rv.error){
    aviso("app-aviso","Não foi possível salvar a variante: "+rv.error.message,"erro");
    return;
  }


  const varAtual = _servVariantes.find(x => x.id === servEditId);
  const servAtual = varAtual ? servById(varAtual.servico_id) : null;
  if(servAtual && servPodeOrdenar()){
    const obsProp = $("serv-obs-proposta").value.trim() || null;
    const nota    = $("serv-nota-interna").value.trim() || null;
    if(obsProp !== (servAtual.observacoes_padrao || null) || nota !== (servAtual.nota_interna || null)){
      const rs = await sb.from("servicos").update({ observacoes_padrao: obsProp, nota_interna: nota }).eq("id", servAtual.id).select("id");
      if(rs.error || !(rs.data || []).length){
        aviso("app-aviso","Variante salva, mas os textos do serviço não foram gravados: "+(rs.error ? rs.error.message : "sem permissão"),"erro");
        return;
      }
    }
  }


  if(servAtual && servPodeOrdenar()){
    const met = servMetodosMarcados("serv-metodos");
    const multTxt = $("serv-mult-bits").value;
    const mult = multTxt !== "" ? Number(multTxt) : null;
    const metAntes = (servAtual.metodos || []).slice().sort().join(",");
    if(met.slice().sort().join(",") !== metAntes || (mult ?? null) !== (servAtual.multiplicador_rocha != null ? Number(servAtual.multiplicador_rocha) : null)){
      const rm = await sb.from("servicos").update({ metodos: met, multiplicador_rocha: mult }).eq("id", servAtual.id).select("id");
      if(rm.error || !(rm.data || []).length){
        aviso("app-aviso", "Variante salva, mas os métodos do serviço não foram gravados: " + (rm.error ? rm.error.message : "sem permissão"), "erro");
        return;
      }
    }
  }


  if(servAtual && servPodeEstrutura(servAtual)){
    const est = servEstruturaValores();
    if(!est.nome){ aviso("app-aviso", "Variante salva; informe o nome do serviço para gravar a estrutura.", "erro"); return; }
    if(est.nome !== (servAtual.nome || "") || est.categoria_id !== (servAtual.categoria_id || null) || est.natureza !== servAtual.natureza || est.unidade !== servAtual.unidade){
      const re = await sb.from("servicos").update(est).eq("id", servAtual.id).select("id");
      if(re.error || !(re.data || []).length){
        aviso("app-aviso", "Variante salva, mas a estrutura do serviço não foi gravada: " + (re.error ? re.error.message : "sem permissão"), "erro");
        return;
      }
    }
  }


  const preco  = $("serv-preco").value  !== "" ? Number($("serv-preco").value)  : null;
  const custo  = $("serv-custo").value  !== "" ? Number($("serv-custo").value)  : null;
  const margem = $("serv-margem").value !== "" ? Number($("serv-margem").value) : null;
  const { data:{ user } } = await sb.auth.getUser();
  const uid = user ? user.id : null;
  const precoAtual = _servPrecos[servEditId];
  let rp = { error:null };
  if(precoAtual){
    rp = await sb.from("servico_precos").update({
      preco_referencia: preco,
      custo_estimado:   custo,
      margem_minima_pct: margem,
      atualizado_por:   uid
    }).eq("id", precoAtual.id);
  } else if(preco !== null){
    rp = await sb.from("servico_precos").insert({
      variante_id:      servEditId,
      preco_referencia: preco,
      custo_estimado:   custo,
      margem_minima_pct: margem,
      moeda:            "BRL",
      vigente_desde:    hojeISO(),
      atualizado_por:   uid
    });
  }
  if(rp.error){
    aviso("app-aviso","Variante salva, mas houve erro ao gravar o preço: "+rp.error.message,"erro");
  } else {
    aviso("app-aviso","Serviço atualizado com sucesso.","ok");
    appLimparSujo();
  }

  await carregarCatalogoServicos();
  mostrarPainelServ();
});








function servPodeEstrutura(s){
  if(!servPodeOrdenar()) return false;
  if(s && s.aprovacao && s.aprovacao !== "aprovado") return true;
  return usuarioAtual.cargo === "diretor" || (typeof temModuloExtra === "function" && temModuloExtra("catalogo_estrutura"));
}
function servPreencherEstrutura(s){
  const box = $("serv-estrutura"); if(!box) return;
  const cats = _servCategorias.filter(c => c.ativo !== false || (s && c.id === s.categoria_id))
    .map(c => ({ id: c.id, txt: servCatCaminho(c.id) })).sort((a, b) => a.txt.localeCompare(b.txt, "pt-BR"));
  $("serv-s-categoria").innerHTML = cats.map(c => `<option value="${esc(c.id)}">${esc(c.txt)}</option>`).join("");
  $("serv-s-natureza").innerHTML = Object.entries(SERV_NATUREZA).map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
  $("serv-s-unidade").innerHTML = (typeof UNIDADES !== "undefined" ? UNIDADES : []).map(u => `<option value="${esc(u)}">${esc(u)}</option>`).join("");
  $("serv-s-nome").value = s?.nome || "";
  $("serv-s-categoria").value = s?.categoria_id || "";
  $("serv-s-natureza").value = s?.natureza || "";
  $("serv-s-unidade").value = s?.unidade || "";
  const pode = !!s && servPodeEstrutura(s);
  ["serv-s-nome", "serv-s-categoria", "serv-s-natureza", "serv-s-unidade"].forEach(id => { $(id).disabled = !pode; });
  box.title = pode ? "Nome, categoria e natureza do serviço valem para todas as variantes; a unidade do serviço vale para as variantes sem unidade própria"
    : "Só o diretor ou quem tem o acesso extra Estrutura do catálogo (liberado pela diretoria em Configurações › Usuários e acessos) muda estes campos";
}







const SERV_METODOS = { helice: "Hélice contínua", trado: "Trado", raiz: "Estaca raiz", secante: "Hélice secante" };
const SERV_REGIME  = { metro: "Metro linear", diaria: "Diária" };
const SERV_CONDICAO = { cgl_diesel: "CGL fornece diesel", cgl_hospedagem: "CGL fornece hospedagem", cgl_alimentacao: "CGL fornece alimentação" };
function servMetodosVar(v, s){
  if(Array.isArray(v && v.metodos) && v.metodos.length) return v.metodos;
  return Array.isArray(s && s.metodos) ? s.metodos : [];
}
function servMetodosTags(m){
  if(!m.length) return '<span class="tag cinza" title="Aparece em todos os tipos de proposta">comum</span>';
  return m.map(x => `<span class="tag azul">${esc(SERV_METODOS[x] || x)}</span>`).join(" ");
}
function servMetodosCheckHtml(nome, marcados){
  return Object.entries(SERV_METODOS).map(([k, l]) =>
    `<label class="check-inline"><input type="checkbox" name="${esc(nome)}" value="${esc(k)}"${(marcados || []).includes(k) ? " checked" : ""} /> ${esc(l)}</label>`).join(" ");
}
function servMetodosMarcados(idBox){
  return [...document.querySelectorAll(`#${idBox} input[type="checkbox"]:checked`)].map(c => c.value);
}
function servPreencherMetodos(v, s){
  $("serv-metodos").innerHTML = servMetodosCheckHtml("serv-met", s && s.metodos);
  $("serv-var-metodos").innerHTML = servMetodosCheckHtml("serv-var-met", v && v.metodos);
  $("serv-mult-bits").value = s && s.multiplicador_rocha != null ? Number(s.multiplicador_rocha) : "";
  const pode = !!s && servPodeOrdenar();
  document.querySelectorAll("#serv-metodos-bloco input").forEach(i => { i.disabled = !pode; });
}


function servModeloVarTxt(m){
  const v = m.variante_id ? _servVariantes.find(x => x.id === m.variante_id) : null;
  if(v) return `<span class="ui-codigo">${esc(v.codigo)}</span> ${esc(v.nome)}`;
  const partes = [];
  if(m.variante_sufixo) partes.push(`código terminado em <span class="ui-codigo">${esc(m.variante_sufixo)}</span>`);
  if(m.perna) partes.push(m.perna === "ida" ? "mobilização (ida)" : "desmobilização (volta)");
  const base = '<span class="u-txt-fraco">variante do tipo de obra, porte e faixa do orçamento</span>';
  return partes.length ? `${  base} · ${  partes.join(" · ")}` : base;
}
function renderServItensPadrao(){
  const cont = $("serv-conteudo");
  const sel = _servModeloSel, pode = servPodeOrdenar();
  const linhas = _servModeloItens
    .filter(m => m.tipo_proposta === sel.tipo && (m.tipo_obra || "") === sel.obra && (!sel.regime || (m.regime || "") === sel.regime))
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  $("serv-contador").textContent = `${linhas.length} item(ns)`;
  const opc = (obj, atual, vazio) => (vazio != null ? `<option value="">${esc(vazio)}</option>` : "")
    + Object.entries(obj).map(([k, l]) => `<option value="${esc(k)}"${k === atual ? " selected" : ""}>${esc(l)}</option>`).join("");
  const dis = pode ? "" : " disabled";
  const corpo = linhas.map((m, i) => {
    const s = servById(m.servico_id);
    return `<tr data-mi="${esc(m.id)}">
      <td class="col-acao col-acao-ordem"><button type="button" class="btn-ordem" data-mi-ordem="-1" title="Subir (ordem em que o item entra no orçamento)"${i === 0 || !pode ? " hidden" : ""}>▲</button><button type="button" class="btn-ordem" data-mi-ordem="1" title="Descer"${i === linhas.length - 1 || !pode ? " hidden" : ""}>▼</button></td>
      <td><span class="ui-codigo">${esc(s ? s.codigo : "?")}</span> ${esc(s ? s.nome : "(serviço removido)")}</td>
      <td>${  servModeloVarTxt(m)}</td>
      <td><select data-mi-campo="regime"${dis}>${opc(SERV_REGIME, m.regime || "", "Metro e diária")}</select></td>
      <td><input type="number" min="0" step="0.001" data-mi-campo="quantidade" value="${esc(String(m.quantidade ?? 0))}" title="0 sai como “-” na proposta"${dis} /></td>
      <td><select data-mi-campo="condicao"${dis}>${opc(SERV_CONDICAO, m.condicao || "", "Sempre")}</select></td>
      <td><label class="check-inline"><input type="checkbox" data-mi-campo="ativo"${m.ativo !== false ? " checked" : ""}${dis} /> ativo</label></td>
      <td class="col-acao">${pode ? '<button type="button" class="btn-rem" data-mi-rem="1" title="Tirar o item deste modelo">&times;</button>' : ""}</td>
    </tr>`;
  }).join("");

  const servs = _servServicos.filter(s => s.ativo !== false && s.aprovacao !== "rejeitado" && (!(s.metodos || []).length || s.metodos.includes(sel.tipo)))
    .sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), "pt-BR"));
  cont.innerHTML = `<div class="serv-filtros">
      <select id="serv-mi-tipo" title="Tipo de proposta">${opc(SERV_METODOS, sel.tipo)}</select>
      <select id="serv-mi-obra" title="Tipo de obra: “Qualquer” vale quando o tipo de obra não tem lista própria (a raiz industrial tem a do RG 11.10)">${opc(SERV_TIPO_OBRA, sel.obra, "Qualquer tipo de obra")}</select>
      <select id="serv-mi-regime" title="Regime de cobrança">${opc(SERV_REGIME, sel.regime, "Todos os regimes")}</select>
    </div>
    <p class="orc-filtro-dica">Estes itens entram sozinhos no orçamento novo e ao trocar o tipo de proposta, o tipo de obra ou o regime. Sem variante fixa, entra a variante do tipo de obra, do porte e da faixa escolhidos no orçamento. Quantidade 0 sai como “-” na proposta.</p>
    ${linhas.length ? `<div class="tabela-rola"><table>
      <thead><tr><th></th><th>Serviço</th><th>Variante</th><th>Regime</th><th>Quantidade</th><th>Condição</th><th>Situação</th><th></th></tr></thead>
      <tbody>${  corpo}</tbody></table></div>` : '<p class="vazio">Nenhum item padrão neste modelo.</p>'}
    ${pode ? `<div class="serv-filtros">
      <select id="serv-mi-novo-serv"><option value="">+ item: escolha o serviço</option>${servs.map(s => `<option value="${esc(s.id)}">${esc(s.codigo)} · ${esc(s.nome)}</option>`).join("")}</select>
      <select id="serv-mi-novo-var"><option value="">Variante do tipo de obra, porte e faixa do orçamento</option></select>
      <button type="button" class="btn-sec btn-sm" id="btn-serv-mi-add">+ Incluir no modelo</button>
    </div>` : ""}`;
}
async function servModeloGravar(id, campos){
  const r = await sb.from("orcamento_modelo_itens").update(campos).eq("id", id).select("*");
  if(r.error || !(r.data || []).length){
    aviso("app-aviso", "Não foi possível gravar o item padrão: " + (r.error ? r.error.message : "sem permissão"), "erro");
    renderServItensPadrao();
    return false;
  }
  const i = _servModeloItens.findIndex(m => m.id === id);
  if(i >= 0) _servModeloItens[i] = r.data[0];
  return true;
}
function ligarServItensPadrao(){
  const cont = $("serv-conteudo");
  cont.addEventListener("change", async (e) => {
    if(_servView !== "itens_padrao") return;
    const t = e.target;
    if(t.id === "serv-mi-tipo" || t.id === "serv-mi-obra" || t.id === "serv-mi-regime"){
      _servModeloSel = { tipo: $("serv-mi-tipo").value, obra: $("serv-mi-obra").value, regime: $("serv-mi-regime").value };
      renderServItensPadrao();
      return;
    }
    if(t.id === "serv-mi-novo-serv"){
      const vs = _servVariantes.filter(v => v.servico_id === t.value && v.ativo !== false);
      $("serv-mi-novo-var").innerHTML = '<option value="">Variante do tipo de obra, porte e faixa do orçamento</option>'
        + vs.map(v => `<option value="${esc(v.id)}">${esc(v.codigo)} · ${esc(v.nome)}</option>`).join("");
      return;
    }
    const tr = t.closest("tr[data-mi]"), campo = t.dataset.miCampo;
    if(!tr || !campo) return;
    const val = campo === "ativo" ? t.checked : campo === "quantidade" ? (Number(t.value) || 0) : (t.value || null);
    if(await servModeloGravar(tr.dataset.mi, { [campo]: val })) aviso("app-aviso", "Item padrão gravado.", "ok");
  });
  cont.addEventListener("click", async (e) => {
    if(_servView !== "itens_padrao") return;
    const t = e.target;
    if(t.id === "btn-serv-mi-add"){
      const servId = $("serv-mi-novo-serv").value;
      if(!servId){ aviso("app-aviso", "Escolha o serviço do item padrão.", "erro"); return; }
      const sel = _servModeloSel;
      const doModelo = _servModeloItens.filter(m => m.tipo_proposta === sel.tipo && (m.tipo_obra || "") === sel.obra);
      const reg = { tipo_proposta: sel.tipo, tipo_obra: sel.obra || null, regime: sel.regime || null, servico_id: servId,
                    variante_id: $("serv-mi-novo-var").value || null, quantidade: 0,
                    ordem: doModelo.reduce((mx, m) => Math.max(mx, m.ordem || 0), 0) + 10 };
      const r = await comBotaoTravado("btn-serv-mi-add", () => sb.from("orcamento_modelo_itens").insert(reg).select("*"));
      if(!r || r.error){ aviso("app-aviso", "Não foi possível incluir: " + (r && r.error ? (/duplicate|unico/i.test(r.error.message) ? "o item já está neste modelo" : r.error.message) : "erro"), "erro"); return; }
      _servModeloItens.push(r.data[0]);
      aviso("app-aviso", "Item incluído no modelo.", "ok");
      renderServItensPadrao();
      return;
    }
    const tr = t.closest("tr[data-mi]");
    if(!tr) return;
    if(t.dataset.miRem){
      if(!await uiConfirmar({ titulo: "Tirar item padrão", texto: "Tirar este item do modelo? Os orçamentos já feitos não mudam.", confirmar: "Tirar", perigo: true })) return;
      const r = await sb.from("orcamento_modelo_itens").delete().eq("id", tr.dataset.mi).select("id");
      if(r.error || !(r.data || []).length){ aviso("app-aviso", "Não foi possível tirar: " + (r.error ? r.error.message : "sem permissão"), "erro"); return; }
      _servModeloItens = _servModeloItens.filter(m => m.id !== tr.dataset.mi);
      renderServItensPadrao();
      return;
    }
    if(t.dataset.miOrdem){
      const vizinho = Number(t.dataset.miOrdem) < 0 ? tr.previousElementSibling : tr.nextElementSibling;
      if(!vizinho) return;
      const a = _servModeloItens.find(m => m.id === tr.dataset.mi), b = _servModeloItens.find(m => m.id === vizinho.dataset.mi);
      if(!a || !b) return;
      let oa = b.ordem || 0, ob = a.ordem || 0;
      if(oa === ob) oa = ob + (Number(t.dataset.miOrdem) < 0 ? -1 : 1);
      const antes = a.ordem;
      if(!await servModeloGravar(a.id, { ordem: oa })) return;
      if(!await servModeloGravar(b.id, { ordem: ob })) await servModeloGravar(a.id, { ordem: antes });
      renderServItensPadrao();
    }
  });
}
ligarServItensPadrao();

function servEstruturaValores(){
  return { nome: $("serv-s-nome").value.trim(), categoria_id: $("serv-s-categoria").value || null,
    natureza: $("serv-s-natureza").value, unidade: $("serv-s-unidade").value };
}









function servEhDiretor(){
  return !!usuarioAtual && usuarioAtual.cargo === "diretor" && !(typeof ehSomenteLeitura === "function" && ehSomenteLeitura());
}

function servTagAprov(x){
  if(!x || !x.aprovacao || x.aprovacao === "aprovado") return "";
  if(x.aprovacao === "pendente") return ' <span class="tag ambar" title="Cadastrado fora da diretoria: só vale no orçamento depois de aprovado">Aguardando aprovação</span>';
  return ` <span class="tag vermelho" title="Rejeitado pela diretoria: corrija e reenvie na ficha">Rejeitado: ${esc(x.aprovacao_motivo || "sem motivo")}</span>`;
}

function servTagLinha(v, s){
  return s && s.aprovacao && s.aprovacao !== "aprovado" ? servTagAprov(s) : servTagAprov(v);
}


let _servAprovAlvo = null;
function servRenderAprovacao(v, s){
  const box = $("serv-aprovacao"); if(!box) return;
  _servAprovAlvo = null;
  const alvo = s && s.aprovacao && s.aprovacao !== "aprovado" ? { tipo: "servico", x: s }
    : v && v.aprovacao && v.aprovacao !== "aprovado" ? { tipo: "variante", x: v } : null;
  if(!alvo){ box.innerHTML = ""; return; }
  const x = alvo.x, nome = alvo.tipo === "servico" ? "Serviço" : "Variante";
  _servAprovAlvo = { tipo: alvo.tipo, id: x.id, rotulo: `${nome} ${x.codigo} — ${x.nome}` };
  const quando = x.created_at ? "cadastrado em " + dataBR(String(x.created_at).slice(0, 10)) : "";
  if(x.aprovacao === "pendente"){
    const acoes = servEhDiretor() ? [
      { id: "aprovar", texto: "Aprovar", primaria: true, title: alvo.tipo === "servico" ? "Aprovar o serviço e as variantes pendentes dele: passam a valer no orçamento" : "Aprovar a variante: passa a valer no orçamento" },
      { id: "rejeitar", texto: "Rejeitar", title: "Rejeitar com motivo: quem cadastrou recebe o aviso e pode corrigir e reenviar" }
    ] : [];
    box.innerHTML = uiFaixaSituacao([`${nome} aguardando aprovação da diretoria`, quando, "não aparece no orçamento até ser aprovado"], "aviso", { acoes });
  } else {
    const acoes = servPodeOrdenar() ? [{ id: "reenviar", texto: "Reenviar para aprovação", primaria: true, title: "Salve as correções antes: volta a aguardar a diretoria, que recebe um aviso novo" }] : [];
    box.innerHTML = uiFaixaSituacao([`${nome} rejeitado pela diretoria`, x.aprovacao_motivo ? "motivo: " + x.aprovacao_motivo : "", "corrija os campos, salve e reenvie"], "perigo", { acoes });
  }
}
async function servDecidir(acao){
  const a = _servAprovAlvo; if(!a) return;
  let rpc, args, ok;
  if(acao === "aprovar"){
    if(!await uiConfirmar({ titulo: "Aprovar", texto: `${a.rotulo} passa a valer no orçamento${a.tipo === "servico" ? ", com as variantes pendentes dele" : ""}. Quem cadastrou recebe o aviso.`, confirmar: "Aprovar" })) return;
    rpc = "servico_aprovar"; args = { p_id: a.id }; ok = "Aprovado. Quem cadastrou recebeu o aviso.";
  } else if(acao === "rejeitar"){
    const r = await uiPedirValores({ titulo: "Rejeitar", texto: `${a.rotulo}: o motivo vai para quem cadastrou, que pode corrigir e reenviar.`, confirmar: "Rejeitar",
      campos: [{ id: "motivo", rotulo: "Motivo", tipo: "textarea", obrigatorio: true }] });
    if(!r) return;
    if(r.motivo.trim().length < 3){ uiAvisar("Escreva o motivo da rejeição.", "aviso"); return; }
    rpc = "servico_rejeitar"; args = { p_id: a.id, p_motivo: r.motivo.trim() }; ok = "Rejeitado. Quem cadastrou recebeu o aviso com o motivo.";
  } else if(acao === "reenviar"){
    if(!await uiConfirmar({ titulo: "Reenviar para aprovação", texto: `${a.rotulo} volta a aguardar a diretoria, que recebe um aviso novo. Salvou as correções?`, confirmar: "Reenviar" })) return;
    rpc = "servico_reenviar"; args = { p_id: a.id }; ok = "Reenviado. A diretoria recebeu o aviso.";
  } else return;
  const varId = servEditId;
  const { error } = await sb.rpc(rpc, args);
  if(error){ uiAvisar("Não foi possível concluir: " + error.message, "perigo"); return; }
  uiAvisar(ok, "ok");
  await carregarCatalogoServicos();
  if(_servVariantes.some(x => x.id === varId)) abrirFichaServ(varId); else mostrarPainelServ();
}
$("serv-aprovacao").addEventListener("click", (e) => {
  const b = e.target.closest("[data-faixa-acao]");
  if(b) comBotaoTravado(b, () => servDecidir(b.dataset.faixaAcao));
});


async function servAbrirPorServico(servId, varId){
  await carregarCatalogoServicos();
  const v = (varId && _servVariantes.find(x => x.id === varId))
    || _servVariantes.filter(x => x.servico_id === servId).sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), "pt-BR"))[0];
  if(!v){ uiAvisar("Este serviço não tem variante que você possa abrir.", "aviso"); return; }
  abrirFichaServ(v.id);
}


function servOpcoesCategoria(){
  return _servCategorias.filter(c => c.ativo !== false).map(c => [c.id, servCatCaminho(c.id)]).sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
}
const servOpcoesUnidade = () => (typeof UNIDADES !== "undefined" ? UNIDADES : []).map(u => [u, u]);
function servPrecoLido(txt){
  const t = String(txt || "").trim();
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return t !== "" && Number.isFinite(n) && n >= 0 ? n : null;
}
function servAvisoCadastro(aprovacao, oque){
  uiAvisar(aprovacao === "pendente"
    ? `${oque} cadastrado. Aparece no orçamento depois que a diretoria aprovar; ela já recebeu o aviso.`
    : `${oque} cadastrado e já vale no orçamento.`, "ok");
}

async function servNovoServico(){
  if(!servPodeOrdenar()) return;
  const r = await uiPedirValores({ titulo: "Novo serviço", confirmar: "Cadastrar",
    texto: servEhDiretor() ? "O serviço nasce com uma variante de mesmo código e nome; outras variantes entram por Nova variante."
      : "O serviço nasce com uma variante de mesmo código e nome e só vale no orçamento depois que a diretoria aprovar.",
    campos: [
      { id: "codigo", rotulo: "Código", obrigatorio: true, placeholder: "Ex.: EXEC.HC.ESP.SERV" },
      { id: "nome", rotulo: "Nome", obrigatorio: true },
      { id: "categoria", rotulo: "Categoria", tipo: "select", obrigatorio: true, opcoes: servOpcoesCategoria() },
      { id: "natureza", rotulo: "Natureza", tipo: "select", obrigatorio: true, opcoes: Object.entries(SERV_NATUREZA) },
      { id: "unidade", rotulo: "Unidade", tipo: "select", obrigatorio: true, opcoes: servOpcoesUnidade() },
      { id: "preco", rotulo: "Preço de referência (R$)", obrigatorio: true, placeholder: "0,00" }
    ] });
  if(!r) return;
  const preco = servPrecoLido(r.preco);
  if(preco === null){ uiAvisar("Preço de referência inválido: use um número, zero ou mais.", "aviso"); return; }
  const { data, error } = await sb.rpc("servico_cadastrar", { p_codigo: r.codigo, p_nome: r.nome, p_categoria_id: r.categoria,
    p_natureza: r.natureza, p_unidade: r.unidade, p_preco: preco });
  if(error){ uiAvisar("Não foi possível cadastrar o serviço: " + error.message, "perigo"); return; }
  servAvisoCadastro(data && data.aprovacao, "Serviço");
  await carregarCatalogoServicos();
  if(data && data.variante_id) abrirFichaServ(data.variante_id);
}

async function servNovaVariante(){
  if(!servPodeOrdenar()) return;
  const servs = _servServicos.filter(s => s.aprovacao !== "rejeitado")
    .map(s => [s.id, `${s.codigo} — ${s.nome}${s.aprovacao === "pendente" ? " (aguardando aprovação)" : ""}`])
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const r = await uiPedirValores({ titulo: "Nova variante", confirmar: "Cadastrar",
    texto: servEhDiretor() ? "A variante já vale no orçamento." : "A variante só vale no orçamento depois que a diretoria aprovar.",
    campos: [
      { id: "servico", rotulo: "Serviço", tipo: "select", obrigatorio: true, opcoes: servs },
      { id: "codigo", rotulo: "Código da variante", obrigatorio: true },
      { id: "nome", rotulo: "Nome da variante", obrigatorio: true },
      { id: "unidade", rotulo: "Unidade (desta variante)", tipo: "select", opcoes: servOpcoesUnidade(), placeholder: "— a do serviço —",
        ajuda: "Vazio usa a unidade do serviço" },
      { id: "preco", rotulo: "Preço de referência (R$)", obrigatorio: true, placeholder: "0,00" }
    ] });
  if(!r) return;
  const preco = servPrecoLido(r.preco);
  if(preco === null){ uiAvisar("Preço de referência inválido: use um número, zero ou mais.", "aviso"); return; }
  const { data, error } = await sb.rpc("servico_variante_cadastrar", { p_servico_id: r.servico, p_codigo: r.codigo, p_nome: r.nome,
    p_unidade: r.unidade || null, p_preco: preco });
  if(error){ uiAvisar("Não foi possível cadastrar a variante: " + error.message, "perigo"); return; }
  servAvisoCadastro(data && data.aprovacao, "Variante");
  await carregarCatalogoServicos();
  if(data && data.id) abrirFichaServ(data.id);
}
$("btn-serv-novo").addEventListener("click", (e) => comBotaoTravado(e.currentTarget, servNovoServico));
$("btn-serv-nova-var").addEventListener("click", (e) => comBotaoTravado(e.currentTarget, servNovaVariante));
