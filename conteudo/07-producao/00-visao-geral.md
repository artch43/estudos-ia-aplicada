---
titulo: Visão geral da etapa 07 · Produção
etapa: 07 · Produção
ordem: 0
resumo: "O que muda quando seu projeto de IA ganha usuários reais: enxergar o que acontece, sobreviver a falhas, respeitar limites e absorver picos."
---

## O que esta etapa cobre

Até aqui, você construiu coisas que funcionam na sua máquina, com você de único usuário. Colocar no ar é outro jogo, parecido com abrir um restaurante depois de só ter cozinhado em casa: aparecem clientes que pedem tudo ao mesmo tempo, fornecedores que atrasam e pratos que saem errados sem ninguém saber por quê.

Com usuários reais surgem quatro problemas, e cada tópico desta etapa resolve um:

1. **Respostas ruins sem explicação.** Sem um registro do que aconteceu, é impossível investigar. A solução é a observabilidade.
2. **O provedor falha.** O modelo fica lento ou fora do ar. A solução são retries (tentar de novo) e fallbacks (plano B).
3. **Os limites estouram.** Todo provedor limita quanto você pode usar por minuto, e um usuário pode esgotar a cota de todos. A solução é controlar o consumo e saber reagir ao erro 429.
4. **Picos de tráfego.** Trabalho pesado não pode rodar dentro da requisição. A solução é uma fila que absorve o pico.

## Ordem sugerida de estudo

Comece por observabilidade, porque ela é a "lanterna": com ela ligada, você enxerga o efeito de tudo o que vem depois (cada retry, cada 429, cada mensagem na fila). Depois estude retries e fallbacks, que lidam com falhas do provedor. Em seguida, rate limits, que explicam por que o 429 acontece e como evitá-lo. Termine com filas, que juntam tudo: absorvem picos, respeitam limites e repetem tarefas com paciência.

## Tópicos

1. [Observabilidade](01-observabilidade.md): registrar cada etapa de uma requisição para achar a causa de uma resposta ruim.
2. [Retries e fallbacks](02-retries-e-fallbacks.md): repetir o que é passageiro e trocar de modelo quando insistir não adianta.
3. [Rate limits](03-rate-limits.md): entender os limites do provedor e dividir a cota entre usuários.
4. [Filas e picos](04-filas-e-picos.md): tirar o trabalho pesado da requisição e processar no ritmo certo.

Pré-requisitos úteis: [Tokens](../01-fundamentos/01-tokens.md), [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md) e [Golden set](../04-evals/01-golden-set.md).

## Projeto prático: colocar o RAG em produção

### Objetivo

Publicar o RAG que você construiu nas etapas anteriores de modo que ele aguente usuários reais: com registro de cada etapa, limite de uso por usuário, modelo reserva para quando o principal falhar e uma fila para indexar conteúdo novo sem travar as requisições.

### Passos sugeridos

1. **Publique o projeto.** Escolha onde ele roda (por exemplo, Cloudflare Workers ou outro serviço que você já use) e coloque as chaves como variáveis de ambiente, nunca no código.
2. **Instrumente com tracing.** Crie um trace por pergunta, com um span para cada etapa: reescrita da consulta, busca, reranking e chamada ao modelo. Guarde entrada, saída, tempo, modelo, tokens, `user_id` e erros. Use Langfuse, LangSmith ou OpenTelemetry. Mascare dados pessoais antes de gravar.
3. **Crie o limite por usuário.** Implemente um balde de fichas por usuário e responda 429 com `Retry-After` quando passar do limite. Leia os headers `anthropic-ratelimit-*` e registre-os.
4. **Trate falhas do provedor.** Defina timeout, retries com espera crescente (deixe o SDK cuidar disso) e um modelo reserva para erros 5xx, 529 e 429 persistente. Registre no trace qual modelo respondeu e quantas tentativas foram feitas.
5. **Mova a indexação para uma fila.** Uma rota recebe o documento novo, enfileira e responde 202. Um consumidor divide, gera embeddings e grava no índice, de forma idempotente. Configure retries com atraso e uma dead letter queue.
6. **Teste sob pressão.** Simule 50 usuários simultâneos, um deles abusivo, e envie 100 documentos de uma vez. Force falhas do provedor. Observe os traces.
7. **Feche o ciclo.** Pegue as três piores respostas dos traces e acrescente ao seu golden set.

### Critérios de pronto

- Dá para abrir o trace de qualquer pergunta e ver o que cada etapa recebeu e devolveu, com tokens e tempo.
- Um usuário que dispara dezenas de requisições seguidas recebe 429 do seu sistema, sem afetar os demais.
- Com o modelo principal forçado a falhar, o sistema responde pelo modelo reserva e o trace mostra isso.
- Um erro 429 do provedor é tratado sem derrubar a requisição, respeitando `retry-after`; o teto de gasto não é repetido em loop.
- Indexar 100 documentos de uma vez não aumenta o tempo de resposta das perguntas; documentos que falham vão para a DLQ.
- Reprocessar a mesma mensagem da fila não duplica dados.
- Pelo menos três casos reais vindos dos traces entraram no golden set.
