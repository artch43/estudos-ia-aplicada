---
titulo: RAG multimodal
etapa: 02 · RAG
ordem: 4
resumo: RAG multimodal permite buscar também em áudio, vídeo e imagem, transformando esse conteúdo em algo que o índice entende.
tempo_leitura: 11 min
atualizado_em: 2026-11-29
video: videos/02-rag/rag-multimodal.mp4
---

## Em um parágrafo

<mark>RAG multimodal é fazer a busca funcionar também com conteúdo que não é texto (áudio, vídeo, imagens, slides)</mark>, convertendo-o em texto ou usando modelos que entendem mais de um tipo de mídia. "Multimodal" quer dizer "mais de um modo": texto, som, imagem. Pense numa pessoa que ouve uma gravação e escreve a ata da reunião: a gravação vira texto, e o texto você consegue procurar com Ctrl+F. Boa parte do RAG multimodal é exatamente isso. A outra parte é ensinar o índice a "olhar" para imagens sem precisar escrever a ata.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do RAG multimodal: áudio, vídeo e imagem são convertidos para texto (Whisper para fala, modelo com visão para imagens) ou para embeddings multimodais; tudo entra no mesmo índice, guardando a origem para citar."><defs><marker id="seta-rag-multimodal" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Áudio e vídeo</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">Whisper</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rag-multimodal)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Imagens</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">modelo com visão</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rag-multimodal)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Texto</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">com a origem</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rag-multimodal)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">arquivo, minuto,</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">página</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Índice</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o mesmo do texto</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rag-multimodal)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">mesmo pipeline</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">de busca</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Resposta</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">cita minuto/página</text></svg></figure>

## Por que isso importa

Muito conhecimento não está em texto: reuniões gravadas, podcasts, aulas em vídeo, diagramas, capturas de tela, PDFs escaneados. <mark>Se o seu RAG só lê texto, essas fontes ficam invisíveis</mark>, e a pergunta "o que combinamos sobre o prazo na reunião de março?" simplesmente não tem resposta.

Vamos usar um exemplo ao longo da página. Você tem um canal com 200 episódios de podcast. Quem pergunta não quer uma lista de títulos: quer a resposta e o ponto exato ("episódio 87, minuto 1:23"). Para chegar lá, o áudio precisa virar algo que o índice entende, e cada pedaço precisa lembrar de onde veio.

## Como funciona

Há três abordagens, que podem ser combinadas. Vá da mais simples para a mais sofisticada: quase sempre a primeira resolve.

![Três trilhas que terminam no mesmo índice. 1: o áudio episodio-87.mp3 passa pelo Whisper e vira texto com tempo (0:00-1:23 e 1:23-2:20). 2: um slide em PNG é descrito por um modelo com visão e a descrição vira texto. 3: o mesmo slide vira um vetor por um modelo de embedding multimodal. No fim, um único índice guarda texto + vetor + origem (arquivo, minuto ou página).](./img/multimodal-tres-caminhos.png)

### 1. Converter para texto antes de indexar

<mark>É a abordagem mais simples e a recomendada como ponto de partida</mark>: você transforma tudo em texto, e o resto do pipeline (chunking, embeddings, busca, reranking) continua exatamente igual. Passo a passo, com o episódio 87:

1. **Transcrever o áudio.** Um modelo de reconhecimento de fala ouve o arquivo e devolve texto. O Whisper, da OpenAI, é um modelo de código aberto (licença MIT, no código e nos pesos) feito para isso. Ele lê o áudio em janelas deslizantes de 30 segundos e devolve uma lista de trechos curtos, cada um com `start`, `end` (em segundos) e `text` [1][2].
2. **Juntar os trechos em pedaços maiores.** Trechos de 3 a 10 segundos são pequenos demais para uma busca boa. Você agrupa trechos vizinhos em blocos de cerca de 1 minuto, guardando o início do primeiro e o fim do último.
3. **Guardar a origem.** Cada bloco carrega o nome do arquivo e o intervalo de tempo.
4. **Seguir o pipeline normal.** Embedding, índice, busca.

O resultado do exemplo (a etapa de agrupamento, com trechos no formato do Whisper e conteúdo inventado):

```
episodio-87.mp3 0:00-1:23 | Bem-vindos ao episódio 87. Hoje falamos sobre o prazo de entrega do projeto. Na reunião de março, combinamos entregar em 15 de abril.
episodio-87.mp3 1:23-2:20 | Depois discutimos o orçamento. E por fim, os próximos passos.
```

Quando alguém perguntar "qual foi o prazo combinado em março?", a busca devolve o primeiro bloco, e a resposta pode dizer "episódio 87, 0:00" com um link para esse ponto do áudio.

O Whisper existe em tamanhos, de `tiny` a `large`: os maiores são mais precisos e mais lentos. O `turbo` é uma versão otimizada, mais rápida e com perda mínima de precisão [1]. Há modelos só para inglês e multilíngues. Memória e velocidade variam com o seu hardware, então teste.

Para imagens e quadros de vídeo, o truque é o mesmo: um modelo com visão escreve uma descrição, e você indexa a descrição.

1. Extraia o quadro (por exemplo, um slide do vídeo a cada N segundos).
2. Peça a um modelo com visão que transcreva todo o texto visível e explique gráficos e tabelas.
3. Indexe a descrição, guardando junto o arquivo e o tempo ou a página.

PDFs escaneados seguem o mesmo caminho: OCR (leitura de texto em imagem) ou um modelo com visão.

**Mas e se a transcrição errar?** Vai errar, de vez em quando, principalmente com nomes próprios, siglas e números. <mark>Erro de transcrição vira erro de busca</mark>: se o Whisper escrever "Anthropic" de outro jeito, a pergunta com o nome certo pode não encontrar nada (a [busca híbrida](06-busca-hibrida-bm25.md) ajuda aqui, mas não resolve tudo). Por isso, revise uma amostra, sobretudo no vocabulário do seu domínio.

A vantagem desta abordagem: é fácil de montar e de depurar, porque você pode ler o texto gerado. <mark>A desvantagem: a conversão perde informação</mark> (tom de voz, o layout de uma tabela, o que uma foto mostra além do texto).

### 2. Embeddings multimodais

Lembre que embedding é o "endereço num mapa de significados" ([Embeddings](../01-fundamentos/08-embeddings.md)). <mark>Um modelo de embedding multimodal coloca texto e imagem **no mesmo mapa**</mark>. Assim, a pergunta "gráfico de vendas por trimestre" fica perto, no mapa, do próprio gráfico, sem passar por uma descrição escrita.

O CLIP, da OpenAI (2021), é a referência clássica. Ele foi treinado com imagens e textos da internet para ligar cada imagem ao texto que a acompanhava. A própria OpenAI reporta os limites: contar objetos e estimar distâncias fica perto do chute, tarefas muito finas ficam atrás de modelos especializados, e o desempenho em OCR é descrito como "misto" [3]. Por isso o CLIP puro não é bom para páginas com muito texto ou tabelas.

Hoje há modelos de produção. A documentação da Claude lista, entre os modelos da Voyage, modelos multimodais que vetorizam texto, imagens e vídeos intercalados, ou imagens ricas em conteúdo (capturas de PDF, slides, tabelas, figuras). A Anthropic não tem modelo de embedding próprio: a documentação indica a Voyage como uma opção entre vários provedores [4].

O custo da simplicidade: você perde a legibilidade. Se a busca trouxe a imagem errada, é mais difícil descobrir por quê do que ao ler uma descrição.

### 3. Recuperar a imagem e mostrar ao modelo gerador

Nas abordagens 1 e 2, a busca só **acha** o item. Na hora de responder, você pode entregar o original ao modelo. A Claude API aceita imagens em blocos `image`, enviadas em base64, por URL ou por `file_id` do Files API (envie uma vez e referencie várias). Assim a resposta final preserva o detalhe visual que nenhuma descrição capturou. A documentação recomenda colocar as imagens antes do texto da pergunta [5].

Dois cuidados práticos, ambos da documentação de visão [5]:

- **Custo em tokens.** A imagem é cortada em blocos, e cada bloco é um token visual: quanto maior a imagem, mais tokens. Uma imagem de 1000×1000 px custa cerca de 1.296 tokens. Imagens maiores que o limite do modelo são reduzidas antes de processar.
- **Limites e erros.** São aceitos JPEG, PNG, GIF e WebP, com limites de tamanho e de quantidade por requisição. Imagens pequenas, giradas ou de baixa qualidade podem gerar erros de interpretação, e contagem de objetos é aproximada.

### Metadados tornam a fonte citável

Para áudio e vídeo, guarde com cada pedaço o arquivo e o intervalo de tempo. Para imagens e PDFs, a página. <mark>Sem isso, a resposta não consegue apontar "episódio 87, 0:00"</mark>. Esse é o elo com [Citações](07-citacoes.md): quem cita é o seu código, convertendo o pedaço recuperado de volta em arquivo e minuto.

## Na prática

### Sem código

Faça a "transcrição" na mão. Escolha um áudio ou vídeo de uns 3 minutos (um trecho de podcast, por exemplo) e ouça anotando, a cada minuto, o minuto de início e uma frase com o que foi dito. Cada linha da sua anotação é um pedaço com origem: "episódio, 1:00 a 2:00, texto".

Depois teste a descrição de imagens: envie um slide ou um gráfico (um print serve) para um chat com visão, como o claude.ai, e peça "Descreva esta imagem para fins de busca: transcreva todo texto visível e explique o que mostram gráficos e tabelas". Repare que o texto da descrição pode ser indexado e procurado, algo que a busca por palavras não faz dentro de uma imagem.

### Com código

#### Transcrever e montar pedaços com tempo

O código abaixo transcreve um áudio com o Whisper e junta os trechos em blocos de cerca de 1 minuto, guardando início e fim. A saída do agrupamento está acima. A sintaxe do Whisper segue o README e o `transcribe.py` [1][2].

> ⚠ Precisa de `ffmpeg` instalado e do download do modelo. Código conferido com a documentação oficial, mas a parte do Whisper não foi executada.

```python
# pip install openai-whisper   (precisa do ffmpeg instalado no sistema)
import whisper

model = whisper.load_model("turbo")   # modelo multilíngue, o padrão do README

def transcrever(caminho: str) -> list[dict]:
    r = model.transcribe(caminho, language="pt")   # "pt" = português
    return list(r["segments"])   # trechos curtos, cada um com "start", "end" (s) e "text"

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

Cada item de `chunks` está pronto para o embedding e para o índice, já com a origem.

#### Descrever uma imagem para indexar

Para um slide ou diagrama, o código envia o PNG ao `claude-sonnet-5-5` e devolve uma descrição em texto que você indexa normalmente. A estrutura do bloco `image` vem da documentação de visão [5].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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

Guarde o resultado junto com a origem (`{"fonte": "slides.pdf", "pagina": 12, "texto": descricao}`) e siga o pipeline normal.

## Decisões e trade-offs

| Abordagem | Quando |
|---|---|
| Converter para texto | Ponto de partida: falas, aulas, reuniões, slides com muito texto |
| Embedding multimodal | O visual importa e descrever perde informação: fotos de produto, gráficos, páginas com layout complexo |
| Enviar a imagem ao gerador | A resposta depende de detalhe visual |

- **Combine, não escolha.** É comum indexar a descrição em texto (para leitura e BM25) e também o vetor multimodal (para a busca visual), e enviar a imagem original ao gerador.
- **Custo:** transcrever e descrever mídia em volume é pesado. Rode em segundo plano (fila, [batch](../05-custo-e-latencia/05-batch.md)), não na requisição do usuário.
- **Qualidade da transcrição:** o modelo maior do Whisper dá mais precisão; o `turbo` ou o `small` servem para grande volume. Teste com amostras reais, com nomes próprios e jargão.
- **Chunking de transcrição:** cortar por janela de tempo é simples; cortar por mudança de assunto costuma dar pedaços melhores ([Chunking](01-chunking.md)).
- **Quadros de vídeo:** não descreva todos. Escolha um quadro a cada N segundos ou quando a cena muda; senão o custo explode e o índice enche de descrições repetidas.
- **Imagens:** consulte os limites de tamanho e quantidade na documentação antes de planejar um lote grande [5].

## Erros comuns

- Indexar a transcrição sem os tempos e depois não conseguir citar o minuto.
- Descrever imagens com prompt genérico e perder o texto visível, que é o que mais se pesquisa.
- Usar CLIP puro para documentos de texto denso ou tabelas.
- Tentar citar a imagem diretamente: o recurso de citações da Claude API cita texto, não imagens (e não cita PDF escaneado sem texto extraível) [6]. Cite a descrição, a transcrição ou a página.
- Trocar de modelo de embedding multimodal sem reindexar: vetores de modelos diferentes vivem em mapas diferentes.

## Resumo para fixar

- RAG multimodal = fazer áudio, vídeo e imagem entrarem no mesmo índice de busca que o texto.
- O caminho mais simples é converter para texto (Whisper para fala, modelo com visão para imagens) e seguir o pipeline normal.
- Embeddings multimodais colocam texto e imagem no mesmo mapa, mas perdem a legibilidade e têm limites (o CLIP é fraco em texto denso).
- Para a resposta final, você pode enviar a imagem original ao modelo; imagens custam tokens.
- Guarde sempre a origem (arquivo, minuto, página) em cada pedaço: é o que permite citar.

## Para ir além

- **Tamanhos do Whisper.** O `tiny` tem 39 milhões de parâmetros e é cerca de 10 vezes mais rápido que o maior; o `large` tem 1,55 bilhão; o `turbo` (809 milhões) é uma versão otimizada do `large-v3`, cerca de 8 vezes mais rápido que o `large` numa GPU A100 com fala em inglês [1].
- **Como o CLIP aprende.** Dada uma imagem, ele aprende a identificar qual entre 32.768 textos sorteados era o que a acompanhava [3].
- **Embeddings multimodais da Voyage.** O `voyage-multimodal-3.5` vetoriza texto, imagens e vídeos intercalados e aceita 1024 (padrão), 256, 512 ou 2048 dimensões; o `voyage-multimodal-3` é para imagens ricas em conteúdo. Ambos usam `multimodal_embed()` em vez de `embed()` [4].
- **Conta de tokens visuais.** A imagem é cortada em blocos de 28 por 28 pixels, e cada bloco é um token: `⌈largura/28⌉ × ⌈altura/28⌉`. Assim, 200×200 px dá 64 tokens e 1092×1092 dá 1.521. Em nov/2026, o limite é de 2.576 px e 4.784 tokens visuais para modelos 4.7 em diante, e de 1.568 px e 1.568 tokens para os demais [5].
- **Limites de imagem.** Até 8000×8000 px e 10 MB (base64) por imagem na Claude API; no máximo 100 imagens por requisição em modelos de janela de 200 mil tokens e 600 nos outros [5].

## Como estudar

1. Leia o README do Whisper, a página do CLIP e a documentação de visão da Claude [1][3][5].
2. Assista a um dos vídeos abaixo para ver o panorama do multimodal.
3. Exercício: transcreva um áudio seu de 10 minutos e gere pedaços de 1 minuto com o minuto de origem. Resultado esperado: uma lista de uns 10 pedaços, cada um com fonte e intervalo.
4. Pergunte algo cuja resposta está no áudio e confira se o pedaço certo volta, com o minuto correto.

## Vídeos para estudar

- **"Intro to multimodal RAG systems"**, canal Google Cloud Tech, cerca de 10 minutos, em inglês. Introdução a sistemas de RAG multimodal. Para ter o panorama antes de montar o seu. https://www.youtube.com/watch?v=fownOApoL-A
- **"What is Multimodal RAG? Unlocking LLMs with Vector Databases"**, canal IBM Technology, cerca de 11 minutos, em inglês. Apresenta o RAG multimodal e o papel dos bancos vetoriais. Para quem quer uma visão conceitual curta. https://www.youtube.com/watch?v=anLahYrEFiQ
- **"Whisper OpenAI: Guia Completo de Transcrição com Inteligência Artificial (vídeo e áudio)"**, canal Otávio Miranda, cerca de 70 minutos, em português. Guia sobre transcrição de áudio e vídeo com o Whisper. Para quem quer praticar a etapa 1 em português. https://www.youtube.com/watch?v=y15070biffg

## Conecta com

- [Chunking](01-chunking.md)
- [Busca vetorial](05-busca-vetorial.md)
- [Citações](07-citacoes.md)
- [Embeddings](../01-fundamentos/08-embeddings.md)
- [Batch](../05-custo-e-latencia/05-batch.md): para processar mídia em volume sem travar o usuário.

## Fontes

1. OpenAI. "Whisper". https://github.com/openai/whisper (roadmap)
2. OpenAI. Código de `transcribe()` (retorno com `segments`, `start`, `end`, `text`). https://github.com/openai/whisper/blob/main/whisper/transcribe.py
3. OpenAI. "CLIP: Connecting text and images". https://openai.com/index/clip/ (roadmap)
4. Claude Docs. "Embeddings" (modelos multimodais da Voyage). https://platform.claude.com/docs/en/build-with-claude/embeddings
5. Claude Docs. "Vision". https://platform.claude.com/docs/en/build-with-claude/vision (roadmap)
6. Claude Docs. "Citations" (limitações com imagens e PDFs escaneados). https://platform.claude.com/docs/en/build-with-claude/citations
