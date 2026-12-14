"""Robô 3 · mídias do modelo elegante (ADR-010). Uso: python -X utf8 preparar_elegante.py <pasta do cliente> <assets>

Lê o que a IA deixou na pasta do cliente e prepara para a página:
  identidade.json              leitura da identidade (fundo, acabamento, brilhos, cores, logo para fundo escuro)
  imagens-banco/creditos.json  fotos de banco de licença livre, com papel (banner, local, faixa, servico:x) e fonte
  logos-marcas/marcas.json     logos de marcas atendidas, cada uma com a prova de que atua na cidade e a fonte da logo
Saída (JSON no stdout): { identidade, imagens: {papel: {arquivo, largura, altura, posicao, descricao, fonte}}, marcas, logo_escura, avisos }.
Foto sem fonte, marca sem prova ou arquivo que não existe ficam de fora (e viram aviso). Nada é baixado aqui.
"""
import io
import json
import re
import sys
import unicodedata
from pathlib import Path

from PIL import Image


def chave(s):
    s = unicodedata.normalize('NFD', str(s).lower())
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r'[̀-ͯ]', '', s)).strip('-')


def ler(p):
    return json.loads(Path(p).read_text(encoding='utf-8')) if Path(p).exists() else None


def main():
    pasta, assets = Path(sys.argv[1]), Path(sys.argv[2])
    assets.mkdir(parents=True, exist_ok=True)
    out = {'identidade': None, 'imagens': {}, 'marcas': None, 'logo_escura': '', 'avisos': []}

    ident = ler(pasta / 'identidade.json')
    if ident:
        out['identidade'] = ident
        le = ident.get('logo_escura')
        if le and (pasta / le).exists():
            im = Image.open(pasta / le).convert('RGB')
            caixa = im.convert('L').point(lambda v: 255 if v > 26 else 0).getbbox()
            if caixa:
                f = 18
                im = im.crop((max(0, caixa[0] - f), max(0, caixa[1] - f), min(im.width, caixa[2] + f), min(im.height, caixa[3] + f)))
                im = im.resize((round(im.width * 150 / im.height), 150), Image.LANCZOS)
                im.save(assets / 'logo-escura.png', 'PNG', optimize=True)
                out['logo_escura'] = 'logo-escura.png'
        elif le:
            out['avisos'].append(f'Logo para fundo escuro não encontrada: {le}.')

    cred = ler(pasta / 'imagens-banco' / 'creditos.json')
    for i in (cred or {}).get('imagens', []):
        arq = pasta / 'imagens-banco' / i.get('arquivo', '')
        papel = i.get('papel', '')
        if not i.get('fonte'):
            out['avisos'].append(f'Foto {arq.name} sem fonte: fica de fora.')
            continue
        if not arq.is_file() or not papel:
            out['avisos'].append(f'Foto {arq.name} sem arquivo ou sem papel: fica de fora.')
            continue
        larg, q = (1920, 62) if papel in ('banner', 'local', 'faixa') else (900, 70)
        im = Image.open(arq).convert('RGB')
        if im.width > larg:
            im = im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS)
        nome = 'foto-' + chave(papel) + '.webp'
        im.save(assets / nome, 'WEBP', quality=q, method=6)
        out['imagens'][papel] = {'arquivo': nome, 'largura': im.width, 'altura': im.height, 'posicao': i.get('posicao', '50% 50%'),
                                 'descricao': i.get('descricao', ''), 'fonte': i['fonte']}

    marcas = ler(pasta / 'logos-marcas' / 'marcas.json')
    if marcas:
        itens = []
        for m in marcas.get('marcas', []):
            arq = pasta / 'logos-marcas' / m.get('arquivo', '')
            if not (m.get('no_df') or m.get('na_cidade')) or not m.get('fonte_logo'):
                out['avisos'].append(f'Marca {m.get("nome")} sem prova de que atua na cidade ou sem fonte da logo: fica de fora.')
                continue
            if not arq.is_file():
                out['avisos'].append(f'Logo da marca {m.get("nome")} não encontrada: fica de fora.')
                continue
            nome = 'marca-' + chave(m['nome']) + arq.suffix.lower()
            (assets / nome).write_bytes(arq.read_bytes())
            itens.append({'nome': m['nome'], 'arquivo': nome, 'altura': m.get('altura', 26), 'prova': m.get('no_df') or m.get('na_cidade')})
        out['marcas'] = {'titulo': marcas.get('titulo', ''), 'itens': itens, 'fora': marcas.get('fora', [])}

    sys.stdout.reconfigure(encoding='utf-8')
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
