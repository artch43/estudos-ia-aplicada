---
titulo: Observabilidade
etapa: 07 · Produção
ordem: 1
resumo: Registrar cada etapa de uma chamada de IA (entrada, saída, tokens, latência, erro) para descobrir onde uma resposta ruim nasceu e transformar falhas reais em casos de teste.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Observabilidade é a "caixa-preta de avião" do seu sistema de IA: um registro de tudo o que aconteceu em cada requisição, para você poder investigar depois quando algo der errado.

## Por que isso importa

Imagine um restaurante em que o cliente reclama: "o prato veio ruim". Se ninguém anotou o pedido, quem cozinhou, quais ingredientes foram usados e quanto tempo ficou no fogo, não dá para saber o que consertar. Pode ter sido o ingrediente, a receita ou o cozinheiro.

Num sistema de IA é igual. Um usuário diz: "o assistente respondeu errado ontem". A falha pode estar na **busca** (trouxe o documento errado), no **prompt** (a instrução ficou ambígua), numa **tool** (uma ferramenta devolveu erro e o modelo seguiu em frente) ou no **modelo** em si. Cada causa tem um conserto diferente, e sem registro você só chuta.

Em software comum, "deu 200 OK" quase sempre quer dizer que funcionou. Com LLM, a chamada pode terminar sem erro nenhum e mesmo assim entregar uma resposta ruim. Por isso é preciso guardar o conteúdo (o que entrou e o que saiu), não só o status.

Há um bônus: as respostas ruins reais viram os melhores casos para o seu conjunto de testes (veja [Golden set](../04-evals/01-golden-set.md)). Hamel Husain, em "Your AI Product Needs Evals", trata o registro de traces como pré-requisito para qualquer avaliação e recomenda ler traces até parar de aprender coisas novas [3].

## Como funciona

### Trace, span e generation

Três palavras resolvem quase tudo:

- **Trace**: o registro de uma requisição do começo ao fim. Por exemplo, da pergunta do usuário até a resposta final. É a "ficha" daquele pedido.
- **Span**: uma etapa dentro do trace, com hora de início e fim. "Buscar documentos" é um span; "montar o prompt" é outro.
- **Generation**: no vocabulário do Langfuse, o span que representa uma chamada ao modelo, com o nome do modelo, os tokens e o custo.

O Langfuse descreve o trace como o registro de todas as chamadas, de LLM ou não (busca, embeddings, APIs). Ele também agrupa traces em **sessions** (uma conversa de vários turnos), liga cada trace a um `userId` para você ver custo por usuário, e guarda **scores** (notas vindas de um modelo avaliador, de feedback do usuário ou de revisão manual) [1].

```
trace: "pergunta do usuário"
├── span: reescrever consulta        (12 ms)
├── span: busca híbrida              (180 ms)
├── span: reranking                  (240 ms)
└── generation: claude-sonnet-5-5    (2,1 s, 3 400 tokens in / 310 out)
```

Leia de cima para baixo: é a linha do tempo da requisição. Se o usuário reclamou da resposta, você abre o trace e vê o que a busca trouxe antes de culpar o modelo.

### O que registrar

Em cada etapa: entrada, saída, tempo gasto, versão do prompt, modelo usado, tokens de entrada e de saída, erro (se houve), `user_id` e `session_id`. Guarde também o `request_id` do provedor: a Claude API devolve esse campo no JSON de erro, e ele ajuda se você precisar abrir chamado com o suporte [5].

### OpenTelemetry: um padrão para não ficar preso a uma ferramenta

OpenTelemetry (OTel) é um padrão aberto de telemetria: um "formato de tomada universal" para dados de monitoramento. Você instrumenta o código uma vez e pode enviar os dados para várias ferramentas.

As convenções de GenAI do OTel definem nomes padronizados para chamadas de modelo. Num span de inferência, o nome segue o formato `{gen_ai.operation.name} {gen_ai.request.model}`, o tipo recomendado é `CLIENT`, e `gen_ai.operation.name` e `gen_ai.provider.name` são obrigatórios. Os tokens ficam em `gen_ai.usage.input_tokens` e `gen_ai.usage.output_tokens` (recomendados), e o texto das mensagens (`gen_ai.input.messages`) só é gravado se você pedir (opt-in) [4][6].

Cuidado: em nov/2026 essas convenções ainda estão em estágio "Development" (só `error.type` é estável) e foram movidas para um repositório próprio. Os nomes podem mudar, então fixe a versão da biblioteca que você usa [6]. O Langfuse é construído sobre OTel [1]; o LangSmith integra com SDKs como OpenAI, Anthropic e Vercel AI SDK e oferece feedback, dashboards e alertas [2].

## Na prática

O código abaixo registra duas etapas (busca e resposta) de um mini-RAG. Ao rodar, você verá no painel do Langfuse um trace "responder" com um span filho "buscar-chunks", já ligado ao usuário e à conversa. Ele usa o decorator `@observe` do SDK Python do Langfuse [7] e um span OTel manual com os nomes de atributo GenAI.

```python
import anthropic
from langfuse import get_client, observe, propagate_attributes
from opentelemetry import trace

langfuse = get_client()                  # lê as chaves LANGFUSE_* do ambiente
client = anthropic.Anthropic()
tracer = trace.get_tracer("meu-rag")

@observe(name="buscar-chunks")           # cada chamada vira um span no trace
def buscar(pergunta: str) -> list[str]:
    return ["trecho 1", "trecho 2"]      # troque pela sua busca real

@observe(name="responder")               # span principal da requisição
def responder(pergunta: str) -> str:
    trechos = buscar(pergunta)
    # Span OTel manual, com os nomes de atributo das convenções GenAI
    with tracer.start_as_current_span("chat claude-sonnet-5-5") as span:
        span.set_attribute("gen_ai.operation.name", "chat")
        span.set_attribute("gen_ai.provider.name", "anthropic")
        span.set_attribute("gen_ai.request.model", "claude-sonnet-5-5")
        msg = client.messages.create(
            model="claude-sonnet-5-5",
            max_tokens=512,
            messages=[{"role": "user",
                       "content": f"Contexto: {trechos}\n\nPergunta: {pergunta}"}],
        )
        # anota quantos tokens entraram e saíram nesta chamada
        span.set_attribute("gen_ai.usage.input_tokens", msg.usage.input_tokens)
        span.set_attribute("gen_ai.usage.output_tokens", msg.usage.output_tokens)
    return msg.content[0].text

# tudo dentro deste bloco herda user_id e session_id
with propagate_attributes(user_id="u_123", session_id="conversa_9"):
    print(responder("Como cancelo minha assinatura?"))

langfuse.flush()  # envia o que ficou no buffer; essencial em scripts e serverless
```

Um detalhe: `msg.usage.input_tokens` conta só os tokens depois do último ponto de cache. Se você usa prompt caching, some também `cache_read_input_tokens` e `cache_creation_input_tokens` para ter o total [8].

Com isso rodando, o ritual é: filtrar traces com feedback negativo, abrir um por um, classificar a causa (busca, prompt, tool ou modelo) e copiar os casos reais para o golden set.

## Decisões e trade-offs

| Decisão | Opções | Critério |
|---|---|---|
| Ferramenta | Langfuse, LangSmith, ou um backend OTel genérico | Usa LangChain? LangSmith integra fácil. Quer código aberto e controle? Langfuse. Já tem uma ferramenta de monitoramento? Mande OTel para ela. |
| Gravar conteúdo | Sim, não ou mascarado | O conteúdo é o que permite depurar, mas contém dados pessoais. Mascare antes de gravar (veja [PII](../06-seguranca/04-pii.md)). O OTel deixa o conteúdo desligado por padrão [6]. |
| Amostragem | Gravar tudo ou parte | Comece gravando tudo. Reduza só quando o armazenamento pesar, mantendo sempre os erros e os feedbacks negativos. |
| Payload grande | Capturar ou não | Documentos inteiros inflam o armazenamento; o Langfuse permite desligar a captura de entrada e saída por função [7]. |

Hamel sugere começar pelas ferramentas que você já tem, em vez de comprar algo específico de início [3]. Para um projeto pequeno, uma tabela no Postgres com o JSON de cada etapa já resolve.

## Erros comuns

- Guardar só status HTTP e latência. Você descobre que algo demorou, mas não por quê.
- Esquecer o `flush()` em scripts e funções serverless e perder os últimos traces [7].
- Gravar dados pessoais em texto puro no sistema de observabilidade.
- Não anotar a versão do prompt e do modelo: depois de uma mudança, ninguém sabe qual versão gerou qual resposta.
- Registrar só a chamada ao modelo e ignorar busca e tools, onde a maioria das falhas de RAG acontece.
- Coletar tudo e nunca olhar. Reserve um horário fixo na semana para ler traces.
- Tratar os nomes de atributo do OTel GenAI como definitivos [6].

## Como estudar

1. Leia as seções "Logging Traces" e "Looking at your traces" do texto de Hamel Husain [3].
2. Suba o Langfuse (na nuvem ou local) e instrumente o RAG do seu projeto com `@observe`.
3. Exercício: faça 20 perguntas ao seu sistema, abra o trace de cada uma e anote a causa de cada resposta ruim. Transforme as três piores em casos de teste.

## Conecta com

- [Golden set](../04-evals/01-golden-set.md): traces reais alimentam o conjunto de teste.
- [LLM-as-judge](../04-evals/02-llm-as-judge.md): notas automáticas podem ser anexadas aos traces.
- [PII](../06-seguranca/04-pii.md): mascarar dados antes de gravar.
- [Retries e fallbacks](02-retries-e-fallbacks.md): cada tentativa e cada troca de modelo deve aparecer no trace.

## Fontes

1. Langfuse Docs. Langfuse. https://langfuse.com/docs (roadmap)
2. LangSmith Observability. LangChain. https://docs.langchain.com/langsmith/observability (roadmap)
3. Your AI Product Needs Evals. Hamel Husain. https://hamel.dev/blog/posts/evals/
4. OpenTelemetry GenAI semantic conventions (página de aviso de mudança de local). OpenTelemetry. https://opentelemetry.io/docs/specs/semconv/gen-ai/ (roadmap)
5. Claude API errors. Anthropic. https://platform.claude.com/docs/en/api/errors
6. Semantic conventions for GenAI client inference spans (client-inference.md) e fetch response spans (gen-ai-spans.md). OpenTelemetry. https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/client-inference.md e https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/gen-ai-spans.md (repositório: https://github.com/open-telemetry/semantic-conventions-genai)
7. Langfuse Python SDK: instrumentation. Langfuse. https://langfuse.com/docs/observability/sdk/python/instrumentation
8. Rate limits (seção Cache-aware ITPM). Anthropic. https://platform.claude.com/docs/en/api/rate-limits
