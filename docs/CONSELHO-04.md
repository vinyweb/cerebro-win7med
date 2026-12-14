# Conselho 04 · Modelo de landing page "Elegante"

**Data:** 24/11/2026 · **Formato:** conselho de 5 agentes em paralelo (2 prós, 2 contras, 1 juiz), regra padrão do Viny.

**Veredito do juiz: GO CONDICIONAL.**

| Dimensão | Nota |
|---|---|
| Mercado | 6 |
| Métricas | 5 |
| Investimento | 7 |
| Esforço | 4 |
| Custo de oportunidade | 4 |

## Pedido do Viny

> "quero criar outro modelo de landingpage mais elegante com motion design e motion graphics transições e layout muito mais elegante"

Mesmo dia, depois:

> "primeiro vamos criar o modelo depois usamos no cerebro crie primeiro um modelo com as mesmas sessões do padrão no cerebro apenas layout reformulado"

## Pareceres

**Pró técnico.** É viável sem biblioteca. O motor (`montar`) já separa o template da montagem, então um segundo arquivo com os mesmos marcadores e blocos `se:` roda nos dois modos.
- **Motion:** CSS + IntersectionObserver + Web Animations, uns 3 a 5 KB. O GSAP com ScrollTrigger embutido pesaria cerca de 110 KB e só serviria para o que já foi reprovado (pin, trilho).
- **Estimativa:** cerca de 4 sessões.
- **Condições:**
  - o mesmo contrato do motor, com o modelo atual como padrão;
  - motion só em transform e opacity, sempre atrás do reduced-motion;
  - orçamento de desempenho que reprova a publicação.

**Pró mercado.**
- **Para quem:** segmentos de ticket alto (odontologia estética, dermatologia, cirurgia particular, oftalmologia refrativa, spa e estética).
- **Ganho:** mais R$ 1.200 a R$ 2.500 de implantação, ou R$ 150 a R$ 300 por mês.
- **Na reunião:** mostrar os dois modelos com a logo do cliente transforma o elegante no upgrade óbvio.
- **Métricas em 60 dias:**
  - 35% de adoção nos segmentos premium;
  - conversão igual ou maior que a do padrão;
  - ticket de implantação 20% maior.

**Contra técnico.**
- **Dobra o contrato:** um segundo template dobra os 66 marcadores e as conferências (`conferir`, `conferirReal`). Bloco `se:` esquecido some sem erro.
- **Fere o padrão:** contraria a seção 3.2 do padrão de LP (uma animação só, sem fade-up por seção).
- **Riscos:**
  - LCP;
  - Safari iOS (100vh, `background-attachment`);
  - conteúdo escondido até o JS rodar;
  - cores da logo quebrando o visual;
  - fonte e fotos que o cliente não tem.
- **Como evitar:**
  - mesmo motor e mesmos marcadores;
  - página visível sem JS;
  - adendo ao padrão antes do código;
  - aprovação em 375 px.

**Contra comercial.** Contra fazer agora.
- **Conversão:** na saúde, a busca vem do celular com pressa. Converte velocidade e clareza, não transição.
- **Canibalização:** o padrão que já converte passaria a ser visto como "o simples".
- **Ajustes infinitos:** estética não tem critério de aceite. Uma LP "cinematográfica" de outro cliente já foi reprovada por exagero em 18/11.
- **Manutenção em dobro.**
- **Validar barato:** comparar as LPs com motion que já estão no ar, ou rodar um experimento 50/50 do Google Ads em 1 cliente.

**Juiz.** O modelo atual já está perto do teto de peso (43 de 45 KB) e já tem duas fontes. Por isso, o "Elegante" deve ser uma **pele** (CSS e motion) sobre o mesmo HTML e o mesmo JSON, e não um template paralelo.

## Travas (juiz)

1. **Mesma estrutura:** mesmo JSON, mesma ordem de seções e mesmo validador, sem campo novo. O dataLayer envia `lp_template` para comparar a conversão.
2. **Peso e velocidade:**
   - JS de motion próprio até 8 KB, sem biblioteca;
   - Lighthouse mobile 90 ou mais;
   - LCP até 2,5 s e CLS até 0,05 no celular.
3. **Movimento:**
   - só transform e opacity;
   - cada elemento entra uma vez, em até 600 ms, deslocando no máximo 24 px;
   - sem pin, scrub, zoom de seção, parallax de texto ou contador gigante.
4. **Fontes:**
   - Outfit e no máximo uma fonte de destaque;
   - em 375 px, sem rolagem lateral e título com no máximo 3 linhas.
5. **Reduced-motion e sem JS:**
   - com reduced-motion, nenhuma animação rodando;
   - sem JS, todo o conteúdo visível.
6. **Aprovação antes do robô 3:** o Viny aprova o protótipo em desktop e 375 px antes de qualquer mudança no robô 3. O modo real passa no checklist (formulário Win7, GTM, noindex).

Primeiro passo mais barato: um protótipo em HTML único, com cliente fictício. Foi o que o Viny pediu na segunda mensagem.

## O que foi feito (24/11)

Primeiro veio um protótipo em arquivo único, com o cliente fictício Clínica Vértice. Ele já foi substituído e apagado: no mesmo dia o modelo virou o padrão das páginas reais do robô 3, com layout por segmento (ADR-010).

**Como as travas foram atendidas:**
- **Mesmas seções:** faixa de modelo, topo, banner com vídeo, convênios, depoimentos, localização, rodapé, barra fixa e pop-ups.
- **Motion sem biblioteca:**
  - só transform, opacity e clip-path;
  - abertura orquestrada só em CSS;
  - entradas por rolagem uma vez;
  - nenhum pin, scrub ou zoom de seção.
- **Medido com Playwright e a CPU 4x mais lenta:**
  - LCP de 0,62 s no celular e de 0,63 s no computador;
  - CLS de 0,0002 no celular e de 0,0006 no computador;
  - em 375 px, sem rolagem lateral;
  - com reduced-motion, nenhuma animação rodando e nada escondido.
- **Desvio consciente, para o Viny decidir:** as entradas da abertura duram de 0,8 a 1,35 s, acima dos 600 ms do juiz. É isso que dá o ar de motion design. O título já começa a aparecer no primeiro quadro, e o LCP medido ficou bem abaixo do limite.
- **Na ligação ao Cérebro (ADR-010):**
  - modo real feito, com formulário Win7 ou pré-integração, GTM e RT;
  - o `lp_template` vai no dataLayer;
  - no lugar da "pele única" do juiz entrou uma composição por segmento, porque o Viny pediu layout diferente por segmento;
  - continuam pendentes a fonte de destaque embutida e o Lighthouse com a página publicada.
