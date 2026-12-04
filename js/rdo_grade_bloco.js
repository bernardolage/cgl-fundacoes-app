











const RGB_COLS = ["h_inicial", "h_final", "descricao", "categoria", "tipo", "estaca", "diametro", "inicial", "final", "inclinacao",
  "solo", "ferramenta", "sacos", "volume", "pressao", "boletim", "operador"];
const RGB_PASSOS = 50;



function rgbLivre(l, campo){
  const prod = l.categoria === "producao";
  if(["tipo", "estaca", "diametro", "inclinacao", "boletim", "operador"].includes(campo)) return prod;
  if(["inicial", "final", "solo", "ferramenta"].includes(campo)) return prod && (l.tipo === "prof" || l.tipo === "ref");
  if(["sacos", "volume", "pressao"].includes(campo)) return prod && l.tipo === "sim";
  return true;
}
const rgbBloco = (a, f) => ({ l1: Math.min(a.l, f.l), l2: Math.max(a.l, f.l), c1: Math.min(a.c, f.c), c2: Math.max(a.c, f.c) });
const rgbTamanho = (b) => b ? (b.l2 - b.l1 + 1) * (b.c2 - b.c1 + 1) : 0;


function rgbTexto(campo, v, operadores){
  if(v == null || v === "") return "";
  if(campo === "categoria") return RGD_CATEGORIAS[v] || "";
  if(campo === "tipo") return RGD_TIPOS[v] || "";
  if(campo === "ferramenta") return RGD_FERRAMENTAS[v] || "";
  if(campo === "operador") return (operadores || {})[v] || "";
  return RGD_NUMERICAS.includes(campo) ? rgdTxtNum(v) : String(v).replace(/[\t\r\n]+/g, " ");
}
function rgbCopiar(linhas, b, operadores){
  return linhas.slice(b.l1, b.l2 + 1).map(l => RGB_COLS.slice(b.c1, b.c2 + 1)
    .map(c => rgbLivre(l, c) ? rgbTexto(c, l[c], operadores) : "").join("\t")).join("\n");
}

function rgbValor(campo, texto, operadores){
  const t = String(texto ?? "").trim();
  if(!t) return { v: null };
  let v = t;
  if(campo === "h_inicial" || campo === "h_final") v = rgdHora(t) || undefined;
  else if(RGD_NUMERICAS.includes(campo)){ v = rgdNum(t); if(Number.isNaN(v)) v = undefined; }
  else if(campo === "categoria") v = rgdCategoria(t) ?? undefined;
  else if(campo === "tipo") v = rgdTipo(t) ?? undefined;
  else if(campo === "ferramenta") v = rgdFerramenta(t);
  else if(campo === "operador"){
    const ids = Object.keys(operadores || {}).filter(id => rgdChave(operadores[id]) === rgdChave(t));
    v = ids.length === 1 ? ids[0] : undefined;
  }
  return v === undefined ? { erro: `"${t}" não serve em ${campo === "operador" ? "operador (escolha quem está na equipe)" : RGD_ROTULO[campo] || campo}` } : { v };
}

function rgbPor(linhas, i, campo, v){
  const l = linhas[i];
  l[campo] = v;
  if(["inicial", "final", "solo", "ferramenta"].includes(campo)) delete l._semTrecho;
  if(campo === "categoria" && v !== "producao") l.tipo = null;
  if(campo === "boletim" || campo === "operador") rgdPropagar(linhas, i, campo);
  if(campo === "estaca" && v){
    const irma = linhas.find((x, j) => j !== i && x.categoria === "producao" && rgdChaveExec(x) === rgdChaveExec(l));
    if(irma){ l.boletim = irma.boletim; l.operador = irma.operador; }
  }
}

function rgbColar(linhas, bloco, texto, operadores){
  const cel = String(texto ?? "").replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").map(x => x.split("\t"));
  const largura = Math.max(...cel.map(x => x.length)), altB = bloco.l2 - bloco.l1 + 1, larB = bloco.c2 - bloco.c1 + 1;
  const alt = altB % cel.length === 0 ? Math.max(altB, cel.length) : cel.length;
  const lar = larB % largura === 0 ? Math.max(larB, largura) : largura;
  const out = { linhas: linhas.map(l => ({ ...l })), erros: [], puladas: 0, bloco: null };
  for(let i = 0; i < alt; i++){
    const n = bloco.l1 + i, origem = cel[i % cel.length];
    while(out.linhas.length <= n){
      const ant = out.linhas[out.linhas.length - 1], cat = RGB_COLS.indexOf("categoria"), tipo = RGB_COLS.indexOf("tipo");
      out.linhas.push({ ...rgdLinhaVazia(), categoria: ant && bloco.c1 > cat ? ant.categoria : null, tipo: ant && bloco.c1 > tipo ? ant.tipo : null,
        boletim: null, operador: null, _nova: true });
    }
    for(let j = 0; j < lar && bloco.c1 + j < RGB_COLS.length; j++){
      const campo = RGB_COLS[bloco.c1 + j], t = origem[j % largura] ?? "";
      if(!rgbLivre(out.linhas[n], campo)){ if(t.trim()) out.puladas++; continue; }
      const r = rgbValor(campo, t, operadores);
      if(r.erro) out.erros.push(`Linha ${n + 1}: ${r.erro}.`);
      else rgbPor(out.linhas, n, campo, r.v);
    }
  }
  out.bloco = { l1: bloco.l1, l2: bloco.l1 + alt - 1, c1: bloco.c1, c2: Math.min(bloco.c1 + lar, RGB_COLS.length) - 1 };
  return out;
}

function rgbPreencher(linhas, b, celula){
  const out = linhas.map(l => ({ ...l })), campo = RGB_COLS[celula.c], v = linhas[celula.l][campo] ?? null;
  let n = 0;
  for(let i = b.l1; i <= b.l2; i++) if(i !== celula.l && rgbLivre(out[i], campo)){ rgbPor(out, i, campo, v); n++; }
  return { linhas: out, n };
}
function rgbLimpar(linhas, b){
  const out = linhas.map(l => ({ ...l }));
  for(let i = b.l1; i <= b.l2; i++) for(let j = b.c2; j >= b.c1; j--)
    if(rgbLivre(out[i], RGB_COLS[j])) rgbPor(out, i, RGB_COLS[j], null);
  return out;
}


const rgbCopia = (linhas) => linhas.map(l => ({ ...l }));
const rgbHistNovo = (linhas) => ({ estados: [rgbCopia(linhas)], pos: 0 });
function rgbHistMarcar(h, linhas){
  if(JSON.stringify(h.estados[h.pos]) === JSON.stringify(linhas)) return false;
  h.estados = [...h.estados.slice(0, h.pos + 1), rgbCopia(linhas)].slice(-(RGB_PASSOS + 1));
  h.pos = h.estados.length - 1;
  return true;
}
function rgbHistAndar(h, passo){
  const p = h.pos + passo;
  if(p < 0 || p >= h.estados.length) return null;
  h.pos = p;
  return rgbCopia(h.estados[p]);
}


let _rgbHist = rgbHistNovo([]);
let _rgbSel = null;
let _rgbArrasto = null;
let _rgbTrocando = false;
let _rgbCopiado = "";

const rgbOperadores = () => Object.fromEntries(_rdoFuncs.map(f => [f.id, f.nome]));

function rgbOperadoresDoDia(){
  const nomes = rgbOperadores(), ids = new Set(_rdoEquipe.filter(e => e.funcionario_id && !rdoStatusDia(e.status_dia)?.aus).map(e => e.funcionario_id));
  _rgdLinhas.forEach(l => { if(l.operador) ids.add(l.operador); });
  return Object.fromEntries([...ids].filter(id => nomes[id]).map(id => [id, nomes[id]]));
}
function rgbCelula(el){
  const td = el?.closest?.("#rgd-corpo td"), idx = td?.parentElement.dataset.idx;
  if(!td || idx == null) return null;
  const campo = td.querySelector("[data-campo]")?.dataset.campo || (td.classList.contains("rgd-local") ? "estaca" : null);
  return campo ? { l: Number(idx), c: RGB_COLS.indexOf(campo) } : null;
}
const rgbCampo = (p) => $("rgd-corpo")?.querySelector(`tr[data-idx="${p.l}"] [data-campo="${RGB_COLS[p.c]}"]`);
const rgbAtual = () => _rgbSel ? rgbBloco(_rgbSel.a, _rgbSel.f) : null;

function rgbPintar(){
  const tb = $("rgd-corpo");
  if(!tb) return;
  const b = rgbAtual();
  tb.querySelectorAll("td.rgb-sel").forEach(td => td.classList.remove("rgb-sel"));
  if(rgbTamanho(b) < 2) return;
  for(let i = b.l1; i <= b.l2; i++) for(let j = b.c1; j <= b.c2; j++) rgbCampo({ l: i, c: j })?.closest("td").classList.add("rgb-sel");
}
function rgbSelecionar(a, f){ _rgbSel = a && f ? { a, f } : null; rgbPintar(); }


function rgbIniciar(){ _rgbHist = rgbHistNovo(_rgdLinhas); _rgbSel = null; _rgbArrasto = null; }

function rgbMarcar(){ rgbHistMarcar(_rgbHist, _rgdLinhas); }

function rgbTrocarLinhas(linhas, foco, bloco){

  _rgbTrocando = true;
  document.activeElement?.closest?.("#rgd-corpo") && document.activeElement.blur();
  _rgbTrocando = false;
  _rgdLinhas = linhas;
  _rgdErrosTexto = [];
  renderGradeRDO();
  rgdAplicar();
  if(foco && linhas.length){
    const l = Math.min(foco.l, linhas.length - 1), campo = rgbCampo({ l, c: foco.c });
    (campo && !campo.disabled ? campo : rgbCampo({ l, c: 0 }))?.focus();
  }
  if(bloco) rgbSelecionar({ l: bloco.l1, c: bloco.c1 }, { l: bloco.l2, c: bloco.c2 });
}
function rgbDesfazer(passo, foco){
  rgbMarcar();
  const linhas = rgbHistAndar(_rgbHist, passo);
  if(linhas) rgbTrocarLinhas(linhas, foco, null);
}


function rgbAoColar(texto, el){
  const p = rgbCelula(el);
  if(!p) return false;
  const limpo = texto.replace(/\r\n?/g, "\n").replace(/\n$/, ""), varias = /[\t\n]/.test(limpo);
  const b = rgbTamanho(rgbAtual()) > 1 ? rgbAtual() : { l1: p.l, l2: p.l, c1: p.c, c2: p.c };
  if(!varias && rgbTamanho(b) < 2) return null;
  if(varias && limpo !== _rgbCopiado){
    if(rgdEhTextoCorrido(limpo)) return false;
    const primeira = limpo.split("\n")[0].split("\t");
    if(primeira.length >= 8 || primeira.map(rgdChave).some(k => k === "inicio" || k === "horainicio")) return false;
  }
  const r = rgbColar(_rgdLinhas, b, limpo, rgbOperadoresDoDia());
  if(r.erros.length){ _rgdErrosTexto = r.erros.slice(0, 12); rgdRenderAvisos(); $("rgd-avisos")?.scrollIntoView({ block: "nearest" }); return true; }
  rgbTrocarLinhas(r.linhas, p, r.bloco);
  if(r.puladas) aviso("app-aviso", `${r.puladas} célula(s) ficaram de fora: a coluna não vale para a categoria ou o tipo da linha.`, "atencao");
  return true;
}

function rgbTecla(ev){
  const el = ev.target.closest?.(".rgd-c"), p = rgbCelula(el);
  if(!p) return;
  const ctrl = ev.ctrlKey || ev.metaKey, k = String(ev.key).toLowerCase(), b = rgbAtual(), temBloco = rgbTamanho(b) > 1;
  const pega = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
  if(ctrl && !ev.altKey && (k === "z" || k === "y")){ pega(); rgbDesfazer(k === "y" || ev.shiftKey ? 1 : -1, p); return; }
  if(ctrl && k === "enter"){
    pega();
    el.dispatchEvent(new Event("change", { bubbles: true }));
    if(!temBloco) return;
    const r = rgbPreencher(_rgdLinhas, b, p);
    if(r.n) rgbTrocarLinhas(r.linhas, p, b);
    return;
  }
  if(k === "enter" && ev.shiftKey && !ctrl && !ev.altKey){
    pega();
    el.dispatchEvent(new Event("change", { bubbles: true }));
    for(let l = p.l - 1; l >= 0; l--){ const x = rgbCampo({ l, c: p.c }); if(x && !x.disabled){ x.focus(); break; } }
    return;
  }
  if(k === "escape"){
    if(temBloco){ pega(); rgbSelecionar(null); return; }
    const antes = _rgbHist.estados[_rgbHist.pos][p.l], campo = RGB_COLS[p.c];
    if(!antes || JSON.stringify(_rgbHist.estados[_rgbHist.pos]) === JSON.stringify(_rgdLinhas)) return;
    pega();
    rgbTrocarLinhas(rgbCopia(_rgbHist.estados[_rgbHist.pos]), { l: p.l, c: RGB_COLS.indexOf(campo) }, null);
    return;
  }
  if(k === "delete" && temBloco && !ctrl){ pega(); rgbTrocarLinhas(rgbLimpar(_rgdLinhas, b), p, b); return; }
  const anda = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }[k];
  if(!anda || !ev.shiftKey || ctrl || ev.altKey) return;
  if(!temBloco && anda[1] && el.tagName === "INPUT"){
    const ponta = anda[1] < 0 ? el.selectionStart : el.selectionEnd, tudo = el.selectionStart === 0 && el.selectionEnd === el.value.length;
    if(!tudo && ponta !== (anda[1] < 0 ? 0 : el.value.length)) return;
  }
  pega();
  const f = _rgbSel ? _rgbSel.f : p;
  rgbSelecionar(_rgbSel ? _rgbSel.a : p, { l: Math.min(Math.max(f.l + anda[0], 0), _rgdLinhas.length - 1), c: Math.min(Math.max(f.c + anda[1], 0), RGB_COLS.length - 1) });
}

function ligarGradeBloco(){
  const tb = $("rgd-corpo");
  if(!tb || tb.dataset.bloco) return;
  tb.dataset.bloco = "1";
  tb.addEventListener("keydown", rgbTecla, true);
  tb.addEventListener("change", (ev) => { if(_rgbTrocando) ev.stopImmediatePropagation(); }, true);
  tb.addEventListener("focusin", () => { if(!_rgbArrasto) rgbSelecionar(null); });
  tb.addEventListener("mousedown", (ev) => {
    if(ev.button) return;
    const p = rgbCelula(ev.target), foco = rgbCelula(document.activeElement);
    if(!p) return;
    if(ev.shiftKey && foco){ ev.preventDefault(); rgbSelecionar(foco, p); return; }
    rgbSelecionar(null);
    _rgbArrasto = p;
  });
  tb.addEventListener("mouseover", (ev) => {
    if(!_rgbArrasto || !(ev.buttons & 1)) return;
    const p = rgbCelula(ev.target);
    if(!p || (p.l === _rgbArrasto.l && p.c === _rgbArrasto.c && !_rgbSel)) return;
    window.getSelection()?.removeAllRanges();
    rgbSelecionar(_rgbArrasto, p);
  });
  document.addEventListener("mouseup", () => {
    const ini = _rgbArrasto;
    if(ini && _rgbSel && !rgbCelula(document.activeElement)){
      const c = RGB_COLS.findIndex((x, j) => rgbCampo({ l: ini.l, c: j }) && !rgbCampo({ l: ini.l, c: j }).disabled);
      if(c >= 0) rgbCampo({ l: ini.l, c }).focus();
    }
    _rgbArrasto = null;
  });
  tb.addEventListener("copy", (ev) => {
    const b = rgbAtual();
    if(rgbTamanho(b) < 2) return;
    ev.preventDefault();
    _rgbCopiado = rgbCopiar(_rgdLinhas, b, rgbOperadores());
    ev.clipboardData.setData("text/plain", _rgbCopiado);
  });
}
if(typeof document !== "undefined" && document.addEventListener && typeof window !== "undefined")
  document.addEventListener("DOMContentLoaded", ligarGradeBloco);
