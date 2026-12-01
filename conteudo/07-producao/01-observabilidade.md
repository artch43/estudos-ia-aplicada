---
titulo: Observabilidade
etapa: 07 · Produção
ordem: 1
resumo: Registrar cada etapa de uma chamada de IA (entrada, saída, tokens, latência, erro) para descobrir onde uma resposta ruim nasceu e transformar falhas reais em casos de teste.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/07-producao/observabilidade.mp4
---

## Em um parágrafo

Observabilidade é a "caixa-preta de avião" do seu sistema de IA: <mark>um registro de tudo o que aconteceu em cada requisição, para você poder investigar depois</mark>, com calma, quando algo der errado.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da observabilidade: cada requisição vira um trace; cada etapa vira um span com entrada, saída, tokens e tempo; a chamada ao modelo é uma generation; os traces com falha viram casos do golden set."><defs><marker id="seta-observabilidade" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Requisição</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">um trace</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-observabilidade)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Spans</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">cada etapa</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-observabilidade)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">entrada, saída,</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">tokens, tempo</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Generation</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">chamada ao modelo</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-observabilidade)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Leitura</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">semanal</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-observabilidade)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Golden set</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">falhas reais</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">200 OK não prova</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">que funcionou</text></svg></figure>

## Por que isso importa

Imagine um restaurante em que o cliente reclama: "o prato veio ruim". Se ninguém anotou o pedido, quem cozinhou, quais ingredientes foram usados e quanto tempo o prato ficou no fogo, não dá para saber o que consertar. Pode ter sido o ingrediente, a receita ou o cozinheiro.

Num sistema de IA é igual. Um usuário diz: "o assistente respondeu errado ontem". A falha pode estar na **busca** (trouxe o documento errado), no **prompt** (a instrução ficou ambígua), numa **tool** (uma ferramenta devolveu erro e o modelo seguiu em frente como se nada tivesse acontecido) ou no **modelo** em si. <mark>Cada causa tem um conserto diferente, e sem registro você só chuta.</mark>

Há um agravante. Em software comum, "deu 200 OK" quase sempre quer dizer que funcionou. Com LLM (modelo de linguagem), <mark>a chamada pode terminar sem erro nenhum e mesmo assim entregar uma resposta ruim</mark>. Por isso é preciso guardar o **conteúdo** (o que entrou e o que saiu), não só o status e o tempo.

E há um bônus. As respostas ruins reais viram os melhores casos para o seu conjunto de testes (veja [Golden set](../04-evals/01-golden-set.md)). Hamel Husain, em "Your AI Product Needs Evals", trata o registro de traces como pré-requisito para qualquer avaliação e recomenda ler traces até parar de aprender coisas novas. A própria documentação do Langfuse resume a motivação: sistemas com LLM não são determinísticos (a mesma entrada pode gerar saídas diferentes), então depurar sem registro é adivinhação, e os traces também dão dados reais de produção para as avaliações [1][3].

## Como funciona

### O vocabulário: trace, span e generation

Três palavras resolvem quase tudo:

- **Trace**: o registro de uma requisição do começo ao fim, da pergunta do usuário até a resposta final. É a "ficha" daquele pedido. Todas as etapas de um trace compartilham o mesmo `trace_id`.
- **Span**: uma etapa dentro do trace, com hora de início e de fim. "Buscar documentos" é um span; "montar o prompt" é outro. Spans podem ficar dentro de outros spans, formando uma árvore.
- **Generation**: no vocabulário do Langfuse, o tipo de etapa que representa uma chamada ao modelo, com nome do modelo, tokens e custo.

O Langfuse também agrupa traces em **sessions** (por exemplo, uma conversa de vários turnos) e guarda atributos como `user_id` no trace, o que permite ver custo por usuário. Por cima disso ficam os **scores**: notas que podem vir de um modelo avaliador, de feedback do usuário ou de revisão manual [1][9].

### Um exemplo trabalhado: uma pergunta, quatro etapas

Um usuário (`u_123`, na conversa `conversa_9`) pergunta: "Como cancelo minha assinatura?". O sistema reescreve a consulta, busca documentos, reordena os resultados (reranking) e chama o modelo. O trace dessa requisição fica assim:

```
trace: "Como cancelo minha assinatura?"   user=u_123  session=conversa_9
├── span: reescrever consulta        (12 ms)
├── span: busca híbrida              (180 ms)  -> 20 trechos
├── span: reranking                  (240 ms)  -> 5 trechos
└── generation: claude-sonnet-5-5    (2,1 s, 3 400 tokens in / 310 out)
```

Os tempos e tokens acima são ilustrativos. Leia de cima para baixo: é a linha do tempo da requisição. Agora a reclamação chega: "a resposta mandou eu ligar para o suporte, mas o manual explica como cancelar sozinho". Você abre o trace e segue um roteiro de perguntas:

1. **A busca trouxe o trecho certo?** Olhe a saída do span "busca híbrida". Se o trecho "Conta > Assinatura > Cancelar" não está entre os 20, o problema é a busca (talvez o chunking ou o embedding).
2. **O reranking o manteve?** Se estava entre os 20 mas sumiu dos 5, o culpado é o reranking.
3. **O prompt o incluiu?** Veja a entrada da generation: o trecho chegou ao modelo ou foi cortado por falta de espaço?
4. **O modelo o ignorou?** Se o trecho estava no prompt e a resposta o ignorou, o problema é a instrução (prompt) ou o modelo.

Sem o trace, as quatro hipóteses parecem igualmente prováveis. <mark>Com ele, você elimina três em dois minutos.</mark> Esse é o ganho real da observabilidade.

![Trace da pergunta "Como cancelo minha assinatura?" (usuário u_123, conversa_9) desenhado como barras numa linha do tempo, na escala. Reescrever consulta: 12 ms. Busca híbrida: 180 ms, 20 trechos. Reranking: 240 ms, 5 trechos, marcado com "trecho certo sumiu aqui". Generation com claude-sonnet-5-5: 2,1 s, 3 400 tokens de entrada e 310 de saída.](./img/obs-trace-rag.png)

### O que registrar em cada etapa

- entrada e saída (o conteúdo, mascarando dados pessoais);
- tempo gasto;
- versão do prompt e nome do modelo;
- tokens de entrada e de saída;
- erro, se houve, e quantas tentativas foram feitas (veja [Retries e fallbacks](02-retries-e-fallbacks.md));
- `user_id` e `session_id`;
- o `request_id` do provedor.

Sobre este último: toda resposta da Claude API traz um identificador de requisição (algo como `req_018EeWyXxfu5pfWkrYcMdjWG`). Se você abrir chamado com o suporte, é ele que pedem [5].

### Métricas agregadas e traces individuais

Há dois níveis de olhar. O **trace individual** responde "o que aconteceu naquela requisição?". As **métricas agregadas** (custo por dia, latência p95, taxa de erro, tokens por usuário) respondem "o sistema está saudável?". O Langfuse junta os dois: calcula custo e latência a partir dos traces e oferece dashboards e alertas. O LangSmith, da LangChain, também oferece feedback, dashboards e alertas, e integra com SDKs como OpenAI, Anthropic e Vercel AI SDK [1][2].

### OpenTelemetry: um padrão para não ficar preso a uma ferramenta

OpenTelemetry (OTel) é um padrão aberto de telemetria: um "formato de tomada universal" para dados de monitoramento. <mark>Você instrumenta o código uma vez e pode enviar os dados para várias ferramentas, trocando de ferramenta sem reescrever a instrumentação.</mark>

As convenções de GenAI do OTel definem nomes padronizados para chamadas de modelo: qual operação, qual provedor, qual modelo, quantos tokens entraram e saíram. O texto das mensagens só é gravado se você pedir explicitamente [4][6]. Os nomes exatos estão em "Para ir além".

Cuidado: em nov/2026 essas convenções ainda estão em desenvolvimento. Os nomes podem mudar, então fixe a versão da biblioteca que você usa. O Langfuse é construído sobre OTel.

### Mas e se meu sistema tem muitas chamadas em paralelo?

O trace continua sendo uma árvore: spans irmãos podem se sobrepor no tempo. O que mantém tudo junto é o contexto: o SDK passa o `trace_id` adiante, e cada novo span nasce como filho do span que estiver ativo. É por isso que `user_id` e `session_id` precisam ser definidos uma vez, no topo, e herdados pelos filhos.

## Na prática

### Sem código

Faça um trace no papel. Escolha qualquer chatbot (por exemplo, o claude.ai) e faça uma pergunta que dependa de um texto: cole um parágrafo de um manual e pergunte algo sobre ele. Anote numa tabela de quatro colunas (etapa, o que entrou, o que saiu, quanto demorou) o que aconteceu: a sua pergunta, o texto colado, a resposta. Agora peça a mesma coisa sem colar o texto e compare. Se a resposta piorar, você acabou de ver, numa "etapa" só, <mark>como saber onde a resposta ruim nasce depende de ter o registro do que entrou</mark>.

### Com código

#### 1. Rode um trace de verdade (sem chave de API)

O código abaixo usa só o SDK do OpenTelemetry para Python (`opentelemetry-sdk`) e uma "chamada ao modelo" simulada com `sleep`. Ele cria os spans de um mini-RAG e imprime uma linha por span. Você vai ver a árvore (cada span aponta para o seu pai), os tempos e os atributos GenAI. Versão usada: `opentelemetry-sdk` 1.45.2.

```python
import json, time
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor, SpanExporter, SpanExportResult

class Resumo(SpanExporter):
    """Imprime uma linha por span (o exporter padrão despeja um JSON enorme)."""
    def export(self, spans):
        for s in spans:
            dur = (s.end_time - s.start_time) / 1e6                  # ns -> ms
            pai = "-" if s.parent is None else format(s.parent.span_id, "04x")[-4:]
            print(f"span={format(s.context.span_id,'016x')[-4:]} pai={pai} "
                  f"{s.name!r} {dur:.0f}ms {json.dumps(dict(s.attributes), ensure_ascii=False)}")
        return SpanExportResult.SUCCESS

provider = TracerProvider()
provider.add_span_processor(SimpleSpanProcessor(Resumo()))
trace.set_tracer_provider(provider)
tracer = trace.get_tracer("meu-rag")

def buscar(p):
    with tracer.start_as_current_span("buscar-chunks") as sp:      # span filho
        time.sleep(0.05)
        sp.set_attribute("retrieval.k", 3)
        return ["Para cancelar, vá em Conta > Assinatura.", "Reembolso em até 7 dias."]

def llm(prompt):
    with tracer.start_as_current_span("chat claude-sonnet-5-5") as sp:
        sp.set_attribute("gen_ai.operation.name", "chat")          # nomes das convenções GenAI
        sp.set_attribute("gen_ai.provider.name", "anthropic")
        sp.set_attribute("gen_ai.request.model", "claude-sonnet-5-5")
        time.sleep(0.2)                                            # simula a chamada ao modelo
        sp.set_attribute("gen_ai.usage.input_tokens", 3400)        # valores simulados
        sp.set_attribute("gen_ai.usage.output_tokens", 310)
        return "Vá em Conta > Assinatura > Cancelar."

def responder(p):
    with tracer.start_as_current_span("responder") as sp:          # span raiz
        sp.set_attribute("user.id", "u_123")
        sp.set_attribute("session.id", "conversa_9")
        sp.set_attribute("prompt.version", "v7")
        return llm(f"{buscar(p)} {p}")

responder("Como cancelo minha assinatura?")
```

Saída real:

```
span=f919 pai=4aed 'buscar-chunks' 55ms {"retrieval.k": 3}
span=3bf5 pai=4aed 'chat claude-sonnet-5-5' 201ms {"gen_ai.operation.name": "chat", "gen_ai.provider.name": "anthropic", "gen_ai.request.model": "claude-sonnet-5-5", "gen_ai.usage.input_tokens": 3400, "gen_ai.usage.output_tokens": 310}
span=4aed pai=- 'responder' 256ms {"user.id": "u_123", "session.id": "conversa_9", "prompt.version": "v7"}
```

Repare em três coisas. Os dois primeiros spans têm `pai=4aed`, o `span` do terceiro: a árvore está lá. Os spans filhos são impressos antes do pai porque um span só é exportado quando termina. E o tempo do pai (256 ms) é um pouco maior que a soma dos filhos (55 + 201): a diferença é o trabalho feito fora deles.

#### 2. A mesma ideia com Langfuse

O código abaixo registra duas etapas (busca e resposta) de um mini-RAG no Langfuse. Ao rodar, você veria no painel um trace "responder" com um span filho "buscar-chunks", ligado ao usuário e à conversa. Ele usa o decorator `@observe` e o `propagate_attributes` do SDK Python do Langfuse [7].

> ⚠ Precisa de chaves do Langfuse e de chave de API da Anthropic. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic
from langfuse import get_client, observe, propagate_attributes

langfuse = get_client()                  # lê as chaves LANGFUSE_* do ambiente
client = anthropic.Anthropic()

@observe(name="buscar-chunks")           # cada chamada vira um span no trace
def buscar(pergunta: str) -> list[str]:
    return ["trecho 1", "trecho 2"]      # troque pela sua busca real

@observe(name="responder")               # span principal da requisição
def responder(pergunta: str) -> str:
    trechos = buscar(pergunta)
    msg = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=512,
        messages=[{"role": "user",
                   "content": f"Contexto: {trechos}\n\nPergunta: {pergunta}"}],
    )
    return msg.content[0].text

# tudo dentro deste bloco herda user_id e session_id
with propagate_attributes(user_id="u_123", session_id="conversa_9"):
    print(responder("Como cancelo minha assinatura?"))

langfuse.flush()  # envia o que ficou no buffer; essencial em scripts e serverless
```

Para a chamada ao modelo aparecer como `generation` (com modelo e tokens), é preciso um passo extra na documentação do Langfuse; confira os nomes exatos na referência antes de usar. E, se você usa prompt caching, a contagem de tokens de entrada muda (detalhes em "Para ir além").

#### 3. O ritual semanal

Com o registro rodando, o hábito que gera valor é este:

1. Filtre os traces com feedback negativo (ou com erro, ou com latência alta).
2. Abra um por um e classifique a causa: busca, reranking, prompt, tool ou modelo.
3. Copie os casos reais para o golden set.
4. Conserte a causa mais frequente e rode os testes de novo.

![Ciclo de quatro passos com o exemplo da assinatura. 1: o usuário dá polegar para baixo em "Como cancelo minha assinatura?". 2: você abre o trace e vê que o trecho "Conta > Assinatura > Cancelar" sumiu no reranking. 3: o caso vai para o golden set. 4: você ajusta o reranking e o teste passa a rodar a cada mudança. Depois o ciclo recomeça com um caso novo.](./img/obs-ciclo.png)

## Decisões e trade-offs

| Decisão | Opções | Critério |
|---|---|---|
| Ferramenta | Langfuse, LangSmith, ou um backend OTel genérico | Usa LangChain? O LangSmith integra fácil. Quer código aberto e controle? Langfuse. Já tem uma ferramenta de monitoramento? Mande OTel para ela. |
| Gravar conteúdo | Sim, não ou mascarado | O conteúdo é o que permite depurar, mas contém dados pessoais. Mascare antes de gravar (veja [PII](../06-seguranca/04-pii.md)). O OTel deixa o conteúdo desligado por padrão. |
| Amostragem | Gravar tudo ou parte | Comece gravando tudo. Reduza só quando o armazenamento pesar, mantendo sempre os erros e os feedbacks negativos. |
| Payload grande | Capturar ou não | Documentos inteiros inflam o armazenamento. O Langfuse permite desligar a captura de entrada e saída por função (`capture_input=False`, `capture_output=False`). |
| Latência extra | Síncrono ou em lote | O Langfuse envia os dados de forma assíncrona e em lotes, para não somar latência à resposta. Por isso o `flush()` importa. |

Hamel sugere começar pelas ferramentas que você já tem, em vez de comprar algo específico de início [3]. <mark>Para um projeto pequeno, uma tabela no Postgres com o JSON de cada etapa já resolve.</mark> <mark>O importante é o hábito de olhar, não a marca da ferramenta.</mark>

## Erros comuns

- Guardar só status HTTP e latência. Você descobre que algo demorou, mas não por quê.
- Esquecer o `flush()` em scripts e funções serverless e perder os últimos traces [7].
- Gravar dados pessoais em texto puro no sistema de observabilidade.
- Não anotar a versão do prompt e do modelo: depois de uma mudança, ninguém sabe qual versão gerou qual resposta.
- Registrar só a chamada ao modelo e ignorar busca e tools, onde a maioria das falhas de RAG acontece.
- Coletar tudo e nunca olhar. Reserve um horário fixo na semana para ler traces.
- Perder o `request_id` do provedor e depois não conseguir reportar um problema ao suporte.
- Registrar uma chamada com retry como se fosse uma só: sem saber que houve 3 tentativas, você não percebe que o provedor está instável.

## Resumo para fixar

- Observabilidade é registrar cada etapa da requisição (entrada, saída, tokens, latência, erro) para responder "onde a resposta ruim nasceu?".
- Trace é a requisição inteira, span é uma etapa, generation é a chamada ao modelo; sessions agrupam uma conversa.
- Com LLM, "200 OK" não prova que funcionou: guarde o conteúdo, mascarando dados pessoais.
- OpenTelemetry é o padrão aberto; as convenções GenAI ainda estão em desenvolvimento, então fixe versões.
- Traces reais com falha são a matéria-prima do golden set.
- O valor está no hábito: separe um horário semanal para ler traces e classificar causas.

## Para ir além

- **Tipos de observation no Langfuse.** Cada etapa se chama observation e pode ser `generation` (chamada de LLM), `span` (unidade de trabalho) ou `event` (registro pontual) [1][9].
- **Nomes do OTel GenAI.** O span de inferência se chama `{gen_ai.operation.name} {gen_ai.request.model}` (ex.: `chat claude-sonnet-5-5`), tem tipo `CLIENT`, e `gen_ai.operation.name` e `gen_ai.provider.name` são obrigatórios. Tokens ficam em `gen_ai.usage.input_tokens` e `gen_ai.usage.output_tokens`; o texto das mensagens (`gen_ai.input.messages`) é opt-in (só se você pedir) [4][6].
- **Estabilidade das convenções.** Em nov/2026 só `error.type` é estável; o resto está em estágio "Development" e foi movido para um repositório próprio [6].
- **`request-id` no SDK Python.** O valor aparece também no campo `request_id` do JSON de erro; no SDK fica em `message._request_id` nas respostas de sucesso e em `e.request_id` nos erros [5].
- **Generation no Langfuse.** Para a chamada ao modelo aparecer como `generation`, a documentação usa `as_type="generation"` e `usage_details` [7].
- **Tokens com cache.** Com prompt caching, `msg.usage.input_tokens` conta só os tokens depois do último ponto de cache: some `cache_read_input_tokens` e `cache_creation_input_tokens` para ter o total [8].

## Como estudar

1. Leia as seções "Logging Traces" e "Looking at your traces" do texto de Hamel Husain.
2. Assista a um dos vídeos abaixo sobre traces e spans.
3. Rode o código da seção "Na prática" (item 1) e mude a árvore: acrescente um span "reranking" entre a busca e o modelo.
4. Exercício: suba o Langfuse (na nuvem ou local), instrumente o RAG do seu projeto com `@observe`, faça 20 perguntas, abra o trace de cada uma e anote a causa de cada resposta ruim. Resultado esperado: uma tabela com a causa de cada falha e três casos prontos para virar teste.

## Vídeos para estudar

- **"AULA completa de OBSERVABILIDADE em SISTEMAS com LLMs usando LANGFUSE (Traces, Spans, Scores)"**, canal Anwar Hermuche | Engenheiro de IA, em português. Pelo título, cobre traces, spans e scores em sistemas com LLM usando o Langfuse. Para quem quer a visão geral em português. https://www.youtube.com/watch?v=UErl-MrETKg
- **"Você Não Sabe Onde Seu Agente de IA Falhou | Tracing e Observabilidade com Langfuse"**, canal Ronnald Hawk | Engenharia de IA, em português. Pelo título, trata de tracing e observabilidade de agentes com o Langfuse. Para quem usa agentes. https://www.youtube.com/watch?v=OpO9z12XgOk
- **"Traces vs Spans Explained (with real examples)"**, canal Better Stack, em inglês. Pelo título, explica a diferença entre traces e spans com exemplos. Para fixar o vocabulário. https://www.youtube.com/watch?v=A-nbuPugjxo

## Conecta com

- [Golden set](../04-evals/01-golden-set.md): traces reais alimentam o conjunto de teste.
- [LLM-as-judge](../04-evals/02-llm-as-judge.md): notas automáticas podem ser anexadas aos traces.
- [PII](../06-seguranca/04-pii.md): mascarar dados antes de gravar.
- [Retries e fallbacks](02-retries-e-fallbacks.md): cada tentativa e cada troca de modelo deve aparecer no trace.
- [Prompt caching](../05-custo-e-latencia/04-prompt-caching.md): a contagem de tokens muda quando há cache.

## Fontes

1. Langfuse Docs. Langfuse. https://langfuse.com/docs (roadmap); e "Observability overview": https://langfuse.com/docs/observability/overview
2. LangSmith Observability. LangChain. https://docs.langchain.com/langsmith/observability (roadmap)
3. Your AI Product Needs Evals. Hamel Husain. https://hamel.dev/blog/posts/evals/
4. OpenTelemetry GenAI semantic conventions (página de aviso de mudança de local). OpenTelemetry. https://opentelemetry.io/docs/specs/semconv/gen-ai/ (roadmap)
5. Claude API errors (seção Request IDs). Anthropic. https://platform.claude.com/docs/en/api/errors
6. Semantic conventions for GenAI client inference spans (client-inference.md) e fetch response spans (gen-ai-spans.md). OpenTelemetry. https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/client-inference.md e https://raw.githubusercontent.com/open-telemetry/semantic-conventions-genai/main/docs/gen-ai/gen-ai-spans.md (repositório: https://github.com/open-telemetry/semantic-conventions-genai)
7. Langfuse Python SDK: instrumentation. Langfuse. https://langfuse.com/docs/observability/sdk/python/instrumentation
8. Rate limits (seção Cache-aware ITPM). Anthropic. https://platform.claude.com/docs/en/api/rate-limits
9. Langfuse Data Model (trace, observation, session). Langfuse. https://langfuse.com/docs/observability/data-model
