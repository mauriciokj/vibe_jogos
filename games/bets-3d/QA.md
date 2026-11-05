# Verificação do protótipo 0.1.0

- **18 testes de modelo passaram** em Node: proteção no instante do impacto, levantar e recolocar taco, falha de golpe, corrida/retorno, pontuação, vitória, terceiro para trás, troca de papéis/personagem, pausa, reinício, IA, limites, alcance e determinismo.
- **22 cenários passaram em Chromium / Playwright 1.58.1**, com WebGL real por SwiftShader: menu, rebatida de teclado, corrida e ponto, chegada, proteção, queda da lata, defesa, coleta, troca de posse, comandos da IA, foco de botões, partida completa até 3 pontos, reinício e controles em viewport 390×844. Nenhum erro de console ou exceção de página.
- Teste adicional executou **três rebatidas para trás consecutivas por teclado e avanço de tempo**, aguardando a coleta e o próximo arremesso reais, sem alterar estado. Os tacos trocaram e a contagem zerou. Tela cheia entrou/saiu; ativação de áudio procedural não gerou erros.
- Cliente oficial `develop-web-game/scripts/web_game_playwright_client.js` executado sem modificações (cópia `.mjs` para resolver a dependência local), com estado e capturas de WebGL. Rebatida para frente confirmada. Capturas foram abertas e inspecionadas.
- Revisão independente encontrou quatro problemas de regras/controle corrigidos. O revisor conferiu as correções, rodou os 18 testes e simulou 20 partidas completas com sementes diferentes, sem travamentos ou posições inválidas.
- Build estático e verificação de whitespace passaram. Arquivos de build em `output/build/` são descartáveis.

## Evidências desta tarefa

Na pasta `/Users/mauriciokj/Documents/Codex/2026-11-04/task-2/output/`:

- `bets-qa/report.json`: 22 verificações e estado final; erros vazios.
- `bets-qa/fouls-report.json`: faltas, troca, fullscreen e áudio; erros vazios.
- `bets-qa/01-menu.png`, `02-forward-hit.png`, `03-crossing.png`, `04-can-down.png`, `05-fielding.png`, `06-return-throw.png`, `07-victory.png`, `08-mobile-menu.png`, `09-mobile-play.png`.
- `bets-qa/backward-1.png` até `backward-3.png` e `crossing-state.json`.
- `bets-forward/`: cliente oficial, rebatida para frente.
- `bets-final-official/`: cliente oficial, render final.

Os scripts suplementares estão em `tools/qa-bets.mjs` e `tools/qa-bets-fouls.mjs` dessa tarefa. Não injetam pontuação nem substituem a IA. Usam inputs reais e o hook público de avanço de tempo.

## Limites da validação

Não foi testado num celular físico nem medido desempenho de GPU/FPS. SwiftShader valida renderização e fluxo, mas não representa desempenho de hardware. A IA tem decisões simples e sequência reproduzível; o balanceamento é provisório. Em celular, bolas muito distantes podem sair do enquadramento fixo. Corridas guiadas e mira assistida são decisões desta fatia vertical. Sem multiplayer, ranking ou salvamento de partida. Nenhum deploy, push ou commit realizado.

## v0.2.0 — câmeras

- **29 testes Node passaram**: 18 regras existentes e 11 verificações de câmera/input, incluindo projeção real de D à direita em seis orientações de Three.js, pose dos olhos, corrida/retorno/papéis, reinício, pausa, menu, retrato, giro limitado, movimento relativo e independência do modelo.
- **38 cenários de navegador passaram** em Chromium/Playwright com WebGL/SwiftShader. Capturas por fase mostram FP nos tacos, bola chegando, rebatida, corrida/encontro, papel de arremessador, defesa, transferência de posse e vitória. Visão geral original e alternância por C/botão/toque verificadas. Retrato 390×844 incluiu controle de câmera, rebatida e direcional por pointer. Console e pageerror vazios.
- Revisão independente confirmou correção de A/D e indicador lateral por projeção. Simulou 20 partidas completas e 32.443 passos FP, incluindo 40 trocas de papel/active e coleta do parceiro, com câmera no jogador correto e valores finitos.
- Fonte/testes/script de build atualizados para incluir `camera.mjs`. Nenhuma dependência nova.
- Evidências desta revisão: `output/bets-camera/qa/camera-report.json`, capturas numeradas 01–21 e estados JSON correspondentes na pasta desta tarefa; cliente oficial em `output/bets-camera/official-overview/`. Script suplementar: `tools/qa-bets-cameras.mjs`. Não altera pontuação nem substitui controladores.
- Limites: olhar assistido, sem controle livre por mouse/arraste; a corrida olha para o destino e sinaliza a bola lateral por seta. Corpo próprio e objetos que cruzam a lente são ocultados. Sem teste em aparelho físico nem medição de desempenho.
