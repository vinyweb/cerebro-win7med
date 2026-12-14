"""QA de ponta a ponta do start.win7.ai com a API (ADR-008), no navegador (Playwright), contra uma instância descartável do PHP.

Percorre o caminho que tinha falhado: entrar pelo convite, gerar o diagnóstico na Análise (fica salvo), apresentar o
onboarding (cada resposta salva), gerar o mapeamento (salvo) e, em OUTRO navegador sem nada guardado, reabrir o projeto
pela aba Projetos com as respostas. Depois, duas pessoas no MESMO onboarding (ADR-015): cada uma vê a outra, a parte que
uma preenche fica travada para a outra, e as respostas das duas ficam. Tira prints em computador, tablet e celular e
confere rolagem horizontal e erros de console.

Uso: python start/testes/qa_start.py <pasta-dos-prints>      (rode antes: npm run build)
Código de saída 1 se alguma etapa falhar.
"""
import hashlib
import json
import re
import os
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import sync_playwright

START = Path(__file__).resolve().parents[1]
RAIZ = START.parent


def comando_php():
    if os.environ.get("PHP_EXE"):
        return [os.environ["PHP_EXE"]]
    if os.name != "nt":
        return ["php"]
    pasta = Path.home() / "AppData/Local/Microsoft/WinGet/Packages"
    achada = next((p for p in pasta.iterdir() if p.name.startswith("PHP.PHP.8")), None) if pasta.exists() else None
    exe = achada / "php.exe" if achada else Path("php")
    return [str(exe), "-c", str(START / "php-dev.ini"), "-d", f"extension_dir={exe.parent / 'ext'}"]


def subir():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); porta = s.getsockname()[1]; s.close()
    dados = Path(tempfile.mkdtemp(prefix="w7-start-qa-"))
    token = secrets.token_hex(20)
    semente = {hashlib.sha256(token.encode()).hexdigest(): {"email": "", "nome": "Admin Teste", "papel": "admin", "expira": time.time() * 1000 + 3600e3, "criado_por": "qa"}}
    (dados / "convites-semente.json").write_text(json.dumps(semente), encoding="utf-8")
    # a LP modelo que o Gerador publica sozinho (ADR-012) vai para uma pasta local, como o modelo.win7.ai no servidor
    (dados / "modelo-publicado").mkdir()
    (dados / "config.json").write_text(json.dumps({"modelo_raiz": str(dados / "modelo-publicado").replace("\\", "/"), "modelo_url": "http://127.0.0.1"}), encoding="utf-8")
    env = {**os.environ, "DADOS_DIR": str(dados), "START_DIST": str(RAIZ / "dist" / "start")}
    proc = subprocess.Popen([*comando_php(), "-S", f"127.0.0.1:{porta}", str(START / "roteador-dev.php")], cwd=RAIZ, env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    base = f"http://127.0.0.1:{porta}"
    for _ in range(80):
        try:
            urllib.request.urlopen(base + "/api/saude", timeout=2)
            break
        except Exception:
            time.sleep(0.15)
    return base, token, dados, proc


RUINS = []


def contexto(nav, **kw):
    """Contexto do navegador que anota toda resposta 5xx com o endereço (o console só diz "Failed to load resource")."""
    ctx = nav.new_context(**kw)
    ctx.on("response", lambda r: RUINS.append(f"{r.status} {r.request.method} {r.url.split('?')[0]}") if r.status >= 500 else None)
    return ctx


def responder(pg, fr, falhas, rot):
    """Percorre a apresentação respondendo como na reunião (mesmas respostas do qa_onboarding)."""
    total = int(fr.locator(".dk-pontos").inner_text().split("/")[1])
    for i in range(total):
        titulo = fr.locator(".dk-slide h2, .dk-slide h1").first.inner_text()
        slide = fr.locator(".dk-slide")
        if "investir" in titulo:
            fr.locator('input[data-campo="verba.mensal"]').fill("3.000")
        elif "Nossa recomendação" in titulo:
            fr.locator('.dk-slide [data-acao="escolher-dominio"]').first.click()
        elif "além da página principal" in titulo:
            slide.locator('input[type="checkbox"]').nth(0).check(); fr.locator('.dk-slide input[type="checkbox"]').nth(1).check()
        elif "concorrentes não têm" in titulo:
            fr.locator('[data-campo="diferenciais.parcelamento.tem"][data-valor="sim"]').click()
            fr.locator('input[data-campo="diferenciais.parcelamento.vezes"]').fill("12")
            fr.locator('input[data-campo="diferenciais.parcelamento.sem_juros"]').fill("6")
        elif titulo.startswith("Convênios"):
            fr.locator('[data-campo="convenios.situacao"][data-valor="sim"]').click()
        elif "regiões" in titulo:
            for k in range(fr.locator(".dk-cidade").count()):
                linha = fr.locator(".dk-cidade").nth(k)
                if linha.locator('[aria-pressed="true"]').count() == 0:
                    linha.locator('[data-valor="true"]').click()
        elif "Depoimentos" in titulo:
            fr.locator('[data-campo="depoimentos.tem"][data-valor="nao"]').click()
            fr.locator('[data-campo="depoimentos.vai_gravar"][data-valor="sim"]').click()
            fr.locator('input[data-campo="depoimentos.prazo"]').fill((date.today() + timedelta(days=2)).strftime("%d/%m"))
        elif "vídeo de apresentação" in titulo.lower():
            fr.locator('[data-campo="video_home.opcao"][data-valor="cliente"]').click()
        elif "confirmar os dados" in titulo:
            for k in range(fr.locator('.dk-slide [data-valor="ok"]').count()):
                fr.locator('.dk-slide [data-valor="ok"]').nth(k).click()
            campo = fr.locator('.dk-slide input[data-campo^="dados_cliente"][data-campo$=".valor"]')
            for k in range(campo.count()):
                email = "@" in (campo.nth(k).get_attribute("placeholder") or "")
                campo.nth(k).fill("contato@exemplo.com.br" if email else "64990000000")
            fr.locator('input[data-campo="participantes"]').fill("Equipe do cliente e Win7 (teste)")
        if i < total - 1:
            fr.locator('[data-acao="prox"]').click()
            pg.wait_for_timeout(90)
    bloqueios = fr.locator(".dk-val.erros li").all_inner_texts()
    if bloqueios:
        falhas.append(f"{rot}: Mapa bloqueado: {bloqueios}")


def sem_rolagem(pg, rot, falhas, onde):
    sw = pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    if sw > 1:
        falhas.append(f"{rot}: rolagem horizontal de {sw}px em {onde}")


def ir_ate(pg, fr, achar):
    """Vai para o primeiro slide e avança até o título que passar em achar(título)."""
    total = int(fr.locator(".dk-pontos").inner_text().split("/")[1])
    for _ in range(total):
        if not fr.locator('[data-acao="ant"]').first.is_enabled():
            break
        fr.locator('[data-acao="ant"]').first.click(); pg.wait_for_timeout(40)
    for _ in range(total):
        if achar(fr.locator(".dk-slide h2, .dk-slide h1").first.inner_text()):
            return True
        fr.locator('[data-acao="prox"]').click(); pg.wait_for_timeout(60)
    return False


def apresentar_projeto(pg, base):
    pg.goto(base + "/#projetos")
    pg.wait_for_selector('.projeto [data-acao="abrir"]')
    pg.click('.projeto [data-acao="abrir"]')
    fr = pg.frame_locator("#v-analise iframe")
    fr.locator("#msg-sistema.ok").wait_for(timeout=10000)
    fr.locator("#apresentar").click()
    fr.locator("#dk:not([hidden])").wait_for()
    return fr


def rolagem_no_quadro(pg, rot, falhas, onde):
    quadro = pg.frame_locator("#v-analise iframe").locator("#dk")
    sw = quadro.evaluate("e => Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, e.scrollWidth - e.clientWidth)")
    if sw > 1:
        falhas.append(f"{rot}: rolagem horizontal de {sw}px em {onde}")


def ao_vivo(nav, base, senha, tok_equipe, pasta, falhas, erros):
    """Duas pessoas no mesmo onboarding: a do computador preenche os convênios, a do celular vê a trava e preenche a verba."""
    ca = contexto(nav, viewport={"width": 1440, "height": 900})
    cb = contexto(nav, viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    a, b = ca.new_page(), cb.new_page()
    for pg in (a, b):
        pg.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: erros.append(str(e)))
    a.goto(base + "/"); a.wait_for_selector("#porta-entrar:not([hidden])")
    a.fill("#en-email", "admin@teste.local"); a.fill("#en-senha", senha); a.click("#form-entrar button[type=submit]")
    a.wait_for_selector("#abas:not([hidden])")
    b.goto(base + "/#convite=" + tok_equipe); b.wait_for_selector("#porta-convite:not([hidden])")
    b.fill("#ac-nome", "Pessoa da Equipe"); b.fill("#ac-senha", "senha-da-equipe-qa1"); b.fill("#ac-senha2", "senha-da-equipe-qa1")
    b.click("#form-aceitar button[type=submit]"); b.wait_for_selector("#abas:not([hidden])")
    fa, fb = apresentar_projeto(a, base), apresentar_projeto(b, base)
    convenios = lambda t: t.startswith("Convênios")
    if not (ir_ate(a, fa, convenios) and ir_ate(b, fb, convenios)):
        falhas.append("ao vivo: não achei o slide de convênios"); ca.close(); cb.close(); return
    a.wait_for_timeout(2600)
    if "Pessoa" not in fa.locator(".dk-pessoas").text_content() or "Admin" not in fb.locator(".dk-pessoas").text_content():
        falhas.append(f"ao vivo: uma pessoa não vê a outra no topo ({fa.locator('.dk-pessoas').inner_text()!r} · {fb.locator('.dk-pessoas').inner_text()!r})")
    # a pessoa do computador muda os convênios: a do celular vê a trava e a resposta chegando
    fa.locator('[data-campo="convenios.situacao"][data-valor="nao"]').click()
    a.wait_for_timeout(4200)
    aviso = fb.locator(".dk-aviso-trava")
    if aviso.count() != 1 or "Admin Teste está preenchendo" not in aviso.inner_text():
        falhas.append("ao vivo: a outra pessoa não viu o aviso de quem está preenchendo")
    if not fb.locator('[data-campo="convenios.situacao"][data-valor="sim"]').is_disabled():
        falhas.append("ao vivo: a parte travada continuou editável para a outra pessoa")
    if fb.locator('[data-campo="convenios.situacao"][data-valor="nao"]').get_attribute("aria-pressed") != "true":
        falhas.append("ao vivo: a resposta dos convênios não chegou sozinha na outra tela")
    if "preenchendo" not in fb.locator(".dk-pessoas").inner_html():
        falhas.append("ao vivo: o topo não mostra que a outra pessoa está preenchendo")
    rolagem_no_quadro(b, "cel", falhas, "onboarding com a parte travada")
    a.screenshot(path=str(pasta / "start-pc-12-aovivo-preenchendo.png"))
    b.screenshot(path=str(pasta / "start-cel-12-aovivo-travado.png"))
    b.set_viewport_size({"width": 768, "height": 1024}); b.wait_for_timeout(500)
    rolagem_no_quadro(b, "tablet", falhas, "onboarding com a parte travada")
    b.screenshot(path=str(pasta / "start-tab-12-aovivo-travado.png"))
    b.set_viewport_size({"width": 375, "height": 812}); b.wait_for_timeout(300)
    # ao mesmo tempo, a do celular preenche a verba (outra parte, livre)
    if not ir_ate(b, fb, lambda t: "investir" in t):
        falhas.append("ao vivo: não achei o slide da verba"); ca.close(); cb.close(); return
    fb.locator('input[data-campo="verba.mensal"]').fill("4.500")
    fb.locator('input[data-campo="verba.mensal"]').blur()
    fa.locator('[data-campo="convenios.situacao"][data-valor="sim"]').click()
    a.wait_for_timeout(4500)
    if not ir_ate(a, fa, lambda t: "investir" in t) or fa.locator('input[data-campo="verba.mensal"]').input_value() != "4.500":
        falhas.append("ao vivo: a verba preenchida no celular não chegou no computador")
    if not ir_ate(b, fb, convenios):
        falhas.append("ao vivo: o celular não voltou aos convênios")
    b.wait_for_timeout(2600)
    if fb.locator('[data-campo="convenios.situacao"][data-valor="sim"]').get_attribute("aria-pressed") != "true":
        falhas.append("ao vivo: a última resposta dos convênios (feita no computador) não ficou")
    if fb.locator(".dk-aviso-trava").count():
        falhas.append("ao vivo: a trava não soltou quando a pessoa saiu da parte")
    # quem sai some do topo da outra pessoa
    fa.locator('[data-acao="sair"]').first.click()
    b.wait_for_timeout(2800)
    if not fb.locator(".dk-pessoas").is_hidden():
        falhas.append("ao vivo: quem saiu continuou aparecendo no topo")
    b.screenshot(path=str(pasta / "start-cel-13-aovivo-sozinho.png"))
    fb.locator('[data-acao="sair"]').first.click()
    ca.close(); cb.close()


def main() -> int:
    pasta = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else RAIZ / "saida" / "qa-start"
    pasta.mkdir(parents=True, exist_ok=True)
    exemplo = json.loads((RAIZ / "motor1-diagnostico/exemplos/exemplo-ficticio.json").read_text(encoding="utf-8"))
    exemplo["cliente"]["nome"] = "Clínica Teste Salvamento"
    exemplo["meta"]["aviso"] = "Teste de QA do salvamento (dados inventados)."
    base, token, dados, proc = subir()
    falhas, erros = [], []
    senha = "senha-qa-" + secrets.token_hex(6)
    try:
        with sync_playwright() as p:
            nav = p.chromium.launch()
            # ---------------- 1. computador: convite, análise, onboarding, mapeamento
            ctx = contexto(nav, viewport={"width": 1440, "height": 900}, accept_downloads=True)
            pg = ctx.new_page()
            pg.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: erros.append(str(e)))
            pg.goto(base + "/#convite=" + token)
            pg.wait_for_selector("#porta-convite:not([hidden])")
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-01-convite.png"))
            # convite do primeiro administrador, como a publicação semeia: sem e-mail, a pessoa escreve o dela
            if pg.get_attribute("#ac-email", "readonly") is not None:
                falhas.append("pc: convite sem e-mail deixou o campo de e-mail travado")
            pg.fill("#ac-email", "admin@teste.local")
            pg.fill("#ac-senha", senha); pg.fill("#ac-senha2", senha)
            pg.click("#form-aceitar button[type=submit]")
            pg.wait_for_selector("#abas:not([hidden])")
            pg.wait_for_timeout(400)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-02-inicio.png"))
            pg.click('[data-aba="analise"]')
            fr = pg.frame_locator("#v-analise iframe")
            fr.locator("#dados").fill(json.dumps(exemplo, ensure_ascii=False))
            fr.locator("#gerar").click()
            fr.locator("#msg-sistema.ok").wait_for(timeout=10000)
            if "no sistema" not in fr.locator("#msg-sistema").inner_text():
                falhas.append("pc: diagnóstico não foi salvo no sistema")
            # pasta nova pela própria Análise e o botão Salvar no sistema (pedido de 18/11)
            fr.locator("#nova-pasta-botao").click()
            fr.locator("#nova-pasta-nome").fill("Onboardings de novembro")
            fr.locator("#nova-pasta-criar").click()
            pg.wait_for_timeout(900)
            if "pasta Onboardings de novembro" not in fr.locator("#msg-sistema").inner_text():
                falhas.append(f"pc: projeto não foi para a pasta nova ({fr.locator('#msg-sistema').inner_text()!r})")
            fr.locator("#salvar-agora").click()
            pg.wait_for_timeout(900)
            if "Projeto salvo no sistema na pasta Onboardings de novembro" not in fr.locator("#msg-sistema").inner_text():
                falhas.append(f"pc: botão Salvar no sistema não confirmou ({fr.locator('#msg-sistema').inner_text()!r})")
            fr.locator("#salvar-sistema").scroll_into_view_if_needed()
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-03-analise-salva.png"))
            # segunda versão: muda a cidade e gera de novo (a primeira vira versão anterior)
            outra = json.loads(json.dumps(exemplo)); outra["cliente"]["cidade"] = "Cidade da Versão Nova"
            fr.locator("#dados").fill(json.dumps(outra, ensure_ascii=False))
            fr.locator("#gerar").click()
            pg.wait_for_timeout(1200)
            fr.locator("#dados").fill(json.dumps(exemplo, ensure_ascii=False))
            fr.locator("#gerar").click()
            pg.wait_for_timeout(1200)
            fr.locator("#apresentar").click()
            fr.locator("#dk:not([hidden])").wait_for()
            responder(pg, fr, falhas, "pc")
            fr.locator('[data-acao="salvar-agora"]').click()
            pg.wait_for_timeout(1200)
            if "Respostas salvas no sistema" not in fr.locator("#dk").inner_text():
                falhas.append("pc: o botão Salvar da apresentação não confirmou")
            pg.wait_for_timeout(600)
            salvo = fr.locator(".dk-salvo").inner_text()
            if "Salvo no sistema" not in salvo:
                falhas.append(f"pc: respostas não salvas no sistema ({salvo!r})")
            with pg.expect_download():
                fr.locator('[data-acao="gerar-mapa"]').click()
            pg.wait_for_timeout(1500)
            salvo = fr.locator(".dk-salvo").inner_text()
            if "Mapeamento salvo no sistema" not in salvo:
                falhas.append(f"pc: mapeamento não salvo no sistema ({salvo!r})")
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-04-mapa-salvo.png"))
            fr.locator('[data-acao="sair"]').first.click()
            pg.click('[data-aba="projetos"]')
            pg.wait_for_selector(".projeto")
            pg.wait_for_timeout(300)
            linha = pg.inner_text(".projeto")
            if "Clínica Teste Salvamento" not in linha or "Mapeamento pronto" not in linha:
                falhas.append(f"pc: projeto não aparece pronto na lista ({linha!r})")
            if "Feito por Admin Teste" not in linha:
                falhas.append("pc: a lista não mostra quem fez o projeto")
            chip = pg.locator('.chip-pasta', has_text="Onboardings de novembro")
            if chip.count() != 1 or "1" not in chip.inner_text():
                falhas.append("pc: a pasta não aparece com o projeto dentro")
            else:
                chip.click(); pg.wait_for_timeout(300)
                if pg.locator(".projeto").count() != 1 or pg.is_hidden("#cab-pasta"):
                    falhas.append("pc: ao abrir a pasta, o projeto não aparece")
            pg.click('.projeto [data-acao="historico"]')
            pg.wait_for_selector(".detalhe li")
            if pg.locator('.detalhe [data-acao="versao"]').count() < 2:
                falhas.append("pc: o histórico não mostra as versões anteriores do diagnóstico")
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-05-projetos.png"))
            # abrir a versão com a cidade antiga trocada (a mais recente das anteriores) e voltar o projeto para ela
            pg.locator('.detalhe [data-acao="versao"]').first.click()
            fr.locator("#msg-sistema").wait_for()
            pg.wait_for_timeout(900)
            if "Você está vendo a versão de" not in fr.locator("#msg-sistema").inner_text():
                falhas.append(f"pc: abrir versão não avisou ({fr.locator('#msg-sistema').inner_text()!r})")
            elif "Cidade da Versão Nova" not in fr.locator("#dados").input_value():
                falhas.append("pc: a versão aberta não é a anterior")
            else:
                fr.locator("#salvar-agora").click(); pg.wait_for_timeout(1000)
                if "voltou para esta versão" not in fr.locator("#msg-sistema").inner_text():
                    falhas.append(f"pc: salvar a versão não voltou o projeto ({fr.locator('#msg-sistema').inner_text()!r})")
            pg.click('[data-aba="projetos"]'); pg.wait_for_timeout(800)
            # equipe: gerar convite
            pg.goto(base + "/#equipe")
            pg.wait_for_selector(".pessoa")
            pg.fill("#cv-nome", "Pessoa da Equipe"); pg.fill("#cv-email", "pessoa@teste.local")
            pg.check('input[name="modo-acesso"][value="convite"]')
            pg.click("#form-convite button[type=submit]")
            pg.wait_for_selector("#link-convite:not([hidden])")
            tok_equipe = re.search(r"#convite=([a-f0-9]{40})", pg.inner_text("#link-convite-texto"))
            tok_equipe = tok_equipe.group(1) if tok_equipe else ""
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(pasta / "start-pc-06-equipe.png"))
            sem_rolagem(pg, "pc", falhas, "equipe")
            ctx.close()

            # ---------------- 2. outro computador, sem nada guardado: reabre o projeto
            ctx2 = contexto(nav, viewport={"width": 1440, "height": 900})
            pg2 = ctx2.new_page()
            pg2.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
            pg2.on("pageerror", lambda e: erros.append(str(e)))
            pg2.goto(base + "/")
            pg2.wait_for_selector("#porta-entrar:not([hidden])")
            pg2.wait_for_timeout(450)
            pg2.screenshot(path=str(pasta / "start-pc-07-entrar.png"))
            pg2.fill("#en-email", "admin@teste.local"); pg2.fill("#en-senha", senha)
            pg2.click("#form-entrar button[type=submit]")
            pg2.wait_for_selector("#abas:not([hidden])")
            pg2.goto(base + "/#projetos")
            pg2.wait_for_selector('.projeto [data-acao="abrir"]')
            pg2.click('.projeto [data-acao="abrir"]')
            fr2 = pg2.frame_locator("#v-analise iframe")
            fr2.locator("#msg-sistema.ok").wait_for(timeout=10000)
            if "Clínica Teste Salvamento" not in fr2.locator("#res-cliente").inner_text():
                falhas.append("outro computador: o diagnóstico do projeto não abriu")
            fr2.locator("#apresentar").click()
            fr2.locator("#dk:not([hidden])").wait_for()
            pg2.wait_for_timeout(500)
            if "Salvo no sistema" not in fr2.locator(".dk-salvo").inner_text():
                falhas.append("outro computador: a apresentação não mostrou que as respostas vieram do sistema")
            # vai até o passo da verba e confere o valor respondido no primeiro computador
            achou = False
            total = int(fr2.locator(".dk-pontos").inner_text().split("/")[1])
            fr2.locator('[data-acao="sair"]').first.click(); fr2.locator("#apresentar").click(); fr2.locator("#dk:not([hidden])").wait_for()
            for _ in range(total):
                if fr2.locator('input[data-campo="verba.mensal"]').count():
                    achou = fr2.locator('input[data-campo="verba.mensal"]').input_value() == "3.000"
                    break
                if fr2.locator('[data-acao="ant"]').first.is_enabled():
                    fr2.locator('[data-acao="ant"]').first.click(); pg2.wait_for_timeout(60)
                else:
                    break
            if not achou:
                falhas.append("outro computador: a verba respondida (3.000) não voltou do sistema")
            pg2.wait_for_timeout(450)
            pg2.screenshot(path=str(pasta / "start-pc-08-reaberto.png"))
            ctx2.close()

            # ---------------- 3. celular: entrar, projetos e equipe
            ctx3 = contexto(nav, viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
            pg3 = ctx3.new_page()
            pg3.on("pageerror", lambda e: erros.append(str(e)))
            pg3.goto(base + "/")
            pg3.wait_for_selector("#porta-entrar:not([hidden])")
            sem_rolagem(pg3, "cel", falhas, "entrar")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-01-entrar.png"))
            pg3.fill("#en-email", "admin@teste.local"); pg3.fill("#en-senha", senha)
            pg3.click("#form-entrar button[type=submit]")
            pg3.wait_for_selector("#abas:not([hidden])")
            pg3.wait_for_timeout(300)
            sem_rolagem(pg3, "cel", falhas, "início")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-02-inicio.png"))
            pg3.goto(base + "/#projetos")
            pg3.wait_for_selector(".projeto")
            pg3.wait_for_timeout(300)
            sem_rolagem(pg3, "cel", falhas, "projetos")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-03-projetos.png"), full_page=True)
            pg3.locator('.chip-pasta', has_text="Onboardings de novembro").click()
            pg3.click('.projeto [data-acao="historico"]'); pg3.wait_for_selector(".detalhe li")
            sem_rolagem(pg3, "cel", falhas, "projetos com histórico e versões")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-03b-pasta-versoes.png"), full_page=True)
            pg3.click("#conta-botao")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-04-conta.png"))
            pg3.click("#menu-equipe")
            pg3.wait_for_selector(".pessoa")
            sem_rolagem(pg3, "cel", falhas, "equipe")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-05-equipe.png"), full_page=True)
            pg3.goto(base + "/#analise")
            pg3.wait_for_timeout(900)
            sem_rolagem(pg3, "cel", falhas, "análise")
            pg3.wait_for_timeout(450)
            pg3.screenshot(path=str(pasta / "start-cel-06-analise.png"))
            pg3.click("#conta-botao"); pg3.click("#sair")
            pg3.wait_for_selector("#porta-entrar:not([hidden])")
            ctx3.close()

            # ---------------- 3b. duas pessoas no mesmo onboarding ao mesmo tempo (ADR-015)
            if not tok_equipe:
                falhas.append("ao vivo: o convite da equipe não trouxe o link")
            else:
                ao_vivo(nav, base, senha, tok_equipe, pasta, falhas, erros)

            # ---------------- 4. acesso de administrador com senha temporária (scripts/acessos_start.py), 19/11
            temp = "Qwer-Tyu2-Asdf"
            h = subprocess.run([*comando_php(), "-r", "echo password_hash(getenv('W7_S'), PASSWORD_DEFAULT);"], env={**os.environ, "W7_S": temp},
                               capture_output=True, text=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)).stdout.strip()
            (dados / "usuarios-semente.json").write_text(json.dumps([{"email": "temp-admin@teste.local", "nome": "Administrador", "papel": "admin", "hash": h}]), encoding="utf-8")
            for largura, altura, rot in [(1440, 900, "pc"), (375, 812, "cel")]:
                ctx4 = contexto(nav, viewport={"width": largura, "height": altura})
                pg4 = ctx4.new_page()
                pg4.on("pageerror", lambda e: erros.append(str(e)))
                pg4.goto(base + "/")
                pg4.wait_for_selector("#porta-entrar:not([hidden])")
                pg4.fill("#en-email", "temp-admin@teste.local"); pg4.fill("#en-senha", temp if rot == "pc" else "senha-do-admin-nova")
                pg4.click("#form-entrar button[type=submit]")
                if rot == "pc":
                    pg4.wait_for_selector("#porta-senha:not([hidden])")
                    if pg4.is_visible("#abas"):
                        falhas.append("pc: com a senha temporária, as abas apareceram antes de criar a senha")
                    pg4.wait_for_timeout(450)
                    pg4.screenshot(path=str(pasta / "start-pc-09-criar-senha.png"))
                    pg4.fill("#se-atual", temp); pg4.fill("#se-nova", "senha-do-admin-nova"); pg4.fill("#se-nova2", "senha-do-admin-nova")
                    pg4.click("#se-enviar")
                pg4.wait_for_selector("#abas:not([hidden])")
                pg4.goto(base + "/#equipe")
                pg4.wait_for_selector(".pessoa")
                pg4.fill("#cv-nome", "Pessoa Temporária " + rot); pg4.fill("#cv-email", f"temp-{rot}@teste.local")
                pg4.click("#cv-enviar")
                pg4.wait_for_selector("#credencial:not([hidden])")
                senha_p = pg4.inner_text("#cred-senha")
                if not re.fullmatch(r"[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}", senha_p):
                    falhas.append(f"{rot}: a senha temporária da pessoa nova não apareceu ({senha_p!r})")
                try:
                    pg4.locator(f'#lista-pessoas .pessoa:has-text("temp-{rot}@teste.local") .selo.pend').wait_for(timeout=5000)
                except Exception:
                    falhas.append(f"{rot}: a lista não marca quem está com a senha temporária")
                botao = pg4.locator(f'[data-redefinir="temp-{rot}@teste.local"]')
                botao.click(); botao.click()
                pg4.wait_for_timeout(900)
                if pg4.inner_text("#cred-senha") == senha_p or "Senha temporária nova" not in pg4.inner_text("#credencial"):
                    falhas.append(f"{rot}: Redefinir senha não gerou uma temporária nova")
                sem_rolagem(pg4, rot, falhas, "equipe com a credencial")
                pg4.locator("#credencial").scroll_into_view_if_needed()
                pg4.wait_for_timeout(450)
                pg4.screenshot(path=str(pasta / f"start-{rot}-10-equipe-temporaria.png"), full_page=(rot == "cel"))
                if rot == "cel":
                    pg4.click("#conta-botao"); pg4.click("#menu-senha")
                    pg4.wait_for_selector("#porta-senha:not([hidden])")
                    if pg4.is_hidden("#se-cancelar") or "Trocar minha senha" not in pg4.inner_text("#porta-senha"):
                        falhas.append("cel: Trocar minha senha não abriu o formulário certo")
                    sem_rolagem(pg4, rot, falhas, "trocar senha")
                    pg4.wait_for_timeout(450)
                    pg4.screenshot(path=str(pasta / "start-cel-11-trocar-senha.png"))
                ctx4.close()
            nav.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        shutil.rmtree(dados, ignore_errors=True)
    erros_reais = [e for e in erros if "favicon" not in e]
    if erros_reais:
        falhas.append(f"erros de console: {erros_reais[:5]}")
    if RUINS:
        falhas.append(f"respostas com erro do servidor: {sorted(set(RUINS))[:8]}")
    for f in falhas:
        print("❌ " + f)
    print(f"prints em {pasta}")
    print("QA do start: " + ("ok" if not falhas else f"{len(falhas)} falha(s)"))
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
