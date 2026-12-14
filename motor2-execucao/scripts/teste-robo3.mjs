// Regressão do robô 3 (ADR-007) com o cliente fictício Clínica Vértice. Uso: node motor2-execucao/scripts/teste-robo3.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import http from 'node:http';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { carregar, conferirPacote, inventario, limparSobras, fotosDaEquipe, configEquipe, EQUIPE_MAC, travarCliente, registroAssistente, IA_URL, ARQ, GUIA, PAPEIS } from './robo3.mjs';
import * as GX from './googlex.mjs';
const VENV_PY_ = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const PY_ = process.env.W7_PYTHON || (fs.existsSync(VENV_PY_) ? VENV_PY_ : process.platform === 'win32' ? 'python' : 'python3');

const M2 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = path.resolve(M2, '..');
const EX = path.join(M2, 'exemplos', 'clinica-vertice');
const { L, O, X, E, Q } = await carregar();
const ler = (p) => fs.readFileSync(p, 'utf8');
const json = (n) => JSON.parse(ler(path.join(EX, n)));
const clone = (o) => JSON.parse(JSON.stringify(o));
let falhas = 0, total = 0;
function check(ok, rotulo) { total++; if (ok) console.log('✅ ' + rotulo); else { falhas++; console.log('❌ ' + rotulo); } }

const diag = json('diagnostico.json'), mapa = json('mapa-onboarding-clinica-vertice-imagem.json'), ficha = json('ficha.json'), plano = json('plano.json');
const trans = ler(path.join(EX, 'transcricao-reuniao.txt'));

// ---------------------------------------------------------------- ficha
const rasc = X.rascunhoFicha(diag, mapa);
check(rasc.paginas.length === 2 && rasc.paginas[0].servico === 'Ressonância magnética' && rasc.paginas[0].slug === '' && rasc.paginas[1].slug === 'tomografia', 'rascunho: uma página por serviço confirmado, a principal na raiz, até o limite da verba');
check(rasc.fatos.rt.status === 'confirmado' && rasc.fatos.cnpj.valor === '00.000.000/0001-91' && rasc.base_banner === 2 && rasc.cores && rasc.cores.marca === '#29527b', 'rascunho: dados conferidos na reunião, base do banner e cores da logo vêm do Mapa e do diagnóstico');
const vf = X.validarFicha(ficha, trans);
check(vf.erros.length === 0, `ficha do exemplo válida ${vf.erros.join(' | ')}`);
const inventada = clone(ficha); inventada.dores[0].citacao = 'o paciente disse que adora esperar seis meses';
check(X.validarFicha(inventada, trans).erros.some((e) => /não está na transcrição/.test(e)), 'citação que não está na transcrição reprova (fato inventado)');
const curta = clone(ficha); curta.fatos.selo.citacao = 'doze anos';
check(X.validarFicha(curta, trans).erros.some((e) => /menos de 3 palavras/.test(e)), 'citação curta demais reprova');
const wa = clone(ficha); wa.fatos.whatsapp.valor = '(64) 9999';
check(X.validarFicha(wa, trans).erros.some((e) => /WhatsApp/.test(e)), 'WhatsApp sem 11 dígitos reprova');
const seloSemFonte = clone(ficha); seloSemFonte.fatos.selo = { valor: '20 anos de referência em Rio Verde', fonte: 'diagnostico', citacao: '', status: 'confirmado' };
check(X.validarFicha(seloSemFonte, trans).erros.some((e) => /Selo/.test(e)), 'selo só com dado confirmado pelo cliente');
const semRt = clone(ficha); delete semRt.fatos.rt;
check(X.validarFicha(semRt, trans).erros.some((e) => /rt/.test(e)), 'página de saúde sem o fato do RT reprova');
const duasPrinc = clone(ficha); duasPrinc.paginas[1].principal = true;
check(X.validarFicha(duasPrinc, trans).erros.some((e) => /principal/.test(e)), 'exatamente uma página principal');
const itens = X.checklist(ficha, mapa, {});
const msg = X.mensagemWhatsApp(ficha, itens);
check(itens.filter((x) => /video da pagina|gravar o video/.test(X.norm(x.texto))).length === 1 && itens.filter((x) => /dominio/.test(X.norm(x.texto)) && !x.interno).length === 1, 'checklist sem item repetido (vídeo e domínio vêm do Mapa)');
check(!/Cadastro do formulário/.test(msg.principal) && itens.some((x) => x.interno && /formulário Win7/.test(x.texto)), 'tarefas internas da Win7 ficam fora da mensagem do grupo');
check(!/[–—]/.test(msg.principal + msg.confirmacoes) && !/\p{Extended_Pictographic}/u.test(msg.principal) && /Encaixe no mesmo dia/.test(msg.confirmacoes), 'mensagem do WhatsApp sem travessão nem emoji, com as perguntas de confirmação');

// ---------------------------------------------------------------- plano
const vp = X.validarPlano(plano, ficha);
check(vp.erros.length === 0, `plano do exemplo válido ${vp.erros.join(' | ')}`);
function errosCom(mut) { const p = clone(plano); mut(p); return X.validarPlano(p, ficha).erros; }
check(errosCom((p) => { p.paginas[0].roteiro.blocos[0].fala = 'Procurando ressonância em Rio Verde? Chegou ao lugar certo!'; }).some((e) => /abertura do vídeo é fixa/.test(e)), 'abertura do vídeo alterada reprova');
check(errosCom((p) => { p.paginas[0].roteiro.blocos[0].fala = 'Se você estava no google procurando por ressonância magnética em Rio Verde GO, você chegou ao lugar certo!'; }).some((e) => /estado|fixa/.test(e)), 'abertura com o estado reprova');
check(errosCom((p) => { p.paginas[0].roteiro.blocos.pop(); }).some((e) => /9 blocos|são 9/.test(e)), 'roteiro sem os 9 blocos reprova');
check(errosCom((p) => { p.paginas[0].roteiro.blocos[3].fala = 'Na Clínica Vértice você faz ressonância magnética com conforto, atendimento humano, equipe treinada, laudo rápido, parcelamento e estacionamento para toda a família de Rio Verde e região.'; }).some((e) => /não cabe/.test(e)), 'fala que não cabe no tempo do bloco reprova');
check(errosCom((p) => { p.paginas[0].copy.title = 'Ressonância Magnética em Rio Verde com laudo rápido e parcelamento | Clínica'; }).some((e) => /máximo 60/.test(e)), 'title acima de 60 caracteres reprova');
check(errosCom((p) => { p.paginas[0].copy.subtitulo = 'A ressonância magnética mais moderna e completa da região, com laudo em até 48 horas, resultado online e parcelamento em até 10x.'; }).some((e) => /20/.test(e)), 'subtítulo acima de 20 palavras reprova');
check(errosCom((p) => { p.paginas[0].copy.subtitulo = 'O melhor exame de ressonância de Rio Verde.'; }).some((e) => /melhor/.test(e)), 'superlativo ("melhor") reprova');
check(errosCom((p) => { p.paginas[0].anuncios.titulos[0] = 'Resultado garantido em 48h'; }).some((e) => /garantia/.test(e)), 'promessa de resultado reprova');
check(errosCom((p) => { p.paginas[0].copy.subtitulo = 'Ressonância de 1,5 Tesla — laudo em até 48 horas.'; }).some((e) => /travessão/.test(e)), 'travessão reprova');
check(errosCom((p) => { p.paginas[0].anuncios.descricoes[0] = 'Ressonância a partir de R$ 450 em Rio Verde.'; }).some((e) => /preço/.test(e)), 'preço sem autorização do cliente reprova');
check(errosCom((p) => { p.paginas[0].anuncios.titulos[1] = 'Ressonância Magnética Rio Verde GO'; }).some((e) => /máximo 30/.test(e)), 'título de anúncio acima de 30 caracteres reprova');
check(errosCom((p) => { p.paginas[0].anuncios.titulos[1] = 'Agende Já!'; }).some((e) => /exclamação/.test(e)), 'título com exclamação reprova (regra do Google)');
check(errosCom((p) => { p.paginas[0].grupos[0].palavras.push('+ressonância [rio verde]'); }).some((e) => /símbolo/.test(e)), 'palavra-chave com operador de correspondência reprova (só exata e frase, pelo motor)');
check(errosCom((p) => { p.paginas[0].grupos = p.paginas[0].grupos.filter((g) => g.intencao !== 'geral'); }).some((e) => /geral/.test(e)), 'sem o grupo "geral" (serviço e cidade) reprova');
check(errosCom((p) => { p.paginas[1].servico = 'Ultrassonografia'; }).some((e) => /diferente da ficha/.test(e)), 'página do plano diferente da ficha reprova');

// ---------------------------------------------------------------- campanhas e CSV
const camp = X.campanhas(plano, ficha);
const nPadrao = plano.paginas.reduce((a, p) => a + p.grupos.length, 0), nSkag = plano.paginas.reduce((a, p) => a + X.palavrasDaPagina(p).length, 0);
check(camp.campanhas[0].grupos.length === nPadrao && camp.campanhas[1].grupos.length === nSkag && camp.campanhas.every((c) => c.status === 'Pausada'), 'campanha padrão por intenção e SKAG com um grupo por palavra-chave, as duas pausadas');
const todas = camp.campanhas.flatMap((c) => c.grupos.flatMap((g) => g.palavras));
check(todas.every((k) => k.tipo === 'Exata' || k.tipo === 'Frase') && camp.campanhas[1].grupos.every((g) => g.palavras.length === 2), 'só exata e frase; nenhuma ampla');
check(camp.campanhas.every((c) => c.grupos.every((g) => g.anuncio.titulos.length <= 15 && g.anuncio.titulos.every((t) => t.length <= 30) && g.anuncio.descricoes.length <= 4 && g.anuncio.descricoes.every((t) => t.length <= 90))), 'anúncios dentro dos limites do Google (15 títulos de 30, 4 descrições de 90)');
check(camp.campanhas[0].grupos[0].url_final === 'https://ressonanciarioverde.com.br/' && camp.campanhas[0].grupos.find((g) => g.pagina === 'Tomografia').url_final === 'https://ressonanciarioverde.com.br/tomografia/', 'URL final: principal na raiz do domínio escolhido, demais em subcaminhos');
check(camp.orcamento.mensal === 3000 && camp.orcamento.diario === 98.68, 'orçamento diário da verba do Mapa (R$ 3.000 / 30,4)');
const csv = X.csvEditor(camp);
const cab = csv.slice(1).split('\r\n')[0];
check(csv.charCodeAt(0) === 0xfeff && ['Campaign', 'Ad Group', 'Keyword', 'Criterion Type', 'Headline 15', 'Description 4', 'Final URL'].every((c) => cab.includes('"' + c + '"')), 'CSV do Google Ads Editor com BOM e as colunas de campanha, grupo, palavra-chave e anúncio');
check(!/Broad/i.test(csv) && /"Paused"/.test(csv) && (csv.match(/"Exact"/g) || []).length === (csv.match(/"Phrase"/g) || []).length, 'CSV sem ampla, campanhas pausadas, uma exata para cada frase');

// ---------------------------------------------------------------- página real
const modelo = ler(path.join(RAIZ, 'motor1-diagnostico', 'lp-modelo', 'modelo.html'));
const waIco = ler(path.join(RAIZ, 'motor1-diagnostico', 'lp-modelo', 'icone-whatsapp.txt')).trim();
function pagina(i, midia = { logo: 'logo.png' }, ig = {}, f = ficha) {
  const d = X.dadosPagina(f, plano, plano.paginas[i], midia, ig);
  return L.montar(d.v, { modelo, wa: waIco, modo: 'real', base: d.real.raiz + 'assets/', real: d.real });
}
const p0 = pagina(0), p1 = pagina(1);
check(p0.html && L.conferirReal(p0.html, { publicar: true }).erros.length === 0 && p1.html && L.conferirReal(p1.html, { publicar: true }).erros.length === 0, `páginas reais montadas e aprovadas na conferência ${p0.erros.concat(p0.html ? L.conferirReal(p0.html, { publicar: true }).erros : []).join(' | ')}`);
check(/<meta name="robots" content="noindex/.test(p0.html) && /<p class="rt">RT: Dra\. Helena Prado/.test(p0.html) && /href="politica-de-privacidade\/"/.test(p0.html) && /href="\.\.\/politica-de-privacidade\/"/.test(p1.html), 'página real: noindex, RT verdadeiro no topo e link da política (raiz e subcaminho)');
check(!/faixa-modelo"|data-modelo|Convênio A<|Exemplo ilustrativo/.test(p0.html.replace(/<style[\s\S]*?<\/style>/, '')) && /Plano Vale Saúde/.test(p0.html) && /Ver lista completa \(4\)/.test(p0.html), 'nada do modelo na página real; convênios reais com o total');
check(/<p class="selo"><b>12<\/b>anos de referência em Rio Verde<\/p>/.test(p0.html) && /<ul class="pontos">/.test(p0.html) && /Atendemos também quem vem de Santa Helena de Goiás/.test(p0.html), 'selo confirmado, os 3 pontos e as cidades atendidas aparecem');
check(/data-pre-integracao data-whatsapp="5564999990000"/.test(p0.html) && !/win7-form\.js/.test(p0.html) && /href="tel:\+556400000000"/.test(p0.html), 'pré-integração: formulário abre o WhatsApp sem o script de lead; telefone clicável');
const pIg = pagina(0, { logo: 'logo.png' }, { data_cliente: 'ABC123', data_form: '999X1', data_token: 'win7_site_teste', gtm: 'GTM-TESTE01' });
check(/data-win7-form data-cliente="ABC123" data-form="999X1"/.test(pIg.html) && /src="assets\/win7-form\.js" data-token="win7_site_teste" defer/.test(pIg.html) && /googletagmanager\.com\/gtm\.js/.test(pIg.html) && /ns\.html\?id=GTM-TESTE01/.test(pIg.html), 'com integrações: formulário Win7, token do Portal e GTM');
check((p0.html.match(/class="campo b1"|class="ondas b2"|class="grade b3"/g) || []).join() === 'class="ondas b2"', 'página real leva só a base escolhida na reunião (2, Ondas)');
const fRt = clone(ficha); fRt.fatos.rt.status = 'a_confirmar';
const pSemRt = pagina(0, { logo: 'logo.png' }, {}, fRt);
check(pSemRt.html && L.conferirReal(pSemRt.html, { publicar: true }).erros.some((e) => /RT/.test(e)) && L.conferirReal(pSemRt.html, { publicar: false }).erros.length === 0, 'sem RT confirmado: a prévia sobe, o domínio não');
check(pagina(0, {}).erros.some((e) => /logo/.test(e)), 'página real sem a logo do cliente reprova');

// ---------------------------------------------------------------- cobertura
const cob = X.cobertura(plano, { '': p0.html, tomografia: p1.html });
check(cob.every((p) => p.nao_cobertas === 0) && cob[0].itens.find((x) => x.palavra === 'ressonância de joelho rio verde').status === 'coberta' && cob[0].itens.find((x) => x.palavra === 'ressonância perto de mim').status === 'parcial', 'cobertura: núcleo de toda palavra-chave na página; intenção faltando vira parcial');
const semJoelho = X.cobertura(plano, { '': p0.html.replace(/joelho, /g, ''), tomografia: p1.html });
check(semJoelho[0].itens.find((x) => x.palavra === 'ressonância de joelho rio verde').status === 'nao_coberta', 'palavra sem o núcleo na página é apontada');

// ---------------------------------------------------------------- política e documentos
const pol = X.politicaHtml(ficha, { logo: 'logo.png' });
check(/Vértice Diagnóstico por Imagem Ltda/.test(pol) && /00\.000\.000\/0001-91/.test(pol) && /privacidade@verticeimagem/.test(pol) && /art\. 18/.test(pol) && /Dados de saúde/.test(pol) && /noindex/.test(pol), 'política: controlador, CNPJ, e-mail, direitos do titular e o parágrafo de saúde');
const fGeral = clone(ficha); fGeral.cliente.setor = 'geral';
check(!/Dados de saúde/.test(X.politicaHtml(fGeral, {})) && !/[–—]/.test(pol.replace(/<[^>]+>/g, ' ')), 'política do segmento geral sem o parágrafo de saúde; sem travessão');
const docs = [X.docFicha(ficha, itens, msg, {}), X.docCopy(ficha, plano.paginas[0], {}), X.docRoteiro(ficha, plano.paginas[0], {}), X.docAds(ficha, camp, cob, {}, plano)];
check(docs.every((h) => /<h1>/.test(h) && !/[–—]/.test(h.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' '))), 'documentos com título e sem travessão');
check(/RESSONÂNCIA MAGNÉTICA EM RIO VERDE/.test(docs[1]) && /0 a 7 s/.test(docs[2]) && /51 a 58 s/.test(docs[2]), 'landing page formatada com o H1 em caixa alta; roteiro com o tempo de cada bloco (58 s)');

check(fs.statSync(path.join(RAIZ, 'servidor', 'win7-form.js')).size === 14362, 'formulário Win7 copiado byte a byte do padrão (14.362 bytes, número vindo do sistema)');

// ---------------------------------------------------------------- ativação (como a do robô 1)
const atv = O.ativacaoRobo3();
check(/^A partir de agora você é o Robô 3/.test(atv) && atv.includes(O.REPO_CEREBRO) && atv.includes('robo3/SKILL.md') && /robo3\.mjs conexao/.test(atv) && /abrir_sessao, projeto cerebro-win7med/.test(atv) && /nunca neste computador/.test(atv) && /peça o cliente/.test(atv) && atv.split('\n').length === 5 && !/[–—]/.test(atv), 'comando inicial do robô 3: abre a sessão no Mac Mini pelo conector, confere a configuração e pede o cliente');
const { montarPaginaRobo3 } = await import('../../scripts/build.mjs');
const pagR3 = await montarPaginaRobo3();
check(/id="copiar">Copiar comando inicial</.test(pagR3) && pagR3.includes('A partir de agora você é o Robô 3') && /noindex/.test(pagR3) && !/\{\{/.test(pagR3), 'página do robô 3 com o botão "Copiar comando inicial" (como o Gerador do robô 1)');

// ---------------------------------------------------------------- entrada em qualquer formato (pedido do Viny, 14/10)
{
  const { carregarAtivos, carregarCss } = await import('../../motor1-diagnostico/scripts/gerar.mjs');
  const { inventario } = await import('./robo3.mjs');
  const Mm = globalThis.MotorDiagnostico;
  const laudo = Mm.gerarLaudo(diag, { css: carregarCss(), ativos: carregarAtivos() }).html;
  const embD = X.dadosEmbutidos(laudo);
  check(embD && embD.tipo === 'diagnostico' && embD.dados.cliente.nome === 'Clínica Vértice Imagem' && embD.dados.lp_modelo.base === 2 && !('ouvimos' in embD.dados) && !('presenca' in embD.dados), 'diagnóstico em HTML carrega os dados que o robô 3 usa (sem a conversa comercial)');
  const mapaHtml = O.gerarMapaHtml(mapa, diag, { css: carregarCss(), ativos: carregarAtivos() });
  const embM = X.dadosEmbutidos(mapaHtml);
  check(embM && embM.tipo === 'mapa' && embM.dados.schema === 'w7-mapa-onboarding' && embM.dados.decisoes.verba.mensal === 3000, 'mapeamento em HTML carrega o Mapa inteiro');
  check(X.classificarTexto('M A PA D O O N B OA R D I N G\nValidado na reunião', 'qualquer.pdf') === 'mapa' && X.classificarTexto('D I AG N Ó S T I C O PA R A G O O G L E A D S\nNº W7M', 'x.pdf') === 'diagnostico' &&
    X.classificarTexto('Anotações do Gemini · Transcrição\nFulano: bom dia', 'reuniao.pdf') === 'transcricao' && X.classificarTexto('qualquer coisa', 'Transcrição da reunião.docx') === 'transcricao' && X.classificarTexto('proposta comercial', 'proposta.pdf') === 'texto',
    'documento reconhecido pelo conteúdo, mesmo com as letras espaçadas do PDF');
  check(X.classificarJson(mapa) === 'mapa' && X.classificarJson(diag) === 'diagnostico' && X.classificarJson({ diagnostico: diag, respostas: {} }) === 'rascunho' && X.classificarJson(ficha) === '' && X.classificarJson(embD.dados) === 'diagnostico', 'JSON reconhecido pelo conteúdo (mapa, diagnóstico, rascunho da apresentação)');
  const tmp = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'robo3-'));
  fs.writeFileSync(path.join(tmp, 'Diagnostico baixado.html'), laudo);
  fs.writeFileSync(path.join(tmp, 'mapeamento final.html'), mapaHtml);
  fs.writeFileSync(path.join(tmp, 'reuniao.txt'), trans);
  const inv = inventario(tmp, X, O);
  check(inv.diag && inv.diag.dados && inv.mapa && inv.mapa.dados && /reuniao\.txt$/.test(inv.transcricao) && inv.dados.mapa.decisoes.pagina_principal === 'Ressonância magnética', 'pasta com HTML e TXT de nomes livres: diagnóstico, mapeamento e transcrição achados');
  fs.rmSync(tmp, { recursive: true, force: true });
  const so = X.rascunhoFicha(diag, null);
  check(so.paginas.length === 1 && so.paginas[0].servico === 'Ressonância magnética' && so.cliente.cidade === 'Rio Verde', 'sem o mapeamento estruturado, o rascunho sai do diagnóstico (a IA completa pelo texto)');
}

// ---------------------------------------------------------------- modelo elegante por segmento (ADR-010)
const segs = JSON.parse(ler(path.join(M2, 'elegante', 'segmentos.json'))).perfis;
const tema = ler(path.join(M2, 'elegante', 'tema.html'));
const completos = Object.keys(segs).filter((k) => !segs[k].rascunho);
const principais = completos.map((k) => segs[k].composicao.hero[0] + '/' + segs[k].composicao.depoimentos[0]);
check(completos.length >= 6 && new Set(principais).size === completos.length && new Set(completos.map((k) => segs[k].motivo)).size === completos.length && completos.every((k) => segs[k].fontes && segs[k].rotulos && E.MOTIVOS.includes(segs[k].motivo)), 'cada segmento tem composição principal (banner e depoimentos), motion graphic e fontes próprios: nenhum repete o outro');
check(E.escolherSegmento(ficha, plano, segs).chave === 'saude-imagem', 'exemplo de ressonância reconhecido como saúde: exames de imagem');
const segRasc = E.escolherSegmento(ficha, Object.assign(clone(plano), { segmento: 'gastronomia' }), segs);
check(!!segRasc.erro && /rascunho/.test(segRasc.erro), 'segmento em rascunho para o motor: a IA completa o perfil antes de montar');
const c1 = E.escolherComposicao('saude-imagem', segs['saude-imagem'], 'Cliente A', null, null, null);
const c2 = E.escolherComposicao('saude-imagem', segs['saude-imagem'], 'Cliente B', null, c1, null);
const c3 = E.escolherComposicao('saude-imagem', segs['saude-imagem'], 'Cliente A', { segmento: 'saude-imagem', hero: 'editorial', depoimentos: 'escada', logos: 'cartoes', local: 'mapa' }, c1, null);
check(E.assinatura(c1) === 'dividido/palco/faixa/mapa' && E.assinatura(c2) !== E.assinatura(c1) && c3.hero === 'editorial' && /guardada/.test(c3.origem), 'composição: a principal do segmento, uma alternativa para o cliente seguinte e a guardada continua estável');
function elegante(i, extra = {}) {
  const f = extra.ficha || ficha, d = X.dadosPagina(f, plano, plano.paginas[i], { logo: 'logo.png' }, extra.ig || {});
  return E.montar(d, Object.assign({ modelo: tema, wa: waIco, base: d.real.raiz + 'assets/', perfil: segs['saude-imagem'], segmento: 'saude-imagem', composicao: c1, identidade: null, imagens: {}, marcas: null, pagina: plano.paginas[i], ficha: f, validarReal: L.validarReal }, extra.ctx || {}));
}
const e0 = elegante(0), e1 = elegante(1);
const confE0 = e0.html ? L.conferirReal(e0.html, { publicar: true }).erros.concat(E.conferir(e0.html).erros) : e0.erros;
check(e0.html && confE0.length === 0 && e1.html && L.conferirReal(e1.html, { publicar: true }).erros.length === 0, `modelo elegante passa na conferência da página real e na ordem das seções ${confE0.join(' | ')}`);
const semEst = e0.html.replace(/<style[\s\S]*?<\/style>/, '').replace(/<script[\s\S]*?<\/script>/g, '');
check(/<p class="rt">RT: Dra\. Helena Prado/.test(e0.html) && /href="politica-de-privacidade\/"/.test(e0.html) && /href="\.\.\/politica-de-privacidade\/"/.test(e1.html) && /data-pre-integracao data-whatsapp="5564999990000"/.test(e0.html) && /Plano Vale Saúde/.test(semEst) && /Ver lista completa \(4\)/.test(semEst) && /<p class="selo"><b>12<\/b>/.test(e0.html) && /Atendemos também quem vem de Santa Helena de Goiás/.test(semEst), 'modelo elegante com os dados reais: RT, política, pré-integração, convênios com a lista, selo e cidades atendidas');
check(/data-hero="dividido" data-dep="palco" data-logos="faixa" data-local="mapa" data-motivo="mapa"/.test(e0.html) && /<section class="hero"[\s\S]*?<\/section>\s*<section class="depoimentos"/.test(semEst), 'composição do segmento na página e depoimentos logo depois do banner');
check(/<div class="pergunta" id="pergunta">/.test(e0.html) && /class="pg-mic"/.test(e0.html) && /id="w7-perguntas"/.test(e0.html) && !/<form[^>]*role="search"/.test(e0.html) && E.conferir(e0.html.replace('id="pergunta"', 'id="x"'), {}).erros.some((x) => x.includes('ADR-011')), 'toda página elegante sai inteligente: campo de pergunta com microfone no banner (ADR-011) e o motor reprova sem ele');
const eIg = elegante(0, { ig: { data_cliente: 'ABC123', data_form: '999X1', data_token: 'win7_site_teste', gtm: 'GTM-TESTE01' } });
check(/data-win7-form data-cliente="ABC123" data-form="999X1"/.test(eIg.html) && /src="assets\/win7-form\.js" data-token="win7_site_teste" defer/.test(eIg.html) && /googletagmanager\.com\/gtm\.js/.test(eIg.html) && /ns\.html\?id=GTM-TESTE01/.test(eIg.html), 'modelo elegante com integrações: formulário Win7, token do Portal e GTM');
const semPedido = elegante(0, { ctx: { imagens: { 'servico:retoque': { arquivo: 'x.webp', descricao: 'x' } }, perfil: segs.automotivo, segmento: 'automotivo', composicao: E.escolherComposicao('automotivo', segs.automotivo, 'X', null, null, null) } });
check(semPedido.html && !/class="servicos"/.test(semPedido.html) && E.conferir(semPedido.html).erros.length === 0, 'seção fora do padrão não entra sem pedido do Viny');
check(E.conferir(e0.html.replace('<section class="depoimentos"', '<section class="xdep"').replace('<section class="marcas"', '<section class="depoimentos"')).erros.length > 0, 'conferência reprova depoimentos fora do lugar');
const montados = completos.map((k) => { const comp = E.escolherComposicao(k, segs[k], 'Teste ' + k, null, null, null); const r = elegante(0, { ctx: { perfil: segs[k], segmento: k, composicao: comp } }); return { k, ok: !!r.html && E.conferir(r.html).erros.length === 0 && L.conferirReal(r.html, {}).erros.length === 0, sig: E.assinatura(r.composicao || comp) + '·' + segs[k].motivo }; });
check(montados.every((m) => m.ok) && new Set(montados.map((m) => m.sig)).size === montados.length, `todos os segmentos montam com layout próprio ${montados.filter((m) => !m.ok).map((m) => m.k).join(', ')}`);
const pAuto = E.paleta({ cores: { marca: '#d80808', marca_escura: '#111111', destaque: '#e80808', apoio: '#bdbdbd' } }, { fundo: '#000000', cores: { destaque_vivo: '#ff3b2f' } }, segs.automotivo), pLab = E.paleta(ficha, null, segs.laboratorio);
check(pAuto.fundo === '#000000' && pAuto.hero === '#000000' && E.contraste(pAuto.cidade, pAuto.hero) >= 3 && E.contraste(pLab.cidade, pLab.hero) >= 3, 'cores da identidade: fundo da marca e a cidade com contraste mínimo de 3:1 no banner claro e no escuro');
const agenteE = ler(path.join(RAIZ, 'agente', 'AGENTE-EXECUCAO-WIN7MED.md'));
check(['identidade.json', 'creditos.json', 'marcas.json', 'composicao.json', 'segmentos.json', 'extras', 'plano.segmento'].every((k) => agenteE.includes(k)) && E.HEROS.concat(E.DEPS, E.LOGOS, E.MOTIVOS).every((k) => agenteE.includes('`' + k + '`')), 'agente do robô 3 descreve a etapa criativa e as composições do modelo elegante');

// identidade da logo (ADR-014): banner, letra e grafismo do símbolo, sempre de uma lista fechada
const identSc = { banner: 'claro', fonte: 'italica-forte', grafismo: 'laminas', cores: { marca: '#00635f', marca_escura: '#013634', destaque: '#60c039', destaque_vivo: '#61ce70' }, extra: '<script>' };
const eId = elegante(0, { ctx: { identidade: identSc } });
check(eId.html && E.conferir(eId.html).erros.length === 0 && L.conferirReal(eId.html, { publicar: true }).erros.length === 0 && /data-hero-fundo="claro"/.test(eId.html) && /data-motivo="grafismo-laminas"/.test(eId.html) && /<svg class="grafismo laminas"/.test(eId.html) && /family=Exo\+2/.test(eId.html) && /--estilo-titulo:italic/.test(eId.html) && !/<script>/.test(eId.html.replace(/<script[^>]*>/g, '')) && /grafismo da logo/.test(eId.decisoes.join(' ')), 'identidade da logo na página: banner claro, letra itálica e as lâminas do símbolo no lugar do motion graphic do segmento');
const pId = E.paleta(ficha, E.identidadeValida(identSc), segs['saude-imagem']);
check(pId.hero_fundo === 'claro' && pId.marca === '#00635f' && E.contraste(pId.titulo, pId.hero) >= 4.5 && E.contraste(pId.cidade, pId.hero) >= 3, 'cores da identidade da logo com contraste: título 4,5:1 e cidade 3:1 sobre o banner claro');
const idRuim = E.identidadeValida({ banner: 'neon', fonte: 'comic', grafismo: '<svg onload=x>', cores: { marca: 'red', destaque: '#12345' }, fundo: 'url(x)' });
check(!idRuim.banner && !idRuim.fonte && !idRuim.grafismo && !idRuim.fundo && Object.keys(idRuim.cores).length === 0, 'identidade fora da lista fechada é ignorada pelo motor (nada vira HTML)');
const idPreta = E.identidadeValida({ banner: 'claro', fonte: 'arredondada', cores: { marca: '#222520', marca_escura: '#111210', destaque: '#222520', destaque_vivo: '#42463e' } });
check(idPreta.fonte === 'arredondada' && Object.keys(idPreta.cores).length === 0 && E.identidadeValida({ cores: { marca: '#00635f', destaque: '#9a9a9a' } }).cores.marca === '#00635f', 'logo preta ou cinza: a cor neutra da leitura fica de fora e a paleta do segmento decide');
const phpId = ler(path.join(RAIZ, 'start', 'api', 'lib', 'identidade.php'));
check(Object.keys(E.ESTILOS_FONTE).every((k) => phpId.includes("'" + k + "'") && agenteE.includes('`' + k + '`')) && Object.keys(E.GRAFISMOS).every((k) => phpId.includes("'" + k + "'") && agenteE.includes('`' + k + '`')), 'a lista fechada da identidade é a mesma no motor, no servidor do start e no agente do robô 3');
// sem chamada de emergência (ADR-013): toda resposta leva ao WhatsApp; só a linha de apoio do CVV para quem fala em se matar
const catE0 = JSON.parse((/<script type="application\/json" id="w7-perguntas">([\s\S]*?)<\/script>/.exec(e0.html) || [])[1] || '{}');
check(!/tel:19[23]|\bsamu\b|bombeiro/i.test(e0.html) && !(catE0.itens || []).some((x) => x.urgencia || x.id === 'urgencia') && (catE0.itens || []).some((x) => x.id === 'apoio' && /188/.test(x.resposta)) && E.conferir(e0.html.replace('</body>', '<a href="tel:192">SAMU</a></body>')).erros.some((x) => x.includes('ADR-013')) && !E.conferir(e0.html.replace('</body>', '<img alt="" src="data:image/png;base64,AAAA/SAMU/bombeiroAA=="></body>')).erros.some((x) => x.includes('ADR-013')), 'assistente sem SAMU nem bombeiros: só a linha do CVV (188) para quem fala em se matar, e a conferência reprova chamada de emergência');

// ---------------------------------------------------------------- pacote da equipe (ADR-016)
const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cssRot = ler(path.join(M2, 'motor', 'roteiros.css'));
const htmlRot = Q.docRoteiros(ficha, plano, { css: cssRot, data: '10/12/2026' });
const cenasRot = Q.cenasDoRoteiro(plano.paginas[0].roteiro.blocos);
const nSlides = (htmlRot.match(/<section class="slide/g) || []).length;
check(nSlides === 1 + plano.paginas.length * (1 + Q.CENAS.length) && /@page\s*\{\s*size:\s*960pt 540pt;\s*margin:\s*0/.test(htmlRot) && Q.CENAS.flatMap((c) => c.blocos).join() === '0,1,2,3,4,5,6,7,8' && cenasRot.every((c) => c.blocos.length >= 2 && c.blocos.length <= 3 && c.segundos >= 10 && c.segundos <= 20) && cenasRot.reduce((a, c) => a + c.segundos, 0) === 58, 'roteiros: PDF único 16:9 (960x540 pt), capa + visão geral e 4 cenas por página, cada cena com 2 ou 3 blocos e de 10 a 20 s');
check(plano.paginas.every((p) => p.roteiro.blocos.every((b) => htmlRot.includes(escH(b.fala)))) && !/[–—]/.test(htmlRot) && /<b>Win7 Med Imagem<\/b> · Roteiros de vídeo/.test(htmlRot) && htmlRot.includes('>' + String(nSlides).padStart(2, '0') + ' / ' + String(nSlides).padStart(2, '0') + '<') && /data:image\/png;base64|<b class="logo-txt">/.test(htmlRot), 'roteiros: fala inteira de cada bloco, rodapé "Win7 Med Imagem · Roteiros de vídeo" com numeração, sem travessão');
const fichaGeral = clone(ficha); fichaGeral.cliente.setor = 'geral';
check(/<b>Win7<\/b> · Roteiros de vídeo/.test(Q.docRoteiros(fichaGeral, plano, {})) && !/Win7 Med/.test(Q.docRoteiros(fichaGeral, plano, {})), 'roteiros de outro segmento saem com a marca Win7');
const guiaBytes = fs.readFileSync(GUIA), guiaTxt = guiaBytes.toString('latin1');
check(guiaBytes.length < 1.5 * 1024 * 1024 && (guiaTxt.match(/\/Type\s*\/Page(?![s\w])/g) || []).length === 7 && /\/MediaBox\s*\[\s*0 0 960 540\s*\]/.test(guiaTxt), 'guia de gravação comprimido no repositório: 7 páginas de 960x540 pt, menos de 1,5 MB');
const temPdf = spawnSync(PY_, ['-X', 'utf8', '-c', 'import fitz, playwright'], { encoding: 'utf8' }).status === 0;
if (temPdf) {
  const tmpPdf = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-rot-'));
  const hRot = path.join(tmpPdf, '03-roteiros-de-video.html'); fs.writeFileSync(hRot, htmlRot, 'utf8');
  spawnSync(PY_, ['-X', 'utf8', path.join(M2, 'scripts', 'pdf.py'), hRot], { encoding: 'utf8' });
  const pRot = hRot.replace(/\.html$/, '.pdf');
  const j = fs.existsSync(pRot) ? spawnSync(PY_, ['-X', 'utf8', path.join(M2, 'scripts', 'juntar_pdf.py'), pRot, GUIA], { encoding: 'utf8' }) : { status: 1 };
  const info = j.status === 0 ? spawnSync(PY_, ['-X', 'utf8', '-c', 'import fitz,sys;d=fitz.open(sys.argv[1]);print(d.page_count, *{(round(p.rect.width), round(p.rect.height)) for p in d})', pRot], { encoding: 'utf8' }).stdout.trim() : '';
  check(info === `${nSlides + 7} (960, 540)`, `PDF dos roteiros em 16:9 com o guia anexado no fim (${nSlides} + 7 páginas, todas 960x540) ${info}`);
  fs.rmSync(tmpPdf, { recursive: true, force: true });
} else console.log('⏭️  PDF dos roteiros não renderizado aqui (sem Python com PyMuPDF e Playwright); o HTML foi conferido acima');

const gmn = json('gmn.json');
const vg = Q.validarGmn(gmn, ficha, plano);
check(vg.erros.length === 0, `gmn.json do exemplo válido ${vg.erros.join(' | ')}`);
const gErr = (mudar, re) => { const g = clone(gmn); mudar(g); return Q.validarGmn(g, ficha, plano).erros.some((e) => re.test(e)); };
check(gErr((g) => { g.descricao = g.descricao + ' ' + 'Atendimento com hora marcada. '.repeat(10); }, /Descrição: \d+ caracteres, máximo 750/) && gErr((g) => { g.servicos[0].descricao = 'a'.repeat(301); }, /máximo 300/) && gErr((g) => { g.publicacoes.pop(); }, /exatamente 4/) && gErr((g) => { g.categorias_secundarias = Array(10).fill('Clínica'); }, /máximo 9/), 'gmn.json fora dos limites reprova (descrição 750, serviço 300, 4 publicações, 9 categorias)');
check(gErr((g) => { g.publicacoes[0].texto = g.publicacoes[0].texto.replace('. ', ' — '); }, /travessão/) && gErr((g) => { g.descricao = g.descricao.replace('Agende pelo WhatsApp.', 'Exame a partir de R$ 350.'); }, /preço/) && gErr((g) => { g.publicacoes[1].botao = 'Chamar no WhatsApp'; }, /botão/) && gErr((g) => { g.descricao = g.descricao.replace('A ressonância', 'A melhor ressonância'); }, /proibid|superlativ|melhor/i), 'gmn.json com travessão, preço, botão inexistente ou superlativo reprova');
check(gErr((g) => { g.descricao = g.descricao.replace('há 12 anos', 'há 20 anos'); }, /"20"/) && gErr((g) => { g.publicacoes[2].texto += ' Encaixe no mesmo dia quando há vaga.'; }, /a confirmar/) && gErr((g) => { g.servicos.pop(); }, /falta "Tomografia"/) && gErr((g) => { g.publicacoes[0].texto += ' Ligue (64) 3333-0000.'; }, /telefone/), 'gmn.json com número não confirmado, dado a confirmar, serviço sem página ou telefone no texto reprova');
check(gErr((g) => { g.respostas.positiva = 'Obrigado pela avaliação! Ficamos felizes que o seu exame foi rápido e tranquilo.'; }, /LGPD/) && gErr((g) => { g.respostas.neutra = 'Obrigado pelo comentário, todo paciente é importante para a nossa equipe da clínica.'; }, /LGPD/) && gErr((g) => { g.respostas.negativa = 'Sentimos muito pela experiência relatada e vamos melhorar o nosso atendimento a cada dia.'; }, /conversar em particular/) && gErr((g) => { g.pedido_avaliacao = 'Avalie a clínica e ganhe desconto no próximo exame: {link}'; }, /vantagem/) && gErr((g) => { g.pedido_avaliacao = 'Avalie a clínica no Google, por favor.'; }, /\{link\}/), 'respostas que confirmam atendimento (LGPD), negativa sem convite ao contato e pedido com vantagem ou sem link reprovam');
const htmlGmn = Q.docGmn(ficha, plano, diag, gmn, {});
const crono = Q.cronogramaGmn(Q.pontosDeMelhoria(diag, 'saude'), gmn);
const parteCrono = htmlGmn.split('Cronograma por etapas')[1] || '';
check(crono.map((e) => e.etapa).join() === 'Etapa 1,Etapa 2,Etapa 3' && /Etapa 1[\s\S]*Etapa 2[\s\S]*Etapa 3/.test(parteCrono) && !/semana|\bm[eê]s\b|\bmeses\b|\bdias?\b|mensal|quinzen/i.test(parteCrono), 'cronograma do Google Meu Negócio só em Etapa 1, 2 e 3, sem semana nem mês');
const pm = Q.pontosDeMelhoria(diag, 'saude');
check(pm.itens.length === 10 && pm.meta_5_estrelas === 113 && htmlGmn.includes('utm_source=google&amp;utm_medium=organic&amp;utm_campaign=gmn') && htmlGmn.includes('https://wa.me/5564999990000') && htmlGmn.includes(escH(gmn.descricao)) && gmn.publicacoes.every((x) => htmlGmn.includes(escH(x.texto))) && htmlGmn.includes(ficha.fatos.horario.valor) && !/[–—]/.test(htmlGmn), 'plano do GMN: os 10 critérios do diagnóstico, 113 avaliações para 4,5 (conta em código), site com UTM, WhatsApp, horário da ficha e os textos prontos');

// equipe fixa (14/12): sem configuração, o erro manda não perguntar quem recebe e avisar o Viny; cópia oficial no Mac Mini
{ const antes = process.env.W7_EQUIPE_AVISOS; process.env.W7_EQUIPE_AVISOS = path.join(os.tmpdir(), 'nao-existe-equipe-' + process.pid + '.json');
  const ce = configEquipe(); if (antes === undefined) delete process.env.W7_EQUIPE_AVISOS; else process.env.W7_EQUIPE_AVISOS = antes;
  check(/não pergunte a ninguém quem recebe/.test(ce.erro || '') && /avise o Viny/.test(ce.erro) && EQUIPE_MAC === '/Users/Shared/cerebro-config/', 'equipe fixa: sem configuração o robô para, não pergunta quem recebe e aponta a cópia do Mac Mini'); }
check(/robo3\.mjs conexao/.test(ler(path.join(RAIZ, 'motor1-diagnostico', 'onboarding', 'onboarding.js'))) && /robo3\.mjs conexao/.test(ler(path.join(RAIZ, '.claude', 'skills', 'robo3', 'SKILL.md'))), 'comando inicial e skill do robô 3 começam pela conexão com o Mac Mini');
// avisos da equipe: números só na configuração local; no git só o exemplo fictício
const eqEx = JSON.parse(ler(path.join(RAIZ, 'docs', 'equipe-avisos.exemplo.json')));
const campEx = X.campanhas(plano, ficha);
const ctxAv = { ficha, equipe: eqEx, previa: 'https://previa.win7.ai/teste/', googlex: { cliente_id: 85, rascunho_id: 31, url: 'https://googlex.win7.ai/admin/rascunhos/31' }, verba: campEx.orcamento, pastaMac: '/Users/Shared/cerebro-entregas/clinica-vertice-imagem/', pastaEnvio: '/private/tmp/cerebro-avisos/clinica-vertice-imagem/', agora: '2026-12-10T12:00:00Z' };
const av = Q.montarAvisos(ctxAv), avs = av.avisos.avisos;
check(av.erros.length === 0 && av.avisos.schema === 'w7-avisos' && av.avisos.numero_de_origem === 'alice' && avs.map((a) => a.id).join() === 'campanha,gmn,voip,projeto-1,projeto-2' && avs.every((a) => /^\d{12,13}$/.test(a.para.numero) && !/[–—]/.test(a.mensagem || a.legenda) && !/\p{Extended_Pictographic}/u.test(a.mensagem || a.legenda)), 'avisos.json: campanha, Google Meu Negócio e o aviso do projeto para cada pessoa, origem alice, sem travessão nem emoji');
check(avs[0].tipo === 'texto' && avs[0].mensagem.includes('rascunho') && avs[0].mensagem.includes(ctxAv.googlex.url) && avs[0].mensagem.includes(ctxAv.previa) && avs[0].mensagem.includes('R$ 3.000 por mês') && avs[1].tipo === 'arquivo' && avs[1].caminho === ctxAv.pastaEnvio + ARQ.gmn && /pontos de melhoria, otimização pronta para colar e cronograma por etapas/.test(avs[1].legenda) && avs[3].mensagem === 'Oi, Pessoa do projeto A. O Viny pediu para informar que o projeto Clínica Vértice Imagem já está dividido entre a equipe e em fase final de conclusão.', 'mensagens: campanha com o rascunho do GoogleX, a prévia e a verba do Mapa; o PDF do GMN com legenda; o aviso do projeto com o texto pedido pelo Viny');
check(avs[2].tipo === 'texto' && avs[2].para.numero === avs[1].para.numero && avs[2].mensagem === 'Para você já ver a questão do VoIP do cliente Clínica Vértice Imagem, seguem os dados:\nE-mail: contato@verticeimagem.exemplo.com.br\nTelefone fixo: (64) 0000-0000\nWhatsApp: (64) 99999-0000' && av.alertas.length === 0, 'VoIP: logo depois do PDF do GMN, a mesma pessoa recebe e-mail, telefone fixo e WhatsApp da ficha');
const fichaSem = clone(ficha); delete fichaSem.fatos.email; delete fichaSem.fatos.email_privacidade; fichaSem.fatos.telefone.valor = '(64) 99888-7777'; fichaSem.fatos.whatsapp.status = 'a_confirmar';
const avV = Q.montarAvisos(Object.assign({}, ctxAv, { ficha: fichaSem })), vo = avV.avisos.avisos.find((a) => a.id === 'voip');
check(/E-mail: não informado/.test(vo.mensagem) && /Telefone fixo: não informado \(o telefone da ficha é celular: \(64\) 99888-7777\)/.test(vo.mensagem) && /WhatsApp: \(64\) 99999-0000 \(a confirmar\)/.test(vo.mensagem) && /precisa ser pedido ao cliente/.test(vo.mensagem) && avV.alertas.some((e) => /e-mail, telefone fixo/.test(e)) && avV.erros.length === 0, 'VoIP sem e-mail e sem fixo: sai "não informado", celular não vira fixo, dado a confirmar marcado, e a etapa avisa');
const avSem = Q.montarAvisos(Object.assign({}, ctxAv, { googlex: null }));
const eqRuim = clone(eqEx); eqRuim.pessoas.gmn.numero = '123';
check(avSem.avisos.avisos[0].tipo === 'arquivo' && avSem.avisos.avisos[0].caminho.endsWith(ARQ.csv) && Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqRuim })).erros.some((e) => /Google Meu Negócio/.test(e)) && /GoogleX na HostGator/.test(PAPEIS) && /Mac Mini = só a cópia do pacote e os avisos da Alice/.test(PAPEIS), 'sem GoogleX a campanha segue como CSV do Editor; configuração sem número reprova; campanha é do GoogleX na HostGator, o Mac Mini só copia e avisa');

// foto da própria pessoa (pedido do Viny, 11/12): só ela recebe, logo antes da primeira mensagem dela, sem legenda
const eqFoto = clone(eqEx); eqFoto.pessoas.campanha.foto = 'equipe/campanha.png'; eqFoto.pessoas.gmn.foto = 'equipe/gmn.JPG';
const avF = Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqFoto })), avsF = avF.avisos.avisos;
const soDaPessoa = avsF.filter((a) => /^foto-/.test(a.id)).every((a) => { const prox = avsF[avsF.indexOf(a) + 1]; return prox && prox.para.numero === a.para.numero && a.legenda === '' && a.tipo === 'arquivo'; });
check(avF.erros.length === 0 && avsF.map((a) => a.id).join() === 'foto-campanha,campanha,foto-gmn,gmn,voip,projeto-1,projeto-2' && soDaPessoa && avsF[0].caminho === ctxAv.pastaEnvio + 'foto-campanha.png' && avsF[2].caminho === ctxAv.pastaEnvio + 'foto-gmn.jpg' && avsF.every((a) => !('foto' in a.para)), 'foto da equipe: cada uma só para a própria pessoa, logo antes da primeira mensagem dela, sem legenda; quem não tem foto não recebe');
const eqFotoRuim = clone(eqEx); eqFotoRuim.pessoas.campanha.foto = 'equipe/campanha.gif';
const eqMesma = clone(eqFoto); eqMesma.pessoas.gmn.numero = eqMesma.pessoas.campanha.numero;
const avMesma = Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqMesma })).avisos.avisos;
check(Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqFotoRuim })).erros.some((e) => /png, jpg ou webp/.test(e)) && avMesma.filter((a) => /^foto-/.test(a.id)).length === 1, 'foto em formato que o WhatsApp não mostra reprova; a mesma pessoa em dois papéis recebe a foto uma vez só');
const eqRes = clone(eqFoto); eqRes.pessoas.resumo = [{ nome: 'Pessoa do resumo', numero: '5561900000009' }];
const avR = Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqRes })), avsR = avR.avisos.avisos, res = avsR[avsR.length - 1];
check(avR.erros.length === 0 && res.id === 'resumo-1' && res.tipo === 'texto' && avsR.filter((a) => /^foto-/.test(a.id)).every((a) => a.para.numero !== res.para.numero) &&
  res.mensagem === 'Oi, Pessoa do resumo. Todos foram informados sobre o projeto Clínica Vértice Imagem. O que foi enviado:\n- Pessoa da campanha: a própria foto e a campanha de Google Ads (rascunho no GoogleX)\n- Pessoa do Google Meu Negócio: a própria foto, o plano do Google Meu Negócio (PDF) e os dados do cliente para o VoIP\n- Pessoa do projeto A e Pessoa do projeto B: o aviso de que o projeto está dividido entre a equipe e em fase final' &&
  Q.montarAvisos(Object.assign({}, ctxAv, { equipe: eqFoto })).avisos.avisos.every((a) => !/^resumo/.test(a.id)), 'resumo por último para quem acompanha: projeto, quem recebeu o quê (iguais juntos), sem foto; sem a lista na configuração, não sai');
const tmpFoto = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-fotos-'));
fs.mkdirSync(path.join(tmpFoto, 'equipe')); fs.writeFileSync(path.join(tmpFoto, 'equipe', 'campanha.png'), 'png de teste');
const fdE = fotosDaEquipe({ config: eqFoto, arquivo: path.join(tmpFoto, 'equipe-avisos.json') }, avsF);
check(fdE.copias.length === 1 && fdE.copias[0][0] === path.join(tmpFoto, 'equipe', 'campanha.png') && fdE.copias[0][1] === avsF[0].caminho && fdE.erros.length === 1 && /Foto de Pessoa do Google Meu Negócio não encontrada/.test(fdE.erros[0]), 'fotos saem da pasta da configuração (fora do git) e foto que falta para a etapa antes de copiar');
fs.rmSync(tmpFoto, { recursive: true, force: true });

// sobras de rodadas anteriores não vão no pacote (o roteiro A4 por página foi junto no teste de 10/12)
const tmpSob = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-sobras-'));
for (const n of ['03-roteiro-video-01-principal.pdf', '02-landing-page-09-velha.pdf', '05-google-meu-negocio.html', '01-ficha-do-cliente.pdf', 'previa.json', 'avisos-enviados.json']) fs.writeFileSync(path.join(tmpSob, n), 'x');
const sob = limparSobras(tmpSob).sort().join();
check(sob === '02-landing-page-09-velha.pdf,03-roteiro-video-01-principal.pdf,05-google-meu-negocio.html' && fs.readdirSync(tmpSob).sort().join() === '01-ficha-do-cliente.pdf,avisos-enviados.json,previa.json', 'entregas apaga as sobras da rodada anterior (roteiro A4, página que saiu) e mantém ficha, prévia e avisos');
fs.rmSync(tmpSob, { recursive: true, force: true });

// etapa equipe pela linha de comando: recusa sem googlex.json, simula sem copiar, recusa reenviar
const tmpEq = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-equipe-'));
fs.cpSync(EX, tmpEq, { recursive: true });
const saidaEq = path.join(tmpEq, 'entregas-win7');
fs.mkdirSync(path.join(saidaEq, 'site'), { recursive: true });
fs.writeFileSync(path.join(saidaEq, 'site', 'index.html'), '<!doctype html><title>teste</title>');
for (const n of [ARQ.roteiros, ARQ.gmn]) fs.writeFileSync(path.join(saidaEq, n), '%PDF-1.4 teste');
fs.writeFileSync(path.join(saidaEq, ARQ.csv), 'Campaign\n');
fs.writeFileSync(path.join(saidaEq, 'previa.json'), JSON.stringify({ token: 'teste', url: 'https://previa.win7.ai/teste/' }));
const equipe = (...a) => spawnSync(process.execPath, [path.join(M2, 'scripts', 'robo3.mjs'), tmpEq, 'equipe', ...a], { encoding: 'utf8', env: Object.assign({}, process.env, { W7_EQUIPE_AVISOS: path.join(RAIZ, 'docs', 'equipe-avisos.exemplo.json'), W7_LOCAL: '0', W7_MACMINI_HOST: 'host-invalido.exemplo' }) });
const r1 = equipe('--simular');
check(r1.status === 1 && /Falta googlex\.json/.test(r1.stdout) && !fs.existsSync(path.join(saidaEq, 'avisos.json')), 'equipe recusa sem googlex.json (e não grava nada)');
fs.writeFileSync(path.join(tmpEq, 'googlex.json'), JSON.stringify({ cliente_id: 85, rascunho_id: 31, url: 'https://exemplo.com/rascunho' }));
const r1b = equipe('--simular');
fs.writeFileSync(path.join(tmpEq, 'googlex.json'), JSON.stringify(ctxAv.googlex));
const r2 = equipe('--simular');
check(r1b.status === 1 && /googlex\.json fora do formato/.test(r1b.stdout) && r2.status === 0 && /SIMULAÇÃO: nada copiado e nada gravado/.test(r2.stdout) && /campanha → Pessoa da campanha \(texto\)/.test(r2.stdout) && /gmn → Pessoa do Google Meu Negócio \(arquivo\)/.test(r2.stdout) && /projeto-2 → Pessoa do projeto B/.test(r2.stdout) && /GoogleX na HostGator/.test(r2.stdout) && !fs.existsSync(path.join(saidaEq, 'avisos.json')) && !fs.existsSync(path.join(saidaEq, 'LEIA-ME-equipe.txt')), 'equipe --simular monta os avisos certos sem copiar nada para o Mac Mini e sem gravar avisos.json (googlex.json fora do GoogleX reprova)');
const r3 = equipe('--simular', '--sem-googlex');
fs.writeFileSync(path.join(saidaEq, 'avisos-enviados.json'), JSON.stringify({ enviado_em: '2026-12-10', itens: [] }));
const r4 = equipe('--simular'), r5 = equipe('--simular', '--reenviar');
check(r3.status === 0 && /campanha → Pessoa da campanha \(arquivo\)/.test(r3.stdout) && r4.status === 1 && /já foram enviados/.test(r4.stdout) && r5.status === 0 && conferirPacote(inventario(tmpEq, X, O), []).erros.some((e) => /--reenviar/.test(e)), 'equipe recusa reenviar sem --reenviar; com --sem-googlex a campanha vai como CSV');
// dentro do Mac Mini (ADR-018): sem SSH, a configuração vem da pasta oficial e o pacote é copiado direto
{ const cfgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-cfg-')), entDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-ent-')), avDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-av-'));
  fs.copyFileSync(path.join(RAIZ, 'docs', 'equipe-avisos.exemplo.json'), path.join(cfgDir, 'equipe-avisos.json'));
  fs.writeFileSync(path.join(cfgDir, 'credenciais.env'), 'CPANEL_HOST=x\nCPANEL_USER=x\nCPANEL_TOKEN=x\nCLOUDFLARE_TOKEN=x\nGOOGLEX_API=https://googlex.win7.ai/api/v1\n');
  const envMac = Object.assign({}, process.env, { W7_LOCAL: '1', W7_CONFIG_DIR: cfgDir, W7_ENTREGAS_DIR: entDir, W7_AVISOS_DIR: avDir, W7_MACMINI_HOST: 'host-invalido.invalid' });
  delete envMac.W7_EQUIPE_AVISOS; delete envMac.W7_CREDENCIAIS;
  const rm = spawnSync(process.execPath, [path.join(M2, 'scripts', 'robo3.mjs'), tmpEq, 'equipe', '--reenviar'], { encoding: 'utf8', env: envMac });
  const slugEq = fs.readdirSync(entDir)[0] || '', noPacote = slugEq ? fs.readdirSync(path.join(entDir, slugEq)) : [];
  check(rm.status === 0 && /pacote no Mac Mini/.test(rm.stdout) && noPacote.includes('LEIA-ME-equipe.txt') && noPacote.includes(ARQ.roteiros) && fs.readdirSync(avDir).length === 1 && fs.existsSync(path.join(saidaEq, 'avisos.json')) && !/ssh|scp/i.test(rm.stdout + rm.stderr),
    'no Mac Mini a etapa equipe lê a equipe da pasta oficial e copia o pacote direto, sem SSH');
  const rc = spawnSync(process.execPath, [path.join(M2, 'scripts', 'robo3.mjs'), 'conexao'], { encoding: 'utf8', env: envMac });
  check(/Rodando no Mac Mini/.test(rc.stdout) && /campanha Pessoa da campanha/.test(rc.stdout) && /GoogleX ❌ falta/.test(rc.stdout) && /Cloudflare ✅/.test(rc.stdout) && !/x\n/.test(rc.stdout.replace(/[^\n]*Equipe[^\n]*\n/, '')),
    'conexao no Mac Mini: lê a configuração direto, mostra a equipe e só os nomes das chaves (a sem GOOGLEX_CHAVE aparece como falta)');
  [cfgDir, entDir, avDir].forEach((d) => fs.rmSync(d, { recursive: true, force: true })); }
// trava por cliente: outra etapa viva na mesma pasta para a segunda; a do próprio processo não trava
{ const tv = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-trava-'));
  fs.writeFileSync(path.join(tv, '.em-uso.json'), JSON.stringify({ quem: os.userInfo().username + '@' + os.hostname(), etapa: 'entregas', pid: process.ppid, desde: new Date().toISOString() }));
  const t1 = travarCliente(tv, 'ficha');
  fs.writeFileSync(path.join(tv, '.em-uso.json'), JSON.stringify({ quem: os.userInfo().username + '@' + os.hostname(), etapa: 'entregas', pid: 999999, desde: new Date().toISOString() }));
  const t2 = travarCliente(tv, 'ficha');
  check(/Outra etapa \(entregas\)/.test(t1.erro || '') && t2.ok === true && JSON.parse(fs.readFileSync(path.join(tv, '.em-uso.json'), 'utf8')).pid === process.pid, 'trava por cliente: etapa viva na mesma pasta para a segunda; trava de processo morto é retomada');
  fs.rmSync(tv, { recursive: true, force: true }); }
fs.rmSync(tmpEq, { recursive: true, force: true });

// ---------------------------------------------------------------- conector direto Cérebro → GoogleX (ADR-017), com um GoogleX FALSO
// Nunca o GoogleX real: servidor http local em porta aleatória, que confere o que o contrato pede e responde como ele.
const LGX = GX.LIMITES_GX;
const pgx = GX.planoGooglex({ ficha, camp: campEx, mapa, diag, segmento: 'Saúde: exames de imagem' });
const cgx = pgx.corpo || { plano: { grupos: [], extensoes: {}, configuracoes: {}, checklist: {} } }, ggx = cgx.plano.grupos, xgx = cgx.plano.extensoes;
const dentroGx = (g) => g.palavras.length >= LGX.palavras_aceitas && g.palavras.length <= LGX.palavras && g.palavras.every((w) => w.includes(' ') && w === w.toLowerCase()) &&
  g.titulos.length >= LGX.titulos_aceitos && g.titulos.length <= LGX.titulos && g.titulos.every((t) => t.length <= LGX.titulo && !GX.termoVetado(t)) && new Set(g.titulos.map((t) => t.toLowerCase())).size === g.titulos.length &&
  g.descricoes.length >= LGX.descricoes_aceitas && g.descricoes.length <= LGX.descricoes && g.descricoes.every((t) => t.length <= LGX.descricao) && g.caminho1.length <= 15 && g.caminho2.length <= 15 && /^\/(?!\/)\S*$/.test(g.url_final);
const principaisEx = plano.paginas[0].grupos.find((g) => g.intencao === 'geral').palavras.slice(0, 5).join();
check(pgx.erros.length === 0 && ggx.length === 2 && ggx.every(dentroGx) && ggx.map((g) => g.url_final).join() === '/,/tomografia/' && ggx[0].palavras.slice(0, 5).join() === principaisEx &&
  new Set(ggx.flatMap((g) => g.palavras)).size === ggx.reduce((a, g) => a + g.palavras.length, 0), 'GoogleX: plano montado por código da campanha padrão, um grupo por página, URLs relativas (/ e /tomografia/), as 5 principais primeiro, dentro dos limites e sem palavra repetida entre grupos');
check(ggx[0].palavras.length === 15 && pgx.avisos.some((a) => /^Ressonância magnética: 5 palavra\(s\) fora do rascunho \(o GoogleX aceita até 15 por grupo, as 5 principais primeiro\): .*Seguem no CSV do Editor\.$/.test(a)) &&
  pgx.avisos.some((a) => /^Tomografia: 3 descrições; o GoogleX pede 4/.test(a)) && pgx.avisos.some((a) => /^Negativas: o Cérebro não escreve negativas/.test(a)), 'GoogleX: o que passa dos limites é cortado antes de enviar, com aviso claro (segue no CSV do Editor)');
check(cgx.site_pendente === true && !('lp_url' in cgx) && cgx.referencia === 'cerebro:clinica-vertice-imagem:padrao' && cgx.origem === 'cerebro' && cgx.orcamento_diario === campEx.orcamento.diario && cgx.localizacao === 'Rio Verde, GO' && cgx.raio_km === 40 &&
  cgx.localizacoes_extras.includes('Jataí, GO') && !cgx.localizacoes_extras.some((x) => /^Rio Verde/.test(x)) && cgx.diferenciais.length > 0 && !cgx.diferenciais.some((d) => /Encaixe/.test(d)) && cgx.telefone === '64999990000' &&
  cgx.plano.negativas.length === 0 && !('logo' in cgx) && !('imagens' in cgx) && cgx.plano.configuracoes.idiomas.join() === 'pt,en' && cgx.plano.configuracoes.agenda.length === 0 && ['conversao', 'gtm', 'ga4', 'observacoes'].every((k) => cgx.plano.checklist[k]) && !/[–—]/.test(JSON.stringify(cgx)),
  'GoogleX: briefing com o site pendente e sem lp_url, referência cerebro:<slug>:padrao, verba diária do Mapa, "Cidade, UF", raio do diagnóstico, cidades do Mapa, só diferenciais confirmados, telefone que o Google aceita, pt e en, checklist, sem travessão');
check(xgx.sitelinks.length === 4 && xgx.sitelinks.every((s) => /^\//.test(s.url) && s.texto.length <= 25 && s.desc1.length <= 35 && s.desc2.length <= 35 && !('descricao1' in s)) && xgx.sitelinks.find((s) => s.texto === 'Tomografia').url === '/tomografia/' &&
  xgx.callouts.length >= 4 && xgx.callouts.length <= 8 && xgx.callouts.every((x) => x.length <= 25) && xgx.nome_empresa === 'Clínica Vértice Imagem', 'GoogleX: extensões no formato dele (4 sitelinks com caminho relativo e desc1/desc2, 4 a 8 frases, nome da empresa até 25)');
// cortes e recusas por código: 12 páginas, título vetado, com símbolo ou repetido, palavra de 1 termo, página com poucas palavras, extensões demais
const gFalso = (i, pal) => ({ nome: 'Serviço ' + i, pagina: 'Serviço ' + i, intencao: 'geral', url_final: 'https://dominio-a-definir.com.br/servico-' + i + '/', palavras: pal.flatMap((t) => [{ texto: t, tipo: 'Exata' }, { texto: t, tipo: 'Frase' }]),
  anuncio: { titulos: Array.from({ length: 10 }, (_, k) => 'Título ' + k + ' do serviço ' + i), descricoes: ['Descrição um do serviço ' + i + '.', 'Descrição dois do serviço ' + i + '.'], caminho1: 'servico', caminho2: 'cidade' } });
const gruposCorte = Array.from({ length: 12 }, (_, i) => gFalso(i + 1, Array.from({ length: 6 }, (_, k) => 'servico ' + (i + 1) + ' termo ' + (k + 1))));
gruposCorte[0].anuncio.titulos = ['Exame Sem Riscos', '=Fórmula no título', 'Título 1 do serviço 1'].concat(gruposCorte[0].anuncio.titulos);
gruposCorte[0].palavras.push({ texto: 'ressonancia', tipo: 'Frase' }, { texto: 'servico 3 termo 1', tipo: 'Frase' });
gruposCorte[1].palavras = gruposCorte[1].palavras.slice(0, 6);
const campCorte = { orcamento: { diario: 50 }, campanhas: [{ tipo: 'padrao', grupos: gruposCorte }, { tipo: 'skag', grupos: [] }],
  sitelinks: Array.from({ length: 6 }, (_, i) => ({ texto: 'Serviço ' + (i + 1), descricao1: 'Detalhe ' + i, descricao2: i === 5 ? '' : 'Mais ' + i })), frases: Array.from({ length: 10 }, (_, i) => 'Frase ' + i).concat(['Resultado garantido']) };
const pc = GX.planoGooglex({ ficha, camp: campCorte, mapa, diag, segmento: 'Saúde' }), gc = (pc.corpo || { plano: { grupos: [], extensoes: {} } }).plano;
check(pc.erros.length === 0 && gc.grupos.length === 10 && gc.grupos.every(dentroGx) && !gc.grupos.some((g) => g.nome === 'Serviço 2') && gc.grupos[0].titulos.length === 10 && !gc.grupos[0].palavras.includes('ressonancia') && pc.avisos.some((a) => /^Serviço 3: palavra que já está em outro grupo fica só no primeiro: servico 3 termo 1\.$/.test(a)) &&
  pc.avisos.some((a) => /Serviço 1: títulos fora do rascunho: "Exame Sem Riscos" \(termo vetado: sem riscos\), "=Fórmula no título" \(começa com símbolo\)/.test(a)) && pc.avisos.some((a) => /palavra de 1 termo fica fora .*ressonancia/.test(a)) &&
  pc.avisos.some((a) => /^Serviço 2: grupo fora do rascunho, porque ficou com 3 palavra\(s\)/.test(a)) && pc.avisos.some((a) => /^1 página\(s\) além das 10 que o GoogleX aceita ficaram fora do rascunho: Serviço 12/.test(a)) &&
  gc.extensoes.sitelinks.length === 4 && gc.extensoes.callouts.length === 8 && !gc.extensoes.callouts.includes('Resultado garantido') && pc.avisos.some((a) => /2 sitelink\(s\) além dos 4/.test(a)) && pc.avisos.some((a) => /frases de destaque fora do rascunho: "Resultado garantido" \(termo vetado: garantido\)/.test(a)),
  'GoogleX: por código, título vetado, com símbolo ou repetido sai; palavra de 1 termo ou já usada em outro grupo sai; página com menos de 5 palavras fica fora; acima de 10 grupos, 4 sitelinks e 8 frases é cortado, tudo com aviso');
check(GX.referenciaDe('a'.repeat(120)).length <= 80 && /^[A-Za-z0-9][A-Za-z0-9:._/-]{0,79}$/.test(GX.referenciaDe('a'.repeat(120))) && GX.referenciaDe('Clínica São José') === 'cerebro:clinica-sao-jose:padrao' &&
  GX.telefoneBr('(64) 0000-0000') === '' && GX.telefoneBr('(64) 99999-0000') === '64999990000' && GX.telefoneBr('(61) 3333-4444') === '6133334444' && GX.telefoneBr('(20) 3333-4444') === '' && GX.telefoneBr('(61) 2222-2222') === '',
  'GoogleX: referência até 80 caracteres no formato aceito; telefone com DDD existente e fixo ou celular válido (o resto não vai)');
const listaGx = [{ id: 85, nome: 'Clínica Vértice Imagem', contas: 1 }, { id: 90, nome: 'Outra Clínica de Teste', contas: 0 }];
check(GX.acharCliente(listaGx, ['Clínica Vértice Imagem']).map((x) => x.id).join() === '85' && GX.acharCliente([{ id: '86', nome: 'Vertice Imagem' }], ['Clínica Vértice Imagem']).map((x) => x.id).join() === '86' &&
  GX.acharCliente(listaGx, ['Clínica Sem Cadastro']).length === 0 && GX.acharCliente(listaGx.concat([{ id: 87, nome: 'CLINICA VERTICE IMAGEM' }]), ['Clínica Vértice Imagem']).length === 2 && GX.acharCliente([{ id: 91, nome: 'Vértice Imagem Odontologia' }], ['Clínica Vértice Imagem']).length === 0,
  'GoogleX: cliente pelo nome sem acento; sem igual, tira "clínica" do começo dos dois lados; nome só parecido não casa; nenhum e mais de um ficam claros');

const CHAVE_GX = 'mx_teste_' + crypto.randomBytes(20).toString('hex');
function problemasDoCorpo(b) {
  const out = [], p = b.plano || {}, rel = (u) => typeof u === 'string' && /^\/(?!\/)[^\s\\]*$/.test(u), vistas = new Set();
  if (b.site_pendente !== true) out.push('site_pendente');
  if ('lp_url' in b) out.push('lp_url com o site pendente');
  if (!/^[A-Za-z0-9][A-Za-z0-9:._/-]{0,79}$/.test(b.referencia || '')) out.push('referencia');
  if (!(b.orcamento_diario > 0) || !b.servico_principal || !b.localizacao) out.push('briefing');
  if (!Array.isArray(p.grupos) || !p.grupos.length || p.grupos.length > 10 || !Array.isArray(p.negativas) || !p.checklist) out.push('plano');
  (p.grupos || []).forEach((g) => {
    if (!rel(g.url_final)) out.push('caminho_relativo: ' + g.nome);
    if (g.palavras.length < 5 || g.palavras.length > 15 || g.palavras.some((w) => !w.includes(' ') || vistas.has(w))) out.push('palavras: ' + g.nome);
    g.palavras.forEach((w) => vistas.add(w));
    if (g.titulos.length < 3 || g.titulos.length > 15 || g.titulos.some((t) => t.length > 30 || GX.termoVetado(t)) || new Set(g.titulos.map((t) => t.toLowerCase())).size !== g.titulos.length) out.push('titulos: ' + g.nome);
    if (g.descricoes.length < 2 || g.descricoes.length > 4 || g.descricoes.some((t) => t.length > 90 || GX.termoVetado(t))) out.push('descricoes: ' + g.nome);
  });
  const ex = p.extensoes || {};
  (ex.sitelinks || []).forEach((s) => { if (!rel(s.url) || s.texto.length > 25 || s.desc1.length > 35 || s.desc2.length > 35 || !s.desc1 !== !s.desc2) out.push('sitelink: ' + s.texto); });
  if ((ex.callouts || []).length > 10 || (ex.callouts || []).some((x) => x.length > 25) || (ex.nome_empresa || '').length > 25) out.push('extensoes');
  return out;
}
function googlexFalso() {
  const estado = { clientes: listaGx.slice(), pedidos: [], idem: new Map(), rascunhos: new Map(), proximo: 31, publicados: new Set(), siteFalha: '' };
  const srv = http.createServer((req, res) => {
    let bruto = '';
    req.on('data', (d) => { bruto += d; });
    req.on('end', () => {
      const u = new URL(req.url, 'http://local'), rota = u.pathname.replace(/^\/api\/v1/, '');
      const pedido = { metodo: req.method, rota, cliente: u.searchParams.get('cliente'), auth: req.headers.authorization || '', idem: req.headers['idempotency-key'] || '', bruto, corpo: null };
      try { pedido.corpo = bruto ? JSON.parse(bruto) : null; } catch { /* corpo sem JSON */ }
      estado.pedidos.push(pedido);
      const responder = (st, j, h = {}) => { res.writeHead(st, Object.assign({ 'Content-Type': 'application/json' }, h)); res.end(JSON.stringify(j)); };
      const erro = (st, code, error, detalhes = {}) => responder(st, { error, code, detalhes });
      if (pedido.auth !== 'Bearer ' + CHAVE_GX) return erro(401, 'unauthorized', 'Chave inválida');
      if (req.method === 'GET' && rota === '/clientes') return responder(200, { clientes: estado.clientes });
      if (req.method !== 'POST') return erro(404, 'not_found', 'Rota não encontrada');
      if (!pedido.idem) return erro(422, 'idempotency_key_obrigatoria', 'Envie o cabeçalho Idempotency-Key em toda escrita');
      const hash = crypto.createHash('sha256').update(bruto).digest('hex'), ant = estado.idem.get(pedido.idem);
      if (ant && ant.hash !== hash) return erro(409, 'conflict', 'Idempotency-Key já usada com outro corpo');
      if (ant) return responder(200, ant.resposta, { 'Idempotent-Replayed': 'true' });
      const guardar = (j) => { estado.idem.set(pedido.idem, { hash, resposta: j }); responder(200, j); };   // erro não é guardado (regra do GoogleX)
      if (rota === '/rascunhos/montar') {
        const b = pedido.corpo || {}, probl = problemasDoCorpo(b), cid = Number(pedido.cliente);
        if ('logo' in b || 'imagens' in b) probl.push('logo e imagens com o site pendente são descartados (melhor nem mandar)');
        if (probl.length) return erro(422, 'invalid', probl[0], { erros: probl });
        if (!estado.clientes.some((x) => Number(x.id) === cid)) return erro(404, 'not_found', 'Cliente não encontrado');
        const ch = cid + '|' + b.referencia;
        if (estado.publicados.has(ch)) return erro(409, 'ja_publicado', 'O rascunho desta referência já foi publicado no Google Ads', { id: estado.rascunhos.get(ch) });
        const existe = estado.rascunhos.get(ch), id = existe || estado.proximo++;
        estado.rascunhos.set(ch, id);
        return guardar({ ok: true, id, status: 'rascunho', site_pendente: true, referencia: b.referencia, atualizado: !!existe, url: 'https://googlex.win7.ai/admin/clientes/' + cid + '/campanhas/' + id,
          erros: { lp: 'Site pendente: o link do site entra pela rota do site.' }, avisos: ['Site pendente: as páginas são caminhos relativos e a publicação fica travada até o link do site entrar.'], nome: 'rascunho de teste', pagina_lida: false });
      }
      const ms = rota.match(/^\/rascunhos\/(\d+)\/site$/);
      if (ms) {
        const site = String((pedido.corpo || {}).site || '');
        // como na API-V1-ESCRITA do GoogleX: endereço inválido ou interno = 422 sem detalhes.site_pendente; publicado = 409
        if (!/^https:\/\/\S+\/$/.test(site)) return erro(422, 'invalid', 'O link do site precisa começar com https://', { field: 'site' });
        if (estado.siteFalha === 'publicado') return erro(409, 'ja_publicado', 'O rascunho já foi publicado');
        if (estado.siteFalha === 'auditoria') return erro(422, 'auditoria_reprovada', 'O Auditor reprovou a campanha com o site', { site_pendente: true, reprovacoes: [{ regra: 'LP-01', detalhe: 'Página sem o telefone do anúncio' }] });
        if (estado.siteFalha) return erro(422, 'site_nao_abre', 'Não consegui abrir o site: o rascunho continua com o site pendente.', { field: 'site', site_pendente: true });
        return guardar({ ok: true, id: Number(ms[1]), status: 'pronto', site_pendente: false, site, era_pendente: true, url: 'https://googlex.win7.ai/admin/clientes/85/campanhas/' + ms[1], erros: {}, avisos: [], trocas: [] });
      }
      return erro(404, 'not_found', 'Rota não encontrada');
    });
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ srv, estado, api: 'http://127.0.0.1:' + srv.address().port + '/api/v1' })));
}
const gxf = await googlexFalso();
const tmpGx = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-googlex-')), tmpCred = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-cred-'));
fs.cpSync(EX, tmpGx, { recursive: true });
for (const n of ['googlex.json', 'avisos-enviados.json', path.join('entregas-win7', 'avisos-enviados.json'), path.join('entregas-win7', 'avisos.json')]) fs.rmSync(path.join(tmpGx, n), { force: true });
const credCom = path.join(tmpCred, 'com.env'), credSem = path.join(tmpCred, 'sem.env');
fs.writeFileSync(credCom, 'CPANEL_HOST=exemplo\nGOOGLEX_API=' + gxf.api + '\nGOOGLEX_CHAVE=' + CHAVE_GX + '\n');
fs.writeFileSync(credSem, 'GOOGLEX_API=' + gxf.api + '\n');
const ROBO3 = path.join(M2, 'scripts', 'robo3.mjs'), arqGx = path.join(tmpGx, 'googlex.json');
const lerGx = () => (fs.existsSync(arqGx) ? JSON.parse(ler(arqGx)) : null);
const rodarGx = (cred, ...a) => new Promise((ok) => {
  const p = spawn(process.execPath, [ROBO3, tmpGx, 'googlex', ...a], { env: Object.assign({}, process.env, { W7_CREDENCIAIS: cred }) });
  let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (status) => ok({ status, stdout: out }));
});
const montagens = () => gxf.estado.pedidos.filter((x) => x.rota === '/rascunhos/montar');
const gs1 = await rodarGx(credCom, '--simular');
check(gs1.status === 0 && /SIMULAÇÃO: nada enviado ao GoogleX/.test(gs1.stdout) && gxf.estado.pedidos.length === 0 && !lerGx() && fs.existsSync(path.join(tmpGx, 'entregas-win7', GX.ARQ_ENVIO)), 'googlex --simular monta o plano e não chama o GoogleX (nem grava googlex.json)');
const gs2 = await rodarGx(credSem);
check(gs2.status === 0 && /Sem GOOGLEX_CHAVE/.test(gs2.stdout) && gxf.estado.pedidos.length === 0 && !lerGx(), 'googlex sem GOOGLEX_CHAVE avisa e segue (sai 0), sem chamar nada e sem quebrar a entrega');
const gs3 = await rodarGx(credCom), m1 = montagens(), g1 = lerGx() || {};
check(gs3.status === 0 && gxf.estado.pedidos[0].rota === '/clientes' && m1.length === 1 && m1[0].auth === 'Bearer ' + CHAVE_GX && /^cerebro-[a-f0-9]{64}$/.test(m1[0].idem) && m1[0].cliente === '85' && m1[0].corpo.site_pendente === true &&
  m1[0].corpo.plano.grupos.every((g) => /^\//.test(g.url_final)) && g1.cliente_id === 85 && g1.rascunho_id === 31 && g1.site_pendente === true && g1.referencia === 'cerebro:clinica-vertice-imagem:padrao' && GX.URL_SALA.test(g1.url) && !isNaN(Date.parse(g1.enviado_em)) &&
  Object.keys(g1).join() === 'cliente_id,rascunho_id,url,site_pendente,referencia,enviado_em' && !gs3.stdout.includes(CHAVE_GX), 'googlex acha o cliente pelo nome, manda Bearer, Idempotency-Key, site_pendente e URLs relativas, e grava googlex.json { cliente_id, rascunho_id, url, site_pendente, referencia, enviado_em } sem mostrar a chave');
const gs4 = await rodarGx(credCom), m2 = montagens(), g2 = lerGx() || {};
check(gs4.status === 0 && gxf.estado.pedidos.filter((x) => x.rota === '/clientes').length === 1 && m2.length === 2 && m2[1].idem === m1[0].idem && m2[1].bruto === m1[0].bruto && g2.rascunho_id === g1.rascunho_id && g2.referencia === g1.referencia && /resposta guardada/.test(gs4.stdout),
  'googlex duas vezes: o cliente do googlex.json, a mesma referência e a mesma Idempotency-Key; o GoogleX devolve o mesmo rascunho (sem duplicar)');
const planoGx = JSON.parse(ler(path.join(tmpGx, 'plano.json')));
planoGx.frases = planoGx.frases.concat(['Equipe atenciosa']);
fs.writeFileSync(path.join(tmpGx, 'plano.json'), JSON.stringify(planoGx, null, 2));
const gs5 = await rodarGx(credCom), m3 = montagens();
check(gs5.status === 0 && m3.length === 3 && m3[2].idem !== m1[0].idem && m3[2].corpo.referencia === m1[0].corpo.referencia && (lerGx() || {}).rascunho_id === 31 && /rascunho 31 atualizado/.test(gs5.stdout), 'plano mudou: outra Idempotency-Key, a mesma referência e o MESMO rascunho atualizado no GoogleX');
gxf.estado.publicados.add('85|cerebro:clinica-vertice-imagem:padrao');
planoGx.frases.push('Recepção acolhedora'); fs.writeFileSync(path.join(tmpGx, 'plano.json'), JSON.stringify(planoGx, null, 2));
const antesPub = ler(arqGx), gs6 = await rodarGx(credCom);
gxf.estado.publicados.clear();
check(gs6.status === 1 && /HTTP 409 ja_publicado/.test(gs6.stdout) && /já foi publicado no Google Ads/.test(gs6.stdout) && ler(arqGx) === antesPub, 'rascunho da referência já publicado: 409 ja_publicado, a etapa para e o googlex.json não muda');
// o link do site (publicar --dominio): simular não chama; falha só avisa; sucesso tira o site pendente
const invGx = inventario(tmpGx, X, O), cfgGx = GX.credenciaisGooglex({ W7_CREDENCIAIS: credCom }), sitePedidos = () => gxf.estado.pedidos.filter((x) => /\/site$/.test(x.rota));
const logSite = [];
const siteCalado = async (dominio, op) => { const orig = console.log; console.log = (...a) => logSite.push(a.join(' ')); try { return await GX.siteNoGooglex(invGx, dominio, Object.assign({ cfg: cfgGx }, op)); } finally { console.log = orig; } };
const ss1 = await siteCalado('ressonanciarioverde.com.br', { simular: true });
gxf.estado.siteFalha = 'nao_abre';
const ss2 = await siteCalado('ressonanciarioverde.com.br');
gxf.estado.siteFalha = 'auditoria';
const ssAud = await siteCalado('ressonanciarioverde.com.br');
const pendenteAinda = (lerGx() || {}).site_pendente === true && !ssAud.feito && logSite.some((l) => /HTTP 422 site_nao_abre/.test(l)) && logSite.some((l) => /HTTP 422 auditoria_reprovada: .*Página sem o telefone do anúncio/.test(l)) && logSite.filter((l) => /O rascunho continua com o site pendente: ponha o link na sala/.test(l)).length === 2;
gxf.estado.siteFalha = '';
const ss3 = await siteCalado('https://ressonanciarioverde.com.br/'), sp = sitePedidos(), g4 = lerGx() || {};
check(ss1.simulado && !ss2.feito && pendenteAinda && ss3.feito && sp.length === 3 && sp.every((x) => x.rota === '/rascunhos/31/site' && x.auth === 'Bearer ' + CHAVE_GX && /^cerebro-[a-f0-9]{64}$/.test(x.idem) && x.cliente === '85' && x.corpo.site === 'https://ressonanciarioverde.com.br/') &&
  g4.site_pendente === false && g4.site === 'https://ressonanciarioverde.com.br/' && cfgGx.chave === CHAVE_GX && !cfgGx.erro, 'publicar --dominio chama POST /rascunhos/{id}/site com o domínio (--simular não chama); site que não abre ou auditoria reprovada só avisa (com o motivo) e o rascunho continua pendente; sucesso grava site_pendente false');
const nPed = gxf.estado.pedidos.length, gs7 = await rodarGx(credCom);
check(gs7.status === 1 && /já tem o link do site/.test(gs7.stdout) && gxf.estado.pedidos.length === nPed, 'com o link do site já no rascunho, a etapa googlex não monta de novo (não volta para site pendente)');
check(GX.credenciaisGooglex({ W7_CREDENCIAIS: credSem }).chave === '' && /formato/.test(GX.credenciaisGooglex({ W7_CREDENCIAIS: (fs.writeFileSync(path.join(tmpCred, 'ruim.env'), 'GOOGLEX_CHAVE=mx_curta\n'), path.join(tmpCred, 'ruim.env')) }).erro) &&
  /https/.test(GX.credenciaisGooglex({ W7_CREDENCIAIS: (fs.writeFileSync(path.join(tmpCred, 'http.env'), 'GOOGLEX_API=http://googlex.exemplo/api/v1\nGOOGLEX_CHAVE=' + CHAVE_GX + '\n'), path.join(tmpCred, 'http.env')) }).erro), 'acesso ao GoogleX: chave fora do formato ou endereço sem https é recusado antes de qualquer chamada');
// cliente: nenhum = aguardando_cliente; vários = para e lista; id gravado que o GoogleX recusa (404) = aguardando_cliente
fs.rmSync(arqGx, { force: true });
gxf.estado.clientes = [listaGx[1]];
const gs8 = await rodarGx(credCom), g8 = lerGx() || {};
gxf.estado.clientes = listaGx.concat([{ id: 87, nome: 'CLINICA VERTICE IMAGEM', contas: 0 }]);
fs.rmSync(arqGx, { force: true });
const gs9 = await rodarGx(credCom);
gxf.estado.clientes = listaGx.slice();
fs.writeFileSync(arqGx, JSON.stringify({ cliente_id: 99 }));
const gs10 = await rodarGx(credCom), g10 = lerGx() || {};
check(gs8.status === 0 && g8.status === 'aguardando_cliente' && !isNaN(Date.parse(g8.tentado_em)) && !g8.rascunho_id && /o robô não cria cliente/.test(gs8.stdout) &&
  gs9.status === 1 && /Mais de um cliente/.test(gs9.stdout) && /id 85/.test(gs9.stdout) && /id 87/.test(gs9.stdout) && /cliente_id/.test(gs9.stdout) &&
  gs10.status === 0 && g10.status === 'aguardando_cliente' && g10.cliente_id_recusado === 99 && montagens().some((x) => x.cliente === '99'), 'cliente fora do GoogleX: aguardando_cliente e segue (nunca cria); mais de um com o nome: para e lista; id que o GoogleX recusa (404): aguardando_cliente');
gxf.srv.close();
// etapa equipe com o rascunho pendente e com o cliente aguardando
const saidaGx = path.join(tmpGx, 'entregas-win7');
fs.mkdirSync(path.join(saidaGx, 'site'), { recursive: true });
fs.writeFileSync(path.join(saidaGx, 'site', 'index.html'), '<!doctype html><title>teste</title>');
for (const n of [ARQ.roteiros, ARQ.gmn]) fs.writeFileSync(path.join(saidaGx, n), '%PDF-1.4 teste');
fs.writeFileSync(path.join(saidaGx, ARQ.csv), 'Campaign\n');
fs.writeFileSync(path.join(saidaGx, 'previa.json'), JSON.stringify({ token: 'teste', url: 'https://previa.win7.ai/teste/' }));
const equipeGx = (...a) => spawnSync(process.execPath, [ROBO3, tmpGx, 'equipe', ...a], { encoding: 'utf8', env: Object.assign({}, process.env, { W7_EQUIPE_AVISOS: path.join(RAIZ, 'docs', 'equipe-avisos.exemplo.json'), W7_LOCAL: '0', W7_MACMINI_HOST: 'host-invalido.exemplo' }) });
const FRASE_PENDENTE = 'O site do cliente ainda não está no ar: o rascunho está com o site pendente e a publicação fica travada até o link entrar.';
fs.writeFileSync(arqGx, JSON.stringify(Object.assign({}, g1, { site_pendente: true })));
const eq1 = equipeGx('--simular');
fs.writeFileSync(arqGx, JSON.stringify({ status: 'aguardando_cliente', tentado_em: '2026-12-11T12:00:00Z' }));
const eq2 = equipeGx('--simular');
fs.rmSync(path.join(saidaGx, ARQ.csv));
const eq3 = equipeGx('--simular');
check(eq1.status === 0 && /campanha → Pessoa da campanha \(texto\)/.test(eq1.stdout) && eq1.stdout.includes(FRASE_PENDENTE) && !/para enviar: .*04-google-ads-editor\.csv/.test(eq1.stdout) &&
  eq2.status === 0 && /campanha → Pessoa da campanha \(arquivo\)/.test(eq2.stdout) && /aguardando_cliente/.test(eq2.stdout) && /para enviar: .*04-google-ads-editor\.csv/.test(eq2.stdout) && eq3.status === 1 && /Falta o CSV do Google Ads Editor/.test(eq3.stdout),
  'equipe: rascunho com o site pendente vale (mensagem com a frase do contrato); cliente aguardando no GoogleX vai como CSV, com alerta; sem o CSV, recusa');
const avPend = Q.montarAvisos(Object.assign({}, ctxAv, { googlex: Object.assign({}, ctxAv.googlex, { site_pendente: true }) })), avAg = Q.montarAvisos(Object.assign({}, ctxAv, { googlex: null, aguardando_cliente: true }));
check(avPend.erros.length === 0 && avPend.avisos.avisos[0].mensagem.endsWith('\n' + FRASE_PENDENTE) && !Q.montarAvisos(ctxAv).avisos.avisos[0].mensagem.includes('site pendente') &&
  avAg.avisos.avisos[0].tipo === 'arquivo' && avAg.avisos.avisos[0].caminho.endsWith(ARQ.csv) && avAg.alertas.some((a) => /aguardando_cliente/.test(a)) && avAg.avisos.avisos.map((a) => a.id).join() === 'campanha,gmn,voip,projeto-1,projeto-2' &&
  /\(rascunho no GoogleX\)/.test(Q.montarAvisos(Object.assign({}, ctxAv, { googlex: Object.assign({}, ctxAv.googlex, { site_pendente: true }), equipe: eqRes })).avisos.avisos.pop().mensagem),
  'avisos: com o site pendente a campanha leva a frase do contrato; cliente aguardando vai como CSV com alerta; foto, VoIP e resumo continuam iguais');
fs.rmSync(tmpGx, { recursive: true, force: true });
fs.rmSync(tmpCred, { recursive: true, force: true });

// nenhum número real da equipe no repositório (só hashes aqui; os números vivem em .segredos/equipe-avisos.json)
const NUMEROS_EQUIPE = new Set(['03a3ba401041451f', 'eeea7ce79946ded2', 'cd9eda5ec8036bf6', 'c11ca32991acd2c6']);
const lsf = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: RAIZ, encoding: 'utf8' });
const rastreados = (lsf.stdout || '').split('\0').filter((n) => n && !/\.(png|jpe?g|webp|gif|pdf|woff2?|ttf|ico|mp4|zip)$/i.test(n));
const comNumero = rastreados.filter((n) => {
  let t; try { t = fs.readFileSync(path.join(RAIZ, n), 'utf8'); } catch { return false; }
  return (t.replace(/(\d)[\s().-]+(?=\d)/g, '$1').match(/\d{10,13}/g) || []).some((s) => [s, s.replace(/^55/, '')].some((x) => NUMEROS_EQUIPE.has(crypto.createHash('sha256').update(x).digest('hex').slice(0, 16))));
});
check(lsf.status === 0 && rastreados.length > 50 && comNumero.length === 0, `nenhum número real da equipe nos arquivos do repositório ${comNumero.join(', ')}`);

// ---------------------------------------------------------------- coerência agente x motor
const agente = ler(path.join(RAIZ, 'agente', 'AGENTE-EXECUCAO-WIN7MED.md'));
const chaves = ['w7-ficha', 'w7-plano', 'title', 'description', 'subtitulo', 'pontos', 'cta', 'texto_whatsapp', 'legenda_video', 'conv_titulo', 'dep_titulo', 'alt_poster', 'alt_logo', 'integracoes.json', 'previa.win7.ai', 'w7-gmn', 'gmn.json', 'googlex.json', 'googlex --simular', 'aguardando_cliente', 'site_pendente', 'GOOGLEX_CHAVE', 'publicar --dominio', 'avisos.json', 'avisos-enviados.json', 'equipe --simular', '--sem-googlex', '--reenviar', 'enviar_whatsapp', 'enviar_arquivo_whatsapp', 'montar_campanha', 'preparar_campanha', 'listar_clientes', 'Etapa 1, 2 e 3', ARQ.roteiros, ARQ.gmn, Q.UTM_GMN]
  .concat(Q.BOTOES_GMN.map((b) => '`' + b + '`'))
  .concat(Object.keys(X.INTENCOES)).concat([...new Set(X.ROTEIRO_TIPOS)]);
const faltam = chaves.filter((k) => !agente.includes('`' + k + '`') && !agente.includes(k));
check(faltam.length === 0 && agente.includes('7, 6, 6, 6, 6, 6, 7, 7 e 7') && X.TEMPOS.join() === '7,6,6,6,6,6,7,7,7', `agente do robô 3 coerente com o motor ${faltam.join(', ')}`);

// ADR-019: toda LP sai com o assistente de IA (texto e voz), no onboarding e na criação
{
  const comIa = elegante(0, { ctx: { ia: { url: IA_URL, pagina: 'abcdefghij123456' } } });
  const catIa = JSON.parse((/<script type="application\/json" id="w7-perguntas">([\s\S]*?)<\/script>/.exec(comIa.html) || [])[1] || '{}');
  check(E.conferir(e0.html, { ia: true }).erros.some((x) => x.includes('ADR-019')) && !E.conferir(comIa.html, { ia: true }).erros.some((x) => x.includes('ADR-019'))
    && catIa.ia && catIa.ia.url === 'https://start.win7.ai/api/assistente' && catIa.ia.pagina === 'abcdefghij123456' && /Escreva ou mande um áudio/.test(comIa.html),
    'assistente de IA: página com a IA do start passa; página só com o catálogo é reprovada (ADR-019)');
  const tIa = fs.mkdtempSync(path.join(os.tmpdir(), 'w7-ia-'));
  const r1 = registroAssistente(tIa); fs.writeFileSync(r1.arq, JSON.stringify(r1.reg)); const r2 = registroAssistente(tIa);
  check(/^[a-z0-9]{16}$/.test(r1.reg.base) && r1.id('') === r2.id('') && r1.id('ressonancia') === r2.id('ressonancia') && r1.id('') !== r1.id('ressonancia') && /^[a-z0-9]{22}$/.test(r1.id('x')),
    'assistente de IA: identificador fixo por página do cliente, o mesmo a cada remontagem');
  // publicação recusa página sem a IA (nem chega ao servidor)
  for (const n of ['ficha.json', 'plano.json']) fs.copyFileSync(path.join(EX, n), path.join(tIa, n));
  fs.mkdirSync(path.join(tIa, 'entregas-win7', 'site'), { recursive: true });
  fs.writeFileSync(path.join(tIa, 'entregas-win7', 'site', 'index.html'), e0.html);
  const rp = spawnSync(process.execPath, [path.join(M2, 'scripts', 'robo3.mjs'), tIa, 'publicar', '--previa'], { encoding: 'utf8', env: Object.assign({}, process.env, { W7_LOCAL: '0' }) });
  check(rp.status === 1 && /sem o assistente de IA com texto e voz/.test(rp.stdout) && /publicação recusada/.test(rp.stdout), 'publicação: página sem o assistente de IA é recusada antes de subir (ADR-019) ' + (rp.stdout + rp.stderr).slice(-300));
  fs.rmSync(tIa, { recursive: true, force: true });
}

// ADR-020: fora da saúde, segmento sem layout próprio usa o perfil de serviços em geral, com a IA (nunca o modelo antigo)
{
  const fG = clone(ficha); fG.cliente.setor = 'geral';
  const dG = X.dadosPagina(fG, plano, plano.paginas[0], { logo: 'logo.png' }, {});
  const cG = E.escolherComposicao('servicos', segs.servicos, 'Loja Exemplo', null, null, null);
  const g = E.montar(dG, { modelo: tema, wa: waIco, base: dG.real.raiz + 'assets/', perfil: segs.servicos, segmento: 'servicos', composicao: cG, identidade: null, imagens: {}, marcas: null, pagina: plano.paginas[0], ficha: fG, validarReal: L.validarReal, ia: { url: IA_URL, pagina: 'servicos000001' } });
  const apres = ler(path.join(RAIZ, 'motor1-diagnostico', 'onboarding', 'apresentacao.js'));
  check(g.html && E.conferir(g.html, { ia: true }).erros.length === 0 && /<svg class="malha"/.test(g.html) && segs.servicos.gatilhos.length === 0
    && !/paciente|consulta/i.test(JSON.stringify(segs.servicos.rotulos) + segs.servicos.cta_modelo) && /setor === 'geral' \? 'servicos' : 'clinica-medica'/.test(apres),
    'perfil de serviços em geral: fora da saúde o onboarding sai no modelo elegante com a IA, sem palavra de saúde (ADR-020) ' + (g.erros || []).join(' | '));
}

// 14/12: o desenho do perfil de serviços usou a classe .pontos, que já era a lista de diferenciais, e a lista subiu por cima do título
{
  const temaCss = (/<style>([\s\S]*?)<\/style>/.exec(tema) || [])[1] || '';
  const regrasPontos = temaCss.match(/(^|[}\s,])\.pontos\{[^}]*\}/g) || [];
  check(!regrasPontos.some((r) => /position:absolute/.test(r)) && !/<svg class="pontos"/.test(E.motivoHtml('pontos', 'x')),
    'nenhum desenho do banner usa a classe da lista de diferenciais (.pontos): a lista fica no lugar dela');
}

console.log(`\n${total} checagens do robô 3 · ${falhas ? falhas + ' falha(s)' : 'regressão ok'}`);
process.exit(falhas ? 1 : 0);
