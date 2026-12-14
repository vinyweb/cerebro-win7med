# ADR-013: Assistente das páginas sem chamada de emergência

> Data: 09/12/2026 · Status: aceito · Altera a ADR-011 (item 5) e a ADR-012 (regras fixas) · Decisor: Viny (Owner)

## Contexto
Desde a ADR-011, o campo de pergunta das páginas tratava palavras como "falta de ar", "infarto" ou "socorro" como urgência.
- **Como era:** a página e o servidor respondiam na hora, sem IA, mandando ligar para o SAMU (192) ou ir ao pronto-socorro, com o botão "Ligar 192" no lugar do WhatsApp.
- **O problema:** o Viny observou que quem chega a essas páginas vem de uma pesquisa ativa e direcionada ao segmento (anúncio de Google Ads para o serviço). Mandar essa pessoa ao SAMU, aos bombeiros ou a outro lugar tira o atendimento da clínica e não é o papel da página.

## Decisão
1. **Nenhuma página indica SAMU, bombeiros ou pronto-socorro**, em nenhum segmento, nem no catálogo da página nem na IA.
   - O catálogo perdeu o item de urgência; as palavras de queixa entram no item clínico, que diz que por ali não é possível avaliar e chama para o WhatsApp.
   - A IA ganhou a regra: não mandar ligar para SAMU ou bombeiros, não mandar procurar outro lugar, não citar telefone de emergência. Queixa ou sintoma vira `recusa` e convite para falar com a equipe.
   - `LpEleganteW7.conferir` reprova página com `tel:192`, `tel:193`, "SAMU" ou "bombeiro" no texto (imagens em base64 ficam fora da busca).
2. **Toda resposta leva ao formulário de WhatsApp da Win7, sem exceção.** O botão "Ligar 192" e o cartão de urgência saíram da página.
3. **Fica só a linha de apoio do CVV (188)** para quem escreve ou fala que quer se matar ("suicid", "me matar", "quero morrer", "tirar minha vida", "me machucar").
   - Responde na hora, sem IA, no servidor (`ia_apoio`, tipo `humano`) e na página (item `apoio`).
   - O botão de WhatsApp continua junto.
   - O Viny pode pedir para tirar também essa linha; hoje ela fica por ser uma frase de acolhimento e não um desvio do atendimento.

## Consequências
- Vale para a LP modelo (start), para as páginas reais do robô 3 e para o motor de páginas (skill), que passaram a seguir a mesma regra.
- As páginas já publicadas com o modelo antigo continuam com o 192 até serem republicadas. Páginas de outros clientes no ar fora deste repositório (núcleo de LPs, Lis) não foram mexidas: cada uma só com pedido do Viny.
- A regressão cobre: sem SAMU no catálogo, CVV para quem fala em se matar, conferência reprovando chamada de emergência e a rota do servidor sem o tipo `urgencia`.
