# Bets de Rua — protótipo 0.2.0

Taco/bets em Three.js, integrado ao catálogo Vibe Jogos em `/games/bets-3d/`. Quatro personagens, duas duplas e um personagem controlado por vez; os demais usam IA. Vitória configurável em 3, 5 ou 10 pontos (regra provisória deste protótipo).

## Jogar localmente

Na raiz do repositório, execute `python3 -m http.server 5178 --bind 127.0.0.1` e abra `http://127.0.0.1:5178/games/bets-3d/`. Precisa de WebGL 2. Sirva por HTTP: módulos ES não devem ser abertos diretamente por `file://`.

O projeto é estático, compatível com a configuração atual da Vercel. Não precisa instalar dependências para jogar e não depende de CDN. Three.js 0.187.0 / r187 foi fixado somente neste jogo; os outros jogos e as dependências da raiz permanecem intactos. Origem/licença em `vendor/`.

## Controles

| Ação | Teclado | Toque |
| --- | --- | --- |
| Rebater / arremessar na lata | Espaço | Botão amarelo |
| Chamar corrida após rebatida para frente | R | Correr |
| Voltar antes do encontro dos tacos | X | Voltar |
| Levantar / recolocar taco no círculo | Q | Levantar taco / Proteger lata |
| Trocar personagem da sua dupla | Tab | ⇄ |
| Alternar visão geral / primeira pessoa | C | Câmera: Geral / 1ª pessoa |
| Buscar bola na defesa | WASD / setas | Direcional |
| Ajustar direção da rebatida | A/D / ←/→ | Direção padrão no toque |
| Pausar / retomar | P / Esc | Pausa |
| Tela cheia | F | ⛶ |

Taco no círculo protege a lata automaticamente. Rebater, levantar o taco ou correr deixa a base exposta. Na faixa amarela do indicador, Espaço rebate para frente; um contato tardio pode ir para trás. Três rebatidas para trás passam os tacos. Errar um golpe também deixa a lata exposta até o taco voltar ao chão. Na corrida, a dupla se move entre as bases e pontua ao encontrar os tacos no meio; é preciso terminar no círculo para se proteger. X só permite voltar antes desse encontro. R pode chamar outra travessia após a chegada, por sua conta e risco.

Quando a bola derruba uma lata exposta, os papéis se invertem. Você continua na Dupla do Sol: agora busca e arremessa, enquanto os adversários rebatem e correm. O parceiro ajuda na coleta; quem pegar a bola passa a ser o personagem controlado. A tecla Espaço escolhe a lata exposta mais próxima. Se ambas estiverem protegidas, inicia um arremesso para o rebatedor do lado oposto.

## Câmera em primeira pessoa

Escolha **1ª pessoa** no menu ou aperte **C** durante a partida. O botão **Câmera**, ao lado de trocar personagem, também funciona por toque. C volta à visão geral original. A escolha é mantida nos reinícios da partida e volta à visão geral quando a página é recarregada.

A visão fica na altura dos olhos do personagem controlado. Trocar com Tab, mudar de papel ou assumir a bola do parceiro transfere a câmera imediatamente. O olhar é assistido: acompanha a bola, aponta para a lata ao arremessar e olha na direção da corrida/retorno. A seta **Bola** mostra a direção e a distância quando você está sem a bola, inclusive fora do enquadramento. Durante a corrida, ela ajuda a acompanhar o risco enquanto você olha para a base de destino.

Na defesa em primeira pessoa, **W/S** avança/recua e **A/D** desloca para os lados em relação à visão atual. O direcional de toque segue a mesma orientação. Nos tacos, A/D continua ajustando a direção da rebatida. Não há controle livre do olhar por mouse, arraste ou pointer lock nesta versão; use C para conferir a posição geral das duplas. A câmera não tem balanço de cabeça. O corpo próprio e personagens/árvores que cruzam a lente são ocultados para evitar clipping.

## Verificação e build

```sh
npm test --prefix games/bets-3d
npm run build --prefix games/bets-3d
```

Os testes usam somente Node. O build verifica sintaxe e assets e reúne uma cópia estática em `games/bets-3d/output/build/`, ignorada pelo Git. A Vercel pode servir a pasta de fonte diretamente, como os demais jogos; nenhuma configuração de produção foi alterada.

`window.render_game_to_text()` fornece estado e coordenadas. `window.advanceTime(ms)` assume o relógio manual para testes determinísticos; recarregue a página para voltar ao relógio normal. Esses hooks não alteram pontuação nem injetam cenários.

## Escopo e limites

Física arcade com lançamento balístico, quique, atrito e coleta; sem simulação de contato corporal. A corrida dos tacos é guiada entre as bases. Mira de arremesso é assistida e o parceiro segue seu chamado de corrida. IA simples e balanceamento inicial; a sequência de números aleatórios é reproduzível. Cenário, personagens e sons são procedurais. Sem multiplayer, placar online ou persistência de partidas. As duas câmeras, teclado e viewport de celular foram testados em Chromium automatizado; não houve teste em aparelho físico ou medição de desempenho em celulares. A publicação usa o projeto Vibe Jogos e sua integração Git da branch `main`.
