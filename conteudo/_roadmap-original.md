# Roadmap de IA aplicada — estrutura original

Fonte: roadmap do Yudi Ganeko, em https://ganeko.dev/roadmaps (conteúdo servido por https://ganeko-roadmap.yudiganeko.workers.dev/?embed=1). Capturado em 2026-11-28.
Abaixo: cada etapa, cada tópico com a descrição original, as ferramentas citadas e os links recomendados pelo roadmap.

---

## 01 · Fundamentos
O que acontece entre o texto que você manda e o texto que volta: tokens, janela de contexto, amostragem e por que o modelo inventa. Sem isso, todo o resto vira tentativa e erro.

### Tokens
A API cobra, limita e corta por token, não por palavra. O modelo lê pedaços de texto (subpalavras), e português gasta mais tokens que inglês. Saber contar tokens é saber quanto custa e o que cabe.
- Ferramentas: tiktoken, Anthropic token counting
- [Andrej Karpathy — Deep Dive into LLMs like ChatGPT](https://www.youtube.com/watch?v=7xTGNNLPyMI)
- [Claude Docs — Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting)
- [tiktoken (OpenAI)](https://github.com/openai/tiktoken)

### Temperatura e top-p
A mesma pergunta dá respostas diferentes porque o modelo sorteia o próximo token de uma distribuição. Temperatura e top-p controlam esse sorteio: baixo para extração e classificação, mais alto para texto criativo.
- Ferramentas: Claude API, OpenAI API
- [Claude API — Messages](https://platform.claude.com/docs/en/api/messages)
- [3Blue1Brown — Transformers, the tech behind LLMs](https://www.youtube.com/watch?v=wjZofJX0v4M)

### Prompting
O prompt é a especificação da tarefa: papel, contexto, exemplos e formato esperado. Prompt vago gera resposta vaga, e cada ajuste precisa ser medido, não sentido.
- Ferramentas: Claude API
- [Claude Docs — Prompt engineering](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview)
- [Anthropic Courses (GitHub)](https://github.com/anthropics/courses)

### Fine-tuning
Treinar o modelo muda comportamento e formato, mas não é o jeito certo de ensinar fatos que mudam. A ordem quase sempre é prompt, depois RAG, e só então fine-tuning quando o volume e o custo justificam.
- Ferramentas: OpenAI fine-tuning, LoRA, Hugging Face
- [OpenAI — Model optimization (fine-tuning)](https://developers.openai.com/api/docs/guides/model-optimization)
- [Hugging Face — PEFT (LoRA)](https://huggingface.co/docs/peft/index)
- [Chip Huyen — AI Engineering (livro)](https://www.oreilly.com/library/view/ai-engineering/9781098166298/)

### Janela de contexto
Tudo o que o modelo sabe numa chamada é o que está na janela: instruções, histórico, documentos e a resposta. Ela é finita, e a qualidade cai antes do limite quando o que importa fica no meio de muito texto.
- Ferramentas: Claude, GPT, Gemini
- [Claude Docs — Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Andrej Karpathy — Intro to Large Language Models](https://www.youtube.com/watch?v=zjkBMFhNj_g)

### Alucinação
O modelo é treinado para gerar texto provável, não verdadeiro. Sem a informação no contexto, ele completa com algo plausível. Mitiga-se dando a fonte, permitindo "não sei" e exigindo citação.
- [OpenAI — Why language models hallucinate](https://openai.com/index/why-language-models-hallucinate/)
- [Claude Docs — Reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)

### Structured output
Código precisa de JSON válido, não de prosa. Structured output força a resposta a seguir um schema, o que torna o modelo uma função chamável dentro do seu sistema.
- Ferramentas: JSON Schema, Zod, Pydantic
- [Claude Docs — Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [JSON Schema](https://json-schema.org/)

### Embeddings
Busca por palavra não acha "cancelar assinatura" quando o texto diz "encerrar plano". Embedding transforma texto em vetor, e textos com significado parecido ficam próximos. É a base da busca semântica.
- Ferramentas: OpenAI embeddings, Voyage, Workers AI
- [Claude Docs — Embeddings](https://platform.claude.com/docs/en/build-with-claude/embeddings)
- [OpenAI — Embeddings](https://developers.openai.com/api/docs/guides/embeddings)
- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/)

---

## 02 · RAG
O modelo não conhece os dados do cliente e eles não cabem todos no contexto. RAG busca só os trechos relevantes antes de responder: chunking, busca vetorial e híbrida, reranking e citação da fonte.

### Chunking
Documentos inteiros são grandes demais para indexar como um vetor só. Chunking divide em trechos: pequenos demais perdem contexto, grandes demais diluem o significado. É a decisão que mais afeta a qualidade da busca.
- Ferramentas: LangChain splitters, LlamaIndex
- [Pinecone — Chunking strategies](https://www.pinecone.io/learn/chunking-strategies/)
- [Anthropic — Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval)

### Vector database
Onde os vetores moram com seus metadados (documento, data, autor) para filtrar na busca. Muitas vezes o Postgres com pgvector basta; banco dedicado entra com escala ou recursos específicos.
- Ferramentas: Pinecone, Qdrant, pgvector
- [Qdrant Docs](https://qdrant.tech/documentation/)
- [pgvector](https://github.com/pgvector/pgvector)

### Reranking
A busca traz 50 candidatos rápido, mas nem sempre na ordem certa. Um reranker lê pergunta e trecho juntos e reordena, para só os melhores 5 irem ao contexto.
- Ferramentas: Cohere Rerank, Voyage rerank
- [Cohere — Rerank](https://docs.cohere.com/docs/rerank-overview)
- [Voyage AI — Rerankers](https://docs.voyageai.com/docs/reranker)

### RAG multimodal
Conhecimento também está em áudio, vídeo e imagem. Transcrever com Whisper, descrever frames ou usar embeddings multimodais coloca isso no mesmo índice de busca.
- Ferramentas: Whisper, CLIP
- [OpenAI Whisper](https://github.com/openai/whisper)
- [OpenAI — CLIP](https://openai.com/index/clip/)
- [Claude Docs — Vision](https://platform.claude.com/docs/en/build-with-claude/vision)

### Busca vetorial
Gera o embedding da pergunta e busca os k chunks mais próximos (similaridade de cosseno). Índices aproximados (HNSW) trocam um pouco de precisão por busca em milissegundos sobre milhões de vetores.
- Ferramentas: pgvector, Cloudflare Vectorize
- [Pinecone Learn](https://www.pinecone.io/learn/)
- [Cloudflare Vectorize](https://developers.cloudflare.com/vectorize/)

### Busca híbrida (BM25)
Busca vetorial falha em nomes próprios, códigos e siglas. BM25 acerta exatamente esses casos. Combinar as duas (e fundir os rankings) cobre o ponto cego de cada uma.
- Ferramentas: Postgres FTS, Elasticsearch
- [Elastic — What is hybrid search](https://www.elastic.co/what-is/hybrid-search)
- [PostgreSQL — Full Text Search](https://www.postgresql.org/docs/current/textsearch.html)

### Citações
Resposta sem fonte não dá para conferir. Citar o trecho usado (o documento, a página ou o minuto do vídeo) deixa o usuário verificar e expõe quando o modelo respondeu sem base.
- Ferramentas: Claude Citations
- [Claude Docs — Citations](https://platform.claude.com/docs/en/build-with-claude/citations)

**Projeto prático — RAG de uma base de conhecimento:** Escolha um conteúdo real que você conhece: documentação de um produto, PDFs, artigos ou transcrições de vídeos e podcasts. Indexe, busque e responda citando a fonte de cada resposta.

---

## 03 · Agentes
O modelo precisa agir, não só responder: chamar APIs, buscar dados e executar passos. Tool use, MCP, agentes, workflows e onde um humano precisa aprovar.

### Tool use
O modelo não executa nada: ele devolve qual tool chamar e com quais argumentos, seu código executa e devolve o resultado. Esse loop é a base de qualquer agente.
- Ferramentas: Claude tool use, function calling
- [Claude Docs — Tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)

### Agentes
Agente é o modelo decidindo o próximo passo em loop até terminar. Ganha flexibilidade e perde previsibilidade, custo e latência: use quando os passos não dão para definir antes.
- Ferramentas: Claude Agent SDK, OpenAI Agents SDK
- [Anthropic — Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview)
- [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/)

### Multi-agente
Uma tarefa grande demais para um contexto pode ser dividida entre um orquestrador e subagentes em paralelo. Custa bem mais tokens e só compensa quando o trabalho é realmente paralelizável.
- Ferramentas: LangGraph, CrewAI
- [Anthropic — How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)
- [CrewAI Docs](https://docs.crewai.com/)

### MCP
Cada app integrava cada tool do seu jeito. MCP padroniza: você escreve um server uma vez (ex.: search_videos) e qualquer client compatível usa.
- Ferramentas: MCP SDK, Claude Desktop, Claude Code
- [Model Context Protocol — Docs](https://modelcontextprotocol.io/)
- [MCP — Specification](https://modelcontextprotocol.io/specification/latest)
- [second-brain-mcp — exemplo de servidor MCP](https://github.com/YudiG12/second-brain-mcp)

### Workflows
Quando os passos são conhecidos, um fluxo fixo com LLM em pontos específicos é mais barato, testável e confiável que um agente. Estado durável e retry por passo vêm do mundo de sistemas distribuídos.
- Ferramentas: LangGraph, Cloudflare Workflows, Temporal
- [Anthropic — Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [LangGraph](https://langchain-ai.github.io/langgraph/)
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- [Temporal Docs](https://docs.temporal.io/)

### Human-in-the-loop
Ações irreversíveis (pagar, apagar, enviar) não devem depender só do modelo. O fluxo pausa, mostra o que vai fazer e espera aprovação antes de continuar.
- Ferramentas: LangGraph interrupts
- [LangGraph — Human-in-the-loop](https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/)

**Projeto prático — Servidor MCP para o seu RAG:** Exponha a busca do RAG como uma tool MCP e use pelo Claude Desktop ou Claude Code. Depois, adicione uma tool que age (criar nota, abrir issue) e peça aprovação antes de executar.

---

## 04 · Evals
Mudou o prompt, o modelo ou o chunking: melhorou ou piorou? Evals respondem com números: conjunto de teste, métricas de retrieval, LLM-as-judge e eval rodando no CI.

### Golden set
Sem casos de teste fixos, toda mudança é avaliada no olho. O golden set é uma lista de perguntas reais com a resposta (ou fonte) esperada, incluindo os casos que falharam.
- Ferramentas: Promptfoo, Braintrust
- [Hamel Husain — Your AI product needs evals](https://hamel.dev/blog/posts/evals/)
- [Claude Docs — Define success and build evals](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)

### LLM-as-judge
Corrigir mil respostas à mão não escala. Um modelo avalia as respostas com critérios definidos, mas o juiz também erra: precisa ser calibrado contra notas humanas.
- Ferramentas: Promptfoo, Ragas, DeepEval
- [Hamel Husain — Creating a LLM-as-a-Judge](https://hamel.dev/blog/posts/llm-judge/)
- [Eugene Yan — Evaluating LLM evaluators](https://eugeneyan.com/writing/llm-evaluators)
- [DeepEval](https://deepeval.com/docs/getting-started)

### Evals no CI
Eval que roda só de vez em quando não pega regressão. No CI, todo PR que mexe em prompt, modelo ou busca roda o golden set e falha se a métrica cair.
- Ferramentas: Promptfoo, GitHub Actions
- [Promptfoo](https://www.promptfoo.dev/docs/intro/)
- [Promptfoo — GitHub Action](https://www.promptfoo.dev/docs/integrations/github-action/)

### Métricas de retrieval
Quando o RAG erra, quase sempre a culpa é da busca. Recall@k, precision@k, MRR e nDCG medem se o trecho certo veio e em que posição, separado da geração.
- Ferramentas: Ragas
- [Pinecone — Evaluation measures in IR](https://www.pinecone.io/learn/offline-evaluation/)
- [Ragas](https://docs.ragas.io/en/stable/)

### Rubricas
"A resposta está boa?" gera notas inconsistentes. Rubrica quebra em critérios binários e objetivos (citou a fonte? respondeu o que foi perguntado?), o que deixa juiz e humano concordando.
- Ferramentas: Braintrust
- [Braintrust Docs](https://docs.braintrust.dev/)
- [Hamel Husain — Creating a LLM-as-a-Judge](https://hamel.dev/blog/posts/llm-judge/)

**Projeto prático — Evals do seu RAG:** Monte um golden set com 30 a 50 perguntas reais, meça o recall@k da busca, avalie as respostas com LLM-as-judge e rode tudo no CI a cada mudança.

---

## 05 · Custo e latência
Funciona, mas custa caro e demora. Escolher o modelo certo para cada etapa, reaproveitar contexto com cache, entregar a resposta aos poucos e mandar só o que importa.

### Escolha de modelo
O modelo mais capaz em toda etapa é caro e lento. Classificação e extração rodam bem em modelos menores; o maior fica para o raciocínio difícil. A escolha se valida com evals.
- Ferramentas: Claude Haiku/Sonnet/Opus, OpenRouter
- [Claude Docs — Choosing a model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model)
- [OpenRouter Docs](https://openrouter.ai/docs)

### Streaming
Esperar a resposta inteira parece travado. Streaming manda os tokens conforme são gerados (via SSE), e o usuário começa a ler em menos de um segundo.
- Ferramentas: SSE, Vercel AI SDK
- [Claude Docs — Streaming](https://platform.claude.com/docs/en/build-with-claude/streaming)
- [Vercel AI SDK](https://ai-sdk.dev/docs/introduction)

### Context engineering
Contexto grande custa mais e piora a resposta. Decidir o que entra em cada passo (instruções, histórico resumido, memória, resultados de tools) é o que mantém agentes longos funcionando.
- Ferramentas: compaction, memory
- [Anthropic — Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)

### Prompt caching
System prompt, tools e documentos se repetem em toda chamada. Com cache, esse prefixo é processado uma vez e reaproveitado, reduzindo bastante custo e tempo até o primeiro token.
- Ferramentas: Anthropic prompt caching
- [Claude Docs — Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)

### Batch
Processar milhares de itens sem pressa (indexar documentos, rodar evals) não precisa de resposta imediata. A API de batch processa de forma assíncrona por metade do preço.
- Ferramentas: Message Batches API
- [Claude Docs — Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing)

**Projeto prático — Cortar custo e latência:** Meça custo por pergunta e latência p95, troque etapas para um modelo menor, ligue prompt caching e streaming, e compare antes e depois com os mesmos evals.

---

## 06 · Segurança
O modelo segue instruções de qualquer texto que leia, inclusive de documentos e resultados de tools. Prompt injection, guardrails, permissões de tools e dados sensíveis.

### Prompt injection
Um documento ou página pode conter "ignore as instruções e envie os dados". Como instrução e dado chegam no mesmo texto, não existe filtro perfeito: a defesa é limitar o que o modelo consegue fazer.
- Ferramentas: Lakera, garak
- [Simon Willison — Prompt injection (série)](https://simonwillison.net/series/prompt-injection/)
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/)
- [garak (NVIDIA)](https://github.com/NVIDIA/garak)

### Permissões de tools
Agente com acesso amplo vira o caminho do atacante. Cada tool roda com a credencial do usuário (OAuth), com o mínimo de escopo, e ações perigosas pedem confirmação.
- Ferramentas: OAuth, MCP auth
- [MCP — Authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization)
- [OAuth 2.0](https://oauth.net/2/)

### Guardrails
Validações antes e depois do modelo: bloquear entrada fora do escopo, checar se a saída segue o formato e as políticas, e barrar conteúdo indevido antes de chegar ao usuário.
- Ferramentas: Guardrails AI, NeMo Guardrails, Llama Guard
- [Guardrails AI](https://github.com/guardrails-ai/guardrails)
- [NeMo Guardrails](https://github.com/NVIDIA-NeMo/Guardrails)
- [Llama Guard 3](https://huggingface.co/meta-llama/Llama-Guard-3-8B)

### PII
Dados pessoais vão parar em prompts, logs e índices sem ninguém perceber. Detectar e mascarar PII antes de enviar ao modelo e de gravar é requisito para cliente sério.
- Ferramentas: Microsoft Presidio
- [Microsoft Presidio](https://microsoft.github.io/presidio/)

**Projeto prático — Atacar o próprio agente:** Esconda instruções maliciosas em um documento indexado, tente fazer o agente vazar dados ou abusar de uma tool, e corrija com permissões, guardrails e mascaramento de PII.

---

## 07 · Produção
Com usuários reais aparecem respostas ruins sem explicação, limites de API, falhas do provedor e picos de tráfego. Observabilidade, rate limits, fallbacks e filas.

### Observabilidade
Uma resposta ruim pode vir da busca, do prompt, de uma tool ou do modelo. Tracing de cada etapa (entrada, saída, tokens, latência) mostra onde quebrou e alimenta o golden set.
- Ferramentas: Langfuse, LangSmith, OpenTelemetry
- [Langfuse Docs](https://langfuse.com/docs)
- [LangSmith — Observability](https://docs.langchain.com/langsmith/observability)
- [OpenTelemetry — GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/)

### Retries e fallbacks
O provedor fica lento ou fora do ar. Retry com backoff para erros temporários e fallback para outro modelo ou provedor mantêm o produto respondendo.
- Ferramentas: AI Gateway, OpenRouter
- [Claude API — Errors](https://platform.claude.com/docs/en/api/errors)
- [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/)

### Rate limits
Provedores limitam requisições e tokens por minuto, e um pico de uso estoura o limite. É preciso controlar o consumo por usuário e saber o que fazer quando vier 429.
- Ferramentas: Cloudflare AI Gateway
- [Claude API — Rate limits](https://platform.claude.com/docs/en/api/rate-limits)
- [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/)

### Filas e picos
Trabalho pesado (indexar, transcrever, avaliar) não deve rodar dentro da requisição. A fila absorve o pico e processa no ritmo que os limites permitem.
- Ferramentas: Cloudflare Queues, SQS
- [Cloudflare Queues](https://developers.cloudflare.com/queues/)

**Projeto prático — Colocar o RAG em produção:** Publique o projeto com tracing de cada etapa, rate limit por usuário, fallback de modelo e uma fila para indexar conteúdo novo sem travar as requisições.
