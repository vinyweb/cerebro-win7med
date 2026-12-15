#!/bin/zsh
# Instala o armazém do start no Mac Mini (ADR-021), na conta que roda o robô 3. Pode rodar de novo: não refaz o que existe.
# A chave nasce aqui e vai direto para o servidor pelo token do cPanel: não aparece na tela nem passa por conversa.
set -euo pipefail
AQUI=${0:A:h}; REPO=${AQUI:h}
BASE=$HOME/.armazem-start
EXIGE=/Volumes/Win7-SSD/Midia; RAIZ=$EXIGE/start-win7
PORTA=4792; HOST=arquivos-start.win7.ai
[ -d "$EXIGE" ] || { echo "SSD externo não montado"; exit 1; }
umask 077; mkdir -p "$BASE" "$RAIZ"; chmod 700 "$BASE" "$RAIZ"
if [ ! -f "$BASE/armazem.env" ]; then
  print -l "ARMAZEM_CHAVE=$(openssl rand -hex 32)" "ARMAZEM_RAIZ=$RAIZ" "ARMAZEM_EXIGE=$EXIGE" "ARMAZEM_PORTA=$PORTA" > "$BASE/armazem.env"
fi
cp "$AQUI/armazem.mjs" "$BASE/armazem.mjs"
# PM2 é o padrão dos serviços do Mac Mini: religa se cair e volta depois de reiniciar (pos-boot + pm2 save)
servico() { # nome, programa, argumentos...
  local nome=$1 prog=$2; shift 2
  if pm2 describe "$nome" >/dev/null 2>&1; then pm2 restart "$nome" >/dev/null; else
    (cd "$BASE" && pm2 start "$prog" --name "$nome" --interpreter none --restart-delay 5000 -- "$@" >/dev/null); fi
  echo "serviço $nome: $(pm2 jlist | /usr/bin/python3 -c "import sys,json; print([x['pm2_env']['status'] for x in json.load(sys.stdin) if x['name']=='$nome'])")"
}
servico armazem-start /opt/homebrew/bin/node "$BASE/armazem.mjs" --env "$BASE/armazem.env"
for n in {1..20}; do curl -sf "http://127.0.0.1:$PORTA/saude" && break; sleep 0.5; done; echo
# Túnel próprio: não lê nem altera os que já existem. O login do Cloudflare salvo no Mac é de outra conta, que não tem
# win7.ai (o endereço responderia 1033); por isso o túnel nasce no computador do Viny e a credencial chega pronta aqui.
[ -f "$BASE/tunel.json" ] || { echo "Falta $BASE/tunel.json: cloudflared tunnel create arquivos-start na conta do win7.ai"; exit 1; }
ID=$(/usr/bin/plutil -extract TunnelID raw -o - "$BASE/tunel.json")
print -l "tunnel: $ID" "credentials-file: $BASE/tunel.json" "protocol: http2" "ingress:" "  - hostname: $HOST" "    service: http://127.0.0.1:$PORTA" "  - service: http_status:404" > "$BASE/tunel.yml"
servico armazem-start-tunel /opt/homebrew/bin/cloudflared tunnel --no-autoupdate --config "$BASE/tunel.yml" run
W7_CREDENCIAIS=/Users/Shared/cerebro-config/credenciais.env python3 "$AQUI/ligar.py" "$ID" "$HOST" "$BASE/armazem.env"
echo "Falta gravar a lista do PM2 (pm2 save) para os dois voltarem depois de reiniciar o Mac."
