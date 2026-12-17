#!/bin/sh
set -eu
umask 077
cd /var/backups/vibe-briga
slot="dia-$(date -u +%u).sqlite"
sqlite3 -readonly /var/lib/vibe-briga/local.sqlite ".timeout 5000" ".backup 'diario.tmp'"
test "$(sqlite3 -readonly diario.tmp 'PRAGMA quick_check;')" = ok
mv -f diario.tmp "$slot"
