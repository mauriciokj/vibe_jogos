Original prompt: "aqueles eventos da redbul que a pessoa faz um avião e tem que descer uma rampa e ver qual voa por mais tempo" / "vamos fazer um deles, a ideia é fazer com threejs rpa poder ficar esteticamente mais bonito possível"

- Escolhida a segunda das cinco ideias. Jogo original de voo sem motor, com montagem por peças, rampa e disputa por tempo no ar. Cenário inspirado na baía do Rio.
- Reutilização da distribuição local de Three.js r168 (MIT) já versionada no projeto. Lilita One e Nunito (OFL) em WOFF2 latino de @fontsource 5.3.1, com licenças. Sem instalação necessária para jogar.
- Montagem inicial da aeronave em geometria procedural, com três fuselagens, asas e caudas. Iluminação e enquadramento em avaliação.
- Primeiro teste Playwright da aeronave sem erros. Corrigidos ângulo da hélice e posição das hastes. Adicionados mar, morros, bondinho, velas, balões e píer.
- Correção da ordem de parâmetros da bandeirinha detectada no cliente. Afastados os morros e reposicionados os objetos para destacar a aeronave.
- Oficina e seleção de 27 combinações, rotação, câmera de perseguição, impulso, voo, sete aros, pouso na água e resultados implementados. Testada a física inicial em Node.
- Primeira partida completa a 1366×768, 390×844 e 844×390. Banheira marcou 11,17 s e 3 aros. Recorde, peças, som, retomada e nova tentativa validados. Corrigidas inclinação lateral e hastes. Adicionadas arquibancadas e confetes. Link no catálogo.
- Validação final com o cliente oficial e o Chromium via Playwright. Exercitados o link do catálogo, rotação com mouse, peças, ajuda, som, tela cheia, impulso, manobras, aros, pausa, retomada, resultado e recorde após recarga. Corrigidos Esc fechando o diálogo de pausa ao abri-lo e o redesenho em modo de teste após mudança de orientação.
- Cenários de toque simulados em 375×667, 390×844 e 844×390. Dois toques simultâneos funcionaram. Sem erros de execução do jogo nos cenários finais. Capturas de QA em output/web-game/voa-sucata.
- Testes executáveis com node --test games/voa-sucata/tests/flight.test.cjs. Quatro testes passaram, incluindo 324 simulações das 27 combinações e uma trajetória com os sete aros usando as peças padrão.
- Prévia local em http://127.0.0.1:5186/games/voa-sucata/. Nenhum deploy. Jogo individual, recorde no navegador e física arcade. Próximos playtests sugeridos em aparelhos físicos para avaliar desempenho e calibrar o tempo do impulso.
