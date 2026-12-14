# ADR-019: Toda LP sai com o assistente de IA (texto e voz), no onboarding e na criação

> Data: 14/12/2026 · Status: aceito · Complementa as ADR-011 e ADR-012 · Decisor: Viny (Owner)

## Contexto
Desde a ADR-012 a LP modelo publicada no onboarding usa o assistente de IA do start (Gemini: resposta em texto, áudio da pessoa e resposta falada). A página que o robô 3 cria e publica continuou só com o catálogo fixo da ADR-011: o campo e o microfone apareciam, mas sem a IA. Assim subiram as prévias da Anato e da São Camilo. O Viny decidiu em 14/12/2026: **toda landing page tem o módulo de IA que responde dúvidas com texto e voz, no onboarding e na criação, sem exceção.**

## Decisão
1. **O robô 3 liga a IA em toda página** do modelo elegante. Ela usa o mesmo assistente do start (`https://start.win7.ai/api/assistente`), com o identificador fixo de cada página guardado em `assistente.json` na pasta do cliente. O contexto vem de `contextoAssistente` (modo real: telefone, convênios e RT confirmados entram).
2. **A conferência reprova página sem a IA** (`LpEleganteW7.conferir(html, { ia: true })`). A etapa `publicar` recusa, antes de subir, qualquer página sem o assistente ou sem registro, inclusive as montadas com `--padrao`.
3. **A publicação registra o assistente no servidor do start** (`start-cerebro-dados/assistente/<id>.json`). No domínio do cliente, ela também libera o navegador da página (`assistente-origens/<domínio>.json` e `www.`). A prévia em previa.win7.ai já era liberada.
4. **No start, a origem só é aceita com essa marca.** Domínio sem registro continua recusado.
5. As regras do assistente não mudam (ADR-012/013): só dado da página, sem diagnóstico nem preço, CVV 188 para quem fala em se matar e toda resposta levando ao WhatsApp da Win7.

## Consequências
- Prévia ou site já publicados sem a IA (Anato, São Camilo, ACLIV, Unirad) só ganham a IA quando a pasta do cliente é remontada (`entregas`) e publicada de novo. O endereço da prévia não muda (`previa.json`).
- Fora da saúde, segmento sem perfil elegante continua mostrando, no onboarding, o modelo anterior (sem IA). O robô 3 já não monta sem perfil: a IA cria o perfil do segmento antes, e a página sai com a IA.
- Limites do assistente por página (400 perguntas por dia) valem também para as páginas dos clientes.
