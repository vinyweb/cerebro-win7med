# ADR-020: Perfil "serviços em geral" para o segmento sem layout próprio fora da saúde

> Data: 14/12/2026 · Status: aceito · Complementa as ADR-010, ADR-012 e ADR-019 · Decisor: Viny (Owner); conselho de 5 com 5 votos "fazer com condições"

## Contexto
Com a ADR-019, toda LP sai com o assistente de IA de texto e voz. No onboarding sobrava uma exceção. Um cliente fora da saúde de segmento sem perfil elegante (hoje, gastronomia ainda em rascunho, ou qualquer ramo novo) caía no modelo anterior (`lp-modelo/modelo.html`), que não tem o assistente.

## Decisão
1. Novo perfil `servicos` em `motor2-execucao/elegante/segmentos.json`:
   - neutro, sem palavra de saúde: "Serviços", "Depoimentos de clientes", "Parceiros", "Onde estamos", "Falar com a equipe";
   - fonte Manrope;
   - composição principal painel/palco, a única livre entre os perfis.
2. Desenho próprio no banner: o motivo `pontos`, uma malha de pontos em que alguns acendem, sem símbolo de nenhum ramo.
3. O perfil não tem gatilhos, então nunca é escolhido sozinho: é só a reserva.
4. **No onboarding, o segmento sem perfil vai para a reserva:** `clinica-medica` na saúde e `servicos` fora dela. O modelo anterior deixa de ser usado no onboarding.
5. O robô 3 não muda. Sem perfil do segmento, a IA cria o perfil antes de montar, e a página sai com o assistente (ADR-019).

## Consequências
- Toda página do onboarding publicada pelo start sai com o assistente, em qualquer ramo.
- A checagem de perfis únicos (composição principal e motivo) passa a valer para sete perfis completos.
