# Agenda bullet journal (PWA)

## Objetivo
Agenda pessoal que funciona como um bullet journal de papel. Um só usuário, celular Android,
sem internet. Os dados ficam só no aparelho. Projeto de aprendizado: o dono não programa, então
explique tudo em português simples, sem jargão.

## Decisões
- HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
- Dados no `localStorage`, chave `bujo-dados`, com campo `versao`. Campo novo = subir a versão
  e acrescentar um passo em `migrarDados()` (js/dados.js) que preenche o valor padrão.
  Nunca apagar dados antigos.
- Uma página = um dia com pelo menos uma linha. Hoje sempre aparece, mesmo vazio.
  Páginas em ordem de data; deslizar para virar. O app abre em hoje.
- Linha nova nasce como tarefa. Títulos, subir/descer e excluir ficam no menu do símbolo.
  Só a nota adicional e a ideia relacionada são recuadas (um nível).
- Migrar: copia texto, prazo, urgente e marca-texto como tarefa aberta, com "veio de …".
  Só tarefas podem ser migradas.
- Revisão de tarefas esquecidas: na 1ª abertura de cada dia; "deixar" pergunta de novo amanhã;
  botão "revisar depois".
- Prazo só aparece na própria linha. Importar backup substitui tudo, com confirmação.
- Visual: papel creme, pautas suaves, tinta azul, letra manuscrita Patrick Hand, poucos botões.
- Publicação: GitHub Pages (repositório público). Instalação: Chrome → ⋮ → Instalar app.
- Teste de data: `?hoje=AAAA-MM-DD` na URL faz o app fingir que hoje é outra data.
- Rodar no computador: `powershell -ExecutionPolicy Bypass -File servidor.ps1` → http://localhost:8080

## Regras de trabalho
- Etapas pequenas. No fim de cada uma, dizer exatamente o que testar e esperar o "ok".
- Na dúvida, escolher o mais simples.
- O GitHub é público: NUNCA enviar fotos de referência, backups ou anotações do usuário.
  Antes de publicar, mostrar a lista de arquivos que vão subir.
- Fora desta versão: login, notificações, sincronização, repetição, grade de horários.
- Atualizar a seção "Etapa atual" ao fim de cada etapa.

## Etapas
1A. Visual, data no topo, escrever linhas, salvar, virar página. Publicar e testar no celular.
1B. Índice, data futura, títulos, reordenar e excluir.
2. Menu de símbolos e marcas (prazo, urgente, marca-texto).
3. Migração e revisão de tarefas esquecidas.
4. Backup (exportar/importar), funcionar offline (service worker), ícone e instalação.
   Baixar a letra escolhida para dentro do projeto (hoje vem do Google Fonts).

- A cada publicação, subir o número `?v=` dos arquivos css/js no index.html (o GitHub Pages
  deixa o celular guardar arquivos por 10 min e misturar versões).
- `.gitignore` funciona como lista de liberação: tudo fica fora, exceto os arquivos do app
  liberados com "!". Arquivo novo do app precisa ser liberado lá.

## Etapa atual
1A, 1B e 2 aprovadas pelo usuário. Etapa 3 publicada, aguardando o teste do usuário.
Etapa 3: dados na versão 3 (campos migradaPara, veioDe; config.ultimaRevisao). "Migrar" no menu
(só para tarefa) abre #migracao e chama migrarLinha(). Revisão de tarefas esquecidas (#revisao)
abre na 1ª abertura do dia; "Revisar depois" não marca o dia (pergunta de novo ao reabrir).
Etapa 2: dados na versão 2 (campos prazo, urgente, marca). Símbolos em js/simbolos.js (SVG).
Menu da linha tem 9 tipos (Migrada desabilitada até a etapa 3), Urgente, Prazo (calendário do
aparelho) e marca-texto; o menu fica aberto e a linha muda na hora.
App: https://raunirsfirmino2.github.io/agenda/ (repositório github.com/raunirsfirmino2/agenda,
branch main, Pages na raiz). Letra: Patrick Hand.
1B: botão "Índice" (lista das páginas + abrir qualquer data); tocar no símbolo abre o menu da
linha (virar título/tarefa, subir, descer, excluir com confirmação). Título = tipo "titulo".
Uma data aberta pelo índice aparece mesmo vazia enquanto está aberta; página sem linhas é apagada.
Na etapa 2, os símbolos entram nesse mesmo menu (#menu-linha).
Autor dos commits: raunirsfirmino2 com e-mail noreply do GitHub (não usar o e-mail pessoal).
