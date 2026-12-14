<?php
// Leitura da identidade da logo (ADR-014): no processo inicial, o start mostra a logo do cliente ao Gemini e recebe,
// numa lista fechada, o que o motor elegante sabe montar: fundo do banner, estilo de letra, grafismo do símbolo e as cores.
//  - só a pessoa logada da equipe chama (rota de projeto); a logo vem do navegador já em PNG e não é gravada de novo;
//  - a resposta passa pela mesma lista fechada do motor (lp-elegante.js, identidadeValida): nada vira HTML;
//  - a leitura fica guardada no projeto com o hash da logo: a mesma logo não vai ao Gemini de novo;
//  - sem a chave ou com o Gemini fora, a rota responde 503 e o navegador segue só com as cores tiradas da logo.
declare(strict_types=1);
require_once __DIR__ . '/assistente.php';

const ID_MODELOS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
const ID_BANNERS = ['claro', 'escuro'];
const ID_FONTES = ['serifada', 'geometrica', 'italica-forte', 'arredondada', 'condensada', 'elegante-fina'];
const ID_GRAFISMOS = ['laminas', 'arcos', 'nenhum'];
const ID_CORES = ['marca', 'marca_escura', 'destaque', 'destaque_vivo'];
const ID_TIPOS = ['image/png' => "\x89PNG", 'image/jpeg' => "\xFF\xD8\xFF", 'image/webp' => 'RIFF'];
const ID_INSTRUCOES = 'Você é a diretora de arte da Win7. Recebe a logo de um cliente e descreve a identidade visual dela para uma landing page. '
    . 'Escolha só entre as opções dadas. banner: "claro" quando a marca vive sobre fundo branco ou claro, "escuro" quando ela pede fundo escuro. '
    . 'fonte: o estilo de letra mais parecido com o nome escrito na logo (serifada = serifa clássica; geometrica = sem serifa reta e limpa; italica-forte = sem serifa inclinada e pesada; '
    . 'arredondada = sem serifa reta de cantos redondos; condensada = estreita, de caixa alta; elegante-fina = serifa fina e sofisticada). '
    . 'Letra inclinada manda: se o nome está em itálico, a fonte é italica-forte, mesmo com cantos redondos. '
    . 'grafismo: "laminas" quando o símbolo é feito de faixas, barras ou paralelogramos inclinados; "arcos" quando é feito de círculos, ondas ou arcos; "nenhum" nos outros casos. '
    . 'cores em hexadecimal (#rrggbb) tiradas da logo: marca = a cor principal (a do nome); marca_escura = uma versão bem escura da marca para textos; '
    . 'destaque = a segunda cor da logo (ou a principal, se só houver uma); destaque_vivo = a versão mais clara e viva do destaque. '
    . 'observacoes: uma frase curta em português, sem travessão, dizendo o que você viu (forma do símbolo, letra, cores).';

/** O que a leitura pode ter: a mesma lista fechada do motor. Retorna null se nada servir. */
function identidade_limpar($r): ?array {
    if (!is_array($r)) return null;
    $o = [];
    if (in_array($r['banner'] ?? '', ID_BANNERS, true)) $o['banner'] = $r['banner'];
    if (in_array($r['fonte'] ?? '', ID_FONTES, true)) $o['fonte'] = $r['fonte'];
    if (in_array($r['grafismo'] ?? '', ID_GRAFISMOS, true) && $r['grafismo'] !== 'nenhum') $o['grafismo'] = $r['grafismo'];
    $cores = [];
    foreach (ID_CORES as $k) { $v = strtolower(trim((string) ($r['cores'][$k] ?? ''))); if (preg_match('/^#[0-9a-f]{6}$/', $v)) $cores[$k] = $v; }
    if ($cores) $o['cores'] = $cores;
    $obs = str_replace(['—', '–'], ',', texto($r['observacoes'] ?? '', 300));
    if ($obs !== '') $o['observacoes'] = $obs;
    return isset($o['banner']) || isset($o['fonte']) || $cores ? $o : null;
}

/** Logo em data URI PNG/JPEG/WEBP de até ~1,1 MB → [mime, base64]. Recusa o resto com 400 ou 413. */
function identidade_logo(string $uri): array {
    if (strlen($uri) > 1500000) erro(413, 'GRANDE', 'Logo grande demais para a leitura da identidade.');
    if (!preg_match('#^data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$#', $uri, $m)) erro(400, 'FORMATO', 'A logo precisa vir em PNG, JPEG ou WEBP.');
    $bin = base64_decode($m[2], true);
    if ($bin === false || strlen($bin) < 64 || !str_starts_with($bin, ID_TIPOS[$m[1]])) erro(400, 'FORMATO', 'O arquivo não é uma imagem válida.');
    return [$m[1], $m[2]];
}

/** A logo vai ao Gemini e volta a identidade limpa. Erro do Gemini sobe como ErroIa. */
function identidade_ler(string $mime, string $b64, array $dicas): array {
    $schema = ['type' => 'OBJECT', 'properties' => [
        'banner' => ['type' => 'STRING', 'enum' => ID_BANNERS], 'fonte' => ['type' => 'STRING', 'enum' => ID_FONTES], 'grafismo' => ['type' => 'STRING', 'enum' => ID_GRAFISMOS],
        'cores' => ['type' => 'OBJECT', 'properties' => array_fill_keys(ID_CORES, ['type' => 'STRING']), 'required' => ID_CORES],
        'observacoes' => ['type' => 'STRING']], 'required' => ['banner', 'fonte', 'grafismo', 'cores', 'observacoes']];
    $texto = 'Descreva a identidade visual desta logo.' . ($dicas ? ' Cores medidas nos pixels da logo, da mais usada para a menos usada: ' . implode(', ', $dicas) . '.' : '');
    $ultimo = null;
    foreach (ID_MODELOS as $modelo) {
        try {
            $resp = ia_com_reserva([$modelo], fn($m) => ['/v1beta/models/' . rawurlencode($m) . ':generateContent', [
                'systemInstruction' => ['parts' => [['text' => ID_INSTRUCOES]]],
                'contents' => [['role' => 'user', 'parts' => [['inline_data' => ['mime_type' => $mime, 'data' => $b64]], ['text' => $texto]]]],
                'generationConfig' => ['temperature' => 0.1, 'maxOutputTokens' => 4096, 'responseMimeType' => 'application/json', 'responseSchema' => $schema],
            ]], 30);
        } catch (ErroIa $e) { $ultimo = $e; if ($e->codigo === 'CHAVE') throw $e; continue; }
        $saida = implode('', array_map(fn($p) => empty($p['thought']) ? ($p['text'] ?? '') : '', $resp['candidates'][0]['content']['parts'] ?? []));
        $r = preg_match('/\{[\s\S]*\}/', $saida, $mm) ? identidade_limpar(json_decode($mm[0], true)) : null;
        if ($r) return $r + ['modelo_ia' => $modelo];
        registrar('aviso', 'identidade_formato', ['modelo' => $modelo, 'fim' => (string) ($resp['candidates'][0]['finishReason'] ?? '')]);
        $ultimo = new ErroIa('leitura fora do formato');
    }
    throw $ultimo ?? new ErroIa('sem resposta do Gemini');
}

/** POST /api/projetos/<id>/identidade {logo, cores?, refazer?}: lê (ou devolve a leitura guardada da mesma logo). */
function rota_identidade(string $id, array $s): void {
    if (!cabe('identidade:' . $s['email'], 20, 3600000)) erro(429, 'LIMITE', 'Muitas leituras de logo seguidas. Espere alguns minutos.');
    $c = ler_corpo(1600000);
    [$mime, $b64] = identidade_logo((string) ($c['logo'] ?? ''));
    $p = ler_projeto($id);
    if (!$p || !empty($p['arquivado'])) erro(404, 'PROJETO', 'Projeto não encontrado.');
    $hash = hash('sha256', $b64);
    $antes = $p['identidade'] ?? null;
    if (is_array($antes) && ($antes['logo_hash'] ?? '') === $hash && empty($c['refazer'])) enviar(200, ['identidade' => $antes, 'guardada' => true]);
    $dicas = array_values(array_filter(array_map(fn($x) => strtolower((string) $x), array_slice(is_array($c['cores'] ?? null) ? $c['cores'] : [], 0, 6)), fn($x) => (bool) preg_match('/^#[0-9a-f]{6}$/', $x)));
    try { $ident = identidade_ler($mime, $b64, $dicas); }
    catch (ErroIa $e) {
        registrar('aviso', 'identidade_falhou', ['id' => $id, 'motivo' => $e->getMessage()]);
        erro(503, 'IA', 'A leitura da identidade não respondeu agora: a página sai com as cores tiradas da logo.');
    }
    $ident += ['logo_hash' => $hash, 'lida_em' => agora(), 'lida_por' => $s['nome']];
    $r = com_trava(function () use ($id, $ident, $s) {
        $p = ler_projeto($id);
        if (!$p || !empty($p['arquivado'])) return null;
        $p['identidade'] = $ident;
        anotar($p, $s, 'identidade da logo lida');
        gravar_projeto($p);
        return $ident;
    });
    if (!$r) erro(404, 'PROJETO', 'Projeto não encontrado.');
    registrar('info', 'identidade_lida', ['id' => $id, 'quem' => $s['email']]);
    enviar(200, ['identidade' => $r, 'guardada' => false]);
}
