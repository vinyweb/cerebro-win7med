# ADR-012: LP modelo da reunião no modelo elegante, publicada pelo start, com o assistente de IA (texto e áudio)

> Data: 09/12/2026 · Status: aceito · Complementa as ADR-006, ADR-008, ADR-010 e ADR-011 · Decisor: Viny (Owner)

## Contexto
No primeiro teste da equipe com um cliente real de exames de imagem (09/12), a LP modelo "não subiu".
- **O que acontecia:** a Análise do start.win7.ai montava a LP modelo só no navegador, com o template antigo (bases Órbitas, Ondas e Varredura), e nunca publicava. O projeto ficava sem `lp_modelo`.
- **O que faltava:** o layout por segmento das páginas do robô 3 (ADR-010) e o campo inteligente (ADR-011) existiam só no robô 3, e o campo respondia só pelo catálogo da página.

O Viny pediu que a página gerada no fluxo inicial use o layout novo, personalizado pelo segmento e pela identidade, e já venha com o motor de IA do Gemini, respondendo por texto e por áudio.

## Decisão
1. **LP modelo da reunião = modelo elegante em modo modelo.**
   - **Motor:** o mesmo das páginas reais (`lp-elegante.js`, `tema.html`, `segmentos.json`), com `ctx.modo = 'modelo'`.
   - **Segmento:** sai do diagnóstico (`segmentoDoDiagnostico`: nome, segmento informado e serviços em foco), com a composição principal do segmento.
   - **Cores:** da logo do cliente. A logo é aparada da margem branca ou transparente antes de entrar na página. Desde 09/12 (ADR-014), também a identidade lida da logo: banner, letra e grafismo do símbolo.
   - **Travas da ADR-006 continuam iguais:**
     - faixa "Modelo para aprovação" e noindex;
     - formulário com `data-modelo` sem envio, telefone sem link, política com aviso;
     - convênios "Convênio A a J" e depoimentos ilustrativos;
     - nada de GTM, gtag, wa.me ou api.whatsapp.com.
   - **Conferência:** `LpModeloW7.conferir` e `LpEleganteW7.conferir` aprovam o HTML.
   - **Reserva:** segmento sem perfil vai para clínica, na saúde; fora da saúde, fica o modelo anterior.
2. **Publicação automática pelo start (ADR-008).**
   - **Quando:** Gerar ou Salvar no sistema publicam a página. Apresentar publica se o projeto ainda não tem página.
   - **Como:** o navegador monta e envia para `POST /api/projetos/<id>/modelo`. O servidor confere as travas de novo e grava em `modelo.win7.ai/m/<12 letras>/`.
   - **Endereço:** o mesmo em todas as publicações do cliente (reaproveita o do `cliente.mjs`, se houver).
   - **Onde aparece o link:** na Análise, na apresentação (a tela da página mostra o link no ar) e na lista de projetos.
   - **Configuração:** a pasta do site dos modelos vem de `config.json` na pasta de dados, gravado pelo `publicar_start.py`. O caminho nunca vai para o git.
3. **Assistente de IA no servidor do start** (`start/api/lib/assistente.php`, porta enxuta do motor da Lis, LAC).
   - **Rotas abertas:** `/api/assistente/perguntar`, `/ouvir` e `/falar`.
     - **Origem:** CORS só para modelo.win7.ai, previa.win7.ai, start.win7.ai e `config.json → origens`.
     - **Limites:** por visitante, por página no dia e da casa no dia.
   - **Base de cada página:** o contexto gravado na publicação (`assistente/<token>.json`, fora da pasta pública). Leva nome, segmento, cidade, serviços, endereço, convênios e diferenciais confirmados; nunca dado pessoal. No modelo, sem telefone nem convênio real.
   - **Regras fixas:**
     - ~~urgência responde na hora, sem IA (192 e 188);~~ desde 09/12 (ADR-013), sem chamada de emergência: só a linha do CVV (188), sem IA, para quem fala em se matar;
     - nunca diagnóstico, preparo, preço, prazo ou promessa de resultado;
     - fora da base, "a equipe confirma pelo WhatsApp";
     - assistente automático, sem travessão.
   - **Toda resposta leva ao formulário de WhatsApp da página** (o botão é da página, não da IA).
   - **Áudio:**
     - a página grava até 30 s (MediaRecorder);
     - `/ouvir` transcreve e responde em texto;
     - `/falar` devolve a fala (voz Kore), só com a permissão assinada que o `/ouvir` emitiu (vale 3 minutos);
     - o áudio não é gravado em disco nem em log; a fala repetida sai do cache.
   - **Modelos (os da Lis), com reserva em 404, 429, 500 e 503:**
     - texto: `gemini-flash-latest` e `gemini-flash-lite-latest`;
     - ouvir: `gemini-3.1-flash-lite`;
     - falar: `gemini-3.8-flash-tts`.
   - **Chave:** a do Gemini da Lis, copiada de servidor para servidor pelo `publicar_start.py` para `segredos-ia.json` (0600). Nunca impressa, nunca no git.
4. **Na página:** sem a IA (prévia local ou falha do servidor), o campo responde pelo catálogo da ADR-011 e o microfone usa o reconhecimento de voz do navegador. A linha de apoio do CVV nunca espera o servidor (ADR-013).

## Consequências
- O fluxo inicial entrega um link de LP modelo no ar, no layout do segmento, que a equipe abre na reunião e o cliente testa conversando com o assistente.
- **Custo:** chamadas ao Gemini por pergunta (texto em 4 a 9 s; áudio com voz em cerca de 15 s). Os tetos do dia seguram abuso; a fala repetida sai do cache.
- **O que ficou de fora:**
  - **Expiração dos modelos:** a trava 5 da ADR-006 (modelo sai do ar em 30 dias) vale para o `cliente.mjs`; para os publicados pelo start, falta a limpeza no cron.
  - **Páginas reais do robô 3:** ainda usam só o catálogo. Ligar a IA nelas é enviar o contexto da página real e acrescentar a origem do domínio do cliente em `config.json`.
