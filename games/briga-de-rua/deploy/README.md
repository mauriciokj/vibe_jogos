# Operação da beta

O código está na branch `codex/briga-de-rua`. O deploy é independente do catálogo, do Pavio, do Asfalto e da branch main da Vercel. Este pacote requer Node 22.22.1 ou compatível, Caddy, SQLite e systemd. Crie uma release limpa na VPS com o conteúdo de `git archive HEAD games/briga-de-rua games/river-raid-3d/vendor` em `/srv/vibe-briga/releases/<versão>`. Instale as dependências do servidor com `npm ci --omit=dev --omit=optional --ignore-scripts` no diretório server para Linux, ou empacote-as junto da release. Nunca envie o diretório de trabalho, credenciais ou bancos locais.

1. Na nova release, entre em `games/briga-de-rua`. Verifique `node --test tests/*.test.cjs`. Testes usam dados descartáveis e simulam o provedor.
2. Execute `bash deploy/activate.sh` como administrador. O script valida o novo bloco na primeira instalação, troca somente o serviço do jogo e mantém as demais entradas do Caddy. Mudanças futuras no bloco já instalado exigem revisão do arquivo em uso. Verifique `https://brigaderua.flowofdevelopment.com/health` e faça um treino.
3. Para reverter o código, execute o script da release anterior. O banco fica fora da release. O timer guarda sete cópias rotativas locais em `/var/backups/vibe-briga`. Para recuperação de desastre também é recomendável guardar cópias protegidas fora da VPS.

## Login Google

Defina `BRIGA_FIREBASE_WEB_KEY` no arquivo de ambiente do serviço. Use uma chave de navegador exclusiva do Briga de Rua, no projeto Firebase do Game Hub. Limite a lista de APIs a `identitytoolkit.googleapis.com` e `securetoken.googleapis.com`. Autorize apenas `https://brigaderua.flowofdevelopment.com/*`, `https://fir-d4471.firebaseapp.com/*` e `http://localhost:5191/*`. Mantenha a política `strict-origin` na página para o navegador enviar somente a origem ao Firebase. Confira o início do login e a rejeição de referências externas antes de alterar a chave anterior.

## Custos e acesso

O serviço lê `/etc/vibe-briga/beta.env`, restrito ao administrador. A geração fica pausada sem ativação explícita. Configure `BRIGA_BETA_UID_HASHES` com a lista separada por vírgulas de hashes SHA-256 dos UIDs Firebase aprovados. A chave exclusiva do projeto OpenAI pertence a `OPENAI_API_KEY`. Só configure `BRIGA_AI_ENABLED=1` depois de impor o teto mensal do projeto e conferir a tarifa. Reinicie apenas `vibe-briga`.

O banco `/var/lib/vibe-briga/local.sqlite` guarda o total da beta em `beta_spending`, com montantes em bilionésimos de dólar. Cada tentativa reserva US$ 0,10 antes do envio, incluindo a correção. O total não reinicia a cada mês. Uma falha ambígua mantém a reserva. As tarifas de GPT-6 Luna em modo padrão estão em `server/provider.cjs`. Confira a [tabela oficial](https://developers.openai.com/api/docs/pricing) antes de mudar de modelo ou preço. O teto do jogo não cobre tráfego por fora do servidor. Ao restaurar um banco, desative a geração até reconciliar o gasto com o painel.

Para consultas administrativas, entre em `/srv/vibe-briga/current/games/briga-de-rua` com acesso ao banco.

```sh
export BRIGA_STORE=/var/lib/vibe-briga
node server/review.cjs sugestoes
node server/review.cjs notas
node server/review.cjs comentarios
sqlite3 -readonly "$BRIGA_STORE/local.sqlite" 'SELECT status,count(*),sum(nano_usd)/1000000000.0 AS usd FROM beta_spending GROUP BY status'
```

A tabela de gastos é criada na primeira ativação do provedor. O ranking confere navegador, tempo mínimo e sequência de adversários. A simulação ainda é feita no cliente, portanto o placar é recreativo.

## Migração de vagas na versão 2.14.0

Faça uma cópia consistente do SQLite e teste a atualização em uma cópia privada na VPS. Na abertura do banco, `server/slots.cjs` migra as chaves de conta para conta e vaga. O procedimento é transacional e confere as referências antes de concluir. As fichas existentes ficam na vaga 1 e conservam todos os IDs. Verifique a integridade do banco e o ranking. Depois de começar a usar vagas adicionais, mantenha o servidor em uma versão compatível com as chaves compostas.

O pacote de cortesia é uma concessão administrativa local, vinculada a uma conta Google verificada. A função `courtesy(db, account, extra)` define o total de vagas extras, até cinco, sem somar concessões repetidas. Confira a conta e o convite antes de conceder. A API pública só pode selecionar uma vaga já liberada. O limite de gastos continua compartilhado por toda a beta.
