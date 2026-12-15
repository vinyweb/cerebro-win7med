# ADR-021 · Armazém do start no Mac Mini

**Data:** 15/12/2026 · **Status:** aceito (decisão do Viny) · **Muda:** ADR-008 (onde fica o histórico)

## Contexto
O Viny pediu que o motor continue na HostGator e que os arquivos, o histórico e a memória do start fiquem no Mac Mini.
A Consulta Win7 adotou o mesmo modelo no mesmo dia, com conselho de agentes 5 a 0 pela divisão: o que roda fica na
hospedagem, o que ocupa espaço vai para o Mac. Aqui se reaproveita essa decisão.

## Decisão
1. **Serviço** `armazem/armazem.mjs` no Mac Mini (porta 4792, só local), gravando no SSD externo em
   `Midia/start-win7`. Sem o SSD, responde 503 e nunca grava no disco interno.
2. **Endereço** `https://arquivos-start.win7.ai`, por túnel próprio. Não usa nem altera os outros túneis do Mac.
3. **Envio:** o cron da hospedagem roda a cada 5 minutos, manda o que é novo ou mudou e confere o SHA-256.
   Vão: projetos, pastas, histórico diário, contexto das páginas, cópias cifradas, tutoriais, áudios e logs de dias
   anteriores. **Não vão em aberto:** contas, convites, sessões, chaves e configuração.
4. **Nada se apaga pelo armazém:** não há rota de apagar, e sobrescrever guarda a versão anterior em `.versoes/`.
5. **Vídeos:** o start confere a sessão e redireciona para um endereço assinado, com prazo de 6 h. A assinatura só
   abre a pasta `tutoriais/`.
6. **A hospedagem mantém** os projetos em uso e as contas: com o Mac fora do ar, o start e o onboarding seguem.

## Se o Mac cair
O start funciona, o envio espera e vai na rodada seguinte. Os vídeos saem da hospedagem enquanto a cópia existir lá.

## Fora desta entrega
Os originais continuam na hospedagem. Apagar de lá (tutoriais, cópias e histórico antigos) é um passo separado,
depois de alguns dias de envio estável e com o ok do Viny.

## Como operar
- Instalar ou atualizar: `zsh armazem/instalar-no-mac.sh` no Mac Mini.
- Conferir: `https://arquivos-start.win7.ai/saude` e `estado/armazem.json` na pasta de dados (`em_dia_em`).
- Desligar: apagar `armazem.json` da pasta de dados; o start volta a usar só a hospedagem.
