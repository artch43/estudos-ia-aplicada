---
titulo: Citações
etapa: 02 · RAG
ordem: 7
resumo: Citar a fonte de cada afirmação deixa o usuário conferir a resposta e revela quando a IA respondeu sem base.
tempo_leitura: 11 min
atualizado_em: 2026-11-29
video: videos/02-rag/citacoes.mp4
---

## Em um parágrafo

<mark>Citação é a resposta apontar de onde tirou cada informação (o documento, a página ou o minuto do vídeo), para que qualquer pessoa possa conferir</mark>. Pense num trabalho escolar com referências. "A fotossíntese produz oxigênio" sem fonte é só uma afirmação; com "(Livro X, p. 42)" você pode ir lá e verificar. Com IA isso é ainda mais importante, porque ela escreve com a mesma segurança quando acerta e quando erra.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa das citações: cada pedaço guarda a origem desde o chunking; os trechos vão ao modelo com citações ligadas; a resposta aponta documento e página de cada afirmação; você confere por amostragem."><defs><marker id="seta-citacoes" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pedaço</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">com a origem</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-citacoes)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Trechos</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">search_result</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-citacoes)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">citações ligadas</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-citacoes)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">ponteiros válidos</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resposta</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">frase + fonte</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-citacoes)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">torna o erro</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">detectável</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Conferir</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">por amostragem</text></svg></figure>

## Por que isso importa

Modelos de linguagem geram texto provável, não necessariamente verdadeiro (é a [alucinação](../01-fundamentos/06-alucinacao.md)). Mesmo com RAG, o modelo pode misturar o trecho recuperado com coisas que "sabe" do treino, ou responder com segurança algo que o documento não diz.

<mark>Uma resposta sem fonte obriga o usuário a confiar</mark>. Uma resposta com citação permite:

- **Verificar** em segundos, abrindo o trecho original;
- **Detectar falhas:** <mark>se o modelo afirma algo e não consegue apontar o trecho, é um sinal de alerta</mark>;
- **Depurar:** ver qual pedaço foi usado ajuda a descobrir se o erro foi da busca ou da geração.

Exemplo que vamos usar na página toda: pergunta "Qual o prazo de reembolso do plano anual?". Resposta: "O prazo é de 7 dias corridos [Política de reembolso, p. 3]". O usuário clica, vê a página 3 e confirma. A Pinecone resume bem a ideia: sem RAG o modelo em geral não aponta de onde tirou a resposta, e com RAG as citações dão rastreabilidade que as pessoas podem revisar [5].

Um aviso honesto: <mark>citação torna a alucinação **detectável**, não impossível</mark>. Ela diz "estou afirmando isto com base naquele trecho"; alguém ainda precisa conferir se o trecho sustenta mesmo a afirmação. Veremos como automatizar parte dessa checagem.

## Como funciona

Há duas maneiras de obter citações: por prompt (manual) e pela função nativa da Claude API. Veja o fluxo completo antes dos detalhes.

![Fluxo de citações em quatro passos. 1: três pedaços recuperados (Política de reembolso p. 3, Termos de uso p. 8, FAQ p. 1) entram na API como blocos numerados 0, 1 e 2. 2: o modelo responde "O prazo é de 7 dias corridos" com uma etiqueta apontando para o bloco 0. 3: o seu código troca "bloco 0" por "Política de reembolso, p. 3". 4: na tela aparece a resposta com um link que abre a página 3 com o trecho destacado.](./img/citacoes-fluxo.png)

### 1. Por prompt (manual)

Você numera os trechos que mandou ("[1]", "[2]") e instrui: "responda só com base nos trechos e cite o número; se não estiver nos trechos, diga que não sabe". É simples e funciona em qualquer modelo. A fraqueza: o modelo pode inventar um número que não existe ou citar um trecho que não sustenta a afirmação.

Você pode checar a primeira fraqueza com poucas linhas. Veja este validador (a resposta é um exemplo inventado):

```python
import re
def validar(resposta: str, n_trechos: int):
    usados = [int(x) for x in re.findall(r"\[(\d+)\]", resposta)]
    invalidos = [n for n in usados if not 1 <= n <= n_trechos]
    return usados, invalidos

validar("O prazo é de 7 dias corridos [1]. A renovação é anual [2][5].", 3)
# ([1, 2, 5], [5])   -> o [5] não existe: a resposta inventou uma fonte
```

<mark>Isso pega números inexistentes, mas não pega o caso pior</mark>: um número que existe e **não sustenta** a frase. Para isso é preciso um segundo passo (um modelo-juiz ou uma amostragem manual), veja [LLM-as-judge](../04-evals/02-llm-as-judge.md).

### 2. Citations da Claude API (nativa)

Na função nativa, o modelo não "escreve" o número da fonte: a API devolve a resposta em blocos de texto, e cada bloco traz a lista de citações que o sustentam, com ponteiros para os documentos que você enviou [1]. Passo a passo:

1. **Você envia o conteúdo e liga as citações** (`citations: {"enabled": true}`).
2. **A API define a menor unidade citável.** Em texto simples e PDFs ela corta em frases; em "conteúdo personalizado" (`custom content`) e em `search_result`, cada bloco que você fornece é uma unidade, sem corte extra.
3. **O modelo responde com citações.** Cada bloco de texto da resposta pode trazer uma lista `citations`, dizendo qual trecho sustenta aquele pedaço.

Existem três jeitos de enviar o conteúdo, e o formato da citação muda com o jeito [1][2]:

| Você envia | Unidade citável | Tipo da citação | Localização |
|---|---|---|---|
| Documento de texto simples | Frase | `char_location` | Índices de caractere (começam em 0) |
| PDF | Frase | `page_location` | Páginas (começam em 1) |
| Conteúdo personalizado (`custom content`) | O bloco que você der | `content_block_location` | Índice do bloco (começa em 0) |
| Bloco `search_result` | O bloco de texto que você der | `search_result_location` | Índice do resultado e do bloco |

Num pipeline de RAG com busca e reranking, como o descrito pela Anthropic no estudo de Contextual Retrieval, o mais natural é o **`search_result`**: a documentação o descreve como o jeito de passar resultados de busca do seu pipeline de RAG como blocos próprios, com citação embutida. Cada resultado tem `source` (uma URL ou qualquer identificador estável, como `kb://politica-reembolso`), `title`, um `content` com blocos de texto e `citations: {"enabled": true}`. Você pode enviá-los de duas formas: devolvidos por uma [tool](../03-agentes/01-tool-use.md) de busca (a busca vira uma ferramenta que o modelo chama), ou direto na mensagem do usuário, quando você já tem os trechos [2][4].

Detalhes que costumam surpreender, todos da documentação [1][2]:

- Cada citação traz `cited_text` (o trecho citado). Ele **não conta como token de saída**, e as citações são garantidas como ponteiros válidos para o que você enviou. Em testes da Anthropic, o recurso citou os trechos mais relevantes com mais frequência que abordagens só por prompt.
- Documentos e resultados são numerados a partir de 0, na ordem em que aparecem em toda a requisição.
- O bloco de texto é a menor unidade. Claude cita blocos inteiros, não pedaços de uma frase dentro do bloco. Para citações mais finas, divida o conteúdo em blocos menores.
- Só o texto de `source`/`content` é citável. `title` e `context` são passados ao modelo, mas não entram no que é citado.
- É tudo ou nada: numa requisição, ou todos os documentos (ou `search_result`) têm citações ligadas, ou nenhum. Misturar dá erro.
- **Citações e structured outputs são incompatíveis:** ligar os dois na mesma requisição gera erro 400, e um prompt que peça "apenas JSON" pode resultar em poucas ou nenhuma citação.
- Não cita imagens, e portanto não cita PDF escaneado sem texto extraível.

### A resposta, por dentro

Para o nosso exemplo, a resposta chega assim (resumida; é o formato documentado, preenchido com o nosso caso):

```json
{"type": "text", "text": "O prazo é de 7 dias corridos após a compra",
 "citations": [{"type": "search_result_location",
   "cited_text": "O reembolso do plano anual pode ser pedido em até 7 dias corridos após a compra.",
   "source": "kb://politica-reembolso#p3", "title": "Política de reembolso",
   "search_result_index": 0, "start_block_index": 0, "end_block_index": 1}]}
```

Leia: "a frase 'O prazo é de 7 dias...' vem do resultado de busca número 0, bloco 0 (o fim 1 é exclusivo)". Seu código usa `search_result_index` para voltar ao metadado do pedaço (documento, página) e montar a referência que o usuário vê.

### Citar vídeo e áudio

A API cita texto. Para vídeo e áudio, você guarda o minuto de início e fim junto de cada pedaço da transcrição ([RAG multimodal](04-rag-multimodal.md)) e, ao montar a resposta, converte "resultado 0" em "episódio 87, 0:00". A citação aponta para a transcrição; o minuto vem do seu metadado. O mesmo vale para imagens: cite a descrição ou a página, não a imagem (a documentação de visão trata imagens como entrada para o modelo, não como fonte citável [3]).

## Na prática

### Sem código

Teste a citação por prompt num chat, como o claude.ai. Cole três trechos curtos numerados ("[1] ...", "[2] ...", "[3] ...", por exemplo, três regras de uma política inventada) e peça: "Responda só com base nos trechos e cite o número de cada um; se não estiver nos trechos, diga que não sabe". Faça uma pergunta que um trecho responde e outra que nenhum responde.

Observe três coisas: se a resposta cita o número certo, se o modelo admite que não sabe quando falta base, e, abrindo você mesmo o trecho citado, se ele realmente sustenta a frase. Essa conferência manual é o que as citações permitem.

### Com código

#### Enviar os pedaços como `search_result`

O código abaixo envia três pedaços recuperados como blocos `search_result` na mensagem do usuário, com citações ligadas, junto com a pergunta. A estrutura segue a documentação de search results [2]; confira os nomes dos campos no SDK que você usa. O modelo é o `claude-sonnet-5-5`, que não aceita `temperature`, por isso o código não a define.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import anthropic
client = anthropic.Anthropic()

# Pedaços que vieram da busca (e do reranking). Cada um carrega a sua origem.
chunks = [
    {"id": "politica-reembolso#p3", "fonte": "Política de reembolso", "pagina": 3,
     "texto": "O reembolso do plano anual pode ser pedido em até 7 dias corridos após a compra."},
    {"id": "termos-uso#p8", "fonte": "Termos de uso", "pagina": 8,
     "texto": "A assinatura é renovada automaticamente a cada 12 meses."},
    {"id": "faq#p1", "fonte": "FAQ", "pagina": 1,
     "texto": "O suporte funciona de segunda a sexta, das 9h às 18h."},
]

resp = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=500,
    messages=[{"role": "user", "content": [
        # um bloco por pedaço, na MESMA ordem de `chunks` (o índice da citação depende disso)
        *[{"type": "search_result",
           "source": f"kb://{c['id']}",
           "title": c["fonte"],
           "content": [{"type": "text", "text": c["texto"]}],
           "citations": {"enabled": True}} for c in chunks],
        {"type": "text", "text":
         "Responda só com base nos resultados acima. Se não estiver neles, diga que não sabe. "
         "Qual o prazo de reembolso do plano anual?"},
    ]}],
)
```

#### Ler as citações e montar as referências

A função abaixo percorre a resposta, confere que cada `cited_text` está mesmo no pedaço apontado e devolve o texto com marcadores `[1]`, `[2]` mais uma lista de referências. Esta parte roda sem chave: foi testada com uma resposta montada no formato documentado e validada pelos tipos do SDK `anthropic` 2.14.0 (`Message.model_validate`).

```python
def com_fontes(resp, chunks):
    saida, fontes = [], []
    for bloco in resp.content:
        if bloco.type != "text":
            continue
        saida.append(bloco.text)
        for cit in (bloco.citations or []):
            if cit.type != "search_result_location":
                continue
            c = chunks[cit.search_result_index]            # volta ao metadado do pedaço
            # confere: o trecho citado tem de estar de fato no pedaço
            assert cit.cited_text in c["texto"], "citação não bate com o pedaço"
            if c["id"] not in fontes:
                fontes.append(c["id"])
            saida.append(f" [{fontes.index(c['id']) + 1}]")
    refs = []
    for i, id_ in enumerate(fontes, start=1):
        c = next(x for x in chunks if x["id"] == id_)
        refs.append(f"[{i}] {c['fonte']}, p. {c['pagina']}")
    return "".join(saida), refs
```

Saída do teste:

```
O prazo é de 7 dias corridos após a compra [1]. Ele vale para o plano anual.
[1] Política de reembolso, p. 3
```

Repare no que a segunda frase ("Ele vale para o plano anual.") **não** tem: citação. <mark>Frase sem citação é a candidata a revisão</mark>: ou é só ligação de texto, ou é algo que o modelo disse sem base. É um bom sinal para a interface (mostrar normal, mas marcar o que não tem fonte) e para a avaliação.

Se preferir `document` com `source` do tipo `content` (conteúdo personalizado), cada elemento de `content` também vira uma unidade e a citação vem como `content_block_location` (com `start_block_index`). O princípio é o mesmo: guarde a origem de cada pedaço desde o [Chunking](01-chunking.md).

## Decisões e trade-offs

- **Granularidade:** citação por frase (texto simples ou PDF) é mais precisa; por pedaço (`search_result` ou conteúdo personalizado) é mais simples e fácil de mostrar na interface. A documentação sugere: se quiser citar frases dos seus pedaços de RAG, ponha cada pedaço num documento de texto simples; se não quiser mais cortes, use conteúdo personalizado [1].
- **Citação nativa ou por prompt:** a nativa dá ponteiros válidos e `cited_text` sem custo de saída; por prompt serve para modelos sem o recurso ou formatos sob seu controle total.
- **Permitir "não sei":** instrua o modelo a recusar quando os trechos não respondem. <mark>Citação sem essa regra não impede invenção</mark>. Teste com perguntas sem resposta na base.
- **Mostrar na interface:** link para o documento, página ou minuto, com o trecho destacado. Citação escondida não serve.
- **Custo:** a documentação informa um pequeno aumento de tokens de entrada, por causa do prompt de sistema adicional e do corte dos documentos. Citações funcionam junto com [prompt caching](../05-custo-e-latencia/04-prompt-caching.md), contagem de tokens e [batch](../05-custo-e-latencia/05-batch.md) [1].
- **Quantos pedaços enviar:** só os melhores. A documentação de search results aconselha devolver apenas os resultados mais relevantes, para não estourar o contexto.
- **Resultado vazio:** se a busca não achou nada, devolva um texto como "Nenhum resultado" em vez de erro; o modelo explica ao usuário e a conversa continua.

## Erros comuns

- Perder a origem dos pedaços no pipeline e só ter "resultado 2" sem saber de qual documento.
- Mandar os blocos numa ordem e consultar os metadados em outra: o `search_result_index` aponta para a posição na requisição.
- Tratar a citação como prova de verdade: ela mostra a base da resposta, mas o documento pode estar errado ou desatualizado, e o trecho pode não sustentar a frase (amostre e confira).

## Resumo para fixar

- Citar = apontar o documento, a página ou o minuto de onde veio cada afirmação, para o usuário conferir.
- Citação torna a alucinação detectável, não impossível: confira por amostragem se o trecho sustenta a frase.
- Por prompt é simples, mas o modelo pode inventar números; a função nativa da Claude API devolve ponteiros válidos e `cited_text`.
- Para RAG, o `search_result` é o formato feito para isso; a unidade citável é o bloco de texto que você enviar.
- Citações e structured outputs não combinam (erro 400); citações são tudo ou nada por requisição.
- Guarde a origem (arquivo, página, minuto) em cada pedaço desde o chunking e instrua o "não sei".

## Para ir além

- **Índices.** Documentos e resultados são numerados a partir de 0, na ordem em que aparecem em toda a requisição, e o índice final de cada faixa é exclusivo [1][2].
- **Metadados em `context`.** Como `title` tem tamanho limitado, o campo `context` serve para guardar metadados em texto [1].
- **Onde `search_result` pode aparecer.** Só em mensagens do usuário (inclusive dentro de resultado de tool), e só aceita texto [2].
- **Dados estruturados com fonte.** Como citações e structured outputs são incompatíveis, a documentação sugere pedir uma linha por campo e interpretar no seu código [1].
- **Streaming.** Cada citação chega como um evento `citations_delta`, dentro de `content_block_delta` [1].
- **Modelos com suporte.** Em nov/2026, a documentação lista os modelos atuais, incluindo `claude-opus-5-5`, `claude-sonnet-5-5` e `claude-haiku-5-5` [1].

## Como estudar

1. Leia a página de Citations e a de Search results da documentação da Claude por inteiro [1][2].
2. Assista a um dos vídeos abaixo.
3. Exercício: rode o exemplo da API com 3 pedaços seus; passe a resposta por `com_fontes` e veja as referências. Depois acrescente uma pergunta cuja resposta não está em nenhum pedaço.
4. Observe o que o modelo faz. Se ele inventar, reforce a instrução de "não sei" e repita. Resultado esperado: uma resposta dizendo que a informação não está nos resultados, sem citações.

## Vídeos para estudar

- **"RAG Evita Alucinação? Por Que Citação Ainda Pode Enganar"**, canal Insights LLM 4.0, cerca de 10 minutos, em português. O título aponta o tema: citação não garante resposta correta. Para fixar a ideia de conferir as fontes. https://www.youtube.com/watch?v=2OlMW-gmtmo
- **"Make Claude Cite Its Sources (Citations API Explained) | Claude API Power Features EP 05"**, canal SonicMode, cerca de 5 minutos, em inglês. Apresenta a Citations API da Claude. Para ver o recurso em ação, junto com a documentação. https://www.youtube.com/watch?v=rS4OGXJkxUE

## Conecta com

- [Alucinação](../01-fundamentos/06-alucinacao.md)
- [Chunking](01-chunking.md)
- [RAG multimodal](04-rag-multimodal.md)
- [Reranking](03-reranking.md)
- [Tool use](../03-agentes/01-tool-use.md): a busca como ferramenta que devolve `search_result`.
- [LLM-as-judge](../04-evals/02-llm-as-judge.md): para checar automaticamente se a citação sustenta a frase.

## Fontes

1. Claude Docs. "Citations". https://platform.claude.com/docs/en/build-with-claude/citations (roadmap)
2. Claude Docs. "Search results". https://platform.claude.com/docs/en/build-with-claude/search-results
3. Claude Docs. "Vision" (imagens como entrada). https://platform.claude.com/docs/en/build-with-claude/vision
4. Anthropic. "Introducing Contextual Retrieval" (contexto: RAG com busca e reranking). https://www.anthropic.com/research/contextual-retrieval
5. Pinecone. "Retrieval-Augmented Generation (RAG)". https://www.pinecone.io/learn/retrieval-augmented-generation/
