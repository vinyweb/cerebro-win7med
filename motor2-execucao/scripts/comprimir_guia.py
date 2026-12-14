"""Comprime o guia de gravação da Win7 Med (páginas só com imagem 3840x2160) para o repositório. Robô 3, ADR-016.

Uso: python motor2-execucao/scripts/comprimir_guia.py <guia-original.pdf> [motor2-execucao/ativos/guia-gravacao-win7med.pdf]
Cada página vira um JPEG de 1600 px de largura na mesma página de 960x540 pt. Alvo: menos de 1,5 MB no total.
"""
import io
import sys
from pathlib import Path

import fitz
from PIL import Image

PADRAO = Path(__file__).resolve().parents[1] / 'ativos' / 'guia-gravacao-win7med.pdf'


def main():
    if len(sys.argv) < 2:
        print('Uso: python comprimir_guia.py <guia-original.pdf> [saida.pdf]', file=sys.stderr)
        sys.exit(2)
    origem = Path(sys.argv[1])
    destino = Path(sys.argv[2]) if len(sys.argv) > 2 else PADRAO
    destino.parent.mkdir(parents=True, exist_ok=True)
    with fitz.open(origem) as d:
        novo = fitz.open()
        for p in d:
            imagens = p.get_images()
            if not imagens:
                raise SystemExit(f'página {p.number + 1} sem imagem: o guia mudou de formato')
            pix = fitz.Pixmap(d, imagens[0][0])
            if pix.alpha or pix.n > 3:
                pix = fitz.Pixmap(fitz.csRGB, pix)
            img = Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')
            img = img.resize((1600, round(1600 * img.height / img.width)), Image.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, 'JPEG', quality=80, optimize=True, progressive=True)
            pagina = novo.new_page(width=p.rect.width, height=p.rect.height)
            pagina.insert_image(pagina.rect, stream=buf.getvalue())
        novo.set_metadata({'title': 'Guia Profissional: Gravação de Vídeos com Smartphone', 'author': 'Win7 Med Imagem', 'subject': 'Guia de gravação de vídeos'})
        novo.save(destino, garbage=4, deflate=True)
        print(f'{destino.name}: {novo.page_count} páginas, {destino.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
