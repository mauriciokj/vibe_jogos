#!/bin/zsh
# Inicia o servidor apenas no próprio Mac, enquanto esta janela estiver aberta.
set -eu
cd "${0:A:h}"
export BRIGA_PORT=5297
export NODE_ENV=development
base="http://127.0.0.1:$BRIGA_PORT"
url="$base/games/briga-de-rua/?online=1"

erro() {
  print -u2 -- "$1"
  read -r '?Pressione Enter para fechar.'
  exit 1
}

servidor_pronto() {
  /usr/bin/curl --noproxy '*' -fsS --max-time 1 "$base/games/briga-de-rua/" 2>/dev/null |
    /usr/bin/grep -q 'Briga de Rua v'
}

if servidor_pronto; then
  print -- "O jogo já está rodando em $url"
  /usr/bin/open "$url"
  exit 0
fi

# Ao abrir pelo Finder, o zsh pode não ter carregado o NVM.
for pasta in "${NVM_DIR:-$HOME/.nvm}"/versions/node/v*/bin(NOn) /opt/homebrew/bin /usr/local/bin; do
  if [[ -x "$pasta/node" ]] && "$pasta/node" -e "require('node:sqlite')" 2>/dev/null; then
    export PATH="$pasta:$PATH"
    break
  fi
done
node -e "require('node:sqlite')" 2>/dev/null || erro 'Instale o Node 22.22 ou mais recente para abrir o jogo.'
if [[ ! -d server/node_modules/ws || ! -d server/node_modules/firebase-admin ]]; then
  print -- 'Instalando as dependências do jogo…'
  npm ci --prefix server --omit=dev --ignore-scripts --no-audit --no-fund || erro 'Falha ao instalar as dependências do jogo.'
fi

print -- "Briga de Rua · $url"
print -- 'Deixe esta janela aberta para jogar. Pressione Control + C para encerrar.'
(
  for tentativa in {1..60}; do
    if servidor_pronto; then
      /usr/bin/open "$url"
      exit 0
    fi
    sleep 0.2
  done
) &
node server/start.cjs || erro 'Não consegui iniciar o servidor. Confira a mensagem acima.'
