/* =========================================================
   Onde os dados ficam guardados (só no aparelho)

   Formato:
   {
     versao: 3,
     config: { jaAbriuMenu, ultimaRevisao },   // ultimaRevisao = dia da última revisão
                                               // de tarefas esquecidas
     paginas: {
       "2026-12-22": { linhas: [ {
         id, texto, criadaEm,
         tipo,     // tarefa, concluida, cancelada, migrada, compromisso,
                   // nota, adicional, ideia ou titulo
         prazo,    // data "AAAA-MM-DD" ou null
         urgente,  // true ou false
         marca,    // marca-texto: "rosa", "amarelo", "verde" ou null
         migradaPara, // (só na migrada) data para onde foi copiada, ou null
         veioDe    // (só na cópia) data de onde a tarefa veio, ou null
       } ] }
     }
   }

   Para acrescentar um campo no futuro: suba VERSAO_ATUAL e
   escreva um passo novo em migrarDados(). Nada antigo se perde.
   ========================================================= */

const CHAVE_DADOS = "bujo-dados";
const VERSAO_ATUAL = 3;

function dadosVazios() {
  return { versao: VERSAO_ATUAL, config: {}, paginas: {} };
}

function carregarDados() {
  const texto = localStorage.getItem(CHAVE_DADOS);
  if (!texto) return dadosVazios();
  try {
    return migrarDados(JSON.parse(texto));
  } catch (erro) {
    // Se algo der errado ao ler, guarda uma cópia do que havia e não apaga nada.
    localStorage.setItem(CHAVE_DADOS + "-copia-" + Date.now(), texto);
    alert("Não consegui ler os dados salvos. Guardei uma cópia de segurança.");
    return dadosVazios();
  }
}

// Atualiza dados de versões antigas para o formato atual.
function migrarDados(d) {
  if (!d || typeof d !== "object") return dadosVazios();
  if (!d.versao) d.versao = 1;
  if (!d.config) d.config = {};
  if (!d.paginas) d.paginas = {};

  // Garante que toda linha tenha os campos básicos
  for (const data of Object.keys(d.paginas)) {
    const pagina = d.paginas[data];
    if (!Array.isArray(pagina.linhas)) pagina.linhas = [];
    for (const linha of pagina.linhas) {
      if (!linha.id) linha.id = novoId();
      if (typeof linha.texto !== "string") linha.texto = "";
      if (!linha.tipo) linha.tipo = "tarefa";
      // Versão 2 trouxe prazo, urgente e marca-texto. Linhas antigas ganham o valor "vazio".
      if (linha.prazo === undefined) linha.prazo = null;
      if (linha.urgente === undefined) linha.urgente = false;
      if (linha.marca === undefined) linha.marca = null;
      // Versão 3 trouxe a migração.
      if (linha.migradaPara === undefined) linha.migradaPara = null;
      if (linha.veioDe === undefined) linha.veioDe = null;
    }
  }

  // Exemplo de passo futuro:
  // if (d.versao < 4) { ...preencher o campo novo...; d.versao = 4; }

  d.versao = VERSAO_ATUAL;
  return d;
}

function salvarDados(d) {
  try {
    localStorage.setItem(CHAVE_DADOS, JSON.stringify(d));
  } catch (erro) {
    alert("Não foi possível salvar. O espaço do aparelho pode estar cheio.");
  }
}

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Pede ao navegador para não apagar os dados quando faltar espaço.
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist();
}
