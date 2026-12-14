# ADR-017: Conector direto Cérebro → GoogleX

> Data: 11/12/2026 · Status: aceito (pedido do Viny em 11/12/2026; conselho de 5 agentes: 5 votos "fazer com condições") · Complementa a ADR-016 · Decisor: Viny (Owner)

## Contexto
Na ADR-016 o rascunho da campanha no GoogleX era montado pelo agente, à mão, com o conector MCP (`listar_clientes`, `preparar_campanha`, `montar_campanha`), e precisava do link de uma página no ar: na prática, a prévia, com troca pelo domínio depois.
- **Pedido do Viny:** assim que o Cérebro termina a campanha, o rascunho já sobe para o GoogleX, mesmo sem o link do site, com a estrutura pronta lá.
- **O GoogleX ganhou, do lado dele** (outro repositório, ADR-037 e ADR-038 de lá): o escopo de chave `rascunho`, o rascunho com o site pendente (`site_pendente`, `referencia`, selo "Do Cérebro") e a rota do site. Esta ADR é o lado do Cérebro.

## Decisões do Viny (11/12/2026, valem acima de qualquer parecer)
1. **Onde fica a chave:** na máquina de quem roda o robô 3, em `.segredos/credenciais.env` do Cérebro (fora do git, junto dos tokens do cPanel e da Cloudflare), como `GOOGLEX_API=https://googlex.win7.ai/api/v1` e `GOOGLEX_CHAVE=mx_…`.
2. **Cliente que ainda não existe no GoogleX:** o robô espera e avisa. Nunca cria cliente.
3. **Só a campanha padrão sobe.** A SKAG continua só no CSV do Editor.

## Condições do conselho (obrigatórias)
- **Escopo mínimo:** chave nova `rascunho`, que só lista clientes, monta o rascunho, põe o link do site e lê o rascunho. Não publica, não simula, não pausa, não ativa, não altera, não ajusta, não lê métricas.
- **Pendente nunca publica:** por nenhum caminho (API, MCP, tela, chat, simulação), nem exporta CSV. A trava é a primeira checagem do publicador do GoogleX.
- **O link só entra pela rota do site** (ou pela tela), que relê a página, aplica as regras de URL do Montador e roda o Auditor. Domínio novo continua pedindo a confirmação da pessoa na tela antes de publicar.
- **Não duplica:** a `referencia` (`cerebro:<slug>:padrao`) identifica o rascunho; montar de novo atualiza o mesmo (mesmo id); já publicado = 409 `ja_publicado`.
- **Marcado e visível:** origem `cerebro`, selo "Do Cérebro · site pendente" na lista e na sala.
- **Testes nunca em cliente real** e nenhum rascunho de teste deixado em cliente real (incidente de 30/10). Nenhum campo novo vai ao Google Ads nesta mudança.

## Decisão (lado do Cérebro)
- **Etapa nova `googlex`** (`robo3.mjs <pasta> googlex [--simular]`, código em `motor2-execucao/scripts/googlex.mjs`), rodada depois de `entregas` e da prévia:
  - **Plano por código** a partir da campanha padrão (`X.campanhas`): um grupo por página, com a URL relativa da página (`/` e `/<slug>/`). As palavras das intenções da página entram juntas, a intenção geral primeiro (as 5 principais da página abrem a lista); títulos e descrições são a união dos anúncios dos grupos da página.
  - **Limites do GoogleX conferidos antes de enviar**, com aviso claro e sem deixar o GoogleX descobrir: até 10 grupos; palavras de 5 a 15 por grupo (palavra de 1 termo, repetida em outro grupo ou com símbolo sai); títulos de 3 a 15, até 30 caracteres, sem repetição, sem termo vetado e sem começar com símbolo de fórmula; descrições de 2 a 4, até 90; 4 sitelinks (texto até 25, descrições até 35, as duas ou nenhuma); frases de destaque até 8, até 25; nome da empresa até 25. O que passa é cortado e segue no CSV do Editor; página que fica abaixo do mínimo sai do rascunho. Abaixo do recomendado (6 palavras, 10 títulos, 4 descrições, 4 sitelinks, 4 frases) só avisa.
  - **Briefing:** verba diária do Mapa (a mesma do `04-campanhas.json`), "Cidade, UF", raio do diagnóstico, cidades do Mapa, telefone confirmado que o Google aceita (senão o WhatsApp confirmado, com aviso), só diferenciais confirmados, objetivo `leads` e conversão `contato`. Negativas vão vazias: o Cérebro não escreve negativas e o GoogleX aplica as listas da agência e do manual. Logo e imagens não vão (com o site pendente o GoogleX descarta).
  - **Cliente:** `cliente_id` do `googlex.json` vale; senão `GET /clientes` e o nome normalizado (sem acento, minúsculas; sem igual, tira "clínica" ou "consultório" do começo dos dois lados). Um = usa; nenhum = `googlex.json` `aguardando_cliente` e segue; mais de um = para e lista os ids. Id que o GoogleX recusa (404) = `aguardando_cliente`.
  - **Envio:** `POST /rascunhos/montar?cliente=<id>` com `site_pendente: true`, `referencia`, `origem: cerebro` e `Idempotency-Key` estável (hash da rota, do cliente e do corpo: mesmo conteúdo, mesma chave). O corpo enviado fica em `entregas-win7/04-googlex-rascunho.json`.
  - **Grava** `googlex.json` `{ cliente_id, rascunho_id, url, site_pendente, referencia, enviado_em }`. Depois que o link do site entrou, a etapa recusa montar de novo (voltaria a pendente).
  - **Sem `GOOGLEX_CHAVE`:** avisa e sai sem erro; a entrega segue com o CSV (`equipe --sem-googlex`). `--simular` monta o plano e não chama nada.
- **`publicar --dominio`:** com o site no ar e o rascunho pendente, `POST /rascunhos/{id}/site` com `https://<dominio>/`. Sucesso grava `site_pendente: false`; falha (site que não abre, Auditor reprovado, 409) só avisa, com o motivo e o link da sala.
- **Etapa `equipe`:** aceita o rascunho com o site pendente ou não; com o site pendente a mensagem de quem sobe a campanha termina com "O site do cliente ainda não está no ar: o rascunho está com o site pendente e a publicação fica travada até o link entrar." Com `aguardando_cliente`, a campanha vai como CSV do Editor, com alerta.
- **Agente do robô 3, passo 7:** a etapa `googlex` substitui o MCP, que fica como plano B.
- **Testes:** a regressão do robô 3 sobe um GoogleX falso (servidor http local em porta aleatória) que confere o Bearer, a Idempotency-Key, o site pendente e as URLs relativas, e responde como o GoogleX (404, 409, 422, resposta repetida). O GoogleX real nunca é chamado nos testes.

## Consequências
- **Fica mais fácil:** o rascunho nasce no fim do robô 3, sem depender do agente nem da prévia, e o link do site entra sozinho quando o domínio vai ao ar.
- **Atenção à chave:** os scripts do servidor (`cpanel.py`, `cloudflare.py`) usam o primeiro `credenciais.env` que existir (`W7_CREDENCIAIS`, depois o do Cérebro, depois o do construtor-lp). Ao criar o `.segredos/credenciais.env` do Cérebro só para o GoogleX, copie junto as linhas do cPanel e da Cloudflare, senão a publicação para de achar os tokens. A etapa `googlex` procura a chave nos dois arquivos.
- **Supostos sobre a resposta do GoogleX** (conferir com o que está no ar na primeira rodada real): `id` numérico, `url` em `googlex.win7.ai`, `erros` como objeto e `avisos` como lista, e a rota do site devolvendo `site_pendente: false` no sucesso.
- **O que ficou de fora:** a SKAG no GoogleX (decisão 3), criar cliente (decisão 2), negativas escritas pelo Cérebro e a leitura do rascunho (`GET /rascunhos/{id}`), que o robô não precisa.
