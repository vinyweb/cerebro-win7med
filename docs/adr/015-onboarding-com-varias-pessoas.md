# ADR-015: Onboarding com várias pessoas ao mesmo tempo

> Data: 10/12/2026 · Status: aceito · Revoga, só no start.win7.ai, a regra "uma pessoa preenche por vez" do ADR-008 · Decisor: Viny (Owner)

## Contexto
- **Como era:** no start.win7.ai, cada gravação do onboarding mandava as respostas inteiras e o servidor trocava tudo.
  - Se duas pessoas preenchessem o mesmo projeto ao mesmo tempo, a última gravação apagava em silêncio o que a outra tinha feito.
  - A regra era "uma pessoa preenche por vez; as demais acompanham pela tela compartilhada".
- **O pedido:** o Viny pediu, em 10/12, que mais de uma pessoa possa preencher o onboarding ao mesmo tempo.
  - O que uma faz, a outra vê.
  - A tela avisa que outra pessoa está preenchendo a parte, para ninguém mexer nela.

## Decisão
1. **Cada pergunta é uma parte com trava.** A lista de partes é a mesma no servidor (`AOVIVO_PARTES` em `start/api/lib/aovivo.php`) e na tela (`CHAVES_DA_PARTE` em `apresentacao.js`):
   - verba, página, serviços, regiões, diferenciais e convênios;
   - depoimentos, vídeo, confirmações e fim.
   - Quem toca num campo pede a trava da parte daquele slide.
   - Enquanto a pessoa segura a trava, a parte fica só para ver nas outras telas, com o aviso "Fulano está preenchendo esta parte agora".
   - A trava solta de três jeitos:
     - quando a pessoa troca de slide, depois que o que faltava chegou ao sistema;
     - depois de 12 segundos sem mexer;
     - quando ela sai.
2. **Sinal a cada 2 segundos** (`POST /api/projetos/<id>/aovivo`). Não é websocket, porque a HostGator não segura conexão aberta.
   - **A tela manda:** a aba, o slide, as partes que quer segurar e a versão das respostas que tem.
   - **O servidor devolve:**
     - quem está no onboarding;
     - as travas de cada parte;
     - as partes que a aba ganhou e as que foram negadas;
     - as respostas novas, só quando a versão mudou.
   - O estado ao vivo fica num arquivo pequeno por projeto (`estado/aovivo/<id>.json`). Aba sem sinal por 20 segundos sai sozinha, e o arquivo some quando todos saem.
   - O projeto inteiro só é lido na primeira aba e quando as respostas mudaram.
3. **Gravação por partes.** O `PUT /api/projetos/<id>/onboarding` aceita `aba` e `partes`: só as chaves que mudaram naquela tela.
   - **Juntar:** o servidor junta com as respostas que já estão lá e recusa a parte que outra pessoa segura (`recusadas`). Na tela fica a resposta dela.
   - **Versão:** cada gravação sobe a versão do onboarding (`onboarding.versao`). É ela que avisa as outras telas.
   - **Trocar tudo:** gravação sem `partes` (Apagar respostas, importar rascunho ou uma tela antiga) troca as respostas inteiras. Com outra pessoa no onboarding, é recusada com 409 `ACOMPANHADO`, e nada se perde.
   - As versões anteriores do onboarding continuam guardadas como antes (ADR-008).
4. **Respostas chegando na tela.** A tela junta o que chegou do sistema sem passar por cima:
   - do que ela mudou e ainda não gravou;
   - da parte que ela segura.
   - O que chega passa pelo mesmo `migrar` da abertura.
   - Se a pessoa está digitando no slide, a tela espera ela sair do campo para redesenhar.
   - O passo em que cada pessoa está (`_passo`) é dela e não vai para as outras.
5. **Quem está junto aparece no topo da apresentação.** Cada pessoa aparece uma vez, com as iniciais e o primeiro nome, e diz em que parte está vendo ou preenchendo.
   - **Tela estreita:** em tablet e celular, as pessoas descem para uma linha própria e os botões não saem da tela.
   - **Roteiro:** a lateral do roteiro marca a parte que outra pessoa preenche.
6. **Cópia do aparelho.** A cópia local guarda as chaves que ainda não chegaram ao sistema (`pendentes`). Ao reabrir, só elas voltam por cima do sistema, nunca as respostas inteiras de outra hora.

## Defesas (teste-api-abuso.mjs)
- **Acesso:** só pessoa logada da equipe, com o cabeçalho do site; aba fora do formato é recusada (400).
- **Aba:** a aba é de quem a abriu, e outra pessoa não usa a aba dela (403).
- **Volume:**
  - até 24 abas por projeto;
  - 90 sinais por minuto por aba (429), contados no próprio arquivo ao vivo, sem o limitador geral, que é pesado para um sinal a cada 2 segundos.
- **Partes:** parte inventada é ignorada; nome de chave fora do formato não entra; no máximo 60 chaves por gravação.
- **Saída:** "Sair" solta a aba na hora, e aba que fechou sem avisar sai sozinha em 20 segundos.

## Consequências
- Duas ou mais pessoas preenchem o mesmo onboarding sem uma apagar a outra. O QA (`npm run qa:start`) faz isso com o computador e o celular ao mesmo tempo.
- Carga: cada tela aberta manda um sinal a cada 2 segundos (10 segundos com a aba escondida). O sinal lê só o arquivo pequeno e responde sem as respostas quando nada mudou.
- O Gerador público e o arquivo do cliente não mudam: sem o sistema, a apresentação continua sem enviar nada.
- Mudou parte, rota ou limite: o `teste-api-abuso.mjs` e as duas listas de partes (servidor e tela) mudam no mesmo commit.
