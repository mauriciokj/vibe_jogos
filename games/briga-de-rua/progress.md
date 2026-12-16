Original prompt: eu querp fazer um jogo inicial com 6 lutadores, pode ser nesse formato que vc sugeriu ... cada lutador deve ter 2 golpes especiais que pode ser lançado com a sequencia, 1 golpes especial que precisa de uma barra de hits ... e o especial de 2 barras de hits que é o mais poderoso.

- Formato escolhido pelo usuário: Briga de Rua em Three.js, luta em plano lateral com seis lutadores originais. Escopo inicial local. Futuro online com criação por descrição, um lutador por login, elenco público e torre ordenada por vitórias.
- Sugestões incorporadas ao elenco: gaúcho pilchado, bandido carioca de olhos vermelhos com efeitos de disparo de fliperama, capoeirista e lutador indígena. Outros dois personagens originais, Faísca e Naja.
- Projeto separado de Arena Identidade, com Three.js local do repositório. Arte via imagegen, fontes locais OFL de @fontsource 5.3.1.

- Regras do modo online, login obrigatório para criação e rankings públicos de vitórias e uso registrados em ONLINE.md. Versão local com 4 acertos por barra, 24 especiais e 5 rivais na torre.
- Primeira montagem da arena Laje do Sol. Personagens articulados em Three.js com sombreado próprio, mãos, cabeça, ombros, cotovelos, quadril, joelhos e pés animados.
- Seleção de seis lutadores e modelos, câmera lateral e comandos de luta. Primeira verificação detectou e corrigiu geometria dos cachos de Dendê. Incluídos treino, modo rápido, torre, pausa, ajuda, som e memória local de vitórias.

## Versão local jogável

- Entrada pelo catálogo da raiz ou por `/games/briga-de-rua/`. Servir a partir da raiz do projeto, pois a página usa o Three.js de `../river-raid-3d/vendor` e os utilitários de geometria de `../voa-sucata/art.js`.
- Setas para mover, pular e abaixar. Q e A socam, W e S chutam, L segura a defesa, G consulta os golpes, P pausa, M alterna o som e F abre a tela cheia quando disponível. O menu permite girar cada modelo com um arrasto e restaurar a posição com dois cliques.
- A janela entre comandos é de 830 ms. Os golpes livres usam ↓ → Q e ↓ ← W. As sequências ↓ ↓ Q e ↓ ↓ W gastam uma e duas barras, respectivamente. A carga vem de quatro acertos limpos por barra. A rajada do Vulto tem cinco impactos e não recarrega o medidor.
- Os golpes têm efeitos próprios de impacto, defesa e movimento. A pose invertida de Dendê e o impacto no chão de Cauã foram revisados com capturas. Corrigidos o recorte do piso na vertical, a sobreposição dos indicadores e o pouso após nocaute.

## Validação

- `node --test games/briga-de-rua/tests/combat.test.cjs` na raiz passou nos 13 casos, cobrindo os 24 especiais, custos, erros, bloqueios, sequências, salto, treino, classificação, limite da arena, empate e término da luta.
- Cliente Playwright da skill e testes complementares no Chromium com WebGL. Conferidos os seis modelos, escolha de rival, pausa, retomada, revanche, atalhos, rotação, som, comandos por toque e layout em retrato e paisagem. O teste de treino carregou as barras por comandos do teclado. Para inspecionar poses específicas foram usados posicionamento e carga de teste em sessão isolada.
- Uma recarga do servidor local teve conexão interrompida durante testes concorrentes. A execução completa isolada passou, inclusive persistência da vitória de Dendê após recarga e torre de cinco vitórias do Gaúcho com comandos automatizados, sem alterar vida ou placar.
- Capturas e verificações locais em `output/web-game/briga-de-rua/`. Próximos passos propostos são avaliar equilíbrio com pessoas e medir desempenho em celulares físicos. A versão online segue planejada em `ONLINE.md`. Sem publicação desta versão.

## Academia, ataques por altura e queda

- Pedido do usuário para treinar golpes, incluir socos e chutes altos e baixos, bater agachado e animar a queda. Os comandos deste bloco atualizam os da primeira versão.
- Treino tem academia própria, com sacos de pancada, tatame e janelas para o pôr do sol. Dez exercícios por lutador. Cada acerto inédito marca o exercício. A lista em G permite escolher o golpe e mostra os concluídos na sessão. O painel registra dano, bloqueio e erro de distância. T troca a postura do alvo. B enche as duas barras. R recupera a vida e reposiciona sem perder a carga e os exercícios concluídos.
- Q e W são os golpes altos. A e S são os baixos. Segure ↓ e use Q ou W para os ataques agachados. L em pé bloqueia altos. Abaixe para esquivar de altos em pé e use ↓ + L para bloquear os baixos. No celular, quatro botões de ataque e suporte ao toque simultâneo. As sequências completas de especiais têm prioridade.
- Rasteira, especiais de duas barras e nocautes acionam queda articulada. A duração depende da altura. O quadril, o tronco, os pés e os braços têm trajetórias próprias, com impacto no piso, sombra e recuperação. O nocaute na luta mantém a pose final. O alvo de treino levanta e recupera a vida após o nocaute.
- Validação com 20 testes de combate. Playwright completou os dez exercícios do Gaúcho, checou o alvo e as três defesas/posturas, o reinício, o erro de distância e os controles na luta rápida. Capturas de queda e recuperação, inclusive um nocaute com vida reduzida em sessão de teste. Teste do Chromium em retrato e paisagem com dois toques simultâneos, de 320 × 568 a 1024 × 768. Houve uma interrupção no servidor local na abertura da segunda página. As execuções de desktop e celular separadas passaram. Capturas em `output/web-game/briga-de-rua/`. Não testado em celular físico. Sem deploy.

## Teclas Q, W, A e S

- Atualizados teclado, botões de toque, ajuda, treino e comandos dos 24 especiais. Setas movimentam o personagem e navegam pelo elenco. L e Shift esquerdo mantêm a defesa.
- Passaram os 20 testes de combate. No Chromium, a verificação completou 10/10 exercícios com o Gaúcho, testou as quatro teclas por toque em tela emulada e confirmou o movimento pelas setas. Capturas em `output/web-game/briga-de-rua/qwas/` e `output/web-game/briga-de-rua/qwas-phone.png`.

## Especiais do Gaúcho, do Vulto e da Faísca

- O Gaúcho tem Boleadeira (↓ → Q), Laçada (↓ ← W) e Assobio do Boi (↓ ↓ W, duas barras). Vento sul continua igual. A Boleadeira derruba. A Laçada prende por cinco segundos de luta, com contagem na tela. Defesa, agachamento e salto no momento certo evitam a captura. O boi entra correndo e acerta uma vez. O jogador aprovou o resultado do Gaúcho.
- O Molotov do Vulto (↓ ← W) substitui a Fuga da Viela. O fogo dura até 2,2 s após a queda e só pode acertar uma vez, inclusive se o alvo entrar na área depois.
- O Raio Marcado da Faísca (↓ ← W) substitui o Chute Relâmpago. No instante do lançamento para cima, o jogo registra a posição do adversário e marca o chão. A descarga cai ali 0,65 s depois. Dá para escapar saindo da marca.
- Os 26 testes de `node --test games/briga-de-rua/tests/combat.test.cjs` passaram, assim como a verificação de sintaxe dos scripts. No Chromium com Playwright, conferidos o treino, as animações, a contagem, o impacto do boi, o fogo e a descarga com alvo parado e em movimento. O alvo se moveu por controle de teste em sessão isolada. Testes de toque com celular emulado. Capturas em `output/web-game/briga-de-rua/`, incluindo `light.png` e `missedlight.png`. Versão local, sem publicação.

## Ginga do Dendê

- Pedido do jogador para corrigir os braços que passavam por trás do corpo e acrescentar a ginga de capoeira em repouso. A posição das mãos agora acompanha os ombros. A cada passo da ginga, o Dendê recua um pé, transfere o apoio, gira quadril e tronco e protege o rosto com o braço do lado que recuou. A animação também aparece na seleção. A caminhada tem uma transição curta com a ginga e mantém a postura mais baixa. Apenas a pose do Dendê mudou. As regras de combate e as distâncias são as mesmas.
- `node --test tests/*.test.cjs` passou em 28 casos a partir do diretório do jogo. Os dois novos testes carregam o modelo 3D e verificam os apoios e a posição dos braços na ginga e nas mudanças de direção. Conferidos no Chromium com Playwright a seleção, um ciclo de 12 poses, a caminhada, a troca de lado com salto, defesa, soco, chute, quatro especiais e retorno à ginga, inclusive o Dendê como adversário. Uma conexão local interrompida em testes simultâneos foi resolvida ao repetir separadamente. Capturas em `output/web-game/briga-de-rua/` (dende_v2, walk_v2, ginga-*). Versão local.

## Cauã, Naja e defesa com Espaço

- Cauã tem Flecha de Luz (↓ → Q), Huka-Huka (↓ ← W), Chamado da Mata (↓ ↓ Q) e Impacto Sísmico (↓ ↓ W). A animação do agarrão é uma adaptação de fliperama inspirada na luta do Xingu. Os dois lutadores ficam sincronizados até o impacto no chão. O dano e a carga saem uma vez na aterrissagem. O Chamado traz duas araras e cinco abelhas animadas, com cinco acertos que atravessam a guarda. O raio do Impacto passou de 3,45 para 5,4 unidades de arena.
- Espaço defende na luta e continua iniciando na seleção. L e Shift esquerdo seguem disponíveis. ↓ + Espaço ou ↓ + Defesa na tela fazem a defesa baixa. Contra a Boleadeira, a Rasteira, o Huka-Huka e o Impacto, só a defesa baixa impede a queda. A defesa reduz o dano.
- Naja tem dobok branco, faixa preta e detalhes violeta no modelo 3D. Giro Duplo (↓ → Q) acerta duas vezes. A Névoa Roxa (↓ ← W) sai junto com o chute vertical. Espiral (↓ ↓ Q) avança por cinco segundos com dez oportunidades de acerto. Sequência de Bandal (↓ ↓ W) alterna as pernas em seis chutes e derruba no último. Os chutes usam a mesma fase para animação e colisão. Os quatro golpes conservaram o dano total anterior.
- Passaram 37 testes com `node --test tests/*.test.cjs`. Conferidos no Chromium a seleção, os oito especiais, a defesa alta e baixa no teclado, a luta rápida e o treino. Para testar a guarda contra golpes específicos, foi acionado o ataque do alvo numa sessão isolada. Dois toques simultâneos contra a Boleadeira funcionaram no Chromium emulado em 390 × 844 e 844 × 390. Capturas em `output/web-game/briga-de-rua/` com prefixos `naja-` e `caua-`. Sem teste em celular físico ou publicação. Ponto para avaliar em partidas entre pessoas é o equilíbrio dos cinco segundos da Espiral.
