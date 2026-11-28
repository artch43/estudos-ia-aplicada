---
titulo: Fine-tuning
etapa: 01 · Fundamentos
ordem: 4
resumo: Fine-tuning treina o modelo com seus exemplos para mudar comportamento e formato; não é o caminho certo para ensinar fatos que mudam, e quase sempre vem depois de prompt e RAG.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Fine-tuning (ajuste fino) é continuar o treino de um modelo que já sabe muita coisa, usando exemplos seus. É como mandar um profissional experiente fazer um curso curto na sua empresa: ele não aprende o mundo de novo, só passa a trabalhar do seu jeito. Serve para mudar comportamento, não para manter conhecimento atualizado.

## Por que isso importa

Existe uma tentação comum: "o modelo não conhece a nossa empresa, vamos treiná-lo com os documentos". Isso costuma dar errado. É como pedir a alguém que decore o manual inteiro: na hora de usar, ele mistura trechos e inventa com confiança. Os documentos mudam toda semana, e cada mudança exigiria um novo treino.

Fine-tuning resolve outro tipo de problema: o modelo sabe o que fazer, mas não consistentemente. Você precisa que ele sempre responda num formato rígido, num tom de marca, ou que classifique milhares de itens com um modelo pequeno e barato, com qualidade próxima à de um grande.

## Como funciona

### A escada: prompt, RAG, fine-tuning

Pense em três degraus, do mais barato ao mais caro. No primeiro, você escreve um bom prompt. No segundo, usa RAG (busca documentos relevantes e os entrega ao modelo junto com a pergunta). No terceiro, treina o modelo.

A documentação da OpenAI descreve um ciclo de otimização: evals para medir uma linha de base, prompt engineering para adicionar contexto e instruções, e fine-tuning só para alguns casos, repetindo o ciclo com dados melhores a cada volta [1]. O roadmap resume a ordem prática: primeiro prompt, depois RAG, e só então fine-tuning quando volume e custo justificam.

- **Faltou conhecimento (fatos, documentos, dados recentes):** use RAG.
- **Faltou comportamento (formato, tom, critério de decisão):** tente prompt com exemplos; se não bastar, fine-tuning.

### Tipos de fine-tuning

Segundo o guia da OpenAI [1], existem três jeitos principais:

| Método | Como funciona | Bom para |
|---|---|---|
| Supervised fine-tuning (SFT) | Treina com exemplos de respostas corretas | Classificação, formatos específicos, corrigir falhas de seguir instrução |
| Vision fine-tuning | SFT com imagens na entrada | Classificação de imagens |
| Direct preference optimization (DPO) | Treina com uma resposta boa e uma ruim para o mesmo prompt | Tom e estilo, foco de um resumo |

Os dados vão num arquivo JSONL (um exemplo por linha) enviado ao provedor, que cria o "job" de treino; depois você avalia o resultado [1].

### Prompt versus fine-tuning, em números e em custo

Chip Huyen estima, em um texto de 2023, que um prompt equivale a cerca de 100 exemplos; com mais exemplos que isso, o fine-tuning tende a superar o prompt, embora varie por tarefa e modelo. Outro argumento é custo: o fine-tuning pode mover instruções para dentro do modelo, encurtando o prompt. No exemplo dela, cortar 1.000 tokens de prompt em 1 milhão de previsões economizaria cerca de US$ 2 mil com o gpt-3.5-turbo da época [4]. São números de 2023 e de um modelo antigo: servem para mostrar a lógica, não para estimar o seu custo hoje.

### Fine-tuning completo e PEFT

Um modelo grande tem bilhões de "botões" internos (os parâmetros). Treinar todos eles é caro, como reformar a casa inteira para trocar uma cortina. Os métodos de **PEFT** (parameter-efficient fine-tuning) treinam só uma parcela pequena de parâmetros extras, com custo de computação e armazenamento muito menor e desempenho comparável ao do fine-tuning completo, segundo a Hugging Face [2].

O método mais usado é o **LoRA** (low-rank adaptation). A intuição: em vez de mexer nos botões originais (os pesos, chamados W), você os congela e adiciona um "adesivo" pequeno por cima, formado por duas tabelas de números pequenas, B e A. O resultado é W' = W + B·A: o original mais a correção. Para uma tabela de 4096 x 4096 com "rank" r = 8 (o tamanho do adesivo), uma atualização completa teria 16.777.216 parâmetros e a LoRA, 65.536 (cerca de 0,39%) [3]. O paper original reporta, no GPT-3 175B, redução de cerca de 10.000 vezes nos parâmetros treináveis e de cerca de 3 vezes na memória de GPU, sem latência extra na inferência [5]. O **QLoRA** vai além (quantização é guardar os números com menos precisão, para ocupar menos memória): mantém o modelo base quantizado em 4 bits e treina adaptadores LoRA sobre ele, o que permite ajustar um modelo de 65 bilhões de parâmetros em uma única GPU de 48 GB [6]. Depois do treino, o adaptador pode ser fundido nos pesos base, sem custo extra de inferência [3].

### Disponibilidade muda

O que você pode ajustar depende do provedor e muda rápido. Em nov/2026, a página de otimização de modelos da OpenAI lista como ajustáveis, para SFT e DPO, os modelos gpt-4.1, gpt-4.1-mini e gpt-4.1-nano, e informa que a plataforma de fine-tuning está sendo descontinuada: não aceita novos usuários, e quem já usa pode criar jobs por mais alguns meses [1]. Com modelos de pesos abertos e PEFT, você controla o processo, mas precisa de GPU e de operação própria. Para modelos Claude, a documentação consultada neste material não descreve fine-tuning na API; verifique a documentação do provedor (por exemplo, a plataforma de nuvem que você usa) antes de planejar.

## Na prática

O código abaixo prepara um modelo aberto para receber um LoRA com a biblioteca PEFT da Hugging Face. Ele mostra quantos parâmetros serão treinados (uma fração minúscula do total). O trecho segue a documentação oficial [3]; o treino em si depende do seu caso:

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

O dado de treino é um arquivo com um exemplo por linha. Este é um formato típico de SFT para chat (ilustrativo; confira o schema exato do seu provedor): a pergunta do usuário e a resposta que você quer ensinar.

```json
{"messages": [{"role": "user", "content": "Ticket: fui cobrado duas vezes"}, {"role": "assistant", "content": "cobranca"}]}
```

Um roteiro mínimo e honesto: (1) tenha um conjunto de avaliação fixo; (2) meça o prompt com exemplos; (3) só se a nota não satisfizer, junte centenas de exemplos de qualidade; (4) treine e compare com o mesmo conjunto de avaliação.

## Decisões e trade-offs

- **Quando faz sentido:** formato ou tom que o prompt não segura; tarefa repetitiva em alto volume em que um modelo menor ajustado substitui um maior; prompts muito longos que podem ser "absorvidos" pelo modelo [4].
- **Quando não faz:** conhecimento que muda (use RAG); poucos exemplos; sem avaliação para provar ganho; requisito que muda toda semana.
- **Qualidade dos dados** pesa mais que a quantidade: exemplos ruins ensinam comportamento ruim.
- **Custo total:** inclui montar e revisar dados, treinar, avaliar e re-treinar quando o modelo base mudar. O modelo ajustado fica preso à versão do modelo base e à vida útil dela [1].
- **Alternativas:** prompt com exemplos [Prompting](03-prompting.md), RAG, structured output para formato, destilação (ajustar um modelo pequeno para imitar um grande) [4].

## Erros comuns

- Usar fine-tuning para "ensinar" documentos da empresa.
- Treinar sem ter um conjunto de teste, e não saber se melhorou.
- Dados inconsistentes (anotadores com critérios diferentes).
- Pular a etapa de prompt e RAG.
- Vazamento de dados: exemplos de teste presentes no treino inflam a nota.
- Esquecer da manutenção: o modelo ou o provedor é descontinuado e o ajuste se perde [1].
- Treinar com dados sensíveis sem checar a política de privacidade.

## Como estudar

1. Leia o guia de otimização de modelos da OpenAI [1] para a visão do ciclo.
2. Leia o conceito de LoRA na documentação do PEFT [3] e o resumo do paper [5].
3. Leia o texto de Chip Huyen [4] sobre prompt versus fine-tuning; o livro "AI Engineering" (O'Reilly), indicado no roadmap, aprofunda o tema [7].
4. Exercício: pegue uma tarefa de classificação com 200 exemplos rotulados. Meça a acurácia com prompt zero-shot, depois com 5 exemplos no prompt. Só então, se tiver GPU, treine um LoRA pequeno e compare as três notas.

## Conecta com

- [Prompting](03-prompting.md): o primeiro passo, e muitas vezes o suficiente.
- [Alucinação](06-alucinacao.md): treinar com fatos não elimina o problema.
- [Janela de contexto](05-janela-de-contexto.md): o limite que o prompt com exemplos enfrenta e que o fine-tuning ajuda a aliviar.
- [Structured output](07-structured-output.md): alternativa para formato rígido.

## Fontes

1. OpenAI, "Model optimization (fine-tuning)". https://developers.openai.com/api/docs/guides/model-optimization (roadmap)
2. Hugging Face, "PEFT". https://huggingface.co/docs/peft/index (roadmap)
3. Hugging Face, "LoRA (conceptual guide)". https://huggingface.co/docs/peft/main/en/conceptual_guides/lora
4. Chip Huyen, "Building LLM applications for production" (2023). https://huyenchip.com/2023/04/11/llm-engineering.html
5. Hu et al., "LoRA: Low-Rank Adaptation of Large Language Models". https://arxiv.org/abs/2106.09685
6. Dettmers et al., "QLoRA: Efficient Finetuning of Quantized LLMs". https://arxiv.org/abs/2305.14314
7. Chip Huyen, "AI Engineering" (O'Reilly). https://www.oreilly.com/library/view/ai-engineering/9781098166298/ (roadmap; página não pôde ser aberta na pesquisa, citada pela indicação do roadmap)
