<?php
// Onboarding ao vivo com várias pessoas (ADR-015, pedido do Viny em 10/12/2026).
// Quem está na apresentação do mesmo projeto, em que parte cada um mexe e a trava de cada parte: uma pessoa por parte,
// as outras acompanham as respostas mudando (a cada ~2 s) com o aviso "fulana está preenchendo esta parte".
// Estado pequeno em estado/aovivo/<id>.json (sem ler o projeto a cada sinal); as respostas só vão quando mudaram.
declare(strict_types=1);

const AOVIVO_VIDA_MS = 20000;      // sem sinal por 20 s, a aba sai da lista e solta as travas
const AOVIVO_POR_MINUTO = 90;      // sinais por aba por minuto (o navegador manda um a cada 2 s, mais os da hora do clique)
const AOVIVO_MAX_ABAS = 24;        // abas abertas no mesmo projeto ao mesmo tempo
/** Cada chave das respostas pertence a uma parte (uma pergunta da apresentação); a trava é por parte. */
const AOVIVO_PARTES = [
    'verba' => ['verba'], 'pagina' => ['lp_base'], 'servicos' => ['servicos'], 'regioes' => ['cidades'],
    'diferenciais' => ['diferenciais'], 'convenios' => ['convenios'], 'depoimentos' => ['depoimentos'],
    'video' => ['video_home'], 'confirmacoes' => ['dados_cliente', 'dominio', 'confirmacoes'], 'fim' => ['participantes', 'observacoes'],
];

function aovivo_parte_da_chave(string $k): ?string { foreach (AOVIVO_PARTES as $p => $ks) if (in_array($k, $ks, true)) return $p; return null; }
function aovivo_aba_valida($a): string { return is_string($a) && preg_match('/^[a-f0-9]{16,32}$/', $a) ? $a : ''; }

/** Estado ao vivo do projeto, já sem as abas que sumiram. Chamar dentro da trava. */
function aovivo_ler(string $id): array {
    $e = ler_json('estado/aovivo/' . $id . '.json', null);
    if (!is_array($e)) $e = [];
    $t = agora_ms();
    $e['abas'] = array_filter(is_array($e['abas'] ?? null) ? $e['abas'] : [], fn($a) => is_array($a) && $t - (float) ($a['visto'] ?? 0) < AOVIVO_VIDA_MS);
    $e['versao'] = (int) ($e['versao'] ?? 0);
    return $e;
}
/** Sem ninguém, o arquivo some: quem abrir depois lê a versão no projeto. */
function aovivo_gravar(string $id, array $e): void {
    if (!$e['abas']) { @unlink(caminho('estado/aovivo/' . $id . '.json')); return; }
    gravar_json('estado/aovivo/' . $id . '.json', $e);
}
/** Quem segura cada parte, fora a aba $exceto: parte => nome. */
function aovivo_travas(array $e, string $exceto = ''): array {
    $tr = [];
    foreach ($e['abas'] as $aba => $a) {
        if ($aba === $exceto) continue;
        foreach ($a['editando'] ?? [] as $p) if (!isset($tr[$p])) $tr[$p] = (string) $a['nome'];
    }
    return $tr;
}
/** Outras abas vivas no projeto (de qualquer pessoa, inclusive a mesma pessoa em outro aparelho). */
function aovivo_outras(array $e, string $aba): array { return array_values(array_filter(array_keys($e['abas']), fn($x) => $x !== $aba)); }

/**
 * POST /api/projetos/<id>/aovivo · o sinal da apresentação, a cada ~2 s:
 * { aba, slide, editando: [partes], versao } → { pessoas, travas, negadas, versao, respostas? }.
 * { aba, sair: true } solta tudo na hora (Sair, fechar a aba).
 */
function rota_aovivo(string $id, array $s): never {
    $c = ler_corpo(4000);
    $aba = aovivo_aba_valida($c['aba'] ?? '');
    if ($aba === '') erro(400, 'ABA', 'Sinal sem identificação da aba.');
    $sair = !empty($c['sair']);
    $slide = texto($c['slide'] ?? '', 30);
    $pedidas = array_values(array_unique(array_filter(is_array($c['editando'] ?? null) ? $c['editando'] : [], fn($p) => is_string($p) && isset(AOVIVO_PARTES[$p]))));
    $versaoCliente = (int) ($c['versao'] ?? -1);
    $r = com_trava(function () use ($id, $s, $aba, $sair, $slide, $pedidas, $versaoCliente) {
        // o projeto inteiro (com a logo e as versões) só é lido quando precisa: na primeira aba e quando as respostas mudaram
        if (!is_file(caminho('projetos/' . $id . '.json'))) return 'sumiu';
        $p = null;
        $e = aovivo_ler($id);
        if (!is_file(caminho('estado/aovivo/' . $id . '.json'))) {
            $p = ler_projeto($id);
            if (!$p || !empty($p['arquivado'])) return 'sumiu';
            $e['versao'] = (int) ($p['onboarding']['versao'] ?? 0);
        }
        if ($sair) { unset($e['abas'][$aba]); aovivo_gravar($id, $e); return ['saiu' => true]; }
        $t = agora_ms(); $minuto = (int) floor($t / 60000);
        $minha = $e['abas'][$aba] ?? null;
        if ($minha && ($minha['email'] ?? '') !== $s['email']) return 'aba';
        if (!$minha && count($e['abas']) >= AOVIVO_MAX_ABAS) return 'cheio';
        $n = $minha && ($minha['minuto'] ?? 0) === $minuto ? (int) ($minha['n'] ?? 0) + 1 : 1;
        if ($n > AOVIVO_POR_MINUTO) return 'limite';
        $outras = aovivo_travas($e, $aba);
        $dadas = array_values(array_filter($pedidas, fn($x) => !isset($outras[$x])));
        $negadas = array_values(array_filter($pedidas, fn($x) => isset($outras[$x])));
        $e['abas'][$aba] = ['email' => $s['email'], 'nome' => $s['nome'], 'slide' => $slide, 'editando' => $dadas, 'visto' => $t, 'minuto' => $minuto, 'n' => $n, 'desde' => $minha['desde'] ?? $t];
        aovivo_gravar($id, $e);
        $pessoas = [];
        foreach ($e['abas'] as $x => $a) $pessoas[] = ['aba' => $x, 'nome' => $a['nome'], 'slide' => $a['slide'], 'editando' => $a['editando'], 'eu' => $x === $aba];
        usort($pessoas, fn($a, $b) => ($e['abas'][$a['aba']]['desde'] ?? 0) <=> ($e['abas'][$b['aba']]['desde'] ?? 0));
        $res = ['pessoas' => $pessoas, 'travas' => $outras, 'editando' => $dadas, 'negadas' => $negadas, 'versao' => $e['versao']];
        if ($versaoCliente !== $e['versao']) {
            $p = $p ?? ler_projeto($id);
            if (!empty($p['onboarding']['respostas'])) { $res['respostas'] = $p['onboarding']['respostas']; $res['atualizado_por'] = $p['onboarding']['atualizado_por'] ?? ''; }
        }
        return $res;
    });
    if ($r === 'sumiu') erro(404, 'PROJETO', 'Projeto não encontrado.');
    if ($r === 'aba') erro(403, 'ABA', 'Esta aba é de outra pessoa.');
    if ($r === 'cheio') erro(429, 'LIMITE', 'Gente demais neste onboarding agora.');
    if ($r === 'limite') erro(429, 'LIMITE', 'Sinais demais desta aba. Espere um minuto.');
    enviar(200, $r);
}

/**
 * Junta as respostas recebidas com as do projeto (PUT .../onboarding). Chamar dentro da trava.
 * Com `partes` (as chaves que mudaram nesta aba): só essas entram, e a parte travada por outra aba fica de fora (recusadas).
 * Sem `partes` (Apagar respostas, importar rascunho, aparelho com a versão antiga): troca tudo, só se ninguém mais estiver ali.
 * Devolve ['respostas' => ..., 'recusadas' => [parte => nome], 'anterior' => versão antes] ou 'acompanhado'.
 */
function aovivo_juntar(string $id, ?array $atuais, array $novas, ?array $chaves, string $aba): array|string {
    $e = aovivo_ler($id);
    $travas = aovivo_travas($e, $aba);
    if ($chaves === null) {
        if ($aba === '' ? count($e['abas']) > 0 : count(aovivo_outras($e, $aba)) > 0) return 'acompanhado';
        return ['respostas' => $novas, 'recusadas' => []];
    }
    $base = is_array($atuais) ? $atuais : $novas;
    $recusadas = [];
    foreach ($chaves as $k) {
        $parte = aovivo_parte_da_chave($k);
        if ($parte !== null && isset($travas[$parte])) { $recusadas[$parte] = $travas[$parte]; continue; }
        if (array_key_exists($k, $novas)) $base[$k] = $novas[$k]; else unset($base[$k]);
    }
    $base['schema'] = SCHEMA_RESPOSTAS;
    return ['respostas' => $base, 'recusadas' => $recusadas];
}
/** Depois de gravar: a versão nova vai para o estado ao vivo (as outras abas buscam as respostas no próximo sinal). */
function aovivo_nova_versao(string $id, int $versao): void {
    if (!is_file(caminho('estado/aovivo/' . $id . '.json'))) return;
    $e = aovivo_ler($id); $e['versao'] = $versao; aovivo_gravar($id, $e);
}
