


















const histEl = (ctx, nome) => ctx.cont.querySelector(`[data-hist="${nome}"]`);
let _histUser = null;
let _histUsuarios = null;
let _histMencoesPendentes = null;
const HIST_MENCAO_MAX = 8;


const HIST_CAMPOS = {
  tipo_pessoa:"Tipo de pessoa", nome:"Nome / Razão social", razao_social:"Razão social",
  nome_fantasia:"Nome fantasia", cpf_cnpj:"CPF / CNPJ", inscricao_estadual:"Inscrição estadual",
  email:"E-mail", telefone:"Telefone", contato_nome:"Pessoa de contato", categoria:"Categoria",
  cep:"CEP", logradouro:"Logradouro", numero:"Número", complemento:"Complemento",
  bairro:"Bairro", cidade:"Cidade", uf:"UF", observacoes:"Observações", ativo:"Situação (ativo)",

  status:"Status", fornecedor_id:"Fornecedor", frete:"Frete", desconto:"Desconto",
  condicao_pagamento:"Condição de pagamento", previsao_entrega:"Previsão de entrega", tipo_compra:"Tipo de compra",
  obra_id:"Obra", equipamento_id:"TAG", centro_custo_id:"Centro de custo", compra_emergencial:"Compra emergencial",
  documento_auxiliar:"Nº do documento auxiliar", nf_informada:"NF informada",
  data_inicio:"Início"
};
const histCampoLabel = (c) => HIST_CAMPOS[c] || c || "campo";


async function histUsuario(){
  if(_histUser) return _histUser;
  const { data:{ user } } = await sb.auth.getUser();
  if(!user){ _histUser = { id:null, nome:null }; return _histUser; }
  const { data:perfil } = await sb.from("profiles").select("nome").eq("id",user.id).single();
  _histUser = { id:user.id, nome: perfil ? perfil.nome : user.email };
  return _histUser;
}


function histQuando(iso){
  const d = new Date(iso);
  if(isNaN(d)) return "";
  const p = (n)=>String(n).padStart(2,"0");
  return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}



const histNorm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const histCargoLabel = (cargo) => (typeof CARGOS !== "undefined" && CARGOS && CARGOS[cargo]) || cargo || "";

async function histUsuariosAtivos(){
  if(_histUsuarios) return _histUsuarios;
  const { data, error } = await sb.from("profiles").select("id,nome,cargo").eq("ativo", true).order("nome");
  _histUsuarios = error ? [] : (data || []).filter(p => p.nome);
  return _histUsuarios;
}

function histMencoesPendentesDefinir(ids){
  _histMencoesPendentes = new Set((ids || []).filter(Boolean));
}

function histTrechoMencao(ta){
  const antes = ta.value.slice(0, ta.selectionStart || 0);
  const m = antes.match(/(^|[\s(])@([^\n@]{0,30})$/);
  return m ? { prefixo: m[2], inicio: antes.length - m[2].length - 1 } : null;
}
async function histAtualizarPicker(ctx){
  const ta = histEl(ctx, "texto"), lista = histEl(ctx, "mencoes");
  if(!ta || !lista) return;
  const trecho = histTrechoMencao(ta);
  if(!trecho){ histFecharPicker(ctx); return; }
  const usuarios = await histUsuariosAtivos();
  const u = await histUsuario();
  const pref = histNorm(trecho.prefixo);

  const achados = usuarios.filter(p => p.id !== u.id && (histNorm(p.nome).startsWith(pref) || histNorm(p.nome).split(/\s+/).some(w => w.startsWith(pref))))
    .slice(0, HIST_MENCAO_MAX);
  if(!achados.length){
    lista.innerHTML = `<div class="resultado-item vazio">Ninguém com "${esc(trecho.prefixo)}"</div>`;
    lista.style.display = ""; ctx.pickIdx = -1; return;
  }
  ctx.pickIdx = 0;
  lista.innerHTML = achados.map((p, i) => `<div class="resultado-item${i === 0 ? " ativo" : ""}" data-id="${esc(p.id)}" data-nome="${esc(p.nome)}">${esc(p.nome)} <span class="meta">· ${esc(histCargoLabel(p.cargo))}</span></div>`).join("");
  lista.style.display = "";
}
function histFecharPicker(ctx){
  const lista = histEl(ctx, "mencoes");
  if(lista){ lista.style.display = "none"; lista.innerHTML = ""; }
  ctx.pickIdx = -1;
}
const histPickItens = (ctx) => [...(histEl(ctx, "mencoes")?.querySelectorAll(".resultado-item[data-id]") || [])];
function histPickerMover(ctx, delta){
  const itens = histPickItens(ctx);
  if(!itens.length) return false;
  ctx.pickIdx = (ctx.pickIdx + delta + itens.length) % itens.length;
  itens.forEach((el, i) => el.classList.toggle("ativo", i === ctx.pickIdx));
  itens[ctx.pickIdx].scrollIntoView({ block: "nearest" });
  return true;
}

function histEscolherMencao(ctx, id, nome){
  const ta = histEl(ctx, "texto");
  if(!ta || !id || !nome) return;
  const trecho = histTrechoMencao(ta);
  const fim = ta.selectionStart || ta.value.length;
  const inicio = trecho ? trecho.inicio : fim;
  const marca = "@" + nome + " ";
  ta.value = ta.value.slice(0, inicio) + marca + ta.value.slice(fim);
  const pos = inicio + marca.length;
  ta.setSelectionRange(pos, pos);
  ctx.mencoes.set(nome, id);
  histFecharPicker(ctx);
  ta.focus();
}
function histPickerEscolherAtivo(ctx){
  const itens = histPickItens(ctx);
  const el = itens[ctx.pickIdx >= 0 ? ctx.pickIdx : 0];
  if(!el) return false;
  histEscolherMencao(ctx, el.dataset.id, el.dataset.nome);
  return true;
}

function histMencionadosNoTexto(ctx, txt){
  return [...ctx.mencoes].filter(([nome]) => txt.includes("@" + nome)).map(([, id]) => id);
}

async function histMarcarMencoesLidas(entidade, registroId){
  if(!registroId) return;
  if(_histMencoesPendentes && !_histMencoesPendentes.has(registroId)) return;
  const { data, error } = await sb.rpc("chatter_mencoes_marcar_lidas", { p_entidade: entidade, p_registro_id: registroId });
  if(error || !(Number(data) > 0)) return;
  if(_histMencoesPendentes) _histMencoesPendentes.delete(registroId);
  if(typeof dashCarregarFila === "function") dashCarregarFila();
}


async function montarHistorico(entidade, registroId, containerId){
  const cont = $(containerId);
  if(!cont) return;
  const ctx = { entidade, registroId, cont, mencoes: new Map(), pickIdx: -1 };
  cont.style.display = "block";
  cont.innerHTML = `
    <h3 style="margin-top:22px;">Histórico</h3>
    <div class="hist-compositor">
      <div class="hist-abas">
        <button type="button" class="hist-aba ativo" data-tipo="nota">Nota interna</button>
        <button type="button" class="hist-aba" data-tipo="comunicacao">Comunicação</button>
      </div>
      <div class="hist-mencoes-wrap">
        <textarea data-hist="texto" aria-label="Nova mensagem no histórico" placeholder="Escreva uma nota interna... (@ menciona alguém)"></textarea>
        <div data-hist="mencoes" class="autocomplete-lista" style="display:none;"></div>
      </div>
      <div class="hist-compositor-acoes">
        <span class="meta">Digite <strong>@</strong> para mencionar um usuário: ele recebe o aviso na Sala de Comando.</span>
        <button type="button" class="btn" data-hist="publicar">Publicar</button>
      </div>
    </div>
    <div data-hist="timeline" class="hist-timeline"><p class="vazio">Carregando histórico...</p></div>
  `;
  cont.querySelectorAll(".hist-aba").forEach(b=>{
    b.addEventListener("click", ()=>{
      cont.querySelectorAll(".hist-aba").forEach(x=>x.classList.remove("ativo"));
      b.classList.add("ativo");
      histEl(ctx, "texto").placeholder = b.dataset.tipo === "comunicacao"
        ? "Registre uma comunicação (e-mail, contato, ligação)... (@ menciona alguém)"
        : "Escreva uma nota interna... (@ menciona alguém)";
    });
  });
  const btnPub = histEl(ctx, "publicar");
  btnPub.addEventListener("click", () => comBotaoTravado(btnPub, () => histPublicar(ctx)));

  const ta = histEl(ctx, "texto"), lista = histEl(ctx, "mencoes");
  ta.addEventListener("input", () => histAtualizarPicker(ctx));
  ta.addEventListener("click", () => histAtualizarPicker(ctx));
  ta.addEventListener("blur", () => setTimeout(() => histFecharPicker(ctx), 150));
  ta.addEventListener("keydown", (e) => {
    if(!lista || lista.style.display === "none") return;
    if(e.key === "ArrowDown"){ if(histPickerMover(ctx, 1)) e.preventDefault(); }
    else if(e.key === "ArrowUp"){ if(histPickerMover(ctx, -1)) e.preventDefault(); }
    else if(e.key === "Enter" || e.key === "Tab"){ if(histPickerEscolherAtivo(ctx)) e.preventDefault(); }
    else if(e.key === "Escape"){ histFecharPicker(ctx); e.preventDefault(); }
  });
  lista.addEventListener("mousedown", (e) => e.preventDefault());
  lista.addEventListener("click", (e) => {
    const el = e.target.closest(".resultado-item[data-id]");
    if(el) histEscolherMencao(ctx, el.dataset.id, el.dataset.nome);
  });
  await histCarregarTimeline(ctx);
  histMarcarMencoesLidas(entidade, registroId);
}


function ocultarHistorico(containerId){
  const c = $(containerId);
  if(c){ c.style.display = "none"; c.innerHTML = ""; }
}


async function histMencoesDoRegistro(entidade, registroId){
  const { data, error } = await sb.from("chatter_mencoes").select("mensagem_id,mencionado_id").eq("entidade", entidade).eq("registro_id", registroId);
  if(error || !data || !data.length) return {};
  const ids = [...new Set(data.map(m => m.mencionado_id))];
  const nomes = {};
  (_histUsuarios || []).forEach(p => { nomes[p.id] = p.nome; });
  const faltam = ids.filter(id => !nomes[id]);
  if(faltam.length){
    const { data: perfis } = await sb.from("profiles").select("id,nome").in("id", faltam);
    (perfis || []).forEach(p => { nomes[p.id] = p.nome; });
  }
  const porMsg = {};
  data.forEach(m => { if(nomes[m.mencionado_id]) (porMsg[m.mensagem_id] = porMsg[m.mensagem_id] || []).push(nomes[m.mencionado_id]); });
  return porMsg;
}


async function histCarregarTimeline(ctx){
  const { entidade, registroId } = ctx;
  const tl = histEl(ctx, "timeline");
  if(!tl) return;
  const [logR, msgR, mencoes] = await Promise.all([
    sb.from("registros_log").select("*")
      .eq("entidade",entidade).eq("registro_id",registroId),
    sb.from("registros_mensagens").select("*")
      .eq("entidade",entidade).eq("registro_id",registroId),
    histMencoesDoRegistro(entidade, registroId)
  ]);
  if(logR.error || msgR.error){
    tl.innerHTML = `<p class="vazio">Não foi possível ler o histórico: ${esc((logR.error || msgR.error).message)}</p>`;
    return;
  }
  const eventos = [];
  (logR.data||[]).forEach(l => eventos.push({ kind:"log", ...l }));
  (msgR.data||[]).forEach(m => eventos.push({ kind:"msg", ...m }));
  eventos.sort((a,b)=> new Date(b.criado_em) - new Date(a.criado_em));

  if(!eventos.length){
    tl.innerHTML = `<p class="vazio">Nada registrado ainda. Alterações e mensagens aparecerão aqui.</p>`;
    return;
  }
  tl.innerHTML = eventos.map(ev=>{
    const autor  = esc(ev.autor_nome || "Sistema");
    const quando = histQuando(ev.criado_em);
    if(ev.kind === "msg"){
      const tag = ev.tipo === "comunicacao"
        ? '<span class="tag azul">Comunicação</span>'
        : '<span class="tag ambar">Nota interna</span>';


      let texto = linkificarCodigos(esc(ev.texto)).replace(/\n/g,"<br>");
      (mencoes[ev.id] || []).forEach(nome => {
        texto = texto.split(esc("@" + nome)).join(`<span class="tag azul">@${esc(nome)}</span>`);
      });
      return `<div class="hist-item hist-msg">
        <div class="hist-item-topo"><strong>${autor}</strong> ${tag}<span class="hist-quando">${esc(quando)}</span></div>
        <div class="hist-item-corpo">${  texto}</div>
      </div>`;
    }
    let corpo;
    if(ev.tipo === "criacao"){
      corpo = `<em>Cadastro criado.</em>`;
    } else {
      const de   = (ev.valor_anterior!=null && ev.valor_anterior!=="") ? esc(ev.valor_anterior) : "—";
      const para = (ev.valor_novo!=null && ev.valor_novo!=="") ? esc(ev.valor_novo) : "—";
      corpo = `<strong>${esc(histCampoLabel(ev.campo))}:</strong> ${de} <span class="hist-seta">&rarr;</span> ${para}`;
    }
    return `<div class="hist-item hist-log">
      <div class="hist-item-topo"><strong>${autor}</strong><span class="hist-quando">${esc(quando)}</span></div>
      <div class="hist-item-corpo">${  corpo}</div>
    </div>`;
  }).join("");
  if(typeof resolverCodigosDoc === "function") resolverCodigosDoc(tl);
}


const histRpcAusente = (err) => /PGRST202|42883|Could not find the function|schema cache/i.test(String(err?.message || "") + " " + String(err?.code || ""));


async function histPublicar(ctx){
  const campo = histEl(ctx, "texto");
  const txt = (campo.value||"").trim();
  if(!txt){ aviso("app-aviso","Escreva uma mensagem antes de publicar.","erro"); return; }
  const aba = ctx.cont.querySelector(".hist-aba.ativo");
  const tipo = aba ? aba.dataset.tipo : "nota";
  const mencionados = histMencionadosNoTexto(ctx, txt);
  let { error } = await sb.rpc("chatter_publicar", {
    p_entidade: ctx.entidade, p_registro_id: ctx.registroId, p_tipo: tipo, p_texto: txt, p_mencionados: mencionados
  });
  if(error && histRpcAusente(error)){

    const u = await histUsuario();
    ({ error } = await sb.from("registros_mensagens").insert({
      entidade:    ctx.entidade,
      registro_id: ctx.registroId,
      tipo,
      texto:       txt,
      autor_id:    u.id,
      autor_nome:  u.nome
    }));
    if(!error && mencionados.length) aviso("app-aviso","Mensagem publicada. Menções entram depois da atualização do banco.","ok");
  }
  if(error){ aviso("app-aviso","Não foi possível publicar a mensagem: "+error.message,"erro"); return; }
  campo.value = "";
  ctx.mencoes = new Map();
  histFecharPicker(ctx);
  await histCarregarTimeline(ctx);
}
