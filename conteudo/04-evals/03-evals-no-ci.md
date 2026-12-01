---
titulo: Evals no CI
etapa: 04 · Evals
ordem: 3
resumo: Rodar o golden set automaticamente a cada pull request e barrar a mudança quando a qualidade cair.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/04-evals/evals-no-ci.mp4
---

## Em um parágrafo

Evals no CI são o seu golden set rodando sozinho a cada mudança no projeto, como um segurança na porta que <mark>só deixa o código entrar se a qualidade não tiver caído</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa dos evals no CI: o pull request dispara o job; o golden set roda; a taxa de aprovação é comparada com o limite; abaixo dele o comando sai com erro e o job obrigatório bloqueia o merge."><defs><marker id="seta-evals-no-ci" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pull request</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">mudou o prompt</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-evals-no-ci)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Job de eval</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">golden set</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-evals-no-ci)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Taxa</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">de aprovação</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-evals-no-ci)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Limite</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">90%? 95%?</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-evals-no-ci)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">decisão de produto</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Bloqueia</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">job obrigatório</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="720.0" y="120" text-anchor="end" font-size="12" fill="var(--gold)">sem proteção de branch,</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">é só visual</text></svg></figure>

## Por que isso importa

CI (integração contínua) é o sistema que roda verificações automáticas toda vez que alguém propõe uma mudança no código. Essa proposta se chama pull request (PR): "estou sugerindo esta alteração, podem revisar?". Se as verificações falham, a alteração não entra.

Agora imagine uma avaliação que só roda "quando alguém lembra". Numa sexta à tarde, alguém ajusta o prompt, testa duas perguntas na mão, tudo certo, e publica. A queda de qualidade só aparece na segunda-feira. É o mesmo problema que os testes automáticos resolvem no software comum: <mark>a verificação precisa ser automática e obrigatória</mark>.

Hamel Husain descreve o primeiro nível de avaliação como testes rápidos e baratos, rodados a cada mudança de código [1]. É esse nível que cabe no CI: poucos minutos, custo previsível, resposta clara (passou ou não passou).

Num sistema de IA, o que "muda o código" é mais amplo que no software comum. Trocar uma frase do prompt, subir a versão do modelo, mudar o tamanho dos chunks ou o `k` da busca são todos mudanças que <mark>podem piorar as respostas sem quebrar nenhum teste tradicional</mark>.

## Como funciona

### O ciclo, passo a passo

1. **Alguém abre um PR** que mexe em prompt, modelo, busca ou configuração.
2. **O CI detecta a mudança** (por um filtro de caminhos) e prepara o ambiente: instala o Node, restaura o cache, lê as chaves de API dos *secrets* (cofre de segredos do repositório).
3. **Roda o golden set**: cada caso vira uma chamada ao modelo, e cada resposta passa pelas verificações (código e, quando houver, juiz LLM).
4. **Calcula a taxa de aprovação** e compara com o limite combinado.
5. **Decide**: se a taxa está acima do limite, o job termina com código 0 e o merge é liberado; se não, termina com código diferente de zero e o PR fica bloqueado.
6. **Publica o resumo** como comentário no PR, para o revisor ver quais casos falharam sem abrir logs.

![Fluxo do portão de qualidade no CI. Um PR altera o arquivo prompts/suporte.txt; o CI roda o golden set de 20 casos; uma decisão pergunta se a aprovação é maior ou igual a 90%. Ramo sim: 18 de 20 casos passam, 90%, o programa termina com código 0 e o merge é liberado. Ramo não: 15 de 20, 75%, o programa termina com código 100, o PR fica bloqueado e um comentário lista os casos c15 a c19.](./img/evals-ci-fluxo.png)

### Exemplo trabalhado: o portão de qualidade

O "portão" é só uma comparação entre a taxa de aprovação e um limite. Para ver a mecânica sem gastar API, veja um script de 8 linhas que lê uma lista de resultados (`passou: true/false` por caso), calcula a taxa e termina com o código 100 quando fica abaixo do limite (o mesmo código que o Promptfoo usa). A saída abaixo vem de dois resultados de 20 casos, com `echo $?` para ver o código de saída:

```
$ python3 gate.py r90.json; echo "saida=$?"
aprovação: 90.0% (limite 90%) | falhas: ['c18', 'c19']
saida=0

$ python3 gate.py r75.json; echo "saida=$?"
aprovação: 75.0% (limite 90%) | falhas: ['c15', 'c16', 'c17', 'c18', 'c19']
saida=100

$ LIMITE_APROVACAO=70 python3 gate.py r75.json; echo "saida=$?"
aprovação: 75.0% (limite 70%) | falhas: ['c15', 'c16', 'c17', 'c18', 'c19']
saida=0
```

<mark>O CI não entende de IA: ele só olha o código de saída.</mark> Zero é sucesso, qualquer outro número é falha. Todo o "portão" é fazer o seu comando de avaliação terminar com um código diferente de zero quando a qualidade cai. O mesmo resultado (75%) passa ou falha dependendo do limite, o que mostra que **o limite é uma decisão sua**, não da ferramenta.

### O que dispara a execução

Rodar evals custa dinheiro: cada caso chama o modelo, e o juiz chama de novo. Por isso, dispare só quando algo relevante mudar. O exemplo oficial do Promptfoo usa um filtro de caminhos: o workflow só roda se arquivos em `prompts/**` mudarem [2]. Num RAG, inclua também a configuração de chunking, o código de busca e a escolha do modelo.

### Como o Promptfoo falha o job

O comando `promptfoo eval` termina com o código 100 quando pelo menos um caso falha, ou quando a taxa de aprovação fica abaixo do valor de `PROMPTFOO_PASS_RATE_THRESHOLD`. O limite padrão é 100%, ou seja, nenhuma falha é tolerada. Como o CI trata qualquer código diferente de zero como falha, o job quebra sozinho [3].

Como avaliações com LLM têm um pouco de ruído (a mesma pergunta pode render respostas ligeiramente diferentes), <mark>exigir 100% costuma ser rígido</mark>. Um limite como 90% (`PROMPTFOO_PASS_RATE_THRESHOLD=90`) tolera casos instáveis. Onde pôr esse limite é uma decisão de produto [1].

### Mas e o ruído? "Passou ontem, falhou hoje"

Esta é a maior dor de quem coloca evals no CI. Três fontes de ruído:

- **O sistema:** a mesma pergunta pode gerar respostas diferentes em duas execuções.
- **O juiz:** se você usa um [juiz LLM](02-llm-as-judge.md), ele também varia.
- **O tamanho do conjunto:** com poucos casos, um único caso instável mexe muito na taxa. Com 20 casos, cada caso vale 5 pontos percentuais.

Defesas práticas: usar um limite abaixo de 100% (para tolerar casos instáveis); preferir verificações por código nos casos críticos; e, quando um caso falhar, reexecutar antes de concluir. O Promptfoo tem opções para rodar cada teste várias vezes e para rodar só uma amostra aleatória dos casos [3]. A diferença entre "piorou de verdade" e "foi ruído" é a mesma da seção de intervalos de confiança do [golden set](01-golden-set.md): com poucos casos, mudanças pequenas não são conclusivas.

### Duas camadas de verificação

- **Barata e determinística:** formato válido, fatos obrigatórios, recusa em perguntas fora do escopo. Roda em todo PR.
- **Com juiz LLM e métricas de busca:** mais cara. Pode rodar só quando prompts ou busca mudam, ou à noite.

O cache também ajuda: o Promptfoo guarda requisições e respostas num cache em disco, e a documentação da action sugere guardá-lo entre execuções do CI para reduzir custo [2][3]. Mas atenção ao efeito colateral: se o cache devolve a resposta antiga, uma mudança que não alterou o texto enviado ao modelo não é reavaliada. Há uma opção para desligar o cache numa execução.

## Na prática

### Sem código

Você pode simular um portão de qualidade com papel e um chat. Escreva 5 perguntas de teste sobre um assunto que você domina e decida a regra antes: "só aprovo se pelo menos 4 de 5 estiverem certas". Faça as 5 perguntas ao claude.ai numa conversa nova e conte os acertos. Depois mude a instrução (por exemplo, comece cada conversa com "Responda sempre em uma frase") e repita as mesmas 5 perguntas, em conversas novas.

Compare as duas contagens com a regra. Se a segunda ficou abaixo de 4, a mudança seria barrada. Repare em duas coisas: a regra foi escrita antes de olhar o resultado, e rodar o mesmo teste duas vezes pode dar contagens um pouco diferentes. É o ruído que o CI também enfrenta.

### Com código

Primeiro, a configuração do Promptfoo (`promptfooconfig.yaml`). Ela diz qual prompt usar, qual modelo responde, qual modelo julga e quais casos testar. Cada caso tem verificações em `assert`. O formato do provider Anthropic é `anthropic:messages:<modelo>`, e a chave vem da variável `ANTHROPIC_API_KEY` [4].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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

Os tipos `icontains` e `llm-rubric` constam na lista de verificações do Promptfoo. Agora o workflow do GitHub Actions (o CI do GitHub), baseado no exemplo oficial [2]. Ele roda a avaliação em PRs que mexem nos prompts ou na configuração e publica o resultado como comentário.

> ⚠ Precisa de chave de API e de um repositório no GitHub. Código conferido com a documentação oficial, mas não executado.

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

Pelo README da action, só `config` e `github-token` são obrigatórios. A documentação não deixa claro se o job falha por padrão quando um teste falha. Para garantir o bloqueio, defina `fail-on-threshold` (a porcentagem mínima de aprovação) e teste num PR de brincadeira [6].

Uma alternativa sem a action é rodar o comando direto num passo do workflow: `npx promptfoo@latest eval -o results.junit.xml`. O código de saída derruba o job, e o formato `junit.xml` é um dos formatos de saída aceitos [3]. Para o limite de 90%, defina `PROMPTFOO_PASS_RATE_THRESHOLD: 90` em `env` do passo.

### Para deixar o bloqueio "de verdade"

<mark>Um workflow que falha só é um portão se o GitHub o tratar como obrigatório.</mark> No repositório, use a proteção de branch (*branch protection rules*) e marque o job `evaluate` como verificação obrigatória; sem isso, o PR fica vermelho mas o botão de merge continua clicável. Essa configuração é do GitHub, não do Promptfoo, e fica em Settings do repositório.

## Decisões e trade-offs

- **Custo.** Cada PR gasta chamadas de API. Use um modelo menor para responder quando der, filtre por caminhos, mantenha o cache e considere a API de batch para execuções grandes (veja [Batch](../05-custo-e-latencia/05-batch.md)).
- **Tamanho do conjunto no CI.** <mark>Um padrão comum: 20 casos críticos no PR e o conjunto completo à noite.</mark> Quanto menor o conjunto, mais ruidosa a taxa.
- **Ruído.** Respostas de LLM variam. Use um limite de aprovação abaixo de 100%, repita casos instáveis (`--repeat`) e prefira verificações por código quando possível.
- **Bloquear ou só avisar.** No começo, rode o eval em modo "só avisar" (comentário no PR sem bloquear) por algumas semanas, <mark>para aprender o ruído natural, e só depois ative o bloqueio</mark>.
- **Chaves em PRs de fork.** No GitHub Actions, os segredos do repositório não ficam disponíveis para forks por padrão. Pense nisso antes de aceitar contribuições externas.
- **Alternativas.** Braintrust, DeepEval (rodando no pytest) e scripts próprios também funcionam no CI [7][8].

## Erros comuns

- Rodar os evals só na `main`, depois do merge: o estrago já foi feito.
- Não versionar o golden set junto do código.
- Colocar a chave de API no repositório em vez de nos secrets.
- Mudar o golden set e o prompt no mesmo PR: a comparação com o histórico perde o sentido.

## Resumo para fixar

- Evals no CI rodam o golden set a cada PR relevante e bloqueiam a mudança quando a taxa de aprovação cai abaixo de um limite.
- O CI só olha o código de saída: o `promptfoo eval` sai com 100 quando há falha ou quando a taxa fica abaixo de `PROMPTFOO_PASS_RATE_THRESHOLD`.
- O limite (90%? 95%?) é uma decisão de produto; 100% com juiz LLM costuma gerar alarme falso.
- Controle custo e ruído: filtro de caminhos, cache, conjunto menor no PR, completo à noite, repetição de casos instáveis.
- Marque o job como obrigatório na proteção de branch, senão o bloqueio é só visual.
- Guarde os resultados de cada execução para enxergar a tendência.

## Para ir além

- **Códigos de saída do Promptfoo.** `promptfoo eval` sai com 100 quando há falha ou a taxa fica abaixo do limite, e com 1 em qualquer outro erro. O código das falhas pode ser trocado com `PROMPTFOO_FAILED_TEST_EXIT_CODE` [3].
- **Controle de ruído e custo.** `--repeat <número>` roda cada teste várias vezes; `--filter-sample <número>` roda só uma amostra aleatória (com `--filter-sample-seed` para repetir a mesma); `--no-cache` desliga o cache numa execução [3].
- **Entradas da GitHub Action.** `prompts` e as chaves de provedores (como `openai-api-key` e `anthropic-api-key`) são opcionais. As variáveis de ambiente do workflow são repassadas ao Promptfoo, por isso `ANTHROPIC_API_KEY` em `env` funciona, e as entradas da action têm precedência sobre variáveis equivalentes [6].
- **Versão do Node.** A documentação da action pede Node 22.22.0 ou mais novo e recomenda o 24 [2].

## Como estudar

1. Leia a página da GitHub Action do Promptfoo [2] e a de linha de comando [3].
2. Crie um `promptfooconfig.yaml` com 5 casos, rode `npx promptfoo@latest eval` no seu computador e confira o código de saída com `echo $?`. Resultado esperado: 0 se tudo passou, 100 se algum caso falhou.
3. Rode de novo com `PROMPTFOO_PASS_RATE_THRESHOLD=80` e veja o código mudar para 0 quando a taxa fica entre 80% e 100%.
4. Leve para um repositório de teste, abra um PR que piora o prompt de propósito e veja o job falhar.
5. Assista a um dos vídeos abaixo.

## Vídeos para estudar

- **"Start with PromptFoo in under 10 min. | Jason Koo"**, canal Jason Koo, cerca de 9 minutos, em inglês. Introdução rápida ao Promptfoo. Para quem quer ver a ferramenta rodando antes de ler a documentação. https://www.youtube.com/watch?v=7Z6_7XkXwj0
- **"PromptFoo Tutorial - How to Test AI"**, canal Codemify, cerca de 18 minutos, em inglês. Tutorial sobre como testar IA com o Promptfoo. Para aprofundar na configuração. https://www.youtube.com/watch?v=29EH2nryuAQ
- **"How to Systematically Setup LLM Evals (Metrics, Unit Tests, LLM-as-a-Judge)"**, canal Dave Ebbelaar, cerca de 55 minutos, em inglês. Visão geral de como montar evals; o pedaço que automatiza a execução se conecta a este tópico. https://www.youtube.com/watch?v=a3SMraZWNNs

## Conecta com

- [Golden set](01-golden-set.md): o que roda no CI.
- [LLM-as-judge](02-llm-as-judge.md): o juiz calibrado dentro do pipeline.
- [Métricas de retrieval](04-metricas-de-retrieval.md): recall@k também pode bloquear PR.
- [Rubricas](05-rubricas.md): critérios claros tornam o juiz do CI menos ruidoso.
- [Batch](../05-custo-e-latencia/05-batch.md): reduz o custo de execuções grandes.
- [Observabilidade](../07-producao/01-observabilidade.md): a produção alimenta o golden set.

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/
2. Promptfoo. "GitHub Action". https://www.promptfoo.dev/docs/integrations/github-action/ (roadmap)
3. Promptfoo. "Command line". https://www.promptfoo.dev/docs/usage/command-line/
4. Promptfoo. "Anthropic provider". https://www.promptfoo.dev/docs/providers/anthropic/
5. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
6. promptfoo/promptfoo-action. README do repositório (fonte extra, não está no roadmap). https://github.com/promptfoo/promptfoo-action
7. Promptfoo. "Intro". https://www.promptfoo.dev/docs/intro/ (roadmap)
8. DeepEval. "Getting started". https://deepeval.com/docs/getting-started
