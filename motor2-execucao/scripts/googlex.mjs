// Cérebro Win7 · conector direto Cérebro → GoogleX (ADR-017): etapa `googlex` do robô 3 e o link do site no `publicar --dominio`.
// Sobe o rascunho da campanha PADRÃO (a SKAG fica só no CSV do Editor) com o site pendente. O plano do GoogleX é montado por
// código a partir de X.campanhas, com as páginas em caminhos relativos (/ e /<slug>/); o que não cabe nos limites do GoogleX é
// cortado ou recusado AQUI, com aviso, antes de enviar. Rotas da API v1 (escopo `rascunho`): GET /clientes,
// POST /rascunhos/montar e POST /rascunhos/{id}/site. Nunca cria cliente, nunca publica e nunca mostra a chave.
// A chave fica fora do git: GOOGLEX_API e GOOGLEX_CHAVE no credenciais.env (W7_CREDENCIAIS; senão .segredos/ do Cérebro ou do construtor-lp).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const M2 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ = path.resolve(M2, '..');
const lerJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const gravar = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t, 'utf8'); };
const texto = (x) => (x === undefined || x === null ? '' : String(x).replace(/\s+/g, ' ').trim());

export const API_PADRAO = 'https://googlex.win7.ai/api/v1';
/** Link da sala do rascunho na tela do GoogleX (é o que vai para a equipe). */
export const URL_SALA = /^https:\/\/googlex\.win7\.ai\/\S*$/;
/** O corpo enviado fica na pasta do cliente para conferência (a etapa entregas apaga na rodada seguinte). */
export const ARQ_ENVIO = '04-googlex-rascunho.json';

/**
 * Limites do GoogleX, lidos em 11/12/2026 de Montador::ferramentaPlano (o que o GoogleX pede) e do validador de Rascunhos.php
 * (o que ele aceita). Acima do máximo, corta com aviso. Abaixo do aceito, o grupo fica fora com aviso. Entre o aceito e o
 * pedido, vai com aviso para completar na sala.
 */
export const LIMITES_GX = {
  grupos: 10, nome_grupo: 120, palavras: 15, palavras_pedidas: 6, palavras_aceitas: 5, principais: 5, palavra: 80, palavra_termos: 10,
  titulos: 15, titulos_pedidos: 10, titulos_aceitos: 3, titulo: 30, descricoes: 4, descricoes_aceitas: 2, descricao: 90, caminho: 15,
  sitelinks: 4, sitelink: 25, sitelink_desc: 35, frases: 8, frases_pedidas: 4, frase: 25, nome_empresa: 25,
  referencia: 80, nome_negocio: 120, servico: 80, servicos: 600, segmento: 80, localizacao: 120, extras: 30, extra: 80, diferenciais: 400, raio: 500
};
/** Termos vetados pelo GoogleX em texto de anúncio (Rascunhos::TERMOS_VETADOS: palavra inteira, sem acento). */
export const VETADOS_GX = ['cura', 'curar', 'curamos', 'garantido', 'garantida', 'garantimos', 'resultado garantido', 'antes e depois', '100%', 'melhor da cidade', 'melhor clinica', 'melhor medico', 'milagre', 'milagroso', 'sem riscos', 'sem efeitos colaterais', 'definitivo', 'emagreca', 'rejuvenesca'];
const DDDS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99];

const semAcento = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const formula = (s) => /^[=+\-@\t\r]/.test(String(s || ''));
export function normalizarNome(s) { return semAcento(s).replace(/[^a-z0-9]+/g, ' ').trim(); }
export function termoVetado(t) {
  const n = ' ' + semAcento(t).replace(/[^a-z0-9%]+/g, ' ') + ' ';
  return VETADOS_GX.find((v) => { const x = semAcento(v).replace(/[^a-z0-9%]+/g, ' ').trim(); return x && n.includes(' ' + x + ' '); }) || '';
}
/** Telefone brasileiro que o Google aceita (DDD existente; fixo de 8 dígitos começando em 2 a 5; celular de 9 começando em 9). Devolve só os dígitos, ou ''. */
export function telefoneBr(bruto) {
  let d = String(bruto || '').replace(/\D/g, '');
  if (d.length === 12 || d.length === 13) { if (!d.startsWith('55')) return ''; d = d.slice(2); }
  if ((d.length === 11 || d.length === 12) && d[0] === '0') d = d.slice(1);
  if (d.length < 10 || d.length > 11 || !DDDS.includes(Number(d.slice(0, 2)))) return '';
  const n = d.slice(2);
  if ((n.length === 9 && n[0] !== '9') || (n.length === 8 && !'2345'.includes(n[0])) || /^(\d)\1+$/.test(n)) return '';
  return d;
}
/** Caminho relativo da página (/ ou /<slug>/), como o GoogleX pede com o site pendente. */
export function caminhoRelativo(url) {
  let p = '/';
  try { p = new URL(String(url)).pathname || '/'; } catch { p = '/'; }
  return p.startsWith('/') && !p.startsWith('//') && p.length <= 200 && !/[\s\\]/.test(p) ? p : '/';
}
/** referencia do rascunho: cerebro:<slug>:padrao (até 80, só letras, números, dois-pontos e hífen). */
export function referenciaDe(slug) {
  const s = semAcento(slug).replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, LIMITES_GX.referencia - 'cerebro::padrao'.length).replace(/-+$/, '');
  return s ? 'cerebro:' + s + ':padrao' : '';
}
/** Idempotency-Key estável por conteúdo: o mesmo corpo para o mesmo cliente e a mesma rota dá a mesma chave. */
export function chaveIdempotencia(rota, clienteId, corpoJson) {
  return 'cerebro-' + crypto.createHash('sha256').update(rota + '?cliente=' + clienteId + '\n' + corpoJson).digest('hex').slice(0, 64);
}
function cortarNaPalavra(s, max) {
  s = texto(s);
  if (s.length <= max) return s;
  const i = s.slice(0, max + 1).lastIndexOf(' ');
  return (i > 0 ? s.slice(0, i) : s.slice(0, max)).trim();
}

/** Textos de anúncio sem repetir; o que passa do tamanho, começa com símbolo ou tem termo vetado fica fora, com aviso. */
function textosValidos(lista, max, rot, nome, avisos) {
  const out = [], vistos = new Set(), ruins = [];
  for (const x of lista) {
    const t = texto(x);
    if (!t || vistos.has(t.toLowerCase())) continue;
    vistos.add(t.toLowerCase());
    const v = termoVetado(t);
    if (v || formula(t) || t.length > max) { ruins.push('"' + t + '" (' + (v ? 'termo vetado: ' + v : formula(t) ? 'começa com símbolo' : 'passa de ' + max) + ')'); continue; }
    out.push(t);
  }
  if (ruins.length) avisos.push(rot + ': ' + nome + ' fora do rascunho: ' + ruins.join(', ') + '.');
  return out;
}

/**
 * O corpo de POST /rascunhos/montar a partir da campanha padrão do Cérebro (X.campanhas), sem rede. Um grupo por página
 * (o GoogleX pede cada grupo na sua página): as palavras da intenção "Serviço e cidade" primeiro (as 5 principais), depois as
 * das outras intenções. ctx: { ficha, camp, mapa, diag, segmento }. Devolve { corpo, avisos, erros, resumo }.
 */
export function planoGooglex(ctx) {
  const L = LIMITES_GX, f = ctx.ficha || {}, camp = ctx.camp || {}, c = f.cliente || {}, fatos = f.fatos || {};
  const avisos = [], erros = [];
  const padrao = (camp.campanhas || []).find((x) => x && x.tipo === 'padrao');
  if (!padrao || !(padrao.grupos || []).length) return { corpo: null, avisos, erros: ['Campanha padrão sem grupos: rode a etapa entregas antes.'], resumo: null };
  const paginas = [];
  for (const g of padrao.grupos) {
    const rel = caminhoRelativo(g.url_final);
    let p = paginas.find((x) => x.rel === rel);
    if (!p) { p = { rel, servico: texto(g.pagina), grupos: [] }; paginas.push(p); }
    p.grupos.push(g);
  }
  const grupos = [], fora = [], alemDoLimite = [], vistas = new Set();
  for (const p of paginas) {
    const rot = p.servico || p.rel;
    if (grupos.length >= L.grupos) { alemDoLimite.push(rot); continue; }
    const ordem = p.grupos.filter((g) => g.intencao === 'geral').concat(p.grupos.filter((g) => g.intencao !== 'geral'));
    const pal = [], umTermo = [], repetidas = [], ruins = [];
    for (const g of ordem) for (const k of (g.palavras || [])) {
      const w = texto(String(k && typeof k === 'object' ? k.texto : k).toLowerCase().replace(/[[\]"]+/g, ' '));
      if (!w || pal.includes(w)) continue;
      if (!w.includes(' ')) { if (!umTermo.includes(w)) umTermo.push(w); continue; }
      if (formula(w) || w.length > L.palavra || w.split(' ').length > L.palavra_termos) { if (!ruins.includes(w)) ruins.push(w); continue; }
      if (vistas.has(w)) { if (!repetidas.includes(w)) repetidas.push(w); continue; }
      pal.push(w);
    }
    if (umTermo.length) avisos.push(rot + ': palavra de 1 termo fica fora (o GoogleX não aceita): ' + umTermo.join(', ') + '.');
    if (ruins.length) avisos.push(rot + ': palavra longa demais ou com símbolo fica fora: ' + ruins.join(', ') + '.');
    if (repetidas.length) avisos.push(rot + ': palavra que já está em outro grupo fica só no primeiro: ' + repetidas.join(', ') + '.');
    const sobraPal = pal.splice(L.palavras);
    if (sobraPal.length) avisos.push(rot + ': ' + sobraPal.length + ' palavra(s) fora do rascunho (o GoogleX aceita até ' + L.palavras + ' por grupo, as ' + L.principais + ' principais primeiro): ' + sobraPal.join(', ') + '. Seguem no CSV do Editor.');
    const tit = textosValidos(ordem.flatMap((g) => (g.anuncio || {}).titulos || []), L.titulo, rot, 'títulos', avisos);
    const desc = textosValidos(ordem.flatMap((g) => (g.anuncio || {}).descricoes || []), L.descricao, rot, 'descrições', avisos);
    const sobraTit = tit.splice(L.titulos), sobraDesc = desc.splice(L.descricoes);
    if (sobraTit.length) avisos.push(rot + ': ' + sobraTit.length + ' título(s) além dos ' + L.titulos + ' que o GoogleX aceita ficaram fora: ' + sobraTit.join(', ') + '. Seguem no CSV do Editor.');
    if (sobraDesc.length) avisos.push(rot + ': ' + sobraDesc.length + ' descrição(ões) além das ' + L.descricoes + ' que o GoogleX aceita ficaram fora. Seguem no CSV do Editor.');
    const falta = [];
    if (pal.length < L.palavras_aceitas) falta.push(pal.length + ' palavra(s) de 2 termos ou mais (mínimo ' + L.palavras_aceitas + ')');
    if (tit.length < L.titulos_aceitos) falta.push(tit.length + ' título(s) (mínimo ' + L.titulos_aceitos + ')');
    if (desc.length < L.descricoes_aceitas) falta.push(desc.length + ' descrição(ões) (mínimo ' + L.descricoes_aceitas + ')');
    if (falta.length) { fora.push(rot); avisos.push(rot + ': grupo fora do rascunho, porque ficou com ' + falta.join(', ') + '. A página segue no CSV do Editor; complete o plano.json para ela subir.'); continue; }
    if (pal.length < L.palavras_pedidas) avisos.push(rot + ': ' + pal.length + ' palavras; o GoogleX pede de ' + L.palavras_pedidas + ' a ' + L.palavras + '. Complete na sala do rascunho.');
    if (tit.length < L.titulos_pedidos) avisos.push(rot + ': ' + tit.length + ' títulos; o GoogleX pede de ' + L.titulos_pedidos + ' a ' + L.titulos + '. Complete na sala do rascunho.');
    if (desc.length < L.descricoes) avisos.push(rot + ': ' + desc.length + ' descrições; o GoogleX pede ' + L.descricoes + '. Complete na sala do rascunho.');
    pal.forEach((w) => vistas.add(w));
    const an = (ordem[0] || {}).anuncio || {}, cam = (x) => { const t = texto(x).slice(0, L.caminho); return formula(t) ? '' : t; };
    let nome = rot.slice(0, L.nome_grupo), n = 2;
    while (grupos.some((g) => g.nome.toLowerCase() === nome.toLowerCase())) nome = rot.slice(0, L.nome_grupo - 4) + ' ' + n++;
    grupos.push({ nome, tipo: 'normal', palavras: pal, titulos: tit, descricoes: desc, url_final: p.rel, caminho1: cam(an.caminho1), caminho2: cam(an.caminho2) });
  }
  if (alemDoLimite.length) avisos.push(alemDoLimite.length + ' página(s) além das ' + L.grupos + ' que o GoogleX aceita ficaram fora do rascunho: ' + alemDoLimite.join(', ') + '. Seguem no CSV do Editor.');
  if (!grupos.length) erros.push('Nenhum grupo coube nos limites do GoogleX (veja os avisos): ajuste o plano.json ou siga com equipe --sem-googlex.');

  // extensões: sitelinks com a página do serviço do mesmo nome (senão a principal), frases de destaque e o nome da empresa
  const sitelinks = [], slRuins = [], naPrincipal = [];
  for (const s of (camp.sitelinks || [])) {
    const t = texto(s && s.texto), d1 = texto(s && (s.descricao1 !== undefined ? s.descricao1 : s.desc1)), d2 = texto(s && (s.descricao2 !== undefined ? s.descricao2 : s.desc2));
    if (!t || sitelinks.some((x) => x.texto.toLowerCase() === t.toLowerCase())) continue;
    if (t.length > L.sitelink || d1.length > L.sitelink_desc || d2.length > L.sitelink_desc || [t, d1, d2].some((x) => x && (formula(x) || termoVetado(x)))) { slRuins.push(t); continue; }
    const n = normalizarNome(t), pg = paginas.find((x) => { const m = normalizarNome(x.servico); return m && (n === m || n.includes(m) || m.includes(n)); });
    if ((d1 || d2) && !(d1 && d2)) avisos.push('Sitelink "' + t + '": o GoogleX pede as duas descrições juntas ou nenhuma; foi sem descrição.');
    if (!pg) naPrincipal.push(t);
    sitelinks.push({ texto: t, desc1: d1 && d2 ? d1 : '', desc2: d1 && d2 ? d2 : '', url: pg ? pg.rel : '/' });
  }
  if (slRuins.length) avisos.push('Sitelinks fora do rascunho (tamanho, símbolo ou termo vetado): ' + slRuins.join(', ') + '.');
  const sobraSl = sitelinks.splice(L.sitelinks);
  if (sobraSl.length) avisos.push(sobraSl.length + ' sitelink(s) além dos ' + L.sitelinks + ' que o GoogleX pede ficaram fora: ' + sobraSl.map((x) => x.texto).join(', ') + '.');
  if (sitelinks.length < L.sitelinks) avisos.push(sitelinks.length + ' sitelink(s); o GoogleX pede ' + L.sitelinks + '. Complete na sala do rascunho.');
  const semPagina = naPrincipal.filter((t) => sitelinks.some((x) => x.texto === t));
  if (semPagina.length) avisos.push('Sitelinks sem página própria apontam para a principal (/): ' + semPagina.join(', ') + '. O GoogleX confere quando o link do site entrar.');
  const frases = textosValidos(camp.frases || [], L.frase, 'Extensões', 'frases de destaque', avisos);
  const sobraFr = frases.splice(L.frases);
  if (sobraFr.length) avisos.push(sobraFr.length + ' frase(s) de destaque além das ' + L.frases + ' que o GoogleX pede ficaram fora: ' + sobraFr.join(', ') + '.');
  if (frases.length < L.frases_pedidas) avisos.push(frases.length + ' frase(s) de destaque; o GoogleX pede de ' + L.frases_pedidas + ' a ' + L.frases + '. Complete na sala do rascunho.');
  const nomeNegocio = texto((fatos.nome_publico || {}).valor) || texto(c.nome);
  let nomeEmpresa = cortarNaPalavra(nomeNegocio, L.nome_empresa);
  if (nomeEmpresa !== nomeNegocio) avisos.push('Nome da empresa com mais de ' + L.nome_empresa + ' caracteres: vai como "' + nomeEmpresa + '". Confira na sala do rascunho.');
  if (formula(nomeEmpresa) || termoVetado(nomeEmpresa)) nomeEmpresa = '';

  // briefing: serviço da página principal, cidade e UF, raio do diagnóstico, cidades do Mapa, verba diária do Mapa
  const principal = (f.paginas || []).find((p) => p && p.principal) || (f.paginas || [])[0] || {};
  const servico = texto(principal.servico) || (grupos[0] || {}).nome || '';
  if (!servico) erros.push('Falta o serviço da página principal na ficha (paginas).');
  const cidade = texto(c.cidade), uf = texto(c.uf);
  const localizacao = cidade ? (cidade + (uf ? ', ' + uf : '')).slice(0, L.localizacao) : '';
  if (!localizacao) erros.push('Falta a cidade do cliente na ficha (cliente.cidade e cliente.uf): o GoogleX pede a localização.');
  const diario = Number((camp.orcamento || {}).diario) || 0;
  if (!(diario > 0)) erros.push('Falta a verba do Mapa (ficha.verba.mensal): o GoogleX pede o orçamento diário.');
  const ufDe = {};
  for (const x of (((ctx.mapa || {}).cidades || {}).atuar || [])) if (x && typeof x === 'object' && texto(x.nome)) ufDe[normalizarNome(x.nome)] = texto(x.uf);
  const extras = [];
  for (const x of (f.cidades || [])) {
    const n = texto(x && typeof x === 'object' ? x.nome : x);
    if (!n || normalizarNome(n) === normalizarNome(cidade)) continue;
    const u = ufDe[normalizarNome(n)] || uf, item = (n + (u ? ', ' + u : '')).slice(0, L.extra);
    if (!extras.includes(item)) extras.push(item);
  }
  const sobraEx = extras.splice(L.extras);
  if (sobraEx.length) avisos.push(sobraEx.length + ' cidade(s) além das ' + L.extras + ' que o GoogleX aceita ficaram fora: ' + sobraEx.join(', ') + '.');
  const rk = Number((((ctx.diag || {}).raio) || {}).recomendacao_km);
  const raio = Number.isFinite(rk) && rk > 0 ? Math.min(L.raio, Math.round(rk)) : 0;
  if (!raio) avisos.push('Sem o raio recomendado no diagnóstico: o rascunho vai com a cidade e as cidades do Mapa, sem raio. Ajuste na sala, se for o caso.');
  const tel = (k) => ((fatos[k] || {}).status === 'confirmado' ? telefoneBr((fatos[k] || {}).valor) : '');
  let telefone = tel('telefone');
  if (!telefone && tel('whatsapp')) { telefone = tel('whatsapp'); if (texto((fatos.telefone || {}).valor)) avisos.push('O telefone da ficha não é confirmado ou não é um número que o Google aceita: a extensão de chamada vai com o WhatsApp.'); }
  if (!telefone) avisos.push('Sem telefone confirmado e válido na ficha: o rascunho vai sem a extensão de chamada.');
  const dif = []; let difFora = 0;
  for (const d of (f.diferenciais || [])) {
    const t = d && d.status === 'confirmado' ? texto(d.texto) : '';
    if (!t || dif.includes(t)) continue;
    if (dif.concat([t]).join(', ').length > L.diferenciais) { difFora++; continue; }
    dif.push(t);
  }
  if (difFora) avisos.push(difFora + ' diferencial(is) confirmado(s) além dos ' + L.diferenciais + ' caracteres que o GoogleX lê ficaram fora do briefing.');
  const slug = texto(c.slug) || normalizarNome(c.nome).replace(/ /g, '-');
  const referencia = referenciaDe(slug);
  if (!referencia) erros.push('Cliente sem slug na ficha: a referência do rascunho (cerebro:<slug>:padrao) não sai.');
  avisos.push('Negativas: o Cérebro não escreve negativas (ficam com o gestor); o GoogleX aplica as listas da agência e do manual. Revise na sala do rascunho.');
  const corpo = {
    nome_negocio: nomeNegocio.slice(0, L.nome_negocio), segmento: texto(ctx.segmento).slice(0, L.segmento), servico_principal: servico.slice(0, L.servico),
    servicos: paginas.map((p) => p.servico).filter(Boolean).join(', ').slice(0, L.servicos), objetivo: 'leads', conversao: 'contato',
    localizacao, raio_km: raio, localizacoes_extras: extras, telefone, diferenciais: dif, orcamento_diario: diario,
    site_pendente: true, referencia, origem: 'cerebro',
    plano: {
      grupos, negativas: [], extensoes: { sitelinks, callouts: frases, nome_empresa: nomeEmpresa },
      configuracoes: { agenda: [], idiomas: ['pt', 'en'] },
      checklist: {
        conversao: 'Conversão principal: o envio do formulário de WhatsApp da página (os botões e as respostas do assistente levam a ele).',
        gtm: 'Marcar o envio do formulário de WhatsApp e o clique no WhatsApp quando o site estiver no domínio do cliente.',
        ga4: 'Evento-chave: envio do formulário de WhatsApp.',
        observacoes: 'Rascunho do Cérebro com o site pendente: as páginas são caminhos relativos e o link do site entra pelo robô 3 (publicar --dominio) ou pela sala. Só a campanha padrão; a SKAG segue no CSV do Editor.'
      }
    }
  };
  return {
    corpo: erros.length ? null : corpo, avisos, erros,
    resumo: { grupos: grupos.map((g) => ({ nome: g.nome, url_final: g.url_final, palavras: g.palavras.length, titulos: g.titulos.length, descricoes: g.descricoes.length })), fora: fora.concat(alemDoLimite) }
  };
}

/** Cliente do GoogleX pelo nome: igual sem acento e sem pontuação; sem nenhum igual, tira "clínica" ou "consultório" do começo dos dois lados. */
const GENERICO = /^(clinica|consultorio) /;
export function acharCliente(lista, nomes) {
  const alvo = new Set((nomes || []).map(normalizarNome).filter(Boolean));
  const validos = (Array.isArray(lista) ? lista : []).filter((x) => x && Number.isInteger(Number(x.id)) && Number(x.id) > 0);
  let achados = validos.filter((x) => alvo.has(normalizarNome(x.nome)));
  if (!achados.length) {
    const sem = new Set([...alvo].map((n) => n.replace(GENERICO, '')).filter(Boolean));
    achados = validos.filter((x) => { const n = normalizarNome(x.nome).replace(GENERICO, ''); return n && sem.has(n); });
  }
  const ids = new Set();
  return achados.filter((x) => !ids.has(Number(x.id)) && ids.add(Number(x.id))).map((x) => ({ id: Number(x.id), nome: texto(x.nome), contas: x.contas }));
}

// ---------------------------------------------------------------- acesso (fora do git) e chamadas
function lerEnv(arq) {
  const v = {};
  for (const l of fs.readFileSync(arq, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = l.match(/^\s*(GOOGLEX_API|GOOGLEX_CHAVE)\s*=\s*(.*?)\s*$/);
    if (m) v[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return v;
}
/**
 * GOOGLEX_API e GOOGLEX_CHAVE: com W7_CREDENCIAIS, só esse arquivo; senão o primeiro credenciais.env (Cérebro, depois construtor-lp)
 * que tiver a chave. A chave nunca é mostrada. Endereço só https (http só em 127.0.0.1 ou localhost, para o teste).
 */
export function credenciaisGooglex(env = process.env) {
  const candidatos = env.W7_CREDENCIAIS ? [env.W7_CREDENCIAIS] : [path.join(RAIZ, '.segredos', 'credenciais.env'), path.join(RAIZ, '..', 'construtor-lp', '.segredos', 'credenciais.env')];
  const existentes = candidatos.filter((p) => p && fs.existsSync(p));
  let arquivo = existentes[0] || '', v = {};
  for (const arq of existentes) { const x = lerEnv(arq); if (x.GOOGLEX_CHAVE) { arquivo = arq; v = x; break; } if (arq === arquivo) v = x; }
  const api = (v.GOOGLEX_API || API_PADRAO).replace(/\/+$/, ''), chave = v.GOOGLEX_CHAVE || '';
  let erro = '';
  if (!/^https:\/\/[^\s/]+(\/\S*)?$/.test(api) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/\S*)?$/.test(api)) erro = 'GOOGLEX_API precisa começar com https:// (confira o credenciais.env).';
  else if (chave && !/^mx_[a-z0-9]+_[a-f0-9]{40}$/.test(chave)) erro = 'GOOGLEX_CHAVE fora do formato mx_… (confira o credenciais.env; a chave não é mostrada).';
  return { api, chave, arquivo, erro };
}

export async function chamarGooglex(cfg, metodo, rota, opcoes = {}) {
  const consulta = opcoes.cliente ? '?cliente=' + encodeURIComponent(opcoes.cliente) : '';
  const headers = { Authorization: 'Bearer ' + cfg.chave, Accept: 'application/json', 'User-Agent': 'cerebro-win7med-robo3' };
  if (opcoes.corpo !== undefined) headers['Content-Type'] = 'application/json; charset=utf-8';
  if (opcoes.chave) headers['Idempotency-Key'] = opcoes.chave;
  if (opcoes.corpo !== undefined) headers['Content-Length'] = Buffer.byteLength(opcoes.corpo);
  // http(s) do Node sem conexão guardada (agent: false): o fetch deixava conexão aberta e o process.exit
  // do robô derrubava o Node no Windows. Redirecionamento não é seguido (3xx volta como falha).
  return new Promise((ok) => {
    let u;
    try { u = new URL(cfg.api + rota + consulta); } catch { ok({ status: 0, json: {}, falha: 'endereço inválido' }); return; }
    const req = (u.protocol === 'https:' ? https : http).request(u, { method: metodo, headers, agent: false }, (res) => {
      const partes = [];
      res.on('data', (d) => partes.push(d));
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { /* resposta sem JSON */ }
        ok({ status: res.statusCode, json: json && typeof json === 'object' ? json : {}, repetida: res.headers['idempotent-replayed'] === 'true', espera: String(res.headers['retry-after'] || '') });
      });
      res.on('error', (e) => ok({ status: 0, json: {}, falha: (e && e.code) || 'erro' }));
    });
    req.setTimeout(opcoes.tempo || 120000, () => req.destroy(Object.assign(new Error('tempo esgotado'), { code: 'tempo esgotado' })));
    req.on('error', (e) => ok({ status: 0, json: {}, falha: (e && e.code) || (e && e.message) || 'erro' }));
    if (opcoes.corpo !== undefined) req.write(opcoes.corpo);
    req.end();
  });
}
/** Código do erro no formato da API v1 ({ error, code, detalhes }). */
export function codigoGooglex(r) { const j = r.json || {}; return texto(j.code || (j.detalhes || {}).code); }
export function motivoGooglex(r) {
  if (!r.status) return 'sem resposta do GoogleX (' + r.falha + ')';
  const j = r.json || {}, d = j.detalhes && typeof j.detalhes === 'object' ? j.detalhes : {};
  const extra = [].concat(d.reprovacoes || [], d.erros && typeof d.erros === 'object' ? Object.values(d.erros) : [], d.field ? ['campo ' + d.field] : []).map((x) => texto(typeof x === 'object' ? x.detalhe || JSON.stringify(x) : x)).filter(Boolean).slice(0, 5);
  return 'HTTP ' + r.status + (codigoGooglex(r) ? ' ' + codigoGooglex(r) : '') + ': ' + (texto(j.error) || 'sem mensagem') + (extra.length ? ' (' + extra.join('; ') + ')' : '') + (r.espera ? ' · tente de novo em ' + r.espera + ' s' : '');
}

function aguardarCliente(inv, nomes, recusado) {
  const reg = { status: 'aguardando_cliente', tentado_em: new Date().toISOString(), nome_procurado: nomes[0] || '' };
  if (recusado) reg.cliente_id_recusado = recusado;
  gravar(inv.googlex, JSON.stringify(reg, null, 2) + '\n');
  console.log('⚠️  Cliente "' + (nomes[0] || '') + '" ainda não está no GoogleX' + (recusado ? ' (o GoogleX recusou o id ' + recusado + ')' : '') + ': o robô não cria cliente. googlex.json ficou "aguardando_cliente" e, na etapa equipe, a campanha vai como CSV, com alerta.');
  console.log('   Quando o cliente estiver cadastrado no GoogleX, rode esta etapa de novo.');
}

/** Etapa googlex do robô 3. Devolve o código de saída (0 segue, 1 para). */
export async function etapaGooglex(inv, ctx, args = []) {
  const simular = args.includes('--simular');
  for (const [p, n] of [[inv.ficha, 'ficha.json'], [inv.plano, 'plano.json']]) if (!fs.existsSync(p)) { console.log('❌ Falta ' + n + ' na pasta do cliente.'); return 1; }
  const f = lerJson(inv.ficha), plano = lerJson(inv.plano);
  let atual = null;
  if (fs.existsSync(inv.googlex)) { try { atual = lerJson(inv.googlex); } catch { console.log('❌ googlex.json ilegível: corrija ou apague o arquivo e rode de novo.'); return 1; } }
  if (atual && Number(atual.rascunho_id) > 0 && atual.site_pendente === false) {
    console.log('❌ O rascunho ' + atual.rascunho_id + ' do GoogleX já tem o link do site. Montar de novo voltaria o rascunho para "site pendente": ajuste na sala do rascunho (' + texto(atual.url) + ').');
    return 1;
  }
  const camp = ctx.X.campanhas(plano, f);
  let segmento = '';
  try { const s = ctx.E.escolherSegmento(f, plano, lerJson(path.join(M2, 'elegante', 'segmentos.json')).perfis); if (!s.erro) segmento = s.perfil.nome; } catch { /* sem segmento */ }
  if (!segmento && (f.cliente || {}).setor !== 'geral') segmento = 'Saúde';
  const r = planoGooglex({ ficha: f, camp, mapa: inv.dados && inv.dados.mapa, diag: inv.dados && inv.dados.diag, segmento });
  r.avisos.forEach((a) => console.log('⚠️  ' + a));
  if (r.erros.length) { r.erros.forEach((e) => console.log('❌ ' + e)); console.log('RESULTADO: nada foi enviado ao GoogleX.'); return 1; }
  const json = JSON.stringify(r.corpo);
  gravar(path.join(inv.saida, ARQ_ENVIO), JSON.stringify(r.corpo, null, 2) + '\n');
  r.resumo.grupos.forEach((g) => console.log('📋 grupo ' + g.nome + ' (' + g.url_final + '): ' + g.palavras + ' palavras, ' + g.titulos + ' títulos, ' + g.descricoes + ' descrições'));
  console.log('   referência ' + r.corpo.referencia + ' · orçamento diário ' + r.corpo.orcamento_diario.toFixed(2) + ' · ' + r.corpo.localizacao + (r.corpo.raio_km ? ' (' + r.corpo.raio_km + ' km)' : '') + ' · o que vai em entregas-win7/' + ARQ_ENVIO);
  if (simular) { console.log('SIMULAÇÃO: nada enviado ao GoogleX e googlex.json não foi gravado.'); return 0; }
  const cfg = credenciaisGooglex();
  if (cfg.erro) { console.log('❌ ' + cfg.erro); return 1; }
  if (!cfg.chave) {
    console.log('⚠️  Sem GOOGLEX_CHAVE no .segredos/credenciais.env: o rascunho não subiu para o GoogleX. A campanha segue no CSV do Editor (equipe --sem-googlex), ou rode esta etapa de novo depois de pôr a chave.');
    return 0;
  }
  const nomes = [texto(((f.fatos || {}).nome_publico || {}).valor), texto((f.cliente || {}).nome)].filter(Boolean);
  let clienteId = atual && Number.isInteger(Number(atual.cliente_id)) && Number(atual.cliente_id) > 0 ? Number(atual.cliente_id) : 0;
  if (!clienteId) {
    const rc = await chamarGooglex(cfg, 'GET', '/clientes');
    if (rc.status !== 200 || !Array.isArray(rc.json.clientes)) { console.log('❌ Lista de clientes do GoogleX: ' + motivoGooglex(rc)); return 1; }
    const achados = acharCliente(rc.json.clientes, nomes);
    if (achados.length > 1) {
      console.log('❌ Mais de um cliente no GoogleX com o nome "' + nomes[0] + '":');
      achados.forEach((x) => console.log('   id ' + x.id + ' · ' + x.nome + (x.contas !== undefined ? ' · ' + x.contas + ' conta(s)' : '')));
      console.log('   Escolha o certo e grave { "cliente_id": <id> } no googlex.json da pasta do cliente; depois rode esta etapa de novo.');
      return 1;
    }
    if (!achados.length) { aguardarCliente(inv, nomes, 0); return 0; }
    clienteId = achados[0].id;
    console.log('🔎 cliente no GoogleX: ' + achados[0].nome + ' (id ' + clienteId + ')');
  }
  const rota = '/rascunhos/montar';
  const rm = await chamarGooglex(cfg, 'POST', rota, { cliente: clienteId, corpo: json, chave: chaveIdempotencia(rota, clienteId, json) });
  if (rm.status === 404) { aguardarCliente(inv, nomes, clienteId); return 0; }
  const id = Number(rm.json.id);
  if (rm.status !== 200 || !(Number.isInteger(id) && id > 0)) {
    console.log('❌ Rascunho não montado no GoogleX: ' + motivoGooglex(rm));
    if (codigoGooglex(rm) === 'ja_publicado') console.log('   O rascunho desta referência já foi publicado no Google Ads: ajustes agora são na campanha, pela tela do GoogleX.');
    if (codigoGooglex(rm) === 'em_andamento') console.log('   O rascunho desta referência está sendo publicado agora: espere alguns segundos e rode esta etapa de novo.');
    console.log('RESULTADO: googlex.json não mudou; sem rascunho, a campanha segue no CSV do Editor.');
    return 1;
  }
  // o link da sala vale se for do googlex.win7.ai ou do mesmo servidor da chave (GoogleX local de teste); fora disso, o rascunho existe mesmo assim
  const origem = new URL(cfg.api).origin, u = texto(rm.json.url), urlSala = URL_SALA.test(u) || u.startsWith(origem + '/') ? u : '';
  if (!urlSala) console.log('⚠️  O GoogleX não devolveu o link da sala deste rascunho: abra o rascunho ' + id + ' pela lista de campanhas do cliente.');
  const reg = { cliente_id: clienteId, rascunho_id: id, url: urlSala, site_pendente: rm.json.site_pendente !== false, referencia: texto(rm.json.referencia) || r.corpo.referencia, enviado_em: new Date().toISOString() };
  gravar(inv.googlex, JSON.stringify(reg, null, 2) + '\n');
  (Array.isArray(rm.json.avisos) ? rm.json.avisos : []).forEach((a) => console.log('ℹ️  GoogleX: ' + texto(typeof a === 'object' ? a.detalhe || JSON.stringify(a) : a)));
  const pend = rm.json.erros && typeof rm.json.erros === 'object' ? Object.values(rm.json.erros) : [];
  pend.forEach((e) => console.log('⚠️  pendência no GoogleX: ' + texto(e)));
  console.log('✅ rascunho ' + id + (rm.json.atualizado ? ' atualizado' : ' montado') + ' no GoogleX' + (rm.repetida ? ' (o mesmo envio de antes: o GoogleX devolveu a resposta guardada)' : '') + (reg.site_pendente ? ', com o site pendente' : '') + ': ' + reg.url);
  console.log('   googlex.json gravado. Próximo: equipe --simular. Com o site no domínio, publicar --dominio põe o link no rascunho.');
  return 0;
}

/**
 * Depois do site no domínio (publicar --dominio): põe o link no rascunho com o site pendente (POST /rascunhos/{id}/site).
 * O GoogleX relê a página e roda o Auditor. Falha só avisa: a pessoa põe o link na sala do rascunho.
 */
export async function siteNoGooglex(inv, dominio, opcoes = {}) {
  if (!fs.existsSync(inv.googlex)) return { feito: false, motivo: 'sem googlex.json' };
  let g;
  try { g = lerJson(inv.googlex); } catch { console.log('⚠️  googlex.json ilegível: o link do site não foi para o GoogleX.'); return { feito: false, motivo: 'googlex.json ilegível' }; }
  const id = Number(g.rascunho_id);
  if (!(Number.isInteger(id) && id > 0) || g.site_pendente !== true) return { feito: false, motivo: 'sem rascunho com o site pendente' };
  const d = String(dominio || '').trim().replace(/\/+$/, ''), site = (/^https?:\/\//i.test(d) ? d : 'https://' + d) + '/';   // domínio puro vira https; com esquema escrito, fica como veio
  const rota = '/rascunhos/' + id + '/site', naSala = '   O rascunho continua com o site pendente: ponha o link na sala do rascunho (' + texto(g.url) + ').';
  if (opcoes.simular) { console.log('SIMULAÇÃO: com o site no ar, o rascunho ' + id + ' do GoogleX receberia o link ' + site + ' (POST ' + rota + ').'); return { feito: false, simulado: true }; }
  const cfg = opcoes.cfg || credenciaisGooglex();
  if (cfg.erro || !cfg.chave) { console.log('⚠️  ' + (cfg.erro || 'Sem GOOGLEX_CHAVE no .segredos/credenciais.env') + ': o link do site não foi para o GoogleX.'); console.log(naSala); return { feito: false, motivo: 'sem chave' }; }
  const corpo = JSON.stringify({ site });
  const r = await chamarGooglex(cfg, 'POST', rota, { cliente: g.cliente_id, corpo, chave: chaveIdempotencia(rota, g.cliente_id, corpo) });
  if (r.status === 200 && r.json.site_pendente === false) {
    Object.assign(g, { site_pendente: false, site, site_em: new Date().toISOString() });
    gravar(inv.googlex, JSON.stringify(g, null, 2) + '\n');
    (Array.isArray(r.json.avisos) ? r.json.avisos : []).concat(Array.isArray(r.json.trocas) ? r.json.trocas : []).forEach((a) => console.log('ℹ️  GoogleX: ' + texto(typeof a === 'object' ? a.detalhe || JSON.stringify(a) : a)));
    console.log('✅ link do site no rascunho ' + id + ' do GoogleX (' + site + '): o GoogleX releu a página e rodou o Auditor. ' + texto(g.url));
    return { feito: true };
  }
  console.log('⚠️  O GoogleX não aceitou o link do site: ' + motivoGooglex(r));
  // 422 site_nao_abre e auditoria_reprovada dizem em detalhes.site_pendente como o rascunho ficou; 409 = já publicado ou publicando
  const cod = codigoGooglex(r), det = r.json.detalhes && typeof r.json.detalhes === 'object' ? r.json.detalhes : {};
  if (cod === 'ja_publicado' || cod === 'em_andamento') console.log('   O rascunho ' + id + ' já foi publicado (ou está sendo publicado) no Google Ads: o link do site entra pela tela do GoogleX, na campanha.');
  else if (cod === 'auditoria_reprovada') { console.log('   O Auditor do GoogleX reprovou a página com o link do site: corrija o que ele apontou na página ou na sala do rascunho.'); console.log(naSala); }
  else if (det.site_pendente === false) console.log('   O GoogleX diz que o rascunho já não está com o site pendente: confira na sala do rascunho (' + texto(g.url) + ').');
  else console.log(naSala);
  return { feito: false, motivo: motivoGooglex(r) };
}
