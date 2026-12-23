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

function dataDoIndice(t) {
  // "Ter · 22 dez 2026"
  const semana = maiuscula(paraData(t).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""));
  return `${semana} · ${dataCurta(t)} ${t.slice(0, 4)}`;
}

function somarDias(t, dias) {
  const d = paraData(t);
  d.setDate(d.getDate() + dias);
  return paraTexto(d);
}

function dataValida(t) {
  return /^\d{4}-\d{2}-\d{2}$/.test(t || "") && !isNaN(paraData(t)) && paraTexto(paraData(t)) === t;
}

// Modo de teste: abrir com ?hoje=2027-01-01 faz o app fingir que hoje é essa data.
const DATA_DE_TESTE = new URLSearchParams(location.search).get("hoje");
const MODO_TESTE = dataValida(DATA_DE_TESTE);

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

// ---------- Páginas ----------
function linhasDe(data) {
  return dados.paginas[data] ? dados.paginas[data].linhas : [];
}

function garantirPagina(data) {
  if (!dados.paginas[data]) dados.paginas[data] = { linhas: [] };
  return dados.paginas[data];
}

function acharLinha(id) {
  const linhas = linhasDe(dataAtual);
  const i = linhas.findIndex((l) => l.id === id);
  return { linhas, i, linha: linhas[i] };
}

// Datas com algo escrito, em ordem.
function paginasEscritas() {
  return Object.keys(dados.paginas).filter((d) => linhasDe(d).length > 0).sort();
}

// Páginas por onde se pode deslizar: as escritas + hoje + a que está aberta
// (uma data escolhida no índice aparece mesmo vazia, até você sair dela).
function listaDePaginas() {
  const datas = paginasEscritas();
  for (const d of [HOJE, dataAtual]) if (!datas.includes(d)) datas.push(d);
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
  mostrarDicaSimbolo();
  atualizarBarra();
}

// Até a pessoa abrir o menu pela 1ª vez, mostra onde tocar para mudar o símbolo.
function mostrarDicaSimbolo() {
  $("dica-simbolo").hidden = !!dados.config.jaAbriuMenu || linhasDe(dataAtual).length === 0;
}

function atualizarBarra() {
  const { anterior, proxima } = vizinhas();
  btnAnterior.hidden = !anterior;
  btnProxima.hidden = !proxima;
  if (anterior) btnAnterior.textContent = "‹ " + dataCurta(anterior);
  if (proxima) btnProxima.textContent = dataCurta(proxima) + " ›";
  btnHoje.hidden = dataAtual === HOJE;
}

function criarItem(linha) {
  const li = document.createElement("li");
  li.append(document.createElement("span"));
  atualizarItem(li, linha);
  return li;
}

// Deixa o item da lista igual à linha salva (símbolo, texto e marcas).
function atualizarItem(li, linha) {
  li.className = "linha tipo-" + linha.tipo + (RECUADOS.includes(linha.tipo) ? " recuada" : "");
  li.dataset.id = linha.id;

  const simbolo = li.firstElementChild;
  simbolo.className = "simbolo";
  simbolo.innerHTML = desenhoSvg(linha.tipo);
  simbolo.setAttribute("role", "button");
  simbolo.setAttribute("aria-label", "Menu da linha");

  const texto = document.createElement("div");
  texto.className = "texto";
  if (linha.urgente) {
    const exclamacao = document.createElement("span");
    exclamacao.className = "urgente";
    exclamacao.textContent = "!";
    texto.append(exclamacao);
  }
  const tinta = document.createElement("span");
  tinta.className = "tinta" + (linha.marca ? " marca-" + linha.marca : "");
  tinta.textContent = linha.texto;
  texto.append(tinta);
  if (linha.prazo) {
    const prazo = document.createElement("span");
    prazo.className = "prazo";
    prazo.innerHTML = desenhoSvg("relogio");
    prazo.append(dataCurta(linha.prazo));
    texto.append(prazo);
  }
  // Migração: a original mostra para onde foi; a cópia mostra de onde veio.
  const notaMigracao = linha.tipo === "migrada" && linha.migradaPara
    ? "→ " + dataCurta(linha.migradaPara)
    : linha.veioDe ? "veio de " + dataCurta(linha.veioDe) : "";
  if (notaMigracao) {
    const nota = document.createElement("span");
    nota.className = "nota-migracao";
    nota.textContent = notaMigracao;
    texto.append(nota);
  }

  const antigo = li.querySelector(".texto, .editor");
  if (antigo) antigo.replaceWith(texto);
  else li.append(texto);
}

// Um só "ouvinte" para a lista toda:
// tocar no símbolo abre o menu; tocar no texto começa a editar.
listaEl.addEventListener("click", (e) => {
  const li = e.target.closest(".linha");
  if (!li || !li.dataset.id) return;
  if (e.target.closest(".simbolo")) abrirMenu(li.dataset.id);
  else editarLinha(li.dataset.id);
});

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
  const { linha } = acharLinha(id);
  if (!li || !linha || li.querySelector("textarea")) return;

  abrirEditor(li, linha.texto, (texto, resto) => {
    // Se apagou tudo, mantém o texto antigo (para excluir, use o menu do símbolo).
    if (texto) linha.texto = texto;
    salvarDados(dados);
    atualizarItem(li, linha);
    if (resto !== null && data === dataAtual) novaLinha(linha.id, resto);
  });
}

// Começa uma linha nova (depois da linha "depoisDe", ou no fim da página).
function novaLinha(depoisDe, textoInicial = "") {
  const data = dataAtual;
  const li = document.createElement("li");
  li.className = "linha tipo-tarefa";
  const simbolo = document.createElement("span");
  simbolo.className = "simbolo";
  simbolo.innerHTML = desenhoSvg("tarefa");
  li.append(simbolo);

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
    const linha = {
      id: novoId(), texto, tipo: "tarefa", criadaEm: new Date().toISOString(),
      prazo: null, urgente: false, marca: null, migradaPara: null, veioDe: null,
    };
    const linhas = garantirPagina(data).linhas;
    const i = depoisDe ? linhas.findIndex((l) => l.id === depoisDe) : -1;
    linhas.splice(i >= 0 ? i + 1 : linhas.length, 0, linha);
    salvarDados(dados);
    atualizarItem(li, linha);
    atualizarBarra();
    mostrarDicaSimbolo();
    if (resto !== null && data === dataAtual) novaLinha(linha.id, resto);
  });
}

// Tocar na área das linhas vazias começa uma linha nova no fim.
vazias.addEventListener("click", () => novaLinha(null));

// ---------- Menu da linha ----------
const menu = $("menu-linha");
let idDoMenu = null;

function abrirMenu(id) {
  idDoMenu = id;
  if (!dados.config.jaAbriuMenu) {
    dados.config.jaAbriuMenu = true;
    salvarDados(dados);
    mostrarDicaSimbolo();
  }
  preencherMenu();
  menu.showModal();
}

// Monta os botões dos 9 tipos e das 4 cores uma vez só, no começo.
for (const tipo of TIPOS) {
  const botao = document.createElement("button");
  botao.className = "tipo-botao";
  botao.dataset.tipo = tipo.id;
  botao.innerHTML = desenhoSvg(tipo.id);
  botao.append(tipo.nome);
  botao.addEventListener("click", () => {
    if (tipo.id === "migrada") { abrirMigracao(idDoMenu); return; }
    mudarLinha((l) => { l.tipo = tipo.id; l.migradaPara = null; });
  });
  $("menu-tipos").append(botao);
}

for (const marca of MARCAS) {
  const botao = document.createElement("button");
  botao.className = "cor-botao" + (marca.id ? " marca-" + marca.id : "");
  botao.dataset.marca = marca.id || "";
  botao.innerHTML = '<span class="amostra"></span>';
  botao.append(marca.nome);
  botao.addEventListener("click", () => mudarLinha((l) => { l.marca = marca.id; }));
  $("menu-marcas").append(botao);
}

$("menu-relogio").innerHTML = desenhoSvg("relogio");

// Muda a linha do menu, salva e redesenha só ela (o menu continua aberto).
function mudarLinha(mudanca) {
  const { linha } = acharLinha(idDoMenu);
  if (!linha) return;
  mudanca(linha);
  salvarDados(dados);
  const li = listaEl.querySelector(`[data-id="${linha.id}"]`);
  if (li) atualizarItem(li, linha);
  preencherMenu();
}

function preencherMenu() {
  const { linhas, i, linha } = acharLinha(idDoMenu);
  if (!linha) { menu.close(); return; }
  $("menu-previa").textContent = linha.texto;
  for (const b of document.querySelectorAll(".tipo-botao")) {
    b.classList.toggle("escolhido", b.dataset.tipo === linha.tipo);
  }
  // Só tarefas abertas podem ser migradas.
  document.querySelector('.tipo-botao[data-tipo="migrada"]').disabled = linha.tipo !== "tarefa";
  for (const b of document.querySelectorAll(".cor-botao")) {
    b.classList.toggle("escolhido", b.dataset.marca === (linha.marca || ""));
  }
  $("menu-urgente").setAttribute("aria-pressed", String(linha.urgente));
  $("menu-prazo").value = linha.prazo || "";
  $("menu-prazo-texto").textContent = linha.prazo ? "Prazo " + dataCurta(linha.prazo) : "Prazo";
  document.querySelector(".prazo-botao").classList.toggle("ativo", !!linha.prazo);
  $("menu-prazo-limpar").hidden = !linha.prazo;
  $("menu-subir").disabled = i === 0;
  $("menu-descer").disabled = i === linhas.length - 1;
}

$("menu-pronto").addEventListener("click", () => menu.close());
$("menu-urgente").addEventListener("click", () => mudarLinha((l) => { l.urgente = !l.urgente; }));

// Prazo: tocar no botão abre o calendário do aparelho.
document.querySelector(".prazo-botao").addEventListener("click", (e) => {
  e.preventDefault();
  const campo = $("menu-prazo");
  if (campo.showPicker) campo.showPicker();
  else campo.focus();
});
$("menu-prazo").addEventListener("change", (e) => {
  const data = e.target.value;
  mudarLinha((l) => { l.prazo = dataValida(data) ? data : null; });
});
$("menu-prazo-limpar").addEventListener("click", () => mudarLinha((l) => { l.prazo = null; }));

function mover(passo) {
  const { linhas, i } = acharLinha(idDoMenu);
  const j = i + passo;
  if (i < 0 || j < 0 || j >= linhas.length) return;
  [linhas[i], linhas[j]] = [linhas[j], linhas[i]]; // troca as duas de lugar
  salvarDados(dados);
  desenhar();
  preencherMenu();
  // Mostra onde a linha foi parar (o menu continua aberto para mover de novo)
  const li = listaEl.querySelector(`[data-id="${idDoMenu}"]`);
  li.classList.add("destaque");
  li.scrollIntoView({ block: "nearest" });
  requestAnimationFrame(() => requestAnimationFrame(() => li.classList.remove("destaque")));
}

$("menu-subir").addEventListener("click", () => mover(-1));
$("menu-descer").addEventListener("click", () => mover(+1));

$("menu-excluir").addEventListener("click", async () => {
  const id = idDoMenu;
  const { linha } = acharLinha(id);
  menu.close();
  const ok = await confirmar("Excluir esta linha?", linha.texto);
  if (!ok) return;
  const { linhas, i } = acharLinha(id);
  if (i < 0) return;
  linhas.splice(i, 1);
  if (linhas.length === 0) delete dados.paginas[dataAtual]; // página vazia deixa de existir
  salvarDados(dados);
  desenhar();
  avisar("Linha excluída");
});

// Tocar fora da gaveta fecha a gaveta.
for (const gaveta of document.querySelectorAll(".gaveta")) {
  gaveta.addEventListener("click", (e) => {
    if (e.target === gaveta) gaveta.close();
  });
}

// ---------- Migrar ----------

// Copia a tarefa para outra data. A original fica com a seta e "→ data";
// a cópia nasce como tarefa aberta, com "veio de …".
function migrarLinha(dataOrigem, id, destino) {
  const linha = linhasDe(dataOrigem).find((l) => l.id === id);
  if (!linha || linha.tipo !== "tarefa" || !dataValida(destino) || destino === dataOrigem) return false;
  garantirPagina(destino).linhas.push({
    id: novoId(),
    texto: linha.texto,
    tipo: "tarefa",
    criadaEm: new Date().toISOString(),
    prazo: linha.prazo,
    urgente: linha.urgente,
    marca: linha.marca,
    migradaPara: null,
    veioDe: dataOrigem,
  });
  linha.tipo = "migrada";
  linha.migradaPara = destino;
  salvarDados(dados);
  return true;
}

const migracao = $("migracao");
let migrandoId = null;

function abrirMigracao(id) {
  const { linha } = acharLinha(id);
  if (!linha || linha.tipo !== "tarefa") return;
  migrandoId = id;
  menu.close();
  $("migracao-previa").textContent = linha.texto;
  // Sugestão: o dia seguinte ao da página (mas nunca antes de hoje)
  const sugestao = dataAtual < HOJE ? HOJE : somarDias(dataAtual, 1);
  $("migracao-data").value = sugestao;
  $("migracao-hoje").hidden = dataAtual === HOJE;
  $("migracao-amanha").hidden = dataAtual === somarDias(HOJE, 1);
  migracao.showModal();
}

$("migracao-hoje").addEventListener("click", () => { $("migracao-data").value = HOJE; });
$("migracao-amanha").addEventListener("click", () => { $("migracao-data").value = somarDias(HOJE, 1); });
$("migracao-cancelar").addEventListener("click", () => migracao.close());
$("migracao-ok").addEventListener("click", () => {
  const destino = $("migracao-data").value;
  if (!dataValida(destino)) { avisar("Escolha uma data"); return; }
  if (destino === dataAtual) { avisar("Escolha outro dia"); return; }
  if (migrarLinha(dataAtual, migrandoId, destino)) {
    migracao.close();
    desenhar();
    avisar("Migrada para " + dataCurta(destino));
  }
});

// ---------- Tarefas esquecidas ----------
// Na 1ª abertura de cada dia, mostra as tarefas abertas de páginas anteriores, uma a uma.
const revisao = $("revisao");
let filaRevisao = [];
let posicaoRevisao = 0;

function tarefasEsquecidas() {
  return paginasEscritas()
    .filter((data) => data < HOJE)
    .flatMap((data) => linhasDe(data).filter((l) => l.tipo === "tarefa").map((l) => ({ data, id: l.id })));
}

function iniciarRevisao() {
  if (dados.config.ultimaRevisao === HOJE) return;
  filaRevisao = tarefasEsquecidas();
  posicaoRevisao = 0;
  if (filaRevisao.length === 0) { terminarRevisao(); return; }
  mostrarTarefaRevisao();
  revisao.showModal();
}

function itemDaRevisao() {
  const item = filaRevisao[posicaoRevisao];
  return { ...item, linha: linhasDe(item.data).find((l) => l.id === item.id) };
}

function mostrarTarefaRevisao() {
  const { data, linha } = itemDaRevisao();
  $("revisao-contagem").textContent =
    `${posicaoRevisao + 1} de ${filaRevisao.length} · da página de ${dataDoIndice(data)}`;
  $("revisao-tarefa").replaceChildren(criarItem(linha));
}

function proximaRevisao() {
  posicaoRevisao++;
  if (posicaoRevisao >= filaRevisao.length) {
    terminarRevisao();
    revisao.close();
    avisar("Revisão concluída");
  } else {
    mostrarTarefaRevisao();
  }
}

function terminarRevisao() {
  dados.config.ultimaRevisao = HOJE; // só pergunta de novo amanhã
  salvarDados(dados);
}

$("revisao-migrar").addEventListener("click", () => {
  const { data, id } = itemDaRevisao();
  migrarLinha(data, id, HOJE);
  proximaRevisao();
});
$("revisao-cancelar").addEventListener("click", () => {
  const { linha } = itemDaRevisao();
  linha.tipo = "cancelada";
  salvarDados(dados);
  proximaRevisao();
});
$("revisao-deixar").addEventListener("click", proximaRevisao);
// "Revisar depois": fecha sem marcar o dia; pergunta de novo na próxima vez que abrir o app.
$("revisao-depois").addEventListener("click", () => revisao.close());
revisao.addEventListener("close", desenhar);

// ---------- Confirmação ----------
// Mostra a pergunta e responde "true" se a pessoa tocar em "Excluir".
function confirmar(texto, detalhe) {
  const caixa = $("confirmacao");
  $("confirmacao-texto").textContent = texto;
  $("confirmacao-detalhe").textContent = detalhe || "";
  caixa.returnValue = "nao";
  caixa.showModal();
  return new Promise((responder) => {
    caixa.addEventListener("close", () => responder(caixa.returnValue === "sim"), { once: true });
  });
}

// ---------- Índice ----------
const indice = $("indice");

function abrirIndice() {
  const lista = $("indice-lista");
  const datas = paginasEscritas();
  if (!datas.includes(HOJE)) { datas.push(HOJE); datas.sort(); }

  lista.replaceChildren(...datas.map((data) => {
    const linhas = linhasDe(data);
    const item = document.createElement("li");
    const botao = document.createElement("button");
    if (data === dataAtual) botao.classList.add("atual");

    const quando = document.createElement("span");
    quando.className = "quando";
    quando.textContent = dataDoIndice(data);
    if (data === HOJE) {
      const marca = document.createElement("div");
      marca.className = "marca-hoje";
      marca.textContent = "hoje";
      quando.append(marca);
    }

    const resumo = document.createElement("span");
    resumo.className = "resumo";
    resumo.textContent = linhas.length
      ? `${linhas[0].texto}${linhas.length > 1 ? `  (+${linhas.length - 1})` : ""}`
      : "em branco";

    botao.append(quando, resumo);
    botao.addEventListener("click", () => { indice.close(); irPara(data); });
    item.append(botao);
    return item;
  }));

  $("indice-data").value = dataAtual;
  indice.showModal();
  // Começa mostrando a página aberta
  const atual = lista.querySelector(".atual");
  if (atual) atual.scrollIntoView({ block: "center" });
}

$("btn-indice").addEventListener("click", abrirIndice);
$("indice-fechar").addEventListener("click", () => indice.close());
$("indice-abrir").addEventListener("click", () => {
  const data = $("indice-data").value;
  if (!dataValida(data)) { avisar("Escolha uma data"); return; }
  indice.close();
  irPara(data);
});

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
  if (document.querySelector("dialog[open]")) return;
  if (document.activeElement && document.activeElement.tagName === "TEXTAREA") return;
  const { anterior, proxima } = vizinhas();
  if (e.key === "ArrowRight") irPara(proxima);
  if (e.key === "ArrowLeft") irPara(anterior);
});

btnAnterior.addEventListener("click", () => irPara(vizinhas().anterior));
btnProxima.addEventListener("click", () => irPara(vizinhas().proxima));
btnHoje.addEventListener("click", () => irPara(HOJE));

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
    iniciarRevisao();
  }
});

// ---------- Começo ----------
if (MODO_TESTE) {
  const selo = $("selo-teste");
  selo.hidden = false;
  selo.textContent = "teste: hoje = " + dataCurta(HOJE);
}
desenhar();
iniciarRevisao();
