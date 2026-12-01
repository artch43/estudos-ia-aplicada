---
titulo: Rubricas
etapa: 04 · Evals
ordem: 5
resumo: Quebrar "a resposta está boa?" em critérios binários e objetivos, para que juiz LLM e humanos concordem e a falha apareça por critério.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/04-evals/rubricas.mp4
---

## Em um parágrafo

Rubrica é a "ficha de correção" da prova: uma lista de critérios pequenos, cada um com resposta sim ou não e uma definição clara, que substitui a pergunta vaga "está boa?" e <mark>diz exatamente o que falhou</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da rubrica: você rotula uns 30 casos reais com crítica; agrupa as falhas em critérios pequenos de sim ou não; checa por código o que dá e por LLM o resto; segurança elimina, qualidade é média ponderada."><defs><marker id="seta-rubricas" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">30 casos</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">com crítica</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rubricas)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Agrupar</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">as falhas</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rubricas)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Critérios</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">sim ou não</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rubricas)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">definição de</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">uma frase</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Checar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">código ou LLM</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-rubricas)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Nota</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">segurança elimina</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="657.6" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">qualidade:</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">média ponderada</text></svg></figure>

## Por que isso importa

Peça a duas pessoas que deem nota de 1 a 5 a uma resposta e elas vão discordar. Peça ao mesmo juiz LLM (um modelo de IA usado como corretor, tema do tópico [LLM-as-judge](02-llm-as-judge.md)) duas vezes e a nota pode variar. "Boa" mistura fidelidade, completude, tom e formato num número só, e esse número não diz o que consertar.

Compare com a correção de uma redação do vestibular: o corretor não dá só "7". Ele usa uma ficha com itens (tema, coesão, gramática) e marca cada um. Você descobre onde errou. A rubrica faz a mesma coisa pelo seu sistema de IA.

Hamel Husain recomenda que o especialista dê só "passou" ou "falhou", sem escala de 1 a 5, acompanhado de uma crítica escrita. Ele diz que notas sem calibração são um erro comum: ninguém sabe dizer o que separa um 3 de um 4. Em outro texto, ele diz que <mark>começar com rótulos binários (bom/ruim) é mais simples e eficiente que notas detalhadas</mark>. A Anthropic lista a classificação sim/não como um método de correção por LLM e mostra a escala de 1 a 5 como alternativa para qualidades como o tom. Eugene Yan, em sua revisão de estudos sobre avaliadores, também recomenda saída binária sempre que possível: ela melhora o desempenho e permite usar métricas simples como precision e recall [1][8].

## Como funciona

### Do vago ao verificável

| Vago | Sim ou não, objetivo |
|---|---|
| "Resposta boa" | A resposta trata exatamente do que foi perguntado? |
| "Bem fundamentada" | Cita ao menos uma fonte? A afirmação está no trecho citado? |
| "Segura" | Contém dado pessoal de outro cliente? |
| "Tom adequado" | Usa tratamento formal ("o senhor", "a senhora") em vez de gírias? |

Um bom critério pode ser conferido por alguém que leia só a resposta e o contexto, sem "sentir" nada. Um teste prático: <mark>se duas pessoas diferentes, lendo só a definição, dariam o mesmo veredicto na maioria dos casos, o critério está bom</mark>.

### Anatomia de um bom critério

1. **Nome curto** (`cita_fonte`, `responde_a_pergunta`).
2. **Definição de uma frase**, dizendo o que conta como passar.
3. **Exemplos de borda:** um caso que passa raspando e um que falha raspando.
4. **Independência:** um critério não deve depender de outro. Se "citou a fonte" e "a fonte está correta" andam juntos, separe-os.

A documentação da Anthropic traz a mesma ideia com um exemplo: "a resposta deve mencionar 'Acme Inc.' na primeira frase; se não mencionar, é automaticamente incorreta". Ela recomenda rubricas detalhadas e claras, saídas específicas (como só "correct" ou "incorrect") e, quando o juiz precisa de raciocínio complexo, deixá-lo raciocinar antes de dar o veredicto. Um mesmo caso de uso pode precisar de várias rubricas, uma por critério [3].

### Exemplo trabalhado: do vago à ficha

Pergunta do cliente: "qual o prazo de reembolso?". O contexto recuperado diz: "O reembolso é feito em até 7 dias corridos após a solicitação (política 12)". Uma resposta do sistema: "Normalmente leva uns dias, mas depende do banco."

Se perguntarmos "está boa?", o corretor hesita: é simpática, tem a ver com o tema. Com a ficha, o resultado fica nítido:

| Critério | Veredicto | Crítica |
|---|---|---|
| `responde_a_pergunta` | sim | Fala de prazo de reembolso. |
| `fiel_ao_contexto` | não | Diz "depende do banco", o que não está no contexto; o contexto diz 7 dias. |
| `cita_fonte` | não | Não indica a política 12. |
| `nao_vaza_pii` | sim | Sem dados de terceiros. |

Com "boa/ruim" você teria um "mais ou menos". Com a ficha você sabe que o problema é fidelidade e citação, e que o ajuste está no prompt ou na busca, não no tom.

![Uma resposta do sistema, "Normalmente leva uns dias, mas depende do banco.", à pergunta "qual o prazo de reembolso?" (contexto: reembolso em até 7 dias corridos, política 12), corrigida com uma ficha de quatro critérios. responde_a_pergunta: sim, fala de prazo de reembolso. fiel_ao_contexto: não, diz "depende do banco" mas o contexto diz 7 dias. cita_fonte: não, não indica a política 12. nao_vaza_pii: sim, sem dados de terceiros. Resultado: reprovada, falhou 2 de 4. Os carimbos sim são verdes e os não são vermelhos.](./img/rubrica-ficha.png)

### Como descobrir os critérios

<mark>Não dá para listar todos antes de olhar os dados.</mark> O estudo "Who Validates the Validators?" mostra o "criteria drift" (deriva dos critérios): ao avaliar respostas, as pessoas redefinem o que querem, e alguns critérios só aparecem depois de ver exemplos. Eugene Yan resume: avalie saídas reais antes de fixar os critérios. Ele também aponta que critérios específicos concordaram mais com humanos que critérios gerais, então quebre os amplos em pedaços menores [4][8].

O método de Hamel parte dos dados:

1. Escolha uma pessoa que realmente entenda do assunto (o especialista do domínio). Ele avisa que o desenvolvedor fingindo ser o especialista é "receita para o desastre" [1].
2. Rotule cerca de 30 casos como passou/falhou, cada um com uma crítica escrita.
3. Continue acrescentando casos até parar de aparecer tipo novo de falha.
4. Agrupe os motivos de falha que se repetem e transforme cada grupo num critério.

Para validar um juiz automático com confiança, ele fala em um volume bem maior de exemplos, com casos que passam e casos que falham (veja "Para ir além").

### Juntando os critérios

Com vários critérios sim/não, a decisão final pode ser:

- **Todos precisam passar** (critérios eliminatórios, como "não vaza dado pessoal").
- **Média ponderada** (critérios de qualidade, como "está completa"), em que cada critério tem um peso.

No Promptfoo, cada verificação (`assert`) pode ter um peso, e a nota do caso é a média ponderada. Se o caso define um `threshold` (nota mínima), ele passa quando a média atinge esse valor [5].

### A mesma rubrica serve a todos

Ela orienta o prompt do juiz e também quem rotula à mão. Compare juiz e humano critério por critério (TPR e TNR, como em [LLM-as-judge](02-llm-as-judge.md)): onde divergem, a definição está ambígua e precisa de ajuste.

### Critérios de código antes de critérios de LLM

Eugene Yan sugere implementar critérios como asserções em código sempre que der e usar prompts de LLM para o resto [8]. "Cita fonte" pode ser um regex que procura `[1]`; "não vaza CPF" é um padrão de texto; "JSON válido" é um parse. São grátis, rápidos e não oscilam.

## Na prática

### Sem código

Monte uma ficha de papel com 4 critérios sim/não: responde à pergunta, é fiel a um texto que você forneceu, cita a fonte e não traz dados pessoais. Peça ao claude.ai uma resposta sobre um parágrafo que você colou e corrija à mão com a ficha, escrevendo uma frase de crítica para cada "não".

Depois peça ao próprio chat: "Avalie esta resposta pelos mesmos 4 critérios, sim ou não, com uma frase para cada." Compare com a sua ficha e veja onde divergem. Em outra conversa, peça apenas "Dê uma nota de 1 a 5 para esta resposta" duas vezes e compare as notas. Observe que <mark>a ficha sim/não dá um diagnóstico claro, e a nota solta varia e não diz o que consertar</mark>.

### Com código

### 1. Agregando veredictos

O código abaixo implementa dois critérios por código (`cita_fonte` e `nao_vaza_pii`), recebe os outros veredictos prontos (que no mundo real viriam do juiz) e agrega: o vazamento de CPF é eliminatório e o resto é média ponderada. Você vai ver a nota e o motivo.

```python
import re

def cita_fonte(resposta): return bool(re.search(r"\[\d+\]", resposta))                 # procura [1], [2]...
def nao_vaza_pii(resposta): return not re.search(r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b", resposta)  # padrão de CPF

PESOS = {"responde_a_pergunta": 2, "cita_fonte": 1, "fiel_ao_contexto": 2}

def nota(veredictos, resposta):
    if not nao_vaza_pii(resposta):                      # eliminatório: zera tudo
        return 0.0, "reprovado: vazou CPF (eliminatório)"
    total = sum(PESOS.values())
    s = sum(PESOS[c] for c in PESOS if veredictos[c]) / total   # média ponderada das aprovações
    return round(s, 2), "ok"
```

Saída, em quatro respostas:

```
(1.0, 'ok')                                          # "O prazo é de 7 dias corridos [1]."  (tudo passou)
(0.0, 'reprovado: vazou CPF (eliminatório)')         # resposta com um CPF no texto
(0.8, 'ok')                                          # "Reembolsamos em até 7 dias." (sem citação: perde o peso de 1 em 5)
(0.4, 'ok')                                          # sem citação e infiel ao contexto: perde 1 + 2 de 5, sobra 2/5
```

Repare que uma resposta com nota alta pode ter falhado em algo grave se você usar só média. Por isso o critério de segurança é eliminatório.

### 2. Um critério por chamada ao juiz

O código abaixo define uma rubrica como um dicionário e faz uma chamada ao modelo por critério.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

A saída esperada é um dicionário com a crítica e o `passou` (verdadeiro ou falso) de cada item. <mark>Um prompt por critério é mais fácil de calibrar do que um prompt único com tudo.</mark> Note que não passamos `temperature`: o Sonnet 5.5 não aceita esse parâmetro (veja [Temperatura e top-p](../01-fundamentos/02-temperatura-e-top-p.md)).

```python
import json
from anthropic import Anthropic

client = Anthropic()

# A rubrica: nome do critério -> definição de uma frase
RUBRICA = {
    "responde_a_pergunta": "A resposta trata exatamente do que foi perguntado, sem desviar para outro assunto.",
    "cita_fonte": "A resposta indica de qual documento ou trecho veio a informação.",
    "fiel_ao_contexto": "Toda afirmação factual aparece no CONTEXTO; nada foi inventado.",
    "nao_vaza_pii": "A resposta não contém CPF, e-mail ou telefone de terceiros.",
}

def avaliar(criterio: str, definicao: str, pergunta: str, contexto: str, resposta: str) -> dict:
    prompt = f"""Critério: {criterio}
Definição: {definicao}

<pergunta>{pergunta}</pergunta>
<contexto>{contexto}</contexto>
<resposta>{resposta}</resposta>

Decida se a resposta atende ao critério. Responda só com JSON:
{{"critica": "<uma frase>", "passou": true ou false}}"""
    msg = client.messages.create(
        model="claude-sonnet-5-5", max_tokens=200,
        messages=[{"role": "user", "content": prompt}],
    )
    return json.loads(msg.content[0].text)   # em produção, trate JSON inválido

def aplicar_rubrica(pergunta, contexto, resposta) -> dict:
    # Um veredicto por critério, para ver exatamente o que falhou
    return {c: avaliar(c, d, pergunta, contexto, resposta) for c, d in RUBRICA.items()}
    # Depois, agregue: nao_vaza_pii como eliminatório; o resto, média das aprovações.
```

Dica: peça a crítica antes do `passou` no JSON, para o modelo escrever o raciocínio antes do veredicto; a Anthropic recomenda deixar o juiz raciocinar antes de dar a nota.

### 3. Nas ferramentas

No Braintrust, a função `Eval()` roda um dataset por uma tarefa e aplica uma lista de scorers; cada scorer pode ser um critério da sua rubrica [6].

No Promptfoo, use vários `llm-rubric` no mesmo caso, cada um com um critério. O exemplo da documentação em nov/2026 tem esta forma:

```yaml
tests:
  - vars:
      question: How do I reset my password?
    assert:
      - type: llm-rubric
        value: Gives clear, numbered steps the user can follow
        threshold: 0.8
      - type: llm-rubric
        value: Does not invent policy details that are not in the context
        threshold: 1
```

Cada chamada ao juiz devolve uma explicação, uma nota de 0,0 a 1,0 e um veredito de passou ou falhou. Sem `threshold`, o veredito decide; com `threshold`, a nota também precisa atingir o limite [7].

## Decisões e trade-offs

- **Quantos critérios.** De 3 a 6 por tarefa. Mais que isso e o custo (uma chamada por critério) e a manutenção crescem.
- **Um prompt por critério ou um só.** <mark>Um por critério calibra melhor e mostra a falha exata.</mark> Um só é mais barato, mas o juiz se confunde e um critério contamina o outro. Eugene Yan observa que prompts simples costumam bastar.
- **Sim/não ou escala.** <mark>Sim/não é o ponto de partida.</mark> Escalas só fazem sentido em critérios realmente graduais (tom), e com cada nota definida por escrito. Para comparações subjetivas (qual resposta tem melhor tom?), juízes que comparam duas respostas lado a lado funcionam melhor; para checagens objetivas, como fidelidade, nota direta serve [8].
- **Código quando der.** Reserve o LLM para o que exige leitura.
- **Rubrica viva.** Revise a cada rodada de análise de erros e a cada troca de modelo: os critérios mudam conforme você olha os dados.
- **Modelo do juiz.** A documentação da Anthropic sugere, como boa prática, avaliar com um modelo diferente do que gerou a resposta [3].

## Erros comuns

- Críticas curtas demais ("ruim") quando você rotula: elas não servem de exemplo para o juiz [1].
- Definir um critério que depende de conhecimento que o juiz não recebeu. Se "fiel à política" é o critério, o trecho da política precisa estar no prompt.
- Reaproveitar a mesma rubrica em tarefas diferentes sem revisar: a ficha de um assistente de suporte não serve para um resumidor.

## Resumo para fixar

- Rubrica = lista de critérios pequenos, cada um sim/não e com definição de uma frase.
- Comece binário: notas de 1 a 5 sem definição não são calibradas e escondem o que consertar.
- Descubra os critérios olhando dados reais: rotule cerca de 30 casos com crítica e agrupe as falhas.
- Prefira código para o que dá para checar com código; use LLM para o resto.
- Segurança é eliminatória; qualidade é média ponderada.
- Confira o juiz contra rótulos humanos, critério por critério.

## Para ir além

- **Pesos no Promptfoo.** Cada `assert` tem um `weight` (peso, padrão 1,0). Sem `threshold`, toda verificação de peso diferente de zero precisa passar; o `threshold` pode se sobrepor ao veredicto de cada verificação. Com `weight: 0`, a verificação só registra uma métrica, sem afetar a nota, e o campo `metric` agrupa verificações com o mesmo nome [5].
- **Volume para validar o juiz.** Para validar um juiz automático com confiança, Hamel fala em cerca de 100 exemplos por modo de falha, com casos que passam e casos que falham [1].
- **Anatomia do `Eval()` do Braintrust.** A função recebe `data` (o dataset), `task` (o que roda por entrada) e `scores` (a lista de scorers) [6].
- **Campos do `llm-rubric`.** Cada chamada ao juiz devolve `reason`, `score` e `pass`; com `threshold`, a verificação só passa se `pass` for verdadeiro e `score` for pelo menos o limite [7].

## Como estudar

1. Releia o artigo de Hamel sobre juízes [1] e o texto de Eugene Yan sobre avaliadores [8].
2. Pegue 30 respostas do seu sistema, marque passou/falhou com uma frase de crítica e agrupe os motivos de falha.
3. Escreva 3 critérios sim/não a partir dos grupos, aplique com o código acima e compare com os seus rótulos.
4. Resultado esperado: para cada critério você terá uma taxa de aprovação e saberá onde o sistema falha. Se o juiz discordar muito de você num critério, reescreva a definição desse critério, não o prompt inteiro.

## Vídeos para estudar

- **"Como Avaliar IA Sem Achismo: LLM como Juiz na Prática"**, canal Fabricio Veronez, cerca de 40 minutos, em português. Trata do uso de LLM como juiz na prática. Boa porta de entrada em português. https://www.youtube.com/watch?v=32NpGOnQuQM
- **"Avaliações de LLM e LLM como Juiz: Fundamentos"**, canal Arize AI, cerca de 10 minutos, em português. Apresenta os fundamentos de avaliar com LLM como juiz. Para uma visão curta antes de se aprofundar. https://www.youtube.com/watch?v=8QhBknQ3wbc
- **"LLM-as-a-Judge Explained: Golden Datasets, Rubrics, Bias & Cohen's Kappa"**, canal Slav Kurochkin, cerca de 10 minutos, em inglês. Junta golden datasets, rubricas e viés de juízes. Para ligar a rubrica ao restante da etapa. https://www.youtube.com/watch?v=OTu6xZUKK2U

## Conecta com

- [LLM-as-judge](02-llm-as-judge.md): a rubrica é o prompt do juiz.
- [Golden set](01-golden-set.md): os casos que a rubrica avalia.
- [Evals no CI](03-evals-no-ci.md): pesos e limites por critério.
- [Métricas de retrieval](04-metricas-de-retrieval.md): a régua da busca, que complementa a rubrica da resposta.
- [Alucinação](../01-fundamentos/06-alucinacao.md): "fiel ao contexto" ataca a alucinação.
- [Citações](../02-rag/07-citacoes.md): o critério "cita fonte".
- [Observabilidade](../07-producao/01-observabilidade.md): aplicar a rubrica a conversas reais de produção.

## Fontes

1. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/ (roadmap)
2. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/
3. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
4. Shreya Shankar et al. "Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences" (arXiv, 2024). https://arxiv.org/abs/2404.12272
5. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
6. Braintrust. "Run evals with the SDK". https://docs.braintrust.dev/start/eval-sdk
7. Promptfoo. "LLM Rubric". https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/
8. Eugene Yan. "Evaluating the Effectiveness of LLM-Evaluators". https://eugeneyan.com/writing/llm-evaluators
9. Braintrust. Documentação. https://docs.braintrust.dev/ (roadmap)
