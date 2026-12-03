

let _medFaltaRdos = { chave: "", dados: null };
let _medFaltaSeq = 0;


function medFaltaLista(m){
  const f = [], add = (chave, texto, aba, campo) => f.push({ chave, texto, aba, campo });
  if(m.status === "rejeitada") return f;
  const sinal = m.tipo === "sinal_contratual", periodica = ["quinzenal", "final"].includes(m.tipo);
  const aberta = ["rascunho", "enviada"].includes(m.status), comNota = ["aprovada", "faturada", "recebida"].includes(m.status);
  if(!m.obra) add("obra", "Escolher a obra.", "geral", "med-obra");
  if(!sinal && (!m.inicio || !m.fim)) add("periodo", "Informar o início e o fim do período.", "geral", m.inicio ? "med-fim" : "med-inicio");
  else if(!sinal && m.inicio > m.fim) add("periodo_invertido", "O início do período está depois do fim.", "geral", "med-inicio");
  const itens = m.itens || [], r = m.rdos;
  if(!itens.length){
    add("itens", "Lançar os itens." + (!sinal && r && r.total ? ` O período tem ${r.total} ${r.total === 1 ? "diário" : "diários"}: use Sugerir do período na aba Itens.` : ""), "itens");
  } else {
    const n = itens.filter(i => Number(i.quantidade) > 0 && !(Number(i.valor_unitario) > 0)).length;
    if(n) add("preco", n === 1 ? "1 item com quantidade está sem preço." : `${n} itens com quantidade estão sem preço.`, "itens");
  }
  if(aberta && periodica && m.obra && r){
    if(!r.total) add("rdo_nenhum", "Nenhum diário lançado no período.", "detalhes");
    else if(r.rascunho) add("rdo_rascunho", `${r.rascunho} de ${r.total} diários do período ainda em rascunho.`, "detalhes");
  }
  if(String(m.iss ?? "").trim() === "") add("iss", "Informar a alíquota do ISS.", "geral", "med-iss-pct");
  if(comNota){
    if(!m.nfNumero) add("nf", "Informar a nota: número, emissão e vencimento.", "geral", "med-nf-numero");
    else {
      if(!m.nfEmissao) add("nf_emissao", "Informar a emissão da nota.", "geral", "med-nf-emissao");
      if(!m.nfVencimento) add("nf_vencimento", "Informar o vencimento da nota.", "geral", "med-nf-venc");
    }
    if(m.situacaoReceb === "vencida") add("recebimento", `Nota vencida em ${dataBR(m.nfVencimento)} sem o recebimento completo.`, "recebimento");
  }
  return f;
}

function medFaltaLerFicha(){
  const v = id => ($(id)?.value || "").trim();
  return { obra: v("med-obra"), tipo: v("med-tipo") || "quinzenal", status: v("med-status") || "rascunho", data: v("med-data"), inicio: v("med-inicio"), fim: v("med-fim"),
    iss: v("med-iss-pct"), nfNumero: v("med-nf-numero"), nfEmissao: v("med-nf-emissao"), nfVencimento: v("med-nf-venc"), equip: v("med-equip"),
    itens: _medItens, situacaoReceb: _medAtual && _medAtual.id === medEditId ? medRecebSituacao({ ..._medAtual, nf_numero: v("med-nf-numero"), nf_vencimento: v("med-nf-venc") }) : "sem_nf" };
}
async function medFaltaContarRdos(m){
  if(!m.obra || !m.inicio || !m.fim || m.inicio > m.fim || !["rascunho", "enviada"].includes(m.status)) return null;
  const chave = [m.obra, m.inicio, m.fim, m.equip].join("|");
  if(_medFaltaRdos.chave === chave) return _medFaltaRdos.dados;
  const conta = (rascunho) => {
    let q = sb.from("rdo").select("id", { count: "exact", head: true }).eq("obra_id", m.obra).gte("data", m.inicio).lte("data", m.fim);
    if(m.equip) q = q.eq("equipamento_id", m.equip);
    return rascunho ? q.eq("status", "rascunho") : q;
  };
  const [t, r] = await Promise.all([conta(false), conta(true)]);
  if(t.error || r.error) return null;
  _medFaltaRdos = { chave, dados: { total: t.count || 0, rascunho: r.count || 0 } };
  return _medFaltaRdos.dados;
}
const medFaltaHTML = (lista) => `<ul class="med-falta-lista">${  lista.map(x =>
  `<li><button type="button" class="ui-link" data-med-falta-aba="${esc(x.aba)}" data-med-falta-campo="${esc(x.campo || "")}">${esc(x.texto)}</button></li>`).join("")}</ul>`;


async function medFaltaAtualizar(){
  const naFicha = $("med-falta"), naAjuda = $("ast-med-falta"), seq = ++_medFaltaSeq, id = medEditId;
  const ajuda = !!naAjuda && typeof _astContexto !== "undefined" && !!id && _astContexto?.registro_tipo === "medicao" && _astContexto?.registro_id === id && !_astSomenteLeitura;
  if(naAjuda && !ajuda){ naAjuda.hidden = true; naAjuda.innerHTML = ""; }
  if(!naFicha || $("med-ficha")?.style.display === "none") return;
  const m = medFaltaLerFicha();
  m.rdos = await medFaltaContarRdos(m);
  if(seq !== _medFaltaSeq || id !== medEditId) return;
  const lista = medFaltaLista(m), extra = lista.length === 1 ? "1 ponto" : `${lista.length} pontos`;
  naFicha.hidden = !lista.length;
  naFicha.innerHTML = lista.length ? uiSecao("", "O que falta", medFaltaHTML(lista), extra) : "";
  if(ajuda){
    naAjuda.hidden = false;
    naAjuda.innerHTML = uiSecao("", "O que falta nesta medição", lista.length ? medFaltaHTML(lista) : uiVazio("Nada falta nesta medição."), lista.length ? extra : "");
  }
}
function medFaltaIr(e){
  const b = e.target.closest("[data-med-falta-aba]");
  if(!b) return;
  ativarTabMed(b.dataset.medFaltaAba);
  const campo = b.dataset.medFaltaCampo && $(b.dataset.medFaltaCampo);
  if(campo){ campo.scrollIntoView({ block: "center" }); campo.focus(); }
}
function ligarMedicaoFalta(){
  $("med-falta")?.addEventListener("click", medFaltaIr);
  $("ast-med-falta")?.addEventListener("click", medFaltaIr);
  $("med-ficha")?.addEventListener("change", debounce(medFaltaAtualizar));
}
if(typeof document !== "undefined"){
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarMedicaoFalta);
  else ligarMedicaoFalta();
}
