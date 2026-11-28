---
titulo: Citações
etapa: 02 · RAG
ordem: 7
resumo: Citar a fonte de cada afirmação deixa o usuário conferir a resposta e revela quando a IA respondeu sem base.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Citação é a resposta apontar de onde tirou cada informação (o documento, a página ou o minuto do vídeo), para que qualquer pessoa possa conferir.

Pense num trabalho escolar com referências. "A fotossíntese produz oxigênio" sem fonte é só uma afirmação; com "(Livro X, p. 42)" você pode ir lá e verificar. Com IA, isso é ainda mais importante.

## Por que isso importa

Modelos de linguagem geram texto provável, não necessariamente verdadeiro (é a alucinação). Mesmo com RAG, o modelo pode misturar o trecho recuperado com coisas que "sabe" de treino, ou responder com segurança algo que o documento não diz.

Uma resposta sem fonte obriga o usuário a confiar. Uma resposta com citação permite:

- **Verificar** em segundos, abrindo o trecho original;
- **Detectar falhas:** se o modelo afirma algo e não consegue apontar o trecho, é um sinal de alerta;
- **Depurar:** ver qual pedaço foi usado ajuda a descobrir se o erro foi da busca ou da geração.

Exemplo: pergunta "Qual o prazo de reembolso?". Resposta: "O prazo é de 7 dias corridos [Política de reembolso, p. 3]". O usuário clica, vê a página 3 e confirma.

## Como funciona

Há duas maneiras de obter citações.

### 1. Por prompt (manual)

Você pede ao modelo que cite, por exemplo, numerando os trechos que você mandou ("[1]", "[2]") e instruindo: "responda só com base nos trechos e cite o número; se não estiver nos trechos, diga que não sabe". É simples e funciona em qualquer modelo. A fraqueza: o modelo pode inventar um número ou citar um trecho que não sustenta a afirmação.

### 2. Citations da Claude API (nativa)

Você envia os documentos com `citations: {"enabled": true}` e a API devolve a resposta em blocos de texto, cada um com a lista de citações que o sustentam. Pela documentação:

- A API divide o documento em unidades mínimas citáveis. Em texto simples e PDFs, ela corta em frases. Em documentos de "conteúdo personalizado" (`custom content`), cada bloco que você fornece é uma unidade, sem corte extra.
- O formato da citação depende do tipo do documento: `char_location` (texto simples, com índices de caractere começando em 0), `page_location` (PDF, com páginas começando em 1) e `content_block_location` (conteúdo personalizado, com índice do bloco).
- Cada citação traz `cited_text` (o trecho citado), `document_index` e `document_title`.
- A documentação diz que o `cited_text` não conta como tokens de saída, e que as citações são garantidas como ponteiros válidos para os documentos enviados. Em testes da Anthropic, o recurso citou trechos relevantes com mais frequência que abordagens só por prompt.
- Uma requisição não pode misturar documentos com citações ligadas e desligadas.
- O recurso não cita imagens, e portanto não cita PDF escaneado sem texto extraível.
- **Citações e structured outputs são incompatíveis:** habilitar os dois na mesma requisição gera erro 400. Se precisa de dados estruturados com fonte, a documentação sugere pedir uma linha por campo e interpretar no seu código.

Como integrar com RAG: a documentação recomenda colocar cada pedaço recuperado como um documento de texto simples (se quiser citação por frase) ou como um bloco de um documento de conteúdo personalizado (se não quiser mais cortes).

### Citar vídeo e áudio

A API cita texto. Para vídeo, você guarda o minuto de início e fim junto de cada pedaço da transcrição ([RAG multimodal](04-rag-multimodal.md)) e, ao montar a resposta, converte "pedaço 12" em "episódio 87, 14:32".

## Na prática

O código abaixo envia três pedaços recuperados como um documento de conteúdo personalizado (um bloco por pedaço), junto com a pergunta, e imprime a resposta com as fontes. Você verá algo como: o texto da resposta, seguido de `[Política de reembolso, p. 3]`. O modelo é o `claude-sonnet-5-5`.

```python
import anthropic
client = anthropic.Anthropic()

# Pedaços que vieram da busca (e do reranking). Cada um carrega sua origem.
chunks = [
    {"fonte": "Política de reembolso", "pagina": 3,
     "texto": "O reembolso do plano anual pode ser pedido em até 7 dias corridos após a compra."},
    {"fonte": "Termos de uso", "pagina": 8,
     "texto": "A assinatura é renovada automaticamente a cada 12 meses."},
    {"fonte": "FAQ", "pagina": 1,
     "texto": "O suporte funciona de segunda a sexta, das 9h às 18h."},
]

resp = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=500,
    messages=[{"role": "user", "content": [
        {
            "type": "document",
            # cada pedaço vira um bloco; cada bloco é uma unidade citável
            "source": {"type": "content",
                       "content": [{"type": "text", "text": c["texto"]} for c in chunks]},
            "title": "Base de conhecimento",
            "citations": {"enabled": True},    # liga as citações
        },
        {"type": "text", "text":
         "Responda só com base no documento. Se não estiver nele, diga que não sabe. "
         "Qual o prazo de reembolso do plano anual?"},
    ]}],
)

# A resposta vem em blocos; cada bloco de texto pode ter citações
for bloco in resp.content:
    if bloco.type != "text":
        continue
    print(bloco.text, end="")
    for cit in (bloco.citations or []):
        # content_block_location: start_block_index diz qual pedaço foi usado
        c = chunks[cit.start_block_index]
        print(f" [{c['fonte']}, p. {c['pagina']}]", end="")
print()
```

O código mapeia o índice do bloco de volta ao seu metadado (fonte e página). Por isso é importante guardar a origem de cada pedaço desde o [Chunking](01-chunking.md). Verifique os nomes dos campos da resposta no SDK que você usa.

## Decisões e trade-offs

- **Granularidade:** citação por frase (texto simples) é mais precisa; por pedaço (conteúdo personalizado) é mais simples e fácil de mostrar na interface.
- **Citação nativa ou por prompt:** a nativa dá ponteiros válidos e `cited_text` sem custo de saída; por prompt serve para modelos sem o recurso ou formatos sob seu controle total.
- **Permitir "não sei":** instrua o modelo a recusar quando os trechos não respondem. Citação sem essa regra não impede invenção.
- **Mostrar na interface:** link para o documento, página ou minuto, com o trecho destacado. Citação escondida não serve.
- **Custo:** a documentação informa um pequeno aumento de tokens de entrada por causa do prompt de sistema adicional e do corte dos documentos. Citações funcionam junto com prompt caching, contagem de tokens e batch.

## Erros comuns

- Mostrar a citação mas não verificar se ela sustenta de fato a afirmação (amostre e confira).
- Perder a origem dos pedaços no pipeline, e então só ter "pedaço 12" sem saber de qual documento.
- Misturar documentos com e sem citações habilitadas na mesma requisição.
- Combinar citações com structured outputs e receber erro 400.
- Tentar citar imagens ou PDFs escaneados sem texto extraível.
- Tratar a citação como prova de verdade: ela mostra a base da resposta, mas o documento pode estar errado ou desatualizado.

## Como estudar

1. Leia a página de Citations da documentação da Claude por inteiro.
2. Rode o exemplo acima com 3 pedaços seus, depois acrescente uma pergunta cuja resposta não está em nenhum deles.
3. Observe o que o modelo faz. Se ele inventar, reforce a instrução de "não sei" e repita.

## Conecta com

- [Alucinação](../01-fundamentos/06-alucinacao.md)
- [Chunking](01-chunking.md)
- [RAG multimodal](04-rag-multimodal.md)
- [Reranking](03-reranking.md)

## Fontes

1. Claude Docs. "Citations". https://platform.claude.com/docs/en/build-with-claude/citations (roadmap)
2. Pinecone. "What is Retrieval Augmented Generation (RAG)?". https://www.pinecone.io/learn/retrieval-augmented-generation/
3. Claude Docs. "Vision". https://platform.claude.com/docs/en/build-with-claude/vision
