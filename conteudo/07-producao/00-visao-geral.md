---
titulo: Visão geral da etapa 07 · Produção
etapa: 07 · Produção
ordem: 0
resumo: "O que muda quando seu projeto de IA ganha usuários reais: enxergar o que acontece, sobreviver a falhas, respeitar limites e absorver picos."
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## O que esta etapa cobre

Até aqui, você construiu coisas que funcionam na sua máquina, com você de único usuário. Colocar no ar é outro jogo, parecido com abrir um restaurante depois de só ter cozinhado em casa. Na sua cozinha, se o prato queimou, você percebe na hora, e ninguém mais está esperando. No restaurante, aparecem clientes que pedem tudo ao mesmo tempo, fornecedores que atrasam e pratos que saem errados sem que ninguém na cozinha saiba por quê.

Produção é isso: o mesmo código, mas agora com pessoas de verdade, em horários que você não escolhe, dependendo de um serviço externo (o provedor do modelo) que você não controla. Com usuários reais surgem quatro problemas, e cada tópico desta etapa resolve um:

1. **Respostas ruins sem explicação.** Uma resposta errada pode vir da busca, do prompt, de uma ferramenta ou do próprio modelo. Sem um registro do que aconteceu, é impossível investigar. A solução é a **observabilidade**: registrar cada etapa de cada requisição.
2. **O provedor falha.** O modelo fica lento ou fora do ar por alguns minutos. A solução são **retries** (tentar de novo o que é passageiro) e **fallbacks** (o plano B, como trocar de modelo).
3. **Os limites estouram.** Todo provedor limita quanto você pode usar por minuto, e um usuário pode esgotar a cota de todos. A solução é entender os **rate limits**, controlar o consumo por usuário e saber reagir ao erro 429 ("muitas requisições").
4. **Picos de tráfego.** Trabalho pesado, como indexar um PDF grande, não pode rodar dentro da requisição. A solução é uma **fila** que absorve o pico e processa no ritmo que os limites permitem.

Repare numa coisa: nenhum desses quatro problemas existe quando só você usa o sistema. Eles só aparecem com volume, e por isso ficam escondidos até o dia do lançamento. Esta etapa é sobre se antecipar a eles.

### Como as peças se encaixam

![Fluxo da etapa de produção em seis blocos. Ana e Bruno chegam na API; passam pelo limite por usuário, um balde de fichas em que o excesso do Bruno recebe 429 do seu sistema; seguem para a chamada ao modelo principal com retries, que usa um modelo reserva como fallback se falhar. O trabalho pesado, como indexar o doc 42, sai por uma fila, é retirado por um consumidor e, se falhar demais, vai para a dead letter queue. Uma faixa de observabilidade, com trace de spans e tokens, atravessa tudo de ponta a ponta.](./img/producao-mapa-da-etapa.png)

Pense no fluxo de uma pergunta, da esquerda para a direita:

- A requisição chega na sua API. O **limite por usuário** (tópico de rate limits) confere se aquele usuário ainda tem fichas; se não tem, recebe 429 do seu sistema e o provedor nem fica sabendo.
- Passando disso, a chamada ao modelo usa **retries e fallbacks**: se o provedor devolver um erro passageiro, tenta de novo com espera crescente; se insistir não adiantar, cai no modelo reserva.
- O que é pesado ou pode esperar não faz parte desse caminho: vai para a **fila**, e um consumidor processa depois, respeitando os limites do provedor.
- Por cima de tudo, a **observabilidade** registra o que cada etapa recebeu e devolveu, quanto demorou e quantos tokens gastou. É ela que mostra o efeito de todas as outras peças: cada retry, cada 429 e cada mensagem na fila aparecem no trace.

## Ordem sugerida de estudo

Comece por observabilidade, porque ela é a "lanterna": com ela ligada, você enxerga o efeito de tudo o que vem depois (cada retry, cada 429, cada mensagem na fila). Depois estude retries e fallbacks, que lidam com falhas do provedor. Em seguida, rate limits, que explicam por que o 429 acontece e como evitá-lo. Termine com filas, que juntam tudo: absorvem picos, respeitam limites e repetem tarefas com paciência.

Se você já está com um projeto no ar e sofrendo de um problema específico, pode pular direto ao tópico correspondente: cada um funciona sozinho. A ordem acima é a que constrói o raciocínio do jeito mais natural.

## Tópicos

1. [Observabilidade](01-observabilidade.md): registrar cada etapa de uma requisição para achar a causa de uma resposta ruim.
2. [Retries e fallbacks](02-retries-e-fallbacks.md): repetir o que é passageiro e trocar de modelo quando insistir não adianta.
3. [Rate limits](03-rate-limits.md): entender os limites do provedor e dividir a cota entre usuários.
4. [Filas e picos](04-filas-e-picos.md): tirar o trabalho pesado da requisição e processar no ritmo certo.

Pré-requisitos úteis: [Tokens](../01-fundamentos/01-tokens.md) (a unidade que os limites e o custo medem), [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md) (reduz o consumo de entrada contra os limites) e [Golden set](../04-evals/01-golden-set.md) (onde as piores respostas dos traces vão parar).

## Projeto prático: colocar o RAG em produção

### Objetivo

Publicar o RAG que você construiu nas etapas anteriores de modo que ele aguente usuários reais: com registro de cada etapa, limite de uso por usuário, modelo reserva para quando o principal falhar e uma fila para indexar conteúdo novo sem travar as requisições.

### Passos sugeridos

1. **Publique o projeto.** Escolha onde ele roda (por exemplo, Cloudflare Workers ou outro serviço que você já use) e coloque as chaves como variáveis de ambiente, nunca no código. *Armadilha:* commitar a chave sem querer. Confira o `.gitignore` antes do primeiro push.
2. **Instrumente com tracing.** Crie um trace por pergunta, com um span para cada etapa: reescrita da consulta, busca, reranking e chamada ao modelo. Guarde entrada, saída, tempo, modelo, tokens, `user_id` e erros. Use Langfuse, LangSmith ou OpenTelemetry. Mascare dados pessoais antes de gravar. *Armadilha:* gravar o texto completo das perguntas, com CPF ou e-mail, num serviço externo (veja [PII](../06-seguranca/04-pii.md)).
3. **Crie o limite por usuário.** Implemente um balde de fichas por usuário e responda 429 com `Retry-After` quando passar do limite. Leia os headers `anthropic-ratelimit-*` e registre-os. *Armadilha:* guardar o balde só na memória de uma instância; com duas instâncias, o limite efetivo dobra. Use um armazenamento compartilhado.
4. **Trate falhas do provedor.** Defina timeout, retries com espera crescente (deixe o SDK cuidar disso) e um modelo reserva para erros 5xx, 529 e 429 persistente. Registre no trace qual modelo respondeu e quantas tentativas foram feitas. *Armadilha:* repetir o 429 do teto mensal de gasto, que não se resolve com tentativa.
5. **Mova a indexação para uma fila.** Uma rota recebe o documento novo, enfileira e responde 202. Um consumidor divide, gera embeddings e grava no índice, de forma idempotente. Configure retries com atraso e uma dead letter queue. *Armadilha:* consumidor não idempotente; uma reentrega duplica os chunks no índice.
6. **Teste sob pressão.** Simule 50 usuários simultâneos, um deles abusivo, e envie 100 documentos de uma vez. Force falhas do provedor. Observe os traces. *Armadilha:* testar só o caminho feliz. O objetivo aqui é quebrar de propósito.
7. **Feche o ciclo.** Pegue as três piores respostas dos traces e acrescente ao seu golden set. *Armadilha:* olhar os traces só quando algo pega fogo; reserve um horário fixo para revisá-los.

### Critérios de pronto

- Dá para abrir o trace de qualquer pergunta e ver o que cada etapa recebeu e devolveu, com tokens e tempo.
- Um usuário que dispara dezenas de requisições seguidas recebe 429 do seu sistema, sem afetar os demais.
- Com o modelo principal forçado a falhar, o sistema responde pelo modelo reserva e o trace mostra isso.
- Um erro 429 do provedor é tratado sem derrubar a requisição, respeitando `retry-after`; o teto de gasto não é repetido em loop.
- Indexar 100 documentos de uma vez não aumenta o tempo de resposta das perguntas; documentos que falham vão para a DLQ.
- Reprocessar a mesma mensagem da fila não duplica dados.
- Pelo menos três casos reais vindos dos traces entraram no golden set.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da página do YouTube. As descrições se baseiam apenas em título, canal e duração.

- **"Trazendo Apps de LLM para a Produção"**, canal IA News, cerca de 6 minutos, em português. Fala de levar aplicações com LLM para produção. Boa abertura em português para a etapa. https://www.youtube.com/watch?v=6xhoEpAc-qA
- **"Large Language Model Operations (LLMOps) Explained"**, canal IBM Technology, cerca de 7 minutos, em inglês. Explica o que são as operações de modelos de linguagem (LLMOps). Dá o panorama do vocabulário da área. https://www.youtube.com/watch?v=cvPEiPt7HXo
- **"OpenRouter Webinar | Building AI That Doesn't Break: Fallbacks, Rate Limits & Reliability"**, canal OpenRouter, cerca de 57 minutos, em inglês. Webinar sobre fallbacks, rate limits e confiabilidade em aplicações de IA. Mais longo; serve para quem quer ver o tema de ponta a ponta. https://www.youtube.com/watch?v=Zv6RA-oJIo8
