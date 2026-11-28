---
titulo: Batch
etapa: 05 · Custo e latência
ordem: 5
resumo: Para trabalho que ninguém está esperando (indexar, rodar testes, classificar em massa), a API de lotes processa tudo mais devagar, mas pela metade do preço.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

É a diferença entre o correio expresso e o envio comum: se você não tem pressa, manda tudo junto no envio comum e paga a metade. A Message Batches API recebe milhares de pedidos de uma vez, processa depois e cobra 50% a menos.

## Por que isso importa

Nem toda chamada a um modelo tem uma pessoa esperando na tela. Gerar resumos de 20.000 documentos antes de indexá-los, classificar um histórico de tickets ou rodar todo o seu conjunto de testes depois de mudar um prompt são tarefas que podem esperar minutos ou horas. Fazê-las em chamadas normais é pagar preço de pressa sem ter pressa.

Veja a conta para 10.000 documentos, com 2.000 tokens de entrada e 300 de saída cada (em nov/2026 [1]). Um **token** é um pedacinho de texto, e o preço é por milhão deles (MTok):

- Sonnet 5.5 em chamadas normais ($2 / $10 por MTok): cerca de $0,007 por documento, ou **$70** no total.
- Sonnet 5.5 em lote ($1 / $5): **$35**.
- Haiku 5.5 em lote ($0,05 / $0,25, para prompts até 100 mil tokens): cerca de **$1,75**.

## Como funciona

### A ideia

Em vez de enviar um pedido, esperar a resposta e enviar o próximo, você monta uma lista de pedidos, entrega tudo de uma vez e volta mais tarde para buscar os resultados. A Anthropic processa quando tem capacidade livre, e por isso cobra menos.

### Limites e prazos

Segundo a documentação oficial [2]:

- Um lote aceita até **100.000 pedidos** ou **256 MB**, o que for atingido primeiro.
- A maioria termina em menos de 1 hora, mas o prazo máximo é de **24 horas**. Pedidos que não forem processados nesse prazo expiram, e pedidos expirados não são cobrados [2].
- Os resultados ficam disponíveis por **29 dias** após a criação. Depois disso, você ainda vê o lote, mas não baixa os resultados [2].
- Cada pedido precisa de um `custom_id` único (1 a 64 caracteres: letras, números, hífen e sublinhado) e de `params` iguais aos de uma chamada normal [2].
- `max_tokens` deve ser pelo menos 1 [2].
- Não conte com a ordem dos resultados: use sempre o `custom_id` para ligar cada resposta ao pedido (os resultados vêm em linhas JSON, cada uma com seu `custom_id`) [2].

### Preços (em nov/2026)

Desconto de 50% na entrada e na saída [1]:

| Modelo | Entrada | Saída |
| :--- | :--- | :--- |
| Fable 5.2 | $4 / MTok | $20 / MTok |
| Opus 5.5 | $2 / MTok | $10 / MTok |
| Sonnet 5.5 | $1 / MTok | $5 / MTok |
| Haiku 5.5 (até 100 mil tokens) | $0,05 / MTok | $0,25 / MTok |

O desconto **se soma** ao do prompt caching [1]. O fast mode não está disponível em lote [1].

### O ciclo de vida

1. Você cria o lote. Ele começa com `processing_status` igual a `in_progress` (em andamento).
2. Você consulta de tempos em tempos até virar `ended` (terminado).
3. Você lê os resultados em fluxo, porque podem ser grandes [2].

Cada resultado tem um tipo: `succeeded` (deu certo), `errored` (erro), `canceled` (cancelado) ou `expired` (expirou) [2]. Um pedido inválido não derruba os outros.

## Na prática

O código abaixo envia dois documentos para o Haiku 5.5 resumir, espera o lote terminar e imprime cada resumo ao lado do seu `custom_id`. Você verá uma linha por documento, ou uma mensagem dizendo o que fazer com os que falharam.

```python
import time
import anthropic

client = anthropic.Anthropic()

documentos = {"doc-001": "texto 1...", "doc-002": "texto 2..."}  # id -> texto

# 1) Cria o lote: um pedido por documento
lote = client.messages.batches.create(
    requests=[
        {
            "custom_id": doc_id,   # a etiqueta que volta junto com a resposta
            "params": {            # os mesmos parâmetros de uma chamada normal
                "model": "claude-haiku-5-5",
                "max_tokens": 300,
                "messages": [{"role": "user",
                              "content": f"Resuma em 3 frases:\n\n{texto}"}],
            },
        }
        for doc_id, texto in documentos.items()
    ]
)

# 2) Espera terminar (em produção, use uma tarefa agendada, não um loop parado)
while client.messages.batches.retrieve(lote.id).processing_status != "ended":
    time.sleep(60)   # pergunta de novo a cada minuto

# 3) Lê os resultados um a um e trata cada tipo
for item in client.messages.batches.results(lote.id):
    match item.result.type:
        case "succeeded":
            texto = next(b.text for b in item.result.message.content if b.type == "text")
            print(item.custom_id, "->", texto)
        case "errored":
            print(item.custom_id, "erro:", item.result.error)   # tente de novo depois
        case "expired" | "canceled":
            print(item.custom_id, "não processado")             # reenvie em outro lote
```

Se os pedidos compartilham um trecho grande (instruções, documento de referência), combine com [prompt caching](04-prompt-caching.md) e use o cache de 1 hora. Lotes podem demorar mais que 5 minutos, e o cache de 5 minutos expiraria no meio [2].

## Decisões e trade-offs

- **Use** para indexação, enriquecimento de dados, avaliação em massa (rodar o golden set), relatórios e tudo o que for agendado.
- **Não use** quando há uma pessoa esperando ou o fluxo tem vários passos interativos: o resultado pode levar até 24 horas.
- **Modelo menor + lote:** os dois descontos se acumulam. Para classificar e extrair dados, Haiku 5.5 em lote é a opção mais barata deste material.
- **Fila própria ou lote?** Uma fila com trabalhadores em chamadas normais dá controle de ritmo e resposta mais rápida, mas a preço cheio. O lote troca tempo por 50% de desconto, embora a Batch API tenha seus próprios limites [2].
- **Privacidade:** a doc marca o batch como não elegível a zero data retention, com retenção de 29 dias [2]. Veja se isso serve para os seus dados.

## Erros comuns

- Ligar resultados a pedidos pela posição em vez de pelo `custom_id`.
- Esquecer de tratar `errored` e `expired`: itens somem do seu fluxo sem aviso.
- Usar lote em etapa que o usuário está esperando.
- Passar de 100.000 pedidos ou 256 MB sem dividir em vários lotes.
- Não baixar os resultados dentro dos 29 dias.
- Usar `max_tokens: 0` (aquecimento de cache), que não é aceito dentro de lote [2].
- Contar com o cache de 5 minutos em um lote demorado.

## Como estudar

1. Leia a página de batch processing [2], nas seções de limites e de resultados.
2. Exercício: rode seu conjunto de testes em lote com o Haiku 5.5 e depois em chamadas normais. Compare o custo (pelo `usage` de cada resultado) e o tempo. Repita com um prefixo compartilhado e cache de 1 hora, e veja a leitura de cache aparecer.

## Conecta com

- [Prompt caching](04-prompt-caching.md)
- [Golden set](../04-evals/01-golden-set.md) e [Evals no CI](../04-evals/03-evals-no-ci.md)
- [Filas e picos](../07-producao/04-filas-e-picos.md)
- [Escolha de modelo](01-escolha-de-modelo.md)

## Fontes

1. Anthropic, "Pricing" (Claude Docs), seção Batch processing, em nov/2026. https://platform.claude.com/docs/en/about-claude/pricing
2. Anthropic, "Batch processing" (Claude Docs) (roadmap), em nov/2026. https://platform.claude.com/docs/en/build-with-claude/batch-processing
