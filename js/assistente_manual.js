




const AST_MANUAL_TITULO = "Como usar a Ajuda";
const AST_MANUAL = [
  { titulo: "Onde fica", itens: [
    "O botão Ajuda fica no alto de qualquer tela, com o logo da CGL. No celular ele abre em tela cheia.",
    "Abra a Ajuda na tela em que está a dúvida: ela já sabe qual é a tela e o registro abertos." ] },
  { titulo: "O que ela faz", itens: [
    "Responde dúvidas de uso: onde fica uma tela, como lançar, o que significa um status.",
    "Monta o chamado com você quando algo não funciona ou falta no sistema.",
    "Avisa quando um chamado está esperando a sua resposta." ] },
  { titulo: "Como perguntar", itens: [
    "Escreva como falaria com um colega e diga o que quer fazer. Exemplo: \"Como lanço uma estaca refurada na obra 8350?\"",
    "Você também pode falar, pelo botão do microfone, e conferir o texto antes de enviar.",
    "Para mostrar a tela, cole um print com Ctrl+V ou use o botão de anexar. São até 5 por conversa.",
    "Use \"Nova conversa\" para mudar de assunto." ] },
  { titulo: "Como abrir um chamado", itens: [
    "Conte o que aconteceu. A Ajuda pergunta o que faltar: como você faz hoje, onde trava e um exemplo real.",
    "Dê um exemplo com número: a obra, o pedido, a medição ou a nota. É o que mais acelera a solução.",
    "No fim aparece o resumo. Confira, corrija o que precisar e clique em \"Abrir chamado\". Só então ele é enviado.",
    "Se já existir um chamado parecido, ela mostra, e você pode comentar nele em vez de abrir outro.",
    "Se preferir o formulário, sem conversa, use \"Sem assistente\"." ] },
  { titulo: "Como acompanhar", itens: [
    "O andamento fica em Chamados, com as respostas e os anexos.",
    "Quando alguém precisa de você, a Ajuda mostra um aviso. Em \"Responder agora\" dá para responder ali mesmo." ] },
  { titulo: "O que ela não faz", itens: [
    "Não grava, não aprova e não altera nada por você: quem confere e salva é sempre a pessoa.",
    "Não consulta valores, saldos nem dados dos registros.",
    "Pode errar. Na dúvida, confira na tela ou abra um chamado." ] },
  { titulo: "Cuidado com dados pessoais", itens: [
    "Nunca escreva nem mostre em print CPF, conta bancária, salário, senha ou dado de saúde. Corte essa parte antes de anexar." ] }
];

function astManualHTML(){
  return `<div class="ast-manual">${AST_MANUAL.map(s =>
    `<section><h3>${esc(s.titulo)}</h3><ul>${s.itens.map(i => `<li>${esc(i)}</li>`).join("")}</ul></section>`).join("")}</div>`;
}

async function astManualPDF(){
  const pdf = await pdfNovoDocumento();
  const X = 18, LARG = 174, FIM = 276;
  let y = 20;
  const linha = (txt, tam, negrito, recuo, depois) => {
    pdf.setFont("helvetica", negrito ? "bold" : "normal"); pdf.setFontSize(tam);
    const passo = tam * 0.48;
    pdf.splitTextToSize(pdfTextoWinAnsi(txt), LARG - recuo).forEach(t => {
      if(y > FIM){ pdf.addPage("a4", "portrait"); y = 20; }
      pdf.text(t, X + recuo, y); y += passo;
    });
    y += depois;
  };
  pdf.setTextColor(30);
  linha("CGL Fundações", 10, false, 0, 1);
  linha(AST_MANUAL_TITULO, 18, true, 0, 4);
  AST_MANUAL.forEach(s => {
    if(y > FIM - 16){ pdf.addPage("a4", "portrait"); y = 20; }
    linha(s.titulo, 13, true, 0, 1);
    s.itens.forEach(i => linha("• " + i, 10.5, false, 3, 1.2));
    y += 3;
  });
  const n = pdf.getNumberOfPages();
  for(let p = 1; p <= n; p++){
    pdf.setPage(p); pdf.setFont("helvetica", "normal"); pdf.setFontSize(8);
    pdf.text(pdfTextoWinAnsi(`Gerado em ${dataBR(hojeISO())} · página ${p} de ${n}`), X, 288);
  }
  pdf.save("Como usar a Ajuda - CGL.pdf");
}

async function abrirManualAssistente(){
  const acao = await uiModal({ titulo: AST_MANUAL_TITULO, largura: "m", corpoHTML: astManualHTML(),
    acoes: [{ id: "fechar", texto: "Fechar" }, { id: "pdf", texto: "Baixar em PDF", primaria: true }] });
  if(acao !== "pdf") return;
  try { await astManualPDF(); }
  catch(e){ aviso("app-aviso", "Não foi possível gerar o PDF: " + (e.message || e), "erro"); }
}
