/* =========================================================
   Os símbolos da legenda, desenhados como pequenas figuras (SVG)
   "currentColor" = usa a cor da tinta azul.
   ========================================================= */

const QUADRADO = '<rect x="3" y="3" width="14" height="14" rx="1.5"/>';

const DESENHOS = {
  tarefa:      QUADRADO,
  concluida:   QUADRADO + '<path d="M5.5 10 L9 13.5 L18.5 2.5"/>',
  cancelada:   QUADRADO + '<path d="M0.5 10 H19.5"/>',
  migrada:     QUADRADO + '<path d="M6 10 H14 M11 7 L14 10 L11 13"/>',
  compromisso: '<circle cx="10" cy="10" r="6.5"/>',
  nota:        '<circle cx="10" cy="10" r="2.8" fill="currentColor"/>',
  adicional:   '<path d="M5 10 H15"/>',
  ideia:       '<path d="M5 4 V9.5 Q5 13 8.5 13 H15.5 M12.5 10 L15.5 13 L12.5 16"/>',
  titulo:      '<path d="M4 6 H16 M4 10 H16 M4 14 H16" opacity="0.45"/>',
  relogio:     '<circle cx="10" cy="10" r="7"/><path d="M10 5.5 V10 L13 12"/>',
};

// Os tipos de linha, na ordem em que aparecem no menu.
const TIPOS = [
  { id: "tarefa", nome: "Tarefa" },
  { id: "concluida", nome: "Concluída" },
  { id: "cancelada", nome: "Cancelada" },
  { id: "migrada", nome: "Migrada", emBreve: true }, // a migração chega na etapa 3
  { id: "compromisso", nome: "Compromisso" },
  { id: "nota", nome: "Nota" },
  { id: "adicional", nome: "Nota adicional" },
  { id: "ideia", nome: "Ideia relacionada" },
  { id: "titulo", nome: "Título" },
];

// Tipos que ficam recuados, abaixo da linha anterior.
const RECUADOS = ["adicional", "ideia"];

// Cores do marca-texto e o que cada uma quer dizer.
const MARCAS = [
  { id: null, nome: "Sem cor" },
  { id: "rosa", nome: "Fazer agora" },
  { id: "amarelo", nome: "O quanto antes" },
  { id: "verde", nome: "Quando possível" },
];

function desenhoSvg(nome) {
  return `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESENHOS[nome]}</svg>`;
}
