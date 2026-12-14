# ADR-010: Página real do robô 3 no modelo elegante, com layout por segmento

> Data: 24/11/2026 · Status: aceito · Substitui, nas páginas reais do robô 3, o template da LP modelo (ADR-007, item "mesmo template em modo real") · Decisor: Viny (Owner) · Conselho: `docs/CONSELHO-04.md` (GO CONDICIONAL)

## Contexto
O Viny pediu um modelo de landing page mais elegante, com motion design, transições e um layout novo. Primeiro veio o protótipo, com as mesmas seções do padrão. Depois, testado num cliente real do segmento automotivo, ele aprovou o resultado e definiu três regras.

**Regras do Viny (24/11/2026):**
1. O construtor considera o segmento e a identidade visual do cliente: fundo com fotos em paralaxe, cores e acabamento da logo, elementos do segmento.
2. Isso vale para todos os segmentos. O robô "tem que ser capaz desse nível de criação e criatividade" e "sempre pensar em layouts diferentes de acordo com o segmento, não seguir a mesma coisa".
3. Depoimentos são prioridade e vêm logo depois do banner. Seção que fuja do padrão só entra se ele pedir.

Ele também pediu para manter a leitura do onboarding e de todos os documentos do cliente na construção da página. Depois mandou substituir no robô 3 e subir.

## Decisão
1. **Motor próprio para o modelo elegante.** O motor é `motor2-execucao/motor/lp-elegante.js` e o modelo é `motor2-execucao/elegante/tema.html`.
   - Ele usa os mesmos dados da página real (`ExecucaoW7.dadosPagina`): formulário Win7 ou pré-integração, GTM ou gtag, RT, vídeo, depoimentos, convênios e cidades atendidas.
   - A IA continua sem escrever HTML.
   - `robo3.mjs entregas` monta com ele por padrão. `--padrao` volta ao modelo antigo.
   - A LP modelo da reunião (Motor 1) não muda.
2. **Segmento é dado** (como no ADR-005). Os perfis ficam em `motor2-execucao/elegante/segmentos.json`: automotivo, saude-imagem, laboratorio, odontologia, estetica e clinica-medica.
   - **O que cada perfil define:**
     - gatilhos;
     - tom e fundo do banner;
     - fontes;
     - motion graphic (`rastro`, `mapa`, `moleculas`, `brilho`, `seda` ou `pulso`);
     - temas de foto;
     - a **composição**.
   - **As peças da composição:**
     - banner `dividido`, `editorial` ou `painel`;
     - depoimentos `escada`, `palco` ou `leque`;
     - logos `fios`, `cartoes` ou `faixa`;
     - localização `foto` ou `mapa`.
   - **Composição única por segmento:** a primeira opção de cada lista é a composição principal do segmento, e ela é única entre os segmentos (o teste reprova repetição). O cliente seguinte do mesmo segmento recebe uma alternativa. O rodízio fica em `clientes/_lp-elegante/ultimas.json`, fora do git.
   - **Estável por cliente:** a escolha fica gravada em `composicao.json` na pasta do cliente.
   - `plano.segmento` e `plano.composicao` permitem forçar.
   - Segmento sem perfil, ou em rascunho, faz o motor parar: a IA cria o perfil e mostra ao Viny.
3. **Etapa criativa da IA, com dados** (seção 5b do agente). Ela escreve três arquivos:
   - `identidade.json`: a leitura da logo (fundo, acabamento, brilhos, cores, logo para fundo escuro).
   - `imagens-banco/creditos.json`: as fotos do segmento num banco de licença livre, cada uma com fonte e papel.
   - `logos-marcas/marcas.json`: as marcas atendidas, cada uma com prova de que atua na cidade e a fonte da logo. A IA abre cada arquivo antes de usar.
   - `preparar_elegante.py` prepara as mídias. Foto sem fonte e marca sem prova ficam de fora.
4. **Ordem fixa conferida por máquina** (`LpEleganteW7.conferir`, além da `conferirReal`):
   - banner, depoimentos (logo depois do banner, mesmo "Em produção"), logos e localização;
   - `servicos` e `faixa` só com `plano.paginas[].extras`.
5. **Movimento com limite.** Só transform, opacity e clip-path, com entradas uma vez por rolagem e paralaxe pela própria rolagem (CSS; fallback em JS). Com "reduzir movimento", nada anima e nada fica escondido. Sem pin, zoom de seção nem contador.

## Alternativas rejeitadas
- **Pele única de CSS sobre o template antigo** (o juiz do CONSELHO-04): não dá layouts diferentes por segmento, que foi o pedido do Viny.
- **Seções criativas por segmento** ("O que fazemos", faixas): o Viny vetou na primeira versão automotiva. Ficam prontas no motor, mas só entram com pedido.
- **Mesma composição com cor e fonte diferentes:** o primeiro teste repetiu o layout em dois segmentos, e o Viny quer layout diferente. Por isso a composição principal agora é única por segmento.

## Consequências
- **Mais fácil:**
  - cada cliente recebe uma página com a cara do segmento e da marca, sem desenho à mão;
  - o registro 🧠 do robô mostra cada decisão: segmento, composição, identidade, fotos, logos e o que ficou fora.
- **Mais difícil e aceito:**
  - dois modelos convivem (o antigo, com `--padrao`, e a LP modelo da reunião);
  - a página da reunião não é igual à real enquanto a LP modelo não migrar (pendente, decisão do Viny);
  - a etapa criativa depende da IA buscar e abrir fotos e logos;
  - segmento novo exige perfil novo.
- **Pendente:**
  - perfis de gastronomia e outros (rascunho);
  - levar o modelo elegante para a LP modelo da reunião, se o Viny quiser;
  - fonte de destaque embutida no lugar do Google Fonts;
  - Lighthouse em página publicada.
