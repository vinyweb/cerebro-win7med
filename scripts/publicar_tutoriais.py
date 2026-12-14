"""Publica os vídeos tutoriais no start (14/12/2026, pedido do Viny): só para quem entrou no sistema.

Os arquivos vão para start-cerebro-dados/tutoriais (fora da pasta pública) por FTP; a API do start entrega com a sessão
conferida (GET /api/tutoriais e /api/tutoriais/arquivo/<nome>). Sobe só o que mudou e grava a lista (lista.json).

Uso: python scripts/publicar_tutoriais.py <pasta-com-os-arquivos> <lista.json>
A lista: {"versao": "14/12/2026", "videos": [{"arquivo": "00-processo-completo.mp4", "poster": "00-....jpg",
          "legenda": "00-....vtt", "titulo": "...", "etapa": "...", "duracao": "12 min", "descricao": "..."}]}
"""
import ftplib, hashlib, json, os, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "servidor"))
import cpanel  # noqa: E402  (lê as credenciais fora do git)

NOME = re.compile(r"^[0-9]{2}-[a-z0-9-]+\.(mp4|jpg|vtt)$")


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
    c = cpanel.credenciais()
    ftp = ftplib.FTP_TLS(c["FTP_HOST"], timeout=120)
    ftp.login(c["FTP_USER"], c["FTP_PASS"]); ftp.prot_p()
    ftp.cwd("start-cerebro-dados")
    if "tutoriais" not in ftp.nlst():
        ftp.mkd("tutoriais")
    ftp.cwd("tutoriais")
    remotos = {}
    try:
        ftp.retrlines("MLSD", lambda l: remotos.__setitem__(l.split(";")[-1].strip(), int(re.search(r"size=(\d+)", l).group(1)) if "size=" in l else -1))
    except ftplib.error_perm:
        pass
    for n in nomes:
        tam = (pasta / n).stat().st_size
        if remotos.get(n) == tam:
            continue
        with open(pasta / n, "rb") as f:
            ftp.storbinary(f"STOR {n}.parcial", f, blocksize=1 << 20)
        ftp.rename(f"{n}.parcial", n)
        print(f"⬆️  {n} ({tam / 1048576:.1f} MB)")
    tmp = lista_arq.with_suffix(".envio.json")
    tmp.write_text(json.dumps(lista, ensure_ascii=False), encoding="utf-8")
    with open(tmp, "rb") as f:
        ftp.storbinary("STOR lista.json", f)
    tmp.unlink()
    ftp.quit()
    print(f"✅ {len(lista['videos'])} tutoriais publicados no start (só para quem entrou)")


if __name__ == "__main__":
    main()
