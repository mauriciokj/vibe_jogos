#!/bin/bash
# Run on the VPS from an unpacked, root-owned, previously tested release.
set -eu -o pipefail
here=$(cd "$(dirname "$0")" && pwd -P)
release=$(cd "$here/../../.." && pwd -P)
base=/srv/vibe-briga
[[ "$release" == "$base"/releases/* ]] && test -f "$release/games/briga-de-rua/server/start.cjs" || exit 1
cd "$here"
install -d -m 700 /etc/vibe-briga /var/backups/vibe-briga
config=/etc/caddy/Caddyfile
before=$(sha256sum "$config")
new=$(mktemp /etc/caddy/Briga.XXXXXX)
cp -p "$config" "$new"
if ! grep -Fq 'brigaderua.flowofdevelopment.com' "$config"; then
    printf '\n' >> "$new"
    cat brigaderua.caddy >> "$new"
    caddy validate --config "$new" --adapter caddyfile
else
    grep -Fq 'reverse_proxy 127.0.0.1:5191' "$config"
fi
install -m 644 vibe-briga.service vibe-briga-backup.service vibe-briga-backup.timer /etc/systemd/system/
systemctl daemon-reload
switch_release() {
    ln -s "$1" "$base/.next-$$"
    mv -Tf "$base/.next-$$" "$base/current"
    systemctl restart vibe-briga
}
previous=$(readlink "$base/current" || true)
switch_release "$release"
if ! curl --silent --show-error --fail --retry 5 --retry-delay 1 --retry-connrefused -H 'Host: brigaderua.flowofdevelopment.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:5191/health; then
    if [[ -n "$previous" ]]; then switch_release "$previous"; fi
    exit 1
fi
systemctl enable vibe-briga
systemctl enable --now vibe-briga-backup.timer
systemctl start vibe-briga-backup.service
if ! cmp -s "$config" "$new"; then
    test "$(sha256sum "$config")" = "$before"
    save=/var/backups/vibe-briga/Caddyfile-pre-$(date +%s)
    cp -p "$config" "$save"
    mv -f "$new" "$config"
    if ! systemctl reload caddy; then
        cp -p "$save" "$config"
        systemctl reload caddy
        exit 1
    fi
else
    unlink "$new"
fi
systemctl is-active vibe-briga vibe-briga-backup.timer caddy vibe-pavio vibe-asfalto
