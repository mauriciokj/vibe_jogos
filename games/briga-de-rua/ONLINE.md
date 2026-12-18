# Briga de Rua · v2.15.0

## Duelo on-line · 1 contra 1

Na seleção, abra **On-line** e escolha um lutador. Vale usar os seis originais e qualquer lutador registrado da comunidade. A partida é aberta a visitantes e não gasta créditos de criação nem altera o ranking da torre.

- **Buscar rival** junta dois jogadores que estão na fila. A arena é a da primeira pessoa que entrou na fila.
- Para chamar alguém, escolha a arena, entre em **Sala privada → Criar sala** e use **Copiar convite**. Quem abrir o link escolhe seu lutador e aperta **Entrar**. Também dá para digitar os seis caracteres em **Sala privada**.
- As duas telas mantêm os mesmos lados. O HUD identifica **Você** e **Rival**, mostra o tempo de ida e volta ao servidor em milissegundos e exibe os comandos conforme a direção do seu personagem. Teclado, controle e toque usam a mesma sequência.
- Vence quem ganhar dois rounds. Empates repetem o round. Os dois participantes precisam aceitar a revanche. Os menus de golpes e de saída deixam a luta em andamento. Uma saída ou desconexão encerra a sala. A espera por um adversário dura até três minutos.

### Execução e latência

No Mac, dê dois cliques em **Jogar Local.command** na pasta do jogo. O atalho abre [o duelo local](http://127.0.0.1:5297/games/briga-de-rua/?online=1) na porta 5297. Deixe a janela do Terminal aberta durante o jogo. Para testar a busca, abra o mesmo link em duas janelas no Mac e aperte **Buscar rival** em ambas. Para encerrar o servidor, use Control + C no Terminal.

Para iniciar manualmente, rode `npm ci --prefix server` e `node server/start.cjs` na pasta do jogo. Nesse caso a porta padrão é 5191. O serviço local aceita conexões apenas do próprio computador. Para duas redes, o servidor Node precisa receber o upgrade de WebSocket em `/online` pelo proxy HTTPS do jogo. Cada sala vive em uma única instância e é descartada ao sair.

O servidor valida a ficha pública e simula o combate a 120 passos por segundo. Cada mudança de controle recebe o lado, a ordem e o quadro atribuídos pelo servidor. O rival recebe a mudança imediatamente. O servidor confirma o avanço a cada seis passos ou quando há eventos e compara o estado de combate com os navegadores a cada segundo. A tela avança com o comando local antes da confirmação. Uma entrada tardia faz o navegador recalcular apenas o trecho previsto a partir do último quadro confirmado, limitado a 36 passos. Som, efeitos de impacto e pontuação usam a simulação confirmada. Um atraso maior ainda pode produzir correções visíveis.

- `node --test tests/online.test.cjs` testa sincronização, duelos com poderes programados, limitações das salas, origem do canal, placar e revanche.
- Com Playwright e Chromium instalados, `node tools/latency.cjs 75` cria um banco em memória e joga uma melhor de três em dois contextos independentes. O argumento adiciona 75 ms por sentido às mensagens do jogo. O teste mede o intervalo entre a tecla e o primeiro quadro em que o estado local registra o golpe. A medição não inclui o tempo de exibição física do monitor. Use `0` como referência local.

## Beta pública

[Briga de Rua](https://brigaderua.flowofdevelopment.com/) roda em um serviço Node independente na VPS. O Caddy termina HTTPS e encaminha o host para o serviço local. Somente o jogo e as rotas da API ficam públicos. A página inicial redireciona para `/games/briga-de-rua/`. Veja [operação da beta](deploy/README.md).

O balão **Sugestões** recebe ideias, problemas, comentários de equilíbrio e pedidos sobre o criador. Visitantes também podem enviar. As mensagens ficam privadas por 90 dias no banco ativo. O servidor limita envios e não armazena IP ou conta na sugestão. O comando `node server/review.cjs sugestoes` mostra as últimas 100 mensagens a quem tem acesso ao banco.

A criação paga fica desligada por padrão. Quando ativada, exige login Google e convite da beta. Cada conta começa com uma vaga. Cada vaga inclui uma criação e três edições. A fila tem no máximo três solicitações, com uma em execução por vez. Uma solicitação pode usar até duas chamadas. A configuração local continua usando o Codex do Mac.

## Visual por foto

O [Giro](https://brigaderua.flowofdevelopment.com/?treino=giro) é uma demonstração de treino criada com uma referência sintética de corpo inteiro. O link não usa vaga, análise ou pontos da torre.

- Abra [Testar minha foto](https://brigaderua.flowofdevelopment.com/?foto=1) com a conta convidada. Se estiver com outro login, use **Trocar conta Google**. Na seleção, o atalho fica no topo de **Meu personagem**. Mesmo com a vaga ocupada e sem edições, você pode usar seu saldo de fotos para treinar em privado. Em uma conta convidada sem lutador, a foto vai para o formulário de criação.
- Selecione uma foto sua ou autorizada, de até 16 MB. O enquadramento é automático ou manual. Um retrato orienta o rosto e o cabelo. Meio corpo acrescenta a parte de cima da roupa. Corpo inteiro inclui o porte, a calça e os calçados. Use os ajustes para descrever o que falta ou trocar o figurino. A prévia é uma interpretação em peças estilizadas do jogo.
- Só **Montar visual** envia a imagem, reduzida e recodificada no navegador. Na beta a API da OpenAI recebe a cópia com `store: false`. Consulte as [regras de retenção do provedor](https://developers.openai.com/api/docs/guides/your-data). O jogo não grava a foto no SQLite, no histórico de prompts nem na ficha pública. No Mac o Codex usa um JPEG temporário removido após a execução.
- Há quatro análises por vaga, separadas da geração e das três edições. Uma recusa de conteúdo também usa análise. A prévia mais recente pode ser reaberta sem reenviar a imagem. Girar, ampliar, ajustar o rosto e a armação e testar o lutador não consomem análises.
- **Usar este visual** leva a aparência para o formulário de estilo, cenário e especiais. Em uma conta já registrada, **Testar no treino** usa os golpes existentes e mantém a ficha pública e o ranking intactos.

## Meus lutadores

Contas com vagas extras abrem [Meus lutadores](https://brigaderua.flowofdevelopment.com/?criar=1). Escolha uma vaga para iniciar um personagem por texto ou foto. **Criar com foto** abre a primeira vaga livre. Para abrir a foto de uma vaga específica use, por exemplo, [a segunda vaga](https://brigaderua.flowofdevelopment.com/?foto=1&vaga=2). Em uma vaga registrada, a foto muda apenas o treino privado.

Cada vaga guarda sua própria prévia, visual, golpes, arena e saldo de criação. Ao registrar o lutador, a ficha passa a ter um ID público com estatísticas próprias. Para trocar o lutador exibido ao lado dos originais, abra sua ficha e clique em **Escolher meu lutador**.

O pacote máximo em teste inclui cinco vagas de cortesia além da primeira. As mesmas regras de combate e moderação valem para todos. A concessão é feita no servidor, sem processar pagamentos. Preços a avaliar em uma etapa futura incluem R$ 4,90 por uma vaga extra, R$ 9,90 por três e R$ 14,90 por cinco.

## Testar no Mac · v2.15.0

O login do jogo usa uma chave web própria do Firebase. Configure `BRIGA_FIREBASE_WEB_KEY` em `server/.env.firebase` (ignorado pelo Git) ou no ambiente. Para testar o login, use `http://localhost:5191`. A API do jogo entrega somente o identificador público do navegador. O segredo da OpenAI permanece no servidor.

Na raiz de Jogos, instale as dependências uma vez com `npm ci --prefix games/briga-de-rua/server`. Rode `node games/briga-de-rua/server/start.cjs` (testado com Node 25.9.0) e abra [Briga de Rua local](http://localhost:5191/games/briga-de-rua/). O processo escuta apenas na interface local. Para o Google, use `localhost` no endereço. Uma página estática sozinha permite jogar com os originais e usar o ranking do navegador, mas o criador e a comunidade dependem deste servidor.

Para experimentar os lutadores do vídeo sem gastar uma edição, acesse **Comunidade → Testar no treino** ou abra diretamente o [Farol](http://localhost:5191/games/briga-de-rua/?treino=farol) ou a [Cadência](http://localhost:5191/games/briga-de-rua/?treino=cadencia).

1. Acesse [Crie seu personagem](http://localhost:5191/games/briga-de-rua/?v=2.15.0&criar=1). Se já tinha uma conta neste Mac, use **Já tenho conta local**, digite seu apelido e senha e escolha **Vincular Google**. Isso preserva o lutador, a prévia e o saldo de edições. Uma conta nova começa em **Entrar com Google**.
2. Preencha nome, cidade, aparência, arena, dois especiais livres e dois especiais de barra. Clique em **Gerar com Codex**.
3. Confira o visual, a arena, as quatro sequências e o consumo de tokens. **Testar no treino** já dá duas barras. Use **B** para recarregar e **P → Voltar à prévia** para avaliar, editar ou registrar.
4. **Registrar lutador** ocupa a vaga da conta e publica apenas a ficha jogável nesta instalação. Até registrar, a prévia é privada e pode ser substituída. Depois, o cartão fica à esquerda dos originais. **Comunidade** lista os demais criados e pode ser usada sem login.

Cada vaga tem uma primeira geração e até **três edições**. O servidor reserva o envio antes de chamar o modelo e guarda o contador no SQLite. Testar, abrir de novo ou enviar a mesma prévia não gasta uma edição. Uma resposta do modelo que rejeite a ideia também conta. Erros de validação local e falhas de conexão não descontam tentativas. Ao atingir o limite, a última prévia ainda pode ser testada e registrada. Prévia existente antes da v2.5.2 conta como a primeira geração.

O criador filtra termos explícitos e pede ao modelo uma análise de contexto para o perfil e para cada golpe. Se houver conteúdo sexual ou escatológico no nome, na cidade, na aparência ou no cenário, o usuário deve corrigir a descrição. Em uma prévia gerada, cada poder bloqueado perde sua vaga definitivamente. O comando mantém o custo em barras e só faz o lutador olhar para a câmera e balançar o indicador. Nas edições, a ficha conserva os golpes cujas descrições ficaram iguais. A moderação automática pode errar e precisará de avaliação antes de abrir o cadastro ao público.

Os comandos de luta usam frente e trás em relação à direção do lutador. O primeiro especial é ↓, frente, Q e o segundo é ↓, trás, W. O agarrão usa trás + A de perto. O treino, o painel de golpes e a lista durante a pausa exibem as setas correspondentes. A seleção e o formulário mostram os exemplos para o lutador que começa à esquerda.

A base SQLite fica em `~/Library/Application Support/Briga de Rua/local.sqlite`. O diretório e a porta podem ser trocados com `BRIGA_STORE` e `BRIGA_PORT`. Os dados são locais. O servidor encaminha apenas os campos de criação ao Codex autenticado no Mac. As credenciais da conta do jogo ficam fora do pedido ao modelo. Cada geração usa a sessão e os limites do Codex, com o modelo configurável por `BRIGA_CODEX_MODEL` (padrão `gpt-6-luna`). Para trocar de executável, configure `CODEX_APP_RUNTIME_CLI_PATH`.

O modelo devolve uma ficha estruturada. `server/ai.cjs` valida os campos e `atelier.js` monta peças e cenário. Para os poderes, o modelo escreve uma sequência de até 18 etapas por golpe, com tempos, posições, trajetórias e efeitos próprios. `powers.js` interpreta essas etapas dentro da simulação. Por exemplo, é possível teleportar, realizar um chute com janela de impacto e voltar à posição inicial. O dano é dividido entre os impactos pelos pesos relativos. As barras, o teto de dano e a colisão continuam sob controle do jogo. Ações de mobilidade ou imobilização podem ter dano zero.

### Avaliar os poderes

Em **Minha prévia** ou **Meu personagem**, escolha **Avaliar poderes**. Dê de 1 a 5 estrelas para indicar quanto cada golpe ficou parecido com o que você pediu. Depois de escolher uma nota, você pode comentar em até 280 caracteres. Clique em **Salvar notas**. Pode avaliar só os golpes testados, alterar uma nota ou usar o × da linha para retirá-la e apagar o comentário ao salvar.

Só a conta criadora pode avaliar o lutador. Cada versão tem notas próprias. O registro preserva as notas da prévia escolhida. O jogo guarda a última nota por golpe e versão na tabela privada `power_rating` por 90 dias após a avaliação ou sua atualização. A avaliação não consome edições, não chama o Codex e fica fora do ranking e da ficha pública.

Na raiz de Jogos, consulte o resumo e as 100 avaliações mais recentes com os comandos abaixo.

```sh
node games/briga-de-rua/server/review.cjs notas
node games/briga-de-rua/server/review.cjs comentarios
```

O resumo mostra contagem e média por espaço de golpe e no total. Baixas são notas 1 ou 2, regulares são 3 e altas são 4 ou 5. Golpes sem avaliação ficam fora da média. Use o número de `geracao` na consulta individual para comparar `avaliacoes`, `pedido` e `ficha`. Uma avaliação de personagem antigo pode ficar sem referência se a geração for anterior ao histórico ou se já tiver expirado.

### Autenticação e histórico privado

**Manter conectado neste dispositivo** vem marcado ao entrar com Google. No mesmo navegador, o login continua ao fechar e reabrir o jogo. Ele vence após 30 dias sem uso ou 90 dias desde o login, o que ocorrer primeiro. Abrir o jogo, usar o criador e jogar a torre renovam o prazo de inatividade. A atualização automática do ranking não o renova. Para um computador compartilhado, desmarque a opção e use **Sair da conta** ao terminar. Sem a opção, o cookie é temporário e o servidor limita a sessão a uma hora.

O servidor [verifica o token com o Firebase Admin](https://firebase.google.com/docs/auth/admin/verify-id-tokens) e exige um login Google recente com e-mail verificado. O Firebase fica em memória apenas durante essa troca. O jogo emite seu próprio cookie de sessão HttpOnly. Na beta ele exige HTTPS. O banco guarda o hash do identificador, o prazo de inatividade e o limite absoluto da sessão persistente. Sair ou trocar de conta invalida a sessão anterior deste navegador. Revogar o acesso no Google não encerra imediatamente uma sessão já emitida pelo jogo. Ao vincular uma conta local, o jogo encerra as sessões antigas e remove a senha local.

O F12 mostra o login e os dados enviados ao servidor do jogo. O Codex roda no servidor. O jogo rejeita o reenvio de um pedido já processado e exige uma nova autorização de envio para cada geração. Mesmo que alguém imite a interface, o servidor confere a sessão e a cota da conta. Um jogador autenticado ainda pode enviar pedidos próprios dentro do limite. O servidor também limita as tentativas de login e o volume de envios por minuto. A torre continua aberta para visitantes.

A tabela `prompt_history` no SQLite guarda o texto dos oito campos após validar os tamanhos e normalizar o texto, a versão encaminhada ao modelo, a conta interna, data, bloqueios, custo em tentativas, ficha resultante e, quando disponíveis, modelo e tokens. Cada edição tem seu próprio registro. O campo `character_id` marca a versão escolhida ao registrar. Não há preenchimento retroativo. A revisão não coleta senhas, cookies, tokens de autenticação nem campos arbitrários do navegador.

Os registros são privados, disponíveis para quem tem acesso ao banco no Mac. O jogo não oferece rota de consulta pública. O histórico dura **90 dias**. A limpeza roda ao iniciar o servidor e a cada hora. A prévia ativa permanece na conta até ser substituída ou registrada. O personagem cadastrado e o saldo de edições têm vida independente do histórico.

Na raiz de Jogos, consulte as últimas 100 entradas ou substitua `12` pelo número que aparece na coluna `id`.

```sh
node games/briga-de-rua/server/review.cjs
node games/briga-de-rua/server/review.cjs pendente
node games/briga-de-rua/server/review.cjs 12
node games/briga-de-rua/server/review.cjs 12 ajustar
node games/briga-de-rua/server/review.cjs 12 ok
```

Compare `pedido`, `enviado` e `ficha` para saber onde a ideia mudou. As marcações `pendente`, `ok` e `ajustar` servem para a equipe revisar o caso sem mudar o lutador nem descontar tentativas.

| Resultado | Significado |
| --- | --- |
| pending | Geração iniciada, sem conclusão registrada |
| filtered | O filtro local barrou o perfil antes do envio |
| rejected | A IA terminou, mas a ficha ou o pedido foi recusado |
| failed | Houve falha técnica e a tentativa foi devolvida |
| ready | A ficha passou nos testes do jogo. Veja também os golpes bloqueados |

Pedidos inválidos, duplicados ou sem autorização não criam uma nova geração. O serviço de produção usa sua própria base persistente e o provedor da API fica separado da execução local do Codex.

### Jogar com controle

Conecte por USB ou Bluetooth, abra o jogo e aperte um botão. O ícone de controle no canto superior da seleção abre o guia. Os botões abaixo seguem as posições do mapeamento padrão do navegador. Controles genéricos e de fliperama podem ter outra ordem. O jogo usa um controle por vez.

| Ação | Xbox | PlayStation |
| --- | --- | --- |
| Soco alto / chute alto | X / Y | □ / △ |
| Soco baixo / chute baixo | A / B | × / ○ |
| Defesa | LB, LT, RB ou RT | L1, L2, R1 ou R2 |
| Pausar / lista de golpes | Menu / View | Options / Share |
| Encher barras / mudar alvo no treino | RS / LS | R3 / L3 |
| Confirmar / voltar | A / B | × / ○ |
| Trocar modo na seleção | LB / RB | L1 / R1 |
| Trocar arena na seleção | LT / RT | L2 / R2 |
| Escolher rival / comunidade | X / Y | □ / △ |

Use o direcional ou o analógico esquerdo para se movimentar e fazer os especiais. Segure ↓ com qualquer botão de defesa para bloquear golpes baixos. Trás + soco baixo de perto dá o agarrão. No treino, mova o analógico direito para os lados para trocar o exercício ou para baixo para repor a posição.

### Biblioteca de mecânicas

Desde a v2.10.0, o servidor consulta a tabela `mechanic` do SQLite antes de gerar uma ficha. Ele seleciona até 16 regras por afinidade de palavras, uso e recência. O Codex recebe identificadores, nomes genéricos, tipos, parâmetros e sinais de entrada. Os dados da conta e os pedidos dos outros jogadores ficam fora dessa consulta.

Quando os recursos existentes não bastam, a segunda passagem do Codex pode criar uma regra reutilizável e já aplicá-la ao golpe. Ela compartilha o limite de uma autocorreção por envio. A prévia indica **Mecânica nova** ou **Da biblioteca**. O efeito, o dano de cada vaga e a aparência continuam próprios de cada ficha.

- `watch` observa a simulação com memória por até dez segundos e escreve `fire` para iniciar as demais etapas uma única vez. Pode desenhar uma marca com `x` e `y`. A âncora `marker` usa a posição da marca no disparo. Há contadores de acertos dados e recebidos, defesas e saltos de ambos os jogadores.
- `pattern` define uma trajetória ou um movimento de corpo parametrizado. As duas famílias usam a mesma gramática numérica de `program` e aceitam até dois parâmetros, `argA` e `argB`. O compilador pode transformar um limite numérico simples em parâmetro.
- As referências `watchRef` e `patternRef` são resolvidas no servidor. A ficha guarda a regra que passou no teste, para que uma versão futura não altere um personagem já registrado.

O servidor testa se variar os parâmetros muda os resultados e simula o golpe nas duas direções antes de gravar a mecânica e a prévia na mesma transação. O código da regra, seus parâmetros e sua identificação genérica ficam na biblioteca independentemente dos 90 dias do histórico de revisão. Um golpe bloqueado, um programa que não compila ou um teste que falha não acrescenta uma regra à biblioteca.

No treino, **T** também oferece **Pular**. Uma configuração de teste possível é pedir um golpe de duas barras que mantenha o jogador livre e detone uma marca no terceiro salto do adversário. Use **B**, **↓ ↓ W** e escolha o alvo **Pular**.

O Codex amplia as combinações de regras executáveis pelo jogo. Não recebe permissão para alterar o servidor, executar JavaScript enviado por jogadores ou instalar dependências. Uma entrada física, um modelo ou uma animação que a linguagem não consiga expressar ainda pode exigir desenvolvimento. As simulações não verificam todos os significados possíveis de uma descrição.

### Reações e grupos programáveis

A partir da v2.10.0 o modelo pode deixar qualquer roteiro armado por até 10 segundos usando `react`. O primeiro dano não defendido que o lutador sobreviver ou a primeira defesa, conforme a condição escolhida, dispara as etapas seguintes. Sem esse evento, o prazo vence e o golpe termina. A espera permite andar, pular, defender e atacar. A opção de remontagem separa as peças do modelo por 1,18 s e as devolve às articulações. Não recupera vida nem reverte um nocaute.

Em `squad` a IA escreve um único programa para múltiplos objetos, com índice, memória, posição, tamanho e sinais de contato individuais. O jogo instancia de 2 a 6 unidades. Cada uma pode acertar uma ou duas vezes, dividindo o dano do especial. As formas incluem robô articulado, estrela, anel, esfera e lâmina. O motor separa os robôs quando se sobrepõem. A pose `cross` permite cruzar os braços independentemente das invocações.

No treino, use **B** para encher as barras e **↓ ↓ W** para o especial de duas barras. Com uma reação equipada, **T** alterna de **Parado** para **Socar**. O alvo se aproxima e tenta atingir o lutador. No controle, clique no analógico esquerdo para trocar o alvo.

A IA compõe as ações e programa comportamentos usando a linguagem do motor. A simulação verifica execução, dano, disparo de reações e formação dos grupos. O servidor pode enviar o diagnóstico ao modelo para uma única autocorreção, dentro da mesma tentativa do jogador. Os tokens das duas chamadas entram no recibo. O verificador não garante que todo detalhe da descrição tenha sido representado. Uma nova capacidade fora dessa linguagem ainda pode exigir uma alteração do motor.

### Golpes programados pela IA

O criador escreve a lógica nova na própria ficha do personagem. As técnicas com a etiqueta **Programado pela IA** têm pelo menos uma etapa `program`. O servidor e o navegador interpretam apenas expressões numéricas com a gramática de `programs.js`. Cada etapa pode manter oito variáveis de memória entre quadros e ler as posições dos dois lutadores até 2,5 segundos antes do início do golpe. Não há acesso a código JavaScript, rede, arquivos, credenciais ou atualizações arbitrárias de vida e placar.

Para testar, descreva a trajetória, o gatilho e o efeito do contato. Se um poder depender da postura do rival, mude o alvo no treino com **T**. Um golpe de reposicionamento pode ser testado andando e pulando antes do comando.

- Cada golpe admite até quatro programas entre suas 18 etapas. Cada programa tem no máximo 28 atribuições, 320 tokens e 980 caracteres. A execução é síncrona com a simulação de 120 passos por segundo.
- Os programas podem calcular posição e altura do próprio lutador, trajetória, orientação e raio do objeto e a condição de contato. O eixo horizontal começa na posição de lançamento, positivo para a frente. O eixo vertical parte do chão. O motor resolve as colisões, a guarda, o dano e as barras. Cada objeto acerta no máximo uma vez. A variável `hits` é local ao objeto e `totalHits` considera o golpe inteiro.
- O servidor valida a gramática e testa a ficha em dois cenários usando a simulação do jogo antes de salvar a prévia. Isso verifica execução, limites físicos e dano. A correspondência com o texto precisa ser conferida no treino. A simulação não faz outra chamada ao modelo.
- O criador usa uma chamada do Codex local por envio e até uma chamada adicional de autocorreção, com esforço de raciocínio alto. O tempo de geração e o consumo de tokens podem aumentar.

O gerador pode combinar poses, cópia temporária, teleporte, movimento em arco, rotação do corpo encolhido, contatos, projéteis, efeitos e grafismos. Não executa código arbitrário. Se o modelo indicar algo essencial sem suporte, a tela informa a limitação e mantém o rascunho. As fichas antigas continuam jogáveis pelo caminho anterior. Quando há uma revisão de uma prévia antiga, é possível alternar entre as duas. Registrar ou gerar de novo encerra a comparação.

Na prévia, os tokens correspondem à execução pelo Codex. Para estimar o preço de produção, medir a chamada real com a futura chave de servidor, incluindo os tokens em cache e as tentativas de regeneração.

## Decisões de produto de Maurício

- Qualquer pessoa poderá consultar o elenco público e jogar com um lutador já cadastrado, mesmo sem criar o próprio. Os seis originais vão continuar disponíveis.
- O login será obrigatório antes de gerar ou cadastrar um personagem. Cada vaga permite registrar um lutador.
- O jogador descreverá a aparência, a personalidade e o funcionamento dos golpes especiais. A IA do jogo vai transformar a descrição num lutador com dois especiais de sequência, um de uma barra e um de duas barras.
- Depois do registro, o lutador fica disponível para qualquer pessoa escolher nas disputas on-line.
- No modo desafio, o jogador enfrentará todos os outros lutadores cadastrados. A torre vai do menor ao maior número de vitórias de cada personagem. A posição mais alta é de quem mais venceu.
- Visitantes poderão consultar os dois rankings sem login e sem cadastrar um lutador.

| Ranking | Medida | Ordem |
| --- | --- | --- |
| Vitórias | Número de vitórias de cada lutador | Mais vitórias primeiro |
| Mais usados | Entradas na torre com o lutador, inclusive por visitantes | Mais entradas primeiro |

## Como os rankings funcionam

No site, o [ranking geral](https://brigaderua.flowofdevelopment.com/?ranking=usos) agrega todas as partidas da torre, inclusive as de visitantes sem login. A classificação abre pelos usos e também permite [ordenar por vitórias](https://brigaderua.flowofdevelopment.com/?ranking=vitorias). O servidor de desenvolvimento e o treino offline usam dados separados.

Um uso é uma entrada na torre. Cada duelo vencido em melhor de três vale uma vitória. Quem entrar uma vez com o Vulto e vencer três rivais soma um uso e três vitórias ao Vulto. Reiniciar a luta no mesmo andar preserva o uso. Rounds individuais, treino, prévia, luta rápida, duelos on-line e rivais automáticos ficam de fora. A ordem da torre é definida pelas vitórias no início da subida. O ranking começa do zero na v2.4.0 porque o total antigo incluía lutas rápidas.

## Aparência dos lutadores criados pelos jogadores

Manter a modelagem por código no Three.js, como nos seis lutadores originais. A proposta é converter a descrição do jogador em dados de aparência, como proporções, cabelo, roupa, cores e acessórios. O jogo monta o personagem com essas peças e reutiliza as articulações e animações de `fighters.js`. Na versão online, salvar também a versão das peças para que todos vejam o mesmo lutador.

## Proposta de implementação

1. Levar a autenticação Google do protótipo para o servidor online. Conferir a sessão no servidor **antes** de iniciar a geração e também na confirmação. Impor uma chave única por proprietário e vaga no banco para evitar cadastros duplicados por duas abas. Não expor a identidade privada da conta na ficha pública.
2. Usar a chave da IA exclusivamente no servidor. Validar descrição, nome e arte. Converter o resultado para um esquema de dados limitado a efeitos e animações aprovados. Dano, duração, alcance, custos e limites de combo ficam sob controle do jogo. Nunca executar código gerado pelo jogador ou pela IA.
3. Registrar um uso por entrada na torre e gravar cada duelo vencido uma única vez. Não contabilizar prévia, treino, reconexões ou adversários automáticos como escolha humana. Atribuir vitórias ao lutador usado, independentemente de quem o escolheu. Validar o resultado no servidor e gravá-lo uma vez por partida. Se houver ranking de jogadores no futuro, mantê-lo separado do de personagens.
4. Exibir ambos os rankings com posição, nome, retrato, total, pesquisa e paginação. Usar identificador estável como desempate. Congelar a ordem dos rivais ao iniciar uma torre, salvar progresso e atualizar no próximo desafio.
5. Verificar em produção de teste o acesso de visitante, duas tentativas simultâneas de cadastro, escolha de lutador de outra conta, contagem após desconexão, partidas sem vencedor e ordenação das duas listas.

Há um laboratório de autenticação e combate em `../arena-identidade/`. A regra atual de quatro especiais e a escolha pública de personagens deste documento prevalecem sobre as hipóteses antigas do laboratório. A autenticação local e os resultados informados pelo navegador servem para o protótipo. Antes de abrir a disputa online, validar resultados no servidor, trocar o login local pela conta do portal e substituir o Codex local pela integração da API.
