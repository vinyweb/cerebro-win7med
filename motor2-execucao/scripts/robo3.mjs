// Cérebro Win7 · Robô 3 (ADR-007): da transcrição da reunião à página no ar, a partir de uma PASTA LOCAL do cliente.
// Uso: node motor2-execucao/scripts/robo3.mjs <pasta-do-cliente> <etapa> [opções]
//   ler        inventário da pasta, texto da transcrição e o rascunho da ficha (ficha-rascunho.json)
//   ficha      valida ficha.json (citações conferidas na transcrição) e gera a ficha em PDF e o checklist do WhatsApp   · ponto de controle 1
//   entregas   valida plano.json e gera: landing page formatada, roteiros, Google Ads (PDF + CSV do Editor), páginas e cobertura
//              páginas no modelo elegante por segmento (ADR-010); --padrao volta ao modelo antigo (lp-modelo/modelo.html)
//              e também o PDF único dos roteiros (16:9, com o guia de gravação) e o plano do Google Meu Negócio (gmn.json, ADR-016)
//   publicar   --previa (modelo.win7.ai/previa/<token>/) · ponto de controle 2   |   --dominio <dominio.com.br>
//   googlex    [--simular]: sobe o rascunho da campanha padrão para o GoogleX com o site pendente e grava googlex.json (ADR-017)
//   equipe     [--simular] [--reenviar] [--sem-googlex]: confere o pacote, copia para o Mac Mini e grava avisos.json (ADR-016)
// A IA escreve ficha.json, plano.json e gmn.json na pasta do cliente (agente/AGENTE-EXECUCAO-WIN7MED.md); o robô valida e monta.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { carregarAtivos } from '../../motor1-diagnostico/scripts/gerar.mjs';
import { etapaGooglex, siteNoGooglex } from './googlex.mjs';

const M2 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = path.resolve(M2, '..');
const M1 = path.join(RAIZ, 'motor1-diagnostico');
const ler = (p) => fs.readFileSync(p, 'utf8');
const lerJson = (p) => JSON.parse(ler(p));
const gravar = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t, 'utf8'); };
/** Python de cada sistema: o ambiente isolado .venv do Cérebro quando existe (Mac Mini, ADR-018); senão "python" no Windows e "python3" no Mac e no Linux. W7_PYTHON troca. */
const VENV_PY = path.join(RAIZ, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
export const PY = process.env.W7_PYTHON || (fs.existsSync(VENV_PY) ? VENV_PY : process.platform === 'win32' ? 'python' : 'python3');
const barra = (d) => (d.endsWith('/') ? d : d + '/');
/** Configuração oficial do Cérebro no Mac Mini (ADR-018): equipe fixa, fotos e credenciais.env, fora do git. W7_CONFIG_DIR troca (testes). */
export const CONFIG_MAC = barra(process.env.W7_CONFIG_DIR || '/Users/Shared/cerebro-config/');
export const EQUIPE_MAC = CONFIG_MAC;
/** O robô roda DENTRO do Mac Mini (ADR-018): lê a configuração direto da pasta oficial e copia o pacote sem SSH. W7_LOCAL=1 liga, W7_LOCAL=0 desliga. */
export const NO_MAC = process.env.W7_LOCAL === '1' || (process.env.W7_LOCAL !== '0' && process.platform === 'darwin' && fs.existsSync(CONFIG_MAC + 'equipe-avisos.json'));
if (NO_MAC && !process.env.W7_CREDENCIAIS && fs.existsSync(CONFIG_MAC + 'credenciais.env')) process.env.W7_CREDENCIAIS = CONFIG_MAC + 'credenciais.env';
/** Onde o pacote da equipe fica e de onde a Alice envia (no Mac Mini). Trocáveis nos testes. */
const ENTREGAS_MAC = barra(process.env.W7_ENTREGAS_DIR || '/Users/Shared/cerebro-entregas/');
const AVISOS_MAC = barra(process.env.W7_AVISOS_DIR || '/private/tmp/cerebro-avisos/');

export async function carregar() {
  for (const f of ['motor/motor-diagnostico.js', 'onboarding/onboarding.js', 'lp-modelo/lp-modelo.js']) await import(pathToFileURL(path.join(M1, f)).href);
  await import(pathToFileURL(path.join(M2, 'motor', 'motor-execucao.js')).href);
  await import(pathToFileURL(path.join(M2, 'motor', 'lp-elegante.js')).href);
  await import(pathToFileURL(path.join(M2, 'motor', 'entregas-equipe.js')).href);
  return { M: globalThis.MotorDiagnostico, O: globalThis.OnboardingW7, L: globalThis.LpModeloW7, X: globalThis.ExecucaoW7, E: globalThis.LpEleganteW7, Q: globalThis.EquipeW7 };
}

const IGNORAR = /^(\.em-uso|assistente|ficha|ficha-rascunho|plano|integracoes|previa|identidade|composicao|gmn|googlex|avisos|avisos-enviados)\.json$/i;
const DOCUMENTO = /\.(pdf|docx|txt|md|html?)$/i;

/** Texto de PDF, DOCX, HTML, TXT ou MD (ler_transcricao.py; HTML e texto puro direto aqui). */
function textoDoArquivo(arq) {
  const ext = path.extname(arq).toLowerCase();
  if (ext === '.txt' || ext === '.md') return ler(arq);
  const r = spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'ler_transcricao.py'), arq], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('Não consegui ler ' + path.basename(arq) + ': ' + (r.stderr || '').split('\n').slice(-2).join(' '));
  return r.stdout;
}

/**
 * O que existe na pasta do cliente, pelo CONTEÚDO, em qualquer formato (pedido do Viny, 14/10):
 * JSON (dados), HTML do diagnóstico ou do mapeamento (dados embutidos pelos robôs 1 e 2), PDF, DOCX, TXT ou MD (texto).
 * Com dados, a ficha já sai preenchida; só com texto, a IA completa a ficha lendo entregas-win7/_contexto/.
 */
export function inventario(pasta, X, O) {
  const itens = [];
  for (const n of fs.readdirSync(pasta)) {
    const arq = path.join(pasta, n);
    if (!fs.statSync(arq).isFile() || IGNORAR.test(n) || /^[._]/.test(n)) continue;
    const ext = path.extname(n).toLowerCase();
    if (ext === '.json') {
      let j; try { j = lerJson(arq); } catch { continue; }
      const papel = X.classificarJson(j);
      if (papel === 'rascunho') {
        // rascunho exportado da apresentação: dá o diagnóstico e o mapeamento com as respostas
        const r = O.migrar(j.respostas, j.diagnostico);
        itens.push({ arq, formato: 'rascunho da apresentação (JSON)', papel: 'mapa', dados: O.montarMapa(j.diagnostico, r) });
        itens.push({ arq, formato: 'rascunho da apresentação (JSON)', papel: 'diagnostico', dados: j.diagnostico });
      } else if (papel) itens.push({ arq, formato: 'JSON', papel, dados: j });
      continue;
    }
    if (!DOCUMENTO.test(n)) continue;
    const bruto = /\.html?$/i.test(n) ? ler(arq) : '';
    const emb = bruto ? X.dadosEmbutidos(bruto) : null;
    if (emb) { itens.push({ arq, formato: 'HTML com os dados', papel: emb.tipo, dados: emb.dados }); continue; }
    let texto = '';
    try { texto = textoDoArquivo(arq); } catch (e) { console.log('⚠️  ' + e.message); continue; }
    if (!texto.trim()) continue;
    itens.push({ arq, formato: ext.slice(1).toUpperCase() + ' (texto)', papel: X.classificarTexto(texto, n), texto });
  }
  const melhor = (papel) => itens.filter((i) => i.papel === papel).sort((a, b) => (b.dados ? 1 : 0) - (a.dados ? 1 : 0))[0] || null;
  const diag = melhor('diagnostico'), mapa = melhor('mapa');
  const trans = melhor('transcricao') || itens.filter((i) => i.papel === 'texto').sort((a, b) => b.texto.length - a.texto.length)[0] || null;
  if (trans) trans.papel = 'transcricao';
  return {
    pasta, itens, diag, mapa, transcricaoItem: trans,
    transcricao: trans ? trans.arq : '', dados: { diag: (diag && diag.dados) || null, mapa: (mapa && mapa.dados) || null },
    ficha: path.join(pasta, 'ficha.json'), plano: path.join(pasta, 'plano.json'), integracoes: path.join(pasta, 'integracoes.json'), saida: path.join(pasta, 'entregas-win7'),
    gmn: path.join(pasta, 'gmn.json'), googlex: path.join(pasta, 'googlex.json')
  };
}

function pdfs(arquivos) {
  const r = spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'pdf.py'), ...arquivos], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('⚠️  PDF não gerado: ' + (r.stderr || '').split('\n').slice(-3).join(' ')); return; }
  r.stdout.trim().split('\n').forEach((l) => console.log('   📄 ' + l));
}
/** Nomes fixos das entregas que a etapa equipe confere e envia (ADR-016). */
export const ARQ = { roteiros: '03-roteiros-de-video.pdf', gmn: '05-google-meu-negocio.pdf', csv: '04-google-ads-editor.csv' };
export const GUIA = path.join(M2, 'ativos', 'guia-gravacao-win7med.pdf');
function anexarGuia(pdf) {
  if (!fs.existsSync(pdf)) return;
  if (!fs.existsSync(GUIA)) { console.log('⚠️  Guia de gravação não encontrado em motor2-execucao/ativos: o PDF dos roteiros sai sem ele.'); return; }
  const r = spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'juntar_pdf.py'), pdf, GUIA], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('⚠️  Guia não anexado: ' + (r.stderr || '').split('\n').slice(-3).join(' ')); return; }
  console.log('   📎 ' + r.stdout.trim() + ' (guia de gravação no fim)');
}
function opcoesDoc(setor) { return { setor, ativos: carregarAtivos(), css: ler(path.join(M2, 'motor', 'documentos.css')) }; }
function relatar(v, rotulo) {
  v.avisos.forEach((a) => console.log('⚠️  ' + a));
  v.erros.forEach((e) => console.log('❌ ' + e));
  if (v.erros.length) { console.log(`RESULTADO: ${rotulo} com ${v.erros.length} erro(s); corrija e rode de novo.`); process.exit(1); }
}

// ---------------------------------------------------------------- etapas
/** Se o mapeamento não está na pasta, procura em Downloads (a apresentação baixa lá) e traz o mais novo: JSON, HTML ou PDF. */
function trazerMapaDeDownloads(inv, X, O) {
  if (inv.mapa) return inv;
  const nome = ((inv.dados.diag || {}).cliente || {}).nome || '';
  const slug = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dl = path.join(os.homedir(), 'Downloads');
  if (!slug || !fs.existsSync(dl)) return inv;
  const chaveNome = (n) => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
  const achados = fs.readdirSync(dl).filter((n) => /\.(json|html?|pdf)$/i.test(n) && chaveNome(n).includes('mapa') && chaveNome(n).includes(slug))
    .map((n) => ({ n, t: fs.statSync(path.join(dl, n)).mtimeMs })).sort((a, b) => b.t - a.t);
  if (!achados.length) return inv;
  const destino = path.join(inv.pasta, achados[0].n.replace(/[^\w.\- ]+/g, '-'));
  fs.copyFileSync(path.join(dl, achados[0].n), destino);
  console.log('📥 mapeamento trazido de Downloads: ' + achados[0].n);
  return inventario(inv.pasta, X, O);
}

async function etapaLer(inv, X, O, L) {
  inv = trazerMapaDeDownloads(inv, X, O);
  console.log('📁 ' + inv.pasta);
  const linha = (rot, it, falta) => console.log((it ? '✅ ' : '❌ ') + rot + ': ' + (it ? path.basename(it.arq) + ' (' + it.formato + ')' : falta));
  linha('diagnóstico', inv.diag, 'não encontrei (vale JSON, HTML ou PDF do diagnóstico)');
  linha('mapeamento da reunião', inv.mapa, 'não encontrei (vale o JSON, o HTML ou o PDF do mapeamento)');
  linha('transcrição', inv.transcricaoItem, 'não encontrei (PDF, DOCX, TXT ou MD do Gemini)');
  if (!inv.transcricaoItem) console.log('   Peça ao Viny a transcrição da reunião (anexo ou caminho) e salve na pasta.');
  const outros = inv.itens.filter((x) => x.texto && x !== inv.transcricaoItem && x !== inv.diag && x !== inv.mapa);
  // textos para a IA ler: transcrição, diagnóstico e mapeamento sem dados, e qualquer outro documento
  fs.mkdirSync(path.join(inv.saida, '_contexto'), { recursive: true });
  if (inv.transcricaoItem) { gravar(path.join(inv.saida, '_transcricao.txt'), inv.transcricaoItem.texto); console.log(`   transcrição em texto: entregas-win7/_transcricao.txt (${inv.transcricaoItem.texto.split(/\s+/).length} palavras)`); }
  [inv.diag, inv.mapa].concat(outros).filter((x) => x && x.texto).forEach((x) => gravar(path.join(inv.saida, '_contexto', path.basename(x.arq) + '.txt'), x.texto));
  if (outros.length) console.log('📄 outros documentos lidos: ' + outros.map((x) => path.basename(x.arq)).join(', ') + ' (texto em entregas-win7/_contexto/)');
  if (!inv.diag && !inv.mapa) { console.log('❌ Preciso do diagnóstico ou do mapeamento da reunião, em qualquer formato.'); process.exit(1); }
  const rasc = X.rascunhoFicha(inv.dados.diag, inv.dados.mapa);
  // cores da página: do diagnóstico; sem elas, da logo da pasta
  if (!rasc.cores) {
    const logo = fs.readdirSync(inv.pasta).find((n) => /^logo\.(png|jpe?g|webp|svg)$/i.test(n));
    if (logo) { const { coresDaLogo } = await import('../../motor1-diagnostico/scripts/cliente.mjs'); const pl = L.paletaDaLogo(coresDaLogo(path.join(inv.pasta, logo))); if (pl) rasc.cores = Object.assign(pl, { origem: 'logo' }); }
  }
  gravar(path.join(inv.pasta, 'ficha-rascunho.json'), JSON.stringify(rasc, null, 2) + '\n');
  const soTexto = [inv.diag, inv.mapa].filter((x) => x && !x.dados).map((x) => x === inv.diag ? 'diagnóstico' : 'mapeamento');
  console.log(`✅ ficha-rascunho.json: ${rasc.paginas.length} página(s)` + (rasc.paginas.length ? ' (' + rasc.paginas.map((p) => p.servico).join(', ') + ')' : '') + '. Complete com a transcrição e salve como ficha.json.');
  if (soTexto.length) console.log('   ' + soTexto.join(' e ') + ' só em texto: confira páginas, verba, base do banner, domínio e dados do cliente lendo entregas-win7/_contexto/.');
}

async function etapaFicha(inv, X) {
  if (!fs.existsSync(inv.ficha)) { console.log('❌ Falta ficha.json na pasta (rode a etapa "ler" e complete o rascunho).'); process.exit(1); }
  if (!inv.transcricaoItem) { console.log('❌ Falta a transcrição da reunião na pasta: sem ela não dá para conferir as falas citadas.'); process.exit(1); }
  const f = lerJson(inv.ficha), t = inv.transcricaoItem.texto;
  const v = X.validarFicha(f, t);
  relatar(v, 'ficha');
  const mapa = inv.dados.mapa;
  const nomes = fs.readdirSync(inv.pasta).map((n) => n.toLowerCase());
  const itens = X.checklist(f, mapa, { logo_vetorial: nomes.some((n) => /^logo.*\.(svg|pdf|ai|eps)$/.test(n)), logos_convenios: fs.existsSync(path.join(inv.pasta, 'convenios')), video: nomes.some((n) => /^video.*\.(mp4|mov|m4v)$/.test(n)) });
  const msg = X.mensagemWhatsApp(f, itens);
  gravar(path.join(inv.saida, '01-checklist-whatsapp.txt'), msg.principal + (msg.confirmacoes ? '\n\n------\n\n' + msg.confirmacoes : '') + '\n');
  const html = path.join(inv.saida, '01-ficha-do-cliente.html');
  gravar(html, X.docFicha(f, itens, msg, opcoesDoc(f.cliente.setor)));
  pdfs([html]);
  console.log(`✅ ficha válida · ${v.a_confirmar.length} item(ns) a confirmar · ${itens.length} no checklist`);
  console.log('   ' + path.join(inv.saida, '01-ficha-do-cliente.pdf'));
  console.log('   ' + path.join(inv.saida, '01-checklist-whatsapp.txt') + ' (mensagem pronta para o grupo)');
  console.log('PONTO DE CONTROLE 1: confira a ficha antes de seguir para as entregas.');
}

/** Escolhe segmento e composição, prepara as mídias da IA e monta as páginas no modelo elegante (ADR-010). */
/** Assistente de IA das páginas (ADR-012/019): o mesmo do start, texto e voz pelo Gemini. Toda LP sai com ele. */
export const IA_URL = 'https://start.win7.ai/api/assistente';
/** Identificador fixo do assistente de cada página do cliente (guardado em assistente.json na pasta do cliente). */
export function registroAssistente(pasta) {
  const arq = path.join(pasta, 'assistente.json');
  const reg = fs.existsSync(arq) ? lerJson(arq) : {};
  if (!/^[a-z0-9]{16}$/.test(reg.base || '')) reg.base = Array.from(crypto.randomBytes(16), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  reg.paginas = reg.paginas || {};
  const id = (slug) => reg.base + (slug ? crypto.createHash('sha256').update(slug).digest('hex').slice(0, 6) : '');
  return { arq, reg, id };
}
export function paginasElegantes(inv, f, plano, X, L, E, midia, ig, assets, wa) {
  const perfis = lerJson(path.join(M2, 'elegante', 'segmentos.json')).perfis;
  const seg = E.escolherSegmento(f, plano, perfis);
  if (seg.erro) return { erros: [seg.erro], htmlPorSlug: {}, avisos: [] };
  const arqComp = path.join(inv.pasta, 'composicao.json');
  const guardada = fs.existsSync(arqComp) ? lerJson(arqComp) : null;
  const arqUlt = path.join(RAIZ, 'clientes', '_lp-elegante', 'ultimas.json');
  const ultimas = fs.existsSync(arqUlt) ? lerJson(arqUlt) : {};
  const comp = E.escolherComposicao(seg.chave, seg.perfil, f.cliente.nome, guardada, ultimas[seg.chave], plano.composicao);
  const r = spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'preparar_elegante.py'), inv.pasta, assets], { encoding: 'utf8' });
  if (r.status !== 0) return { erros: ['Mídias do modelo elegante não preparadas: ' + r.stderr], htmlPorSlug: {}, avisos: [] };
  const el = JSON.parse(r.stdout);
  const tema = ler(path.join(M2, 'elegante', 'tema.html'));
  const htmlPorSlug = {}, avisos = new Set(el.avisos), erros = [], decisoes = new Set();
  decisoes.add('segmento: ' + seg.perfil.nome + (seg.achados.length ? ' (' + seg.achados.slice(0, 6).join(', ') + ')' : ''));
  decisoes.add('composição ' + comp.origem + ': banner ' + comp.hero + ', depoimentos ' + comp.depoimentos + ', logos ' + comp.logos + ', localização ' + comp.local);
  decisoes.add('identidade: ' + (el.identidade ? 'lida da pasta (identidade.json' + (el.identidade.acabamento ? ', acabamento ' + el.identidade.acabamento : '') + ')' : 'só as cores da logo (sem identidade.json)'));
  decisoes.add('fotos do banco: ' + (Object.keys(el.imagens).join(', ') || 'nenhuma (só o motion graphic)'));
  if (el.marcas) decisoes.add('logos de marcas: ' + el.marcas.itens.map((m) => m.nome).join(', ') + (el.marcas.fora.length ? ' · fora: ' + el.marcas.fora.map((x) => x.nome).join(', ') : ''));
  const RA = registroAssistente(inv.pasta), iaPaginas = {};
  plano.paginas.forEach((p) => {
    const d = X.dadosPagina(f, plano, p, midia, ig);
    const idIa = RA.id(p.slug || '');
    const res = E.montar(d, { modelo: tema, wa, base: d.real.raiz + 'assets/', perfil: seg.perfil, segmento: seg.chave, composicao: comp, identidade: el.identidade, imagens: el.imagens,
      marcas: el.marcas, logo_escura: el.logo_escura, pagina: p, ficha: f, validarReal: L.validarReal, ia: { url: IA_URL, pagina: idIa } });
    iaPaginas[p.slug || ''] = { id: idIa, contexto: E.contextoAssistente(d, { modo: 'real', perfil: seg.perfil }) };
    res.avisos.forEach((a) => avisos.add(a));
    res.decisoes.forEach((x) => decisoes.add(x));
    if (!res.html) { res.erros.forEach((e) => erros.push(p.servico + ': ' + e)); return; }
    L.conferirReal(res.html, { saude: f.cliente.setor !== 'geral' }).erros.concat(E.conferir(res.html, { extras: (p.extras || []).length > 0, ia: true }).erros).forEach((e) => erros.push(p.servico + ': ' + e));
    htmlPorSlug[p.slug || ''] = res.html;
    gravar(path.join(inv.saida, 'site', p.slug ? p.slug : '', 'index.html'), res.html);
  });
  // fotos e logos preparados e não usados não sobem
  const usados = Object.values(htmlPorSlug).join('\n');
  for (const n of fs.readdirSync(assets)) if (/^(foto|marca)-/.test(n) && !usados.includes('assets/' + n)) fs.rmSync(path.join(assets, n));
  if (!erros.length) {
    RA.reg.paginas = iaPaginas; RA.reg.cliente = texto(f.cliente.nome); RA.reg.atualizado_em = new Date().toISOString();
    gravar(RA.arq, JSON.stringify(RA.reg, null, 2) + '\n');
    decisoes.add('assistente de IA com texto e voz em todas as páginas (' + Object.keys(iaPaginas).length + ', ADR-019)');
    if (!guardada || guardada.segmento !== comp.segmento) gravar(arqComp, JSON.stringify({ segmento: comp.segmento, hero: comp.hero, depoimentos: comp.depoimentos, logos: comp.logos, local: comp.local, escolhida_em: new Date().toISOString() }, null, 2) + '\n');
    // o exemplo fictício do repositório não entra no rodízio dos clientes reais
    if (!path.resolve(inv.pasta).startsWith(path.join(M2, 'exemplos'))) {
      ultimas[comp.segmento] = { hero: comp.hero, depoimentos: comp.depoimentos, logos: comp.logos, local: comp.local };
      gravar(arqUlt, JSON.stringify(ultimas, null, 2) + '\n');
    }
  }
  return { htmlPorSlug, avisos: [...avisos], erros, decisoes: [...decisoes], segmento: seg.chave, composicao: comp };
}

/** Monta as páginas reais (uma por serviço), a política e os arquivos do servidor em entregas-win7/site/. */
export function montarSite(inv, f, plano, X, L, E, opcoes = {}) {
  const site = path.join(inv.saida, 'site'), assets = path.join(site, 'assets');
  fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(assets, { recursive: true });
  const r = spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'preparar_midia.py'), inv.pasta, assets], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('Mídias não preparadas: ' + r.stderr);
  const midia = JSON.parse(r.stdout);
  midia.avisos.forEach((a) => console.log('⚠️  ' + a));
  fs.copyFileSync(path.join(M1, 'lp-modelo', 'base', 'win7-etiqueta.webp'), path.join(assets, 'win7-etiqueta.webp'));
  const ig = fs.existsSync(inv.integracoes) ? lerJson(inv.integracoes) : {};
  if (ig.data_cliente && ig.data_form) fs.copyFileSync(path.join(RAIZ, 'servidor', 'win7-form.js'), path.join(assets, 'win7-form.js'));
  const wa = ler(path.join(M1, 'lp-modelo', 'icone-whatsapp.txt')).trim();
  let htmlPorSlug = {}, avisos = new Set(), erros = [], decisoes = [];
  if (!opcoes.padrao && E) {
    const el = paginasElegantes(inv, f, plano, X, L, E, midia, ig, assets, wa);
    htmlPorSlug = el.htmlPorSlug; el.avisos.forEach((a) => avisos.add(a)); erros = el.erros; decisoes = el.decisoes || [];
  } else {
  const modelo = ler(path.join(M1, 'lp-modelo', 'modelo.html'));
  plano.paginas.forEach((p) => {
    const d = X.dadosPagina(f, plano, p, midia, ig);
    const res = L.montar(d.v, { modelo, wa, modo: 'real', base: d.real.raiz + 'assets/', real: d.real });
    res.avisos.forEach((a) => avisos.add(a));
    if (!res.html) { res.erros.forEach((e) => erros.push(p.servico + ': ' + e)); return; }
    const conf = L.conferirReal(res.html, { saude: f.cliente.setor !== 'geral' });
    conf.erros.forEach((e) => erros.push(p.servico + ': ' + e));
    htmlPorSlug[p.slug || ''] = res.html;
    gravar(path.join(site, p.slug ? p.slug : '', 'index.html'), res.html);
  });
  }
  gravar(path.join(site, 'politica-de-privacidade', 'index.html'), X.politicaHtml(f, { logo: midia.logo, integracoes: ig, raiz: '../' }));
  gravar(path.join(site, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  gravar(path.join(site, '.htaccess'), [
    '# Robô 3 (ADR-007): página só para tráfego pago. Fora do Google orgânico, sem bloquear o AdsBot.',
    'Options -Indexes',
    '<IfModule mod_headers.c>', '  Header set X-Robots-Tag "noindex, nofollow"',
    '  <FilesMatch "\\.(html|xml|txt)$">', '    Header set Cache-Control "no-cache, must-revalidate"', '  </FilesMatch>',
    '  <FilesMatch "\\.(webp|svg|png|jpg|mp4)$">', '    Header set Cache-Control "public, max-age=2592000"', '  </FilesMatch>', '</IfModule>',
    '<IfModule mod_deflate.c>', '  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml', '</IfModule>', ''
  ].join('\n'));
  return { site, htmlPorSlug, avisos: [...avisos], erros, midia, integracoes: ig, decisoes };
}

/** Sobras de rodadas anteriores (o roteiro A4 por página, a página que saiu do plano) nunca vão no pacote: a etapa entregas gera tudo de novo. A ficha (01) e a prévia ficam. */
export const SOBRAS = /^(02-landing-page-|03-roteiro|04-|05-).*\.(pdf|html|csv|json)$/i;
export function limparSobras(saida) {
  if (!fs.existsSync(saida)) return [];
  const fora = fs.readdirSync(saida).filter((n) => SOBRAS.test(n));
  fora.forEach((n) => fs.rmSync(path.join(saida, n), { force: true }));
  return fora;
}

async function etapaEntregas(inv, X, L, O, E, args = []) {
  for (const [p, n] of [[inv.ficha, 'ficha.json'], [inv.plano, 'plano.json']]) if (!fs.existsSync(p)) { console.log('❌ Falta ' + n + ' na pasta do cliente.'); process.exit(1); }
  const f = lerJson(inv.ficha), plano = lerJson(inv.plano);
  const vf = X.validarFicha(f, inv.transcricaoItem ? inv.transcricaoItem.texto : '');
  if (vf.erros.length) { relatar(vf, 'ficha'); }
  const vp = X.validarPlano(plano, f);
  relatar(vp, 'plano');
  // plano do Google Meu Negócio (ADR-016): validado antes de montar qualquer coisa
  const Q = globalThis.EquipeW7;
  const gmn = fs.existsSync(inv.gmn) ? lerJson(inv.gmn) : null;
  if (gmn) relatar(Q.validarGmn(gmn, f, plano), 'gmn.json');
  else console.log('⚠️  Falta gmn.json na pasta: o plano do Google Meu Negócio não sai, e a etapa equipe exige (seção 7b do agente).');
  const op = opcoesDoc(f.cliente.setor);
  // páginas reais (a cobertura das palavras-chave é medida nelas)
  const s = montarSite(inv, f, plano, X, L, E, { padrao: args.includes('--padrao') });
  s.decisoes.forEach((x) => console.log('🧠 ' + x));
  s.avisos.forEach((a) => console.log('⚠️  página: ' + a));
  if (s.erros.length) { s.erros.forEach((e) => console.log('❌ página: ' + e)); process.exit(1); }
  const cob = X.cobertura(plano, s.htmlPorSlug);
  const semCob = cob.reduce((a, p) => a.concat(p.itens.filter((x) => x.status === 'nao_coberta').map((x) => p.servico + ': "' + x.palavra + '" (falta ' + x.falta.join(', ') + ')')), []);
  // documentos (as sobras da rodada anterior saem antes)
  limparSobras(inv.saida);
  const arquivos = [];
  plano.paginas.forEach((p, i) => {
    const nome = String(i + 1).padStart(2, '0') + '-' + (p.slug || 'principal');
    const a = path.join(inv.saida, '02-landing-page-' + nome + '.html'); gravar(a, X.docCopy(f, p, Object.assign({}, op, { parceiros: plano.parceiros || null, como_chegar: plano.como_chegar }))); arquivos.push(a);
  });
  // todos os roteiros num PDF só, em 16:9 e por cenas, com o guia de gravação no fim (ADR-016; substitui o roteiro A4 por página)
  const rot = path.join(inv.saida, ARQ.roteiros.replace(/\.pdf$/, '.html'));
  gravar(rot, Q.docRoteiros(f, plano, Object.assign({}, op, { css: ler(path.join(M2, 'motor', 'roteiros.css')) }))); arquivos.push(rot);
  const camp = X.campanhas(plano, f);
  gravar(path.join(inv.saida, '04-campanhas.json'), JSON.stringify(camp, null, 2) + '\n');
  gravar(path.join(inv.saida, ARQ.csv), X.csvEditor(camp));
  const ads = path.join(inv.saida, '04-google-ads.html'); gravar(ads, X.docAds(f, camp, cob, op, plano)); arquivos.push(ads);
  if (gmn) { const h = path.join(inv.saida, ARQ.gmn.replace(/\.pdf$/, '.html')); gravar(h, Q.docGmn(f, plano, inv.dados.diag || {}, gmn, op)); arquivos.push(h); }
  pdfs(arquivos);
  anexarGuia(path.join(inv.saida, ARQ.roteiros));
  cob.forEach((p) => console.log(`🔎 cobertura · ${p.servico}: ${p.cobertas} de ${p.total} cobertas` + (p.nao_cobertas ? `, ${p.nao_cobertas} sem cobertura` : '')));
  semCob.forEach((x) => console.log('❌ cobertura: ' + x));
  console.log(`✅ ${plano.paginas.length} página(s) em entregas-win7/site · campanhas: padrão ${camp.campanhas[0].grupos.length} grupos, SKAG ${camp.campanhas[1].grupos.length} grupos`);
  console.log('   ' + inv.saida);
  if (semCob.length) { console.log('RESULTADO: palavra-chave sem o núcleo na página. Ajuste a copy (subtítulo ou pontos) ou tire a palavra do plano.'); process.exit(1); }
  console.log('Próximo: publicar --previa e aprovar internamente (ponto de controle 2).');
}

/** Publica as páginas: prévia interna (previa.win7.ai) ou o domínio do cliente. Confere antes de subir. */
async function etapaPublicar(inv, L, args, E) {
  const site = path.join(inv.saida, 'site');
  if (!fs.existsSync(path.join(site, 'index.html'))) { console.log('❌ Rode a etapa entregas antes: não há página montada.'); process.exit(1); }
  const f = lerJson(inv.ficha), saude = f.cliente.setor !== 'geral';
  const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : ''; };
  const dominio = val('--dominio'), previa = args.includes('--previa');
  if (!dominio && !previa) { console.log('Use --previa (revisão interna) ou --dominio <dominio.com.br>.'); process.exit(2); }
  const paginas = [];
  (function varrer(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) { if (n !== 'assets' && n !== 'politica-de-privacidade') varrer(p); } else if (n === 'index.html') paginas.push(p); } })(site);
  const erros = [];
  paginas.forEach((p) => L.conferirReal(ler(p), { saude, publicar: !!dominio }).erros.forEach((e) => erros.push(path.relative(site, p) + ': ' + e)));
  // ADR-019: toda LP sai com o assistente de IA (texto e voz); página sem ele não sobe
  const RA = registroAssistente(inv.pasta);
  paginas.forEach((p) => {
    const html = ler(p);
    if (E && E.conferir(html, { ia: true, extras: true }).erros.some((e) => e.includes('ADR-019'))) erros.push(path.relative(site, p) + ': sem o assistente de IA com texto e voz. Remonte com a etapa entregas (modelo elegante), nunca com --padrao.');
    else { const m = /"ia":\{"url":"[^"]+","pagina":"([a-z0-9]{6,40})"/.exec(html); if (!m || !Object.values(RA.reg.paginas).some((x) => x.id === m[1])) erros.push(path.relative(site, p) + ': assistente sem registro em assistente.json. Rode a etapa entregas de novo.'); }
  });
  if (erros.length) { erros.forEach((e) => console.log('❌ ' + e)); console.log('RESULTADO: publicação recusada.'); process.exit(1); }
  const py = (extra) => spawnSync(PY, ['-X', 'utf8', path.join(M2, 'scripts', 'publicar_pagina.py'), site, '--assistente', RA.arq, ...extra], { stdio: 'inherit' });
  if (previa) {
    const arq = path.join(inv.saida, 'previa.json');
    const reg = fs.existsSync(arq) ? lerJson(arq) : { token: Array.from(crypto.randomBytes(12), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('') };
    const r = py(['--previa', reg.token]);
    if (r.status !== 0) { console.log('❌ prévia não publicada.'); process.exit(1); }
    reg.url = 'https://previa.win7.ai/' + reg.token + '/'; reg.publicado_em = new Date().toISOString();
    gravar(arq, JSON.stringify(reg, null, 2) + '\n');
    console.log('🔗 ' + reg.url);
    console.log('PONTO DE CONTROLE 2: aprovação interna da prévia antes do domínio.');
    return;
  }
  const esc_ = texto(f.dominio && f.dominio.escolhido);
  if (esc_ && esc_ !== dominio) console.log('⚠️  O domínio escolhido na reunião foi ' + esc_ + '; publicando em ' + dominio + '.');
  const r = py(['--dominio', dominio].concat(args.includes('--simular') ? ['--simular'] : []));
  if (r.status !== 0) process.exit(1);
  // site no ar: o rascunho do GoogleX com o site pendente recebe o link (ADR-017); falha só avisa
  await siteNoGooglex(inv, dominio, { simular: args.includes('--simular') });
}
function texto(x) { return x === undefined || x === null ? '' : String(x).trim(); }

// ---------------------------------------------------------------- pacote da equipe (ADR-016)
/** Números da equipe: só na configuração local (.segredos, fora do git). W7_EQUIPE_AVISOS troca o arquivo (testes usam o exemplo).
 *  Sem a local, busca a cópia oficial do Mac Mini (EQUIPE_MAC) e grava em .segredos. A equipe é fixa: nunca se pergunta quem recebe. */
export function configEquipe() {
  const arq = process.env.W7_EQUIPE_AVISOS || (NO_MAC ? CONFIG_MAC + 'equipe-avisos.json' : path.join(RAIZ, '.segredos', 'equipe-avisos.json'));
  if (!fs.existsSync(arq) && !process.env.W7_EQUIPE_AVISOS && !NO_MAC) {
    const host = process.env.W7_MACMINI_HOST || 'macmini';
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    const r = spawnSync('scp', ['-q', '-r', host + ':' + EQUIPE_MAC + 'equipe-avisos.json', host + ':' + EQUIPE_MAC + 'equipe', path.dirname(arq) + '/'], { encoding: 'utf8', timeout: 120000 });
    if (r.status === 0 && fs.existsSync(arq)) console.log('ℹ️  Equipe fixa copiada do Mac Mini (' + EQUIPE_MAC + ') para ' + path.dirname(arq) + '.');
  }
  if (!fs.existsSync(arq)) return { erro: 'Falta a configuração da equipe (' + arq + ') e a cópia oficial do Mac Mini (' + EQUIPE_MAC + ') não veio. A equipe é fixa: não pergunte a ninguém quem recebe; avise o Viny. Modelo em docs/equipe-avisos.exemplo.json.' };
  try { return { config: lerJson(arq), arquivo: arq }; } catch (e) { return { erro: 'Configuração da equipe ilegível: ' + e.message }; }
}

/** Tudo o que precisa existir antes de avisar a equipe. Devolve os erros e o que os avisos usam. */
export function conferirPacote(inv, args = []) {
  const erros = [], semGooglex = args.includes('--sem-googlex');
  const naSaida = (n) => path.join(inv.saida, n);
  if (!fs.existsSync(naSaida(path.join('site', 'index.html')))) erros.push('Página não montada: rode a etapa entregas.');
  let previa = '';
  try { previa = texto(lerJson(naSaida('previa.json')).url); } catch { /* sem prévia */ }
  if (!/^https:\/\//.test(previa)) erros.push('Prévia não publicada: rode publicar --previa (o link vai na mensagem da campanha).');
  if (!fs.existsSync(naSaida(ARQ.roteiros))) erros.push('Falta o PDF dos roteiros (' + ARQ.roteiros + '): rode a etapa entregas.');
  if (!fs.existsSync(naSaida(ARQ.gmn))) erros.push('Falta o plano do Google Meu Negócio (' + ARQ.gmn + '): escreva o gmn.json e rode a etapa entregas.');
  let googlex = null, aguardandoCliente = false;
  const semCsv = () => { if (!fs.existsSync(naSaida(ARQ.csv))) erros.push('Falta o CSV do Google Ads Editor (' + ARQ.csv + '): rode a etapa entregas.'); };
  if (semGooglex) semCsv();
  else if (!fs.existsSync(inv.googlex)) {
    erros.push('Falta googlex.json: rode a etapa googlex (robo3.mjs <pasta> googlex), que sobe o rascunho da campanha padrão para o GoogleX com o site pendente. Cliente fora do GoogleX: use --sem-googlex.');
  } else {
    let g = {};
    try { g = lerJson(inv.googlex) || {}; } catch { g = {}; }
    // cliente ainda não cadastrado no GoogleX (ADR-017): a campanha vai como CSV, com alerta
    if (g.status === 'aguardando_cliente' && !g.rascunho_id) { aguardandoCliente = true; semCsv(); }
    else if (!(Number.isInteger(g.cliente_id) && g.cliente_id > 0 && Number.isInteger(g.rascunho_id) && g.rascunho_id > 0 && /^https:\/\/googlex\.win7\.ai\/\S*$/.test(texto(g.url)) && (g.site_pendente === undefined || typeof g.site_pendente === 'boolean')))
      erros.push('googlex.json fora do formato: { "cliente_id": 85, "rascunho_id": 31, "url": "https://googlex.win7.ai/...", "site_pendente": true } (rode a etapa googlex; o rascunho vive no GoogleX, na HostGator).');
    else googlex = g;
  }
  const enviados = [naSaida('avisos-enviados.json'), path.join(inv.pasta, 'avisos-enviados.json')].find((p) => fs.existsSync(p));
  if (enviados && !args.includes('--reenviar')) erros.push('Os avisos deste cliente já foram enviados (' + path.basename(enviados) + '). Para mandar de novo, use --reenviar.');
  return { erros, previa, googlex: semGooglex ? null : googlex, semGooglex, aguardandoCliente };
}

/** Quem faz o quê (ADR-016): a campanha nunca passa pelo Mac Mini. */
export const PAPEIS = 'Campanha = GoogleX na HostGator (googlex.win7.ai, rascunho pela etapa googlex do robô 3); Mac Mini = só a cópia do pacote e os avisos da Alice no WhatsApp.';
/** Fotos da equipe pedidas pelos avisos (`foto-<papel>`): caminho na configuração, relativo à pasta dela; só a própria pessoa recebe. */
export function fotosDaEquipe(cfg, avisos) {
  const erros = [], copias = [], pastaCfg = path.dirname(cfg.arquivo || '.'), pessoas = (cfg.config || {}).pessoas || {};
  const porPapel = { campanha: pessoas.campanha, gmn: pessoas.gmn };
  (Array.isArray(pessoas.projeto) ? pessoas.projeto : []).forEach((x, i) => { porPapel['projeto-' + (i + 1)] = x; });
  for (const a of avisos.filter((x) => /^foto-/.test(x.id))) {
    const quem = porPapel[a.id.slice(5)] || {}, local = path.resolve(pastaCfg, String(quem.foto || ''));
    if (!quem.foto || !fs.existsSync(local) || !fs.statSync(local).isFile()) erros.push('Foto de ' + a.para.nome + ' não encontrada (' + (quem.foto || 'sem caminho') + ', a partir de ' + pastaCfg + ').');
    else if (fs.statSync(local).size > 16 * 1024 * 1024) erros.push('Foto de ' + a.para.nome + ' acima de 16 MB.');
    else copias.push([local, a.caminho]);
  }
  return { erros, copias };
}

function scpPara(host, arquivos, destino) {
  const r = spawnSync('scp', ['-q', ...arquivos, host + ':' + destino], { encoding: 'utf8', timeout: 180000 });
  if (r.status !== 0) throw new Error('scp para ' + destino + ' falhou: ' + (r.stderr || r.error || '').toString().split('\n').slice(-2).join(' '));
}

/** Confere o pacote, copia para o Mac Mini e grava avisos.json; quem envia é o agente, pelo conector do Mac Mini (origem alice). */
async function etapaEquipe(inv, X, Q, args) {
  const simular = args.includes('--simular');
  if (!fs.existsSync(inv.ficha) || !fs.existsSync(inv.plano)) { console.log('❌ Falta ficha.json ou plano.json na pasta do cliente.'); process.exit(1); }
  const f = lerJson(inv.ficha), plano = lerJson(inv.plano);
  const pac = conferirPacote(inv, args);
  if (pac.erros.length) { pac.erros.forEach((e) => console.log('❌ ' + e)); console.log('RESULTADO: pacote da equipe incompleto; nada foi copiado nem avisado.'); process.exit(1); }
  const cfg = configEquipe();
  if (cfg.erro) { console.log('❌ ' + cfg.erro); process.exit(1); }
  const slug = (texto(f.cliente.slug) || globalThis.MotorDiagnostico.slug(f.cliente.nome)).replace(/[^a-z0-9-]/g, '');
  if (!slug) { console.log('❌ Cliente sem slug.'); process.exit(1); }
  const pastaMac = ENTREGAS_MAC + slug + '/', pastaEnvio = AVISOS_MAC + slug + '/';
  const camp = X.campanhas(plano, f);
  const r = Q.montarAvisos({ ficha: f, equipe: cfg.config, previa: pac.previa, googlex: pac.googlex, aguardando_cliente: pac.aguardandoCliente, verba: camp.orcamento, pastaMac, pastaEnvio });
  if (r.erros.length) { r.erros.forEach((e) => console.log('❌ ' + e)); process.exit(1); }
  (r.alertas || []).forEach((e) => console.log('⚠️  ' + e));
  const pacote = fs.readdirSync(inv.saida).filter((n) => /\.(pdf|csv)$/i.test(n) || n === '04-campanhas.json').map((n) => path.join(inv.saida, n));
  const envio = [path.join(inv.saida, ARQ.gmn)].concat(pac.googlex ? [] : [path.join(inv.saida, ARQ.csv)]);
  // fotos da equipe (ficam em .segredos, ao lado da configuração): cada uma vai renomeada para o caminho que o aviso usa
  const fotos = fotosDaEquipe(cfg, r.avisos.avisos);
  if (fotos.erros.length) { fotos.erros.forEach((e) => console.log('❌ ' + e)); process.exit(1); }
  const leiame = ['Entregas do Cérebro Win7 · robô 3', 'Cliente: ' + r.avisos.cliente, 'Gerado em: ' + new Date().toLocaleString('pt-BR'), 'Prévia da página: ' + pac.previa,
    'Campanha: ' + (pac.googlex ? 'rascunho no GoogleX, ' + pac.googlex.url + (pac.googlex.site_pendente ? ' (site pendente: a publicação fica travada até o link do site entrar)' : '') : 'CSV do Google Ads Editor neste pacote (cliente ainda fora do GoogleX)'), '', 'Arquivos:'].concat(pacote.map((p) => '- ' + path.basename(p))).join('\n') + '\n';
  console.log('📦 pacote: ' + pacote.length + ' arquivo(s) para ' + pastaMac);
  console.log('📤 para enviar: ' + envio.map((p) => path.basename(p)).join(', ') + ' em ' + pastaEnvio);
  r.avisos.avisos.forEach((a) => console.log('💬 ' + a.id + ' → ' + a.para.nome + ' (' + a.tipo + '): ' + ((a.mensagem || a.legenda || '').replace(/\n/g, ' | ') || path.basename(a.caminho))));
  console.log('ℹ️  ' + PAPEIS);
  if (simular) { console.log('SIMULAÇÃO: nada copiado e nada gravado.'); return; }
  const host = process.env.W7_MACMINI_HOST || 'macmini';
  const lm = path.join(inv.saida, 'LEIA-ME-equipe.txt'); gravar(lm, leiame);
  try {
    if (NO_MAC) {
      // dentro do Mac Mini (ADR-018): cópia direta, sem SSH
      for (const d of [pastaMac, pastaEnvio]) { fs.mkdirSync(d, { recursive: true }); fs.chmodSync(d, 0o755); }
      pacote.concat([lm]).forEach((a) => fs.copyFileSync(a, path.join(pastaMac, path.basename(a))));
      envio.forEach((a) => fs.copyFileSync(a, path.join(pastaEnvio, path.basename(a))));
      fotos.copias.forEach(([local, destino]) => fs.copyFileSync(local, destino.endsWith('/') ? path.join(destino, path.basename(local)) : destino));
    } else {
    const mk = spawnSync('ssh', [host, "mkdir -p '" + pastaMac + "' '" + pastaEnvio + "' && chmod 755 '" + pastaMac + "' '" + pastaEnvio + "'"], { encoding: 'utf8', timeout: 120000 });
    if (mk.status !== 0) throw new Error('não criei as pastas no Mac Mini: ' + (mk.stderr || mk.error || '').toString().split('\n').slice(-2).join(' '));
    scpPara(host, pacote.concat([lm]), pastaMac);
    scpPara(host, envio, pastaEnvio);
    fotos.copias.forEach(([local, remoto]) => scpPara(host, [local], remoto));
    }
  } catch (e) { console.log('❌ ' + e.message); console.log('RESULTADO: pacote não chegou ao Mac Mini; avisos.json não foi gravado.'); process.exit(1); }
  gravar(path.join(inv.saida, 'avisos.json'), JSON.stringify(r.avisos, null, 2) + '\n');
  console.log('✅ pacote no Mac Mini (' + pastaMac + ') e ' + r.avisos.avisos.length + ' aviso(s) em ' + path.join(inv.saida, 'avisos.json'));
  console.log('   ' + PAPEIS);
  console.log('PRÓXIMO (agente): envie cada item de avisos.json com o conector Mac Mini Win7, origem ' + r.avisos.numero_de_origem + ': tipo "texto" com enviar_whatsapp (destino = para.numero, mensagem), tipo "arquivo" com enviar_arquivo_whatsapp (destino = para.numero, caminho, legenda).');
  console.log('   Depois grave entregas-win7/avisos-enviados.json com { "enviado_em", "itens": [{ "id", "ok", "retorno" }] }. Sem ele, a etapa pode ser repetida; com ele, só com --reenviar.');
}

/** A ativação traz "clientes/<slug>"; se a pasta salva pelo robô 1 tiver outro nome, acha pelo registro dos modelos ou pelo nome no diagnóstico. */
function acharPastaDoCliente(pedida) {
  const slug = path.basename(pedida).toLowerCase();
  try { const reg = lerJson(path.join(RAIZ, 'clientes', '_lp-modelos', 'registro.json'))[slug]; if (reg && reg.pasta && fs.existsSync(path.join(RAIZ, reg.pasta))) return path.join(RAIZ, reg.pasta); } catch { /* sem registro */ }
  const base = path.join(RAIZ, 'clientes');
  if (!fs.existsSync(base)) return '';
  for (const d of fs.readdirSync(base)) {
    const arq = path.join(base, d, 'diagnostico.json');
    if (!fs.existsSync(arq)) continue;
    try { const nome = (lerJson(arq).cliente || {}).nome || ''; if (nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === slug) return path.join(base, d); } catch { /* ignora */ }
  }
  return '';
}

/** Etapa `conexao` (14/12, pedido do Viny): primeira coisa do robô 3 em qualquer máquina. Confere o Mac Mini pelo SSH e traz a configuração
 *  oficial (equipe fixa, fotos e credenciais.env) para .segredos. Nada de segredo é impresso: só nomes da equipe e quais chaves existem. */
export function etapaConexao(opcoes = {}) {
  if (NO_MAC) return conexaoNoMac();
  const host = process.env.W7_MACMINI_HOST || 'macmini', seg = path.join(RAIZ, '.segredos');
  const ssh = (cmd) => spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=25', host, cmd], { encoding: 'utf8', timeout: 90000 });
  console.log('🔌 Conferindo o Mac Mini (' + host + ')...');
  const r = ssh('echo conectado; ls ' + EQUIPE_MAC);
  if (r.status !== 0 || !/conectado/.test(r.stdout || '')) {
    const chave = ['id_ed25519.pub', 'id_rsa.pub'].map((n) => path.join(os.homedir(), '.ssh', n)).find((f) => fs.existsSync(f));
    const cf = spawnSync('cloudflared', ['--version'], { encoding: 'utf8' }).status === 0;
    console.log('❌ Mac Mini sem conexão nesta máquina: ' + ((r.stderr || r.error || '').toString().trim().split('\n').slice(-1)[0] || 'sem resposta'));
    console.log('   Configuração de uma vez só (avise o Viny; o agente não instala acesso por conta própria):');
    console.log('   1. cloudflared ' + (cf ? 'instalado ✅' : 'NÃO instalado: instale o cloudflared'));
    console.log('   2. ~/.ssh/config com o Host "' + host + '" igual ao da máquina do Viny (User, HostName e ProxyCommand do cloudflared)');
    console.log('   3. ' + (chave ? 'chave pública desta máquina: ' + chave + ' (o Viny autoriza no Mac Mini)' : 'sem chave SSH: rode ssh-keygen -t ed25519 e mande a .pub ao Viny'));
    console.log('RESULTADO: robô 3 sem o Mac Mini; não siga para a etapa equipe nem para o domínio até a conexão voltar.');
    return 1;
  }
  const faltam = ['equipe-avisos.json', 'credenciais.env', 'equipe'].filter((n) => !new RegExp('^' + n + '$', 'm').test(r.stdout));
  if (faltam.length) { console.log('❌ Mac Mini conectado, mas falta na configuração oficial (' + EQUIPE_MAC + '): ' + faltam.join(', ') + '. Avise o Viny.'); return 1; }
  if (opcoes.simular) { console.log('✅ Mac Mini conectado; --simular: nada copiado.'); return 0; }
  fs.mkdirSync(seg, { recursive: true });
  const c = spawnSync('scp', ['-q', '-r', host + ':' + EQUIPE_MAC + 'equipe-avisos.json', host + ':' + EQUIPE_MAC + 'credenciais.env', host + ':' + EQUIPE_MAC + 'equipe', seg + '/'], { encoding: 'utf8', timeout: 180000 });
  if (c.status !== 0) { console.log('❌ Mac Mini conectado, mas a cópia falhou: ' + (c.stderr || '').trim().split('\n').slice(-1)[0]); return 1; }
  console.log('✅ Mac Mini conectado. Configuração oficial copiada para .segredos (fora do git):');
  resumoConfig(seg);
  console.log('RESULTADO: robô 3 pronto nesta máquina. A equipe é fixa: ninguém é perguntado sobre quem recebe.');
  return 0;
}

/** Mostra a equipe fixa e quais chaves existem (nunca o valor). */
function resumoConfig(dir) {
  const cfg = lerJson(path.join(dir, 'equipe-avisos.json')), ps = cfg.pessoas || {};
  const nomes = (x) => (Array.isArray(x) ? x : x ? [x] : []).map((y) => y.nome).join(' e ') || 'ninguém';
  const chaves = new Set(fs.readFileSync(path.join(dir, 'credenciais.env'), 'utf8').split(/\r?\n/).map((l) => (l.match(/^\s*([A-Z_]+)\s*=\s*\S/) || [])[1]).filter(Boolean));
  const tem = (...k) => (k.every((x) => chaves.has(x)) ? '✅' : '❌ falta');
  console.log('   Equipe fixa: campanha ' + nomes(ps.campanha) + ' · Google Meu Negócio e VoIP ' + nomes(ps.gmn) + ' · aviso de projeto ' + nomes(ps.projeto) + ' · resumo ' + nomes(ps.resumo));
  console.log('   GoogleX ' + tem('GOOGLEX_API', 'GOOGLEX_CHAVE') + ' · cPanel ' + tem('CPANEL_HOST', 'CPANEL_USER', 'CPANEL_TOKEN') + ' · Cloudflare ' + tem('CLOUDFLARE_TOKEN'));
}

/** Programas que as etapas usam: Python com PyMuPDF, Pillow, fontTools e Playwright (Chromium). Devolve o que falta. */
export function faltasAmbiente() {
  const r = spawnSync(PY, ['-X', 'utf8', '-c', 'import importlib.util as u;print(",".join(m for m in ("fitz","PIL","fontTools","playwright") if not u.find_spec(m)))'], { encoding: 'utf8', timeout: 60000 });
  if (r.status !== 0) return ['python (' + PY + ')'];
  return (r.stdout || '').trim().split(',').filter(Boolean);
}

/** Etapa conexao dentro do próprio Mac Mini (ADR-018): sem SSH; confere a configuração oficial e os programas. */
function conexaoNoMac() {
  const faltam = ['equipe-avisos.json', 'credenciais.env'].filter((n) => { try { fs.accessSync(CONFIG_MAC + n, fs.constants.R_OK); return false; } catch { return true; } });
  if (faltam.length) { console.log('❌ Rodando no Mac Mini, mas sem leitura da configuração oficial (' + CONFIG_MAC + '): ' + faltam.join(', ') + '. Avise o Viny.'); return 1; }
  console.log('✅ Rodando no Mac Mini (' + os.userInfo().username + '): configuração oficial lida direto de ' + CONFIG_MAC + ', sem SSH e sem cópia.');
  resumoConfig(CONFIG_MAC);
  const fa = faltasAmbiente();
  if (fa.length) { console.log('❌ Faltam programas para os PDFs e as páginas: ' + fa.join(', ') + '. Avise o Viny (instalação no Mac Mini pede confirmação).'); return 1; }
  console.log('   Programas: Python, PyMuPDF, Pillow, fontTools e Playwright ✅');
  console.log('RESULTADO: robô 3 pronto no Mac Mini. A equipe é fixa: ninguém é perguntado sobre quem recebe.');
  return 0;
}

/** Trava por cliente (ADR-018): duas etapas ao mesmo tempo na mesma pasta param a segunda. A trava some quando a etapa termina. */
export function travarCliente(pasta, etapa) {
  const arq = path.join(pasta, '.em-uso.json'), eu = { quem: os.userInfo().username + '@' + os.hostname(), etapa, pid: process.pid, desde: new Date().toISOString() };
  try {
    const t = lerJson(arq), vivo = (() => { try { process.kill(t.pid, 0); return true; } catch { return false; } })();
    const recente = Date.now() - Date.parse(t.desde) < 3 * 3600e3;
    if (t.pid !== process.pid && vivo && recente && t.quem === eu.quem) return { erro: 'Outra etapa (' + t.etapa + ') está rodando neste cliente desde ' + new Date(t.desde).toLocaleTimeString('pt-BR') + '. Espere terminar; não apague a trava.' };
  } catch { /* sem trava */ }
  fs.writeFileSync(arq, JSON.stringify(eu) + '\n');
  process.on('exit', () => { try { if (lerJson(arq).pid === process.pid) fs.unlinkSync(arq); } catch { /* já saiu */ } });
  return { ok: true };
}

async function principal() {
  let [pasta, etapa] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (pasta === 'conexao') process.exit(etapaConexao({ simular: process.argv.includes('--simular') }));
  if (pasta && !fs.existsSync(pasta)) { const achada = acharPastaDoCliente(pasta); if (achada) { console.log('📁 pasta do cliente encontrada: ' + path.relative(RAIZ, achada)); pasta = achada; } }
  if (!pasta || !etapa || !fs.existsSync(pasta)) { console.log('Uso: node motor2-execucao/scripts/robo3.mjs conexao  (primeiro, em qualquer máquina)\n     node motor2-execucao/scripts/robo3.mjs <pasta-do-cliente> ler|ficha|entregas|publicar|googlex|equipe [--previa | --dominio x | --simular | --reenviar | --sem-googlex]'); process.exit(2); }
  const { L, O, X, E, Q } = await carregar();
  const inv = inventario(path.resolve(pasta), X, O);
  const trava = travarCliente(inv.pasta, etapa);
  if (trava.erro) { console.log('⛔ ' + trava.erro); process.exit(1); }
  if (etapa === 'ler') return etapaLer(inv, X, O, L);
  if (etapa === 'ficha') return etapaFicha(inv, X);
  if (etapa === 'entregas' || etapa === 'pagina') return etapaEntregas(inv, X, L, O, E, process.argv.slice(2));
  if (etapa === 'publicar') return etapaPublicar(inv, L, process.argv.slice(2), E);
  if (etapa === 'googlex') process.exit(await etapaGooglex(inv, { X, E }, process.argv.slice(2)));
  if (etapa === 'equipe') return etapaEquipe(inv, X, Q, process.argv.slice(2));
  console.log('Etapa desconhecida: ' + etapa); process.exit(2);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal();
