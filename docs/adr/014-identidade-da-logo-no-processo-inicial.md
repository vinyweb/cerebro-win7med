# ADR-014: Identidade visual da logo no processo inicial

> Data: 09/12/2026 · Status: aceito · Complementa as ADR-010 e ADR-012 · Decisor: Viny (Owner)

## Contexto
A LP modelo da reunião (ADR-012) saía com o layout do segmento e só as cores da logo, medidas nos pixels.
- **O que acontecia:** no cliente de exames de imagem do teste, a marca é verde e petróleo sobre branco, com nome em itálico forte e um símbolo de lâminas inclinadas. A página saiu com banner escuro, letra serifada e o desenho de mapa do segmento: as cores lembravam a marca, o resto não.
- **O pedido:** o Viny pediu para refazer a página com a identidade visual da logo e para isso virar regra do processo inicial da Win7, para todos os clientes seguintes.

## Decisão
1. **O motor elegante lê a identidade numa lista fechada** (`lp-elegante.js`, `identidadeValida`). Valor fora da lista é ignorado e nada da leitura vira HTML.
   - **Banner:** `banner` claro ou escuro. Manda no fundo do banner, acima do perfil do segmento.
   - **Letra:** `fonte`, seis estilos, cada um com o seu par de fontes. Os estilos são `serifada`, `geometrica`, `italica-forte`, `arredondada`, `condensada` e `elegante-fina`.
   - **Grafismo:** `grafismo` tirado do símbolo, entra no banner no lugar do motion graphic do segmento, nas cores da marca e com movimento suave que respeita o "reduzir movimento".
     - `laminas`: faixas inclinadas de cantos redondos;
     - `arcos`: círculos e arcos concêntricos.
   - **Cores:** `cores.marca`, `marca_escura`, `destaque` e `destaque_vivo`, sempre `#rrggbb`.
     - Cor neutra (logo preta, branca ou cinza) fica de fora: a paleta do segmento decide.
     - Cor vetada pelo cliente também fica de fora.
     - Título e cidade do banner ganham contraste mínimo (4,5:1 e 3:1) sobre o fundo.
   - O segmento continua decidindo a composição (layout), as fotos e o movimento quando não há grafismo.
2. **No start, a leitura é automática** (`POST /api/projetos/<id>/identidade`, `start/api/lib/identidade.php`).
   - O Gerador manda a logo aparada em PNG de até 640 px, com as cores medidas nos pixels como dica.
   - O servidor mostra a logo ao Gemini com o esquema fechado e limpa a resposta pela mesma lista do motor.
   - A leitura fica no projeto com o hash da logo: a mesma logo não vai ao Gemini de novo.
   - **Defesas:** só a pessoa logada da equipe chama; 20 leituras por hora por pessoa; só PNG, JPEG ou WEBP de verdade; até cerca de 1,1 MB.
   - **Reserva:** sem a chave ou com o Gemini fora, a rota responde 503 e a página sai só com as cores tiradas da logo, como antes.
3. **No robô 3**, o `identidade.json` da pasta do cliente ganhou os mesmos campos (`banner`, `fonte`, `grafismo`, `cores.marca`, `cores.marca_escura`). O agente pode copiar a leitura guardada no projeto do start e conferir na logo.

## Consequências
- **Leitura real conferida em quatro logos** (tempo de 6 a 9 s):
  - verde com lâminas e nome itálico: banner claro, `italica-forte` e `laminas`;
  - estetoscópio verde e laranja: `arredondada` e `arcos`;
  - logo só em preto: cores neutras descartadas pelo motor;
  - losango azul e mostarda: `geometrica`, sem grafismo.
- **Primeira versão da instrução:** confundiu nome itálico de cantos redondos com `arredondada`. A instrução agora diz que letra inclinada manda.
- **O que ficou de fora:**
  - **Grafismos:** só dois (lâminas e arcos). Símbolo de outra forma fica com o motion graphic do segmento; grafismo novo entra no motor, nas duas listas (motor e servidor) e no agente, com teste.
  - **Correção manual da leitura:** não há tela para isso no start; o caminho hoje é republicar pelo robô 3 com o `identidade.json`.
