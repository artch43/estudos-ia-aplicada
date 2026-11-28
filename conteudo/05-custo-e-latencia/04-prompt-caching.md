---
titulo: Prompt caching
etapa: 05 · Custo e latência
ordem: 4
resumo: Guardar o começo repetido do prompt (instruções, ferramentas, documentos) para reaproveitá-lo corta o custo da entrada e o tempo até a primeira palavra da resposta.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

É como ler um manual de 50 páginas uma vez e deixar marcado onde parou: nas próximas perguntas, você não relê tudo, só consulta a marca. O modelo faz o mesmo com a parte repetida do seu prompt.

## Por que isso importa

**Prompt** é o texto que você envia ao modelo. Em um assistente de suporte, quase todo o prompt é igual em toda pergunta: as instruções, a lista de ferramentas e o manual do produto. Só a pergunta do cliente muda.

Sem cache, o modelo reprocessa esse bloco repetido toda vez, e você paga por ele toda vez. Veja um exemplo no Sonnet 5.5 (entrada $2 e saída $10 por milhão de tokens, em nov/2026 [1]), com 8.000 tokens fixos, 200 tokens novos e 300 de saída:

- **Sem cache:** 8.200 tokens de entrada = $0,0164, mais $0,003 de saída. Total: cerca de **$0,0194**.
- **Com cache (leitura):** 8.000 tokens lidos do cache a $0,10 por milhão = $0,0008, mais 200 normais ($0,0004), mais a saída. Total: cerca de **$0,0042**.

Menos de um quarto do custo. Como o modelo não reprocessa os 8.000 tokens, o tempo até a primeira palavra (TTFT) também cai. A primeira chamada é a única mais cara: gravar no cache custa 8.000 × $2,50 por milhão = $0,02 só no prefixo.

## Como funciona

### A ideia: prefixo reaproveitado

O cache só funciona para o **começo** do prompt, o prefixo, e só se ele for idêntico ao da chamada anterior. A ordem do prompt é: primeiro as `tools` (ferramentas), depois o `system` (instruções), depois as `messages` (conversa). Se algo muda em um desses níveis, ele e os seguintes deixam de bater com o cache [2].

Regra de ouro: o que muda a cada chamada (data, nome do usuário, a pergunta) vai **no fim**; o que é fixo vai **no começo**.

### Quanto custa (em nov/2026)

Os preços são multiplicadores sobre o preço normal de entrada [1]:

| Operação | Multiplicador | Dura |
| :--- | :--- | :--- |
| Gravar, cache de 5 minutos | 1,25x | 5 minutos |
| Gravar, cache de 1 hora | 2x | 1 hora |
| Ler (hit) | 0,1x na maioria dos modelos | o mesmo da gravação |

Exceções na leitura: 0,05x no Opus 5.5 e no Sonnet 5.5, e 0,025x no Fable 5.2 [1]. Em dólares por milhão de tokens, ler do cache custa $0,20 no Opus 5.5 e no Fable 5.2, $0,10 no Sonnet 5.5 e $0,01 no Haiku 5.5 (prompts até 100 mil tokens) [1].

Quando compensa? Com o cache de 5 minutos, já na primeira releitura. Com o de 1 hora, a partir da segunda [1].

### Por quanto tempo vale (TTL)

TTL (time to live) é o prazo de validade. O padrão é 5 minutos, e cada leitura renova o prazo sem custo extra. Para 1 hora, use `"ttl": "1h"` [2]. O relógio começa no início da requisição, não no fim da resposta [2].

### Como ligar

- **Automático:** um único campo `cache_control` no topo da requisição. O ponto de corte acompanha o último bloco que pode ser guardado conforme a conversa cresce. É o ponto de partida recomendado [1][2].
- **Manual:** `cache_control` em blocos específicos, até 4 pontos por requisição (o automático usa um deles) [2].

### Tamanho mínimo e o que "quebra" o cache

O prefixo precisa ter um tamanho mínimo: 512 tokens no Fable 5.2, Opus 5.5, Sonnet 5.5 e Haiku 5.5 (outros modelos pedem 1.024, 2.048 ou 4.096). Abaixo disso, a chamada funciona normalmente, só sem cache e sem aviso de erro [2].

Invalidam o cache: mudar as definições das ferramentas (invalida tudo), ligar ou desligar busca na web ou citações, alternar o fast mode, e mudar `tool_choice`, imagens, configuração de raciocínio ou `output_config.effort` (invalidam ao menos a parte das mensagens) [2]. Cada organização tem o seu próprio cache [2].

## Na prática

O código abaixo faz duas perguntas seguidas sobre o mesmo manual e imprime quantos tokens foram gravados, lidos do cache e processados normalmente. Na primeira chamada você verá "escrito" maior que zero; na segunda, "lido" maior que zero.

```python
import anthropic

client = anthropic.Anthropic()

# Parte fixa: o manual (precisa de pelo menos 512 tokens para ser guardado)
SYSTEM = open("manual_do_produto.txt").read()

def perguntar(pergunta: str):
    r = client.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=500,
        cache_control={"type": "ephemeral"},   # liga o cache automático (5 min)
        # para 1 hora: {"type": "ephemeral", "ttl": "1h"}
        system=SYSTEM,                                    # parte fixa, no começo
        messages=[{"role": "user", "content": pergunta}], # parte variável, no fim
    )
    u = r.usage  # contadores de uso devolvidos pela API
    total = u.cache_read_input_tokens + u.cache_creation_input_tokens + u.input_tokens
    print(f"escrito={u.cache_creation_input_tokens} lido={u.cache_read_input_tokens} "
          f"normal={u.input_tokens} total={total}")
    return r

perguntar("Como redefino minha senha?")  # 1a vez: grava no cache
perguntar("Como cancelo o plano?")       # 2a vez (em até 5 min): lê do cache
```

Os três contadores somam a entrada total. Se os campos de gravação e de leitura vierem os dois em zero, o prompt não foi guardado [2]. Em produção, acompanhe a proporção de leitura.

Cuidado com chamadas em paralelo: o cache só passa a existir quando a primeira resposta começa a ser gerada. Espere isso antes de disparar as outras [2].

## Decisões e trade-offs

- **Vale muito** com prefixo grande e estável e várias chamadas dentro do prazo: chatbots com instruções longas, RAG sobre um documento fixo, agentes com muitas ferramentas, conversas longas.
- **Não vale** com prompts abaixo do mínimo ou com prefixo diferente a cada chamada: você paga a gravação (1,25x) e nunca lê.
- **5 minutos ou 1 hora?** Com tráfego contínuo, o de 5 minutos se mantém vivo sozinho. Com tráfego esparso, ou tarefas demoradas, o de 1 hora custa mais para gravar (2x), mas evita regravar [2][3].
- **Com batch:** os descontos se somam [1]. Como lotes podem passar de 5 minutos, a doc de batch sugere o cache de 1 hora [3].
- **Com limpeza de contexto:** podar histórico quebra o cache; faça em saltos grandes.

## Erros comuns

- Pôr algo variável no começo do prompt (data e hora, nome do usuário) e invalidar tudo.
- Reordenar ferramentas ou mudar a descrição de uma delas a cada versão ou por usuário.
- Ter um prefixo abaixo do mínimo e achar que "o cache não funciona".
- Medir só a primeira chamada, que é a mais cara.
- Mudar `effort` ou `tool_choice` no meio de uma conversa que depende de cache [2]. Modelos com esforço por mensagem permitem mudar sem perder o cache.
- Não acompanhar `cache_read_input_tokens`.

## Como estudar

1. Leia a página de prompt caching [2]. É longa; foque em preços, TTL, prefixo e invalidação.
2. Exercício: rode o código acima 10 vezes seguidas e de novo depois de 6 minutos de pausa. Anote gravação e leitura de cada chamada e calcule o custo com os multiplicadores. Depois coloque a data no início do `system` e veja o cache parar de funcionar.

## Conecta com

- [Tokens](../01-fundamentos/01-tokens.md)
- [Batch](05-batch.md)
- [Context engineering](03-context-engineering.md)
- [Observabilidade](../07-producao/01-observabilidade.md)

## Fontes

1. Anthropic, "Pricing" (Claude Docs), em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Prompt caching" (Claude Docs) (roadmap), em nov/2026. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
3. Anthropic, "Batch processing" (Claude Docs). https://platform.claude.com/docs/en/build-with-claude/batch-processing
