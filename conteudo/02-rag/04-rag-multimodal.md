---
titulo: RAG multimodal
etapa: 02 · RAG
ordem: 4
resumo: RAG multimodal permite buscar também em áudio, vídeo e imagem, transformando esse conteúdo em algo que o índice entende.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

RAG multimodal é fazer a busca funcionar também com conteúdo que não é texto (áudio, vídeo, imagens, slides), convertendo-o em texto ou usando modelos que entendem mais de um tipo de mídia.

"Multimodal" quer dizer "mais de um modo": texto, som, imagem. Pense numa pessoa que ouve uma gravação e escreve a ata: a gravação vira texto, e o texto você consegue procurar com Ctrl+F. Boa parte do RAG multimodal é isso.

## Por que isso importa

Muito conhecimento não está em texto: reuniões gravadas, podcasts, aulas em vídeo, diagramas, capturas de tela. Se o seu RAG só lê texto, essas fontes ficam invisíveis. A pergunta "o que combinamos sobre o prazo na reunião de março?" não tem resposta.

Exemplo: um canal com 200 episódios. Quem pergunta quer a resposta e o ponto exato ("episódio 87, minuto 14:32"), não uma lista de títulos.

## Como funciona

Há três abordagens, que podem ser combinadas. Vá da mais simples para a mais sofisticada.

### 1. Converter para texto antes de indexar

O resto do pipeline (chunking, embeddings, busca, reranking) continua igual.

- **Áudio e vídeo:** transcrever (reconhecimento de fala). O Whisper, da OpenAI, é um modelo de código aberto para isso. Existem tamanhos de tiny (39 milhões de parâmetros) a large (1,55 bilhão); o `turbo` (809 milhões) é uma versão otimizada do large-v3, mais rápida com perda mínima de precisão. Os modelos multilíngues reconhecem vários idiomas (confira a lista no repositório). Ele processa o áudio em janelas de 30 segundos.
- **Imagens e quadros de vídeo:** pedir a um modelo com visão que descreva a imagem e transcreva o texto visível (slides, gráficos). Você indexa a descrição.
- **PDFs escaneados e diagramas:** OCR (leitura de texto em imagem) ou modelo com visão.

A vantagem: é fácil de montar e de depurar, porque você pode ler o texto gerado. A desvantagem: a conversão perde informação (o tom de voz, o layout de uma tabela), e erro de transcrição vira erro de busca.

### 2. Embeddings multimodais

Lembre que embedding é o "endereço num mapa de significados". Um modelo multimodal coloca imagem e texto no mesmo mapa. Assim, uma pergunta em texto pode encontrar uma imagem diretamente.

O CLIP, da OpenAI, é a referência clássica: foi treinado com pares de imagem e legenda da internet e aprendeu a ligar cada imagem ao texto que a descreve. A OpenAI reporta limites, como fraco desempenho em tarefas como contar objetos e sensibilidade à forma como o texto de consulta é escrito.

Hoje há modelos de produção. A Voyage lista o `voyage-multimodal-3.5`, que cria vetores para texto, imagens e vídeos intercalados, e o `voyage-multimodal-3`, voltado a imagens ricas em conteúdo (capturas de PDFs, slides, tabelas, figuras). Eles usam `multimodal_embed()` em vez de `embed()`.

### 3. Recuperar a imagem e mostrar ao modelo

Você acha a imagem pela busca e, ao responder, envia a imagem original ao modelo gerador. A Claude API aceita imagens em blocos do tipo `image` (base64, URL ou arquivo enviado). Assim a resposta final preserva o detalhe visual.

### Metadados tornam a fonte citável

Para áudio e vídeo, guarde com cada pedaço o arquivo e o intervalo de tempo (início e fim). Para imagens e PDFs, a página. Sem isso, a resposta não consegue apontar "minuto 14:32" (veja [Citações](07-citacoes.md)).

## Na prática

O código abaixo transcreve um áudio com o Whisper e junta os trechos em blocos de cerca de 1 minuto, guardando início e fim. Você verá uma lista de pedaços prontos para o chunking e a indexação, cada um com o minuto de origem. Precisa do `ffmpeg` instalado.

```python
# pip install openai-whisper
import whisper

model = whisper.load_model("turbo")   # modelo multilíngue

def transcrever(caminho: str) -> list[dict]:
    r = model.transcribe(caminho, language="pt")   # "pt" = português
    return r["segments"]   # trechos curtos, cada um com "start", "end" (segundos) e "text"

def chunks_de_audio(arquivo: str, segmentos: list[dict], janela_s: int = 60):
    chunks, atual, ini = [], [], None
    for s in segmentos:
        if ini is None:
            ini = s["start"]                 # onde este bloco começa
        atual.append(s["text"].strip())
        if s["end"] - ini >= janela_s:       # fechou ~1 minuto: guarda o bloco
            chunks.append({"fonte": arquivo, "inicio_s": ini, "fim_s": s["end"],
                           "texto": " ".join(atual)})
            atual, ini = [], None
    if atual:                                # sobra do final
        chunks.append({"fonte": arquivo, "inicio_s": ini, "fim_s": segmentos[-1]["end"],
                       "texto": " ".join(atual)})
    return chunks
```

Para uma imagem (slide, diagrama), peça a descrição a um modelo com visão. O código envia o PNG ao `claude-sonnet-5-5` e retorna um texto que você indexa normalmente.

```python
import anthropic, base64
client = anthropic.Anthropic()

def descrever_imagem(caminho_png: str) -> str:
    # a API recebe a imagem como texto em base64
    dados = base64.standard_b64encode(open(caminho_png, "rb").read()).decode()
    r = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=600,
        messages=[{"role": "user", "content": [
            {"type": "image",
             "source": {"type": "base64", "media_type": "image/png", "data": dados}},
            {"type": "text", "text":
             "Descreva esta imagem para fins de busca: transcreva todo texto visível "
             "e explique o que gráficos, tabelas ou diagramas mostram."},
        ]}],
    )
    return r.content[0].text
```

## Decisões e trade-offs

| Abordagem | Quando |
|---|---|
| Converter para texto | Ponto de partida: falas, aulas, reuniões, slides com muito texto |
| Embedding multimodal | O visual importa e descrever perde informação: fotos de produto, gráficos, páginas com layout complexo |
| Enviar a imagem ao gerador | A resposta depende de detalhe visual |

- **Custo:** transcrever e descrever mídia em volume é pesado. Rode em segundo plano (fila, batch), não na requisição do usuário.
- **Qualidade:** use o modelo maior do Whisper quando a precisão importa e o `turbo` ou `small` para grande volume. Teste com amostras reais, com nomes próprios e jargão.
- **Chunking de transcrição:** cortar por janela de tempo é simples; cortar por mudança de assunto costuma dar pedaços melhores.
- **Imagens:** consulte os limites de tamanho e quantidade na documentação de visão antes de planejar em lote.

## Erros comuns

- Indexar a transcrição sem os tempos e depois não conseguir citar o minuto.
- Confiar na transcrição sem revisar nomes, siglas e números.
- Descrever imagens com prompt genérico e perder o texto visível, que é o que mais se pesquisa.
- Usar CLIP puro para documentos de texto denso ou tabelas.
- Tentar citar a imagem diretamente: o recurso de citações da Claude API cita texto, não imagens (e não cita PDF escaneado sem texto extraível). Cite a descrição, a transcrição ou a página.
- Processar tudo de forma síncrona e estourar o tempo limite.

## Como estudar

1. Leia o README do Whisper, a página do CLIP e a documentação de visão da Claude.
2. Transcreva um áudio seu de 10 minutos e gere pedaços com minuto de origem.
3. Pergunte algo cuja resposta está no áudio e confira se o pedaço certo volta, com o minuto correto.

## Conecta com

- [Chunking](01-chunking.md)
- [Busca vetorial](05-busca-vetorial.md)
- [Citações](07-citacoes.md)
- [Embeddings](../01-fundamentos/08-embeddings.md)

## Fontes

1. OpenAI. "Whisper". https://github.com/openai/whisper (roadmap). O retorno de `transcribe()` (com `segments`, cada um com `start`, `end` e `text`) está em https://github.com/openai/whisper/blob/main/whisper/transcribe.py
2. OpenAI. "CLIP: Connecting text and images". https://openai.com/index/clip/ (roadmap)
3. Claude Docs. "Vision". https://platform.claude.com/docs/en/build-with-claude/vision (roadmap)
4. Claude Docs. "Embeddings" (modelos multimodais da Voyage). https://platform.claude.com/docs/en/build-with-claude/embeddings
5. Claude Docs. "Citations" (limitações com imagens e PDFs escaneados). https://platform.claude.com/docs/en/build-with-claude/citations
