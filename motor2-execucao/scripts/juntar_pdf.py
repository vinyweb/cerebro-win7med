"""Anexa um PDF no fim de outro (PyMuPDF). Robô 3, ADR-016: o guia de gravação vai no fim do PDF dos roteiros.

Uso: python motor2-execucao/scripts/juntar_pdf.py <base.pdf> <anexo.pdf>
Grava por cima da base, pelo renomeio atômico, e imprime as páginas antes e depois.
"""
import os
import sys
from pathlib import Path

import fitz


def main():
    if len(sys.argv) != 3:
        print('Uso: python juntar_pdf.py <base.pdf> <anexo.pdf>', file=sys.stderr)
        sys.exit(2)
    base, anexo = Path(sys.argv[1]), Path(sys.argv[2])
    tmp = base.with_suffix('.tmp.pdf')
    with fitz.open(base) as b, fitz.open(anexo) as a:
        antes = b.page_count
        b.insert_pdf(a)
        b.save(tmp, garbage=3, deflate=True)
        depois = b.page_count
    os.replace(tmp, base)
    print(f'{base.name}: {antes} + {depois - antes} = {depois} página(s)')


if __name__ == '__main__':
    main()
