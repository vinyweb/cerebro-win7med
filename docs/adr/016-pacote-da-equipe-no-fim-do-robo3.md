# ADR-016: Pacote da equipe no fim do robô 3

> Data: 10/12/2026 · Status: aceito (pedido do Viny em 10/12/2026) · Complementa a ADR-007 · Decisor: Viny (Owner)

## Contexto
O robô 3 terminava na página inteligente publicada na prévia, com um roteiro A4 por página e o CSV do Google Ads Editor. O resto do trabalho dependia de alguém lembrar de avisar cada pessoa da equipe.
- **O que faltava:**
  - os roteiros de vídeo juntos, num formato que o cliente grava cena por cena, com o guia de gravação da Win7 Med;
  - a campanha pronta no GoogleX;
  - a análise e a otimização do Google Meu Negócio para quem cuida do perfil;
  - o aviso para a equipe no WhatsApp.
- **O pedido do Viny (10/12):** quando o robô 3 termina, sai tudo isso de uma vez. A Alice avisa pelo WhatsApp da agência:
  - quem sobe a campanha: a campanha está pronta no GoogleX;
  - quem cuida do Google Meu Negócio: recebe o PDF com pontos de melhoria, otimização e cronograma;
  - duas pessoas da coordenação: o projeto já está dividido entre a equipe e em fase final de conclusão.
  O que é manual e depende de alguém não muda essa última mensagem.

## Decisão
1. **Roteiros num PDF único, em 16:9** (`03-roteiros-de-video.pdf`, motor `entregas-equipe.js`, estilo em `roteiros.css`).
   - **Formato:** páginas de 960x540 pt, no estilo do guia: fundo claro, títulos pretos pesados, petróleo, as quatro cores do 7 e a fonte Outfit.
   - **Marca:** Win7 Med Imagem na saúde, Win7 nos outros segmentos. No topo, a logo e um rótulo à direita; no rodapé, "marca · Roteiros de vídeo · cliente" com a numeração.
   - **Cenas:** os 9 blocos (58 s) viram 4 cenas de gravação de 10 a 20 s, sempre iguais:
     - blocos 1 e 2: Abertura, 13 s;
     - blocos 3 e 4: O problema e a solução, 12 s;
     - blocos 5, 6 e 7: Diferenciais e prova, 19 s;
     - blocos 8 e 9: Chamada final, 14 s.
   - **Conteúdo:** uma capa; depois, por página do plano, uma visão geral (duração, quem grava, onde entra, linha do tempo) e uma página por cena, com a fala inteira, o tempo de cada bloco, o que aparece na tela e uma dica.
   - **Guia anexado:** as 7 páginas do guia de gravação vão no fim (`juntar_pdf.py`, PyMuPDF), nos dois segmentos. O guia fica no repositório comprimido (`motor2-execucao/ativos/guia-gravacao-win7med.pdf`, JPEG de 1600 px, 573 KB; refazer com `comprimir_guia.py`).
   - **O roteiro A4 por página sai das entregas:** o PDF único o substitui. `docRoteiro` continua no motor para quem precisar de uma página só, mas a etapa `entregas` não gera mais o `03-roteiro-video-NN`.
2. **Plano do Google Meu Negócio** (`05-google-meu-negocio.pdf`).
   - **A IA escreve só o texto** em `gmn.json` (esquema `w7-gmn` versão 1, seção 7b do agente): categorias, descrição, serviços, fotos que faltam, 4 publicações com botão, pedido de avaliação e 3 respostas modelo.
   - **O motor valida** (`validarGmn`):
     - os limites do Google;
     - travessão, palavras proibidas e superlativo;
     - preço, link ou telefone no texto;
     - número que não está em dado confirmado, e dado `a_confirmar`;
     - serviço com página que falta na lista;
     - botão que o Google não oferece;
     - pedido de avaliação com vantagem;
     - na saúde, resposta que confirma que a pessoa foi atendida (LGPD e ética médica).
   - **O motor monta o PDF** (`docGmn`), com o que não depende da IA:
     - os 10 critérios do pilar do diagnóstico, com a evidência e a ação de cada um;
     - os achados;
     - as avaliações de 5 estrelas que faltam para 4,5 (conta em código);
     - horário, telefone e WhatsApp da ficha;
     - o site com `utm_source=google&utm_medium=organic&utm_campaign=gmn`;
     - o cronograma em Etapa 1, 2 e 3, nunca semanas nem meses.
3. **Campanha no GoogleX.**
   - **Onde fica cada coisa:** campanha = GoogleX na HostGator (`googlex.win7.ai`, conector MCP do GoogleX); Mac Mini = só a cópia do pacote e os avisos da Alice no WhatsApp. Ninguém sobe campanha pelo Mac Mini.
   - **Rascunho:** o agente monta com `preparar_campanha` e `montar_campanha` (o `cliente_id` vem de `listar_clientes`) e grava `googlex.json` (`cliente_id`, `rascunho_id`, `url` em `https://googlex.win7.ai/`, `lp_provisoria`).
   - **Publicação:** nunca é feita pelo agente; quem sobe a campanha revisa e publica.
   - **Cliente fora do GoogleX:** o agente avisa o Viny e a etapa `equipe` roda com `--sem-googlex`; o CSV do Editor vai no aviso da campanha.
4. **Etapa `equipe`** (`robo3.mjs <pasta> equipe [--simular] [--reenviar] [--sem-googlex]`).
   - **Confere o pacote:**
     - site montado e prévia publicada;
     - os dois PDFs;
     - `googlex.json` válido, ou o CSV com `--sem-googlex`;
     - que os avisos ainda não foram enviados.
   - **Copia por `scp`** (host `macmini`, trocável por `W7_MACMINI_HOST`):
     - `/Users/Shared/cerebro-entregas/<slug>/`: o pacote inteiro e um `LEIA-ME-equipe.txt`, que fica;
     - `/private/tmp/cerebro-avisos/<slug>/`: só o que vai no WhatsApp, porque o conector do Mac Mini lê `/private/tmp` e não lê `/Users/Shared` (conferido em 10/12). O macOS limpa `/private/tmp` com o tempo, por isso os avisos saem logo depois da cópia.
   - **Grava `entregas-win7/avisos.json`** (`w7-avisos`), com cada aviso:
     - o destino (nome e número);
     - o tipo, texto ou arquivo;
     - a mensagem ou a legenda;
     - o caminho no Mac Mini.
     O número de origem é `alice`.
   - **Números:** só em `.segredos/equipe-avisos.json`, fora do git; no repositório fica o modelo fictício `docs/equipe-avisos.exemplo.json`.
   - **`--simular`:** mostra tudo e não copia nem grava nada.
   - **Com `avisos-enviados.json`:** a etapa recusa, salvo com `--reenviar`.
5. **Quem envia é o agente**, pelo conector Mac Mini Win7 (`enviar_whatsapp` e `enviar_arquivo_whatsapp`, origem `alice`), item por item do `avisos.json`. Depois ele grava `avisos-enviados.json` com o retorno de cada item. O robô não envia nada sozinho: a conversa com o conector é do agente, como a publicação do GoogleX.

## Consequências
- **O fim do robô 3 vira um pacote fechado:**
  - a página;
  - os roteiros com o guia;
  - Google Ads (PDF, CSV e o rascunho no GoogleX);
  - o plano do Google Meu Negócio;
  - o aviso para cada pessoa.
  Nada depende de alguém lembrar.
- **Testes:** a regressão do robô 3 confere:
  - o PDF de 960x540 pt com o guia anexado (onde há Python com PyMuPDF e Playwright);
  - as cenas de 10 a 20 s;
  - o `gmn.json` válido e os inválidos;
  - o cronograma sem semana nem mês;
  - os avisos montados;
  - as recusas da etapa `equipe` (sem `googlex.json`, reenvio);
  - que nenhum número real da equipe está no repositório (por hash).
- **O que ficou de fora:**
  - **Texto dos avisos:** é fixo no motor; mudar o texto é mudar o motor e o teste.
  - **Confirmação de leitura no WhatsApp:** a Alice só registra o retorno do envio.
  - **Correção do plano do GMN pela equipe:** não há tela para isso; o caminho é ajustar o `gmn.json` e rodar `entregas` de novo.
  - **Perfil fora do diagnóstico:** se o diagnóstico não tem o pilar do Google Meu Negócio preenchido, os critérios saem como "não verificado" e o PDF pede a conferência no perfil.

## Adendo de 10/12/2026 · dados do VoIP para quem cuida do Google Meu Negócio (pedido do Viny)
- **Nova mensagem:** logo depois do PDF do Google Meu Negócio, a mesma pessoa recebe pela Alice os dados do cliente para já ver a questão do VoIP: e-mail de contato, telefone fixo e WhatsApp (aviso `voip`, tipo texto).
- **De onde vêm:** só da ficha (`fatos.email`, `fatos.telefone`, `fatos.whatsapp`). O e-mail de privacidade entra se o de contato faltar.
  - Telefone com cara de celular (11 dígitos) não vira fixo: sai "não informado", com o número citado entre parênteses.
  - Dado `a_confirmar` sai marcado "(a confirmar)".
  - O que faltar sai "não informado", a mensagem pede para buscar com o cliente e a etapa `equipe` mostra um alerta antes de copiar.
- **Onboarding:** os dados do cliente ganharam o campo "E-mail de contato do cliente" (`email`), logo depois do WhatsApp, com conferência de formato. Rascunho antigo ganha o campo novo na mesma posição.
- **Entregas:** a etapa `entregas` apaga as sobras da rodada anterior (roteiro A4 por página, página que saiu do plano) antes de gerar tudo de novo. No teste de 10/12 o roteiro A4 antigo tinha ido junto no pacote do Mac Mini.

## Adendo de 11/12/2026 · foto da própria pessoa (pedido do Viny)
- Quem tem `foto` na configuração da equipe recebe a própria foto (item `foto-<papel>`, arquivo sem legenda) logo antes da primeira mensagem dela. Ninguém recebe a foto de outra pessoa; a mesma pessoa em dois papéis recebe uma vez.
- As fotos ficam em `.segredos/equipe/` (fora do git, como os números); o caminho na configuração é relativo à pasta dela. Só png, jpg ou webp. Foto que falta para a etapa `equipe` antes de copiar; cada uma vai para o Mac Mini com o nome `foto-<papel>.<ext>`.
- **Resumo para quem acompanha (11/12, pedido do Viny):** lista opcional `pessoas.resumo` na configuração. Cada pessoa dela recebe, por último, "todos foram informados sobre o projeto X" e o que cada um recebeu (quem recebeu o mesmo fica numa linha só). O agente só envia o resumo depois que todos os outros avisos voltaram ok; se algum falhou, o resumo não sai e o Viny é avisado.

- **Equipe fixa e configuração no Mac Mini (14/12, pedido do Viny):** quem recebe os avisos é sempre a mesma equipe, para todos os clientes; o agente nunca pergunta quem são os responsáveis nem avisa outros contatos. A mesma conta do Claude roda o robô em mais de uma máquina, então a configuração oficial (equipe, fotos e `credenciais.env`) fica no Mac Mini, em `/Users/Shared/cerebro-config/` (pasta 700 da conta do Viny). A etapa nova `robo3.mjs conexao`, primeira do comando inicial, confere o SSH e copia tudo para `.segredos`, mostrando só os nomes da equipe e quais chaves existem. Sem a configuração local, a etapa `equipe` também busca a do Mac Mini. Sem conexão, o robô diz o que configurar e não segue para `googlex`, `equipe` nem domínio.
