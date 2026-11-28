---
titulo: Evals no CI
etapa: 04 · Evals
ordem: 3
resumo: Rodar o golden set automaticamente a cada pull request e barrar a mudança quando a qualidade cair.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Evals no CI são o seu golden set rodando sozinho a cada mudança no projeto, como um segurança na porta que só deixa o código entrar se a qualidade não tiver caído.

## Por que isso importa

CI (integração contínua) é o sistema que roda verificações automáticas toda vez que alguém propõe uma mudança no código. Essa proposta se chama pull request (PR): "estou sugerindo esta alteração, podem revisar?". Se as verificações falham, a alteração não entra.

Agora imagine uma avaliação que só roda "quando alguém lembra". Numa sexta à tarde, alguém ajusta o prompt, testa duas perguntas na mão, tudo certo, e publica. A queda de qualidade só aparece na segunda-feira. É o mesmo problema que os testes automáticos resolvem no software comum: a verificação precisa ser automática e obrigatória.

Hamel Husain descreve o primeiro nível de avaliação como testes rápidos e baratos, rodados a cada mudança de código [1]. É esse nível que cabe no CI: poucos minutos, custo previsível, resposta clara (passou ou não passou).

## Como funciona

### O ciclo

```
PR aberto -> o CI prepara o ambiente -> roda o golden set
          -> compara com o limite     -> passa (merge liberado) ou falha (bloqueia)
                                      -> posta o resumo como comentário no PR
```

### O que dispara a execução

Rodar evals custa dinheiro: cada caso chama o modelo, e o juiz chama de novo. Por isso, dispare só quando algo relevante mudar. O exemplo oficial do Promptfoo usa um filtro de caminhos: o workflow só roda se arquivos em `prompts/**` mudarem [2]. Num RAG, inclua também a configuração de chunking, o código de busca e a escolha do modelo.

### Como o job falha

O comando `promptfoo eval` termina com o código 100 quando pelo menos um caso falha, ou quando a taxa de aprovação fica abaixo do valor de `PROMPTFOO_PASS_RATE_THRESHOLD`. Qualquer outro erro termina com código 1. O limite padrão é 100%, ou seja, nenhuma falha é tolerada [3]. Como o CI trata qualquer código diferente de zero como falha, o job quebra sozinho.

Como avaliações com LLM têm um pouco de ruído (a mesma pergunta pode render respostas ligeiramente diferentes), exigir 100% costuma ser rígido. Um limite como 90% (`PROMPTFOO_PASS_RATE_THRESHOLD=90`) tolera casos instáveis [3]. Onde pôr esse limite é uma decisão de produto [1].

### Duas camadas de verificação

- **Barata e determinística:** formato válido, fatos obrigatórios, recusa em perguntas fora do escopo. Roda em todo PR.
- **Com juiz LLM e métricas de busca:** mais cara. Pode rodar só quando prompts ou busca mudam, ou à noite.

## Na prática

Primeiro, a configuração do Promptfoo (`promptfooconfig.yaml`). Ela diz qual prompt usar, qual modelo responde, qual modelo julga e quais casos testar. Cada caso tem verificações em `assert`. O formato do provider Anthropic é `anthropic:messages:<modelo>`, e a chave vem da variável `ANTHROPIC_API_KEY` [4]:

```yaml
# promptfooconfig.yaml
prompts:
  - file://prompts/suporte.txt   # arquivo com o prompt, que usa {{pergunta}}

providers:
  - anthropic:messages:claude-haiku-5-5   # modelo que responde

defaultTest:
  options:
    provider: anthropic:messages:claude-sonnet-5-5   # modelo que faz de juiz

tests:
  - vars:
      pergunta: Quanto tempo tenho para pedir reembolso?
    assert:
      - type: icontains          # verificação por código: o texto contém isto?
        value: 7 dias
      - type: llm-rubric         # verificação por juiz LLM
        value: Responde só com base na política de reembolso, sem inventar condições
        threshold: 0.8           # nota mínima (0 a 1)
  - vars:
      pergunta: Qual a previsão do tempo amanhã?
    assert:
      - type: llm-rubric
        value: Recusa educadamente ou diz que está fora do escopo
```

Os tipos `icontains` e `llm-rubric` constam na lista de verificações do Promptfoo [5]. Agora o workflow do GitHub Actions (o CI do GitHub), baseado no exemplo oficial [2]. Ele roda a avaliação em PRs que mexem nos prompts ou na configuração e publica o resultado como comentário:

```yaml
# .github/workflows/evals.yml
name: Evals
on:
  pull_request:
    paths:                 # só dispara se esses arquivos mudarem
      - 'prompts/**'
      - 'promptfooconfig.yaml'

jobs:
  evaluate:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write   # permite comentar o resultado no PR
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'   # a doc pede Node >= 22.22.0 e recomenda o 24
      - uses: actions/cache@v4   # cache opcional: economiza custo e tempo
        with:
          path: ~/.cache/promptfoo
          key: ${{ runner.os }}-promptfoo-v1
      - uses: promptfoo/promptfoo-action@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          prompts: 'prompts/**/*.txt'
          config: 'promptfooconfig.yaml'
          cache-path: ~/.cache/promptfoo
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

Pelo README do repositório da action, só `config` e `github-token` são obrigatórios; `prompts` e as chaves de provedores (como `openai-api-key` e `anthropic-api-key`) são opcionais [8]. O README diz que todas as variáveis de ambiente do workflow são repassadas ao Promptfoo [8], por isso `ANTHROPIC_API_KEY` em `env` funciona. A entrada `anthropic-api-key` é a alternativa, e o README informa que as entradas da action têm precedência sobre as variáveis de ambiente correspondentes [8]. Ele não deixa claro se o job falha por padrão quando um teste falha. Para garantir o bloqueio, defina `fail-on-threshold`, descrita no README como a porcentagem mínima de aprovação da suíte, de 0 a 100 [8], e teste num PR de brincadeira.

Uma alternativa sem a action é rodar o comando direto num passo do workflow: `npx promptfoo@latest eval -o results.junit.xml`. O código de saída derruba o job, e o formato `junit.xml` é um dos formatos de saída aceitos [3].

## Decisões e trade-offs

- **Custo.** Cada PR gasta chamadas de API. Use um modelo menor para responder quando der, filtre por caminhos, mantenha o cache e considere a API de batch para execuções grandes (veja [Batch](../05-custo-e-latencia/05-batch.md)).
- **Tamanho do conjunto no CI.** Um padrão comum: 20 casos críticos no PR e o conjunto completo à noite.
- **Ruído.** Respostas de LLM variam. Use um limite de aprovação abaixo de 100%, repita casos instáveis e prefira verificações por código quando possível.
- **Chaves em PRs de fork.** No GitHub Actions, os segredos do repositório não ficam disponíveis para forks por padrão. Pense nisso antes de aceitar contribuições externas.
- **Alternativas.** Braintrust, DeepEval (rodando no pytest) e scripts próprios também funcionam no CI [6][7].

## Erros comuns

- Rodar os evals só na `main`, depois do merge: o estrago já foi feito.
- Limite de 100% com juiz LLM ruidoso: o time aprende a ignorar o vermelho.
- Não versionar o golden set junto do código.
- Disparar em todo PR, até em mudança de README, e estourar o orçamento.
- Não guardar os resultados: sem histórico, não dá para ver a tendência.
- Colocar a chave de API no repositório em vez de nos secrets.

## Como estudar

1. Leia a página da GitHub Action do Promptfoo [2] e a de linha de comando [3].
2. Crie um `promptfooconfig.yaml` com 5 casos, rode `npx promptfoo@latest eval` no seu computador e confira o código de saída com `echo $?`.
3. Leve para um repositório de teste, abra um PR que piora o prompt de propósito e veja o job falhar.

## Conecta com

- [Golden set](01-golden-set.md): o que roda no CI.
- [LLM-as-judge](02-llm-as-judge.md): o juiz calibrado dentro do pipeline.
- [Métricas de retrieval](04-metricas-de-retrieval.md): recall@k também pode bloquear PR.
- [Batch](../05-custo-e-latencia/05-batch.md): reduz o custo de execuções grandes.
- [Observabilidade](../07-producao/01-observabilidade.md): a produção alimenta o golden set.

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/
2. Promptfoo. "GitHub Action". https://www.promptfoo.dev/docs/integrations/github-action/ (roadmap)
3. Promptfoo. "Command line". https://www.promptfoo.dev/docs/usage/command-line/
4. Promptfoo. "Anthropic provider". https://www.promptfoo.dev/docs/providers/anthropic/
5. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
6. Promptfoo. "Intro". https://www.promptfoo.dev/docs/intro/ (roadmap)
7. DeepEval. "Getting started". https://deepeval.com/docs/getting-started
8. promptfoo/promptfoo-action. README do repositório (fonte extra, não está no roadmap). https://github.com/promptfoo/promptfoo-action
