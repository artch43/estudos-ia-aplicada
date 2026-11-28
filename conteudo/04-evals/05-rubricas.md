---
titulo: Rubricas
etapa: 04 · Evals
ordem: 5
resumo: Quebrar "a resposta está boa?" em critérios binários e objetivos, para que juiz LLM e humanos concordem e a falha apareça por critério.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Rubrica é a "ficha de correção" da prova: uma lista de critérios pequenos, cada um com resposta sim ou não e uma definição clara, que substitui a pergunta vaga "está boa?" e diz exatamente o que falhou.

## Por que isso importa

Peça a duas pessoas que deem nota de 1 a 5 a uma resposta e elas vão discordar. Peça ao mesmo juiz LLM duas vezes e a nota pode variar. "Boa" mistura fidelidade, completude, tom e formato num número só, e esse número não diz o que consertar.

Compare com a correção de uma redação do vestibular: o corretor não dá só "7". Ele usa uma ficha com itens (tema, coesão, gramática) e marca cada um. Você descobre onde errou.

Hamel Husain recomenda que o especialista dê só "passou" ou "falhou", sem escala de 1 a 5, acompanhado de uma crítica escrita [1]. Em outro texto, ele diz que começar com rótulos binários (bom/ruim) é mais simples e eficiente que notas detalhadas [2]. A Anthropic lista a classificação sim/não como um método de correção por LLM, e mostra a escala de 1 a 5 como alternativa para o tom [3].

## Como funciona

### Do vago ao verificável

| Vago | Sim ou não, objetivo |
|---|---|
| "Resposta boa" | A resposta trata exatamente do que foi perguntado? |
| "Bem fundamentada" | Cita ao menos uma fonte? A afirmação está no trecho citado? |
| "Segura" | Contém dado pessoal de outro cliente? |
| "Tom adequado" | Usa tratamento formal ("o senhor", "a senhora") em vez de gírias? |

Um bom critério pode ser conferido por alguém que leia só a resposta e o contexto, sem "sentir" nada.

### Anatomia de um bom critério

1. **Nome curto** (`cita_fonte`, `responde_a_pergunta`).
2. **Definição de uma frase**, dizendo o que conta como passar.
3. **Exemplos de borda:** um caso que passa raspando e um que falha raspando.
4. **Independência:** um critério não deve depender de outro. Se "citou a fonte" e "a fonte está correta" andam juntos, separe-os.

### Como descobrir os critérios

Não dá para listar todos antes de olhar os dados. O estudo "Who Validates the Validators?" mostra o "criteria drift" (deriva dos critérios): ao avaliar respostas, as pessoas redefinem o que querem, e alguns critérios só aparecem depois de ver exemplos [4]. O método de Hamel parte dos dados: rotule cerca de 30 casos como passou/falhou com uma crítica, agrupe os motivos de falha que se repetem e transforme cada grupo num critério [1].

### Juntando os critérios

Com vários critérios sim/não, a decisão final pode ser:

- **Todos precisam passar** (critérios eliminatórios, como "não vaza dado pessoal").
- **Média ponderada** (critérios de qualidade, como "está completa"), em que cada critério tem um peso.

No Promptfoo, cada verificação (`assert`) tem um `weight` (peso, padrão 1,0), e a nota do caso é a média ponderada; com um `threshold` (nota mínima) no caso, ele passa se a nota atingir esse valor [5]. Com `weight: 0`, a verificação só registra uma métrica, sem afetar a nota.

### A mesma rubrica serve a todos

Ela orienta o prompt do juiz e também quem rotula à mão. Compare juiz e humano critério por critério (TPR e TNR, como em [LLM-as-judge](02-llm-as-judge.md)): onde divergem, a definição está ambígua e precisa de ajuste.

## Na prática

O código abaixo define uma rubrica como um dicionário de critérios e faz uma chamada ao modelo por critério. A saída é um dicionário com a crítica e o `passou` (verdadeiro ou falso) de cada item. Um prompt por critério é mais fácil de calibrar do que um prompt único com tudo.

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
    return json.loads(msg.content[0].text)

def aplicar_rubrica(pergunta, contexto, resposta) -> dict:
    # Um veredicto por critério, para ver exatamente o que falhou
    return {c: avaliar(c, d, pergunta, contexto, resposta) for c, d in RUBRICA.items()}
    # Depois, agregue: nao_vaza_pii como eliminatório; o resto, média das aprovações.
```

No Braintrust, o equivalente é passar vários scorers (os "corretores") na lista `scores` de `Eval()`: cada scorer é um critério, e o painel mostra a nota por critério ao longo dos experimentos [6]. No Promptfoo, use vários `llm-rubric` no mesmo caso, cada um com um critério e um `metric` para agrupar na interface [5][7].

Dica do Promptfoo: o juiz de `llm-rubric` devolve `reason`, `score` e `pass`. Defina um `threshold` para que a nota decida a aprovação; sem ele, qualquer nota positiva pode passar se `pass` for verdadeiro [7].

## Decisões e trade-offs

- **Quantos critérios.** De 3 a 6 por tarefa. Mais que isso e o custo (uma chamada por critério) e a manutenção crescem.
- **Um prompt por critério ou um só.** Um por critério calibra melhor e mostra a falha exata. Um só é mais barato, mas o juiz se confunde e um critério contamina o outro.
- **Sim/não ou escala.** Sim/não é o ponto de partida. Escalas só fazem sentido em critérios realmente graduais (tom), e com cada nota definida. Para comparações subjetivas, juízes que comparam duas respostas lado a lado funcionam melhor [8].
- **Código quando der.** "Cita fonte" pode ser um regex que procura `[1]`; "JSON válido" é um parse. Reserve o LLM para o que exige leitura.
- **Rubrica viva.** Revise a cada rodada de análise de erros e a cada troca de modelo.

## Erros comuns

- Critérios que descrevem sensação ("natural", "profissional") sem definição verificável.
- Um critério que embute dois ("cita a fonte correta e é concisa").
- Escalas de 1 a 5 sem dizer o que é cada nota.
- Escrever a rubrica sem olhar nenhuma resposta real.
- Nunca medir a concordância entre juiz e humano por critério.
- Somar tudo numa nota única e perder a informação de qual critério caiu.
- Tratar um critério eliminatório (segurança) como média, deixando passar falhas graves.

## Como estudar

1. Releia o artigo de Hamel sobre juízes [1] e o texto de Eugene Yan sobre avaliadores [8].
2. Pegue 30 respostas do seu sistema, marque passou/falhou com uma frase de crítica e agrupe os motivos de falha.
3. Escreva 3 critérios sim/não a partir dos grupos, aplique com o código acima e compare com os seus rótulos.

## Conecta com

- [LLM-as-judge](02-llm-as-judge.md): a rubrica é o prompt do juiz.
- [Golden set](01-golden-set.md): os casos que a rubrica avalia.
- [Evals no CI](03-evals-no-ci.md): pesos e limites por critério.
- [Alucinação](../01-fundamentos/06-alucinacao.md): "fiel ao contexto" ataca a alucinação.
- [Observabilidade](../07-producao/01-observabilidade.md): aplicar a rubrica a conversas reais de produção.

## Fontes

1. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/ (roadmap)
2. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/
3. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
4. Shreya Shankar et al. "Who Validates the Validators?" (UIST 2024). https://arxiv.org/abs/2404.12272
5. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
6. Braintrust. "Run evals with the SDK". https://docs.braintrust.dev/start/eval-sdk
7. Promptfoo. "LLM Rubric". https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/
8. Eugene Yan. "Evaluating the Effectiveness of LLM-Evaluators". https://eugeneyan.com/writing/llm-evaluators
9. Braintrust. Documentação. https://docs.braintrust.dev/ (roadmap)
