// Armazém do start (ADR-021): guarda no Mac Mini o histórico e os arquivos grandes do start.win7.ai.
// Mesmo modelo do armazém da Consulta Win7, mais restrito: não existe rota de apagar nem de listar, e sobrescrever
// guarda a versão anterior em .versoes/. Quem tiver a chave da hospedagem não consegue destruir o histórico.
//
//   GET /saude                         sem chave: { ok }
//   PUT /o/<rel>  + x-armazem-chave    grava com troca atômica; devolve { tamanho, sha256 }
//   GET /o/<rel>  + x-armazem-chave    devolve os bytes
//   GET /i/<rel>  + x-armazem-chave    { tamanho }
//   GET /p/<rel>?e=<expira>&s=<assinatura>   vídeo para quem entrou no start: endereço assinado (HMAC) e com prazo
//
// Configuração (arquivo --env): ARMAZEM_CHAVE (64 hex), ARMAZEM_RAIZ, ARMAZEM_EXIGE (pasta do disco externo: sem ela,
// responde 503 e nunca grava no disco interno), ARMAZEM_PORTA (4792). Escuta só em 127.0.0.1, atrás do túnel.
import http from 'node:http';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, stat, unlink } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import path from 'node:path';

const TETO = 95 * 1024 * 1024; // o proxy da Cloudflare corta em 100 MB
const TIPOS = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.vtt': 'text/vtt; charset=utf-8', '.wav': 'audio/wav', '.json': 'application/json' };

const i = process.argv.indexOf('--env');
const env = { ...process.env };
if (i > 0) for (const l of readFileSync(process.argv[i + 1], 'utf8').split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m) env[m[1]] = m[2]; }
const CHAVE = env.ARMAZEM_CHAVE || '', EXIGE = env.ARMAZEM_EXIGE || '', PORTA = Number(env.ARMAZEM_PORTA || 4792);
if (!/^[a-f0-9]{64}$/.test(CHAVE) || !env.ARMAZEM_RAIZ) { console.error('ARMAZEM_CHAVE (64 hex) e ARMAZEM_RAIZ são obrigatórias'); process.exit(1); }
const RAIZ = path.resolve(env.ARMAZEM_RAIZ);

class Erro extends Error { constructor(status, codigo) { super(codigo); this.status = status; } }
const disponivel = () => !EXIGE || existsSync(EXIGE);
const igual = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const json = (res, status, corpo) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(corpo)); };
/** Só nomes simples: sem "..", sem oculto (o .versoes/ fica fora do alcance de qualquer rota). */
function caminho(rel) {
  const p = rel.split('/');
  if (p.length > 4 || p.some((x) => !/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,120}$/.test(x) || x.includes('..'))) throw new Erro(400, 'caminho_invalido');
  return path.join(RAIZ, ...p);
}
async function sha(arq) { const h = createHash('sha256'); await pipeline(createReadStream(arq), h); return h.digest('hex'); }

const filas = new Map(); // uma gravação por vez em cada arquivo
function emFila(chave, fn) {
  const p = (filas.get(chave) || Promise.resolve()).then(fn, fn);
  filas.set(chave, p); p.finally(() => { if (filas.get(chave) === p) filas.delete(chave); }).catch(() => {});
  return p;
}

async function gravar(req, res, rel) {
  const destino = caminho(rel);
  if (Number(req.headers['content-length'] || 0) > TETO) throw new Erro(413, 'arquivo_grande');
  await mkdir(path.dirname(destino), { recursive: true, mode: 0o700 });
  const tmp = path.join(path.dirname(destino), '.tmp-' + randomBytes(8).toString('hex'));
  const h = createHash('sha256'); let tam = 0;
  const medir = new Transform({ transform(b, _e, ok) { tam += b.length; if (tam > TETO) return ok(new Erro(413, 'arquivo_grande')); h.update(b); ok(null, b); } });
  try {
    await pipeline(req, medir, createWriteStream(tmp, { mode: 0o600 }));
    if (!tam) throw new Erro(422, 'arquivo_vazio');
    const novo = h.digest('hex');
    await emFila(destino, async () => {
      if (existsSync(destino)) {
        if (await sha(destino) === novo) { await unlink(tmp); return; }
        const velho = path.join(RAIZ, '.versoes', rel + '.' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomBytes(2).toString('hex'));
        await mkdir(path.dirname(velho), { recursive: true, mode: 0o700 });
        await rename(destino, velho);
      }
      await rename(tmp, destino);
    });
    json(res, 200, { tamanho: tam, sha256: novo });
  } catch (e) { await unlink(tmp).catch(() => {}); throw e; }
}

async function entregar(req, res, arq, st, cache) {
  let ini = 0, fim = st.size - 1, status = 200;
  const cab = { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
  const m = /^bytes=(\d{0,15})-(\d{0,15})$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    if (!m[1]) ini = Math.max(0, st.size - Number(m[2])); else { ini = Number(m[1]); if (m[2]) fim = Math.min(fim, Number(m[2])); }
    if (ini > fim) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    status = 206; cab['Content-Range'] = `bytes ${ini}-${fim}/${st.size}`;
  }
  cab['Content-Length'] = fim - ini + 1;
  res.writeHead(status, cab);
  if (req.method === 'HEAD') return res.end();
  await pipeline(createReadStream(arq, { start: ini, end: fim }), res).catch(() => res.destroy()); // o navegador fecha no meio ao avançar o vídeo
}

async function tratar(req, res) {
  const url = new URL(req.url, 'http://x');
  const leitura = req.method === 'GET' || req.method === 'HEAD';
  if (url.pathname === '/saude' && leitura) return json(res, disponivel() ? 200 : 503, { ok: disponivel() });
  const m = /^\/(o|i|p)\/([A-Za-z0-9._/-]+)$/.exec(url.pathname);
  if (!m) throw new Erro(404, 'nao_encontrado');
  const [, rota, rel] = m;
  if (rota === 'p') {
    const e = url.searchParams.get('e') || '', s = url.searchParams.get('s') || '';
    if (!leitura || !/^tutoriais\//.test(rel) || !/^\d{10}$/.test(e) || !igual(s, createHmac('sha256', CHAVE).update(`${rel}\n${e}`).digest('hex')) || Number(e) < Date.now() / 1000) throw new Erro(403, 'endereco_invalido');
  } else if (!igual(String(req.headers['x-armazem-chave'] || ''), CHAVE)) throw new Erro(401, 'chave_invalida');
  if (!disponivel()) throw new Erro(503, 'disco_ausente');
  if (rota === 'o' && req.method === 'PUT') return gravar(req, res, rel);
  if (!leitura) throw new Erro(405, 'metodo_invalido');
  const arq = caminho(rel), st = await stat(arq).catch(() => null);
  if (!st || !st.isFile()) throw new Erro(404, 'nao_encontrado');
  if (rota === 'i') return json(res, 200, { tamanho: st.size });
  return entregar(req, res, arq, st, rota === 'p' ? 'private, max-age=86400' : 'no-store');
}

http.createServer((req, res) => {
  tratar(req, res).catch((e) => {
    const status = e instanceof Erro ? e.status : 500;
    if (status === 500) console.error(new Date().toISOString(), req.method, e && e.code, e && e.message);
    if (!res.headersSent) json(res, status, { erro: e instanceof Erro ? e.message : 'erro_interno' }); else res.destroy();
  });
}).listen(PORTA, '127.0.0.1', () => console.log(new Date().toISOString(), `armazém do start em 127.0.0.1:${PORTA}${disponivel() ? '' : ' (disco externo ausente: 503)'}`));
