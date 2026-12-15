"""Liga o armazém ao start (ADR-021): cria o endereço na Cloudflare e grava armazem.json na pasta de dados da hospedagem.
Uso (chamado por instalar-no-mac.sh): python3 ligar.py <id-do-tunel> <endereco> <armazem.env>. Não imprime a chave."""
import json, re, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "servidor"))
import cloudflare, cpanel  # noqa: E402

tunel, host, env = sys.argv[1:4]
if not re.fullmatch(r"[0-9a-f-]{36}", tunel):
    sys.exit("id do túnel inválido")
chave = re.search(r"^ARMAZEM_CHAVE=([a-f0-9]{64})$", Path(env).read_text(), re.M).group(1)
alvo = f"{tunel}.cfargotunnel.com"
z = cloudflare.zona("win7.ai")
existentes = [x for x in cloudflare.registros(z["id"]) if x["name"] == host]
if not existentes:
    r = cloudflare.api("POST", f"/zones/{z['id']}/dns_records", {"type": "CNAME", "name": host, "content": alvo, "proxied": True, "ttl": 1, "comment": "Armazém do start no Mac Mini (ADR-021)"})
    if not r.get("success"):
        sys.exit(f"Não consegui criar o endereço: {r.get('errors')}")
elif existentes[0]["content"] != alvo:
    if "ADR-021" not in (existentes[0].get("comment") or ""):
        sys.exit(f"{host} já existe e aponta para outro lugar: nada foi alterado")
    r = cloudflare.api("PUT", f"/zones/{z['id']}/dns_records/{existentes[0]['id']}", {"type": "CNAME", "name": host, "content": alvo, "proxied": True, "ttl": 1, "comment": "Armazém do start no Mac Mini (ADR-021)"})
    if not r.get("success"):
        sys.exit(f"Não consegui atualizar o endereço: {r.get('errors')}")
print(f"endereço {host} -> túnel")
with tempfile.TemporaryDirectory() as tmp:
    a = Path(tmp) / "armazem.json"
    a.write_text(json.dumps({"url": f"https://{host}", "chave": chave}))
    ok, erros = cpanel.enviar(a, "start-cerebro-dados")
if not ok:
    sys.exit(f"Não consegui gravar a configuração: {erros}")
cpanel.api2("Fileman", "fileop", op="chmod", metadata="0600", sourcefiles=f"{cpanel.HOME}/start-cerebro-dados/armazem.json")
print("armazem.json gravado na hospedagem (0600)")
