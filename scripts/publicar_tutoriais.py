"""Publica os vídeos tutoriais no start (14/12/2026, pedido do Viny): só para quem entrou no sistema.

Os arquivos vão para start-cerebro-dados/tutoriais (fora da pasta pública) pelo token do cPanel (a conta de FTP não alcança essa pasta); a API do start entrega com a sessão
conferida (GET /api/tutoriais e /api/tutoriais/arquivo/<nome>). Sobe só o que mudou e grava a lista (lista.json).

Uso: python scripts/publicar_tutoriais.py <pasta-com-os-arquivos> <lista.json>
A lista: {"versao": "14/12/2026", "videos": [{"arquivo": "00-processo-completo.mp4", "poster": "00-....jpg",
          "legenda": "00-....vtt", "titulo": "...", "etapa": "...", "duracao": "12 min", "descricao": "..."}]}
"""
import json, re, sys, tempfile, uuid, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "servidor"))
import cpanel  # noqa: E402  (lê as credenciais fora do git)

NOME = re.compile(r"^[0-9]{2}-[a-z0-9-]+\.(mp4|jpg|vtt)$")


def enviar_grande(local, pasta):
    """Como cpanel.enviar, mas com tempo maior (vídeos de até ~150 MB)."""
    c = cpanel.credenciais()
    limite = uuid.uuid4().hex
    corpo = b"".join([
        f"--{limite}\r\nContent-Disposition: form-data; name=\"dir\"\r\n\r\n{cpanel.HOME}/{pasta}\r\n".encode(),
        f"--{limite}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\n1\r\n".encode(),
        f"--{limite}\r\nContent-Disposition: form-data; name=\"file-1\"; filename=\"{local.name}\"\r\nContent-Type: application/octet-stream\r\n\r\n".encode(),
        local.read_bytes(), f"\r\n--{limite}--\r\n".encode(),
    ])
    req = urllib.request.Request(f"https://{c['CPANEL_HOST']}/execute/Fileman/upload_files", data=corpo,
                                 headers={"Authorization": f"cpanel {c['CPANEL_USER']}:{c['CPANEL_TOKEN']}", "Content-Type": f"multipart/form-data; boundary={limite}"})
    with urllib.request.urlopen(req, timeout=1800) as r:
        j = json.loads(r.read().decode("utf-8"))
    return j.get("status") == 1, j.get("errors")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    pasta, lista_arq = Path(sys.argv[1]), Path(sys.argv[2])
    lista = json.loads(lista_arq.read_text(encoding="utf-8"))
    nomes = []
    for v in lista["videos"]:
        for k in ("arquivo", "poster", "legenda"):
            if v.get(k):
                if not NOME.match(v[k]) or not (pasta / v[k]).exists():
                    sys.exit(f"Arquivo inválido ou ausente: {v[k]}")
                nomes.append(v[k])
    destino = "start-cerebro-dados/tutoriais"
    cpanel.api2("Fileman", "mkdir", path=f"{cpanel.HOME}/start-cerebro-dados", name="tutoriais", permissions="0750")
    r = cpanel.uapi("Fileman", "list_files", dir=f"{cpanel.HOME}/{destino}")
    remotos = {x.get("file"): int(x.get("size") or -1) for x in (r.get("data") or [])}
    for n in nomes:
        tam = (pasta / n).stat().st_size
        if remotos.get(n) == tam:
            continue
        if n in remotos:  # a conta tem pouco espaço: apaga a versão antiga antes (evita a falha "You must specify at least one file")
            cpanel.api2("Fileman", "fileop", op="unlink", sourcefiles=f"{cpanel.HOME}/{destino}/{n}")
        ok, erros = enviar_grande(pasta / n, destino)
        if not ok:
            sys.exit(f"Falha ao enviar {n}: {erros}")
        print(f"⬆️  {n} ({tam / 1048576:.1f} MB)")
    with tempfile.TemporaryDirectory() as tmp:
        a = Path(tmp) / "lista.json"
        a.write_text(json.dumps(lista, ensure_ascii=False), encoding="utf-8")
        ok, erros = cpanel.enviar(a, destino)
        if not ok:
            sys.exit(f"Falha ao enviar a lista: {erros}")
    print(f"✅ {len(lista['videos'])} tutoriais publicados no start (só para quem entrou)")


if __name__ == "__main__":
    main()
