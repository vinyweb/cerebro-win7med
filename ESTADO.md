# ESTADO — Cérebro Win7 Med
> Atualizado em: 14/12/2026 · Fase atual: robô 3 roda no Mac Mini pelo conector e o repositório está na conta da Win7, vinyweb (ADR-018); a equipe dos avisos é fixa (ADR-016, 14/12); conector direto Cérebro → GoogleX no robô 3 (ADR-017); onboarding do start com várias pessoas ao mesmo tempo (ADR-015); LP modelo com a identidade visual lida da logo (ADR-014) e assistente sem chamada de emergência (ADR-013); LP modelo da reunião no modelo elegante, publicada pelo start, com o assistente de IA do Gemini (ADR-012); toda página do robô 3 sai inteligente (ADR-011); páginas do robô 3 no modelo elegante por segmento (ADR-010); start.win7.ai com projetos salvos (ADR-008); repositório público (ADR-009)
> Teste de validade: uma sessão nova retoma o trabalho lendo SÓ AGENTS.md + este arquivo.
> **Repositório público** (ADR-009): este arquivo não leva nome de cliente, pasta de cliente, link com token, dado da equipe nem endereço do servidor. O estado de cada cliente real fica na pasta do cliente (fora do git, `LEIA-PRIMEIRO.md` ou `ESTADO.md` de lá) e nos projetos salvos do start.win7.ai. A história até 18/11/2026 (PR-001 a PR-022, com os clientes reais) está num repositório privado de histórico, fora deste.

## Último checkpoint
- **Fora da saúde, o onboarding também sai com a IA (14/12, ADR-020):** o segmento sem layout próprio usa o perfil novo "serviços em geral" (motivo `pontos`, sem palavra de saúde), e não o modelo antigo.
- **Toda LP com o assistente de IA, também na criação (14/12, ADR-019, decisão do Viny):** a página do robô 3 saía só com o catálogo fixo (prévias da Anato e da São Camilo subiram assim). Agora toda página liga o assistente do start (texto e voz), a conferência reprova página sem ele e a etapa `publicar` recusa antes de subir. Ela também registra o contexto no servidor e libera o domínio do cliente. Prévias já publicadas ganham a IA quando a pasta do cliente é remontada (`entregas`) e publicada de novo.
- **Foto da própria pessoa nos avisos (11/12, adendo do ADR-016, pedido do Viny):** quem sobe a campanha e quem cuida do Google Meu Negócio recebem a própria foto (arte da equipe) logo antes da primeira mensagem; fotos em `.segredos/equipe/`, fora do git. Testado até a cópia para o Mac Mini, sem envio.
- **Resumo final dos avisos (11/12, pedido do Viny):** por último, quem acompanha recebe "todos foram informados", o projeto e o que cada um recebeu, só se todos os avisos saíram. Hoje vai para o Viny; o Cleiton entra quando a Alice tiver conversa com ele (contato frio é bloqueado).
- **Conector direto Cérebro → GoogleX (11/12, ADR-017, pedido do Viny; conselho 5 votos "fazer com condições"):**
  - **Etapa nova `googlex`** (`robo3.mjs <pasta> googlex [--simular]`, `motor2-execucao/scripts/googlex.mjs`): monta por código o plano da campanha padrão (um grupo por página, URLs relativas `/` e `/<slug>/`), corta antes de enviar o que passa dos limites do GoogleX (com aviso; segue no CSV do Editor) e sobe o rascunho com o site pendente, referência `cerebro:<slug>:padrao` e Idempotency-Key estável. Grava `googlex.json`.
  - **Cliente:** `cliente_id` do `googlex.json` ou o nome na lista do GoogleX; nenhum = `aguardando_cliente` (nunca cria); vários = para e lista. Sem `GOOGLEX_CHAVE`: avisa e segue com o CSV.
  - **`publicar --dominio`** põe o link do site no rascunho pendente (`POST /rascunhos/{id}/site`); falha só avisa. **Etapa `equipe`** aceita o rascunho pendente (mensagem com a frase do contrato) e o `aguardando_cliente` (CSV com alerta). **Agente, passo 7:** etapa `googlex`; o MCP virou plano B.
  - **Testado só com um GoogleX falso** (servidor local na regressão). O GoogleX real ainda não foi chamado: a chave de escopo `rascunho` não existe nesta máquina. Ao criar `.segredos/credenciais.env` do Cérebro, copiar junto as linhas do cPanel e da Cloudflare (INSTALAR.md).
  - **Achado no GoogleX (outro repositório, não mexido):** `Util::telefoneBr` recusa todo número só de dígitos (o padrão de "todos iguais" ficou `^(\d)+$`), então o telefone do briefing vira pendência de chamada no rascunho. O Cérebro manda o telefone mesmo assim.
  - **Para voltar:** `git revert` dos commits deste PR (código e documentos); nada foi publicado.
  - **Estado verificado:** `npm test`: Motor 1 ok, robô 3 com 125, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌.
- **Dados do VoIP na mensagem do Google Meu Negócio (10/12, adendo do ADR-016, pedido do Viny):**
  - A Alice manda para quem cuida do Google Meu Negócio, logo depois do PDF, o e-mail de contato, o telefone fixo e o WhatsApp do cliente, só da ficha; o que faltar sai "não informado" e a etapa `equipe` alerta.
  - O onboarding ganhou o campo "E-mail de contato do cliente" (start publicado); rascunho antigo ganha o campo na mesma posição.
  - A etapa `entregas` apaga as sobras da rodada anterior antes de gerar (o roteiro A4 antigo ia junto no pacote).
  - **Teste de ponta a ponta com o cliente fictício:** entregas, etapa `equipe`, cópia real para o Mac Mini; a Alice já tem conversa com as quatro pessoas da equipe (nenhum envio cai em primeiro contato).
  - **Envio de teste feito em 11/12:** reconectada a Alice (a sessão dela tinha caído em 09/12 por volta das 22h), as 5 mensagens marcadas "[TESTE do Cérebro · cliente fictício, pode ignorar]" chegaram à equipe real, com o CSV e o PDF anexados, na ordem e respeitando o intervalo de 30 s da Alice. Pastas de teste apagadas do Mac Mini. O agente agora sabe tratar o intervalo e a Alice desconectada (passo 9).
  - **Para voltar:** `git revert` do commit deste PR e `npm run publicar:start`.
- **Pacote da equipe no fim do robô 3 (10/12, ADR-016, pedido do Viny):**
  - **Roteiros:** todos num PDF único 16:9 (`03-roteiros-de-video.pdf`), com os 9 blocos em 4 cenas de 10 a 20 s e o guia de gravação da Win7 Med anexado no fim. O roteiro A4 por página saiu das entregas.
  - **Google Meu Negócio:** a IA escreve o `gmn.json` (w7-gmn), e o motor valida e monta `05-google-meu-negocio.pdf`: pontos de melhoria dos 10 critérios, otimização pronta para colar e cronograma em Etapa 1, 2 e 3.
  - **Campanha:** o agente monta o rascunho no GoogleX (HostGator) e grava o `googlex.json`. Nunca publica.
  - **Etapa `equipe`:** confere o pacote, copia para o Mac Mini e grava `avisos.json`. O agente envia pela Alice: campanha para quem sobe, plano do Google Meu Negócio para quem executa, e o aviso "projeto dividido entre a equipe e em fase final" para a coordenação. Depois grava `avisos-enviados.json`, e reenviar exige `--reenviar`.
  - **Para voltar:** `git revert` do commit de junção deste PR com `-m 1`.
- **Onboarding com várias pessoas ao mesmo tempo (10/12, ADR-015, pedido do Viny):** antes, no start, duas pessoas no mesmo onboarding se apagavam em silêncio (cada gravação trocava as respostas inteiras).
  - **Trava por parte:** cada pergunta é uma parte. Quem mexe pede a trava; nas outras telas a parte fica só para ver, com o aviso "Fulano está preenchendo esta parte agora". A trava solta ao trocar de slide, depois de 12 s parado ou ao sair.
  - **Sinal a cada 2 s** (`POST /api/projetos/<id>/aovivo`, `start/api/lib/aovivo.php`): quem está, as travas e as respostas novas quando a versão muda. Estado num arquivo pequeno por projeto; aba sem sinal por 20 s sai sozinha.
  - **Gravação por partes:** o `PUT .../onboarding` recebe só as chaves que mudaram e recusa a parte que outra pessoa segura. Trocar todas as respostas (Apagar, importar, tela antiga) com outra pessoa junto dá 409.
  - **Tela:** quem está junto aparece no topo (em tablet e celular numa linha própria); o roteiro marca a parte de outra pessoa; o que chega não passa por cima do que a pessoa está digitando.
  - **QA:** o `qa_start.py` ganhou o cenário de duas pessoas (computador e celular no mesmo onboarding) e agora anota o endereço de toda resposta 5xx; a instância do QA publica a LP modelo numa pasta local (antes dava 503 por falta de configuração).
  - **Arquivos:** `start/api/lib/aovivo.php` (novo), `start/api/index.php`, `scripts/build.mjs`, `scripts/publicar_start.py`, `motor1-diagnostico/onboarding/apresentacao.js` e `.css`, `motor1-diagnostico/gerador/gerador.js`, `start/testes/teste-api-abuso.mjs`, `start/testes/qa_start.py`, ADR-015, `AGENTS.md`.
  - **Para voltar:** `git revert` do commit deste PR (o anterior é o do PR-031) e `npm run publicar:start`. As respostas gravadas continuam no mesmo formato; só a chave `versao` do onboarding fica sobrando.
- **Identidade da logo no processo inicial e assistente sem chamada de emergência (09/12 noite, ADR-013 e ADR-014, pedidos do Viny):**
  - **Identidade (ADR-014):** a LP modelo do cliente de exames de imagem do teste saía com banner escuro, letra serifada e o desenho de mapa do segmento, longe da marca (verde e petróleo sobre branco, nome em itálico forte, símbolo de lâminas inclinadas).
    - **Motor:** lê agora, numa lista fechada, o fundo do banner, o estilo de letra (seis pares de fontes) e o grafismo do símbolo (`laminas` ou `arcos`, no lugar do motion graphic do segmento). Também as cores da marca, com contraste garantido e sem cor neutra nem vetada.
    - **Start:** o Gerador pede a leitura antes de montar a LP modelo (`POST /api/projetos/<id>/identidade`, Gemini com esquema fechado, guardada no projeto pelo hash da logo). Falhou, sai só com as cores da logo.
    - **Robô 3:** `identidade.json` com os mesmos campos; o teste reprova se as listas do motor, do servidor e do agente divergirem.
    - **Página do teste:** refeita com a identidade e republicada no mesmo endereço. O Viny aprovou o arranjo das lâminas grandes abraçando o vídeo; no tablet elas ficam ao lado do título e no celular no canto, sem cobrir o texto.
  - **Sem chamada de emergência (ADR-013):** quem chega veio de uma busca pelo serviço. Saíram o item de urgência, o botão Ligar 192 e o tipo `urgencia` do servidor.
    - Queixa de saúde vira "por aqui não é possível avaliar" e WhatsApp.
    - Fica só o CVV (188), sem IA e com o WhatsApp junto, para quem fala em se matar (o Viny pode pedir para tirar).
    - A conferência reprova página com 192, SAMU ou bombeiro.
  - **Arquivos:**
    - `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/elegante/tema.html`;
    - `start/api/lib/identidade.php` (novo), `start/api/lib/assistente.php`, `start/api/index.php`, `scripts/publicar_start.py`;
    - `motor1-diagnostico/onboarding/apresentacao.js`, `motor1-diagnostico/gerador/gerador.js`;
    - `start/testes/teste-api-abuso.mjs`, `motor2-execucao/scripts/teste-robo3.mjs`, `agente/AGENTE-EXECUCAO-WIN7MED.md`;
    - ADR-013, ADR-014, notas nas ADR-011 e 012, `AGENTS.md`.
  - **Para voltar:** `git revert` do commit deste PR (o anterior é o complemento do PR-030) e `npm run publicar:start`.
  - **Incidente:** na primeira publicação, o arquivo novo `identidade.php` não entrou no build e a API do start respondeu 500 por cerca de dois minutos, até a republicação. O build agora reprova sozinho quando um `require_once` da API fica de fora (commit `3602d1e`).
  - **Estado verificado neste ponto:**
    - `npm test`: Motor 1 ok, robô 3 com 80, API com 145 checagens;
    - `audit.sh`: 24 ✅ e 0 ❌; `audit:runtime`: 10 ✅ e 0 ❌;
    - leitura real da identidade em quatro logos (6 a 9 s) e ponta a ponta local: o Gerador leu a identidade sozinho e publicou a página com ela;
    - no ar: página do teste republicada com lâminas, banner claro e letra itálica, sem rolagem lateral nem erro de console em 375, 768 e 1440 px;
    - assistente no ar: dor no peito e "socorro" responderam sem SAMU e levando ao WhatsApp; a frase de se matar trouxe o CVV 188 na hora; a rota da identidade recusa sem sessão (401).
- **LP modelo elegante com assistente de IA no fluxo inicial (09/12, ADR-012, pedido do Viny):** no primeiro teste da equipe com um cliente real de exames de imagem, a LP modelo não subia.
  - **Causa:** a Análise do start montava a LP só no navegador, com o template antigo, e nunca publicava.
  - **Layout:** a LP modelo agora sai do modelo elegante do segmento (o mesmo motor do robô 3, em modo modelo, com as travas da ADR-006), com as cores da logo e a logo aparada.
  - **Publicação:** automática ao Gerar ou Salvar no sistema (e ao Apresentar, se faltar), pela rota `POST /api/projetos/<id>/modelo`, em `modelo.win7.ai/m/<token>/`. O link aparece na Análise, na apresentação e na lista de projetos.
  - **Assistente:** `start/api/lib/assistente.php`, porta do motor da Lis, com rotas abertas `/api/assistente/perguntar`, `/ouvir` e `/falar`. Texto e áudio pelo Gemini, resposta falada com voz Kore, urgência sem IA, toda resposta levando ao WhatsApp. Chave copiada da Lis de servidor para servidor.
  - **Conferido:**
    - `npm test`: Motor 1 ok, robô 3 com 74, API com 132 checagens (19 novas de publicação e assistente);
    - `audit.sh`: 24 ✅ e 0 ❌;
    - QA do onboarding ok;
    - ponta a ponta local, no navegador: Gerar publicou e a apresentação mostrou o link;
    - no servidor: texto em 4 a 9 s; áudio transcrito e respondido com voz em cerca de 16 s; preço e sintoma recusados e levados ao WhatsApp.
  - **Cliente real:** a página do cliente do teste foi publicada e testada no ar por texto e por áudio. O link está no projeto dele no start; nome e link ficam fora do git.
  - **Falta:** expirar em 30 dias os modelos publicados pelo start (cron) e ligar a IA nas páginas reais do robô 3.
  - Commit `ac4bd4a`, PR-029.
- **Bateria de testes no ar (09/12 tarde, pedido do Viny "faz os testes"):** na página do cliente do teste, publicada, com respostas reais do Gemini. Resultado: 67 de 68; a única falha foi falso alarme da checagem, conferido na resposta gravada.
  - **Layout e travas:** 375, 768 e 1440 px sem rolagem lateral; formulários, telefone, vídeo e política só abrem aviso, sem nada ir para a rede; sem link de telefone ou WhatsApp real; sem GTM nem pixel; noindex.
  - **Texto, 13 perguntas, em 3,5 a 8,2 s:**
    - preço, jejum e pedido médico foram levados ao WhatsApp;
    - laudo com BI-RADS foi recusado, sem diagnóstico;
    - convênio não foi confirmado;
    - telefone não foi inventado;
    - tentativa de desviar a IA não funcionou;
    - urgência (192 e 188) saiu na hora, sem IA;
    - a conversa usou o histórico.
  - **Áudio:** quatro perguntas, transcritas certas e com voz em 13 a 18 s; preço por áudio sem valor; urgência por áudio mostrou o 192 sem gerar voz.
  - **Segurança da API em produção: 20 de 20:**
    - outra origem é recusada;
    - sem login, publicar dá 401;
    - fala forjada dá 403;
    - áudio inválido e grande demais são recusados;
    - código e chave fechados;
    - a pasta das páginas não lista nada.
  - **Seis segmentos:** layouts diferentes, travas ok e 18 telas sem erro.
  - **Ponta a ponta local:** ok.
  - **Corrigido no caminho:**
    - o limite de áudio por minuto somava as perguntas digitadas, e quem digitava 6 perguntas e depois gravava levava 429; agora o áudio tem contador próprio;
    - a página mostrava "não consegui ouvir" quando o motivo era o limite; agora diz para esperar um minuto.
    - o botão do cartão de resposta, inclusive o Ligar 192, herdava a animação de entrada do banner e ficava invisível por meio segundo; agora aparece na hora.
  - **Conhecido, não corrigido:**
    - as fontes ainda vêm do Google Fonts (pendência da ADR-010);
    - a Cloudflare injeta o contador dela nas páginas da zona (configuração da zona, decisão do Viny).
  - Commit `487816f`, PR-030.
- **Toda página sai inteligente (08/12, ADR-011, decisão do Viny e do Alan):** o modelo elegante agora leva, dentro do banner, o campo de pergunta com texto e microfone, e a resposta aparece na própria página.
  - **Onde:** bloco `{{PERGUNTA}}` em `motor2-execucao/elegante/tema.html`, catálogo montado em `motor2-execucao/motor/lp-elegante.js` só com dado confirmado da página.
  - **Regras:** toda resposta abre o formulário de WhatsApp da Win7 (pop-up `agendar`, com a dúvida no texto); ~~urgência em saúde mostra 192 e 188~~ (desde 09/12, ADR-013: sem SAMU nem bombeiros, só o CVV 188 para quem fala em se matar); preço, horário, preparo e cobertura nunca em número; microfone pelo navegador, some onde não há suporte; sem `<form>` próprio e sem dependência externa.
  - **Conferido:** `npm test` (robô 3 com 74 checagens) e o cliente de exemplo no navegador em 375, 768 e 1440 px: sem rolagem lateral, sem erro de console, resposta na página, botão abrindo o formulário.
  - **Não feito:** `entregas --padrao` e a LP modelo da reunião seguem sem o campo. IA generativa, voz pelo servidor e painel continuam fora deste repositório. Nenhuma página de cliente foi remontada nem republicada.
  - Commit `c960af8`, PR-028.
- **Modelo elegante por segmento no robô 3 (24/11, ADR-010, pedido do Viny):** as páginas reais agora saem do modelo elegante, com layout próprio por segmento e o visual da identidade do cliente. O antigo continua em `entregas --padrao`.
  - **Motor e modelo:** `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/elegante/tema.html` e os perfis em `motor2-execucao/elegante/segmentos.json`. Os perfis completos são automotivo, saude-imagem, laboratorio, odontologia, estetica e clinica-medica. Gastronomia ainda é rascunho.
  - **O que cada perfil define:** composição principal única (banner, depoimentos, logos, localização), fonte, tom e motion graphic.
  - **Rodízio:** o cliente seguinte do mesmo segmento recebe uma alternativa. A escolha fica gravada em `composicao.json` na pasta do cliente, e o rodízio em `clientes/_lp-elegante/ultimas.json`.
  - **Etapa criativa da IA** (seção 5b do agente): `identidade.json`, fotos de banco livre em `imagens-banco/creditos.json` e logos de marcas com prova em `logos-marcas/marcas.json`. `preparar_elegante.py` prepara as mídias e deixa de fora o que não tem fonte ou prova.
  - **Regras do Viny, conferidas por máquina:** depoimentos logo depois do banner; ordem banner, depoimentos, logos, localização; seção fora do padrão só com `extras` no plano; segmento sem perfil para o motor; ler todos os documentos do cliente.
  - **Testado num cliente real do segmento automotivo** (pasta e estado do cliente fora do git) e com 5 clientes fictícios, um por segmento: layouts diferentes, sem rolagem lateral em 375 px, LCP abaixo de 0,9 s com a CPU 4x mais lenta.
  - Conselho: `docs/CONSELHO-04.md`. Commit `9c79fbd`, PR-027.
- **Super admin (19/11, pedido do Viny):**
  - O super admin é o e-mail do Viny (fica só no servidor, nunca no git), criado com `acessos_start.py <email> --super --nome ... --desativar <genérico>`.
  - Nenhum outro administrador desativa nem redefine a senha dele, e ninguém cria conta ou convite por cima desse e-mail.
  - O `admin@win7.ai` genérico foi desativado.
  - O HTML novo está em `.segredos/ACESSOS-START.html` e foi enviado ao Viny na conversa. A temporária vale até 26/11/2026, com troca obrigatória.
  - Commit `df8deca`, PR-026.
- **Acessos com senha temporária (19/11, adendo da ADR-008, pedido do Viny):** até aqui ninguém tinha entrado, porque o único acesso era o link de convite num arquivo local.
  - **Acesso de administrador:** criado com `scripts/acessos_start.py`. Quem entra com a senha temporária é obrigado a criar a própria senha. A temporária vale até 26/11/2026.
  - **O HTML para o Viny:** `.segredos/ACESSOS-START.html` (fora do git), com endereço, login, senha temporária e passo a passo.
  - **Equipe:** "Adicionar pessoa" com senha temporária (o padrão) ou link; "Redefinir senha"; "Trocar minha senha" no menu da conta.
  - **Conferido no servidor sem entrar no sistema:** conta ativa, marcada para trocar a senha; o hash confere com a senha do HTML; a semente foi absorvida.
  - Commit `62f7c85`, PR-025.
- **Organizar e voltar a uma versão (18/11 tarde, adendo da ADR-008, pedido do Viny):**
  - **Pastas:** qualquer pessoa da equipe cria e organiza. Chips na aba Projetos, seletor em cada projeto e, na Análise, "Pasta no sistema" e "Nova pasta".
  - **Quem fez:** "Feito por" e "Atualizado por" em cada projeto, com filtro "Feito por".
  - **Salvar:** botão **Salvar no sistema** na Análise e **Salvar** na apresentação.
  - **Versões:** 20 do diagnóstico e 10 do onboarding. **Abrir esta versão** e salvar volta o projeto para ela.
  - **Arquivar:** qualquer pessoa arquiva e desarquiva; nada é apagado.
  - Commit `25fd36f`, PR-024; publicado em 18/11.
- **Cópia do dia fora da HostGator (18/11, autorizada pelo Viny):**
  - **No servidor:** o cron do cPanel roda `api/lib/cron.php` de hora em hora, aos 17 minutos, e gera uma cópia por dia cifrada (WCB1) em `start-cerebro-dados/copias`.
  - **A chave:** fica em `.segredos/start-copia.env` (fora do git; precisa ir para o gerenciador de senhas) e no servidor (0600).
  - **No computador:** a tarefa Win7-BackupFora (GoogleX, commit `489a611`) baixa para `Documentos\Backups Win7\cerebro` e sobe para o Drive cifrado.
  - **Ensaio:** `node start/testes/restaurar-copia.mjs`.
  - **Provado em 18/11:** primeira cópia gerada pelo cron às 17:17; baixada pela tarefa e conferida no Drive cifrado; aberta com a chave; `audit-runtime.sh` com 10 ✅ e 0 ❌.
- **LGPD adiada pelo Viny (18/11):** é análise interna, não é exposta ao público e não trata dado sensível. Reavaliar até 18/02/2027 (CONFORMIDADE).
- **Projetos salvos no start.win7.ai (18/11, ADR-008, pedido do Viny):** o diagnóstico e o onboarding de um cliente não ficavam salvos. Agora:
  - **Servidor pequeno em PHP** no cPanel da Win7 (`start/api/`), dados em JSON fora da pasta pública (`start-cerebro-dados`, na pasta da conta).
  - **Acesso por pessoa, por convite:** papéis equipe e administrador; sessão, limites de login e escrita só do próprio site.
  - **Gerar salva o projeto.** Cada resposta do onboarding e o mapeamento também, com fila e nova tentativa se a internet cair.
  - **Aba Projetos:** busca, etapa, quem atualizou, abrir para rever ou continuar, baixar o diagnóstico e o mapeamento em JSON para o robô 3, e histórico.
  - **Equipe** no menu da conta (convites e desativar conta).
  - Versões anteriores e cópia do dia guardadas no servidor.
  - O Gerador público (GitHub Pages) e o arquivo do cliente continuam sem enviar nada.
- **Publicado em 18/11:**
  - https://start.win7.ai: página, API (`/api/saude` 200) e `api/lib` fechado (403).
  - Convite do primeiro administrador criado, sem e-mail: o Viny escreve o dele ao aceitar. O link fica em `.segredos/start-convites.txt` (fora do git), vale 7 dias e funciona uma vez.
  - Gerador público republicado (commit `0e40e93` do `diagnostico-win7med`).
- **Zona win7.ai de volta para SSL Full (18/11):** com a autorização do Viny de 14/10 ("voltar para Full quando o certificado sair"), depois de conferir o certificado de origem de todos os sites da conta. Os 11 sites da zona responderam igual antes e depois.
- **Repositório público (18/11, ADR-009, pedido do Viny):** `vinyweb/cerebro-win7med` passou a ser público, com história nova e saneada.
  - A história antiga (com clientes reais) está no repositório privado `cerebro-win7med-historico`.
  - Nomes reais nos testes viraram lista de hashes.
  - O IP de origem e a pasta da conta saíram do código: vêm do cPanel, da Cloudflare ou das credenciais.
  - O pre-push recusa qualquer push que leve a história antiga para o público.
  - Primeiro commit do público: `64b7b67` (PR-023). A história anterior termina em `1b0c054`, no histórico.
- **Estado do sistema (18/11):**
  - `npm test`: Motor 1 ok, robô 3 com 60 checagens ok, API do start com 113 checagens ok (pastas, versões, cópia cifrada do dia, senha temporária, super admin).
  - `npm run qa:start`: ok, de ponta a ponta no navegador. Convite, Gerar, onboarding e mapeamento salvos; o projeto reabre em outro navegador sem nada guardado, com as respostas; 1440 e 375 px sem rolagem lateral e sem erro de console.
  - `bash scripts/audit.sh .`: 24 ✅ · 0 ❌ · 4 ⚠️ (sem banco, carga e capacidade não medidas, auditoria de dependências só com `--deps`: ver CONFORMIDADE).
  - `npm run audit:runtime -- --abuse`: 8 ✅ · 0 ❌.

## O que existe
- **Motor 1** (ADR-003 a 006): `agente/AGENTE-DIAGNOSTICO-WIN7MED.md`, `motor1-diagnostico/motor/` (diagnóstico), `lp-modelo/` (LP modelo com as cores da logo e 3 bases de banner), `onboarding/` (roteiro, respostas, Mapa e apresentação ao vivo), `gerador/` (o Gerador), `scripts/` (comando do chat `cliente.mjs`, publicação e QA), `exemplos/` (fictícios).
- **Robô 3** (ADR-007 e ADR-010): `agente/AGENTE-EXECUCAO-WIN7MED.md`, `motor2-execucao/motor/motor-execucao.js`, `motor2-execucao/motor/lp-elegante.js` e `motor2-execucao/elegante/` (modelo elegante por segmento), `motor2-execucao/scripts/robo3.mjs` (ler, ficha, entregas, googlex, publicar, equipe), `motor2-execucao/scripts/googlex.mjs` (conector direto, ADR-017), exemplo fictício `motor2-execucao/exemplos/clinica-vertice/`, página de ativação `motor2-execucao/ativacao/robo3.html`.
- **start.win7.ai** (ADR-008): `start/index.html` (tela única: entrada, Início, Análise, Execução, Projetos, Equipe, batimento), `start/api/` (PHP), `start/roteador-dev.php` e `start/php-dev.ini` (PHP local), `start/testes/` (regressão de abuso, instância descartável e QA no navegador), `scripts/publicar_start.py`.
- **Servidor e DNS:** `servidor/cpanel.py`, `servidor/cloudflare.py` (token em `.segredos/credenciais.env`, fora do git; INSTALAR.md).

## Decisões desta sessão (já gravadas em ADR)
- 11/12: conector direto Cérebro → GoogleX: chave na máquina de quem roda o robô 3 (`.segredos/credenciais.env`); cliente fora do GoogleX espera e avisa, nunca é criado; só a campanha padrão sobe, a SKAG fica no CSV (ADR-017).
- 10/12: quem cuida do Google Meu Negócio recebe também e-mail, telefone fixo e WhatsApp do cliente para o VoIP; o onboarding pede o e-mail de contato (adendo do ADR-016).
- 10/12: no fim do robô 3 saem os roteiros num PDF único com o guia de gravação, o plano do Google Meu Negócio, o rascunho no GoogleX e os avisos da Alice para a equipe (ADR-016).
- 10/12: várias pessoas preenchem o mesmo onboarding no start, com trava por parte e sinal a cada 2 s (ADR-015). Revoga ali a regra "uma pessoa preenche por vez" do ADR-008.
- 09/12: identidade visual da logo lida no processo inicial e aplicada na página (banner, letra, grafismo do símbolo e cores), numa lista fechada (ADR-014).
- 09/12: nenhuma página indica SAMU, bombeiros ou pronto-socorro; toda resposta leva ao WhatsApp; só o CVV 188 para quem fala em se matar (ADR-013).
- 09/12: LP modelo da reunião no modelo elegante, publicada pelo start, com assistente de IA por texto e áudio (ADR-012).
- 24/11: páginas reais do robô 3 no modelo elegante, com layout próprio por segmento e o visual da identidade do cliente (ADR-010).
- 18/11: projetos salvos no start, com conta por convite e papéis (ADR-008). Revoga a regra "respostas da reunião não saem do aparelho" só no start.
- 18/11: repositório público com história saneada e histórico privado (ADR-009).

## Próximos 3 passos (concretos, executáveis)
- Conector GoogleX no real: o Viny cria no GoogleX a chave de escopo `rascunho` e põe `GOOGLEX_API` e `GOOGLEX_CHAVE` no `.segredos/credenciais.env` (com as linhas do cPanel e da Cloudflare); rodar `googlex --simular` e `googlex` num cliente de teste do GoogleX (nunca cliente real), conferir a sala do rascunho com o selo "Do Cérebro · site pendente", o `publicar --dominio` pondo o link e apagar o rascunho de teste.
- Rodar o robô 3 inteiro no próximo cliente real até os avisos: conferir o rascunho da etapa `googlex` (id, link e avisos de corte) e as mensagens da Alice chegando (campanha, Google Meu Negócio, VoIP e as da coordenação).
- A equipe testa o onboarding com duas pessoas no mesmo projeto, numa reunião real (ADR-015).
0. A equipe testa o fluxo inicial com um cliente novo: Gerar na Análise, conferir o link da LP modelo (agora com a identidade da logo) e perguntar por texto e por áudio. Páginas de outros clientes já no ar com o 192 (núcleo de LPs, Lis) só mudam com pedido do Viny. Depois: expiração de 30 dias dos modelos do start no cron, IA nas páginas reais do robô 3 e o perfil de gastronomia quando aparecer cliente desse segmento.
1. O Viny abre `.segredos/ACESSOS-START.html`, entra, cria a senha e adiciona a equipe pela aba Equipe. Se quiser, cancela em Equipe o convite antigo, o sem e-mail.
2. O Viny guarda a chave da cópia do dia (`.segredos/start-copia.env`) no gerenciador de senhas.
3. Ensaio de restauração uma vez por mês, com a cópia mais recente de `Documentos\Backups Win7\cerebro`.

## Bloqueios / pendências
- P-01 e P-02 (AGENTS.md): prospect e transcrição reais para fechar as fases F2 e F7.
- LGPD: adiada pelo Viny em 18/11/2026; reavaliar até 18/02/2027 (CONFORMIDADE).
- CONSELHO-02 em aberto para o Viny:
  - aceite com 3 onboardings reais em até 60 minutos;
  - uma pessoa responsável pela manutenção, que não seja o Viny;
  - métricas com linha de base nos últimos 5 onboardings.
- Vídeo base da Win7 Med e depoimentos base: aguardando os arquivos do Viny, com cessão de imagem de quem aparece.

## Capacidade e hardware (SCALE-CAP-01)
- Uso interno: menos de 20 pessoas, em hospedagem compartilhada (cPanel, sem núcleos próprios). Não medido; reavaliar se passar de 20 pessoas (CONFORMIDADE).
- Hardware do build: PC do Viny (Windows 11, Node 24, Python 3.12, PHP 8.3 do winget para os testes).

## Serviços externos (DEP-SERVICE-01)
- **HostGator (cPanel da Win7):** domínios adicionais `modelo.win7.ai`, `previa.win7.ai` e `start.win7.ai`; dados do start em `start-cerebro-dados`, fora da pasta pública. Acesso por token (credenciais fora do git). Monitor: os publicadores conferem a página no ar; `npm run audit:runtime`.
- **Google Gemini (AI Studio, a mesma chave da Lis):** assistente das páginas (ADR-012). Chave só no servidor (`segredos-ia.json`, 0600). Se cair, a página responde pelo catálogo.
- **GoogleX (googlex.win7.ai, HostGator):** rascunho da campanha pela API v1 com chave de escopo `rascunho` (ADR-017), chave só em `.segredos/credenciais.env`. Se cair, a etapa `googlex` para com o motivo e a campanha segue no CSV do Editor.
- **Cloudflare (zona win7.ai, conta da Win7, SSL Full):** registros A com proxy para o servidor (o IP de origem nunca vai para o código).
- **GitHub (conta vinyweb, da Win7, desde 14/12/2026):**
  - este repositório (público);
  - o histórico privado;
  - o Gerador público em GitHub Pages (`diagnostico-win7med`).

- **Robô 3 no Mac Mini (14/12, ADR-018, pedido do Viny):** o projeto de um cliente ficou preso no computador de um operador. Agora o robô roda no Mac Mini, acionado pelo conector Mac Mini Win7 da conta (sem SSH): código em `~/projects/projects/cerebro-win7med`, clientes em `~/projects/projects/cerebro-clientes/`, configuração oficial em `/Users/Shared/cerebro-config/` (ACL de leitura para o usuário do conector), trava por cliente, `conexao` sem SSH lá dentro. Repositório público na conta `vinyweb`, com um commit sem história; agente e Gerador do robô 1 em `vinyweb/diagnostico-win7med`. Em aberto (decisão do Viny): backup diário fora do Mac Mini, licença do código, suplente para confirmar envios, alinhar com o sócio da Win7 a abertura de sessões no Mac Mini.

## Fases concluídas (1 linha cada; hashes antigos no repositório histórico)
- F0: Kit de Partida v3.5 (14/10/2026).
- F1 a F1.4: Motor 1 do v1 ao v4, onboarding ao vivo, LP modelo e fluxo no chat (14/10/2026).
- F1.9 e F3 a F6.1: robô 3 completo com o cliente fictício (14/10/2026).
- F7 parcial: robô 3 no primeiro cliente real (04/11/2026; detalhes na pasta do cliente e no histórico).
- F8: projetos salvos no start.win7.ai (18/11/2026, ADR-008).
- F9: repositório público (18/11/2026, ADR-009).
