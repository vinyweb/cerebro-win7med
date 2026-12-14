// Cérebro Win7 · robô 3 · modelo elegante por segmento (ADR-010, pedido do Viny em 24/11/2026).
// O segmento decide a composição da página (banner, depoimentos, logos, localização), a fonte, o tom e o motion graphic;
// as cores vêm da logo e da leitura da identidade (identidade.json, escrita pela IA). Ordem fixa: banner, depoimentos,
// logos, localização; seção fora do padrão só com pedido ("extras" no plano). Mesmos dados da página real do robô 3
// (ExecucaoW7.dadosPagina): formulário Win7 ou pré-integração, GTM, RT, vídeo, depoimentos, convênios, cidades.
(function (raiz) {
  'use strict';
  var VERSAO = '1.1.0';
  var LETRAS = 'ABCDEFGHIJ'.split('');
  var HEROS = ['dividido', 'editorial', 'painel'], DEPS = ['escada', 'palco', 'leque'], LOGOS = ['fios', 'cartoes', 'faixa'], LOCAIS = ['foto', 'mapa'];
  var MOTIVOS = ['rastro', 'mapa', 'moleculas', 'brilho', 'seda', 'pulso', 'pontos'];
  var PLAY = '<span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>';
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg>';
  var SILHUETA = '<svg class="silhueta" viewBox="0 0 200 220" aria-hidden="true"><circle cx="100" cy="80" r="42" fill="currentColor"/><path d="M18 220c0-54 37-92 82-92s82 38 82 92z" fill="currentColor"/></svg>';
  var FECHAR = '<button class="fechar" type="button" data-fecha aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';

  function texto(x) { return x === undefined || x === null ? '' : String(x).trim(); }
  function lista(x) { return Array.isArray(x) ? x : []; }
  function norm(t) { return texto(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, ' '); }
  function esc(t) { return texto(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function digitos(t) { return texto(t).replace(/\D/g, ''); }
  function juntar(xs) { xs = lista(xs).filter(Boolean); return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1] : (xs[0] || ''); }
  function semente(t) { var h = 2166136261; t = texto(t); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function sorteio(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function n1(v) { return (Math.round(v * 10) / 10).toString(); }

  // ---------------------------------------------------------------- cores
  function rgb(h) { h = texto(h).replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
  function lum(h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function misturar(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v * (1 - t) + y[i] * t; })); }
  function cor(h, padrao) { return /^#[0-9a-f]{6}$/i.test(texto(h)) ? texto(h).toLowerCase() : padrao; }

  /** Paleta da página: cores da logo (ficha.cores) + leitura da identidade (identidade.json) + tom do segmento. */
  function paleta(f, ident, perfil) {
    var c = (f && f.cores) || {}, ic = (ident && ident.cores) || {};
    var marca = cor(ic.marca, cor(c.marca, '#1f4f7a')), escura = cor(ic.marca_escura, cor(c.marca_escura, '#14283c')), dest = cor(ic.destaque || c.destaque, '#f0aa27'), apoio = cor(c.apoio, dest);
    var vivo = cor(ic.destaque_vivo, dest), profundo = cor(ic.destaque_profundo, escura);
    var tom = perfil.tom === 'escuro' ? 'escuro' : 'claro', heroF = (ident && BANNERS.indexOf(ident.banner) >= 0 ? ident.banner : perfil.hero_fundo) === 'claro' ? 'claro' : 'escuro';
    var fundo = tom === 'escuro' ? cor(ident && ident.fundo, '#0b0b0c') : misturar('#ffffff', marca, 0.035);
    var hero = heroF === 'escuro' ? (tom === 'escuro' ? fundo : escura) : fundo;
    var candidatas = heroF === 'escuro' ? [vivo, dest, apoio, ajustar(vivo, hero, 3), '#ffffff'] : [dest, ajustar(dest, hero, 3), marca, escura, '#111111'];
    var cidade = candidatas.filter(function (x) { return contraste(x, hero) >= 3; })[0];
    return { tom: tom, hero_fundo: heroF, marca: marca, marca_escura: escura, destaque: dest, destaque_vivo: vivo, destaque_fundo: profundo, apoio: apoio,
      fundo: fundo, hero: hero, cidade: cidade, titulo: heroF === 'claro' ? ajustar(marca, hero, 4.5) : '#ffffff', cromo_claro: cor(ic.cromo_claro, '#f1f1f3'), cromo_escuro: cor(ic.cromo_escuro, '#9b9ba1') };
  }

  // ---------------------------------------------------------------- segmento e composição
  /** O segmento sai do que o cliente é e do que ele anuncia (nome, serviços, público, copy, palavras-chave). plano.segmento força. */
  function escolherSegmento(f, plano, perfis) {
    var forcado = texto((plano || {}).segmento) || texto((f || {}).segmento);
    if (forcado) {
      if (!perfis[forcado]) return { erro: 'Segmento "' + forcado + '" não existe em segmentos.json: a IA cria o perfil antes de montar.' };
      if (perfis[forcado].rascunho) return { erro: 'O perfil "' + forcado + '" ainda é rascunho: a IA completa o perfil em segmentos.json antes de montar.', chave: forcado };
      return { chave: forcado, perfil: perfis[forcado], achados: ['definido no plano'] };
    }
    var c = (f && f.cliente) || {};
    var corpo = norm([c.nome, lista(f && f.paginas).map(function (p) { return p.servico; }).join(' '), f && f.publico,
      lista(plano && plano.paginas).map(function (p) { return texto(p.servico) + ' ' + texto((p.copy || {}).subtitulo) + ' ' + lista(p.grupos).map(function (g) { return lista(g.palavras).join(' '); }).join(' '); }).join(' ')].join(' '));
    var melhor = null;
    Object.keys(perfis).forEach(function (k) {
      var p = perfis[k], ach = lista(p.gatilhos).filter(function (g) { return corpo.indexOf(norm(g)) >= 0; }), pts = ach.length - (p.rascunho ? 0.5 : 0);
      if (!melhor || pts > melhor.pts) melhor = { chave: k, perfil: p, achados: ach, pts: pts };
    });
    if (!melhor || melhor.pts <= 0) return { erro: 'Nenhum segmento reconhecido: a IA cria o perfil do segmento em segmentos.json (ou define "segmento" no plano).' };
    if (melhor.perfil.rascunho) return { erro: 'O segmento "' + melhor.perfil.nome + '" ainda é rascunho: a IA completa o perfil em segmentos.json antes de montar.', chave: melhor.chave };
    return melhor;
  }

  function assinatura(c) { return [c.hero, c.depoimentos, c.logos, c.local].join('/'); }
  /** Composição do cliente: a guardada (estável), a pedida no plano ou uma das opções do segmento, sem repetir o último cliente do mesmo segmento. */
  function escolherComposicao(chave, perfil, nome, guardada, ultima, pedida) {
    var op = perfil.composicao || {};
    function valida(c) { return c && HEROS.indexOf(c.hero) >= 0 && DEPS.indexOf(c.depoimentos) >= 0 && LOGOS.indexOf(c.logos) >= 0 && LOCAIS.indexOf(c.local) >= 0; }
    if (pedida && valida(pedida)) return Object.assign({ segmento: chave, origem: 'pedida no plano' }, pedida);
    if (guardada && guardada.segmento === chave && valida(guardada)) return Object.assign({}, guardada, { origem: 'guardada (composicao.json)' });
    // principal: a primeira opção de cada lista (única do segmento); o cliente seguinte do mesmo segmento recebe uma alternativa
    var principal = { segmento: chave, hero: lista(op.hero)[0] || 'dividido', depoimentos: lista(op.depoimentos)[0] || 'escada', logos: lista(op.logos)[0] || 'faixa', local: lista(op.local)[0] || 'mapa' };
    if (!ultima || assinatura(ultima) !== assinatura(principal)) return Object.assign(principal, { origem: 'principal do segmento' });
    var alternativas = [];
    lista(op.hero).forEach(function (h) { lista(op.depoimentos).forEach(function (d) { lista(op.logos).forEach(function (l) {
      var c = { segmento: chave, hero: h, depoimentos: d, logos: l, local: lista(op.local)[0] || 'mapa' };
      if (h !== principal.hero || d !== principal.depoimentos) alternativas.push(c);
    }); }); });
    if (!alternativas.length) return Object.assign(principal, { origem: 'principal do segmento (sem alternativa)' });
    return Object.assign({}, alternativas[Math.floor(sorteio(semente(nome))() * alternativas.length)], { origem: 'alternativa do segmento (o último cliente usou a principal)' });
  }

  // ---------------------------------------------------------------- motion graphics (um por segmento, geometria pela semente do nome)
  function suave(pts, fechar) {
    var n = pts.length, s = 'M' + n1(pts[0][0]) + ' ' + n1(pts[0][1]);
    for (var i = 0; i < (fechar ? n : n - 1); i++) {
      var p0 = pts[(i - 1 + n) % n] || pts[i], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n] || p2;
      if (!fechar) { p0 = pts[Math.max(0, i - 1)]; p3 = pts[Math.min(n - 1, i + 2)]; }
      s += 'C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(n1).join(' ');
    }
    return s + (fechar ? 'Z' : '');
  }
  function motivoHtml(m, nome) {
    var s = sorteio(semente(nome + '·' + m));
    if (m === 'rastro') {
      var linhas = [['14%', '38%', '6.5s', '.4s', 'var(--destaque-vivo)', '2px', '.8'], ['27%', '26%', '9s', '2.1s', '#fff', '1px', '.5'], ['41%', '44%', '7.4s', '1.2s', 'var(--destaque-vivo)', '1px', '.6'],
        ['63%', '30%', '10s', '3.3s', '#fff', '1px', '.4'], ['76%', '50%', '8.2s', '.9s', 'var(--destaque-vivo)', '2px', '.7'], ['88%', '22%', '11s', '4.6s', '#fff', '1px', '.35']];
      return '<div class="rastros">' + linhas.map(function (l) { return '<i style="--y:' + l[0] + ';--w:' + l[1] + ';--t:' + l[2] + ';--d:' + l[3] + ';--c:' + l[4] + ';--h:' + l[5] + ';--o:' + l[6] + '"></i>'; }).join('') + '</div>' +
        '<svg class="carroceria" viewBox="0 0 1200 320" aria-hidden="true"><defs>' +
        '<linearGradient id="g-cromo" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#f1f1f3" stop-opacity=".9"/><stop offset=".55" stop-color="#8d8d93" stop-opacity=".8"/><stop offset=".8" stop-color="#e6e6ea" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="g-verm" x1="0" x2="1"><stop offset="0" style="stop-color:var(--destaque-fundo);stop-opacity:0"/><stop offset=".35" style="stop-color:var(--destaque-vivo)"/><stop offset=".75" style="stop-color:var(--destaque)"/><stop offset="1" style="stop-color:var(--destaque-fundo);stop-opacity:0"/></linearGradient></defs>' +
        '<path class="bico traco-anima" style="--d:.15s" pathLength="1" d="M30 236 C 110 236, 210 222, 300 196"/>' +
        '<path class="base traco-anima" style="--d:.25s" pathLength="1" d="M70 262 C 330 236, 640 214, 860 214 C 1000 214, 1110 236, 1190 280"/>' +
        '<path class="friso traco-anima" style="--d:.8s" pathLength="1" d="M560 262 C 680 254, 800 252, 940 256"/></svg>';
    }
    if (m === 'mapa') return '<svg class="mapa" data-mapa data-semente="' + esc(nome) + '" data-aneis="22" data-realce="9" viewBox="0 0 1600 1100" width="1600" height="1100"></svg>';
    if (m === 'moleculas') {
      var nos = [], r, c;
      for (r = 0; r < 7; r++) for (c = 0; c < 10; c++) {
        var x = 50 + c * 74 + (r % 2 ? 37 : 0), y = 40 + r * 66, dx = (x - 380) / 330, dy = (y - 240) / 220;
        if (dx * dx + dy * dy <= 1 && s() < 0.55) nos.push([x + (s() - 0.5) * 22, y + (s() - 0.5) * 22]);
      }
      var lig = [];
      nos.forEach(function (a, i) { nos.forEach(function (b, j) { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 96 && s() < 0.75) lig.push([a, b]); }); });
      return '<svg class="moleculas" viewBox="0 0 760 480" aria-hidden="true">' +
        lig.map(function (l, k) { return '<path class="traco-anima" style="--d:' + (0.3 + k * 0.03).toFixed(2) + 's" pathLength="1" d="M' + n1(l[0][0]) + ' ' + n1(l[0][1]) + 'L' + n1(l[1][0]) + ' ' + n1(l[1][1]) + '"/>'; }).join('') +
        nos.map(function (p, k) { return '<circle' + (s() < 0.3 ? ' class="n2"' : '') + ' style="--d:' + (0.25 + k * 0.05).toFixed(2) + 's" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(4 + s() * 5) + '"/>'; }).join('') + '</svg>';
    }
    if (m === 'brilho') {
      var fa = '';
      for (var k = 0; k < 8; k++) fa += '<span class="faisca" style="--x:' + Math.round(8 + s() * 84) + '%;--y:' + Math.round(8 + s() * 70) + '%;--s:' + Math.round(10 + s() * 16) + 'px;--d:' + (0.8 + s() * 5).toFixed(1) + 's"></span>';
      return '<svg class="sorriso" viewBox="0 0 1200 240" aria-hidden="true"><path class="traco-anima" style="--d:.3s" pathLength="1" d="M60 40 C 300 ' + Math.round(200 + s() * 20) + ', 900 ' + Math.round(200 + s() * 20) + ', 1140 40"/></svg>' + fa;
    }
    if (m === 'seda') {
      var fios = '';
      for (var i = 0; i < 5; i++) {
        var base = 110 + i * 78, a = 38 + s() * 48, fi = s() * Math.PI * 2, pts = [];
        for (var xx = 0; xx <= 2400; xx += 100) pts.push([xx, base + a * Math.sin(2 * Math.PI * xx / 1200 + fi) + 10 * Math.sin(2 * Math.PI * xx / 400 + fi * 2)]);
        fios += '<path style="stroke-width:' + n1(1 + s() * 2.6) + ';opacity:' + (0.18 + s() * 0.34).toFixed(2) + '" d="' + suave(pts, false) + '"/>';
      }
      return '<svg class="seda" viewBox="0 0 2400 560" preserveAspectRatio="none" aria-hidden="true">' + fios + '</svg>';
    }
    if (m === 'pontos') {
      var pts2 = '', q = 0;
      for (var rr = 0; rr < 9; rr++) for (var cc = 0; cc < 16; cc++) {
        var px = 30 + cc * 46, py = 30 + rr * 46, ex = (px - 375) / 360, ey = (py - 214) / 200;
        if (ex * ex + ey * ey > 1) continue;
        var aceso = s() < 0.14;
        pts2 += '<circle' + (aceso ? ' class="n2" style="--d:' + (0.4 + (q++) * 0.18).toFixed(2) + 's"' : '') + ' cx="' + px + '" cy="' + py + '" r="' + (aceso ? 4.5 : 2.4) + '"/>';
      }
      return '<svg class="pontos" viewBox="0 0 750 430" aria-hidden="true">' + pts2 + '</svg>';
    }
    if (m === 'pulso') {
      var d = 'M0 90', xs = [150 + s() * 60, 560 + s() * 60, 950 + s() * 60];
      xs.forEach(function (x) { d += 'L' + n1(x) + ' 90L' + n1(x + 14) + ' 80L' + n1(x + 28) + ' 90L' + n1(x + 44) + ' 90L' + n1(x + 54) + ' 22L' + n1(x + 66) + ' 148L' + n1(x + 76) + ' 90L' + n1(x + 100) + ' 90L' + n1(x + 122) + ' 74L' + n1(x + 144) + ' 90'; });
      d += 'L1200 90';
      return '<svg class="pulso" viewBox="0 0 1200 170" preserveAspectRatio="none" aria-hidden="true"><path class="traco-anima" style="--d:.2s" pathLength="1" d="' + d + '"/></svg>';
    }
    return '';
  }


  // ---------------------------------------------------------------- identidade da logo (ADR-014)
  // A leitura da logo (IA do start ou identidade.json do robô 3) escolhe numa lista fechada: estilo de letra, fundo do banner
  // e o grafismo tirado do símbolo. O segmento continua decidindo a composição (layout), as fotos e o movimento quando não há grafismo.
  var ESTILOS_FONTE = {
    serifada: { nome: 'serifa clássica', link: 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400..600&family=Outfit:wght@300..700&display=swap', titulo: '"Newsreader",Georgia,"Times New Roman",serif', peso: 440, estilo: 'normal', caixa: 'none', espaco: '-.02em', largura: '100%', texto: '"Outfit",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    geometrica: { nome: 'sem serifa geométrica', link: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400..800&display=swap', titulo: '"Montserrat",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', peso: 700, estilo: 'normal', caixa: 'none', espaco: '-.025em', largura: '100%', texto: '"Montserrat",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    'italica-forte': { nome: 'sem serifa itálica e forte', link: 'https://fonts.googleapis.com/css2?family=Exo+2:ital,wght@1,600..800&family=Montserrat:wght@400..700&display=swap', titulo: '"Exo 2",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', peso: 700, estilo: 'italic', caixa: 'none', espaco: '-.012em', largura: '100%', texto: '"Montserrat",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    arredondada: { nome: 'sem serifa arredondada', link: 'https://fonts.googleapis.com/css2?family=Nunito:wght@700..900&family=Nunito+Sans:wght@400..700&display=swap', titulo: '"Nunito",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', peso: 800, estilo: 'normal', caixa: 'none', espaco: '-.015em', largura: '100%', texto: '"Nunito Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    condensada: { nome: 'condensada em caixa alta', link: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600..800&family=Barlow:wght@400..600&display=swap', titulo: '"Barlow Condensed","Arial Narrow",system-ui,sans-serif', peso: 700, estilo: 'normal', caixa: 'uppercase', espaco: '.005em', largura: '100%', texto: '"Barlow",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    'elegante-fina': { nome: 'serifa fina e elegante', link: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500..700&family=Jost:wght@300..600&display=swap', titulo: '"Cormorant Garamond",Georgia,"Times New Roman",serif', peso: 600, estilo: 'normal', caixa: 'none', espaco: '-.01em', largura: '100%', texto: '"Jost",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' }
  };
  var GRAFISMOS = { laminas: 'lâminas inclinadas, como as do símbolo', arcos: 'arcos e círculos, como os do símbolo' };
  var BANNERS = ['claro', 'escuro'];
  /** Só o que o motor sabe montar passa; o resto da leitura é ignorado (nunca vira HTML). */
  function identidadeValida(i) {
    i = i || {}; var c = i.cores || {}, o = {};
    if (BANNERS.indexOf(texto(i.banner)) >= 0) o.banner = texto(i.banner);
    if (ESTILOS_FONTE[texto(i.fonte)]) o.fonte = texto(i.fonte);
    if (GRAFISMOS[texto(i.grafismo)]) o.grafismo = texto(i.grafismo);
    if (['metalico', 'liso'].indexOf(texto(i.acabamento)) >= 0) o.acabamento = texto(i.acabamento);
    if (i.brilhos === true) o.brilhos = true;
    if (/^#[0-9a-f]{6}$/i.test(texto(i.fundo))) o.fundo = texto(i.fundo).toLowerCase();
    o.cores = {};
    ['marca', 'marca_escura', 'destaque', 'destaque_vivo', 'destaque_profundo', 'cromo_claro', 'cromo_escuro'].forEach(function (k) { if (/^#[0-9a-f]{6}$/i.test(texto(c[k]))) o.cores[k] = texto(c[k]).toLowerCase(); });
    // logo preta, branca ou cinza: a cor neutra não vira cor da marca nem destaque (a paleta do segmento decide, como no paletaDaLogo)
    if (o.cores.marca && neutra(o.cores.marca)) { delete o.cores.marca; delete o.cores.marca_escura; }
    ['destaque', 'destaque_vivo', 'destaque_profundo'].forEach(function (k) { if (o.cores[k] && neutra(o.cores[k])) delete o.cores[k]; });
    if (texto(i.logo_escura)) o.logo_escura = texto(i.logo_escura);
    if (texto(i.observacoes)) o.observacoes = texto(i.observacoes).slice(0, 400);
    return o;
  }
  /** Cor sem tom (preto, branco, cinza): saturação baixa ou quase preta. */
  function neutra(h) { var x = rgb(h), mx = Math.max.apply(null, x) / 255, mn = Math.min.apply(null, x) / 255, l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); return s < 0.18 || l < 0.08 || l > 0.96; }
  /** Cor com contraste mínimo sobre o fundo: escurece (fundo claro) ou clareia (fundo escuro) aos poucos. */
  function ajustar(c, fundo, alvo) {
    var claro = lum(fundo) > 0.4, x = c;
    for (var i = 0; i < 20 && contraste(x, fundo) < alvo; i++) x = misturar(x, claro ? '#000000' : '#ffffff', 0.06);
    return x;
  }
  /** Grafismo tirado do símbolo da logo: entra no lugar do motion graphic do segmento, nas cores da marca. */
  function grafismoHtml(g, nome) {
    var s = sorteio(semente(nome + '·' + g)), j = function (n) { return Math.round((s() - 0.5) * n); };
    var defs = '<defs><linearGradient id="g-gr-a" x1="0" x2="1" y1="0" y2=".4"><stop offset="0" style="stop-color:var(--destaque-vivo)"/><stop offset="1" style="stop-color:var(--marca)"/></linearGradient>' +
      '<linearGradient id="g-gr-b" x1="0" x2="1"><stop offset="0" style="stop-color:var(--destaque-vivo);stop-opacity:.15"/><stop offset=".7" style="stop-color:var(--destaque-vivo)"/></linearGradient>' +
      '<linearGradient id="g-gr-c" x1="0" x2="1"><stop offset="0" style="stop-color:var(--marca);stop-opacity:.1"/><stop offset="1" style="stop-color:var(--marca-escura)"/></linearGradient></defs>';
    if (g === 'laminas') {
      // [x, y, largura, altura, gradiente, opacidade, atraso]: três lâminas grandes como o símbolo e rastros finos embaixo
      // arranjo aprovado pelo Viny em 09/12 (lâminas grandes abraçando o vídeo, como no site da marca)
      var l = [[430 + j(30), 40, 520, 168, 'a', 0.95, 0.15], [250 + j(30), 236, 600, 168, 'a', 0.82, 0.3], [560 + j(20), 236, 360, 168, 'b', 0.55, 0.42],
        [300 + j(40), 440, 470, 120, 'c', 0.5, 0.55], [150 + j(40), 452, 250, 46, 'b', 0.45, 0.68], [210 + j(40), 520, 340, 34, 'c', 0.35, 0.76], [100 + j(40), 572, 210, 26, 'b', 0.3, 0.84], [420 + j(40), 590, 260, 22, 'a', 0.25, 0.92]];
      return '<svg class="grafismo laminas" viewBox="0 0 1000 660" aria-hidden="true">' + defs + l.map(function (x) {
        return '<g class="gr" style="--o:' + x[5] + ';--d:' + x[6] + 's"><g transform="translate(' + x[0] + ' ' + x[1] + ') skewX(-30)"><rect width="' + x[2] + '" height="' + x[3] + '" rx="' + Math.round(x[3] * 0.42) + '" fill="url(#g-gr-' + x[4] + ')"/></g></g>';
      }).join('') + '</svg>';
    }
    if (g === 'arcos') {
      var cx = 640 + j(40), cy = 330 + j(30), a = '';
      for (var k = 0; k < 6; k++) a += '<g class="gr" style="--o:' + (0.85 - k * 0.12).toFixed(2) + ';--d:' + (0.15 + k * 0.12).toFixed(2) + 's"><circle cx="' + cx + '" cy="' + cy + '" r="' + (90 + k * 62) + '" fill="none" stroke="url(#g-gr-' + (k % 2 ? 'c' : 'a') + ')" stroke-width="' + (k < 2 ? 26 - k * 8 : 4) + '"/></g>';
      return '<svg class="grafismo arcos" viewBox="0 0 1000 660" aria-hidden="true">' + defs + a + '</svg>';
    }
    return '';
  }

  // ---------------------------------------------------------------- montagem da página real
  /**
   * d: ExecucaoW7.dadosPagina(...) ({ v, real }).
   * ctx: { modelo (tema.html), wa, base (caminho de assets/), perfil, segmento, composicao, identidade, imagens {papel: {arquivo, largura, altura, posicao, descricao, fonte}},
   *        marcas ({ titulo, itens:[{nome, arquivo, altura}] }), logo_escura, pagina (página do plano), ficha, validarReal (opcional) }
   * Devolve { html, erros, avisos, decisoes }.
   */
  function montar(d, ctx) {
    var v = d.v, r = d.real, c = r.copy || {}, perfil = ctx.perfil, comp = Object.assign({}, ctx.composicao), ident = identidadeValida(ctx.identidade), img = ctx.imagens || {};
    var base = texto(ctx.base), saude = v.setor !== 'geral', decisoes = [], erros = [], avisos = [], modelo = ctx.modo === 'modelo';
    var vr = !modelo && ctx.validarReal ? ctx.validarReal(v, r) : { erros: [], avisos: [] };
    erros = erros.concat(vr.erros); avisos = avisos.concat(vr.avisos);
    if (erros.length) return { html: '', erros: erros, avisos: avisos, decisoes: decisoes };
    var pal = paleta(ctx.ficha || { cores: v.cores }, ident, perfil), fo = Object.assign({}, perfil.fontes || {}, ident.fonte ? ESTILOS_FONTE[ident.fonte] : {});
    var motivo = ident.grafismo ? 'grafismo-' + ident.grafismo : perfil.motivo;
    var raizSite = texto(r.raiz), ig = r.integracoes || {}, integrado = !!(texto(ig.data_cliente) && texto(ig.data_form));
    var wa = digitos(r.whatsapp), wa55 = wa.length >= 12 ? wa : '55' + wa, tel = digitos(r.telefone);
    var pag = ctx.pagina || {}, extras = lista(pag.extras).map(norm);
    function foto(papel, extra) {
      var i = img[papel]; if (!i) return '';
      return '<img src="' + esc(base + i.arquivo) + '" alt="' + esc((extra && extra.alt) || '') + '" width="' + (i.largura || 1600) + '" height="' + (i.altura || 1000) + '" style="object-position:' + esc(i.posicao || '50% 50%') + '"' + (extra && extra.prio ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"') + '>';
    }

    // banner
    var usaFotoBanner = !!img.banner && (comp.hero === 'painel' || pal.hero_fundo === 'escuro');
    if (img.banner && !usaFotoBanner) decisoes.push('foto do banner guardada: no banner claro ela não entra atrás do texto (só na composição painel)');
    var selo = r.selo && texto(r.selo.numero) ? '<p class="selo"><b>' + esc(r.selo.numero) + '</b>' + esc(r.selo.texto) + '</p>' : '';
    var pontos = lista(c.pontos).length ? '<ul class="pontos">' + lista(c.pontos).slice(0, 3).map(function (p) { return '<li>' + CHECK + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>' : '';
    var vd = r.video || null;
    var video = vd && vd.arquivo
      ? '<div class="video" id="video">' + (vd.poster ? '<img src="' + esc(base + vd.poster) + '" alt="' + esc(vd.alt || v.nome) + '" width="1200" height="675" fetchpriority="high">' : '') +
        '<button type="button" data-video="' + esc(base + vd.arquivo) + '" data-evento="play_video_hero" aria-label="Assistir ao vídeo">' + PLAY + '<span class="legenda">' + esc(c.legenda_video || 'Conheça a nossa estrutura') + '</span></button></div>'
      : '<div class="video simulado" id="video"><div class="cena" aria-hidden="true"><span class="bk k1"></span><span class="bk k2"></span><span class="bk k3"></span><span class="varre"></span></div>' +
        '<button type="button" ' + (modelo ? 'data-aviso-video aria-label="Vídeo de apresentação (modelo)"' : 'disabled aria-label="Vídeo em produção"') + '>' + PLAY + '<span class="legenda">' + esc(c.legenda_video || 'Conheça a nossa estrutura') + '</span></button><span class="etiqueta-ilustr selo-video">' + (modelo ? 'Vídeo ilustrativo' : 'Vídeo em produção') + '</span></div>';

    // campo de pergunta (ADR-011): toda página sai inteligente; o catálogo só usa dado confirmado do cliente
    var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zm6-3.5a1 1 0 1 0-2 0 4 4 0 0 1-8 0 1 1 0 1 0-2 0 6 6 0 0 0 5 5.9V20H8.5a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2H13v-2.6a6 6 0 0 0 5-5.9z"/></svg>';
    var SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var convsP = lista(r.convenios).filter(function (x) { return x && texto(x.nome); }).map(function (x) { return texto(x.nome); });
    var onde = 'Estamos em ' + texto(r.endereco) + '.' + (lista(r.atende).length ? ' Atendemos também quem vem de ' + juntar(lista(r.atende)) + '.' : '');
    var itensP = [
      { id: 'local', palavras: ['onde', 'endereco', 'localiza', 'fica', 'chegar', 'perto', 'bairro', 'mapa', 'estaciona'], resposta: onde + ' Se quiser, a equipe manda a localização pelo WhatsApp.', botao: 'Receber a localização no WhatsApp' },
      { id: 'preco', palavras: ['preco', 'valor', 'quanto', 'custa', 'orcamento', 'barato', 'desconto', 'parcela', 'pix', 'cartao', 'pagamento'], resposta: 'Valores e formas de pagamento a equipe informa pelo WhatsApp, de acordo com o que você precisa.', botao: 'Pedir valores no WhatsApp' },
      { id: 'agendar', palavras: ['agendar', 'agenda', 'marcar', 'horario', 'vaga', 'hoje', 'amanha', 'sabado', 'domingo', 'aberto', 'funciona', 'atende'], resposta: 'Dias e horários disponíveis a equipe confirma pelo WhatsApp e já deixa o seu atendimento marcado.', botao: 'Ver horários no WhatsApp' },
      { id: 'servico', palavras: ['faz', 'fazem', 'tem', 'realiza', 'servico', 'trabalha', 'tipo', 'quais'], resposta: 'Trabalhamos com ' + texto(v.servico).toLowerCase() + ' em ' + texto(v.cidade) + '. Conte pelo WhatsApp o que você precisa e a equipe confirma se fazemos e como funciona.', botao: 'Perguntar no WhatsApp' },
      { id: 'contato', palavras: ['telefone', 'ligar', 'whatsapp', 'contato', 'falar', 'atendente', 'humano', 'pessoa'], resposta: 'Você fala com a equipe pelo WhatsApp ou pelo telefone ' + texto(r.telefone) + '.', botao: 'Falar com a equipe no WhatsApp' }
    ];
    if (saude) {
      itensP.push({ id: 'convenio', palavras: ['convenio', 'plano', 'particular', 'aceita', 'cobre'].concat(modelo ? [] : ['unimed', 'amil', 'bradesco', 'sulamerica', 'cassi', 'geap', 'ipasgo', 'hapvida']).concat(convsP.map(function (n) { return norm(n).replace(/[^a-z0-9 ]/g, ' ').trim(); }).filter(Boolean)),
        resposta: modelo ? 'Na página publicada entra a lista real de convênios aceitos. A cobertura do seu plano a equipe confirma pelo WhatsApp.' : convsP.length ? 'Atendemos ' + juntar(convsP.slice(0, 8)) + (convsP.length > 8 ? ', entre outros' : '') + '. A cobertura do seu plano a equipe confirma pelo WhatsApp.' : 'A equipe confirma pelo WhatsApp se atendemos o seu convênio e como funciona o atendimento particular.', botao: 'Confirmar meu convênio no WhatsApp' });
      itensP.push({ id: 'preparo', palavras: ['preparo', 'jejum', 'preparar', 'pedido medico', 'guia', 'resultado', 'laudo', 'demora', 'prazo'], resposta: 'Orientações de preparo, documentos e prazo de resultado a equipe envia pelo WhatsApp, de acordo com o seu caso.', botao: 'Receber as orientações no WhatsApp' });
      itensP.push({ id: 'clinico', palavras: ['dor', 'sintoma', 'remedio', 'diagnostico', 'tratamento', 'cura', 'doenca', 'normal', 'grave', 'falta de ar', 'infarto', 'desmai', 'sangramento', 'convuls', 'avc', 'derrame', 'emergencia', 'socorro', 'urgente'], resposta: 'Por aqui não é possível avaliar sintomas nem indicar tratamento. Quem pode orientar é o profissional de saúde, no atendimento. A equipe ajuda a marcar pelo WhatsApp.', botao: 'Marcar atendimento no WhatsApp' });
    }
    // sem chamada de emergência (ADR-013: quem chega veio de uma busca pelo serviço); só a linha de apoio do CVV para quem fala em se matar
    itensP.push({ id: 'apoio', prioridade: true, palavras: ['suicid', 'me matar', 'quero morrer', 'tirar minha vida', 'me machucar'], resposta: 'Sinto muito que você esteja passando por isso. O CVV escuta 24 horas, de graça e em sigilo, pelo 188. Se quiser, a equipe também conversa com você pelo WhatsApp.', botao: 'Falar com a equipe no WhatsApp' });
    var ia = ctx.ia && texto(ctx.ia.url) && texto(ctx.ia.pagina) ? { url: texto(ctx.ia.url), pagina: texto(ctx.ia.pagina) } : null;
    var catalogo = { itens: itensP, botao: c.cta, texto: texto(c.texto_whatsapp), ia: ia, aviso: 'Resposta automática, com base nas informações desta página. A equipe confirma tudo no atendimento.',
      padrao: { id: 'outro', resposta: 'Essa eu prefiro que a equipe responda com certeza. Mande a sua pergunta pelo WhatsApp e o atendimento retorna.', botao: 'Enviar a pergunta no WhatsApp' } };
    var sugestoes = (saude ? ['Atende o meu convênio?', 'Onde fica?', 'Como agendar?'] : ['Quanto custa?', 'Onde fica?', 'Como agendar?']);
    var perguntaHtml = '<div class="pergunta" id="pergunta"><div class="pg-busca" role="search" aria-label="Pergunte e receba a resposta aqui na página"><label for="pg-q">' + (ia ? 'Tem alguma dúvida? Escreva ou mande um áudio.' : 'Tem alguma dúvida? Pergunte por texto ou por voz.') + '</label>' +
      '<div class="pg-campo"><input id="pg-q" type="search" name="pergunta" maxlength="240" autocomplete="off" enterkeyhint="send" placeholder="' + esc(sugestoes[0]) + '">' +
      '<button type="button" class="pg-mic" aria-label="Perguntar por voz" aria-pressed="false" data-evento="pergunta_voz">' + MIC + '</button>' +
      '<button type="button" class="pg-enviar" aria-label="Perguntar">' + SETA + '</button></div></div>' +
      '<ul class="pg-sug">' + sugestoes.map(function (s) { return '<li><button type="button" data-pergunta="' + esc(s) + '">' + esc(s) + '</button></li>'; }).join('') + '</ul>' +
      '<div class="pg-resposta" aria-live="polite" hidden></div>' +
      '<script type="application/json" id="w7-perguntas">' + JSON.stringify(catalogo).replace(/</g, '\\u003c') + '</script></div>';
    decisoes.push('campo de pergunta com texto e microfone no banner (' + itensP.length + ' temas no catálogo' + (ia ? ', respostas e voz pela IA do Gemini' : '') + ')');

    // depoimentos (sempre a primeira seção depois do banner)
    var deps = lista(r.depoimentos).filter(function (x) { return x && texto(x.video); }), depsPrev = !deps.length && !!r.depoimentos_previstos;
    var depHtml = '';
    if (modelo || deps.length || depsPrev) {
      var etq = modelo ? 'Exemplo ilustrativo' : 'Em produção';
      var itensDep = deps.length
        ? deps.slice(0, 6).map(function (x, i) { return '<li class="dep" data-revela="janela" style="--d:' + (i * 0.14).toFixed(2) + 's">' + (x.poster ? '<img src="' + esc(base + x.poster) + '" alt="" loading="lazy">' : SILHUETA) + '<button type="button" data-video="' + esc(base + x.video) + '" data-evento="play_depoimento" aria-label="Assistir ao depoimento ' + (i + 1) + '"><span class="rot">Depoimento em vídeo</span></button></li>'; }).join('')
        : [0, 1, 2].map(function (i) { return '<li class="dep" data-revela="janela" style="--d:' + (i * 0.14).toFixed(2) + 's">' + SILHUETA + '<div class="dep-capa" role="img" aria-label="Depoimento em vídeo (' + etq.toLowerCase() + ')"><span class="rot"><span class="etiqueta-ilustr">' + etq + '</span>Depoimento em vídeo</span></div></li>'; }).join('');
      depHtml = '<section class="depoimentos" aria-labelledby="t-dep"><div class="wrap"><div class="dep-intro"><div class="cab-sec"><h2 id="t-dep" class="titulo" data-revela="linha">' + esc(c.dep_titulo || perfil.rotulos.depoimentos) + '</h2>' +
        (modelo ? '<span class="chip-ilustr" data-revela="suave" style="--d:.3s">Exemplo ilustrativo</span></div><p class="dep-nota" data-revela="suave" style="--d:.2s">Vídeos curtos, gravados no celular, de quem já foi atendido. Na página publicada entram os depoimentos reais' + (saude ? '. Sem promessa de resultado e sem antes e depois.' : '.') + '</p>'
          : depsPrev ? '<span class="chip-ilustr" data-revela="suave" style="--d:.3s">Em produção</span></div><p class="dep-nota" data-revela="suave" style="--d:.2s">Os vídeos de quem já foi atendido entram aqui assim que forem gravados.</p>' : '</div>') +
        '</div><ul class="deps">' + itensDep + '</ul></div></section>';
      decisoes.push('depoimentos logo depois do banner (' + comp.depoimentos + ')' + (modelo ? ', ilustrativos' : depsPrev ? ', em produção' : ', ' + deps.length + ' vídeo(s)'));
    } else decisoes.push('sem depoimentos combinados: a seção não entra');

    // logos: marcas atendidas (com prova) ou convênios/parceiros da ficha
    var itensLogo = [], tituloLogos = '', listaDlg = '';
    if (modelo) {
      tituloLogos = saude ? 'Aceitamos os principais convênios' : 'Trabalhamos com os principais parceiros';
      itensLogo = LETRAS.map(function (l) { return '<span class="nome-tile"><i aria-hidden="true">' + l + '</i>' + (saude ? 'Convênio ' : 'Parceiro ') + l + '</span>'; });
    } else if (ctx.marcas && lista(ctx.marcas.itens).length) {
      tituloLogos = texto(ctx.marcas.titulo) || perfil.rotulos.logos;
      itensLogo = ctx.marcas.itens.map(function (m) { return '<img src="' + esc(base + m.arquivo) + '" alt="' + esc(m.nome) + '" style="--h:' + (Number(m.altura) || 26) + 'px" loading="lazy">'; });
    } else {
      var convs = lista(r.convenios).filter(function (x) { return x && texto(x.nome); });
      if (convs.length) {
        tituloLogos = c.conv_titulo || perfil.rotulos.logos;
        itensLogo = convs.slice(0, 12).map(function (x) { return x.logo ? '<img class="raster" src="' + esc(base + x.logo) + '" alt="' + esc(x.nome) + '" style="--h:64px;filter:none;opacity:1;border-radius:10px" loading="lazy">' : '<span class="nome-tile"><i aria-hidden="true">' + esc(texto(x.nome).charAt(0).toUpperCase()) + '</i>' + esc(x.nome) + '</span>'; });
        var ordem = convs.map(function (x) { return texto(x.nome); }).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
        listaDlg = '<dialog id="lista-logos" aria-labelledby="t-lista"><div class="dlg-topo"><div><h2 id="t-lista" class="titulo">' + esc(saude ? 'Convênios aceitos' : 'Parceiros') + '</h2><p>' + convs.length + ' ' + (saude ? (convs.length > 1 ? 'convênios' : 'convênio') : (convs.length > 1 ? 'parceiros' : 'parceiro')) + '</p></div>' + FECHAR + '</div>' +
          '<label class="busca"><input type="search" placeholder="Buscar na lista" aria-label="Buscar na lista" data-busca autocomplete="off"></label><ul class="lista">' + ordem.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
          '<p class="lista-vazia" hidden>Nenhum resultado. Fale com a gente pelo WhatsApp.</p><p class="dlg-rodape">Não encontrou o seu? Fale com a gente pelo WhatsApp.</p></dialog>';
      }
    }
    var logosHtml = '';
    if (itensLogo.length) {
      if (comp.logos === 'fios' && itensLogo.length > 6) { comp.logos = lista(perfil.composicao.logos).filter(function (x) { return x !== 'fios'; })[0] || 'faixa'; decisoes.push('logos em ' + comp.logos + ': mais de 6 itens não cabem entre os fios'); }
      var lis = itensLogo.map(function (h, i) { return '<li data-revela="suave" style="--d:' + (0.15 + i * 0.07).toFixed(2) + 's">' + h + '</li>'; }).join('');
      var dups = itensLogo.map(function (h) { return '<li class="dup" aria-hidden="true">' + h.replace(/ alt="[^"]*"/, ' alt=""') + '</li>'; }).join('');
      logosHtml = '<section class="marcas" aria-labelledby="t-logos"><div class="wrap"><div class="cab-sec"><h2 id="t-logos" class="titulo" data-revela="linha">' + esc(tituloLogos) + '</h2>' + (modelo ? '<span class="chip-ilustr" data-revela="suave" style="--d:.3s">Exemplo ilustrativo</span>' : '') + '</div>' +
        '<div class="logos-faixa" data-revela="traco"><ul class="logos-m" style="--n:' + itensLogo.length + '">' + lis + dups + '</ul></div>' +
        (listaDlg ? '<div class="acoes"><button class="btn-lista" type="button" data-abre="lista-logos" data-evento="abrir_lista_convenios">Ver lista completa (' + lista(r.convenios).length + ')</button></div>' : '') + '</div></section>';
      decisoes.push('logos "' + tituloLogos + '" em ' + comp.logos + ' (' + itensLogo.length + ')');
    }

    // seções fora do padrão: só com pedido no plano ("extras")
    var servHtml = '', faixaHtml = '';
    if (extras.indexOf('servicos') >= 0) {
      var alvo = norm(lista(pag.grupos).map(function (g) { return lista(g.palavras).join(' '); }).join(' ') + ' ' + texto(c.subtitulo) + ' ' + texto(pag.servico));
      var servs = lista(perfil.servicos).filter(function (s) { return lista(s.palavras).some(function (w) { return alvo.indexOf(norm(w)) >= 0; }) && img['servico:' + s.imagem]; }).slice(0, 4);
      if (servs.length) {
        servHtml = '<section class="servicos" aria-labelledby="t-serv"><div class="wrap"><div class="cab-sec"><h2 id="t-serv" class="titulo" data-revela="linha">' + esc(perfil.rotulos.servicos) + '</h2></div><ul class="tiles" style="--n:' + servs.length + '">' +
          servs.map(function (s, i) { return '<li data-revela="janela" style="--d:' + (i * 0.12).toFixed(2) + 's"><button class="tile" type="button" data-abre="agendar" data-evento="clique_servico" data-texto-wa="' + esc(s.texto_whatsapp) + '">' + foto('servico:' + s.imagem, { alt: img['servico:' + s.imagem].descricao }) + '<span class="t-txt"><strong>' + esc(s.nome) + '</strong><span class="t-acao">Pedir orçamento</span></span></button></li>'; }).join('') + '</ul></div></section>';
        decisoes.push('seção pedida "' + perfil.rotulos.servicos + '" com ' + servs.length + ' serviços');
      }
    }
    if (extras.indexOf('faixa') >= 0 && img.faixa) {
      var conf = lista((ctx.ficha || {}).diferenciais).filter(function (x) { return x.status === 'confirmado'; }).map(function (x) { return texto(x.texto); });
      var tf = conf.filter(function (t) { return lista((perfil.faixa || {}).titulo).some(function (w) { return norm(t).indexOf(norm(w)) >= 0; }); })[0];
      if (tf) { faixaHtml = '<section class="paralaxe faixa-img" aria-labelledby="t-faixa"><div class="foto">' + foto('faixa') + '</div><div class="wrap"><h2 id="t-faixa" class="titulo" data-revela="linha">' + esc(tf) + '</h2><button class="cta" type="button" data-abre="agendar" data-evento="clique_agendar_faixa">{{WA_ICO}}' + esc(c.cta) + '</button></div></section>'; decisoes.push('faixa pedida: "' + tf + '"'); }
    }

    // localização
    var localTipo = comp.local === 'foto' && !img.local ? 'mapa' : comp.local;
    if (localTipo !== comp.local) decisoes.push('localização em mapa: não há foto de localização no banco');
    comp.local = localTipo;
    var atende = lista(r.atende);
    var localHtml = '<section class="local' + (localTipo === 'foto' ? ' paralaxe' : '') + '" aria-label="Localização" data-local>' +
      (localTipo === 'foto' ? '<div class="foto">' + foto('local') + '</div>' : '<div class="local-fundo" aria-hidden="true"><svg class="mapa" data-mapa data-semente="' + esc(v.nome) + '" data-aneis="16" data-realce="5" data-depois viewBox="0 0 1600 1100" width="1600" height="1100"></svg><span class="pino"><i></i><b></b><b></b></span></div>') +
      '<div class="wrap"><p class="local-rot" data-revela="suave">' + PIN + esc(perfil.rotulos.local) + '</p><p class="end titulo" data-revela="linha">' + esc(r.endereco) + '</p>' +
      (r.como_chegar === false ? '' : '<a class="chegar" data-revela="suave" style="--d:.25s" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(r.endereco).replace(/%20/g, '+') + '" target="_blank" rel="noopener" data-evento="clique_como_chegar">Como chegar</a>') +
      (atende.length ? '<p class="atende" data-revela="suave" style="--d:.35s">Atendemos também quem vem de ' + esc(juntar(atende)) + '.</p>' : '') + '</div></section>';

    // integrações (as mesmas da página padrão)
    var gtm = /^GTM-[A-Z0-9]+$/.test(texto(ig.gtm)) ? texto(ig.gtm) : '', ads = /^AW-\d+$/.test(texto(ig.google_ads)) ? texto(ig.google_ads) : '';
    var head = (gtm ? "<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','" + gtm + "');</script>" : '') +
      (ads && !gtm ? '<script async src="https://www.googletagmanager.com/gtag/js?id=' + ads + '"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","' + ads + '");</script>' : '');
    var attrs = integrado
      ? 'data-win7-form data-cliente="' + esc(ig.data_cliente) + '" data-form="' + esc(ig.data_form) + '" data-whatsapp="' + esc(wa55) + '" data-texto="' + esc(c.texto_whatsapp) + '" data-identificacao="' + esc(texto(r.identificacao)) + '"'
      : 'data-pre-integracao data-whatsapp="' + esc(wa55) + '" data-texto="' + esc(c.texto_whatsapp) + '"';
    var logoSrc = texto(r.logoSrc) || (pal.tom === 'escuro' && ctx.logo_escura ? base + ctx.logo_escura : base + r.logo);
    var banner = usaFotoBanner ? '<div class="banner-img">' + foto('banner', { prio: true }) + '</div>' : '';
    var trocas = {
      TOM: pal.tom, HERO_FUNDO: pal.hero_fundo, HERO: comp.hero, DEP: comp.depoimentos, LOGOS: comp.logos, LOCAL_TIPO: localTipo, MOTIVO: motivo, ESTILO_TITULO: fo.estilo === 'italic' ? 'italic' : 'normal', ACABAMENTO: esc(ident.acabamento || 'liso'),
      ASSINATURA: esc(ctx.segmento + ' · ' + assinatura(comp) + ' · ' + motivo),
      TITULO: esc(c.title), META_DESC: esc(c.description), FONTES_LINK: esc(fo.link || ''),
      PRELOAD: usaFotoBanner ? '<link rel="preload" as="image" href="' + esc(base + img.banner.arquivo) + '" fetchpriority="high">' : '',
      HEAD_EXTRA: head, BODY_INICIO: gtm ? '<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=' + gtm + '" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>' : '',
      COR_MARCA: pal.marca, COR_ESCURA: pal.marca_escura, COR_DESTAQUE: pal.destaque, COR_DESTAQUE_VIVO: pal.destaque_vivo, COR_DESTAQUE_FUNDO: pal.destaque_fundo, COR_APOIO: pal.apoio,
      COR_CROMO_CLARO: pal.cromo_claro, COR_CROMO_ESCURO: pal.cromo_escuro, COR_FUNDO: pal.fundo, COR_HERO: pal.hero, COR_CIDADE: pal.cidade, COR_TITULO: pal.titulo,
      FONTE_TITULO: fo.titulo || 'system-ui,sans-serif', FONTE_TEXTO: fo.texto || 'system-ui,sans-serif', LARGURA_TITULO: fo.largura || '100%', PESO_TITULO: String(fo.peso || 600), CAIXA_TITULO: fo.caixa || 'none', ESPACO_TITULO: fo.espaco || '-.02em',
      NOME: esc(v.nome), LOGO_SRC: esc(logoSrc), LOGO_ALT: esc(texto(c.alt_logo) || v.nome), RT: saude && texto(r.rt) ? '<p class="rt">RT: ' + esc(r.rt) + '</p>' : '',
      FORM_ATTRS: attrs, TEL: 'tel:+55' + tel, FONE: esc(r.telefone),
      COM_FOTO: usaFotoBanner ? ' com-foto' : '', BANNER_IMG: banner, MOTIVO_HTML: ident.grafismo ? grafismoHtml(ident.grafismo, v.nome) : motivoHtml(perfil.motivo, v.nome), SELO: selo, BRILHO: ident.brilhos ? '<span class="brilho" aria-hidden="true"></span>' : '',
      SERVICO: esc(v.servico), CIDADE: esc(v.cidade), SUB: esc(c.subtitulo), CTA: esc(c.cta), VIDEO: video, PERGUNTA: perguntaHtml, PONTOS: pontos,
      DEPOIMENTOS: depHtml, LOGOS_SECAO: logosHtml, SERVICOS: servHtml, FAIXA: faixaHtml, LOCAL: localHtml,
      NOME_RODAPE: esc(texto(v.nome).toUpperCase()), POLITICA_HREF: esc(raizSite + 'politica-de-privacidade/'), ETIQUETA: esc(base + 'win7-etiqueta.webp'),
      DIALOGOS: listaDlg, SCRIPT_FORM: integrado ? '<script src="' + esc(base) + 'win7-form.js"' + (texto(ig.data_token) ? ' data-token="' + esc(ig.data_token) + '"' : '') + ' defer></script>' : ''
    };
    if (modelo) Object.assign(trocas, {
      HEAD_EXTRA: '', SCRIPT_FORM: '', FORM_ATTRS: 'data-modelo', TEL: '#modelo', POLITICA_HREF: '#politica',
      BODY_INICIO: '<div class="faixa-modelo" role="note" aria-label="Aviso de modelo"><div class="wrap"><span class="cores" aria-hidden="true"><i></i><i></i><i></i><i></i></span><p><span class="longa"><b>Modelo para aprovação</b> · vídeo, ' + (saude ? 'convênios' : 'parceiros') + ' e depoimentos são ilustrativos · página não publicada</span><span class="curta"><b>Modelo para aprovação</b> · conteúdo ilustrativo</span></p></div></div>',
      RT: saude ? '<p class="rt">RT: ' + esc(texto(r.rt) || 'Dr(a). Nome Sobrenome · CRM/UF 00000') + '</p>' : '',
      DIALOGOS: dialogosModelo(saude)
    });
    var html = blocos(String(ctx.modelo || ''), { real: !modelo, modelo: modelo }).replace(/\{\{([A-Z_0-9]+)\}\}/g, function (m, k) { return k === 'WA' || k === 'WA_ICO' ? m : (k in trocas ? trocas[k] : m); });
    html = html.split('{{WA_ICO}}').join('<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="{{WA}}"/></svg>').split('{{WA}}').join(ctx.wa || '');
    // sem logo (modelo sem o arquivo): o nome entra no lugar, em texto
    if (!texto(r.logoSrc) && !texto(r.logo)) html = html.replace(/(<a class="logo"[^>]*>)<img [^>]*>/, '$1<span class="logo-nome">' + esc(v.nome) + '</span>');
    var restos = html.match(/\{\{[A-Z_0-9]+\}\}/g);
    if (restos) erros.push('Marcador sem valor no modelo elegante: ' + restos.join(', '));
    decisoes.unshift((modelo ? 'modelo da reunião · ' : '') + 'composição ' + assinatura(comp) + ' · ' + (ident.grafismo ? 'grafismo da logo: ' + GRAFISMOS[ident.grafismo] : 'motion graphic ' + perfil.motivo) + ' · tom ' + pal.tom + ' com banner ' + pal.hero_fundo + (ident.fonte ? ' · letra da logo: ' + ESTILOS_FONTE[ident.fonte].nome : ''));
    return { html: erros.length ? '' : html, erros: erros, avisos: avisos, decisoes: decisoes, composicao: comp };
  }

  /** Blocos <!--se:x-->...<!--/se:x--> do modelo: ficam só os ligados. */
  function blocos(html, marcas) {
    return html.replace(/<!--se:([a-z]+)-->([\s\S]*?)<!--\/se:\1-->/g, function (m, k, dentro) { return marcas[k] ? dentro : ''; });
  }
  function dialogo(id, titulo, sub, texto_) {
    return '<dialog id="' + id + '" aria-labelledby="t-' + id + '"><div class="dlg-topo"><div><h2 id="t-' + id + '" class="titulo">' + esc(titulo) + '</h2><p>' + esc(sub) + '</p></div>' + FECHAR + '</div>' +
      '<div class="agendar-corpo"><p>' + esc(texto_) + '</p><button class="ok" type="button" data-fecha>Entendi</button></div></dialog>';
  }
  /** Avisos do modelo da reunião (ADR-006): nada é enviado; vídeo e política entram na página publicada. */
  function dialogosModelo(saude) {
    var da = saude ? 'da clínica' : 'da empresa';
    return dialogo('aviso', 'Modelo para aprovação', 'Nada foi enviado', 'Na página publicada, este botão abre a conversa no WhatsApp ' + da + ' e registra o contato para medir os anúncios. Neste modelo nenhum dado é enviado nem guardado.') +
      dialogo('aviso-video', 'Vídeo de apresentação', 'Modelo para aprovação', 'Aqui entra o vídeo de apresentação ' + da + ': gravado pela equipe, a partir de um roteiro da Win7 ou criado com IA. Ele mostra a estrutura e a equipe para quem chega pelo anúncio.') +
      dialogo('aviso-politica', 'Política de privacidade', 'Modelo para aprovação', 'Na página publicada, este link abre a política de privacidade ' + da + ', conforme a LGPD: quem cuida dos dados, o que é coletado, para que serve e como pedir a exclusão.');
  }

  /**
   * Dados da LP modelo da reunião a partir do diagnóstico (Motor 1, ADR-006), no formato de ExecucaoW7.dadosPagina.
   * opcoes: { L (LpModeloW7), logo ('logo.png'), logoSrc (src pronto: data URI na prévia), cores, servico, perfil }.
   */
  function dadosDoDiagnostico(diag, opcoes) {
    opcoes = opcoes || {};
    var v = opcoes.L.variaveis(diag, { logo: opcoes.logo || '', cores: opcoes.cores || null, servico: opcoes.servico, base: 1, token: '' });
    var saude = v.setor !== 'geral', perfil = opcoes.perfil || {};
    // até 3 serviços; o que já tem " e " no nome só entra se couber sem repetir o "e" na frase
    var servs = (lista(v.servicos).length ? v.servicos : [v.servico]).slice(0, 3).filter(function (s, i, l) { return i < l.length - 1 || l.length < 3 || !/ e /.test(texto(s)); });
    var sub = juntar(servs.map(function (s, i) { s = texto(s); return i ? s.charAt(0).toLowerCase() + s.slice(1) : s; })) + ' com agendamento rápido pelo WhatsApp.';
    var cta = texto(perfil.cta_modelo) || (saude ? 'Agendar exame' : 'Pedir orçamento');
    var logoSrc = texto(opcoes.logoSrc) || '';
    return { v: v, real: {
      copy: { title: v.servico + ' em ' + v.cidade + (v.uf ? ' ' + v.uf : '') + ' · modelo para aprovação', description: 'Modelo de página para aprovação. Conteúdo ilustrativo, página não publicada.',
        subtitulo: sub, cta: cta, texto_whatsapp: 'Olá, vim pela página e quero informações sobre ' + texto(v.servico).toLowerCase() + '.', legenda_video: 'Conheça a nossa estrutura',
        dep_titulo: 'Depoimentos de ' + (saude ? 'pacientes' : 'clientes'), alt_logo: v.nome, pontos: [] },
      raiz: '', logo: v.logo || '', logoSrc: logoSrc, telefone: v.telefone || '(DDD) 0000-0000', whatsapp: '', endereco: v.endereco || (v.cidade + (v.uf ? '/' + v.uf : '')),
      rt: v.rt || '', convenios: [], depoimentos: [], depoimentos_previstos: true, como_chegar: !!v.endereco, video: null, integracoes: {}, atende: []
    } };
  }
  /** Segmento a partir do diagnóstico: nome, segmento informado e serviços em foco. */
  function segmentoDoDiagnostico(diag, perfis) {
    var c = (diag && diag.cliente) || {};
    var servs = lista(c.servicos_foco).map(function (x) { return { servico: texto(x && x.nome || x) }; });
    return escolherSegmento({ cliente: { nome: c.nome }, paginas: servs, publico: texto(c.segmento) }, { paginas: [] }, perfis);
  }
  /** O que o assistente da página pode usar (vai para o servidor junto com a página; nada de dado pessoal). */
  function contextoAssistente(d, ctx) {
    var v = d.v, r = d.real, c = r.copy || {}, perfil = ctx.perfil || {}, modelo = ctx.modo === 'modelo';
    return { versao: 1, modo: modelo ? 'modelo' : 'real', nome: texto(v.nome), setor: v.setor === 'geral' ? 'geral' : 'saude', segmento: texto(perfil.nome), cidade: texto(v.cidade), uf: texto(v.uf),
      servico: texto(v.servico), servicos: lista(v.servicos).map(texto).slice(0, 8), endereco: texto(r.endereco), telefone: modelo ? '' : texto(r.telefone),
      convenios: modelo ? [] : lista(r.convenios).map(function (x) { return texto(x && x.nome); }).filter(Boolean).slice(0, 40),
      diferenciais: lista(c.pontos).map(texto).slice(0, 6), atende: lista(r.atende).map(texto).slice(0, 8), cta: texto(c.cta), rt: modelo ? '' : texto(r.rt) };
  }

  /** Conferência própria do modelo elegante (além da conferirReal): a ordem das seções. */
  function conferir(html, opcoes) {
    opcoes = opcoes || {};
    var erros = [], corpo = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    var pos = function (re) { var m = re.exec(corpo); return m ? m.index : -1; };
    var hero = pos(/<section class="hero"/), dep = pos(/<section class="depoimentos"/), logos = pos(/<section class="marcas"/), local = pos(/<section class="local/);
    var depois = corpo.slice(hero).match(/<\/section>\s*<section class="([a-z-]+)/);
    if (dep >= 0 && depois && depois[1] !== 'depoimentos') erros.push('Depoimentos precisam vir logo depois do banner.');
    if (logos >= 0 && dep >= 0 && logos < dep) erros.push('Logos antes dos depoimentos.');
    if (local < 0 || (logos >= 0 && local < logos)) erros.push('Localização fora do lugar (vem por último).');
    if (!opcoes.extras && /<section class="(servicos|paralaxe faixa-img)"/.test(corpo)) erros.push('Seção fora do padrão sem pedido.');
    if (!/<meta name="w7-modelo" content="elegante · /.test(html)) erros.push('Página sem a assinatura do modelo elegante.');
    if (opcoes.ia) {
      var catIa = null;
      try { catIa = JSON.parse((/<script type="application\/json" id="w7-perguntas">([\s\S]*?)<\/script>/.exec(html) || [])[1] || 'null'); } catch (e) { catIa = null; }
      if (!catIa || !catIa.ia || !catIa.ia.url || !/^[a-z0-9]{6,40}$/.test(String(catIa.ia.pagina || ''))) erros.push('Página sem o assistente de IA com texto e voz (ADR-019): toda LP sai com ele, no onboarding e na criação.');
    }
    if (!/<div class="pergunta" id="pergunta">/.test(corpo) || !/class="pg-mic"/.test(corpo) || !/id="w7-perguntas"/.test(html)) erros.push('Página sem o campo de pergunta com microfone (ADR-011).');
    if (/tel:19[23]|\bsamu\b|bombeiro/i.test(html.replace(/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+/g, ''))) erros.push('Chamada de emergência (SAMU ou bombeiros) na página: fora do padrão desde 09/12 (ADR-013).');
    return { erros: erros };
  }

  raiz.LpEleganteW7 = { VERSAO: VERSAO, HEROS: HEROS, DEPS: DEPS, LOGOS: LOGOS, LOCAIS: LOCAIS, MOTIVOS: MOTIVOS,
    norm: norm, contraste: contraste, paleta: paleta, escolherSegmento: escolherSegmento, escolherComposicao: escolherComposicao, assinatura: assinatura, motivoHtml: motivoHtml, grafismoHtml: grafismoHtml, identidadeValida: identidadeValida, ESTILOS_FONTE: ESTILOS_FONTE, GRAFISMOS: GRAFISMOS, montar: montar, conferir: conferir,
    blocos: blocos, dadosDoDiagnostico: dadosDoDiagnostico, segmentoDoDiagnostico: segmentoDoDiagnostico, contextoAssistente: contextoAssistente };
})(typeof globalThis !== 'undefined' ? globalThis : this);
