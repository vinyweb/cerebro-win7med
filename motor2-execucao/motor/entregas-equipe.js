/* Cérebro Win7 · Robô 3 · pacote da equipe (ADR-016). Roda no Node (robo3.mjs) e não depende de nada externo.
   Monta o PDF único dos roteiros de vídeo (16:9, cenas de 10 a 20 s, com o guia de gravação anexado depois),
   valida o plano do Google Meu Negócio escrito pela IA (gmn.json, esquema w7-gmn) e monta o documento da equipe do GMN,
   e escreve os avisos de fim de execução para o WhatsApp (quem envia é o agente, pelo conector do Mac Mini).
   A IA só escreve dados; HTML e textos fixos saem daqui. Depende de MotorDiagnostico e ExecucaoW7. */
(function (raiz) {
  'use strict';
  var M = raiz.MotorDiagnostico, X = raiz.ExecucaoW7;
  var VERSAO = '1.0.0';

  function texto(x) { return x === undefined || x === null ? '' : String(x).trim(); }
  function lista(x) { return Array.isArray(x) ? x : []; }
  function esc(s) { return texto(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function digitos(t) { return texto(t).replace(/\D/g, ''); }
  function dois(n) { return String(n).padStart(2, '0'); }
  function temTravessao(t) { return /[–—]/.test(texto(t)); }

  // ---------------------------------------------------------------- roteiros de vídeo (16:9, por cenas)
  /** Os 9 blocos do roteiro (7, 6, 6, 6, 6, 6, 7, 7 e 7 s) viram 4 cenas de gravação de 10 a 20 s, como o guia manda. */
  var CENAS = [
    { nome: 'Abertura', blocos: [0, 1], dica: 'A primeira frase é fixa: fale exatamente como está escrita, sem trocar nenhuma palavra.' },
    { nome: 'O problema e a solução', blocos: [2, 3], dica: 'Fale como se estivesse explicando para uma pessoa só, olhando para a lente.' },
    { nome: 'Diferenciais e prova', blocos: [4, 5, 6], dica: 'É a cena mais longa: respire entre as frases. Errou, grave só esta cena de novo.' },
    { nome: 'Chamada final', blocos: [7, 8], dica: 'Termine sorrindo e olhando para a lente. Segure dois segundos antes de parar de gravar.' }
  ];
  var CORES_CENA = ['#f2b51f', '#2f7cc1', '#27a548', '#e23b3b'];

  function cenasDoRoteiro(blocos) {
    var ini = 0, inicios = X.TEMPOS.map(function (s) { var a = ini; ini += s; return a; });
    return CENAS.map(function (c, i) {
      var bs = c.blocos.map(function (k) { var b = lista(blocos)[k] || {}; return { tipo: texto(b.tipo), rotulo: X.ROTULO_BLOCO[b.tipo] || texto(b.tipo), fala: texto(b.fala), cena: texto(b.cena), de: inicios[k], ate: inicios[k] + X.TEMPOS[k] }; });
      return { numero: i + 1, nome: c.nome, dica: c.dica, blocos: bs, de: bs[0].de, ate: bs[bs.length - 1].ate, segundos: bs[bs.length - 1].ate - bs[0].de, palavras: bs.reduce(function (a, b) { return a + (b.fala ? b.fala.split(/\s+/).length : 0); }, 0) };
    });
  }

  /** O "7" da marca em quatro formas, para a capa (só formas simples, sem cópia de arte). */
  function seteSvg() {
    return '<svg viewBox="0 0 400 540" aria-hidden="true"><polygon points="40,70 330,70 300,150 40,150" fill="#f2b51f"/><polygon points="330,70 380,70 250,330 190,300" fill="#e23b3b"/>' +
      '<polygon points="150,300 230,420 90,420" fill="#2f7cc1"/><polygon points="270,330 360,330 330,420 250,420" fill="#27a548"/></svg>';
  }

  function docRoteiros(f, plano, opcoes) {
    opcoes = opcoes || {};
    var c = f.cliente || {}, saude = c.setor !== 'geral', a = opcoes.ativos || {};
    var marca = saude ? 'Win7 Med Imagem' : 'Win7', logo = saude ? a.logo : a.logoGeral;
    var nome = texto(((f.fatos || {}).nome_publico || {}).valor) || texto(c.nome);
    var porIa = (f.video || {}).opcao === 'ia';
    var paginas = lista(plano.paginas);
    var slides = [];
    var fontes = a.fonte400 ? '@font-face{font-family:"Outfit";src:url(' + a.fonte400 + ') format("woff2");font-weight:400}@font-face{font-family:"Outfit";src:url(' + a.fonte700 + ') format("woff2");font-weight:700}' : '';
    var logoHtml = logo ? '<img class="logo" src="' + logo + '" alt="' + esc(marca) + '">' : '<b class="logo-txt">' + esc(marca) + '</b>';
    function topo(rotulo) { return '<header class="topo">' + logoHtml + '<span class="rotulo"><i></i>' + esc(rotulo) + '</span></header><div class="linha"><span></span></div>'; }

    // capa
    slides.push('<section class="slide capa"><div class="capa-esq">' + logoHtml + '<p class="sobre">Roteiros de vídeo · ' + esc(marca) + '</p>' +
      '<h1>Roteiros de vídeo<br><span>' + esc(nome) + '</span></h1><div class="traco"></div>' +
      '<p class="lead">' + (porIa ? 'Os roteiros dos vídeos do topo de cada página. A Win7 monta os vídeos com IA a partir das fotos que vocês enviarem.' : 'Os roteiros dos vídeos do topo de cada página. Grave por cenas, no celular, na horizontal. O guia de gravação está no fim deste arquivo.') + '</p>' +
      '<ul class="chips">' + paginas.map(function (p) { return '<li>' + esc(p.servico) + '</li>'; }).join('') + '<li>Guia de gravação</li></ul>' +
      '<p class="edicao">' + esc(opcoes.data || new Date().toLocaleDateString('pt-BR')) + ' · Material da ' + esc(saude ? 'Win7 Med' : 'Win7') + ' para ' + esc(nome) + '</p></div>' +
      '<div class="capa-dir">' + seteSvg() + '</div></section>');

    paginas.forEach(function (p, ip) {
      var cenas = cenasDoRoteiro((p.roteiro || {}).blocos), total = cenas[cenas.length - 1].ate;
      var rotPag = 'Página ' + (ip + 1) + ' · ' + texto(p.servico);
      var v = f.video || {};
      var quem = porIa ? 'Vídeo feito com IA pela Win7, a partir das fotos da estrutura enviadas por vocês.' : 'Quem aparece grava no celular, na horizontal, cena por cena.' + (texto(v.responsavel) ? ' Responsável: ' + texto(v.responsavel) + '.' : '');
      slides.push('<section class="slide">' + topo(rotPag) + '<h2>' + esc(p.servico) + ' em ' + esc(c.cidade) + ': o vídeo do topo da página</h2>' +
        '<div class="dupla"><ol class="itens">' +
        '<li><span>01</span><div><b>Duração</b><p>' + total + ' segundos, em ' + cenas.length + ' cenas de ' + Math.min.apply(null, cenas.map(function (x) { return x.segundos; })) + ' a ' + Math.max.apply(null, cenas.map(function (x) { return x.segundos; })) + ' segundos.</p></div></li>' +
        '<li><span>02</span><div><b>Quem grava</b><p>' + esc(quem) + '</p></div></li>' +
        '<li><span>03</span><div><b>Onde entra</b><p>No topo da página ' + esc(X.urlFinal(f, p).replace(/^https:\/\//, '')) + (texto(v.prazo) ? ', com o vídeo pronto até ' + esc(v.prazo) : '') + '.</p></div></li></ol>' +
        '<div class="cartao tempo"><p class="eyebrow">Linha do tempo</p>' + cenas.map(function (cn, i) {
          return '<div class="faixa"><div class="faixa-top"><b>Cena ' + cn.numero + ' · ' + esc(cn.nome) + '</b><span>' + cn.de + ' a ' + cn.ate + ' s</span></div><div class="barra"><i style="margin-left:' + (100 * cn.de / total).toFixed(2) + '%;width:' + (100 * cn.segundos / total).toFixed(2) + '%;background:' + CORES_CENA[i] + '"></i></div>' +
            '<p class="inicio">"' + esc(cn.blocos[0].fala.split(/\s+/).slice(0, 9).join(' ')) + '..."</p></div>';
        }).join('') + '</div></div></section>');
      cenas.forEach(function (cn, i) {
        var visual = cn.blocos.filter(function (b) { return b.cena; });
        slides.push('<section class="slide">' + topo(texto(p.servico) + ' · Cena ' + cn.numero + ' de ' + cenas.length) + '<h2>Cena ' + cn.numero + ' · ' + esc(cn.nome) + ' <small>' + cn.de + ' a ' + cn.ate + ' s · ' + cn.segundos + ' segundos</small></h2>' +
          '<div class="cena-grade"><div class="cartao fala" style="border-top-color:' + CORES_CENA[i] + '"><p class="eyebrow">Fala para ler em voz alta</p>' +
          cn.blocos.map(function (b) { return '<div class="trecho"><span class="tag">' + esc(b.rotulo) + ' · ' + b.de + ' a ' + b.ate + ' s</span><p>' + esc(b.fala) + '</p></div>'; }).join('') + '</div>' +
          '<div class="lado"><div class="cartao mini"><p class="eyebrow">Na tela</p>' + (visual.length ? visual.map(function (b) { return '<p><b>' + esc(b.rotulo) + ':</b> ' + esc(b.cena) + '</p>'; }).join('') : '<p>' + (porIa ? 'Fotos da estrutura em movimento suave, com a fala em locução.' : 'Você falando para a câmera, enquadrado do peito para cima, com a luz de frente.') + '</p>') + '</div>' +
          '<div class="cartao mini dica"><p class="eyebrow">Dica da cena</p><p>' + esc(cn.dica) + '</p></div>' +
          '<p class="conta">' + cn.palavras + ' palavras · cerca de ' + M.decimal(cn.palavras / cn.segundos, 1) + ' por segundo</p></div></div></section>');
      });
    });
    var n = slides.length;
    var corpo = slides.map(function (s, i) {
      if (i === 0) return s;
      return s.replace(/<\/section>$/, '<footer class="rodape"><span><b>' + esc(marca) + '</b> · Roteiros de vídeo · ' + esc(nome) + '</span><span class="num">' + dois(i + 1) + ' / ' + dois(n) + '</span></footer></section>');
    }).join('\n');
    return '<!doctype html>\n<html lang="pt-BR">\n<head><meta charset="utf-8"><title>Roteiros de vídeo · ' + esc(nome) + '</title>\n<style>' + fontes + (opcoes.css || '') + '</style></head>\n<body class="roteiros">\n' + corpo + '\n</body>\n</html>\n';
  }

  // ---------------------------------------------------------------- Google Meu Negócio (gmn.json, esquema w7-gmn)
  var GMN_SCHEMA = 'w7-gmn';
  var LIMITES_GMN = { categoria: 100, secundarias: 9, descricao_min: 250, descricao: 750, servicos: 20, servico_nome: 120, servico_desc: 300, fotos: 10, foto_orientacao: 200, foto_qtd: 20,
    publicacoes: 4, publicacao_min: 100, publicacao: 1500, publicacao_titulo: 58, pedido: 500, resposta_min: 40, resposta: 600, atributos: 15, atributo: 60 };
  /** Botões de publicação que o Perfil da Empresa oferece em português. */
  var BOTOES_GMN = ['Reservar', 'Ligar agora', 'Saiba mais', 'Fazer pedido', 'Comprar', 'Inscrever-se'];
  var UTM_GMN = 'utm_source=google&utm_medium=organic&utm_campaign=gmn';
  /** Na saúde, a resposta pública nunca confirma que quem avaliou foi atendido (LGPD e ética médica). */
  var CONFIRMA_ATENDIMENTO = [/\b(seu|sua|seus|suas) (exame|exames|consulta|consultas|atendimento|tratamento|resultado|resultados|laudo|laudos|procedimento|cirurgia|diagnostico)\b/, /\bpaciente\b/, /\bprontuario/, /\besteve (aqui|conosco)\b/, /\bquando (voce|o senhor|a senhora) (veio|esteve)\b/];
  var INCENTIVO = /\b(desconto|brinde|sorteio|premio|cupom|gratis|cortesia|em troca)\b/;

  function urlComUtm(u) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + UTM_GMN; }
  function confirmados(f, plano) {
    var fx = f.fatos || {}, partes = [];
    Object.keys(fx).forEach(function (k) { if (fx[k] && fx[k].status === 'confirmado') partes.push(texto(fx[k].valor)); });
    lista(f.diferenciais).forEach(function (d) { if (d.status === 'confirmado') partes.push(texto(d.texto)); });
    lista(f.cidades).forEach(function (x) { partes.push(texto(x)); });
    lista((f.convenios || {}).lista).forEach(function (x) { partes.push(texto(x)); });
    lista((plano || {}).paginas).forEach(function (p) { var cp = p.copy || {}; partes.push(texto(p.servico), texto(cp.subtitulo), texto(cp.description)); lista(cp.pontos).forEach(function (x) { partes.push(texto(x)); }); });
    return partes.join(' ');
  }
  function numeros(t) { return (texto(t).match(/\d+(?:[.,]\d+)?/g) || []).map(function (n) { return n.replace(',', '.'); }); }

  function validarGmn(g, f, plano) {
    var erros = [], avisos = [], L = LIMITES_GMN, saude = (f.cliente || {}).setor !== 'geral';
    if (!g || typeof g !== 'object') return { erros: ['gmn.json vazio ou fora do formato.'], avisos: [] };
    if (g.schema !== GMN_SCHEMA || g.versao !== 1) erros.push('gmn.json: use "schema": "' + GMN_SCHEMA + '" e "versao": 1.');
    var base = ' ' + X.norm(confirmados(f, plano)) + ' ', numsOk = {};
    numeros(confirmados(f, plano)).forEach(function (n) { numsOk[n] = 1; });
    var aConf = lista(f.diferenciais).filter(function (d) { return d.status === 'a_confirmar'; }).map(function (d) { return X.norm(d.texto); })
      .concat(Object.keys(f.fatos || {}).filter(function (k) { return f.fatos[k] && f.fatos[k].status === 'a_confirmar' && texto(f.fatos[k].valor); }).map(function (k) { return X.norm(f.fatos[k].valor); }));
    function conferir(rot, t, max, min) {
      t = texto(t);
      if (!t) { erros.push(rot + ': vazio.'); return; }
      if (max && t.length > max) erros.push(rot + ': ' + t.length + ' caracteres, máximo ' + max + '.');
      if (min && t.length < min) erros.push(rot + ': ' + t.length + ' caracteres, mínimo ' + min + '.');
      if (temTravessao(t)) erros.push(rot + ': travessão (use vírgula ou dois pontos).');
      X.proibidas(t).forEach(function (p) { erros.push(rot + ': ' + p + ' é proibido.'); });
      if (/R\$\s*\d/.test(t) || /\b\d+ reais\b|\ba partir de \d|\bprecos?\b|\bvalor (do|da|de|dos|das) (exame|exames|consulta|procedimento)/.test(X.norm(t))) erros.push(rot + ': preço não entra no Google Meu Negócio (a equipe confirma pelo WhatsApp).');
      if (/https?:\/\/|www\.|\.com\.br\b/i.test(t)) erros.push(rot + ': link no texto (o Google recusa; o link vai no campo do site ou no botão).');
      if (/\(?\d{2}\)?\s?\d{4,5}[-\s]?\d{4}/.test(t)) erros.push(rot + ': telefone no texto (o Google recusa; o telefone vai no campo próprio).');
      numeros(t).forEach(function (n) { if (!numsOk[n]) erros.push(rot + ': o número "' + n + '" não está em nenhum dado confirmado da ficha nem do plano.'); });
      var nt = X.norm(t);
      aConf.forEach(function (a) { if (a && a.length > 8 && nt.indexOf(a) >= 0) erros.push(rot + ': usa um dado ainda a confirmar com o cliente ("' + a + '").'); });
    }
    conferir('Categoria principal', g.categoria_principal, L.categoria);
    var sec = lista(g.categorias_secundarias);
    if (sec.length > L.secundarias) erros.push('Categorias secundárias: ' + sec.length + ', máximo ' + L.secundarias + '.');
    sec.forEach(function (s, i) { conferir('Categoria secundária ' + (i + 1), s, L.categoria); if (X.norm(s) === X.norm(g.categoria_principal)) erros.push('Categoria secundária ' + (i + 1) + ' repete a principal.'); });
    conferir('Descrição', g.descricao, L.descricao, L.descricao_min);
    var sv = lista(g.servicos);
    if (!sv.length || sv.length > L.servicos) erros.push('Serviços: de 1 a ' + L.servicos + ' (estão ' + sv.length + ').');
    sv.forEach(function (s, i) { conferir('Serviço ' + (i + 1) + ' (nome)', (s || {}).nome, L.servico_nome); conferir('Serviço ' + (i + 1) + ' (descrição)', (s || {}).descricao, L.servico_desc); });
    lista((plano || {}).paginas).forEach(function (p) { if (!sv.some(function (s) { return X.norm((s || {}).nome) === X.norm(p.servico); })) erros.push('Serviços: falta "' + texto(p.servico) + '", que tem página própria.'); });
    var fotos = lista(g.fotos);
    if (!fotos.length || fotos.length > L.fotos) erros.push('Fotos: de 1 a ' + L.fotos + ' tipos de foto.');
    fotos.forEach(function (x, i) {
      x = x || {};
      if (!texto(x.tipo)) erros.push('Foto ' + (i + 1) + ': falta o tipo.');
      if (!(Number.isInteger(x.quantidade) && x.quantidade >= 1 && x.quantidade <= L.foto_qtd)) erros.push('Foto ' + (i + 1) + ': quantidade de 1 a ' + L.foto_qtd + '.');
      if (texto(x.orientacao).length > L.foto_orientacao || temTravessao(x.orientacao) || temTravessao(x.tipo)) erros.push('Foto ' + (i + 1) + ': orientação até ' + L.foto_orientacao + ' caracteres, sem travessão.');
    });
    var pubs = lista(g.publicacoes);
    if (pubs.length !== L.publicacoes) erros.push('Publicações: são exatamente ' + L.publicacoes + ' (estão ' + pubs.length + ').');
    pubs.forEach(function (x, i) {
      x = x || {};
      conferir('Publicação ' + (i + 1), x.texto, L.publicacao, L.publicacao_min);
      if (texto(x.titulo)) conferir('Publicação ' + (i + 1) + ' (título)', x.titulo, L.publicacao_titulo);
      if (BOTOES_GMN.indexOf(texto(x.botao)) < 0) erros.push('Publicação ' + (i + 1) + ': botão "' + texto(x.botao) + '" não existe no Google. Use ' + BOTOES_GMN.join(', ') + '.');
    });
    conferir('Pedido de avaliação', g.pedido_avaliacao, L.pedido);
    if (texto(g.pedido_avaliacao).indexOf('{link}') < 0) erros.push('Pedido de avaliação: inclua {link} onde entra o link curto de avaliação do perfil.');
    if (INCENTIVO.test(X.norm(g.pedido_avaliacao))) erros.push('Pedido de avaliação: oferecer vantagem em troca de avaliação é proibido pelo Google.');
    var rs = g.respostas || {};
    ['positiva', 'neutra', 'negativa'].forEach(function (k) {
      conferir('Resposta ' + k, rs[k], L.resposta, L.resposta_min);
      var n = ' ' + X.norm(rs[k]) + ' ';
      if (saude && CONFIRMA_ATENDIMENTO.some(function (re) { return re.test(n); })) erros.push('Resposta ' + k + ': confirma que a pessoa foi atendida (LGPD e ética médica: responda sem citar exame, consulta ou paciente).');
    });
    if (texto(rs.negativa) && !/whatsapp|telefone|contato|conversar/.test(X.norm(rs.negativa))) erros.push('Resposta negativa: convide a pessoa para conversar em particular (WhatsApp ou telefone).');
    var at = lista(g.atributos);
    if (at.length > L.atributos) erros.push('Atributos: máximo ' + L.atributos + '.');
    at.forEach(function (x, i) { if (!texto(x) || texto(x).length > L.atributo || temTravessao(x)) erros.push('Atributo ' + (i + 1) + ': até ' + L.atributo + ' caracteres, sem travessão.'); });
    if (base.length < 10) avisos.push('Ficha sem dados confirmados: o plano do Google Meu Negócio fica genérico.');
    return { erros: erros, avisos: avisos };
  }

  /** O que fazer em cada critério do pilar Google Meu Negócio do diagnóstico. */
  var ACOES = {
    reivindicado: 'Confirmar que {a_empresa} é dona do perfil e pedir acesso de administrador para a Win7.',
    categoria_correta: 'Trocar a categoria principal pela sugerida abaixo e incluir as secundárias.',
    horario_completo: 'Atualizar o horário com o confirmado na reunião e cadastrar os horários de feriado.',
    contato_no_perfil: 'Colocar o telefone, o link da página com UTM no campo do site e o WhatsApp no link de agendamento.',
    fotos_reais: 'Subir as fotos da lista abaixo: reais, recentes, sem banco de imagem.',
    servicos_cadastrados: 'Cadastrar os serviços abaixo, com a descrição pronta.',
    responde_avaliacoes: 'Responder todas as avaliações sem resposta, começando pelas negativas, com os modelos abaixo.',
    posts_recentes: 'Publicar as quatro publicações prontas, uma de cada vez, em sequência.',
    nota: 'Pedir avaliação a cada atendimento, com a mensagem modelo.',
    volume_avaliacoes: 'Manter o pedido de avaliação a cada atendimento até passar de 100 avaliações.'
  };
  var ROTULO_VALOR = { sim: 'ok', parcial: 'parcial', nao: 'não', nd: 'não verificado' };
  var CLASSE_VALOR = { sim: 'ok', parcial: 'conf', nao: 'nao', nd: 'conf' };

  function pontosDeMelhoria(diag, setor) {
    var v = setor ? (setor === 'geral' ? M.VOCAB.geral : M.VOCAB.saude) : M.vocabDe(diag), g = ((diag || {}).presenca || {}).google || {};
    var pil = M.pontuarPilar('google', diag || {});
    var nota = typeof g.nota === 'object' && g.nota ? Number(g.nota.valor) : Number(g.nota), av = typeof g.avaliacoes === 'object' && g.avaliacoes ? Number(g.avaliacoes.valor) : Number(g.avaliacoes);
    var meta = nota > 0 && av >= 0 && nota < 4.5 ? M.avaliacoesParaNota(av, nota, 4.5) : null;
    var itens = pil.itens.map(function (i) {
      var acao = i.valor === 'sim' ? 'Manter como está.' : i.valor === 'nd' ? 'Conferir no perfil: o diagnóstico não verificou.' : M.comVocab(ACOES[i.chave] || '', v);
      if (i.chave === 'nota' && meta) acao += ' Para chegar a 4,5 são necessárias cerca de ' + M.inteiro(meta) + ' avaliações de 5 estrelas.';
      return { chave: i.chave, texto: i.texto, valor: i.valor, evidencia: i.evidencia, acao: acao };
    });
    return { pontos: pil.pontos, itens: itens, nota: nota > 0 ? nota : null, avaliacoes: av >= 0 ? av : null, meta_5_estrelas: meta, achados: lista(g.achados), url: texto(g.url), categoria_atual: texto(g.categoria) };
  }

  /** Cronograma do Google Meu Negócio: sempre Etapa 1, 2 e 3, nunca semanas nem meses (AGENTS.md). */
  function cronogramaGmn(pm, g) {
    var falta = {}; pm.itens.forEach(function (i) { if (i.valor !== 'sim') falta[i.chave] = 1; });
    return [
      { etapa: 'Etapa 1', titulo: 'Acesso e dados que aparecem primeiro', itens: [
        falta.reivindicado ? 'Confirmar a propriedade do perfil e pegar o acesso de administrador' : 'Conferir o acesso de administrador da Win7 no perfil',
        'Nome igual ao da fachada, sem palavra-chave no nome (regra do Google)',
        'Categoria principal e secundárias', 'Horário de atendimento e horários de feriado', 'Telefone, link da página com UTM e WhatsApp no agendamento'] },
      { etapa: 'Etapa 2', titulo: 'Conteúdo do perfil', itens: ['Descrição pronta', lista(g.servicos).length + ' serviços com descrição', 'Fotos da lista (' + lista(g.fotos).reduce(function (a, x) { return a + (Number(x.quantidade) || 0); }, 0) + ' no total)']
        .concat(lista(g.atributos).length ? ['Atributos do perfil'] : []) },
      { etapa: 'Etapa 3', titulo: 'Rotina que sobe a nota', itens: [
        falta.responde_avaliacoes ? 'Responder as avaliações sem resposta, as negativas primeiro' : 'Responder toda avaliação nova',
        'Pedir avaliação a cada atendimento com a mensagem modelo' + (pm.meta_5_estrelas ? ' (meta: ' + M.inteiro(pm.meta_5_estrelas) + ' avaliações de 5 estrelas para chegar a 4,5)' : ''),
        'Publicar as quatro publicações prontas, uma de cada vez, mantendo sempre uma publicação recente', 'Conferir o perfil inteiro no fim de cada etapa'] }
    ];
  }

  function caixa(rot, t, max) { return '<div class="gmn-caixa"><div class="gmn-cab"><b>' + esc(rot) + '</b>' + (max ? '<span class="cc">' + texto(t).length + ' de ' + max + '</span>' : '') + '</div><pre class="gmn-txt">' + esc(t) + '</pre></div>'; }

  function docGmn(f, plano, diag, g, opcoes) {
    opcoes = opcoes || {};
    var c = f.cliente || {}, fx = f.fatos || {}, L = LIMITES_GMN;
    function v(k) { var x = fx[k]; return x && x.status === 'confirmado' ? texto(x.valor) : ''; }
    var pm = pontosDeMelhoria(diag, c.setor), crono = cronogramaGmn(pm, g);
    var princ = lista(plano.paginas)[0] || {};
    var site = urlComUtm(X.urlFinal(f, princ)), wa = digitos(v('whatsapp'));
    var corpo =
      '<section><h2>Resumo do perfil</h2><table class="fatos">' +
      '<tr><th>Situação no diagnóstico</th><td>' + (pm.pontos === null ? 'não pontuado' : pm.pontos + ' de 100 no pilar Google Meu Negócio') + '</td></tr>' +
      '<tr><th>Nota e avaliações</th><td>' + (pm.nota ? M.decimal(pm.nota, 1) + ' estrelas' : 'nota não verificada') + (pm.avaliacoes !== null ? ' · ' + M.inteiro(pm.avaliacoes) + ' avaliações' : '') + (pm.meta_5_estrelas ? ' · para chegar a 4,5: cerca de ' + M.inteiro(pm.meta_5_estrelas) + ' avaliações de 5 estrelas' : '') + '</td></tr>' +
      (pm.categoria_atual ? '<tr><th>Categoria hoje</th><td>' + esc(pm.categoria_atual) + '</td></tr>' : '') +
      (pm.url ? '<tr><th>Perfil</th><td class="url">' + esc(pm.url) + '</td></tr>' : '') + '</table></section>' +
      '<section><h2>Pontos de melhoria</h2><table class="check"><tr><th>Critério</th><th>Hoje</th><th>O que vimos</th><th>O que fazer</th></tr>' + pm.itens.map(function (i) {
        return '<tr><td>' + esc(i.texto) + '</td><td><span class="st ' + CLASSE_VALOR[i.valor] + '">' + ROTULO_VALOR[i.valor] + '</span></td><td>' + esc(i.evidencia || '') + '</td><td>' + esc(i.acao) + '</td></tr>';
      }).join('') + '</table>' + (pm.achados.length ? '<ul class="achados">' + pm.achados.map(function (x) { return '<li>' + esc(x.texto) + '</li>'; }).join('') + '</ul>' : '') + '</section>' +
      '<section><h2>Otimização pronta para colar</h2><table class="fatos">' +
      '<tr><th>Nome</th><td>' + esc(v('nome_publico') || c.nome) + ' <span class="nota">igual à fachada, sem palavra-chave</span></td></tr>' +
      '<tr><th>Categoria principal</th><td><b>' + esc(g.categoria_principal) + '</b></td></tr>' +
      '<tr><th>Categorias secundárias</th><td>' + (lista(g.categorias_secundarias).length ? lista(g.categorias_secundarias).map(esc).join(' · ') : '<em>nenhuma</em>') + '</td></tr>' +
      '<tr><th>Horário</th><td>' + esc(v('horario') || 'a confirmar com o cliente') + '</td></tr>' +
      '<tr><th>Telefone</th><td>' + esc(v('telefone') || 'a confirmar com o cliente') + '</td></tr>' +
      '<tr><th>Site</th><td class="url">' + esc(site) + '</td></tr>' +
      '<tr><th>Agendamento (WhatsApp)</th><td class="url">' + (wa ? 'https://wa.me/55' + esc(wa.replace(/^55/, '')) : 'WhatsApp a confirmar com o cliente') + '</td></tr>' +
      (lista(g.atributos).length ? '<tr><th>Atributos</th><td>' + lista(g.atributos).map(esc).join(' · ') + '</td></tr>' : '') + '</table>' +
      caixa('Descrição', g.descricao, L.descricao) +
      '<h3>Serviços</h3><table class="check"><tr><th>Serviço</th><th>Descrição</th><th>Caracteres</th></tr>' + lista(g.servicos).map(function (s) { return '<tr><td>' + esc(s.nome) + '</td><td>' + esc(s.descricao) + '</td><td>' + texto(s.descricao).length + ' de ' + L.servico_desc + '</td></tr>'; }).join('') + '</table>' +
      '<h3>Fotos que faltam</h3><table class="check"><tr><th>Foto</th><th>Quantidade</th><th>Como fazer</th></tr>' + lista(g.fotos).map(function (x) { return '<tr><td>' + esc(x.tipo) + '</td><td>' + esc(x.quantidade) + '</td><td>' + esc(x.orientacao) + '</td></tr>'; }).join('') + '</table></section>' +
      '<section class="quebra"><h2>Publicações prontas</h2>' + lista(g.publicacoes).map(function (x, i) { return caixa('Publicação ' + (i + 1) + (texto(x.titulo) ? ' · ' + texto(x.titulo) : '') + ' · botão "' + texto(x.botao) + '"', x.texto, L.publicacao); }).join('') + '</section>' +
      '<section><h2>Avaliações</h2>' + caixa('Mensagem para pedir avaliação (troque {link} pelo link curto do perfil)', g.pedido_avaliacao, L.pedido) +
      caixa('Resposta para avaliação positiva', (g.respostas || {}).positiva, L.resposta) + caixa('Resposta para avaliação neutra', (g.respostas || {}).neutra, L.resposta) + caixa('Resposta para avaliação negativa', (g.respostas || {}).negativa, L.resposta) +
      ((c.setor !== 'geral') ? '<p class="nota">Saúde: a resposta pública nunca confirma que a pessoa foi atendida nem cita exame, consulta ou resultado (LGPD e ética médica).</p>' : '') + '</section>' +
      '<section class="quebra cronograma"><h2>Cronograma por etapas</h2>' + crono.map(function (e) {
        return '<div class="etapa"><h3><span class="n">' + esc(e.etapa) + '</span>' + esc(e.titulo) + '</h3><ul class="feito">' + e.itens.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '<p class="nota">Cada etapa começa quando a anterior termina. A ordem importa: dados e acesso primeiro, conteúdo depois, rotina por último.</p></section>';
    return X.documento('Google Meu Negócio', texto(v('nome_publico') || c.nome) + ' · ' + texto(c.cidade) + ' · pontos de melhoria, otimização e cronograma', corpo, opcoes);
  }

  // ---------------------------------------------------------------- avisos de fim de execução (WhatsApp pela Alice)
  /** Frase do contrato do conector direto (ADR-017) para o rascunho que subiu antes de o site existir. */
  var SITE_PENDENTE = 'O site do cliente ainda não está no ar: o rascunho está com o site pendente e a publicação fica travada até o link entrar.';
  /** Monta a lista exata do que o agente envia. Os números vêm da configuração local (.segredos), nunca do git. */
  function montarAvisos(ctx) {
    var f = ctx.ficha, c = f.cliente || {}, eq = ctx.equipe || {}, p = eq.pessoas || {};
    var nome = texto(((f.fatos || {}).nome_publico || {}).valor) || texto(c.nome);
    var origem = texto(eq.numero_de_origem) || 'alice', quem = texto(eq.pedido_por) || 'Viny';
    var verba = ctx.verba && ctx.verba.mensal ? M.moeda(ctx.verba.mensal) + ' por mês (cerca de R$ ' + M.decimal(ctx.verba.diario, 2) + ' por dia)' : 'a definir';
    var erros = [], alertas = [];
    var fotos = [];   // foto da própria pessoa (pedido do Viny, 11/12/2026): só ela recebe, logo antes da primeira mensagem dela
    function pessoa(x, rot, papel) {
      x = x || {}; if (!texto(x.nome) || digitos(x.numero).length < 10) erros.push('Configuração da equipe sem ' + rot + ' (nome e número).');
      var r = { nome: texto(x.nome), numero: digitos(x.numero) }, foto = texto(x.foto), ext = (foto.match(/\.(png|jpe?g|webp)$/i) || [''])[0].toLowerCase();
      if (foto && !ext) erros.push('Foto de ' + (r.nome || rot) + ' precisa ser png, jpg ou webp.');
      else if (foto && !fotos.some(function (y) { return y.numero === r.numero; })) fotos.push({ numero: r.numero, papel: papel, ext: ext });
      return r;
    }
    var camp = pessoa(p.campanha, 'quem sobe a campanha', 'campanha'), gmn = pessoa(p.gmn, 'quem cuida do Google Meu Negócio', 'gmn');
    var proj = lista(p.projeto).map(function (x, i) { return pessoa(x, 'aviso do projeto ' + (i + 1), 'projeto-' + (i + 1)); });
    if (!proj.length) erros.push('Configuração da equipe sem ninguém para o aviso do projeto.');
    var avisos = [];
    if (ctx.googlex) {
      avisos.push({ id: 'campanha', para: camp, tipo: 'texto', mensagem: 'Oi, ' + camp.nome + '. A campanha de Google Ads do cliente ' + nome + ' está pronta no GoogleX como rascunho, para você revisar e subir.\n' +
        'Rascunho: ' + texto(ctx.googlex.url) + '\nPrévia da página: ' + texto(ctx.previa) + '\nVerba do Mapa: ' + verba + '.' + (ctx.googlex.lp_provisoria ? '\nA URL final ainda é a da prévia: troque pelo domínio do cliente antes de publicar.' : '') +
        // rascunho do conector direto com o site pendente (ADR-017): a frase do contrato, sem mudar
        (ctx.googlex.site_pendente === true ? '\n' + SITE_PENDENTE : '') });
    } else {
      if (ctx.aguardando_cliente) alertas.push('Cliente ainda não cadastrado no GoogleX (googlex.json aguardando_cliente): a campanha vai como CSV do Google Ads Editor. Cadastre o cliente no GoogleX e rode a etapa googlex de novo para subir o rascunho.');
      avisos.push({ id: 'campanha', para: camp, tipo: 'arquivo', caminho: ctx.pastaEnvio + '04-google-ads-editor.csv', legenda: camp.nome + ', a campanha de Google Ads do cliente ' + nome + ' está pronta para subir. O cliente ainda não está no GoogleX, então segue o CSV do Google Ads Editor (padrão e SKAG, pausadas). Prévia da página: ' + texto(ctx.previa) + '. Verba do Mapa: ' + verba + '.' });
    }
    avisos.push({ id: 'gmn', para: gmn, tipo: 'arquivo', caminho: ctx.pastaEnvio + '05-google-meu-negocio.pdf', legenda: gmn.nome + ', segue o plano do Google Meu Negócio do cliente ' + nome + ': pontos de melhoria, otimização pronta para colar e cronograma por etapas, para você executar.' });
    // dados do cliente para quem cuida do Google Meu Negócio já ver o VoIP (pedido do Viny, 10/12/2026); só o que está na ficha
    var fatos = f.fatos || {};
    function fato(k) { var x = fatos[k] || {}, v = texto(x.valor); return v ? v + (x.status === 'a_confirmar' ? ' (a confirmar)' : '') : ''; }
    var telD = digitos((fatos.telefone || {}).valor), fixo = fato('telefone');
    if (fixo && [10, 12].indexOf(telD.length) < 0) fixo = 'não informado (o telefone da ficha é celular: ' + fixo + ')';
    var contato = [['E-mail', fato('email') || fato('email_privacidade')], ['Telefone fixo', fixo], ['WhatsApp', fato('whatsapp')]];
    var faltam = contato.filter(function (x) { return !x[1] || /^não informado/.test(x[1]); }).map(function (x) { return x[0]; });
    avisos.push({ id: 'voip', para: gmn, tipo: 'texto', mensagem: 'Para você já ver a questão do VoIP do cliente ' + nome + ', seguem os dados:\n' +
      contato.map(function (x) { return x[0] + ': ' + (x[1] || 'não informado'); }).join('\n') + (faltam.length ? '\nO que está como não informado precisa ser pedido ao cliente.' : '') });
    if (faltam.length) alertas.push('Mensagem do VoIP sem ' + faltam.join(', ').toLowerCase() + ': confira a ficha antes de enviar.');
    proj.forEach(function (x, i) { avisos.push({ id: 'projeto-' + (i + 1), para: x, tipo: 'texto', mensagem: 'Oi, ' + x.nome + '. O ' + quem + ' pediu para informar que o projeto ' + nome + ' já está dividido entre a equipe e em fase final de conclusão.' }); });
    fotos.forEach(function (ft) {
      var i = avisos.findIndex(function (a) { return a.para.numero === ft.numero; });
      if (i >= 0) avisos.splice(i, 0, { id: 'foto-' + ft.papel, para: avisos[i].para, tipo: 'arquivo', caminho: ctx.pastaEnvio + 'foto-' + ft.papel + ft.ext, legenda: '' });
    });
    // resumo para quem acompanha (pedido do Viny, 11/12/2026): por último, só depois de todos os outros avisos saírem
    var RESUMO = { campanha: ctx.googlex ? 'a campanha de Google Ads (rascunho no GoogleX)' : 'a campanha de Google Ads (CSV do Google Ads Editor)', gmn: 'o plano do Google Meu Negócio (PDF)', voip: 'os dados do cliente para o VoIP', projeto: 'o aviso de que o projeto está dividido entre a equipe e em fase final', foto: 'a própria foto' };
    var grupos = [];
    avisos.forEach(function (a) {
      var item = RESUMO[a.id.replace(/-.*$/, '')], g = grupos.filter(function (x) { return x.numero === a.para.numero; })[0];
      if (!g) { g = { numero: a.para.numero, nomes: [a.para.nome], itens: [] }; grupos.push(g); }
      if (item && g.itens.indexOf(item) < 0) g.itens.push(item);
    });
    var linhas = [];
    grupos.forEach(function (g) {
      var igual = linhas.filter(function (l) { return l.itens.join('|') === g.itens.join('|'); })[0];
      if (igual) igual.nomes = igual.nomes.concat(g.nomes); else linhas.push({ nomes: g.nomes.slice(), itens: g.itens });
    });
    function junta(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
    lista(p.resumo).forEach(function (x, i) {
      var r = pessoa(x, 'resumo ' + (i + 1), 'resumo-' + (i + 1));
      avisos.push({ id: 'resumo-' + (i + 1), para: r, tipo: 'texto', mensagem: 'Oi, ' + r.nome + '. Todos foram informados sobre o projeto ' + nome + '. O que foi enviado:\n' +
        linhas.map(function (l) { return '- ' + junta(l.nomes) + ': ' + junta(l.itens); }).join('\n') });
    });
    avisos.forEach(function (a) { var t = a.mensagem || a.legenda || ''; if (temTravessao(t) || /\p{Extended_Pictographic}/u.test(t)) erros.push('Aviso ' + a.id + ' com travessão ou emoji.'); if (a.legenda && a.legenda.length > 1024) erros.push('Aviso ' + a.id + ': legenda acima de 1024 caracteres.'); });
    return { erros: erros, alertas: alertas, avisos: { schema: 'w7-avisos', versao: 1, cliente: nome, slug: texto(c.slug), gerado_em: ctx.agora || new Date().toISOString(), numero_de_origem: origem, pasta_mac: ctx.pastaMac || '', avisos: avisos } };
  }

  raiz.EquipeW7 = {
    VERSAO: VERSAO, CENAS: CENAS, GMN_SCHEMA: GMN_SCHEMA, LIMITES_GMN: LIMITES_GMN, BOTOES_GMN: BOTOES_GMN, UTM_GMN: UTM_GMN,
    cenasDoRoteiro: cenasDoRoteiro, docRoteiros: docRoteiros, validarGmn: validarGmn, pontosDeMelhoria: pontosDeMelhoria, cronogramaGmn: cronogramaGmn, docGmn: docGmn, montarAvisos: montarAvisos, SITE_PENDENTE: SITE_PENDENTE
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
