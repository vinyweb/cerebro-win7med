#!/bin/zsh
# Instala o armazém do start no Mac Mini (ADR-021), na conta que roda o robô 3. Pode rodar de novo: não refaz o que existe.
# A chave nasce aqui e vai direto para o servidor pelo token do cPanel: não aparece na tela nem passa por conversa.
set -euo pipefail
AQUI=${0:A:h}; REPO=${AQUI:h}
BASE=$HOME/.armazem-start; AG=$HOME/Library/LaunchAgents
EXIGE=/Volumes/Win7-SSD/Midia; RAIZ=$EXIGE/start-win7
PORTA=4792; HOST=arquivos-start.win7.ai
[ -d "$EXIGE" ] || { echo "SSD externo não montado"; exit 1; }
umask 077; mkdir -p "$BASE" "$RAIZ"; chmod 700 "$BASE" "$RAIZ"
if [ ! -f "$BASE/armazem.env" ]; then
  print -l "ARMAZEM_CHAVE=$(openssl rand -hex 32)" "ARMAZEM_RAIZ=$RAIZ" "ARMAZEM_EXIGE=$EXIGE" "ARMAZEM_PORTA=$PORTA" > "$BASE/armazem.env"
fi
cp "$AQUI/armazem.mjs" "$BASE/armazem.mjs"
agente() { # rótulo, comando...
  local rot=$1; shift; local arq=$AG/$rot.plist
  { echo '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>'
    echo "<key>Label</key><string>$rot</string><key>ProgramArguments</key><array>"
    for a in "$@"; do echo "<string>$a</string>"; done
    echo "</array><key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer><key>StandardOutPath</key><string>$BASE/$rot.log</string><key>StandardErrorPath</key><string>$BASE/$rot.log</string></dict></plist>"
  } > "$arq"
  launchctl bootout "gui/$(id -u)/$rot" 2>/dev/null || true; sleep 1
  launchctl bootstrap "gui/$(id -u)" "$arq"
}
agente com.win7.armazem-start /opt/homebrew/bin/node "$BASE/armazem.mjs" --env "$BASE/armazem.env"
for n in {1..20}; do curl -sf "http://127.0.0.1:$PORTA/saude" && break; sleep 0.5; done; echo
# túnel próprio: não lê nem altera os túneis que já existem
if [ ! -f "$BASE/tunel.json" ]; then
  cloudflared tunnel --config /dev/null create --credentials-file "$BASE/tunel.json" arquivos-start >/dev/null 2>&1
fi
ID=$(/usr/bin/plutil -extract TunnelID raw -o - "$BASE/tunel.json")
print -l "tunnel: $ID" "credentials-file: $BASE/tunel.json" "protocol: http2" "ingress:" "  - hostname: $HOST" "    service: http://127.0.0.1:$PORTA" "  - service: http_status:404" > "$BASE/tunel.yml"
agente com.win7.armazem-start-tunel /opt/homebrew/bin/cloudflared tunnel --no-autoupdate --config "$BASE/tunel.yml" run
W7_CREDENCIAIS=/Users/Shared/cerebro-config/credenciais.env python3 "$AQUI/ligar.py" "$ID" "$HOST" "$BASE/armazem.env"
