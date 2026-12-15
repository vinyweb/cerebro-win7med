# PONTOS DE RESTAURAÇÃO — Cérebro Win7 Med
> Append-only. Entrada antiga é IMUTÁVEL. Sem código/diff aqui: o commit guarda o conteúdo.
> Visão MACRO: leia só os títulos `## PR-NNN` (a linha do tempo do projeto).
> Visão MICRO: leia o corpo da entrada desejada.
> **Conta da Win7 desde 14/12/2026 (ADR-018):** este repositório começou de novo, sem história, em `vinyweb/cerebro-win7med`. Os hashes de PR-023 a PR-038 existem só no pacote de autoria do Viny (git bundle de 14/12, fora deste repositório).
>
> **Repositório público desde 18/11/2026 (ADR-009):** os hashes de PR-001 a PR-022 existem só num repositório privado de histórico, fora deste (história antiga, com os clientes reais). Para restaurar um deles, peça ao Viny o histórico. As entradas foram saneadas: nomes de clientes, links com token e endereços do servidor viraram descrições.
>
> COMO RESTAURAR (sempre via git, com o hash da entrada, nunca de memória):
> - Inspecionar um ponto:            git switch -c inspecao-prNNN <hash>
> - Voltar arquivos específicos:     git restore --source <hash> -- <caminhos>
> - Reverter um ponto ruim:          git revert <hash>
> - Voltar o projeto INTEIRO ao ponto: criar branch de resgate a partir do <hash>
>   (reset --hard só com autorização explícita do Viny, IA-DESTRUCT-01)

## PR-001 — 14/10/2026 — Kit de Partida v3.5: memória do projeto, ADRs e fiscais
- **Commit:** `c0c7e71` · **Fase:** F0 · **Tipo:** adicionado
- **Funcionalidades tocadas:** kit do padrão (AGENTS, ESTADO, README, FASES, ADR-001, ADR-002, CORRECOES, CONFORMIDADE, PLANEJAMENTO, CONSELHO-01), fiscais (scripts/audit.sh, scripts/audit-runtime.sh), hook pre-push, CI, package.json sem dependências
- **Adicionado:** tudo acima; .gitignore com clientes/ e saida/ fora do git; .env.example sem segredo
- **Modificado:** —
- **Removido:** —
- **Estado verificado neste ponto:** `bash scripts/audit.sh .` = 21 ✅ · 0 ❌ · 6 ⚠️ (avisos: sem banco, sem servidor, sem teste de carga/abuso/runtime, registrados em docs/CONFORMIDADE.md como não aplicáveis nesta fase). Nenhum script de motor ainda.

## PR-002 — 14/10/2026 — Motor 1 funcional: template, renderizador, validador, regressão e skill
- **Commit:** `01cd5bc` · **Fase:** F1 · **Tipo:** adicionado
- **Funcionalidades tocadas:** motor1-diagnostico (modelo/estilo.css, scripts/renderizar.mjs, calcular.mjs, validar.mjs, teste-regressao.mjs, qa_prints.py, esquema, fixture do cliente piloto, checklist do comercial), skill .claude/skills/diagnostico, .gitattributes, ESTADO/FASES/CONFORMIDADE/PLANEJAMENTO
- **Adicionado:** tudo acima. Paleta por variável com substituição do :root (cor vetada = zero ocorrências); mapa esquemático por passo áureo; tabela de cidades em cards no celular; verba fora do total do plano (regra 12).
- **Modificado:** ESTADO.md (F1 fechada, próximos passos F2), docs/FASES.md (F0 e F1 ✅), docs/CONFORMIDADE.md (evidências do F1), docs/PLANEJAMENTO.md (seção Estado)
- **Removido:** —
- **Estado verificado neste ponto:** `npm test` = regressão ok (20 ✅, 0 ❌) · `validar.mjs` na fixture = 14 ✅ · 0 ❌ · 1 ⚠️ · `qa_prints.py` = 375/768/1440 px sem rolagem horizontal · `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-003 — 14/10/2026 — Motor 1 v2: laudo com identidade Win7 Med, agente portátil e Gerador publicados
- **Commit:** `a3bf492` (código) e `7436b62` (documentação) · **Fase:** F1.1 · **Tipo:** adicionado e removido
- **Funcionalidades tocadas:** agente portátil (agente/), motor no navegador e no Node (motor1-diagnostico/motor), Gerador (motor1-diagnostico/gerador), build com edição interna e pública, ADR-003
- **Adicionado:** Laudo de Presença Digital (placar de 34 critérios em 5 canais, raio, termos), agente em Markdown com ativação por arquivo ou link, Gerador HTML offline, repositório público vinyweb/diagnostico-win7med com GitHub Pages
- **Modificado:** regressão passou a cobrir coerência agente × motor e privacidade do build público
- **Removido:** renderizador Node e template copiados do cliente piloto, fixture do cliente piloto (o Viny pediu motor próprio, sem copiar o cliente piloto)
- **Estado verificado neste ponto:** npm test = regressão ok (45 checagens); audit.sh = 22 ✅ · 0 ❌; Gerador sem erro de console e com download; ativação por link testada em IA nova; ponta a ponta com um cliente real em IA nova

## PR-004 — 14/10/2026 — Motor 1 v3: Diagnóstico para Google Ads, sem dados da consultora
- **Commit:** `90eea94` · **Fase:** F1.2 · **Tipo:** modificado e removido
- **Funcionalidades tocadas:** motor (pilares, seções, validação), agente (v3), Gerador (edição única), exemplo fictício, build, regressão, ADR-004
- **Adicionado:** placar de Prontidão para Google Ads (Busca 35, Site e página de destino 35, Google Meu Negócio 30; 27 critérios, com marca protegida, política de privacidade e tag do Google), seções de verba sugerida por campanha, perguntas para a reunião de onboarding e conclusão; validação de zonas do raio em faixas crescentes; recusa de link de WhatsApp no diagnóstico; 13 regras novas no agente vindas do teste de ponta a ponta
- **Modificado:** critério whatsapp_um_clique → contato_whatsapp (formulário curto do padrão Win7 conta como sim); Instagram e Facebook viram só contexto
- **Removido:** dados da consultora (nome, foto, WhatsApp), config/config-interno.json, edição interna do Gerador, painel ao vivo, case, planos, preços, validade e pergunta de fechamento. Motivo: pedido do Viny em 14/10 (foco em Google Ads, sem dados pessoais)
- **Estado verificado neste ponto:** npm test = regressão ok (50 checagens); audit.sh = 22 ✅ · 0 ❌; Gerador público v3 publicado (commit f68b17b no repositório público), Pages atualizado e HTTP 200 nas 3 URLs; varredura sem nenhum dado pessoal no conteúdo público

## PR-005 — 14/10/2026 — Motor 1 v4: onboarding ao vivo, Mapa do Onboarding e qualquer segmento
- **Commit:** `3fbd264` · **Fase:** F1.3 · **Tipo:** adicionado e modificado
- **Funcionalidades tocadas:** motor (vocabulário por setor, regra de verba), onboarding (roteiro, respostas, Mapa), apresentação ao vivo no Gerador, agente v4, exemplos, regressão, QA da apresentação, ADR-005, CONSELHO-02
- **Adicionado:** `cliente.setor` (`saude` ou `geral`) com logo Win7 para outros segmentos; `regraVerba` (R$ 1.500 por mês por página e campanha, até 3) e verba por dia; `onboarding/onboarding.js` (16 passos com notas de condução, estado das respostas, Mapa `w7-mapa-onboarding` v1 com validação); `onboarding/apresentacao.js` e `.css` (tela cheia, teclado, gesto, notas pela tecla N, salvamento automático, exportar, importar, apagar); botão "Apresentar no onboarding"; `exemplo-geral.json` (Torque Auto Center, fictício); `referencia-sha256.txt` e `npm run golden`; `qa_onboarding.py`
- **Modificado:** agente v4 genérico (setor, RT só em saúde, seção 8.1 da apresentação); textos do laudo e do Gerador pelo vocabulário do setor; `gerar.mjs` cria a pasta de saída
- **Removido:** —
- **Estado verificado neste ponto:** `npm test` = regressão ok (94 checagens); `qa_onboarding.py` ok com os dois exemplos em 1440 e 375 px (16 passos, Mapa gerado, sem nota de condução no Mapa, recuperação depois de recarregar, zero erro de console); corpo do diagnóstico de saúde idêntico ao da v3; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️; varredura sem dado pessoal em `dist/publico`

## PR-006 — 14/10/2026 — LP modelo por cliente e fluxo inteiro no chat
- **Commit:** `b3bf0c9` · **Fase:** F1.4 · **Tipo:** adicionado
- **Funcionalidades tocadas:** lp-modelo (modelo, núcleo, raiz, base), scripts cliente.mjs, publicar_lp_modelo.py, qa_lp_modelo.py, motor (seção do link do modelo), onboarding (passo "O modelo da sua página"), Gerador (abre com um cliente embutido), regressão, ADR-006, CONSELHO-03
- **Adicionado:** comando único do chat; LP modelo derivada do publicado-v6 com faixa de modelo, noindex, formulário e telefone sem efeito, convênios "Convênio A" a "J", depoimentos sem rosto; lista fechada de mídia; expiração de 30 dias; domínio adicional `modelo.win7.ai` no cPanel da Win7 e registro A proxied na zona win7.ai
- **Modificado:** diagnóstico e apresentação mostram o link do modelo quando existe; Gerador aceita cliente embutido (`fixo`)
- **Removido:** —
- **Estado verificado neste ponto:** `npm test` = regressão ok (111 checagens); corpo do diagnóstico de saúde sem link idêntico ao da v3; `qa_lp_modelo.py` ok em 1440 e 375 px (zero envio, zero requisição externa, zero erro); `qa_onboarding.py` ok no Gerador público (16 passos) e no onboarding do cliente (17 passos); modelo fictício no ar em http://modelo.win7.ai/m/dzllmcvngfby/ (HTTPS aguardando AutoSSL); `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-007 — 14/10/2026 — Ordem do brainstorm do Viny e mapeamento em PDF
- **Commit:** `befa421` · **Fase:** F1.5 · **Tipo:** modificado e corrigido
- **Funcionalidades tocadas:** roteiro da apresentação, slides (capa, recomendação, serviços, regiões, confirmação dos dados, fechamento), Mapa do Onboarding (HTML e PDF), motor (svgRaio, 4.1.0), Gerador (abre direto no arquivo do cliente), agente (seção 8.1), regressão, QA
- **Adicionado:** página principal recomendada com o modelo no celular e confirmação; regiões com mapa do raio e Google Meu Negócio; dados do cliente para confirmar ou corrigir; impressão em PDF; migração de rascunho antigo
- **Modificado:** ordem: capa, verba, diagnóstico, página principal, outros serviços, regiões, diferenciais, convênios, depoimentos, vídeo, confirmar os dados
- **Removido:** passos separados de agenda e de Google Meu Negócio (a trilha foi para a capa; o perfil, para as regiões)
- **Estado verificado neste ponto:** `npm test` = regressão ok (120 checagens); corpo do diagnóstico idêntico ao anterior (só versão e CSS de impressão mudaram; CORRECOES 01); `qa_onboarding.py` ok no Gerador público (saúde e geral) e no arquivo do cliente; PDF do Mapa em 5 páginas; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-008 — 14/10/2026 — Ajustes de UX, motion graphics e LP modelo no celular
- **Commit:** `93cfe9c` · **Fase:** F1.6 · **Tipo:** modificado
- **Funcionalidades tocadas:** apresentação (verba, diferenciais, depoimentos, animações), núcleo do onboarding (verba diária, envio de depoimentos), LP modelo (vídeo simulado, celular), exemplo e agente (sem pergunta operacional), regressão e QA
- **Adicionado:** motion graphics na troca de slide; botão "vão enviar no grupo"; vídeo simulado no topo da LP; telefone só com ícone abaixo de 420 px
- **Modificado:** verba só por mês ou por dia (vezes 30); diferenciais em dois grupos de linhas; barra fixa do celular mais discreta; vídeo no banner do celular
- **Removido:** campo "quantos serviços" da verba; perguntas de horário de corte, de quem responde o WhatsApp e da lista de convênios no exemplo
- **Estado verificado neste ponto:** `npm test` = regressão ok (121 checagens); `qa_onboarding.py` ok no Gerador público (saúde e geral) e no arquivo do cliente; `qa_lp_modelo.py` ok; LP conferida em 320, 375 e 1440 px no ar; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-009 — 14/10/2026 — Batimento contínuo, página principal escolhida, vídeo e ajuste guiado
- **Commit:** `bd2d094` · **Fase:** F1.7 · **Tipo:** adicionado e modificado
- **Funcionalidades tocadas:** apresentação (faixa de batimento, serviços, vídeo, resumo, painel de ajuste), núcleo do onboarding (validação com passo por ponto, pendências do vídeo, migração), regressão e QA
- **Adicionado:** faixa de batimento em todos os slides; Tornar principal e Excluir na pergunta 2; Ajustar por ponto e painel Próximo ponto
- **Modificado:** vídeo com duas opções e roteiro sempre da Win7; validação devolve `pontos` com o passo
- **Removido:** opção "Win7 envia o roteiro" (virou o padrão de "a clínica grava")
- **Estado verificado neste ponto:** `npm test` = regressão ok (122 checagens); `qa_onboarding.py` ok no Gerador público (saúde e geral) e no arquivo do cliente; `qa_lp_modelo.py` ok; ajuste guiado percorrido no navegador; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-010 — 14/10/2026 — Domínio da página, máscaras e prazos de até 7 dias úteis
- **Commit:** `9245f91` · **Fase:** F1.8 · **Tipo:** adicionado
- **Funcionalidades tocadas:** recomendação da página principal (cartão do domínio), comando do chat (conferência no Registro.br), núcleo do onboarding (sugestões de domínio, dias úteis, prazos, máscaras, validação), apresentação (campos de data e telefone), regressão e QA
- **Adicionado:** domínios sugeridos com status do Registro.br ou "sugestivo"; decisão escolher agora ou sugerir no WhatsApp; máscaras de telefone e data; limite de 7 dias úteis com justificativa
- **Modificado:** o mapeamento exige a decisão do domínio e prazos válidos
- **Removido:** —
- **Estado verificado neste ponto:** `npm test` = regressão ok (133 checagens); `qa_onboarding.py` ok no Gerador público (saúde e geral) e no arquivo do cliente; `qa_lp_modelo.py` ok; datas, telefone e domínios conferidos no navegador em 1440 e 375 px; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-011 · 14/10/2026 · Etapa A do robô 3: cores da logo, 3 bases do banner, RT e política no modelo
- **Commit:** `c3bce20` · **Fase:** F1.9 · **Tipo:** adicionado
- **Funcionalidades tocadas:** LP modelo (template e núcleo), comando do chat (cores e base), apresentação (passo da página principal e "Confirmar os dados"), núcleo do onboarding (campos da empresa, base no Mapa), agente, regressão
- **Adicionado:** `cores_logo.py` e `paletaDaLogo` (cores da logo com contraste ajustado); 3 bases de banner com movimento contínuo (1 Órbitas, 2 Ondas, 3 Varredura), sorteio sem repetir e troca ao vivo por `#baseN`; RT abaixo da logo e link de política no rodapé; campos RT, razão social, CNPJ (com máscara) e e-mail para a política
- **Modificado:** destaque com 3:1 sobre o fundo (texto grande e grafismo); fundo escuro com metade da claridade da cor da marca
- **Removido:** nota do Google no banner do modelo
- **Estado verificado neste ponto:** `npm test` = regressão ok (143 checagens); `qa_onboarding.py` ok no Gerador público (geral) e no arquivo do cliente; prints das 3 bases em 1440 e 375 px sem rolagem lateral nem erro de console; troca de base conferida no navegador nos dois tamanhos; modelo e Gerador no ar (público `c5b16ca`); `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-012 · 14/10/2026 · Robô 3: da transcrição à página no ar (cliente fictício)
- **Commit:** `4cf0de9` · **Fases:** F3, F4, F5, F6 e F6.1 · **Tipo:** adicionado
- **Funcionalidades tocadas:** novo `motor2-execucao/` (motor, etapas ler, ficha, entregas e publicar, utilitários Python, regressão), agente do robô 3, template da LP em dois modos (modelo e real), padrão de LP da Win7 (adendo, seção 19), prévia em previa.win7.ai
- **Adicionado:** ficha com fala citada e conferida na transcrição; checklist do WhatsApp sem tarefa interna; copy no formato "landing page formatada"; roteiro em 9 blocos com abertura fixa e tempo por bloco; campanhas padrão e SKAG (só exata e frase, pausadas) com CSV do Google Ads Editor; cobertura das palavras-chave no texto visível; política de privacidade única (parágrafo de saúde); páginas reais com RT, selo confirmado, 3 pontos, cidades atendidas, formulário Win7 ou pré-integração; prévia com noindex, robots bloqueado e sem listagem; caminho do domínio com conferência da zona e simulação
- **Modificado:** a página real sai do template da LP modelo em modo `real` (ADR-007 substitui a parte do ADR-006 que mandava fazer no construtor-lp)
- **Removido:** nada
- **Estado verificado neste ponto:** `npm test` = Motor 1 regressão ok + robô 3 51 checagens ok; páginas reais sem rolagem lateral em 320, 375 e 1440 px, sem erro de console e sem imagem quebrada; envio em pré-integração abre o WhatsApp com a mensagem da página; PDFs: ficha 4 páginas, landing page formatada 2, roteiro 1, Google Ads 6; prévia no ar em https://previa.win7.ai/30d8wazxrylo/ (200, X-Robots-Tag noindex); domínio recusado sem a zona na Cloudflare (simulação); LP modelo republicada e QA ok nas 3 bases; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-013 · 14/10/2026 · Cérebro no GitHub privado e independente do construtor-lp
- **Commit:** `0329501` (mais o fiscal de envio com o robô 3) · **Tipo:** modificado
- **Funcionalidades tocadas:** acesso ao servidor (`servidor/cpanel.py`, `servidor/cloudflare.py`), formulário Win7 (`servidor/win7-form.js`, byte a byte), publicadores da LP modelo e da página real, CI, pre-push, skill `/robo3`, guia `INSTALAR.md`
- **Adicionado:** repositório privado `vinyweb/cerebro-win7med`; credenciais procuradas em `W7_CREDENCIAIS`, `.segredos/` do Cérebro e, por último, no construtor-lp
- **Modificado:** o Cérebro não depende mais da pasta `../construtor-lp` para publicar
- **Removido:** nada
- **Estado verificado neste ponto:** varredura de segredos nos arquivos e no histórico sem achados; `python servidor/cpanel.py teste` = conectado à conta da Win7; `python servidor/cloudflare.py teste` = token ativo; `npm test` = Motor 1 ok + robô 3 52 checagens ok; CI no GitHub = success; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-014 · 14/10/2026 · Ativação do robô 3 (como a do robô 1)
- **Commit:** `4898fbd` (público `5c0f521`) · **Tipo:** adicionado
- **Funcionalidades tocadas:** resumo da apresentação, Gerador (passo 4), núcleo do onboarding (`ativacaoRobo3`), comando do robô 3 (pasta pelo nome, mapeamento de Downloads, transcrição obrigatória na ficha), comando do chat (pasta no registro), agente e skill do robô 3
- **Adicionado:** botão "Copiar ativação do robô 3" (baixa o mapeamento e copia a mensagem com o cliente e a pasta); passo 4 do Gerador; busca da pasta salva pelo robô 1; cópia do mapeamento mais novo de Downloads
- **Modificado:** a ficha não roda sem a transcrição na pasta; um aviso por vez na apresentação
- **Removido:** nada
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 53 checagens ok; QA da apresentação ok no Gerador público e no arquivo do cliente; botão do resumo testado no navegador (baixou `mapa-onboarding-clinica-vertice-imagem.json` e copiou a ativação) e o do Gerador (copiou com o nome do cliente); busca em Downloads testada com arquivo de teste (apagado); Gerador público atualizado no Pages; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-015 · 14/10/2026 · Página do robô 3 com "Copiar comando inicial"
- **Commit:** `4c28c31` (público `dd5e9cc`) · **Tipo:** modificado
- **Funcionalidades tocadas:** comando inicial do robô 3 (`ativacaoRobo3`), página `robo3.html` no link público, passo 4 do Gerador, resumo da apresentação, skill e agente do robô 3
- **Adicionado:** https://vinyweb.github.io/diagnostico-win7med/robo3.html com o botão "Copiar comando inicial", como o Gerador do robô 1
- **Modificado:** o comando ficou curto e igual em todo lugar: ativa o robô 3 pelo repositório e manda pedir o endereço da pasta do cliente (pedido do Viny, 14/10)
- **Removido:** nome e pasta do cliente dentro do comando
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 54 checagens ok; botão testado em 1440 e 375 px (copia o comando, sem rolagem lateral nem erro); QA da apresentação ok; link no ar (200); `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-016 · 14/10/2026 · Robô 3 aceita qualquer formato
- **Commit:** `ad886df` (público `a404296`) · **Tipo:** modificado
- **Funcionalidades tocadas:** leitura da pasta do robô 3 (`inventario` por conteúdo), `ler_transcricao.py` (HTML), motor do diagnóstico e Mapa (dados embutidos), Gerador (baixar JSON), apresentação (JSON baixado junto com o PDF), agente e skill do robô 3
- **Adicionado:** comentário `w7-dados` (base64) no HTML do diagnóstico (só cliente, modelo de página, termos, raio, verba e restrições) e no HTML do Mapa; "Baixar dados (JSON)" no Gerador; reconhecimento de diagnóstico, mapeamento e transcrição pelo conteúdo em JSON, HTML, PDF, DOCX, TXT e MD, inclusive títulos com letras espaçadas do PDF e o rascunho exportado da apresentação; textos em `entregas-win7/_contexto/`
- **Modificado:** referência por hash do diagnóstico regravada (conteúdo visível idêntico; só o comentário a mais, 5,8 KB); o rascunho da ficha sai do diagnóstico quando não há Mapa estruturado
- **Removido:** a exigência de `diagnostico.json` e `mapa-onboarding-*.json`
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 checagens ok; pastas de teste com diagnóstico HTML + mapeamento PDF + transcrição PDF e com diagnóstico PDF + mapeamento HTML + transcrição TXT reconhecidas; Gerador baixa o JSON; gerar o mapeamento baixa o JSON junto; QA da apresentação ok; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-017 · 15/10/2026 · start.win7.ai, a tela única da equipe
- **Commit:** `bc69469` (público `5af97d7`) · **Tipo:** adicionado
- **Funcionalidades tocadas:** nova tela `start/index.html`, build (`dist/start`), publicação (`scripts/publicar_start.py`, `npm run publicar:start`), Gerador e página do robô 3 em modo embutido, links do robô 3
- **Adicionado:** start.win7.ai com as abas Início, Análise e Execução (endereços `#analise` e `#execucao`), linha do processo e o batimento contínuo da apresentação; domínio adicional `start.win7.ai` no cPanel da Win7 e registro A proxied na zona win7.ai (criados em 15/10); noindex, robots bloqueado, sem listagem
- **Modificado:** dentro da tela única, o Gerador e a página do robô 3 escondem o próprio cabeçalho; o link "Página do robô 3" aponta para start.win7.ai/#execucao; a página do robô 3 diz que qualquer formato serve
- **Removido:** nada (os links do GitHub continuam)
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 checagens ok; QA no ar em 1440 e 375 px: sem rolagem lateral, batimento animado, abas trocam sem recarregar, cabeçalho próprio escondido, "Copiar comando inicial" copia, apresentação do onboarding abre dentro da tela única, zero erro de console; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️


## PR-018 · 04/11/2026 · LP modelo com a identidade do site do cliente
- **Commit:** `e1c8adc` (público `7acaf60`) · **Tipo:** adicionado
- **Funcionalidades tocadas:** `lp-modelo.js` (VERSAO 1.3.0: `fontes`, `paletaDaLogo` com `opcoes.escura`), `modelo.html` (fontes por token), `cliente.mjs` (`--fundo`, `--fontes`), agente (tabela da seção 8.1)
- **Adicionado:** `lp_modelo.fontes` (`titulo`, `texto`, lista fechada do Google Fonts; família de um peso só sem negrito falso); `--fundo "#hex"` usa o fundo escuro do site (grafite ou preto, 7:1 com o branco) e a cor da marca vira o destaque sem saturar; `lp_modelo.cores.fundo_site` guarda a escolha; 5 checagens novas
- **Modificado:** a fonte da página deixou de ser fixa (sem fontes informadas, segue a Outfit, como antes)
- **Removido:** nada
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 checagens ok (diagnóstico idêntico à referência por hash); primeiro cliente real republicado em (modelo do cliente, link fora do repositório) com `--cores "#5eb04f" --fundo "#262626" --fontes "Bebas Neue,Montserrat"`; QA da LP em 1440 e 375 px: rolagem lateral 0, erros 0, externos 0; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-019 · 04/11/2026 · Aviso de bloco sem a página modelo
- **Commit:** `e06c0f7` (público `cfa5ea9`) · **Tipo:** modificado
- **Funcionalidades tocadas:** validação do motor (aviso), apresentação do onboarding (aviso ao abrir), regressão
- **Adicionado:** aviso no Gerador e ao abrir a apresentação quando o bloco não traz `lp_modelo.url` (a reunião sairia sem a landing page, sem explicação); checagem nova
- **Modificado:** a checagem do exemplo geral ignora só esse aviso
- **Removido:** nada
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 checagens ok; Gerador online com bloco que tem o link mostra a página no passo da página principal (1366 px à direita; tela estreita abaixo do domínio); start.win7.ai republicado

## PR-020 · 04/11/2026 · Robô 3 no primeiro cliente real
- **Commit:** `488896d` · **Tipo:** adicionado
- **Funcionalidades tocadas:** `lp-modelo.js` (VERSAO 1.4.0: `validarReal`, modo `real`), `modelo.html` (seção e pop-up de parceiros), `motor-execucao.js` (`validarFicha`, `validarPlano`, `dadosPagina`, `docCopy`), `robo3.mjs`, agente do robô 3
- **Adicionado:** `plano.parceiros` (botão no fim da página e pop-up com WhatsApp comercial); `plano.paginas[].convenios: false`; molduras "Em produção" para depoimentos combinados e não enviados; checagem das travas de texto na área de parceiros
- **Modificado:** WhatsApp aceita fixo com WhatsApp Business (10 dígitos), decisão do Viny em 04/11
- **Removido:** nada
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 checagens ok; Cliente: ficha válida, entregas sem erro (padrão 10 grupos, SKAG 45), páginas em 375 e 1440 px sem rolagem lateral e sem erro de console, pop-up dos parceiros abre; prévia (prévia do cliente, link fora do repositório) com 200 nas três URLs; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-021 · 06/11/2026 · LP modelo montada no Gerador (bloco colado sem link)
- **Commit:** `6f595a8` · **Tipo:** adicionado
- **Funcionalidades tocadas:** `lp-modelo.js` (`coresDosPixels`), `apresentacao.js` (passo da página principal), `build.mjs` (modelo da LP e motor da LP dentro do Gerador), aviso do motor
- **Adicionado:** quando o bloco não traz `lp_modelo.url`, a apresentação monta a página modelo no próprio navegador (quadro do celular, troca de fundo e "Abrir em tela cheia"), com a logo enviada no passo 3 e as cores do bloco ou tiradas da logo por canvas; mídia base vem de modelo.win7.ai/base
- **Modificado:** aviso do Gerador explica que o modelo é montado no navegador e que o link no ar continua saindo do cliente.mjs --publicar
- **Removido:** nada
- **Motivo:** pedido do Viny em 06/11 (cliente real): o bloco colado no Gerador saía sem a página e sem a identidade do cliente
- **Estado verificado neste ponto:** `npm test` sem falha (209 checagens); Cliente real sem link: página montada com logo e cor #09710a da logo, fundo 3 trocado ao vivo, 375 px sem rolagem lateral, zero erro de console; `bash scripts/audit.sh .` = 22 ✅ · 0 ❌ · 6 ⚠️

## PR-022 · 18/11/2026 · Projetos salvos no start.win7.ai (ADR-008)
- **Commit:** `f792c4e` (no repositório histórico) · **Tipo:** adicionado
- **Funcionalidades tocadas:** `start/api/` (novo, PHP), `start/index.html` (entrada, convite, Projetos, Equipe), `gerador.js` e `gerador.html` (salvar no sistema no build `W7.start`), `apresentacao.js` (`opcoes.sistema`: fila de gravação das respostas e do Mapa), `build.mjs` (Gerador do start, API e `.htaccess`), `publicar_start.py` (API, pasta de dados, convite do administrador), testes e auditoria do ambiente
- **Adicionado:** API com contas por convite (equipe e administrador), sessão, limites de login, escrita só do próprio site, projetos com versões, histórico e cópia do dia; aba Projetos (abrir, baixar o diagnóstico e o mapeamento, histórico, arquivar); Equipe (convites, desativar conta); `start/testes/teste-api-abuso.mjs` (65 checagens), `qa_start.py` (de ponta a ponta no navegador), `scripts/audit-runtime.conf`
- **Modificado:** a regra "respostas da reunião não saem do aparelho" vale só fora do start (ADR-008); zona win7.ai de volta para SSL Full (autorização do Viny de 14/10)
- **Removido:** nada
- **Motivo:** pedido do Viny em 18/11: a análise e o onboarding do dia não ficaram salvos
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 ok + API 65 ok; `qa_start.py` ok (projeto reaberto em outro navegador com as respostas; 1440 e 375 px sem rolagem lateral nem erro de console); no ar: página 200, `/api/saude` 200, `api/lib` 403; `audit-runtime.sh --abuse` = 8 ✅ · 0 ❌

## PR-023 · 18/11/2026 · Repositório público com história nova (ADR-009)
- **Commit:** `64b7b67` (primeiro commit do público; a história anterior termina em `1b0c054` no `cerebro-win7med-historico`) · **Tipo:** modificado
- **Funcionalidades tocadas:** documentos (saneados), `servidor/cpanel.py` (`home()`), `servidor/cloudflare.py` (`ip_servidor()`), publicadores, `teste-regressao.mjs` (`PROIBIDOS` por hash), `.githooks/pre-push` (trava da história privada), `start/testes/regressao-abuso.sh`
- **Adicionado:** ADR-009; `.githooks/raiz-privada`; chaves opcionais `CPANEL_HOME` e `SERVIDOR_IP` no `credenciais.env`
- **Modificado:** `vinyweb/cerebro-win7med` agora é público, com um commit órfão; o repositório antigo virou `cerebro-win7med-historico` (privado); commits do público com o e-mail noreply do GitHub
- **Removido:** do repositório público, nomes e pastas de clientes reais, links com token, dados da equipe, painel com token, IP de origem e pasta da conta do servidor
- **Motivo:** pedido do Viny em 18/11: o cérebro precisa ser público para os colaboradores usarem, sem depender de quem tem acesso
- **Estado verificado neste ponto:** varredura de termos sensíveis em todos os arquivos publicados sem ocorrência; `npm test` = Motor 1 ok + robô 3 60 ok + API 65 ok; `bash scripts/audit.sh .` = 24 ✅ · 0 ❌ · 4 ⚠️; pre-push recusou de propósito um envio com a história antiga para o público e aceitou o histórico privado

## PR-024 · 18/11/2026 · Pastas, quem fez, salvar, versões e cópia do dia fora da HostGator (adendo ADR-008)
- **Commit:** `25fd36f` · **Tipo:** adicionado
- **Funcionalidades tocadas:** `start/api/index.php` (pastas, pasta do projeto, `versao_de`, arquivar por toda a equipe, 20/10 versões), `start/api/lib/copia.php` e `cron.php` (novos), `start/index.html` (aba Projetos), `gerador.js`, `gerador.html` e `gerador.css` (Salvar no sistema, pasta, abrir versão), `apresentacao.js` (botão Salvar), `publicar_start.py` (chave e cron), `start/testes/` (restaurar-copia.mjs, 89 checagens, QA)
- **Adicionado:** pastas; "Feito por" e filtro; botão Salvar no sistema e Salvar na apresentação; Abrir esta versão; cópia diária cifrada WCB1 com partes e SHA-256; ensaio de restauração; terceira origem na tarefa Win7-BackupFora (GoogleX `489a611`)
- **Modificado:** arquivar deixa de ser só do administrador (nada é apagado); LGPD adiada pelo Owner até 18/02/2027
- **Removido:** a caixa "Mostrar arquivados" (virou a pasta Arquivados)
- **Motivo:** pedido do Viny em 18/11: salvar, arquivar, pastas e o nome de quem fez para identificar; backup autorizado
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 ok + API 89 ok; `qa_start.py` ok (pasta pela Análise, Salvar no sistema, Salvar na apresentação, versão aberta e restaurada, 1440 e 375 px sem rolagem lateral nem erro de console); `bash scripts/audit.sh .` = 24 ✅ · 0 ❌ · 4 ⚠️; no ar: página 200, API 200, `api/lib/*` 403, cron criado, chave 0600. Primeira cópia gerada pelo cron às 17:17 (`cerebro-2026-11-18-171701.json.gz.enc`); tarefa Win7-BackupFora pelo agendador: baixou, conferiu o SHA-256 e o Drive cifrado (`cryptcheck`: 2 arquivos), GoogleX e MetaX iguais, `ok: true`; ensaio `restaurar-copia.mjs` abriu e gravou a cópia com a chave local; `audit-runtime.sh` = 10 ✅ · 0 ❌ (BKP-VERIFY-01a e 01b, BKP-REMEDIATE-01)

## PR-025 · 19/11/2026 · Senha temporária e acesso de administrador (adendo ADR-008)
- **Commit:** `62f7c85` · **Tipo:** adicionado
- **Funcionalidades tocadas:** `start/api/index.php` (semente de contas, `/api/senha`, trava `TROCAR_SENHA`, `/api/equipe/usuarios`, `/api/equipe/redefinir`, temporária vencida), `start/index.html` (tela "Crie a sua senha", "Trocar minha senha", Adicionar pessoa com senha temporária, Redefinir senha, selo), `scripts/acessos_start.py` (novo), testes
- **Adicionado:**
  - senha temporária de 12 caracteres, que vale 7 dias, com troca obrigatória;
  - acesso de administrador pelo script, que manda ao servidor só o hash;
  - o HTML de acessos em `.segredos`, fora do git.
- **Modificado:** Adicionar pessoa usa a senha temporária como padrão (o link de convite continua como opção); "Cancelar" também no convite sem e-mail
- **Removido:** nada
- **Motivo:** pedido do Viny em 19/11: "cadê esses acessos?", ele queria um acesso admin com senha temporária para depois liberar as outras pessoas
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 60 checagens ok, API com 108 ok.
  - `qa_start.py` ok: criar a senha com a temporária, adicionar pessoa, redefinir e trocar a senha, em 1440 e 375 px.
  - `audit.sh`: 24 ✅ · 0 ❌ · 4 ⚠️.
  - No ar: a conta do administrador foi conferida pela API do cPanel, e o hash confere com o HTML sem entrar no sistema; `/api/projetos` sem sessão responde 401.

## PR-026 · 19/11/2026 · Super admin (dono do sistema)
- **Commit:** `df8deca` · **Tipo:** adicionado
- **Funcionalidades tocadas:** `start/api/index.php` (`dono`, `eh_dono`, semente com `desativar`), `start/index.html` (selo "super admin"), `scripts/acessos_start.py` (`--super`, `--nome`, `--desativar`), testes
- **Adicionado:** conta de super admin, que só ela altera; desativar uma conta pela publicação
- **Modificado:** o acesso de administrador genérico foi desativado (a conta fica, sem acesso)
- **Removido:** nada
- **Motivo:** pedido do Viny em 19/11: "o email super admin é o" dele
- **Estado verificado neste ponto:** `npm test` = Motor 1 ok + robô 3 60 ok + API 113 ok; `audit.sh` = 24 ✅ · 0 ❌ · 4 ⚠️; no ar: API igual à local (SHA-256), super admin ativo e marcado para trocar a senha, genérico desativado, hash confere com o HTML (sem entrar no sistema)

## PR-027 · 24/11/2026 · Modelo elegante por segmento nas páginas do robô 3 (ADR-010)
- **Commit:** `9c79fbd` · **Tipo:** adicionado
- **Funcionalidades tocadas:**
  - `motor2-execucao/motor/lp-elegante.js` (novo);
  - `motor2-execucao/elegante/tema.html` e `segmentos.json` (novos);
  - `motor2-execucao/scripts/preparar_elegante.py` (novo);
  - `motor2-execucao/scripts/robo3.mjs` (`paginasElegantes`, `--padrao`);
  - testes do robô 3;
  - agente do robô 3 (seção 5b);
  - skill robo3;
  - AGENTS, ESTADO, ADR-010 e CONSELHO-04.
- **Adicionado:**
  - página real no modelo elegante;
  - 6 perfis de segmento, cada um com composição principal única, fonte, tom e motion graphic;
  - etapa criativa da IA (identidade, fotos de banco livre com fonte, logos de marcas com prova);
  - conferência da ordem das seções.
- **Modificado:** `entregas` monta com o modelo elegante por padrão.
- **Removido:** nada. O modelo antigo continua em `--padrao`, e a LP modelo da reunião não muda.
- **Motivo:** pedidos do Viny em 24/11:
  - modelo mais elegante, com motion design;
  - layout por segmento e identidade, "para todos os outros segmentos";
  - depoimentos logo depois do banner;
  - seção fora do padrão só com pedido;
  - "subir e substituir no robô 3".
- **Estado verificado neste ponto:**
  - `npm test`: robô 3 com 73 checagens ok;
  - cliente real automotivo e 5 clientes fictícios (um por segmento) com layouts diferentes;
  - 375 px sem rolagem lateral;
  - reduced-motion sem animação e sem nada escondido.

## PR-028 · 08/12/2026 · Toda página do robô 3 sai inteligente (ADR-011)
- **Commit:** `c960af8` · **Tipo:** adicionado
- **O que entrou:** campo de pergunta com texto e microfone dentro do banner do modelo elegante, resposta na própria página a partir de catálogo de dados confirmados, toda resposta levando ao formulário de WhatsApp; conferência do motor reprova página sem o campo.
- **Arquivos:** `motor2-execucao/elegante/tema.html`, `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/scripts/teste-robo3.mjs`, `docs/adr/011-toda-pagina-sai-inteligente.md`, `AGENTS.md`, agente de execução e skill `robo3`.
- **Para voltar:** `git revert` do commit deste PR (o anterior é `778819d`).
- **Estado verificado neste ponto:**
  - `npm test`: robô 3 com 74 checagens ok;
  - cliente de exemplo em 375, 768 e 1440 px sem rolagem lateral e sem erro de console;
  - pergunta respondida na página e botão abrindo o formulário de WhatsApp.

## PR-029 · 09/12/2026 · LP modelo elegante publicada pelo start, com assistente de IA (ADR-012)
- **Commit:** `ac4bd4a` · **Tipo:** adicionado e modificado
- **O que entrou:**
  - LP modelo da reunião no modelo elegante do segmento (modo `modelo` do `lp-elegante.js`);
  - publicação automática pelo start (`POST /api/projetos/<id>/modelo`);
  - assistente do Gemini por texto e áudio (`start/api/lib/assistente.php`, rotas abertas `/api/assistente/*`);
  - logo aparada;
  - campo de pergunta chamando o servidor, com o catálogo de reserva.
- **Arquivos:**
  - `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/elegante/tema.html`, `motor2-execucao/elegante/segmentos.json`;
  - `motor1-diagnostico/onboarding/apresentacao.js`, `motor1-diagnostico/gerador/gerador.js`, `motor1-diagnostico/gerador/gerador.html`;
  - `scripts/build.mjs`, `scripts/publicar_start.py`;
  - `start/api/index.php`, `start/api/lib/assistente.php`, `start/php-dev.ini`, `start/testes/teste-api-abuso.mjs`;
  - ADR-012, ADR-011 (nota), `AGENTS.md`, `ESTADO.md`.
- **Para voltar:** `git revert` do commit deste PR (o anterior é o do PR-028) e `npm run publicar:start`. A página modelo do cliente do teste continua no ar até ser apagada da pasta `m/` do site dos modelos.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 74, API com 132 checagens;
  - `audit.sh`: 24 ✅ e 0 ❌;
  - QA do onboarding ok;
  - ponta a ponta no navegador: Gerar publicou a página e a apresentação mostrou o link;
  - assistente no ar por texto e por áudio, com voz, numa página real publicada.

## PR-030 · 09/12/2026 · Bateria de testes no ar e limite de áudio próprio
- **Commit:** `487816f` · **Tipo:** corrigido
- **O que entrou:**
  - o limite por minuto do áudio passou a ter contador próprio (`ia-voz-min`, 6 por minuto), separado do total (`ia-min`, 10 por minuto);
  - a página mostra a mensagem de espera quando o servidor responde 429 ao áudio;
  - 2 checagens novas na regressão da API.
- **Arquivos:** `start/api/lib/assistente.php`, `motor2-execucao/elegante/tema.html`, `start/testes/teste-api-abuso.mjs`, `ESTADO.md`.
- **Complemento (commit `b54dd22`):** o botão do cartão de resposta, inclusive o Ligar 192 da urgência, deixou de herdar a animação de entrada do banner. Antes ele ficava invisível por meio segundo a cada resposta.
- **Para voltar:** `git revert` do commit deste PR (o anterior é o do PR-029) e `npm run publicar:start`.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 74, API com 134 checagens;
  - bateria no ar: 67 de 68, e a falha foi falso alarme da checagem;
  - segurança da API em produção: 20 de 20;
  - seis segmentos: 18 telas sem erro;
  - ponta a ponta local ok.

## PR-031 · 09/12/2026 · Identidade da logo no processo inicial e assistente sem chamada de emergência
- **Commit:** `a3bc8da` (complemento `3602d1e`) · **Tipo:** novo e corrigido
- **O que entrou:**
  - o motor elegante aplica a identidade lida da logo (banner, letra, grafismo do símbolo e cores) numa lista fechada (ADR-014);
  - o start lê a identidade com o Gemini antes de montar a LP modelo (`POST /api/projetos/<id>/identidade`) e guarda no projeto;
  - nenhuma página indica SAMU, bombeiros ou pronto-socorro; toda resposta leva ao WhatsApp; só o CVV 188 para quem fala em se matar (ADR-013);
  - o build reprova arquivo da API que ficar de fora (depois de a API cair com 500 por cerca de dois minutos na primeira publicação).
- **Arquivos:** `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/elegante/tema.html`, `start/api/lib/identidade.php`, `start/api/lib/assistente.php`, `start/api/index.php`, `scripts/build.mjs`, `scripts/publicar_start.py`, `motor1-diagnostico/onboarding/apresentacao.js`, `motor1-diagnostico/gerador/gerador.js`, testes, agente do robô 3, ADR-013, ADR-014, `AGENTS.md`, `ESTADO.md`.
- **Para voltar:** `git revert 3602d1e a3bc8da` e `npm run publicar:start`. A página do teste volta ao visual anterior só se for republicada.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 80, API com 145 checagens;
  - `audit.sh`: 24 ✅ e 0 ❌; `audit:runtime`: 10 ✅ e 0 ❌;
  - leitura real da identidade em quatro logos e ponta a ponta local ok;
  - página do teste no ar com a identidade, em 375, 768 e 1440 px, e assistente sem SAMU.

## PR-032 · 10/12/2026 · Onboarding com várias pessoas ao mesmo tempo (ADR-015)
- **Commit:** `9f16c6e` · **Tipo:** novo
- **O que entrou:**
  - cada pergunta do onboarding é uma parte com trava; nas outras telas a parte fica só para ver, com o aviso de quem está preenchendo;
  - sinal a cada 2 s (`POST /api/projetos/<id>/aovivo`, `start/api/lib/aovivo.php`) com quem está, as travas e as respostas novas;
  - gravação por partes no `PUT .../onboarding`, com versão; trocar tudo com outra pessoa junto dá 409;
  - quem está junto aparece no topo da apresentação, numa linha própria em tablet e celular;
  - QA do navegador com duas pessoas no mesmo onboarding e anotação das respostas 5xx.
- **Arquivos:** `start/api/lib/aovivo.php`, `start/api/index.php`, `scripts/build.mjs`, `scripts/publicar_start.py`, `motor1-diagnostico/onboarding/apresentacao.js` e `.css`, `motor1-diagnostico/gerador/gerador.js`, `start/testes/teste-api-abuso.mjs`, `start/testes/qa_start.py`, ADR-015, `AGENTS.md`, `ESTADO.md`.
- **Para voltar:** `git revert 9f16c6e` e `npm run publicar:start`.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 80, API com 164 checagens (21 novas do ao vivo);
  - `qa:start` ok, com computador e celular no mesmo onboarding, sem rolagem lateral em 375, 768 e 1440 px;
  - QA do onboarding público ok; `audit.sh`: 24 ✅ e 0 ❌;
  - no ar: rota ao vivo recusa sem sessão (401) e sem o cabeçalho do site (403); `audit-runtime.sh --abuse`: 11 ✅ e 0 ❌.

## PR-033 · 10/12/2026 · Pacote da equipe no fim do robô 3 (ADR-016)
- **Commit:** `36dd381` (junção de `a6f2a88`, `18daf7a` e `fec672a`; complemento `6e30823`) · **Tipo:** novo
- **O que entrou:**
  - roteiros de vídeo num PDF único 16:9 por cenas, com o guia de gravação da Win7 Med no fim;
  - plano do Google Meu Negócio (`gmn.json` validado pelo motor, `05-google-meu-negocio.pdf`);
  - etapa `equipe` (`--simular`, `--reenviar`, `--sem-googlex`): cópia para o Mac Mini e `avisos.json` para a Alice;
  - agente e skill do robô 3 com o rascunho no GoogleX (HostGator) e o envio dos avisos.
- **Arquivos:** `motor2-execucao/motor/entregas-equipe.js`, `roteiros.css`, `documentos.css`, `motor2-execucao/scripts/robo3.mjs`, `juntar_pdf.py`, `comprimir_guia.py`, `motor2-execucao/ativos/guia-gravacao-win7med.pdf`, exemplo `gmn.json`, `docs/equipe-avisos.exemplo.json`, teste do robô 3, agente, skill, ADR-016.
- **Para voltar:** `git revert 6e30823` e `git revert -m 1 36dd381`.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 99, API com 164 checagens;
  - `audit.sh`: 24 ✅ e 0 ❌;
  - cópia por scp ao Mac Mini testada numa pasta de teste (apagada); o conector lê `/private/tmp` e não lê `/Users/Shared`.

## PR-034 · 10/12/2026 · Dados do VoIP para quem cuida do Google Meu Negócio (adendo do ADR-016)
- **Commit:** `899751b` · **Tipo:** novo
- **O que entrou:**
  - aviso `voip` logo depois do PDF do Google Meu Negócio, para a mesma pessoa: e-mail de contato, telefone fixo e WhatsApp, só da ficha; celular não vira fixo, dado a confirmar sai marcado, o que faltar sai "não informado" com alerta na etapa `equipe`;
  - campo "E-mail de contato do cliente" no onboarding, com conferência de formato e rascunho antigo migrado na mesma posição;
  - a etapa `entregas` apaga as sobras da rodada anterior antes de gerar.
- **Arquivos:** `motor2-execucao/motor/entregas-equipe.js`, `motor-execucao.js`, `motor2-execucao/scripts/robo3.mjs`, `teste-robo3.mjs`, `motor1-diagnostico/onboarding/onboarding.js` e `apresentacao.js`, `teste-regressao.mjs`, `qa_onboarding.py`, `start/testes/qa_start.py`, exemplo fictício, agente do robô 3, ADR-016.
- **Para voltar:** `git revert 899751b` e `npm run publicar:start`.
- **Estado verificado neste ponto:**
  - `npm test`: Motor 1 ok, robô 3 com 102, API com 164 checagens;
  - `qa:start` e QA do onboarding público ok; `audit.sh`: 24 ✅ e 0 ❌;
  - start publicado com o campo novo; `audit-runtime.sh --abuse`: 11 ✅ e 0 ❌;
  - teste com o cliente fictício até a cópia real para o Mac Mini (pacote de 8 arquivos, sem sobras).

## PR-035 · 11/12/2026 · Foto da própria pessoa nos avisos (adendo do ADR-016)
- **Commit:** `b27fca7` · **Tipo:** novo
- **O que entrou:** item `foto-<papel>` nos avisos (arquivo sem legenda, só para a própria pessoa, logo antes da primeira mensagem dela); fotos em `.segredos/equipe/`, caminho relativo à configuração; foto que falta para a etapa `equipe`; cópia renomeada para o Mac Mini.
- **Arquivos:** `motor2-execucao/motor/entregas-equipe.js`, `motor2-execucao/scripts/robo3.mjs`, `teste-robo3.mjs`, `docs/equipe-avisos.exemplo.json`, agente do robô 3, ADR-016.
- **Para voltar:** `git revert b27fca7`.
- **Estado verificado neste ponto:** `npm test`: Motor 1 ok, robô 3 com 105, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌; cópia real das fotos para o Mac Mini conferida no cliente fictício e apagada.

## PR-036 · 11/12/2026 · Resumo final dos avisos (adendo do ADR-016)
- **Commit:** `0e3b095` · **Tipo:** novo
- **O que entrou:** itens `resumo-N` no fim do `avisos.json` para `pessoas.resumo`: projeto e o que cada pessoa recebeu, com quem recebeu o mesmo numa linha só; o agente só envia se todos os outros avisos saíram.
- **Arquivos:** `motor2-execucao/motor/entregas-equipe.js`, `teste-robo3.mjs`, agente do robô 3, `docs/equipe-avisos.exemplo.json`, ADR-016.
- **Para voltar:** `git revert 0e3b095`.
- **Estado verificado neste ponto:** `npm test`: Motor 1 ok, robô 3 com 106, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌.

## PR-037 · 11/12/2026 · Conector direto Cérebro → GoogleX (ADR-017)
- **Commit:** `e5190f8` (código, testes e agente) e `03c8939` (ADR-017 e documentos) · **Tipo:** novo
- **O que entrou:** etapa `googlex` do robô 3: plano da campanha padrão montado por código, com URLs relativas e os limites do GoogleX conferidos antes de enviar (o que passa é cortado com aviso); cliente pelo `googlex.json` ou pelo nome (nenhum = `aguardando_cliente`, vários = para e lista); rascunho com o site pendente, referência `cerebro:<slug>:padrao` e Idempotency-Key estável; sem chave, avisa e segue. `publicar --dominio` põe o link do site no rascunho; a etapa `equipe` aceita rascunho pendente e `aguardando_cliente`. Passo 7 do agente pela etapa; MCP como plano B.
- **Arquivos:** `motor2-execucao/scripts/googlex.mjs` (novo), `motor2-execucao/scripts/robo3.mjs`, `motor2-execucao/motor/entregas-equipe.js`, `teste-robo3.mjs` (GoogleX falso local), agente e skill do robô 3, ADR-017, `AGENTS.md`, `INSTALAR.md`, `ESTADO.md`.
- **Para voltar:** `git revert 03c8939 e5190f8`.
- **Estado verificado neste ponto:** `npm test`: Motor 1 ok, robô 3 com 125, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌. GoogleX real não chamado (sem a chave de escopo `rascunho`).

## PR-038 · 14/12/2026 · Equipe fixa e configuração no Mac Mini (ADR-016)
- **Commit:** `d92bf05` · **Tipo:** ajuste
- **O que entrou:** etapa `robo3.mjs conexao` (primeira do comando inicial): confere o SSH do Mac Mini e copia a configuração oficial de `/Users/Shared/cerebro-config/` (equipe fixa, fotos, `credenciais.env`) para `.segredos`, mostrando só nomes da equipe e quais chaves existem; sem conexão, diz o que configurar. A etapa `equipe` busca a configuração no Mac Mini quando falta a local. Agente e skill: a equipe é fixa para todos os clientes, nunca perguntar quem são os responsáveis nem avisar outros contatos.
- **Arquivos:** `motor2-execucao/scripts/robo3.mjs`, `teste-robo3.mjs`, `motor1-diagnostico/onboarding/onboarding.js` (comando inicial), agente e skill do robô 3, ADR-016, `INSTALAR.md`, `ESTADO.md`.
- **Para voltar:** `git revert d92bf05` e publicar o start.
- **Estado verificado neste ponto:** `npm test`: robô 3 com 127, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌. `conexao` provada neste PC (credenciais idênticas) e o caminho sem conexão provado com host inexistente.

## PR-039 · 14/12/2026 · Robô 3 no Mac Mini e repositório na conta da Win7 (ADR-018)
- **Commit:** `a846aff` (raiz deste repositório, `vinyweb/cerebro-win7med`) · **Tipo:** novo
- **O que entrou:** modo Mac Mini do robô 3 (`NO_MAC`): configuração lida direto de `/Users/Shared/cerebro-config/`, `W7_CREDENCIAIS` apontado para lá, pacote da equipe copiado sem SSH, `conexao` que confere configuração e programas; Python por sistema (`python3` fora do Windows); trava por cliente (`.em-uso.json`); comando inicial do start abre a sessão no Mac Mini pelo conector; nenhuma menção à outra empresa (checagem por hash em todos os arquivos versionados); trava do pre-push contra as histórias antigas; agente e Gerador do robô 1 em `vinyweb/diagnostico-win7med`.
- **Arquivos:** `motor2-execucao/scripts/robo3.mjs`, `teste-robo3.mjs`, `motor1-diagnostico/onboarding/onboarding.js`, `motor1-diagnostico/scripts/cliente.mjs`, `teste-regressao.mjs`, `scripts/build.mjs`, `.githooks/pre-push`, `.githooks/raiz-privada`, agente e skill do robô 3, ADR-009 (adendo), ADR-018, `AGENTS.md`, `INSTALAR.md`, `ESTADO.md`, `README.md`, docs.
- **Para voltar:** a versão anterior está na tag `ponto/antes-mac-mini` do pacote de autoria do Viny; o código desta versão roda também fora do Mac Mini (W7_LOCAL=0 e o caminho por SSH).
- **Estado verificado neste ponto:** `npm test`: Motor 1 ok (sem termo proibido), robô 3 com 130, API com 164 checagens; `audit.sh`: 24 ✅ e 0 ❌.

## PR-040 · 14/12/2026 · Toda LP com o assistente de IA, também na criação (ADR-019)
- **Commit:** `3684089` · **Tipo:** novo
- **O que entrou:** o robô 3 liga o assistente de IA do start em toda página (`assistente.json` com o identificador fixo de cada página); `LpEleganteW7.conferir` com `ia: true` reprova página sem a IA; `publicar` recusa página sem ela, registra o contexto em `start-cerebro-dados/assistente/` e libera o domínio em `assistente-origens/`; o start aceita a origem do domínio registrado.
- **Arquivos:** `motor2-execucao/motor/lp-elegante.js`, `motor2-execucao/scripts/robo3.mjs`, `publicar_pagina.py`, `teste-robo3.mjs`, `start/api/lib/assistente.php`, `start/testes/teste-api-abuso.mjs`, ADR-011 (nota), ADR-019, agente e skill do robô 3, `ESTADO.md`.
- **Para voltar:** reverter o commit; as páginas já publicadas com a IA continuam funcionando enquanto existir a marca do domínio no servidor.
- **Estado verificado neste ponto:** robô 3 com 133 checagens; API com 165; auditoria sem ❌.

## PR-041 · 14/12/2026 · Perfil serviços em geral e start revisado antes dos tutoriais (ADR-020)
- **Commit:** `19832e6` · **Tipo:** novo
- **O que entrou:** perfil `servicos` (motivo `pontos`, sem gatilhos, só reserva); onboarding fora da saúde usa a reserva em vez do modelo antigo. Este é o ponto congelado do start para gravar os vídeos tutoriais.
- **Arquivos:** `segmentos.json`, `tema.html`, `lp-elegante.js`, `apresentacao.js`, `teste-robo3.mjs`, ADR-020, `ESTADO.md`.
- **Para voltar:** reverter o commit (o onboarding volta a cair no modelo antigo fora da saúde).
- **Estado verificado neste ponto:** `npm test` (robô 1 ok, robô 3 com 134, API com 165), `audit.sh` sem ❌, `qa_start.py` ok (fluxo completo no navegador em computador, tablet e celular).

## PR-042 · 14/12/2026 · Aba Tutoriais no start
- **Commit:** `7edea12` · **Tipo:** novo
- **O que entrou:** aba Tutoriais (lista com poster, player com legenda); API `GET /api/tutoriais` e `/api/tutoriais/arquivo/<nome>` depois da trava de sessão, com pedaços (Range); vídeos em `start-cerebro-dados/tutoriais` (fora da pasta pública), enviados por `scripts/publicar_tutoriais.py` (FTP, só o que mudou).
- **Para voltar:** reverter o commit; os arquivos no servidor ficam inertes.
- **Estado verificado neste ponto:** API com 166 checagens; `qa_start.py` ok; aba cabe em 375 px.

## PR-043 · 15/12/2026 · Armazém do start no Mac Mini (ADR-021)
- **Commit:** `8803f3e` · **Tipo:** novo
- **O que entrou:** histórico, projetos, cópias cifradas, tutoriais, áudios e logs vão para o SSD do Mac Mini a cada 5 minutos, com SHA-256 conferido; os tutoriais saem de lá por endereço assinado. Contas, sessões e chaves ficam só na hospedagem.
- **Arquivos:** `armazem/`, `start/api/lib/armazem.php`, `cron.php`, `assistente.php`, `index.php`, `build.mjs`, `publicar_start.py`, testes, ADR-021.
- **Para voltar:** apagar `armazem.json` da pasta de dados (volta a usar só a hospedagem, na hora) ou reverter o commit. Os originais continuam na hospedagem.
- **Estado verificado neste ponto:** API com 176 checagens, robô 3 com 135, auditoria sem ❌; 95 arquivos enviados e conferidos; vídeo tocando do Mac em 1 a 2 s.
