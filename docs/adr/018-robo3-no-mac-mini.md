# ADR-018: Robô 3 rodando no Mac Mini, repositório na conta da Win7

> Data: 14/12/2026 · Status: aceito (pedido do Viny; conselho de 5 agentes: 5 votos "fazer com condições") · Complementa as ADR-016 e ADR-017 · Decisor: Viny (Owner)

## Contexto
- O projeto da Clínica São Camilo ficou preso na conversa e na pasta do computador do Cleiton: ninguém mais conseguia continuar, e o agente perguntava a ele quem eram os responsáveis (a configuração da equipe só existia no computador do Viny).
- O Viny e o Cleiton usam a mesma conta do Claude em computadores diferentes; a conta tem o conector Mac Mini Win7 (OAuth, auditoria, código de confirmação para comando destrutivo, publicação e envio, segredos mascarados).
- SSH para o Mac Mini foi descartado pelo Viny (brecha de segurança).
- O sócio da Win7 exige que nada da Win7 cite outra empresa, nem em link.

## Decisões do Viny (14/12/2026)
1. **O robô 3 roda dentro do Mac Mini**, acionado pelo conector da conta. O computador de quem opera só copia os arquivos de texto do cliente e abre a sessão.
2. **O repositório vai para a conta da Win7 no GitHub** (`vinyweb/cerebro-win7med`, público, com um primeiro commit sem história), e o agente e o Gerador do robô 1 para `vinyweb/diagnostico-win7med` (GitHub Pages).
3. **A equipe que recebe os avisos é fixa** para todos os clientes (ADR-016, adendo de 14/12).

## Como funciona
- **Código:** `~/projects/projects/cerebro-win7med` do usuário do conector no Mac Mini (as ferramentas do conector só alcançam `~/projects`). Atualiza com `git pull --ff-only`.
- **Configuração:** `/Users/Shared/cerebro-config/` (equipe, fotos e `credenciais.env`), dono `viny`, pasta 700, com leitura liberada por ACL só ao usuário do conector; fica fora das pastas que o conector lê por ferramenta. No Mac Mini o robô lê direto dela (`NO_MAC`), aponta `W7_CREDENCIAIS` para lá e copia o pacote da equipe sem SSH.
- **Clientes:** `~/projects/projects/cerebro-clientes/<cliente>/`. Arquivo de texto chega com `escrever_arquivo`; binário não passa pelo conector (a logo e os dados vêm no diagnóstico e no Mapa).
- **Sessão:** `abrir_sessao` (projeto `cerebro-win7med`) devolve um link; quem opera continua por ele. `enviar_para_sessao` não conduz o robô (cada mensagem pede código).
- **Trava por cliente:** cada etapa grava `.em-uso.json` na pasta; outra etapa viva na mesma pasta para.
- **Avisos da Alice:** saem da sessão do Mac Mini pelo conector, cada envio com o código de confirmação de uma pessoa.
- **Etapa `conexao`:** no Mac Mini confere a configuração e os programas (Python com PyMuPDF, Pillow, fontTools e Playwright); fora dele continua o caminho por SSH, só para quem já tem.

## Condições do conselho
- Ponto de restauração antes (tag `ponto/antes-mac-mini` no repositório antigo e pacote do git com toda a história, guardado pelo Viny como prova de autoria).
- Nenhuma menção à outra empresa em arquivo versionado: o teste de regressão procura o termo pelo hash.
- São Camilo termina no computador do Cleiton; a migração vale para clientes novos.
- Backup diário dos clientes e da configuração fora do Mac Mini; licença do código e suplente para confirmar envios: decisões do Viny, em aberto.

## Consequências
- Qualquer pessoa da conta continua o cliente de outra, de qualquer computador, sem instalar nada.
- O Mac Mini vira ponto único: se cair, o robô 3 para (o caminho antigo por SSH continua no código).
- A sessão do Mac Mini usa a conta do Claude logada lá, e o conector diz que sessões são abertas a pedido do sócio da Win7: alinhar com ele.
