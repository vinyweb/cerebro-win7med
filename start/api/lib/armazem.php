<?php
// Armazém no Mac Mini (ADR-021): o histórico e os arquivos grandes do start ficam lá; aqui fica só o que o sistema
// precisa para rodar. Liga com armazem.json ({"url","chave"}) na pasta de dados; sem ele, tudo segue como antes.
// Mac fora do ar nunca derruba o start: a leitura devolve null e o que falta enviar vai na próxima rodada do cron.
declare(strict_types=1);

function armazem_config(): ?array {
    $c = ler_json('armazem.json', []);
    return preg_match('#^https?://[a-z0-9.:-]+$#', (string) ($c['url'] ?? '')) && preg_match('/^[a-f0-9]{64}$/', (string) ($c['chave'] ?? '')) ? $c : null;
}
/** @return array{0:int,1:string} status (0 = sem resposta) e corpo */
function armazem_pedir(array $c, string $rota, int $prazo, ?string $enviar = null): array {
    $h = curl_init($c['url'] . $rota);
    $op = [CURLOPT_HTTPHEADER => ['x-armazem-chave: ' . $c['chave'], 'Expect:'], CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => $prazo, CURLOPT_FOLLOWLOCATION => false];
    $f = null;
    if ($enviar !== null) {
        $f = fopen($enviar, 'rb');
        if (!$f) return [0, ''];
        $op += [CURLOPT_UPLOAD => true, CURLOPT_INFILE => $f, CURLOPT_INFILESIZE => (int) fstat($f)['size']];
    }
    curl_setopt_array($h, $op);
    $r = curl_exec($h);
    $st = (int) curl_getinfo($h, CURLINFO_RESPONSE_CODE);
    curl_close($h);
    if ($f) fclose($f);
    return $r === false ? [0, ''] : [$st, (string) $r];
}
/** O Mac está respondendo? Guarda a resposta por 60 s, para uma queda não atrasar cada pedido. */
function armazem_no_ar(array $c): bool {
    $e = ler_json('estado/armazem-saude.json', []);
    if (($e['em'] ?? 0) > time() - 60) return (bool) $e['ok'];
    $ok = armazem_pedir($c, '/saude', 4)[0] === 200;
    gravar_json('estado/armazem-saude.json', ['em' => time(), 'ok' => $ok]);
    return $ok;
}
function armazem_ler(string $rel): ?string {
    $c = armazem_config();
    if (!$c || !armazem_no_ar($c)) return null;
    [$st, $corpo] = armazem_pedir($c, '/o/' . $rel, 5);
    return $st === 200 && $corpo !== '' ? $corpo : null;
}
/** Endereço assinado de um tutorial, com prazo de 6 h. Só depois de conferir a sessão. Null = usar o arquivo daqui. */
function armazem_endereco(string $rel): ?string {
    $c = armazem_config();
    if (!$c || !armazem_no_ar($c) || armazem_pedir($c, '/i/' . $rel, 4)[0] !== 200) return null;
    $e = (string) (time() + 21600);
    return $c['url'] . '/p/' . $rel . '?e=' . $e . '&s=' . hash_hmac('sha256', $rel . "\n" . $e, $c['chave']);
}

/** O que vai para o Mac. Fica de fora o que dá acesso ao sistema: contas, convites, sessões, chaves e configuração
 *  (as contas vão dentro da cópia do dia, que é cifrada). O log de hoje ainda está sendo escrito: vai amanhã. */
function armazem_arquivos(): array {
    $r = [];
    foreach (['pastas.json', 'projetos/*.json', 'backups/*/*.json', 'assistente/*.json', 'copias/*.enc', 'copias/*.sha256', 'tutoriais/*', 'assistente-voz/*.wav', 'logs/*.log'] as $g) {
        foreach (glob(DADOS . '/' . $g) ?: [] as $f) {
            $rel = substr($f, strlen(DADOS) + 1);
            if (is_file($f) && filesize($f) > 0 && $rel !== 'logs/' . date('Y-m-d') . '.log' && $rel !== 'logs/cron.log' && preg_match('#^[A-Za-z0-9._/-]+$#', $rel)) $r[] = $rel;
        }
    }
    return $r;
}
/** Envia o que é novo ou mudou e confere o SHA-256 que o Mac calculou. Uma rodada por vez, com teto de tempo. */
function armazem_sincronizar(int $segundos = 240): array {
    $c = armazem_config();
    if (!$c) return ['armazem' => 'desligado'];
    $trava = fopen(DADOS . '/.trava-armazem', 'c');
    if (!flock($trava, LOCK_EX | LOCK_NB)) return ['armazem' => 'outra rodada em andamento'];
    $ate = time() + $segundos;
    $estado = ler_json('estado/armazem.json', []);
    $feitos = $estado['arquivos'] ?? [];
    $r = ['enviados' => 0, 'falhas' => 0, 'faltam' => 0];
    $fora = armazem_pedir($c, '/saude', 6)[0] !== 200;
    foreach (armazem_arquivos() as $rel) {
        $f = caminho($rel);
        clearstatcache(true, $f);
        $marca = @filesize($f) . ':' . @filemtime($f);
        if (($feitos[$rel]['marca'] ?? '') === $marca) continue;
        if ($fora || time() >= $ate) { $r['faltam']++; continue; }
        $sha = @hash_file('sha256', $f);
        [$st, $corpo] = armazem_pedir($c, '/o/' . $rel, 300, $f);
        if ($sha && $st === 200 && (json_decode($corpo, true)['sha256'] ?? '') === $sha) { $feitos[$rel] = ['marca' => $marca, 'sha256' => $sha]; $r['enviados']++; }
        else { $r['falhas']++; $r['faltam']++; if ($r['falhas'] >= 5) $fora = true; }
    }
    // o arquivo que já saiu daqui também sai da lista de controle (no Mac ele continua)
    foreach (array_keys($feitos) as $rel) if (!is_file(caminho($rel))) unset($feitos[$rel]);
    $r['armazem'] = $fora ? 'fora do ar' : 'ok';
    $ok_em = $r['faltam'] === 0 ? agora() : ($estado['em_dia_em'] ?? null);
    gravar_json('estado/armazem.json', ['em' => agora(), 'em_dia_em' => $ok_em, 'resumo' => $r, 'arquivos' => $feitos]);
    if ($fora && ($estado['resumo']['armazem'] ?? '') !== 'fora do ar') registrar('aviso', 'armazem_fora_do_ar', $r);
    flock($trava, LOCK_UN);
    return $r + ['em_dia_em' => $ok_em];
}
