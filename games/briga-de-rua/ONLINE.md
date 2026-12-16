# Briga de Rua · Próxima versão online

## Decisões de produto de Maurício

- Qualquer pessoa poderá consultar o elenco público e jogar com um lutador já cadastrado, mesmo sem criar o próprio. Os seis originais vão continuar disponíveis.
- O login será obrigatório antes de gerar ou cadastrar um personagem. Cada conta poderá registrar **um único lutador**.
- O jogador descreverá a aparência, a personalidade e o funcionamento dos golpes especiais. A IA do jogo vai transformar a descrição num lutador com dois especiais de sequência, um de uma barra e um de duas barras.
- Depois do registro, o lutador ficará disponível para qualquer pessoa escolher nas disputas online.
- No modo desafio, o jogador enfrentará todos os outros lutadores cadastrados. A torre vai do menor ao maior número de vitórias de cada personagem. A posição mais alta é de quem mais venceu.
- Visitantes poderão consultar os dois rankings sem login e sem cadastrar um lutador.

| Ranking | Medida | Ordem |
| --- | --- | --- |
| Vitórias | Número de vitórias de cada lutador | Mais vitórias primeiro |
| Mais usados | Quantas vezes cada personagem foi escolhido para jogar, inclusive por visitantes | Mais partidas primeiro |

## Como os rankings funcionam

Se alguém escolher o Vulto e vencer com ele, o Vulto ganha um uso e uma vitória. Se outra pessoa perder jogando com o Vulto, o total dele será de dois usos e uma vitória. A torre considera apenas as vitórias. O total de usos mostra a popularidade de cada lutador.

## Proposta de implementação

1. Reaproveitar a autenticação do Game Hub quando validada. Conferir a sessão no servidor **antes** de iniciar a geração e também na confirmação. Impor uma chave única de proprietário no banco para evitar cadastros duplicados por duas abas. Não expor a identidade privada da conta na ficha pública.
2. Usar a chave da IA exclusivamente no servidor. Validar descrição, nome e arte. Converter o resultado para um esquema de dados limitado a efeitos e animações aprovados. Dano, duração, alcance, custos e limites de combo ficam sob controle do jogo. Nunca executar código gerado pelo jogador ou pela IA.
3. Registrar o uso no começo de uma partida válida, uma vez por participante e partida. Não contabilizar prévia, treino, reconexões ou adversários automáticos como escolha humana. Atribuir vitórias ao lutador usado, independentemente de quem o escolheu. Validar o resultado no servidor e gravá-lo uma vez por partida. Se houver ranking de jogadores no futuro, mantê-lo separado do de personagens.
4. Exibir ambos os rankings com posição, nome, retrato, total, pesquisa e paginação. Usar identificador estável como desempate. Congelar a ordem dos rivais ao iniciar uma torre, salvar progresso e atualizar no próximo desafio.
5. Verificar em produção de teste o acesso de visitante, duas tentativas simultâneas de cadastro, escolha de lutador de outra conta, contagem após desconexão, partidas sem vencedor e ordenação das duas listas.

Há um laboratório de autenticação e combate em `../arena-identidade/`. A regra atual de quatro especiais e a escolha pública de personagens deste documento prevalecem sobre as hipóteses antigas do laboratório. Nesta primeira versão os dados de vitória são apenas deste navegador. Nenhum login, chave de IA, ranking remoto ou servidor de partidas está ativo no Briga de Rua.
