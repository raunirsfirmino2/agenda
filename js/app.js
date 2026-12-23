/* =========================================================
   Comportamento da agenda: desenhar a página, escrever e virar
   ========================================================= */

// ---------- Datas ----------
// As datas são guardadas como texto "AAAA-MM-DD" (ex.: "2026-12-22").
// Nesse formato, ordem alfabética = ordem de data.

function paraTexto(d) {
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function paraData(texto) {
  const [ano, mes, dia] = texto.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function maiuscula(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function diaDaSemana(t) {
  return maiuscula(paraData(t).toLocaleDateString("pt-BR", { weekday: "long" }));
}

function dataPorExtenso(t) {
  return paraData(t).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

function dataCurta(t) {
  // "19 dez"
  return paraData(t)
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    .replace(" de ", " ")
    .replace(".", "");
}

// Modo de teste: abrir com ?hoje=2027-01-01 faz o app fingir que hoje é essa data.
const DATA_DE_TESTE = new URLSearchParams(location.search).get("hoje");
const MODO_TESTE = /^\d{4}-\d{2}-\d{2}$/.test(DATA_DE_TESTE || "") && !isNaN(paraData(DATA_DE_TESTE));

function descobrirHoje() {
  return MODO_TESTE ? DATA_DE_TESTE : paraTexto(new Date());
}

// ---------- Estado do app ----------
let dados = carregarDados();
let HOJE = descobrirHoje();
let dataAtual = HOJE; // a página que está aberta

const $ = (id) => document.getElementById(id);
const folha = $("folha");
const pagina = $("pagina");
const listaEl = $("linhas");
const vazias = $("vazias");
const dica = $("dica");
const btnAnterior = $("btn-anterior");
const btnProxima = $("btn-proxima");
const btnHoje = $("btn-hoje");
const btnLetra = $("btn-letra");

// ---------- Páginas ----------
function linhasDe(data) {
  return dados.paginas[data] ? dados.paginas[data].linhas : [];
}

function garantirPagina(data) {
  if (!dados.paginas[data]) dados.paginas[data] = { linhas: [] };
  return dados.paginas[data];
}

// Todas as páginas, em ordem de data: dias com algo escrito + hoje.
function listaDePaginas() {
  const datas = Object.keys(dados.paginas).filter((d) => linhasDe(d).length > 0);
  if (!datas.includes(HOJE)) datas.push(HOJE);
  return datas.sort();
}

function vizinhas() {
  const lista = listaDePaginas();
  const i = lista.indexOf(dataAtual);
  return { anterior: lista[i - 1], proxima: lista[i + 1] };
}

// ---------- Desenhar a página ----------
function desenhar() {
  $("dia-semana").textContent = diaDaSemana(dataAtual);
  $("data-extenso").textContent = dataPorExtenso(dataAtual);
  listaEl.replaceChildren(...linhasDe(dataAtual).map(criarItem));
  dica.hidden = linhasDe(dataAtual).length > 0;
  atualizarBarra();
}

function atualizarBarra() {
  const { anterior, proxima } = vizinhas();
  btnAnterior.hidden = !anterior;
  btnProxima.hidden = !proxima;
  if (anterior) btnAnterior.textContent = "‹ " + dataCurta(anterior);
  if (proxima) btnProxima.textContent = dataCurta(proxima) + " ›";
  btnHoje.hidden = dataAtual === HOJE;
}

function criarSimbolo(tipo) {
  const s = document.createElement("span");
  s.className = "simbolo " + tipo;
  s.setAttribute("aria-hidden", "true");
  return s;
}

function criarItem(linha) {
  const li = document.createElement("li");
  li.className = "linha";
  li.dataset.id = linha.id;
  const texto = document.createElement("div");
  texto.className = "texto";
  texto.textContent = linha.texto;
  li.append(criarSimbolo(linha.tipo), texto);
  li.addEventListener("click", () => editarLinha(linha.id));
  return li;
}

// ---------- Escrever ----------

// Troca o texto da linha por uma caixa de escrever.
// aoTerminar(texto, resto) é chamado uma vez só:
//   resto = null  -> a pessoa saiu da linha
//   resto = texto -> a pessoa apertou Enter (começa uma linha nova com o resto)
function abrirEditor(li, textoInicial, aoTerminar) {
  const caixa = document.createElement("textarea");
  caixa.className = "editor";
  caixa.rows = 1;
  caixa.value = textoInicial;
  caixa.setAttribute("enterkeyhint", "next");
  caixa.setAttribute("autocapitalize", "sentences");

  const antigo = li.querySelector(".texto");
  if (antigo) antigo.replaceWith(caixa);
  else li.append(caixa);

  let terminou = false;
  const terminar = (resto) => {
    if (terminou) return;
    terminou = true;
    aoTerminar(caixa.value.trim(), resto);
  };

  caixa.addEventListener("input", () => {
    // O Enter vira uma quebra de linha no texto; usamos isso para pular de linha.
    if (caixa.value.includes("\n")) {
      const partes = caixa.value.split("\n");
      caixa.value = partes.shift();
      terminar(partes.join(" ").trim());
      return;
    }
    ajustarAltura(caixa);
  });
  caixa.addEventListener("blur", () => terminar(null));
  caixa.addEventListener("keydown", (e) => {
    if (e.key === "Escape") caixa.blur();
  });

  ajustarAltura(caixa);
  caixa.focus();
  caixa.setSelectionRange(caixa.value.length, caixa.value.length);
}

// A caixa cresce conforme o texto, ocupando quantas linhas da pauta precisar.
function ajustarAltura(caixa) {
  caixa.style.height = "auto";
  caixa.style.height = caixa.scrollHeight + "px";
}

function editarLinha(id) {
  const li = listaEl.querySelector(`[data-id="${id}"]`);
  const data = dataAtual;
  const linha = linhasDe(data).find((l) => l.id === id);
  if (!li || !linha || li.querySelector("textarea")) return;

  abrirEditor(li, linha.texto, (texto, resto) => {
    // Se apagou tudo, mantém o texto antigo (excluir linha chega na etapa 1B).
    if (texto) linha.texto = texto;
    salvarDados(dados);
    li.replaceWith(criarItem(linha));
    if (resto !== null && data === dataAtual) novaLinha(linha.id, resto);
  });
}

// Começa uma linha nova (depois da linha "depoisDe", ou no fim da página).
function novaLinha(depoisDe, textoInicial = "") {
  const data = dataAtual;
  const li = document.createElement("li");
  li.className = "linha";
  li.append(criarSimbolo("tarefa"));

  const anterior = depoisDe && listaEl.querySelector(`[data-id="${depoisDe}"]`);
  if (anterior) anterior.after(li);
  else listaEl.append(li);
  dica.hidden = true;

  abrirEditor(li, textoInicial, (texto, resto) => {
    if (!texto && resto) { texto = resto; resto = null; }
    if (!texto) {
      // Linha nova deixada em branco: não guarda nada.
      li.remove();
      dica.hidden = linhasDe(dataAtual).length > 0;
      return;
    }
    const linha = { id: novoId(), texto, tipo: "tarefa", criadaEm: new Date().toISOString() };
    const linhas = garantirPagina(data).linhas;
    const i = depoisDe ? linhas.findIndex((l) => l.id === depoisDe) : -1;
    linhas.splice(i >= 0 ? i + 1 : linhas.length, 0, linha);
    salvarDados(dados);
    li.replaceWith(criarItem(linha));
    atualizarBarra();
    if (resto !== null && data === dataAtual) novaLinha(linha.id, resto);
  });
}

// Tocar na área das linhas vazias começa uma linha nova no fim.
vazias.addEventListener("click", () => novaLinha(null));

// ---------- Virar a página ----------
let virando = false;

function virar(destino, lado) {
  if (virando) return;
  virando = true;
  if (document.activeElement) document.activeElement.blur(); // salva o que estava escrevendo

  const saida = lado === "esquerda" ? -folha.clientWidth : folha.clientWidth;
  const animacao = "transform 0.22s ease-out, opacity 0.22s ease-out";

  // 1) a página atual sai pelo lado
  pagina.style.transition = animacao;
  pagina.style.transform = `translateX(${saida}px)`;
  pagina.style.opacity = "0";

  setTimeout(() => {
    // 2) troca o conteúdo e a nova página entra pelo outro lado
    dataAtual = destino;
    desenhar();
    folha.scrollTop = 0;
    pagina.style.transition = "none";
    pagina.style.transform = `translateX(${-saida * 0.4}px)`;
    void pagina.offsetWidth; // faz o navegador aplicar a posição antes de animar
    pagina.style.transition = animacao;
    pagina.style.transform = "translateX(0)";
    pagina.style.opacity = "1";
    setTimeout(() => { virando = false; }, 230);
  }, 220);
}

function irPara(destino) {
  if (!destino || destino === dataAtual) return;
  virar(destino, destino > dataAtual ? "esquerda" : "direita");
}

function voltarAoLugar() {
  pagina.style.transition = "transform 0.2s ease-out";
  pagina.style.transform = "translateX(0)";
}

// Deslizar com o dedo (ou arrastar com o mouse)
let toque = null;
let arrastou = false;

folha.addEventListener("pointerdown", (e) => {
  if (e.target.closest("textarea")) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  toque = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, horizontal: null };
  arrastou = false;
});

folha.addEventListener("pointermove", (e) => {
  if (!toque || e.pointerId !== toque.id || virando) return;
  const dx = e.clientX - toque.x;
  const dy = e.clientY - toque.y;

  if (toque.horizontal === null) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; // ainda não sabemos a direção
    toque.horizontal = Math.abs(dx) > Math.abs(dy);
    if (!toque.horizontal) { toque = null; return; }    // é rolagem para baixo/cima
    arrastou = true;
    folha.setPointerCapture(e.pointerId);
    if (document.activeElement) document.activeElement.blur();
    pagina.style.transition = "none";
  }

  // Se não há página daquele lado, a folha mexe pouquinho (sinal de "fim").
  const { anterior, proxima } = vizinhas();
  const semPagina = (dx > 0 && !anterior) || (dx < 0 && !proxima);
  toque.dx = dx;
  pagina.style.transform = `translateX(${semPagina ? dx / 4 : dx}px)`;
});

folha.addEventListener("pointerup", (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  const t = toque;
  toque = null;
  if (!t.horizontal) return;
  const { anterior, proxima } = vizinhas();
  const distancia = Math.min(80, folha.clientWidth * 0.2);
  if (t.dx < -distancia && proxima) virar(proxima, "esquerda");
  else if (t.dx > distancia && anterior) virar(anterior, "direita");
  else voltarAoLugar();
});

folha.addEventListener("pointercancel", () => {
  if (toque && toque.horizontal) voltarAoLugar();
  toque = null;
});

// Depois de arrastar, ignora o "clique" que o navegador dispara ao soltar.
folha.addEventListener("click", (e) => {
  if (arrastou) {
    e.stopPropagation();
    e.preventDefault();
    arrastou = false;
  }
}, true);

// Setas do teclado no computador
document.addEventListener("keydown", (e) => {
  if (document.activeElement && document.activeElement.tagName === "TEXTAREA") return;
  const { anterior, proxima } = vizinhas();
  if (e.key === "ArrowRight") irPara(proxima);
  if (e.key === "ArrowLeft") irPara(anterior);
});

btnAnterior.addEventListener("click", () => irPara(vizinhas().anterior));
btnProxima.addEventListener("click", () => irPara(vizinhas().proxima));
btnHoje.addEventListener("click", () => irPara(HOJE));

// ---------- Escolha da letra (temporário, só para decidir) ----------
const NOMES_LETRAS = { patrick: "Letra 1: Patrick Hand", kalam: "Letra 2: Kalam" };

function aplicarLetra() {
  document.body.dataset.letra = dados.config.letra;
}

btnLetra.addEventListener("click", () => {
  dados.config.letra = dados.config.letra === "patrick" ? "kalam" : "patrick";
  salvarDados(dados);
  aplicarLetra();
  avisar(NOMES_LETRAS[dados.config.letra]);
});

// ---------- Mensagem rápida ----------
let temporizadorAviso;
function avisar(mensagem) {
  const aviso = $("aviso");
  aviso.textContent = mensagem;
  aviso.classList.add("visivel");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("visivel"), 1800);
}

// ---------- Virou o dia com o app aberto ----------
document.addEventListener("visibilitychange", () => {
  if (document.hidden || MODO_TESTE) return;
  const agora = descobrirHoje();
  if (agora !== HOJE) {
    HOJE = agora;
    dataAtual = HOJE;
    desenhar();
  }
});

// ---------- Começo ----------
if (MODO_TESTE) {
  const selo = $("selo-teste");
  selo.hidden = false;
  selo.textContent = "teste: hoje = " + dataCurta(HOJE);
}
aplicarLetra();
desenhar();
