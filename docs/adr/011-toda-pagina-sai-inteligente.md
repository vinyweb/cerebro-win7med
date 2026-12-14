# ADR-011: Toda página do robô 3 sai inteligente (campo de pergunta com texto e microfone)

> Data: 08/12/2026 · Status: aceito · Complementa a ADR-010 · Decisores: Viny (Owner) e Alan

## Contexto
As landing pages inteligentes da Win7 (campo de pergunta no estilo de prompt, com botão de microfone e a resposta dentro da página) existiam só num núcleo à parte, fora deste repositório. Em 08/12/2026 o Viny e o Alan decidiram: **a partir de hoje, toda landing page criada por qualquer motor da Win7, inclusive o Cérebro, sai inteligente.**

## Decisão
1. **Toda página real do modelo elegante leva o campo de pergunta**, montado pelo motor (`lp-elegante.js`, marcador `{{PERGUNTA}}` em `tema.html`). A IA continua sem escrever HTML.
2. **Lugar: dentro do banner**, logo abaixo da chamada e do vídeo. Não é uma seção nova, então a ordem fixa da ADR-010 (banner, depoimentos, logos, localização) não muda e depoimentos seguem como a primeira seção depois do banner.
3. **O que o campo tem:** texto, botão de microfone, botão de perguntar, três sugestões, cartão de resposta dentro da página, "Limpar conversa" e o aviso de resposta automática. Nunca janela de chat flutuante.
4. **De onde vem a resposta:** de um catálogo montado pelo motor só com dado confirmado da página (endereço, cidades atendidas, convênios, telefone, serviço). Nada é gerado por modelo no navegador e nada é inventado. Preço, horário, preparo de exame e cobertura de plano nunca saem em número ou promessa: a equipe confirma pelo WhatsApp. Em saúde, pergunta clínica não recebe orientação.
5. **Toda resposta leva ao formulário de WhatsApp da Win7** (o mesmo pop-up `agendar`, com a dúvida no texto da mensagem). ~~Exceção: urgência em saúde, que mostra SAMU 192 e CVV 188 e não abre formulário.~~ Desde 09/12 (ADR-013) não há exceção: nenhuma página indica SAMU, bombeiros ou pronto-socorro; só quem fala em se matar recebe a linha do CVV (188), com o WhatsApp junto.
6. **Microfone** pelo reconhecimento de voz do navegador, em pt-BR. Onde o navegador não tem o recurso, o botão some e o texto continua funcionando. O áudio não é gravado nem enviado pela página.
7. **Sem dependência externa e sem formulário fora do padrão:** o campo não é um `<form>` (a conferência da página real reprova formulário que não seja o da Win7) e todo o código fica dentro do HTML.
8. **Medição:** eventos `pergunta_ia` (com o tema, nunca o texto da pergunta), `pergunta_voz`, `pergunta_whatsapp` e `pergunta_urgencia` no dataLayer.
9. **O motor confere:** página elegante sem o campo, sem o microfone ou sem o catálogo é reprovada (`LpEleganteW7.conferir`).

> **Atualizado em 14/12/2026 (ADR-019):** toda LP do robô 3 sai também com o assistente de IA do start (texto e voz), e a publicação recusa página sem ele.

## Fora desta decisão
- **IA generativa e voz pelo servidor** (resposta fora do catálogo, persona com nome, painel): continuam no núcleo de páginas inteligentes, que precisa de servidor. *Atualizado em 09/12 pela ADR-012: a LP modelo da reunião já usa o assistente do Gemini pelo servidor do start.* Quando um cliente for para lá, o campo desta página é trocado pelo do núcleo.
- **`entregas --padrao`** (modelo antigo) e a **LP modelo da reunião** (Motor 1, ADR-006) não receberam o campo. Página no ar não deve sair pelo `--padrao` sem que o Viny peça.
- Páginas já publicadas não mudam sozinhas: cada uma é remontada e republicada só com ordem do Viny.

## Consequências
- Mais uma área de toque no banner: conferir em 375 px que o campo e o microfone cabem sem rolagem lateral.
- O catálogo é curto de propósito. Pergunta fora dele cai em "a equipe responde pelo WhatsApp", que é o comportamento desejado.
