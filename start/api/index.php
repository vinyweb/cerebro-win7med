<?php
// API do start.win7.ai (ADR-008): projetos salvos (diagnóstico, onboarding e mapeamento) e a equipe que usa o Cérebro.
// Tudo passa por aqui (/api/*, regra no .htaccess). Conta por pessoa, por convite; sessão por cookie HttpOnly.
//   /api/saude · /api/sessao · /api/eu · /api/entrar · /api/sair · /api/senha · /api/convite/ver · /api/convite/aceitar
//   /api/projetos (lista e salvar diagnóstico) · /api/projetos/<id> · .../onboarding · .../mapa · .../pasta · .../arquivar
//   /api/projetos/<id>/modelo (publica a LP modelo elegante em modelo.win7.ai, ADR-012)
//   /api/projetos/<id>/identidade (lê a identidade visual da logo com o Gemini, ADR-014)
//   /api/projetos/<id>/aovivo (quem está no onboarding e a trava de cada parte, ADR-015)
//   /api/assistente/perguntar · /ouvir · /falar (abertas, chamadas das páginas: o assistente do Gemini, ADR-012)
//   /api/pastas (lista e criar) · /api/pastas/<id>/renomear · /api/pastas/<id>/apagar (só vazia)
//   /api/equipe · /api/equipe/convites · /api/equipe/convites/cancelar · /api/equipe/situacao
//   /api/equipe/usuarios (pessoa com senha temporária) · /api/equipe/redefinir (senha temporária nova)   (só administrador)
declare(strict_types=1);
require_once __DIR__ . '/lib/base.php';
require_once __DIR__ . '/lib/armazem.php';
require_once __DIR__ . '/lib/assistente.php';
require_once __DIR__ . '/lib/identidade.php';
require_once __DIR__ . '/lib/aovivo.php';

set_exception_handler(function (Throwable $e) {
    registrar('erro', 'excecao', ['mensagem' => mb_substr($e->getMessage(), 0, 300), 'linha' => $e->getLine()]);
    erro(500, 'INTERNO', 'Algo deu errado aqui. Tente de novo em instantes.');
});

const SCHEMA_RESPOSTAS = 'w7-onboarding-respostas';
const SCHEMA_MAPA = 'w7-mapa-onboarding';
const VERSOES_DIAGNOSTICO = 20;
const VERSOES_ONBOARDING = 10;
const MAX_PASTAS = 200;
const DIAS_BACKUP = 30;

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$caminho = '/' . ltrim((string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/'), '/');
$caminho = rtrim($caminho, '/') ?: '/';

// Assistente das páginas (ADR-012): rotas abertas, de outra origem (modelo.win7.ai, previa.win7.ai), com CORS e limites próprios.
rotas_assistente($metodo, $caminho);

// Escrita só do próprio site: exige o cabeçalho X-Start (um formulário de outro site não consegue mandar) e Origin igual.
if ($metodo !== 'GET') {
    if (($_SERVER['HTTP_X_START'] ?? '') !== '1') erro(403, 'ORIGEM', 'Requisição recusada.');
    $origem = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origem !== '' && parse_url($origem, PHP_URL_HOST) !== explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]) erro(403, 'ORIGEM', 'Requisição recusada.');
}

// ---------------------------------------------------------------- contas e sessões
// Senha temporária (pedido do Viny em 19/11): quem recebe entra com ela e o sistema obriga a criar a própria senha antes
// de qualquer outra coisa. Vale 7 dias. O administrador cria a pessoa já com senha temporária ou redefine a de alguém.
const DIAS_SENHA_TEMPORARIA = 7;
function usuarios(): array { return ler_json('usuarios.json', []); }
function achar_usuario(string $email): ?array { foreach (usuarios() as $u) if ($u['email'] === $email) return $u; return null; }
function usuario_publico(array $u): array { return ['email' => $u['email'], 'nome' => $u['nome'], 'papel' => $u['papel'], 'ativo' => !empty($u['ativo']), 'criado_em' => $u['criado_em'] ?? null, 'ultimoAcesso' => $u['ultimoAcesso'] ?? null, 'trocar_senha' => !empty($u['trocar_senha']), 'dono' => !empty($u['dono'])]; }
function eh_dono(string $email): bool { $u = achar_usuario($email); return $u !== null && !empty($u['dono']); }
/** 12 letras e números sem os que confundem (0/O, 1/l/I), em 3 grupos: fácil de ditar e de digitar. */
function senha_temporaria(): string {
    $a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    $t = '';
    for ($i = 0; $i < 12; $i++) $t .= $a[random_int(0, strlen($a) - 1)];
    return substr($t, 0, 4) . '-' . substr($t, 4, 4) . '-' . substr($t, 8, 4);
}
/** Grava a senha temporária (só o hash), obriga a troca e derruba as sessões abertas da pessoa. Chamar dentro da trava. */
function aplicar_temporaria(array &$u, string $senha): void {
    $u['hash'] = password_hash($senha, PASSWORD_DEFAULT);
    $u['trocar_senha'] = true;
    $u['temporaria_expira'] = agora_ms() + DIAS_SENHA_TEMPORARIA * 86400e3;
    $u['ativo'] = true;
    gravar_json('estado/sessoes.json', array_filter(ler_json('estado/sessoes.json', []), fn($x) => $x['email'] !== $u['email']));
}

/** Convites: só o hash do token fica guardado. O primeiro convite chega pela publicação (convites-semente.json). */
function convites(): array {
    return com_trava(function () {
        $c = ler_json('convites.json', []);
        $semente = ler_json('convites-semente.json', null);
        if (is_array($semente)) {
            foreach ($semente as $h => $x) if (!isset($c[$h])) $c[$h] = $x;
            @unlink(caminho('convites-semente.json'));
        }
        foreach ($c as $h => $x) if (($x['expira'] ?? 0) < agora_ms()) unset($c[$h]);
        gravar_json('convites.json', $c);
        return $c;
    });
}
function convite_do_token(string $token): ?array {
    if (!preg_match('/^[a-f0-9]{40}$/', $token)) return null;
    return convites()[hash('sha256', $token)] ?? null;
}

function sessao(): ?array {
    if (!preg_match('/(?:^|;\s*)' . NOME_COOKIE . '=([a-f0-9]{48})/', (string) ($_SERVER['HTTP_COOKIE'] ?? ''), $m)) return null;
    $chave = hash('sha256', $m[1]);
    $s = ler_json('estado/sessoes.json', [])[$chave] ?? null;
    if (!$s || $s['expira'] < agora_ms()) return null;
    $u = achar_usuario($s['email']);
    if (!$u || empty($u['ativo'])) return null;
    return ['chave' => $chave, 'email' => $u['email'], 'nome' => $u['nome'], 'papel' => $u['papel'], 'trocar_senha' => !empty($u['trocar_senha']), 'dono' => !empty($u['dono'])];
}
function usuario_da_resposta(array $u): array { return ['nome' => $u['nome'], 'papel' => $u['papel'], 'email' => $u['email'], 'trocar_senha' => !empty($u['trocar_senha']), 'dono' => !empty($u['dono'])]; }
function criar_sessao(array $u): string {
    $token = bin2hex(random_bytes(24));
    com_trava(function () use ($token, $u) {
        $s = array_filter(ler_json('estado/sessoes.json', []), fn($v) => $v['expira'] > agora_ms());
        $s[hash('sha256', $token)] = ['email' => $u['email'], 'expira' => agora_ms() + HORAS_SESSAO * 3600e3, 'criada' => agora()];
        gravar_json('estado/sessoes.json', $s);
        $lista = usuarios();
        foreach ($lista as &$x) if ($x['email'] === $u['email']) $x['ultimoAcesso'] = agora();
        unset($x);
        gravar_json('usuarios.json', $lista);
    });
    return NOME_COOKIE . '=' . $token . '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' . (HORAS_SESSAO * 3600) . (eh_https() ? '; Secure' : '');
}
function senha_valida(string $s): bool { return mb_strlen($s) >= 10 && mb_strlen($s) <= 200; }

// ---------------------------------------------------------------- projetos
function etapa_do(array $p): string { return !empty($p['mapa']) ? 'mapeamento' : (!empty($p['onboarding']) ? 'onboarding' : 'diagnostico'); }
function resumo_do(array $p): array {
    $c = $p['diagnostico']['cliente'] ?? [];
    return ['id' => $p['id'], 'slug' => $p['slug'], 'nome' => texto($c['nome'] ?? '', 160), 'cidade' => texto($c['cidade'] ?? '', 80), 'uf' => texto($c['uf'] ?? '', 4),
        'setor' => ($c['setor'] ?? '') === 'geral' ? 'geral' : 'saude', 'etapa' => etapa_do($p), 'modelo' => texto($p['lp_modelo']['url'] ?? ($p['diagnostico']['lp_modelo']['url'] ?? ''), 200),
        'criado_em' => $p['criado_em'], 'criado_por' => $p['criado_por'], 'atualizado_em' => $p['atualizado_em'], 'atualizado_por' => $p['atualizado_por'], 'arquivado' => !empty($p['arquivado']),
        'pasta' => (string) ($p['pasta'] ?? ''), 'versoes' => count($p['versoes'] ?? [])];
}
// pastas para organizar os projetos (pedido do Viny em 18/11): só nome; o projeto guarda o id da pasta
function pastas(): array { return ler_json('pastas.json', []); }
function achar_pasta(string $id): ?array { foreach (pastas() as $x) if ($x['id'] === $id) return $x; return null; }
function nome_pasta_valido(string $nome): string {
    $nome = texto($nome, 60);
    if ($nome === '') erro(400, 'PASTA', 'Dê um nome para a pasta.');
    return $nome;
}
function pasta_repetida(string $nome, string $exceto = ''): bool {
    foreach (pastas() as $x) if ($x['id'] !== $exceto && mb_strtolower($x['nome']) === mb_strtolower($nome)) return true;
    return false;
}
/** 12 letras e números: o endereço do modelo (https://modelo.win7.ai/m/<token>/), igual ao do cliente.mjs. */
function token_modelo(): string { $a = 'abcdefghijklmnopqrstuvwxyz0123456789'; $t = ''; for ($i = 0; $i < 12; $i++) $t .= $a[random_int(0, 35)]; return $t; }
/** Travas do modelo da reunião (ADR-006) conferidas de novo aqui: o navegador pode ter sido mexido. */
function modelo_recusado(string $html): string {
    if ($html === '' || strlen($html) > 2500000) return 'Página vazia ou grande demais.';
    if (!str_contains($html, 'class="faixa-modelo"') || !str_contains($html, 'Modelo para aprovação')) return 'Falta a faixa de modelo para aprovação.';
    if (!preg_match('/<meta name="robots" content="noindex/', $html)) return 'Falta noindex.';
    if (!preg_match('/<meta name="w7-modelo" content="elegante · /', $html)) return 'Página fora do modelo elegante.';
    if (preg_match('/googletagmanager|gtag\(|fbq\(|connect\.facebook|clarity\.ms|data-win7-form|win7-form\.js|wa\.me\/|api\.whatsapp\.com|href="tel:|<iframe|<object|<embed|<base[\s>]/i', $html)) return 'Modelo com rastreamento, WhatsApp, telefone ou conteúdo de fora.';
    if (preg_match('/<form(?![^>]*data-modelo)[^>]*>/i', $html)) return 'Formulário sem a marca de modelo.';
    if (preg_match('/\ssrc="https?:/i', $html)) return 'Mídia de fora no modelo.';
    return '';
}
function quando_br(string $iso): string { $t = strtotime($iso); return $t ? date('d/m/Y H:i', $t) : $iso; }
function ler_projeto(string $id): ?array { return preg_match('/^[a-f0-9]{16}$/', $id) ? ler_json('projetos/' . $id . '.json', null) : null; }
/** Grava o projeto, o índice e a cópia do dia (backup: um arquivo por projeto por dia, 30 dias). Chamar dentro da trava. */
function gravar_projeto(array $p): void {
    gravar_json('projetos/' . $p['id'] . '.json', $p);
    $indice = array_values(array_filter(ler_json('projetos/indice.json', []), fn($x) => $x['id'] !== $p['id']));
    array_unshift($indice, resumo_do($p));
    gravar_json('projetos/indice.json', $indice);
    gravar_json('backups/' . date('Y-m-d') . '/' . $p['id'] . '.json', $p);
    if (mt_rand(1, 20) === 1) foreach (glob(DADOS . '/backups/*', GLOB_ONLYDIR) ?: [] as $d) {
        if (preg_match('/(\d{4}-\d{2}-\d{2})$/', $d, $m) && strtotime($m[1]) < time() - DIAS_BACKUP * 86400) { array_map('unlink', glob($d . '/*') ?: []); @rmdir($d); }
    }
}
function anotar(array &$p, array $s, string $acao, bool $agrupar = false): void {
    $h = $p['historico'] ?? [];
    $ultimo = $h[0] ?? null;
    // respostas do onboarding salvam a cada clique: a mesma pessoa, a mesma ação, em 15 minutos, vira uma linha só
    if ($agrupar && $ultimo && $ultimo['acao'] === $acao && $ultimo['quem'] === $s['nome'] && strtotime($ultimo['quando']) > time() - 900) { $h[0]['quando'] = agora(); }
    else array_unshift($h, ['quando' => agora(), 'quem' => $s['nome'], 'acao' => $acao]);
    $p['historico'] = array_slice($h, 0, 300);
    $p['atualizado_em'] = agora(); $p['atualizado_por'] = $s['nome'];
}

// conta semeada pela publicação (--admin-temporario): troca a conta de mesmo e-mail e obriga a criar a senha no 1º acesso
if (is_file(caminho('usuarios-semente.json'))) com_trava(function () {
    $semente = ler_json('usuarios-semente.json', []);
    @unlink(caminho('usuarios-semente.json'));
    if (!is_array($semente)) return;
    $lista = usuarios();
    foreach ($semente as $n) {
        if (!is_array($n) || !filter_var($n['email'] ?? '', FILTER_VALIDATE_EMAIL)) continue;
        $email = mb_strtolower($n['email']);
        // {"email": x, "desativar": true}: tira o acesso (a conta fica, desativada) e derruba as sessões
        if (!empty($n['desativar'])) {
            foreach ($lista as &$x) if ($x['email'] === $email) { $x['ativo'] = false; unset($x['trocar_senha'], $x['temporaria_expira']); }
            unset($x);
            gravar_json('estado/sessoes.json', array_filter(ler_json('estado/sessoes.json', []), fn($v) => $v['email'] !== $email));
            registrar('info', 'conta_desativada_publicacao', ['email' => $email]);
            continue;
        }
        if (!preg_match('/^\$2y\$/', (string) ($n['hash'] ?? ''))) continue;
        $lista = array_values(array_filter($lista, fn($x) => $x['email'] !== $email));
        // super admin (dono): administrador que só ele mesmo altera; nenhum outro administrador desativa nem redefine a senha dele
        if (!empty($n['dono'])) foreach ($lista as &$x) unset($x['dono']);
        unset($x);
        $lista[] = ['email' => $email, 'nome' => texto($n['nome'] ?? 'Administrador', 80), 'papel' => ($n['papel'] ?? '') === 'equipe' && empty($n['dono']) ? 'equipe' : 'admin', 'dono' => !empty($n['dono']), 'hash' => $n['hash'], 'ativo' => true,
            'trocar_senha' => true, 'temporaria_expira' => agora_ms() + DIAS_SENHA_TEMPORARIA * 86400e3, 'criado_em' => agora(), 'convidado_por' => 'publicação', 'ultimoAcesso' => null];
        gravar_json('estado/sessoes.json', array_filter(ler_json('estado/sessoes.json', []), fn($x) => $x['email'] !== $email));
        registrar('info', 'conta_semeada', ['email' => $email]);
    }
    gravar_json('usuarios.json', $lista);
});

// ---------------------------------------------------------------- rotas abertas
if ($metodo === 'GET' && $caminho === '/api/saude') {
    $ok = @file_put_contents(caminho('.saude'), agora()) !== false;
    enviar($ok ? 200 : 503, ['ok' => $ok, 'quando' => agora()]);
}

if ($metodo === 'POST' && $caminho === '/api/entrar') {
    $c = ler_corpo(2000);
    $ip = ip_visitante();
    $email = mb_strtolower(texto($c['email'] ?? '', 160));
    $chaveIp = 'login:' . $ip; $chaveConta = 'login-conta:' . $email; $chaveEspera = $email . '|' . $ip;
    $e = ler_json('estado/esperas.json', [])[$chaveEspera] ?? null;
    $espera = $e && $e['ate'] > agora_ms() ? (int) ceil(($e['ate'] - agora_ms()) / 1000) : 0;
    if ($espera) erro(429, 'ESPERA', 'Aguarde ' . $espera . ' s para tentar de novo.', ['esperaSegundos' => $espera]);
    if (!cabe($chaveIp, 8, 900000)) erro(429, 'LIMITE', 'Muitas tentativas. Espere 15 minutos.');
    if (!cabe($chaveConta, 20, 3600000)) { devolver($chaveIp); erro(429, 'LIMITE', 'Muitas tentativas. Espere 15 minutos.'); }
    $u = achar_usuario($email);
    // sem conta, confere contra um hash qualquer: o tempo de resposta não revela se o e-mail existe
    $confere = password_verify((string) ($c['senha'] ?? ''), $u['hash'] ?? '$2y$10$abcdefghijklmnopqrstuuJmK5m3nLqG7d1Q2wR4tY6uI8oP0aSdF');
    if (!$u || !$confere || empty($u['ativo'])) {
        com_trava(function () use ($chaveEspera) {
            $es = ler_json('estado/esperas.json', []);
            $x = $es[$chaveEspera] ?? ['falhas' => 0, 'ate' => 0];
            $x['falhas']++;
            $x['ate'] = agora_ms() + min(30, 2 ** ($x['falhas'] - 1)) * 1000;
            $es[$chaveEspera] = $x;
            foreach ($es as $k => $v) if (agora_ms() - $v['ate'] > 9e5) unset($es[$k]);
            gravar_json('estado/esperas.json', $es);
        });
        registrar('aviso', 'login_recusado', ['ip' => $ip]);
        erro(401, 'ACESSO', 'E-mail ou senha incorretos.');
    }
    com_trava(function () use ($chaveEspera) { $es = ler_json('estado/esperas.json', []); unset($es[$chaveEspera]); gravar_json('estado/esperas.json', $es); });
    devolver($chaveIp); devolver($chaveConta);
    if (!empty($u['trocar_senha']) && ($u['temporaria_expira'] ?? 0) < agora_ms()) erro(401, 'TEMPORARIA_VENCIDA', 'A senha temporária venceu. Peça outra ao administrador.');
    if (password_needs_rehash($u['hash'], PASSWORD_DEFAULT)) com_trava(function () use ($u, $c) { $l = usuarios(); foreach ($l as &$x) if ($x['email'] === $u['email']) $x['hash'] = password_hash((string) $c['senha'], PASSWORD_DEFAULT); unset($x); gravar_json('usuarios.json', $l); });
    enviar(200, usuario_da_resposta($u), ['Set-Cookie' => criar_sessao($u)]);
}

if ($metodo === 'POST' && $caminho === '/api/convite/ver') {
    if (!cabe('convite:' . ip_visitante(), 30, 900000)) erro(429, 'LIMITE', 'Muitas tentativas. Espere 15 minutos.');
    $cv = convite_do_token(texto(ler_corpo(500)['token'] ?? '', 60));
    if (!$cv) erro(404, 'CONVITE', 'Convite inválido ou vencido. Peça um novo ao administrador.');
    enviar(200, ['email' => $cv['email'], 'nome' => $cv['nome'], 'papel' => $cv['papel']]);
}

if ($metodo === 'POST' && $caminho === '/api/convite/aceitar') {
    if (!cabe('convite:' . ip_visitante(), 30, 900000)) erro(429, 'LIMITE', 'Muitas tentativas. Espere 15 minutos.');
    $c = ler_corpo(2000);
    $token = texto($c['token'] ?? '', 60);
    $senha = (string) ($c['senha'] ?? '');
    $nome = texto($c['nome'] ?? '', 80);
    if (!senha_valida($senha)) erro(400, 'SENHA', 'A senha precisa ter pelo menos 10 caracteres.');
    // traz o convite da publicação (semente), se houver; fora da trava de baixo
    $previo = convite_do_token($token);
    if (!$previo) erro(404, 'CONVITE', 'Convite inválido ou vencido. Peça um novo ao administrador.');
    // convite do primeiro administrador sai sem e-mail (quem publica não precisa saber): a pessoa escreve o dela
    $emailLivre = '';
    if (($previo['email'] ?? '') === '') {
        $emailLivre = mb_strtolower(texto($c['email'] ?? '', 160));
        if (!filter_var($emailLivre, FILTER_VALIDATE_EMAIL)) erro(400, 'EMAIL', 'Escreva um e-mail válido.');
        $ja = achar_usuario($emailLivre);
        if ($ja && !empty($ja['ativo'])) erro(409, 'CONTA', 'Esse e-mail já tem conta ativa: entre com ele.');
    }
    $u = com_trava(function () use ($token, $senha, $nome, $emailLivre) {
        $todos = ler_json('convites.json', []);
        $h = hash('sha256', $token);
        $cv = $todos[$h] ?? null;
        if (!preg_match('/^[a-f0-9]{40}$/', $token) || !$cv || $cv['expira'] < agora_ms()) return null;
        if ($cv['email'] === '') $cv['email'] = $emailLivre;
        $lista = array_values(array_filter(usuarios(), fn($x) => $x['email'] !== $cv['email']));
        $u = ['email' => $cv['email'], 'nome' => $nome ?: $cv['nome'], 'papel' => $cv['papel'], 'hash' => password_hash($senha, PASSWORD_DEFAULT), 'ativo' => true, 'criado_em' => agora(), 'convidado_por' => $cv['criado_por'] ?? '', 'ultimoAcesso' => null];
        $lista[] = $u;
        gravar_json('usuarios.json', $lista);
        unset($todos[$h]);
        gravar_json('convites.json', $todos);
        return $u;
    });
    if (!$u) erro(404, 'CONVITE', 'Convite inválido ou vencido. Peça um novo ao administrador.');
    registrar('info', 'conta_criada', ['email' => $u['email'], 'papel' => $u['papel']]);
    enviar(200, ['nome' => $u['nome'], 'papel' => $u['papel'], 'email' => $u['email']], ['Set-Cookie' => criar_sessao($u)]);
}

// ---------------------------------------------------------------- daqui para baixo, só com sessão
$s = sessao();
if ($metodo === 'POST' && $caminho === '/api/sair') {
    if ($s) com_trava(function () use ($s) { $x = ler_json('estado/sessoes.json', []); unset($x[$s['chave']]); gravar_json('estado/sessoes.json', $x); });
    enviar(200, ['ok' => true], ['Set-Cookie' => NOME_COOKIE . '=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0']);
}
// a tela do start pergunta na abertura se já há sessão: resposta 200 nos dois casos (sem erro no console do navegador)
if ($metodo === 'GET' && $caminho === '/api/sessao') enviar(200, ['usuario' => $s ? usuario_da_resposta($s) : null]);
if (!$s) erro(401, 'SEM_SESSAO', 'Entre para continuar.');
if ($metodo === 'GET' && $caminho === '/api/eu') enviar(200, usuario_da_resposta($s));

// ---------------------------------------------------------------- tutoriais (14/12, pedido do Viny): só para quem entrou
// Os vídeos ficam em start-cerebro-dados/tutoriais (fora da pasta pública) e passam por aqui, com a sessão conferida.
if ($metodo === 'GET' && $caminho === '/api/tutoriais') {
    $l = ler_json('tutoriais/lista.json', []);
    enviar(200, ['tutoriais' => is_array($l['videos'] ?? null) ? $l['videos'] : [], 'versao' => (string) ($l['versao'] ?? '')]);
}
if ($metodo === 'GET' && preg_match('#^/api/tutoriais/arquivo/([0-9]{2}-[a-z0-9-]+\.(mp4|jpg|vtt))$#', $caminho, $mt)) {
    $arq = caminho('tutoriais/' . $mt[1]);
    // o vídeo sai do Mac Mini (ADR-021); com o Mac fora do ar, sai daqui enquanto houver o arquivo
    if ($mt[2] === 'mp4' && ($destino = armazem_endereco('tutoriais/' . $mt[1]))) {
        http_response_code(302); cabecalhos(['Location' => $destino, 'Cache-Control' => 'no-store']); exit;
    }
    if (!is_file($arq)) erro(404, 'TUTORIAL', 'Vídeo indisponível agora. Tente de novo em alguns minutos.');
    $tam = filesize($arq);
    $tipo = ['mp4' => 'video/mp4', 'jpg' => 'image/jpeg', 'vtt' => 'text/vtt; charset=utf-8'][$mt[2]];
    $ini = 0; $fim = $tam - 1;
    header('Accept-Ranges: bytes');
    header('Cache-Control: private, max-age=86400');
    header('X-Content-Type-Options: nosniff');
    if (preg_match('/^bytes=(\d*)-(\d*)$/', (string) ($_SERVER['HTTP_RANGE'] ?? ''), $r)) {
        if ($r[1] === '' && $r[2] !== '') { $ini = max(0, $tam - (int) $r[2]); }
        else { $ini = (int) $r[1]; if ($r[2] !== '') $fim = min($fim, (int) $r[2]); }
        if ($ini > $fim || $ini >= $tam) { header('Content-Range: bytes */' . $tam); http_response_code(416); exit; }
        http_response_code(206);
        header('Content-Range: bytes ' . $ini . '-' . $fim . '/' . $tam);
    }
    header('Content-Type: ' . $tipo);
    header('Content-Length: ' . ($fim - $ini + 1));
    @set_time_limit(0);
    while (ob_get_level()) ob_end_clean();
    $h = fopen($arq, 'rb'); fseek($h, $ini); $falta = $fim - $ini + 1;
    while ($falta > 0 && !feof($h)) { $b = fread($h, min(1048576, $falta)); echo $b; flush(); $falta -= strlen($b); }
    fclose($h);
    exit;
}

// trocar a própria senha: obrigatório depois da temporária, e a qualquer hora pelo menu da conta
if ($metodo === 'POST' && $caminho === '/api/senha') {
    if (!cabe('senha:' . $s['email'], 10, 900000)) erro(429, 'LIMITE', 'Muitas tentativas. Espere 15 minutos.');
    $c = ler_corpo(2000);
    $atual = (string) ($c['atual'] ?? ''); $nova = (string) ($c['nova'] ?? '');
    if (!senha_valida($nova)) erro(400, 'SENHA', 'A senha nova precisa ter pelo menos 10 caracteres.');
    if ($nova === $atual) erro(400, 'SENHA', 'A senha nova precisa ser diferente da atual.');
    $r = com_trava(function () use ($s, $atual, $nova) {
        $lista = usuarios();
        foreach ($lista as &$x) {
            if ($x['email'] !== $s['email']) continue;
            if (!password_verify($atual, $x['hash'])) return 'errada';
            $x['hash'] = password_hash($nova, PASSWORD_DEFAULT);
            unset($x['trocar_senha'], $x['temporaria_expira']);
            $x['senha_trocada_em'] = agora();
            // as outras sessões da pessoa caem; esta continua
            gravar_json('estado/sessoes.json', array_filter(ler_json('estado/sessoes.json', []), fn($v, $k) => $v['email'] !== $s['email'] || $k === $s['chave'], ARRAY_FILTER_USE_BOTH));
            $u = $x;
            unset($x);
            gravar_json('usuarios.json', $lista);
            return $u;
        }
        return 'sumiu';
    });
    if ($r === 'errada') erro(400, 'SENHA_ATUAL', 'A senha atual não confere.');
    if (!is_array($r)) erro(404, 'CONTA', 'Conta não encontrada.');
    devolver('senha:' . $s['email']);
    registrar('info', 'senha_trocada', ['email' => $s['email']]);
    enviar(200, usuario_da_resposta($r));
}
// com a senha temporária, nada além de sair e trocar a senha
if (!empty($s['trocar_senha']) && $caminho !== '/api/sair') erro(403, 'TROCAR_SENHA', 'Crie a sua senha para continuar.');

// lista de projetos (o mais recente primeiro); os arquivados vêm com ?arquivados=1
if ($metodo === 'GET' && $caminho === '/api/projetos') {
    $todos = ler_json('projetos/indice.json', []);
    $comArquivados = ($_GET['arquivados'] ?? '') === '1';
    enviar(200, ['projetos' => array_values(array_filter($todos, fn($x) => $comArquivados || empty($x['arquivado'])))]);
}

// salvar o diagnóstico: cria o projeto ou atualiza o mesmo cliente (pelo id ou pelo nome)
if ($metodo === 'POST' && $caminho === '/api/projetos') {
    $c = ler_corpo(6 * 1024 * 1024);
    $diag = $c['diagnostico'] ?? null;
    if (!is_array($diag) || !is_array($diag['cliente'] ?? null) || texto($diag['cliente']['nome'] ?? '', 160) === '') erro(400, 'DIAGNOSTICO', 'O diagnóstico precisa ter o nome do cliente.');
    $logo = (string) ($c['logo'] ?? '');
    if ($logo !== '' && !preg_match('#^data:image/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$#', $logo)) erro(400, 'LOGO', 'Logo em formato não aceito.');
    $id = texto($c['id'] ?? '', 16);
    // pasta escolhida no botão Salvar ('' tira da pasta); sem a chave, fica onde está
    $temPasta = array_key_exists('pasta', $c);
    $pasta = $temPasta ? texto($c['pasta'] ?? '', 12) : '';
    if ($pasta !== '' && !achar_pasta($pasta)) erro(400, 'PASTA', 'Essa pasta não existe mais. Escolha outra.');
    // "Abrir esta versão" + Salvar: volta o projeto para uma versão anterior (a atual vira versão também)
    $versaoDe = texto($c['versao_de'] ?? '', 40);
    $r = com_trava(function () use ($diag, $logo, $id, $s, $temPasta, $pasta, $versaoDe) {
        $slug = slug_de($diag['cliente']['nome']);
        $p = $id !== '' ? ler_projeto($id) : null;
        // o id só vale para o mesmo cliente: outro bloco colado na mesma página nunca grava por cima de outro projeto
        if ($p && ($p['slug'] !== $slug || !empty($p['arquivado']))) $p = null;
        if (!$p) foreach (ler_json('projetos/indice.json', []) as $x) if ($x['slug'] === $slug && empty($x['arquivado'])) { $p = ler_projeto($x['id']); break; }
        $novo = !$p;
        $mudou = $novo || json_encode($p['diagnostico'] ?? null) !== json_encode($diag);
        if ($novo) $p = ['id' => novo_id(), 'slug' => $slug, 'criado_em' => agora(), 'criado_por' => $s['nome'], 'versoes' => [], 'historico' => []];
        elseif ($mudou) {
            $p['versoes'] = array_slice(array_merge([['quando' => $p['atualizado_em'] ?? agora(), 'quem' => $p['atualizado_por'] ?? '', 'diagnostico' => $p['diagnostico']]], $p['versoes'] ?? []), 0, VERSOES_DIAGNOSTICO);
        }
        $p['slug'] = $slug;
        $p['diagnostico'] = $diag;
        if ($logo !== '') $p['logo'] = $logo; else unset($p['logo']);
        $antes = (string) ($p['pasta'] ?? '');
        if ($temPasta) { if ($pasta === '') unset($p['pasta']); else $p['pasta'] = $pasta; }
        anotar($p, $s, $novo ? 'diagnóstico criado' : ($versaoDe !== '' && $mudou ? 'voltou para a versão de ' . quando_br($versaoDe) : ($mudou ? 'diagnóstico atualizado' : 'diagnóstico salvo')));
        if ($temPasta && $antes !== $pasta) anotar($p, $s, $pasta === '' ? 'tirado da pasta' : 'guardado na pasta ' . (achar_pasta($pasta)['nome'] ?? ''));
        gravar_projeto($p);
        return ['id' => $p['id'], 'novo' => $novo, 'atualizado_em' => $p['atualizado_em'], 'pasta' => (string) ($p['pasta'] ?? '')];
    });
    registrar('info', 'diagnostico_salvo', ['id' => $r['id'], 'quem' => $s['email']]);
    enviar(200, $r);
}

if (preg_match('#^/api/projetos/([a-f0-9]{16})(?:/(onboarding|mapa|pasta|arquivar|modelo|identidade|aovivo))?$#', $caminho, $m)) {
    [$tudo, $id] = $m; $parte = $m[2] ?? '';
    if ($metodo === 'GET' && $parte === '') {
        $p = ler_projeto($id);
        if (!$p) erro(404, 'PROJETO', 'Projeto não encontrado.');
        // as versões anteriores só vêm inteiras com ?versoes=1 (rede de segurança, não o dia a dia)
        if (($_GET['versoes'] ?? '') !== '1') foreach (['versoes', 'versoes_onboarding'] as $k) $p[$k] = array_map(fn($v) => ['quando' => $v['quando'] ?? '', 'quem' => $v['quem'] ?? ''], $p[$k] ?? []);
        enviar(200, $p);
    }
    if ($metodo === 'POST' && $parte === 'aovivo') rota_aovivo($id, $s);
    if ($metodo === 'PUT' && ($parte === 'onboarding' || $parte === 'mapa')) {
        $c = ler_corpo(3 * 1024 * 1024);
        $valor = $parte === 'onboarding' ? ($c['respostas'] ?? null) : ($c['dados'] ?? null);
        $schema = $parte === 'onboarding' ? SCHEMA_RESPOSTAS : SCHEMA_MAPA;
        if (!is_array($valor) || ($valor['schema'] ?? '') !== $schema) erro(400, 'FORMATO', 'Formato desconhecido.');
        // várias pessoas no mesmo onboarding (ADR-015): a aba manda só as chaves que mudaram nela ("partes")
        $aba = aovivo_aba_valida($c['aba'] ?? '');
        $chaves = null;
        if (array_key_exists('partes', $c)) {
            if (!is_array($c['partes']) || count($c['partes']) > 60) erro(400, 'FORMATO', 'Partes inválidas.');
            $chaves = array_values(array_unique(array_filter($c['partes'], fn($k) => is_string($k) && preg_match('/^[a-z_]{1,40}$/', $k) && $k !== 'schema')));
        }
        $r = com_trava(function () use ($id, $parte, $valor, $s, $aba, $chaves) {
            $p = ler_projeto($id);
            if (!$p || !empty($p['arquivado'])) return null;
            $extra = [];
            if ($parte === 'onboarding') {
                $ant = $p['onboarding'] ?? null;
                $junto = aovivo_juntar($id, $ant['respostas'] ?? null, $valor, $chaves, $aba);
                if ($junto === 'acompanhado') return 'acompanhado';
                // cada sessão de onboarding (outra pessoa, ou 15 minutos parado) guarda a anterior: "Apagar respostas" nunca perde nada
                if ($ant && (($ant['atualizado_por'] ?? '') !== $s['nome'] || strtotime($ant['atualizado_em']) < time() - 900))
                    $p['versoes_onboarding'] = array_slice(array_merge([['quando' => $ant['atualizado_em'], 'quem' => $ant['atualizado_por'] ?? '', 'respostas' => $ant['respostas']]], $p['versoes_onboarding'] ?? []), 0, VERSOES_ONBOARDING);
                $anterior = (int) ($ant['versao'] ?? 0);
                $p['onboarding'] = ['respostas' => $junto['respostas'], 'atualizado_em' => agora(), 'atualizado_por' => $s['nome'], 'versao' => $anterior + 1];
                anotar($p, $s, 'onboarding', true);
                aovivo_nova_versao($id, $anterior + 1);
                $extra = ['versao' => $anterior + 1, 'anterior' => $anterior, 'recusadas' => (object) $junto['recusadas']];
            }
            else { $p['mapa'] = ['dados' => $valor, 'gerado_em' => agora(), 'gerado_por' => $s['nome']]; anotar($p, $s, 'mapeamento gerado'); }
            gravar_projeto($p);
            return ['ok' => true, 'atualizado_em' => $p['atualizado_em']] + $extra;
        });
        if ($r === 'acompanhado') erro(409, 'ACOMPANHADO', 'Outra pessoa está neste onboarding agora: só dá para trocar todas as respostas quando ela sair.');
        if (!$r) erro(404, 'PROJETO', 'Projeto não encontrado.');
        enviar(200, $r);
    }
    if ($metodo === 'PUT' && $parte === 'pasta') {
        $pasta = texto(ler_corpo(500)['pasta'] ?? '', 12);
        if ($pasta !== '' && !achar_pasta($pasta)) erro(400, 'PASTA', 'Essa pasta não existe mais. Escolha outra.');
        $ok = com_trava(function () use ($id, $pasta, $s) {
            $p = ler_projeto($id);
            if (!$p) return false;
            if ((string) ($p['pasta'] ?? '') === $pasta) return true;
            if ($pasta === '') unset($p['pasta']); else $p['pasta'] = $pasta;
            anotar($p, $s, $pasta === '' ? 'tirado da pasta' : 'guardado na pasta ' . (achar_pasta($pasta)['nome'] ?? ''));
            gravar_projeto($p);
            return true;
        });
        if (!$ok) erro(404, 'PROJETO', 'Projeto não encontrado.');
        enviar(200, ['ok' => true, 'pasta' => $pasta]);
    }
    // identidade visual da logo (ADR-014): o Gerador pede antes de montar a página modelo
    if ($metodo === 'POST' && $parte === 'identidade') rota_identidade($id, $s);
    // LP modelo da reunião (ADR-012): o Gerador monta no navegador, o servidor confere as travas e publica em modelo.win7.ai
    if ($metodo === 'POST' && $parte === 'modelo') {
        if (!cabe('modelo:' . $s['email'], 40, 3600000)) erro(429, 'LIMITE', 'Muitas publicações seguidas. Espere alguns minutos.');
        $c = ler_corpo(3 * 1024 * 1024);
        $html = (string) ($c['html'] ?? '');
        $motivo = modelo_recusado($html);
        if ($motivo !== '') erro(400, 'MODELO', $motivo);
        $cfg = ler_json('config.json', []);
        $raiz = rtrim((string) ($cfg['modelo_raiz'] ?? ''), '/');
        if ($raiz === '' || !is_dir($raiz)) erro(503, 'MODELO', 'A publicação do modelo não está configurada no servidor.');
        $contexto = array_merge(ia_limpar_contexto($c['contexto'] ?? null), ['modo' => 'modelo']);
        $segmento = texto($c['segmento'] ?? '', 40);
        $r = com_trava(function () use ($id, $html, $contexto, $segmento, $s, $raiz, $cfg) {
            $p = ler_projeto($id);
            if (!$p || !empty($p['arquivado'])) return null;
            // o mesmo endereço em todas as publicações do cliente (o do cliente.mjs, se já houver)
            $token = (string) ($p['lp_modelo']['token'] ?? '');
            if (!preg_match('/^[a-z0-9]{12}$/', $token) && preg_match('#/m/([a-z0-9]{12})/#', (string) ($p['diagnostico']['lp_modelo']['url'] ?? ''), $mm)) $token = $mm[1];
            if (!preg_match('/^[a-z0-9]{12}$/', $token)) $token = token_modelo();
            $pasta = $raiz . '/m/' . $token;
            if (!is_dir($pasta) && !@mkdir($pasta, 0755, true)) throw new RuntimeException('não criou a pasta do modelo');
            $tmp = $pasta . '/index.html.' . bin2hex(random_bytes(4)) . '.tmp';
            if (file_put_contents($tmp, str_replace('__W7PAGINA__', $token, $html)) === false) throw new RuntimeException('não gravou o modelo');
            @chmod($tmp, 0644);
            rename($tmp, $pasta . '/index.html');
            gravar_json('assistente/' . $token . '.json', ['projeto' => $id, 'contexto' => $contexto, 'atualizado_em' => agora()]);
            $url = rtrim((string) ($cfg['modelo_url'] ?? 'https://modelo.win7.ai'), '/') . '/m/' . $token . '/';
            $p['lp_modelo'] = ['token' => $token, 'url' => $url, 'modelo' => 'elegante', 'segmento' => $segmento, 'publicado_em' => agora(), 'publicado_por' => $s['nome']];
            anotar($p, $s, 'página modelo publicada', true);
            gravar_projeto($p);
            return ['url' => $url, 'publicado_em' => $p['lp_modelo']['publicado_em']];
        });
        if (!$r) erro(404, 'PROJETO', 'Projeto não encontrado.');
        registrar('info', 'modelo_publicado', ['id' => $id, 'quem' => $s['email']]);
        enviar(200, $r);
    }
    // arquivar tira da lista principal e nunca apaga; qualquer pessoa da equipe arquiva e desarquiva (fica no histórico)
    if ($metodo === 'POST' && $parte === 'arquivar') {
        $arquivar = !empty(ler_corpo(500)['arquivar']);
        $ok = com_trava(function () use ($id, $arquivar, $s) {
            $p = ler_projeto($id);
            if (!$p) return false;
            $p['arquivado'] = $arquivar;
            anotar($p, $s, $arquivar ? 'arquivado' : 'desarquivado');
            gravar_projeto($p);
            return true;
        });
        if (!$ok) erro(404, 'PROJETO', 'Projeto não encontrado.');
        enviar(200, ['ok' => true]);
    }
}

// ---------------------------------------------------------------- pastas (toda a equipe organiza)
if ($metodo === 'GET' && $caminho === '/api/pastas') enviar(200, ['pastas' => pastas()]);
if ($metodo === 'POST' && $caminho === '/api/pastas') {
    $nome = nome_pasta_valido((string) (ler_corpo(1000)['nome'] ?? ''));
    $r = com_trava(function () use ($nome, $s) {
        $todas = pastas();
        if (pasta_repetida($nome)) return 'repetida';
        if (count($todas) >= MAX_PASTAS) return 'cheio';
        $nova = ['id' => bin2hex(random_bytes(6)), 'nome' => $nome, 'criada_em' => agora(), 'criada_por' => $s['nome']];
        $todas[] = $nova;
        usort($todas, fn($a, $b) => strcasecmp($a['nome'], $b['nome']));
        gravar_json('pastas.json', $todas);
        return $nova;
    });
    if ($r === 'repetida') erro(409, 'PASTA', 'Já existe uma pasta com esse nome.');
    if ($r === 'cheio') erro(400, 'PASTA', 'Limite de pastas atingido.');
    registrar('info', 'pasta_criada', ['nome' => $nome, 'quem' => $s['email']]);
    enviar(200, $r);
}
if (preg_match('#^/api/pastas/([a-f0-9]{12})/(renomear|apagar)$#', $caminho, $m) && $metodo === 'POST') {
    [$tudo, $pid, $acao] = $m;
    $nome = $acao === 'renomear' ? nome_pasta_valido((string) (ler_corpo(1000)['nome'] ?? '')) : '';
    $r = com_trava(function () use ($pid, $acao, $nome) {
        $todas = pastas();
        $i = array_search($pid, array_column($todas, 'id'), true);
        if ($i === false) return 'sumiu';
        if ($acao === 'renomear') {
            if (pasta_repetida($nome, $pid)) return 'repetida';
            $todas[$i]['nome'] = $nome;
            usort($todas, fn($a, $b) => strcasecmp($a['nome'], $b['nome']));
        } else {
            // só apaga pasta vazia (contando os arquivados): projeto nunca fica órfão
            foreach (ler_json('projetos/indice.json', []) as $x) if (($x['pasta'] ?? '') === $pid) return 'ocupada';
            array_splice($todas, $i, 1);
        }
        gravar_json('pastas.json', array_values($todas));
        return 'ok';
    });
    if ($r === 'sumiu') erro(404, 'PASTA', 'Pasta não encontrada.');
    if ($r === 'repetida') erro(409, 'PASTA', 'Já existe uma pasta com esse nome.');
    if ($r === 'ocupada') erro(409, 'PASTA', 'A pasta tem projetos. Mova os projetos antes de apagar.');
    enviar(200, ['ok' => true]);
}

// ---------------------------------------------------------------- equipe (só administrador)
if (str_starts_with($caminho, '/api/equipe')) {
    if ($s['papel'] !== 'admin') erro(403, 'PAPEL', 'Só o administrador gerencia a equipe.');
    if ($metodo === 'GET' && $caminho === '/api/equipe') {
        $pend = array_values(array_map(fn($x) => ['email' => $x['email'], 'nome' => $x['nome'], 'papel' => $x['papel'], 'expira' => $x['expira'], 'criado_por' => $x['criado_por'] ?? ''], convites()));
        enviar(200, ['usuarios' => array_map('usuario_publico', usuarios()), 'convites' => $pend]);
    }
    if ($metodo === 'POST' && $caminho === '/api/equipe/convites') {
        $c = ler_corpo(2000);
        $email = mb_strtolower(texto($c['email'] ?? '', 160));
        $nome = texto($c['nome'] ?? '', 80);
        $papel = ($c['papel'] ?? '') === 'admin' ? 'admin' : 'equipe';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro(400, 'EMAIL', 'E-mail inválido.');
        if ($nome === '') erro(400, 'NOME', 'Informe o nome da pessoa.');
        $existe = achar_usuario($email);
        if ($existe && !empty($existe['ativo'])) erro(409, 'CONTA', 'Essa pessoa já tem conta ativa.');
        if ($existe && !empty($existe['dono'])) erro(409, 'CONTA', 'Esse e-mail é do super admin.');
        $token = bin2hex(random_bytes(20));
        com_trava(function () use ($token, $email, $nome, $papel, $s) {
            $todos = array_filter(ler_json('convites.json', []), fn($x) => $x['email'] !== $email);
            $todos[hash('sha256', $token)] = ['email' => $email, 'nome' => $nome, 'papel' => $papel, 'expira' => agora_ms() + 7 * 86400e3, 'criado_por' => $s['nome']];
            gravar_json('convites.json', $todos);
        });
        $host = preg_replace('/[^a-z0-9.:-]/i', '', (string) ($_SERVER['HTTP_HOST'] ?? 'start.win7.ai'));
        registrar('info', 'convite_criado', ['para' => $email, 'por' => $s['email']]);
        enviar(200, ['link' => (eh_https() ? 'https' : 'http') . '://' . $host . '/#convite=' . $token, 'expira_em_dias' => 7]);
    }
    if ($metodo === 'POST' && $caminho === '/api/equipe/usuarios') {
        $c = ler_corpo(2000);
        $email = mb_strtolower(texto($c['email'] ?? '', 160));
        $nome = texto($c['nome'] ?? '', 80);
        $papel = ($c['papel'] ?? '') === 'admin' ? 'admin' : 'equipe';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro(400, 'EMAIL', 'E-mail inválido.');
        if ($nome === '') erro(400, 'NOME', 'Informe o nome da pessoa.');
        $senha = senha_temporaria();
        $r = com_trava(function () use ($email, $nome, $papel, $senha, $s) {
            $lista = usuarios();
            foreach ($lista as $x) if ($x['email'] === $email && (!empty($x['ativo']) || !empty($x['dono']))) return 'existe';
            $lista = array_values(array_filter($lista, fn($x) => $x['email'] !== $email));
            $u = ['email' => $email, 'nome' => $nome, 'papel' => $papel, 'criado_em' => agora(), 'convidado_por' => $s['nome'], 'ultimoAcesso' => null];
            aplicar_temporaria($u, $senha);
            $lista[] = $u;
            gravar_json('usuarios.json', $lista);
            gravar_json('convites.json', array_filter(ler_json('convites.json', []), fn($x) => $x['email'] !== $email));
            return 'ok';
        });
        if ($r === 'existe') erro(409, 'CONTA', 'Essa pessoa já tem conta ativa. Para uma senha nova, use Redefinir senha.');
        registrar('info', 'conta_criada_temporaria', ['para' => $email, 'por' => $s['email']]);
        enviar(200, ['email' => $email, 'senha_temporaria' => $senha, 'expira_em_dias' => DIAS_SENHA_TEMPORARIA]);
    }
    if ($metodo === 'POST' && $caminho === '/api/equipe/redefinir') {
        $email = mb_strtolower(texto(ler_corpo(500)['email'] ?? '', 160));
        if ($email === $s['email']) erro(400, 'PROPRIA', 'Para a sua senha, use Trocar minha senha no menu da conta.');
        if (eh_dono($email)) erro(403, 'DONO', 'A senha do super admin só é trocada por ele mesmo.');
        $senha = senha_temporaria();
        $ok = com_trava(function () use ($email, $senha) {
            $lista = usuarios(); $achou = false;
            foreach ($lista as &$x) if ($x['email'] === $email) { aplicar_temporaria($x, $senha); $achou = true; }
            unset($x);
            if ($achou) gravar_json('usuarios.json', $lista);
            return $achou;
        });
        if (!$ok) erro(404, 'CONTA', 'Conta não encontrada.');
        registrar('info', 'senha_redefinida', ['para' => $email, 'por' => $s['email']]);
        enviar(200, ['email' => $email, 'senha_temporaria' => $senha, 'expira_em_dias' => DIAS_SENHA_TEMPORARIA]);
    }
    if ($metodo === 'POST' && $caminho === '/api/equipe/convites/cancelar') {
        $email = mb_strtolower(texto(ler_corpo(500)['email'] ?? '', 160));
        com_trava(function () use ($email) { gravar_json('convites.json', array_filter(ler_json('convites.json', []), fn($x) => $x['email'] !== $email)); });
        enviar(200, ['ok' => true]);
    }
    if ($metodo === 'POST' && $caminho === '/api/equipe/situacao') {
        $c = ler_corpo(500);
        $email = mb_strtolower(texto($c['email'] ?? '', 160));
        $ativo = !empty($c['ativo']);
        if ($email === $s['email']) erro(400, 'PROPRIA', 'Você não pode desativar a própria conta.');
        if (eh_dono($email)) erro(403, 'DONO', 'O super admin não pode ser desativado.');
        $ok = com_trava(function () use ($email, $ativo) {
            $l = usuarios(); $achou = false;
            foreach ($l as &$x) if ($x['email'] === $email) { $x['ativo'] = $ativo; $achou = true; }
            unset($x);
            if ($achou) gravar_json('usuarios.json', $l);
            return $achou;
        });
        if (!$ok) erro(404, 'CONTA', 'Conta não encontrada.');
        enviar(200, ['ok' => true]);
    }
}

erro(404, 'NAO_ENCONTRADO', 'Não encontrado.');
