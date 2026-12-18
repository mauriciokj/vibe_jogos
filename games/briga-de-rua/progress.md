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

## V1 preservada e filmada

- A V1 está na branch [codex/briga-de-rua-v1 do Vibe Jogos](https://github.com/mauriciokj/vibe_jogos/commit/24091b2ee0cc518355a8fa2436a0bc5ca680c9b2). O commit inclui o jogo e seu cartão no catálogo. A gravação local fica em `output/web-game/briga-de-rua/Briga-de-Rua-V1-Torre-do-Gaucho.mp4`, com 1min48s, capítulos, vídeo 1080p a 30 fps e som original. O Gaúcho usa os quatro especiais e vence os cinco adversários. Os comandos foram automatizados contra a IA da V1. Sem narração.

## V2 local · lutadores, arenas e melhor de três

- Os modelos articulados receberam novos rostos, cabelos, luvas, detalhes de roupa e iluminação por arena. A animação das poses, os poderes, os controles e o arquivo `combat.js` continuam iguais aos da V1.
- A arena padrão da luta rápida acompanha a escolha do jogador. Clique na faixa de arena para abrir a galeria, ou troque com os botões laterais ou [ e ]. Luta rápida e treino lembram as escolhas separadamente. O treino começa na Academia e segue livre, sem cronômetro nem placar.
- A torre segue a arena do rival. Gaúcho joga no Pampa Gaúcho, Faísca no Cais Neon, Dendê no Pelourinho, Vulto na Laje do Sol, Naja no Jardim Botânico e Cauã no Igarapé. A próxima arena é carregada durante o duelo anterior. Os cinco novos fundos foram gerados com imagegen e codificados em WebP. As descrições estão em [ARTE.md](assets/ARTE.md).
- Luta rápida e torre exigem dois rounds vencidos. Marcadores junto aos nomes mostram o placar. Cada round começa com 60 segundos, vida cheia e barras vazias. Um empate repete o mesmo round. O histórico e a progressão contam apenas duelos decididos. A revanche começa em 0 × 0 e preserva a arena.
- Passaram 47 testes em `node --test tests/*.test.cjs`. Com Playwright, foram acionados os 24 especiais e verificados os cenários e as telas de seleção. Validação de empate, derrota, 2 × 1, revanche e histórico com finais de round simulados. Uma segunda execução completa da torre usou somente os comandos do Gaúcho contra a IA, com 10 rounds vencidos consecutivos. Verificações no Chromium em desktop e dimensões de celular, sem teste em aparelho físico. Prévias locais em `output/web-game/briga-de-rua/V2-{Arenas,Lutadores,Especiais}.png`. V2 sem publicação.

## V2 local · equilíbrio dos chutes

- A perna de apoio pivota e o quadril se desloca sobre ela antes da extensão. O lutador arma o joelho, controla a inclinação do tronco e recolhe a perna antes de voltar à guarda. A distância entre os lutadores orienta a flexão do joelho nos chutes de perto. A simulação em `combat.js` permaneceu igual.
- Os seis lutadores receberam o ajuste nos chutes alto, baixo e agachado. Também foram revistos os apoios dos golpes giratórios e da rasteira do Dendê, além dos chutes verticais, giros e trocas de perna da Naja.
- Passaram 56 testes com `node --test tests/*.test.cjs`, incluindo apoio para os dois lados e comprimento dos segmentos. No Chromium, os 18 testes de teclado em treino mantiveram 11 de dano com W, 9 com S e 9 com ↓ + W. Os mesmos comandos usados na gravação da V2 venceram os dez rounds com os mesmos resultados, inclusive a vitória final com 6/160 de vida (4% na tela).
- Comparativo local lado a lado, sem áudio e a 0,25× em `output/web-game/briga-de-rua/Briga-de-Rua-Chutes-Antes-e-Depois.mp4` (24 s). A gravação completa da V2 em `output/web-game/briga-de-rua/Briga-de-Rua-V2-Torre-do-Gaucho.mp4` e o recorte final continuam com a animação anterior. Publicação no YouTube do Flow adiada.


## V2 local · impulso no ar e apoio desde a guarda

- O salto tem velocidade horizontal independente da caminhada. Atacar ou soltar a direção mantém o impulso até o pouso. A seta oposta muda a direção no ar. O deslocamento do soco terrestre e a pausa de impacto dos golpes básicos ficam fora dos ataques em pleno salto. O recuo de um golpe recebido ainda interrompe o avanço. Na descida, mão, pé e rastro do chute acompanham a altura do rival.
- O chute no chão usa o ponto de apoio da guarda antes do primeiro quadro. O quadril e o peito avançam sobre esse ponto enquanto a outra perna arma e estende o golpe. Dendê aproveita o pé já apoiado na ginga. A Naja alterna o apoio do Bandal e os especiais que avançam preservam o deslocamento da luta.
- Passaram 64 testes em `node --test tests/*.test.cjs`. No Chromium, testados por teclado os três chutes terrestres e o soco e chute na descida dos seis lutadores. Foram confirmados os seis acertos do Bandal. O comparativo de 21 s está em `output/web-game/briga-de-rua/Briga-de-Rua-Apoio-e-Saltos.mp4`, a 0,25×, sem áudio.
- A nova trajetória muda a reprodução dos comandos antigos contra Naja. Uma nova simulação com comandos de teste recalculados para os dois rounds dela e os anteriores nos outros duelos venceu a torre com 6/160 de vida no último round. O vídeo original e os comandos da gravação foram preservados. Sem publicação.


## v2.1.1 local · salto para a frente com Q e W

- A aba do Chrome tinha sido aberta antes da atualização anterior de combat.js. O título e os endereços dos scripts do movimento agora identificam a v2.1.1. A versão local abre em http://127.0.0.1:5186/games/briga-de-rua/?v=2.1.1.
- A direção é capturada ao apertar o salto, inclusive em toques diagonais curtos. O golpe aéreo permite manter a caminhada ao pousar. A separação dos lutadores próximos volta ao normal aos poucos na descida. A câmera deixa o salto avançar na tela antes de voltar ao centro. O modelo e a animação dos chutes terrestres continuam iguais.
- Passaram 66 testes com `node --test tests/*.test.cjs`. O cliente Playwright verificou o treino de perto e de longe. O teste local `output/web-game/briga-de-rua/live-211.cjs` comparou os cinco scripts recebidos do servidor com o projeto, testou o salto em tempo real com Q e W e mediu o avanço dos seis lutadores nas duas distâncias em 24 casos. Inclui o salto soltando a seta ao socar. Sem publicação.

## v2.2.0 local · Agarrão

- Os seis têm o agarrão em E ou Agarrar no toque. De perto, o lutador puxa o adversário, deita de costas e usa o pé na cintura para lançá-lo por cima da cabeça. O golpe passa pela guarda em pé. Pular e abaixar antes do contato evitam a pega. Não gasta barra. O impacto no chão tira 14 de vida e conta um acerto. O Huka-Huka do Cauã permanece separado.
- A animação compartilhada preserva os limites da arena e troca os lados. O treino tem 11 exercícios e permite repor a posição durante o golpe. A CPU pode agarrar contra guarda alta.
- Passaram 76 testes com `node --test tests/*.test.cjs`. Os novos testes cobrem alcance, defesas, bordas, interrupção no treino, nocaute e posições 3D de cada lutador durante a projeção. No Chromium, o treino foi conferido com E no teclado e com o botão nas telas de 844 e 390 px. O cliente Playwright também confirmou que o soco no salto para a frente preserva o movimento. Imagens de conferência em `output/web-game/briga-de-rua/throw-review.jpg`, `throw-844.jpg`, `throw-390.jpg` e `v220-client`.

## Estudo visual do Gaúcho no Blender

- A geometria da guarda de fighters.js serviu de base. No Blender foram remodelados chapéu, bombacha, luvas, cotovelos e adereços e foram configurados materiais, iluminação e duas câmeras. Os modelos em uso no jogo continuam em Three.js.
- Arquivos locais em `output/web-game/briga-de-rua/` na raiz do projeto. A cena editável está em `Gaucho-Estudo.blend`, as imagens em `Gaucho-Blender.png` e `Gaucho-Retrato.png` e o personagem isolado em `Gaucho-Guarda.glb`. O Blender reabriu a cena e reimportou o GLB com 210.188 triângulos. A pose é fixa. Para uso no jogo, reduzir a malha e adaptar o modelo às animações.

## v2.3.0 local · Gaúcho do Blender e agarrão com trás + A

- O Gaúcho na seleção, no treino, nas lutas rápidas e na torre usa o estudo do Blender. O script `tools/export-gaucho.py` lê a cena editável, separa o cotovelo para a flexão dos braços e agrupa a geometria por articulação. Para gerar o arquivo novamente, execute o Blender com `-b Gaucho-Estudo.blend -P tools/export-gaucho.py` a partir da pasta do jogo, indicando o caminho do .blend. A malha no jogo tem 74.574 triângulos, 15 peças e 1,4 MB. `gaucho-model.js` usa cores, rugosidade e metalicidade dos materiais e responde à iluminação das arenas. O modelo original continua como alternativa durante o carregamento ou se a transferência falhar.
- Agarrão para os seis com trás + A de perto e em pé. Trás acompanha o lado do oponente. Há uma tolerância de 0,1 s no início do recuo. E e o botão extra foram removidos. A sozinho ou de longe continua soco baixo. No salto e agachado, A preserva o soco da postura.
- Passaram 79 testes com `node --test tests/*.test.cjs`. No Chromium foram conferidas duas projeções consecutivas em lados opostos, a remoção de E, a seleção do exercício e a combinação com dois dedos em 390 × 844 e 844 × 390. O cliente Playwright conferiu o soco no salto com o modelo novo.
- `output/web-game/briga-de-rua/Briga-de-Rua-Gaucho-Blender.mp4` usa dois modelos com a mesma simulação, iluminação e câmera. Foram conferidos 682 quadros a 30 fps, 1600 × 900, em sete cenas sem áudio. O script local de captura é `compare-blender.cjs` na mesma pasta.

## v2.3.1 local · Elenco em Three.js

- O Gaúcho usa novamente a geometria original de `fighters.js`, como os demais lutadores. Removidos o pré-carregamento e a troca de malha da experiência com Blender. O estudo, o vídeo e os arquivos de integração da v2.3.0 ficam em `output/web-game/briga-de-rua/` na raiz do projeto, fora da pasta do jogo. O comando trás + A continua disponível para os seis.
- Registrada em `ONLINE.md` a proposta de gerar a aparência a partir de dados e reutilizar as articulações e animações. O criador online continua planejado para outra versão.
- Os 78 testes ativos passaram. O teste exclusivo do modelo importado foi arquivado com o estudo. No Chromium foram conferidos os dois sentidos do agarrão, o comando com dois dedos em retrato e paisagem, o soco durante o salto e a ausência de requisições ao modelo externo.

## v2.4.0 local · Criação com Codex e ranking da torre

- Implementados `server/start.cjs` e `server/ai.cjs`. Acesso em http://127.0.0.1:5191/games/briga-de-rua/. Contas, rascunho privado e um registro por proprietário em SQLite. Instruções e limites do teste em `ONLINE.md`.
- O formulário pede nome, cidade, aparência, cenário, dois especiais livres, um especial de uma barra e outro de duas. O Codex do Mac gera uma ficha validada. A prévia apresenta o modelo, arena, comandos e tokens. O treino começa com barras cheias e permite voltar às descrições. O conjunto usa o mesmo esqueleto das lutas, com roupas, rosto, acessórios, pose, cores, cenário e golpes baseados na ficha.
- Seleção com o personagem próprio à esquerda, demais personagens em Comunidade, ranking público por usos e vitórias e totais na seleção. Só contam entradas na torre e duelos ganhos pelo jogador. A torre inclui os lutadores cadastrados e usa suas arenas. A estatística antiga misturava modos e não foi importada.
- Maré, boxeadora de Recife, gerada com gpt-6-luna e disponível na Comunidade do Mac de teste, sem proprietário. A ficha de exemplo consumiu 12.591 tokens de entrada e 280 de saída no Codex. Nenhuma chave de API adicionada.
- 83 testes passaram com `node --test tests/*.test.cjs`, incluindo as 19 técnicas em cada um dos quatro espaços, login e gravação. A queda na rajada e no enxame de duas barras passou para o último acerto. No Chromium, foram exercitados geração real, prévia, comandos no treino, revisão, registro, menu público, recarga, ranking, vitória simulada na torre, exclusão de vitória em luta rápida e telas em retrato e paisagem. Capturas em `output/web-game/briga-de-rua/creator-*.jpg` e `live-*.jpg`. O cliente da skill verificou o soco em salto em `v240-client/`.
- A próxima etapa online exige autenticação do portal, serviço de geração com preço aferido pela API e verificação dos resultados do combate no servidor.

## v2.5.0 local · Poderes descritos em etapas

- Diagnóstico da v2.4.0. O esquema restringia cada golpe a uma técnica existente. A geração nova descreve uma sequência temporizada por golpe. O interpretador aplica as ações de movimento, cópia, desaparecimento, giro, contato, projétil e efeitos no mesmo relógio do combate. O motor limita o dano e o custo. Fichas antigas continuam jogáveis.
- Adicionados corpo volumoso, roupa e capuz de ninja, animações, academia de artes marciais e comparação com a ficha antiga de um rascunho. Os textos privados e as credenciais não estão nos arquivos do jogo.
- Verificados no Chromium dois lutadores com oito poderes gerados pelo Codex. Entre os casos testados estão uma imobilização, um clone que lança o rival na direção do dono, um atropelamento com o corpo dobrado e um teleporte com chute e retorno. A comparação de prévias e o registro foram testados em banco temporário. O cliente da skill verificou soco em salto no treino em v250-training. A demonstração dos quatro poderes tem 497 quadros a 30 fps, sem áudio e com reprodução em velocidade reduzida.
- Próxima etapa para a versão online é ampliar as ações disponíveis conforme novos pedidos, validar o equilíbrio de combinações e medir a geração diretamente na API.

## v2.5.2 local · Direções, limite de edições e gesto de recusa

- Nos comandos de teclado e toque, a seta horizontal é interpretada conforme o lado do lutador no instante do toque. A lista de golpes, o treino e a faixa de comandos se atualizam após a troca de lado. O agarrão continua em trás + A de perto.
- O servidor guarda uma geração inicial e até três edições por conta com reserva antes da chamada. A prévia anterior é preservada quando o modelo rejeita um pedido. O formulário mostra o saldo. A última prévia pode ser testada e registrada mesmo com o saldo zerado. As prévias que existiam antes desta mudança começam com três edições.
- O servidor filtra termos explícitos e pede ao Codex uma análise por campo. O perfil exige correção quando bloqueado. Um poder bloqueado vira uma vaga perdida permanente, com gesto para a câmera, sem efeito no rival e com o mesmo custo em barras. A revisão preserva os poderes que não foram alterados.
- Passaram 102 testes com `node --test tests/*.test.cjs`. O Chromium verificou o teleporte repetido com teclado e toque, a lista de golpes espelhada, uma geração real descartável com um poder bloqueado, a recarga após esgotar as três edições e o soco em salto no servidor local. Vídeo do gesto em `output/web-game/briga-de-rua/briga-de-rua-gesto.mp4` e captura do cliente da skill em `v252-training/`.
- Para o lançamento online, medir falsos positivos e omissões da moderação em português e validar o limite com contas do portal. O gerador continua dependente das ações que o motor de combate sabe executar.

## v2.6.0 local · Programas de golpe gerados no criador

- A IA agora pode escrever expressões por quadro na etapa `program`. O mesmo interpretador numérico em `programs.js` é usado pelo navegador e pelo servidor. A lógica pode consultar estado, histórico de posições, tempo, memórias, trajetória e condição de contato. O motor mantém as regras de dano, defesa e barras. As etapas e os personagens anteriores continuam disponíveis.
- Na geração, a gramática é conferida e `server/playtest.cjs` simula os golpes novos de duas posições antes de salvar a prévia. A tela identifica os poderes programados. Mantidos o filtro, o limite de edições por conta e uma chamada por envio. O Codex local passou a raciocínio alto. Custo real da API ainda não aferido.
- Na primeira série com Cadência, houve fichas rejeitadas e uma reprodução do movimento no sentido incorreto. Foram revistas as instruções de geração, o contador individual dos objetos e os testes do histórico. A última ficha fez a trajetória inversa, inclusive no salto. A estrela acerta após o rival se abaixar e reaparece só no disparo. O disco quica três vezes e os dois orbes somam 45 de dano. Com o mesmo código, Farol foi gerado em uma tentativa. A lâmina passou pelo alvo com 160 de vida na ida e deixou 145 na volta. Nenhum personagem de teste foi salvo no banco do usuário.
- Passaram 107 testes. Verificados no Chromium os dois exemplos, registro temporário, recarga e treino dos originais com o cliente da skill em `output/web-game/briga-de-rua/v260-training`. Um HTTP 500 isolado de gym.js num servidor descartável não se repetiu nas quatro rodadas de conferência dos 17 scripts da versão local. Vídeo sem áudio em `output/web-game/briga-de-rua/briga-de-rua-golpes-ia.mp4`, 498 quadros a 30 fps.
- Próximos passos para produção incluem medir a taxa de fidelidade em pedidos novos, o tempo e o custo por ficha, e validar combinações competitivas. A simulação verifica limites e execução, sem garantir todos os detalhes do pedido.

## v2.6.1 local · Treino com os personagens do vídeo

- Farol e Cadência entram temporariamente pelo menu Comunidade ou pelos parâmetros `?treino=farol` e `?treino=cadencia`. As fichas de demonstração em `guests.js` preservam os quatro golpes de cada lutador, começam com duas barras e não ocupam a vaga de criação.
- Conferidos em Chromium os dois atalhos, o Pêndulo na ida e na volta, a recarga ao reiniciar, a saída pela pausa e a troca pelo menu Comunidade. O ranking preservou o elenco e não houve requisições de escrita. Captura do cliente da skill em `output/web-game/briga-de-rua/v261-farol/`.

## v2.7.0 local · Controle físico

- Controles pelo padrão do navegador com direcional e analógico esquerdo, ataques nas quatro posições frontais e defesa em qualquer botão superior ou gatilho. Cada guarda permanece ativa até o último botão ser solto. ↓ + defesa bloqueia por baixo. Leitura por quadro, zona morta e tratamento de diagonais. Atalhos, guia e indicações de golpe seguem o dispositivo ativo. A desconexão do controle em uso pausa a luta.
- Seleção, troca de modo e arena, rival, comunidade, pausa, treino e resultados acessíveis pelo controle. O teclado e os botões de toque continuam disponíveis.
- 111 testes passaram, incluindo quatro de controle. O cliente da skill confirmou o soco no salto com teclado em `output/web-game/briga-de-rua/v270-final`. Chromium com controles simulados confirmou os quatro ataques, direcional, analógico, troca de lado, guarda alta e baixa, sobreposição de botões de defesa, especiais com e sem barras, treino com Farol, pausa, perda de conexão e teclado. Um erro HTTP 500 em gym.js não voltou nas quatro entradas seguintes na academia.
- Falta verificar em hardware real, sobretudo identificação de controles sem mapeamento padrão e os nomes dos botões auxiliares em cada navegador.

## v2.8.0 · Conta Google e revisão de prompts

- Login Google pelo Firebase do Game Hub em localhost, com verificação no servidor. A vinculação pela conta local mantém o personagem e o limite de uma geração e três edições. O servidor bloqueia repetir a mesma autorização de envio.
- Histórico privado no SQLite por 90 dias com texto original, pedido filtrado, ficha, bloqueios, modelo, tokens disponíveis, conta interna e versão registrada. O utilitário local `server/review.cjs` permite consultar e marcar as revisões. Instruções em ONLINE.md.
- 116 testes passaram. Playwright alcançou a tela de contas do Google sem entrar em uma conta real. Com identidade e gerador simulados, foram verificados criação, edição, registro, reabertura e saída em memória. O cliente da skill registrou o treino do Gaúcho em `output/web-game/briga-de-rua/v280-final`.
- A verificação local confirmou a integridade do SQLite e os dois personagens existentes. O histórico começou vazio. Falta concluir o login com uma conta Google pessoal. Não houve implantação online.

## v2.9.0 · Poderes reativos e invocações

- O motor permite armar ações por até 10 s, dispará-las ao sofrer dano ou bloquear e executar uma animação de remontagem. O treino agora inclui o alvo Socar. O Codex pode programar grupos de unidades com estados distintos e combinar esses programas com a pose de braços cruzados.
- A criação tem uma autocorreção limitada por envio, com validação estática, testes de combate, diagnóstico de sobreposição e contabilização de tokens. A formação também tem separação física para os robôs. Um pedido recusado por moderação não é reenviado pelo mecanismo de correção.
- Os dois programas gerados pelo Codex local foram testados no navegador com a mesma simulação do jogo. As prévias alternativas preservam o texto de cada versão, permitem testar sem cobrar e registram o resultado escolhido pelo jogador.
- 126 testes passaram. Treino por Playwright da skill em `output/web-game/briga-de-rua/v290-final`. O soco do Gaúcho acertou no ar. Os testes de reação e grupo alcançaram o limite de 45 de dano cada.
- O criador continua local. A linguagem limita o que o modelo pode implementar. Mecânicas ou aparências inéditas fora desses recursos exigem ampliar o jogo.

## v2.10.0 · Biblioteca de mecânicas

- A segunda passagem do Codex pode criar condições persistentes e trajetórias parametrizadas. O motor executa as novas regras na gramática numérica, testa os parâmetros e simula as duas direções de combate. Regras aprovadas são gravadas na mesma transação que a prévia. Há duas etiquetas na prévia e o treino tem um alvo que pula.
- O teste real com duas contas fictícias revelou um limite numérico fixo na condição. A compilação agora transforma comparações simples em parâmetros e testa se os valores realmente alteram a execução. O teste final recompilou a regra escrita pelo Codex da primeira conta e a segunda a reutilizou em uma chamada. O navegador confirmou gelo no segundo pulo e fogo no terceiro, 45 de dano por golpe. Só a regra genérica validada foi adicionada à instalação local, com zero usos reais.
- 133 testes passaram. A verificação do treino com o cliente da skill está em `output/web-game/briga-de-rua/v2100-final`. O servidor local está em `http://localhost:5191/games/briga-de-rua/?v=2.10.0`. Nenhum deploy externo.
- Novos eventos ou recursos gráficos sem representação nas instruções do motor continuam exigindo desenvolvimento.

## v2.11.0 · Avaliação dos poderes

- Em **Minha prévia** e **Meu personagem**, o criador avalia cada golpe com 1 a 5 estrelas e pode escrever um comentário de até 280 caracteres. É possível salvar só os golpes testados, alterar ou retirar notas. Cada versão tem notas independentes e o registro preserva as da prévia escolhida.
- A rota privada de avaliações confere a sessão Google e a propriedade da versão. O SQLite guarda a nota por 90 dias após sua atualização. A consulta local `node games/briga-de-rua/server/review.cjs notas` mostra médias e quantidades. Use `comentarios` para as 100 avaliações mais recentes ou o número da geração para a análise com pedido e ficha.
- 135 testes passaram. Chromium com login fictício e SQLite em memória validou treino, retorno, salvamento parcial, recarga, teclado, registro e alteração ou remoção de notas. Layout conferido em 1280×720, 390×844 e 320×640. Imagens em `output/web-game/briga-de-rua/ratings-*.jpg`. Cliente da skill em `output/web-game/briga-de-rua/v2110-final` confirmou o soco no salto do Gaúcho. Versão local em http://localhost:5191/games/briga-de-rua/?v=2.11.0&criar=1. Sem publicação externa.

## v2.12.0 · Beta na VPS

- Nova área de sugestões, com quatro assuntos, mensagens privadas por 90 dias e leitura em `review.cjs sugestoes`. Teste em banco descartável com Chromium no desktop e no celular emulado.
- O servidor de produção usa HTTPS via Caddy, sessões seguras, controle de acesso ao criador e limites por cliente. O provedor exige ativação explícita e mantém a verba de US$ 10 da beta em SQLite. Os 139 testes incluem o custo simulado das duas tentativas e a reserva depois de falha.
- Configuração e operação em `deploy/README.md`. O limite externo e o custo com a API real devem ser conferidos separadamente.

## v2.12.1 · Rendeira

- A Rendeira, de Florianópolis, entra como convidada em `?treino=rendeira` com duas barras. O treino preserva a vaga do jogador, as edições e o ranking.
- Apenas a sequência que lançou o adversário pode finalizar a queda no ar. A proteção no chão continua valendo. O criador testa o impulso de lançamentos com finalização aérea nas duas direções antes de guardar o ajuste, sem outra chamada ao modelo.
- Validação local com 143 testes e os quatro comandos no Chromium. A Ressaca acertou duas vezes e causou 45 de dano. O Nó de Renda imobilizou o alvo por dois segundos após uma defesa dentro da janela de cinco segundos.

## v2.12.2 · Chave web de autenticação

- A chave de navegador do Briga de Rua passa a ser configurada fora do Git. O cliente recebe somente a chave web de autenticação pela rota pública `GET /api/briga/firebase`.
- O navegador envia apenas a origem ao serviço de autenticação. A chave dedicada tem restrições de sites e APIs no Google Cloud. O escopo do login continua vinculado ao mesmo projeto Firebase e aos UIDs existentes.
- 144 testes locais passaram, incluindo ausência de configuração, formato inválido, leitura restrita à chave pública e bloqueio de acesso ao arquivo de ambiente.

## v2.12.3 · Ranking geral da torre

- A seleção e o ranking identificam o total compartilhado do site e separam os números do servidor de testes ou do navegador sem conexão. O placar abre por usos, com links diretos em `?ranking=usos` e `?ranking=vitorias`.
- O cliente aplica o total devolvido pelo servidor e consulta o ranking a cada 20 segundos durante a seleção ou com a classificação aberta. As partidas em curso preservam a ordem da torre. A contagem histórica continua nas tabelas existentes.
- 145 testes passaram. Em dois contextos Chromium com SQLite descartável, uma entrada na segunda sessão atualizou o total exibido pela primeira sem trocar a ordenação. Telas conferidas em 1280×740 e 375×812.

## v2.13.0 · Visual por foto

- O criador aceita referência opcional de rosto, até a cintura ou de corpo inteiro. A análise gera opções de peças do Three.js. A prévia permite girar, ampliar, trocar a armação e ajustar o rosto. A conta que já registrou seu personagem pode experimentar um visual no treino privado.
- Há quatro análises de imagem por conta, com validação de convite e tamanho, fila e teto compartilhado com a criação por texto. A imagem e as notas de figurino não vão para o histórico. O servidor aplica à ficha apenas um visual da conta e ajustes validados.
- Giro é uma demonstração de treino em `?treino=giro`. Teste real de corpo inteiro com imagem sintética e uma geração de poderes. Estimativa com base nos tokens de cada chamada de US$ 0,000329675 e US$ 0,001579550. A armação foi ajustada para redonda na prévia.
- 151 testes passaram, incluindo as sequências do Giro nos dois sentidos, limites e privacidade. Chromium em 1280×960 e 390×844 com conta em memória e respostas reaproveitadas do teste. Registro, treino particular e volta ao criador preservaram a ficha pública e as estatísticas. Os outros enquadramentos foram cobertos com respostas simuladas.

## v2.13.1 · Acesso ao treino por foto

- O atalho **Testar minha foto** fica no topo da ficha registrada. O link `?foto=1` abre a foto diretamente e preserva o destino durante o login. Contas sem convite podem selecionar outra conta Google sem sair da tela. A lista de acesso e a regra de uma vaga continuam valendo.
- 152 testes locais passaram. O teste de navegador usou a ficha pública do Haru, identidades simuladas, uma resposta de foto já disponível e banco em memória. Com a vaga ocupada e zero edições, o treino manteve os poderes, a ficha publicada e o ranking. Telas conferidas em 1280×720 e 375×812.

## v2.14.0 · Meus lutadores

- A primeira vaga preserva personagens, edições, prévias, avaliações e estatísticas existentes. O servidor valida a vaga com a sessão Google e o pacote liberado no banco. As vagas extras têm saldos independentes de foto e criação. A fila e o limite de gastos continuam compartilhados. A cortesia não gera pagamentos.
- O menu mostra as seis vagas do pacote máximo, com acesso por texto ou foto e retorno às prévias. Um personagem próprio permanece ao lado dos originais na seleção. Cada ID mantém a sua posição no ranking.
- 154 testes passaram, incluindo migração, proteção contra vaga indevida, isolamento de prévias e limite de seis. O teste Chromium com dados descartáveis percorreu as cinco vagas extras no computador e conferiu o menu no celular. Próxima etapa comercial, se aprovada, é a integração de pagamentos confirmados pelo servidor.

## v2.14.1 · Manter conectado

- Login Google com persistência marcada por padrão. A sessão do jogo é válida por até 90 dias e expira depois de 30 dias sem uso. A consulta automática ao ranking não renova a sessão. Quem desmarca a opção recebe um cookie temporário com limite de uma hora no servidor. Sessões emitidas antes da atualização conservam o prazo anterior.
- O servidor mantém o identificador da sessão durante a renovação para preservar os envios do criador. Sair e trocar a conta revogam a sessão daquele navegador. A sessão local legada continua com 15 minutos.
- 158 testes passaram. Em Chromium com HTTPS e login Google simulado, o formulário foi enviado após um avanço de duas horas. Após reiniciar o navegador e o servidor de teste com um avanço de mais 24 dias, a prévia e as seis vagas continuaram acessíveis. Também conferidos o logout e a opção temporária no celular emulado.

## v2.15.0 · Duelo on-line

- Conferi as salas do Asfalto Bruto e do Pavio. O Briga de Rua usa o mesmo padrão de WebSocket no servidor Node, com canal em `/online`, pareamento público, convite privado, partida com dois humanos e revanche. Visitantes podem escolher o elenco público. O placar da torre continua separado.
- O servidor escolhe o lado e o quadro de cada comando e executa o combate compartilhado a 120 Hz. A tela antecipa a entrada e recalcula apenas os quadros que ainda aguardam confirmação. A fila de cada jogador preserva a direção dos especiais, defesa e agarrão. Os modelos são independentes quando os dois escolhem o mesmo lutador.
- 169 testes locais passaram. O cliente Playwright e dois contextos Chromium verificaram fila e convite, entrada por código e por link, bloqueio, especial espelhado, chute aéreo, retorno ao treino, vitória 2 a 0 e revanche. O teste reproduzível `node tools/latency.cjs 75` registrou 26 disparos antes da confirmação, RTT mediano de 153,8 ms e resposta local mediana de 8,3 ms (p95 de 21,8 ms). A medição de resposta vai da tecla ao estado do golpe no quadro local.
- Em um ensaio de CPU com 64 salas em memória por 2.400 passos, o p95 do lote foi 0,56 ms no Mac. O ensaio inclui a serialização das mensagens e não cobre o transporte pela internet ou a capacidade da VPS. Próxima validação em duas redes com o proxy HTTPS. Nesta versão sair ou perder o socket encerra a sala.

## Inicialização do duelo no Mac

- O servidor de teste temporário parou e a porta 5297 passou a recusar conexões. O atalho Jogar Local.command executa o servidor na própria janela do Terminal com o banco local do jogo, abre a seleção on-line e reutiliza uma instância existente na mesma porta.
- Confirmei a seleção no navegador integrado e os duelos em dois contextos Chromium, com convite, busca pública, guarda, especial, salto e retorno ao treino.
