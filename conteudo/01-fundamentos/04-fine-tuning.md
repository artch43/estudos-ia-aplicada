---
titulo: Fine-tuning
etapa: 01 · Fundamentos
ordem: 4
resumo: Fine-tuning treina o modelo com seus exemplos para mudar comportamento e formato; não é o caminho certo para ensinar fatos que mudam, e quase sempre vem depois de prompt e RAG.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/fine-tuning.mp4
---

## Em um parágrafo

Fine-tuning (ajuste fino) é continuar o treino de um modelo que já sabe muita coisa, usando exemplos seus. É como mandar um profissional experiente fazer um curso curto na sua empresa: ele não aprende o mundo de novo, só passa a trabalhar do seu jeito. <mark>Serve para mudar comportamento, não para manter conhecimento atualizado</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da escada de decisão: primeiro prompt, depois RAG para conhecimento, e fine-tuning só para comportamento e formato que o prompt não consegue; em todos os degraus, meça com eval."><defs><marker id="seta-fine-tuning" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="162.0" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="81.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Prompt</text><text x="81.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">primeiro degrau</text><line x1="164.0" y1="52.0" x2="184.0" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fine-tuning)"/><rect x="186.0" y="20" width="162.0" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="267.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">RAG</text><text x="267.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">conhecimento novo</text><line x1="350.0" y1="52.0" x2="370.0" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fine-tuning)"/><line x1="267.0" y1="84" x2="267.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="267.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">fatos que mudam</text><text x="267.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">entram pela busca</text><rect x="372.0" y="20" width="162.0" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="453.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Fine-tuning</text><text x="453.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">comportamento</text><line x1="536.0" y1="52.0" x2="556.0" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-fine-tuning)"/><line x1="453.0" y1="84" x2="453.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="453.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">estilo e formato,</text><text x="453.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não fatos novos</text><rect x="558.0" y="20" width="162.0" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="639.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Eval</text><text x="639.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">mede cada degrau</text></svg></figure>

## Por que isso importa

Existe uma tentação comum: "o modelo não conhece a nossa empresa, vamos treiná-lo com os documentos". Isso costuma dar errado. É como pedir a alguém que decore o manual inteiro: na hora de usar, ele mistura trechos e inventa com confiança. Os documentos mudam toda semana, e cada mudança exigiria um novo treino.

Fine-tuning resolve outro tipo de problema: o modelo sabe o que fazer, mas não consistentemente. Você precisa que ele sempre responda num formato rígido, num tom de marca, ou que classifique milhares de itens com um modelo pequeno e barato, com qualidade próxima à de um grande.

Saber a diferença entre os dois problemas (<mark>falta de conhecimento versus falta de consistência</mark>) evita meses de trabalho no caminho errado.

## Como funciona

### A escada: prompt, RAG, fine-tuning

Pense em três degraus, do mais barato ao mais caro. No primeiro, você escreve um bom prompt (veja [Prompting](03-prompting.md)). No segundo, usa RAG (busca documentos relevantes e os entrega ao modelo junto com a pergunta). No terceiro, treina o modelo.

A documentação da OpenAI descreve um ciclo de otimização: escrever evals (testes automáticos) para medir uma linha de base, usar prompt engineering para adicionar contexto e instruções, rodar os evals em dados representativos, e só então, para alguns casos, fazer fine-tuning, ajustando prompt ou dados e repetindo [1]. O roadmap resume a ordem prática: <mark>primeiro prompt, depois RAG, e só então fine-tuning quando volume e custo justificam</mark>.

![Escada de três degraus, do mais barato ao mais caro, cada um ligado ao problema que resolve. O classificador de tickets (cobranca, bug, duvida, cancelamento) que erra o formato usa prompt com exemplos, em minutos e sem treino. O chatbot que não sabe o manual da empresa usa RAG, buscando documentos e colocando no prompt, em dias. Se o modelo sabe, mas o prompt não segura o formato ou o tom, vem o fine-tuning, treinando com centenas de exemplos, em semanas.](./img/escada-prompt-rag-finetuning.png)

Uma pergunta ajuda a escolher o degrau:

- **Faltou conhecimento (fatos, documentos, dados recentes)?** Use RAG.
- **Faltou comportamento (formato, tom, critério de decisão)?** Tente prompt com exemplos; se não bastar, fine-tuning.

### O que acontece por dentro, passo a passo

Um modelo de linguagem é, no fundo, uma enorme tabela de números chamados **pesos** (ou parâmetros). Durante o treino original, esses números foram ajustados bilhões de vezes para o modelo acertar o próximo token de muito texto. Fine-tuning repete esse processo, em escala muito menor, com os seus exemplos. Em quatro passos:

1. **Reunir exemplos.** Cada exemplo é um par "entrada, saída certa". Para o classificador de tickets: ("Ticket: fui cobrado duas vezes", "cobranca").
2. **Separar uma parte para avaliação** que o modelo nunca verá no treino (senão você mede memória, não aprendizado).
3. **Treinar.** O modelo tenta responder a cada entrada; compara com a saída certa; calcula o erro; e ajusta levemente os pesos para errar menos. Repete isso por algumas passadas (as *épocas*) sobre os dados.
4. **Avaliar** no conjunto separado e comparar com o prompt sem treino. Só vale a pena se a nota melhorar de forma clara.

<mark>O que fica no modelo depois disso é uma tendência de comportamento, não uma biblioteca de fatos</mark> que você possa consultar. É por isso que <mark>treinar com documentos não substitui RAG</mark>: o modelo pode absorver o estilo do texto sem guardar de forma confiável o conteúdo.

### Tipos de fine-tuning

Segundo o guia da OpenAI [1], os dois jeitos mais usados são:

| Método | Como funciona | Bom para |
|---|---|---|
| Supervised fine-tuning (SFT) | Treina com exemplos de respostas corretas | Classificação, formatos específicos, corrigir falhas de seguir instrução |
| Direct preference optimization (DPO) | Treina com uma resposta boa e uma ruim para o mesmo prompt | Tom e estilo, foco de um resumo |

Os dados vão num arquivo JSONL (um exemplo por linha) enviado ao provedor, que cria o "job" de treino; depois você avalia o resultado.

### Prompt versus fine-tuning, em números e em custo

Chip Huyen estima, em um texto de 2023, que um prompt equivale a cerca de 100 exemplos; com mais exemplos que isso, o fine-tuning tende a superar o prompt, embora varie por tarefa e modelo. Outro argumento é custo: o fine-tuning pode mover instruções para dentro do modelo, encurtando o prompt. No exemplo dela, cortar 1.000 tokens de prompt em 1 milhão de previsões economizaria cerca de US$ 2 mil com o gpt-3.5-turbo da época [4]. São números de 2023 e de um modelo antigo: servem para mostrar a lógica, não para estimar o seu custo hoje. (Sobre o que é um token, veja [Tokens](01-tokens.md).)

Uma conta simples de fazer com os seus números: tokens de prompt economizados por chamada, vezes o preço por token de entrada, vezes o número de chamadas por mês. Compare com o custo de montar dados, treinar, avaliar e manter o modelo ajustado.

### Fine-tuning completo e PEFT

Um modelo grande tem bilhões de "botões" internos (os parâmetros). Treinar todos eles é caro, como reformar a casa inteira para trocar uma cortina. Os métodos de **PEFT** (parameter-efficient fine-tuning) treinam só uma parcela pequena de parâmetros extras, com custo de computação e armazenamento muito menor e desempenho comparável ao do fine-tuning completo, segundo a Hugging Face [2].

### LoRA: o "adesivo" sobre o modelo

O método mais usado é o **LoRA** (low-rank adaptation). A intuição: em vez de mexer nos botões originais (os pesos, chamados W), você os congela e adiciona um "adesivo" pequeno por cima, formado por duas tabelas de números pequenas, B e A. O resultado é W' = W + B·A: o original mais a correção.

Vamos fazer a conta para uma tabela de pesos de 4096 x 4096 (um tamanho típico de camada). Veja o cálculo em Python:

```
cheia: 16,777,216  LoRA r=8: 65,536  (0.39%)
  r= 1:     8,192 parâmetros (0.05%)
  r= 4:    32,768 parâmetros (0.20%)
  r= 8:    65,536 parâmetros (0.39%)
  r=16:   131,072 parâmetros (0.78%)
  r=64:   524,288 parâmetros (3.12%)
```

Por que sai tão barato? Uma atualização completa mexeria nos 4096 x 4096 = 16.777.216 números. Com o LoRA, A tem tamanho r x 4096 e B tem 4096 x r, então são 2 x 4096 x r números. O **rank** r é o tamanho do adesivo: quanto menor, menos parâmetros e menos "capacidade de mudança". Com r = 8, são 65.536 parâmetros, cerca de 0,39% [3].

![Diagrama do LoRA como um adesivo sobre o modelo. Uma tabela grande W, de 4096 x 4096 números (16.777.216), aparece congelada em cinza. Ao lado, duas tabelas finas em dourado, B (4096 x 8) e A (8 x 4096), são as únicas treináveis. Uma soma mostra W' = W + B·A, o modelo ajustado. Legenda: com r = 8 são 65.536 números treináveis, cerca de 0,39% do total. O desenho está fora de escala.](./img/lora-adesivo.png)

O LoRA reduz muito os parâmetros treináveis e a memória de GPU necessária. Existe ainda o **QLoRA**, que guarda o modelo base com menos precisão (quantização) para caber em GPUs menores. Depois do treino, o adaptador pode ser fundido nos pesos base, sem custo extra de inferência [3].

Mas e se eu quiser vários comportamentos? Como o adaptador é pequeno, dá para guardar um por tarefa e trocá-los sobre o mesmo modelo base, em vez de manter cópias inteiras do modelo. Isso é uma consequência direta do tamanho do adaptador.

### Disponibilidade muda

O que você pode ajustar depende do provedor e muda rápido. Em nov/2026, a OpenAI lista alguns modelos da família GPT-4.1 como ajustáveis e informa que sua plataforma de fine-tuning está sendo descontinuada: não aceita novos usuários [1]. Com modelos de pesos abertos e PEFT, você controla o processo, mas precisa de GPU e de operação própria. Para modelos Claude, a API da Anthropic não oferece fine-tuning; quando existe, ele vem por plataformas de nuvem parceiras (o Amazon Bedrock já ofereceu para o Claude 3 Haiku). Confira a documentação do provedor antes de planejar.

## Na prática

### Sem código

Teste o que o fine-tuning tenta conseguir só com prompt. Num chat (como o claude.ai), peça a classificação de tickets como "cobranca", "bug", "duvida" ou "cancelamento" sem exemplos e veja se o formato da resposta varia. Depois repita colando cinco exemplos já classificados antes do ticket novo e compare a consistência.

<mark>Se o prompt com exemplos já dá o formato e o tom que você quer, você não precisa de fine-tuning</mark>. Para a pergunta "o modelo sabe a política da minha empresa?", cole o trecho da política na conversa e pergunte de novo: isso é o que o RAG automatiza, e é o caminho certo para fatos.

### Com código

Antes de treinar qualquer coisa, a parte que mais decide o resultado é o dado. O script abaixo (Python, sem bibliotecas externas) faz o trabalho de preparação: remove exemplos duplicados, separa treino e avaliação antes de treinar, confere que não há vazamento e escreve o JSONL.

```python
import json, random

tickets = [
 ("fui cobrado duas vezes","cobranca"),("quero cancelar meu plano","cancelamento"),
 ("o botão exportar não funciona","bug"),("como troco a senha","duvida"),
 ("fatura com valor errado","cobranca"),("app fecha sozinho","bug"),
 ("onde vejo meu histórico","duvida"),("cancelem minha conta","cancelamento"),
 ("fui cobrado duas vezes","cobranca"),   # duplicado de propósito
 ("tela branca ao logar","bug"),
]
def linha(t, c):
    return {"messages":[{"role":"user","content":f"Ticket: {t}"},
                        {"role":"assistant","content":c}]}

# 1) remove duplicados
vistos, unicos = set(), []
for t, c in tickets:
    if t not in vistos:
        vistos.add(t); unicos.append((t, c))
print("exemplos:", len(tickets), "-> sem duplicados:", len(unicos))

# 2) separa treino e avaliação ANTES de treinar
random.seed(0); random.shuffle(unicos)
corte = int(len(unicos) * 0.7)
treino, aval = unicos[:corte], unicos[corte:]
print("treino:", len(treino), "avaliação:", len(aval))
assert not ({t for t,_ in treino} & {t for t,_ in aval}), "vazamento!"

# 3) escreve o JSONL (um objeto por linha) e valida cada linha
with open("treino.jsonl","w") as f:
    for t, c in treino:
        f.write(json.dumps(linha(t,c), ensure_ascii=False)+"\n")
for l in open("treino.jsonl"):
    obj = json.loads(l)
    assert [m["role"] for m in obj["messages"]] == ["user","assistant"]
print(open("treino.jsonl").readline().strip())
```

Saída:

```
exemplos: 10 -> sem duplicados: 9
treino: 6 avaliação: 3
{"messages": [{"role": "user", "content": "Ticket: cancelem minha conta"}, {"role": "assistant", "content": "cancelamento"}]}
```

Atenção: a terceira linha acima mostra o formato típico de SFT para chat (a pergunta do usuário e a resposta que você quer ensinar). O formato exato muda por provedor, então confira o schema do seu. Com 9 exemplos isso é só uma demonstração do mecanismo; um treino de verdade usa centenas de exemplos [4].

Agora o treino de um LoRA em um modelo aberto, com a biblioteca PEFT da Hugging Face. O trecho segue a documentação oficial [3]. Ele mostra quantos parâmetros serão treinados (uma fração minúscula do total).

> ⚠ Precisa de GPU e das bibliotecas `peft` e `torch`. Código conferido com a documentação oficial, mas não executado.

```python
from transformers import AutoModelForCausalLM
from peft import LoraConfig, get_peft_model

# Carrega o modelo base, de pesos abertos (escolha um que caiba na sua GPU)
base_model = AutoModelForCausalLM.from_pretrained("NOME_DO_MODELO_BASE")

config = LoraConfig(
    r=8,                                  # tamanho do "adesivo" (menor = menos parâmetros)
    lora_alpha=16,                        # intensidade da correção: lora_alpha / r
    target_modules=["q_proj", "v_proj"],  # partes do modelo (atenção) que recebem o LoRA
    bias="none",                          # não treina os termos de viés
)
modelo = get_peft_model(base_model, config)  # coloca os adesivos no modelo
modelo.print_trainable_parameters()       # mostra quantos parâmetros serão treinados

# ... treine `modelo` como treinaria o modelo base (Trainer, por exemplo) ...

# Depois do treino, funde o adaptador nos pesos para inferência sem latência extra
modelo_final = modelo.merge_and_unload()
```

Os nomes em `target_modules` dependem da arquitetura; consulte a documentação do modelo.

Um roteiro mínimo e honesto: (1) tenha um conjunto de avaliação fixo; (2) meça o prompt com exemplos; (3) só se a nota não satisfizer, junte centenas de exemplos de qualidade; (4) treine e compare com o mesmo conjunto de avaliação.

## Decisões e trade-offs

- **Quando faz sentido:** formato ou tom que o prompt não segura; tarefa repetitiva em alto volume em que um modelo menor ajustado substitui um maior; prompts muito longos que podem ser "absorvidos" pelo modelo [4].
- **Quando não faz:** conhecimento que muda (use RAG); poucos exemplos; sem avaliação para provar ganho; requisito que muda toda semana.
- **Qualidade dos dados** pesa mais que a quantidade: exemplos ruins ensinam comportamento ruim.
- **Custo total:** inclui montar e revisar dados, treinar, avaliar e re-treinar quando o modelo base mudar. O modelo ajustado fica preso à versão do modelo base e à vida útil dela.
- **SFT ou DPO?** SFT quando você tem a resposta certa; DPO quando é mais fácil dizer "esta é melhor que aquela" do que escrever a resposta ideal (tom, foco).
- **Pesos abertos ou API?** Pesos abertos dão controle e privacidade, mas exigem GPU e operação; API é mais simples, mas depende da política e do calendário do provedor.
- **Alternativas:** prompt com exemplos ([Prompting](03-prompting.md)), RAG, structured output para formato, destilação (ajustar um modelo pequeno para imitar um grande).

## Erros comuns

- Dados inconsistentes (anotadores com critérios diferentes).
- <mark>Vazamento de dados: exemplos de teste presentes no treino (inclusive duplicados) inflam a nota</mark>.
- Treinar com dados sensíveis sem checar a política de privacidade.
- Escolher um `r` enorme "para garantir": mais parâmetros custam mais e não garantem melhora; comece pequeno e compare.

## Resumo para fixar

- Fine-tuning muda comportamento (formato, tom, critério); não é o jeito de manter fatos atualizados. Para fatos, use RAG.
- A ordem é: avaliação, prompt, RAG, e só então fine-tuning quando volume e custo justificam.
- Dados de qualidade e um conjunto de avaliação separado importam mais que o algoritmo.
- LoRA congela o modelo e treina um "adesivo" pequeno (W' = W + B·A): para uma camada 4096 x 4096 com r = 8, cerca de 0,39% dos parâmetros.
- A disponibilidade depende do provedor: em nov/2026 a plataforma de fine-tuning da OpenAI está sendo descontinuada, e a API da Anthropic não oferece fine-tuning de modelos Claude.

## Para ir além

- **Vision fine-tuning.** É o SFT com imagens na entrada, indicado para classificação de imagens [1].
- **Modelos ajustáveis e prazos.** A OpenAI lista gpt-4.1, gpt-4.1-mini e gpt-4.1-nano para SFT e DPO (e o gpt-4o-2024-08-06 para vision); quem já usa a plataforma pode criar jobs por mais alguns meses, e os modelos ajustados seguem disponíveis para inferência até o modelo base ser descontinuado [1].
- **Resultados do paper do LoRA.** No GPT-3 175B, a redução foi de cerca de 10.000 vezes nos parâmetros treináveis e de cerca de 3 vezes na memória de GPU, sem latência extra na inferência [5].
- **QLoRA.** Mantém o modelo base quantizado em 4 bits e treina adaptadores LoRA sobre ele, o que permite ajustar um modelo de 65 bilhões de parâmetros em uma única GPU de 48 GB [6].

## Como estudar

1. Leia o guia de otimização de modelos da OpenAI para a visão do ciclo [1].
2. Leia o conceito de LoRA na documentação do PEFT e o resumo do paper [3][5].
3. Leia o texto de Chip Huyen sobre prompt versus fine-tuning; o livro "AI Engineering" (O'Reilly), indicado no roadmap, aprofunda o tema [4][7].
4. Assista a um dos vídeos abaixo.
5. Exercício: pegue uma tarefa de classificação com 200 exemplos rotulados. Meça a acurácia com prompt zero-shot, depois com 5 exemplos no prompt. Só então, se tiver GPU, treine um LoRA pequeno e compare as três notas. Resultado esperado: o ganho do segundo passo costuma ser o maior por esforço; se o LoRA só melhora um pouco, o prompt era suficiente.

## Vídeos para estudar

- **"Fine Tuning, RAG e Prompt Engineering: Qual é melhor? e Quando Usar?"**, canal tech mumus, cerca de 24 minutos, em português. Compara as três técnicas da escada. Serve para decidir o degrau certo. https://www.youtube.com/watch?v=SFpzAWu_qs0
- **"RAG vs Fine-Tuning vs Prompt Engineering: Optimizing AI Models"**, canal IBM Technology, cerca de 13 minutos, em inglês. Visão curta das três abordagens. Serve como revisão rápida. https://www.youtube.com/watch?v=zYGDpG-pTho
- **"What is LoRA? Low-Rank Adaptation for finetuning LLMs EXPLAINED"**, canal AI Coffee Break with Letitia, cerca de 8 minutos, em inglês. Explicação do LoRA. Serve para ver a ideia do "adesivo" em desenho. https://www.youtube.com/watch?v=KEv-F5UkhxU

## Conecta com

- [Prompting](03-prompting.md): o primeiro passo, e muitas vezes o suficiente.
- [Alucinação](06-alucinacao.md): treinar com fatos não elimina o problema.
- [Janela de contexto](05-janela-de-contexto.md): o limite que o prompt com exemplos enfrenta e que o fine-tuning ajuda a aliviar.
- [Structured output](07-structured-output.md): alternativa para formato rígido.
- [Chunking](../02-rag/01-chunking.md): o começo do caminho RAG, a alternativa para conhecimento que muda.
- [Golden set](../04-evals/01-golden-set.md): o conjunto de avaliação que decide se o treino valeu.

## Fontes

1. OpenAI, "Model optimization (fine-tuning)". https://developers.openai.com/api/docs/guides/model-optimization (roadmap)
2. Hugging Face, "PEFT". https://huggingface.co/docs/peft/index (roadmap)
3. Hugging Face, "LoRA (conceptual guide)". https://huggingface.co/docs/peft/main/en/conceptual_guides/lora
4. Chip Huyen, "Building LLM applications for production" (2023). https://huyenchip.com/2023/04/11/llm-engineering.html
5. Hu et al., "LoRA: Low-Rank Adaptation of Large Language Models". https://arxiv.org/abs/2106.09685
6. Dettmers et al., "QLoRA: Efficient Finetuning of Quantized LLMs". https://arxiv.org/abs/2305.14314
7. Chip Huyen, "AI Engineering" (O'Reilly). https://www.oreilly.com/library/view/ai-engineering/9781098166298/ (roadmap; página não pôde ser aberta na pesquisa, citada pela indicação do roadmap)
