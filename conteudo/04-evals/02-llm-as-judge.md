---
titulo: LLM-as-judge
etapa: 04 · Evals
ordem: 2
resumo: Usar um modelo para corrigir respostas em escala, desde que o juiz seja calibrado contra notas de um especialista humano.
tempo_leitura: 15 min
atualizado_em: 2026-11-29
video: videos/04-evals/llm-as-judge.mp4
---

## Em um parágrafo

LLM-as-judge ("modelo de linguagem como juiz") é pedir a uma IA que corrija as respostas de outra, seguindo critérios escritos, como um professor-assistente que corrige provas, mas <mark>só dá para confiar nele depois de conferir se concorda com o professor de verdade</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do LLM-as-judge: o especialista rotula exemplos; o juiz recebe critérios escritos e dá um veredicto binário com crítica; você mede a concordância por TPR e TNR num conjunto de teste; só depois o juiz corrige em escala."><defs><marker id="seta-llm-as-judge" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Especialista</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">rotula casos</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-llm-as-judge)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Critérios</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">escritos</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-llm-as-judge)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Juiz</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">sim/não + crítica</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-llm-as-judge)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">binário vale mais</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">que nota de 1 a 5</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Calibrar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">TPR e TNR</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-llm-as-judge)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">aprovar tudo também</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">&quot;acerta 90%&quot;</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Escala</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">milhares de casos</text></svg></figure>

## Por que isso importa

Existem coisas que código simples consegue conferir: o JSON está válido? A resposta contém "7 dias"? Mas "a resposta é clara e fiel ao documento?" não cabe numa verificação automática comum. E corrigir mil respostas à mão a cada mudança no prompt é inviável.

Um juiz LLM faz essa correção em minutos e por poucos centavos. <mark>O risco é o juiz errar sempre do mesmo jeito e você decidir em cima de uma régua torta.</mark> Imagine um termômetro que marca 36 graus para todo mundo: ele nunca "erra" para quem está saudável, mas é inútil para achar quem tem febre.

Hamel Husain avisa que juízes prontos, sem validação, são pouco confiáveis, e que o valor do processo está em olhar os dados com cuidado, com o juiz como apoio. O artigo que fundou a técnica, de Zheng e colegas, mostrou que um juiz forte chegou a um nível de concordância com humanos parecido com o de duas pessoas entre si, e ao mesmo tempo listou os vícios do método: viés de posição, de verbosidade, de autopreferência e limite de raciocínio [1][3]. As duas coisas são verdade ao mesmo tempo: <mark>o juiz é útil e tem defeitos conhecidos</mark>.

## Como funciona

### A ideia

Você escreve um prompt para o juiz com: o critério (o que é uma boa resposta), o material (pergunta, documento de referência, resposta a avaliar) e o formato da saída (por exemplo, `pass` ou `fail`, mais uma crítica). O juiz lê e devolve um veredicto. Repetindo isso nos casos do [golden set](01-golden-set.md), você corrige centenas de respostas sem ler uma por uma.

A diferença para uma verificação por código é a flexibilidade: o juiz entende que "o reembolso sai em até uma semana" e "o prazo é de 7 dias" dizem a mesma coisa. A documentação da Anthropic descreve a correção por LLM como "flexível" e capaz de lidar com nuances, por oposição à correção por código, que é rápida, barata e determinística [5].

### A receita, passo a passo

Resumo do processo que Hamel Husain chama de "critique shadowing" (algo como "sombrear as críticas do especialista") [1]:

1. **Escolha o especialista de domínio.** Uma ou duas pessoas cujo julgamento define o que é "aceitável". Se você não é especialista no assunto, não faça esse papel sozinho.
2. **Monte exemplos variados.** Misture situações, tipos de usuário e dados reais com dados gerados por IA.
3. **Colete veredictos de "passou" ou "falhou", com uma crítica escrita.** Nada de nota de 1 a 5: notas vizinhas geram inconsistência. Comece com cerca de 30 exemplos, e continue até parar de achar tipos novos de falha.
4. **Conserte os problemas óbvios** do sistema antes de construir o juiz, e volte ao passo 3.
5. **Escreva o prompt do juiz aos poucos**, usando as críticas do especialista como exemplos dentro do prompt, e compare as decisões do juiz com as dele.
6. **Analise os erros**: calcule a taxa de falha por tipo de situação e classifique as causas.
7. **Crie juízes especializados** (ou verificações por código) para as falhas que mais aparecem.

No exemplo do artigo, a equipe da Honeycomb usou um prompt com informações sobre a linguagem de consulta, diretrizes de avaliação e três exemplos do especialista (cada um com pergunta, consulta gerada, crítica e resultado "good" ou "bad"), e chegou a uma concordância alta com o especialista em poucas rodadas de ajuste [1][2].

### Exemplo trabalhado: um juiz que "acerta 90%" e não serve para nada

Aqui está a armadilha mais importante do tópico. Suponha 100 respostas que um especialista já avaliou: 90 boas e 10 ruins. Se o seu juiz aprovar tudo sem ler, ele concorda com o especialista em 90 casos. <mark>Parece ótimo, mas ele não pegou nenhum erro.</mark>

Por isso se medem duas taxas separadas:

- **TPR** (taxa de verdadeiros positivos): entre as respostas que o humano marcou como boas, quantas o juiz também marcou como boas.
- **TNR** (taxa de verdadeiros negativos): entre as que o humano marcou como ruins, quantas o juiz pegou.

Veja as contas, com dados **sintéticos, inventados** para mostrar o efeito. O juiz A aprova tudo. O juiz B reprova 6 respostas boas por engano e pega 7 das 10 ruins:

```
A (aprova tudo): concordância 0.90, TPR 1.00, TNR 0.00, kappa 0.00
B:               concordância 0.91, TPR 0.93, TNR 0.70, kappa 0.56
```

A concordância bruta (0,90 contra 0,91) quase não distingue os dois. TPR e TNR mostram que o A é inútil (TNR zero) e que o B, embora imperfeito, pelo menos pega a maioria dos erros. O **kappa de Cohen** é um número só que desconta a concordância que aconteceria por acaso: vale 0 para o A e 0,56 para o B. Eugene Yan dá um caso real do mesmo tipo, em que uma boa concordância bruta escondia um kappa bem mais baixo [4].

![Duas tabelas 2x2 comparando o juiz com o especialista humano, com 100 respostas (90 boas e 10 ruins). Juiz B: das 90 respostas que o humano marcou como boas, o juiz aprovou 84 e reprovou 6; das 10 que o humano marcou como ruins, o juiz aprovou 3 e reprovou 7. TPR = 84/(84+6) = 0,93 e TNR = 7/(7+3) = 0,70. Juiz A, que aprova tudo sem ler: aprovou as 90 boas e também as 10 ruins, sem reprovar nenhuma. TPR = 1,00 e TNR = 0, ou seja, não pega nenhum erro.](./img/juiz-tpr-tnr.png)

### Como dividir os exemplos rotulados

Hamel sugere tratar o juiz como um classificador e dividir os exemplos rotulados em três grupos:

- **Treino (10 a 20%)**: poucos exemplos claros de pass e fail que entram *dentro* do prompt do juiz.
- **Desenvolvimento (40 a 45%)**: usados para comparar o juiz com o humano e ajustar o prompt. Não podem aparecer no prompt.
- **Teste (40 a 45%)**: guardados até o prompt estar congelado, usados uma única vez para a estimativa final.

Com poucos exemplos, os intervalos de confiança ficam largos demais para concluir algo [1].

### Os vícios dos juízes

Juízes LLM têm tendências que distorcem a nota [3][4]:

- **Viés de posição:** ao comparar duas respostas lado a lado, o juiz favorece uma posição, em geral a primeira.
- **Viés de verbosidade:** respostas mais longas ganham, mesmo sem serem melhores.
- **Autopreferência:** modelos tendem a preferir texto parecido com o que eles mesmos escreveriam.

Como reduzir: <mark>inverter a ordem das respostas e só aceitar o veredicto se for o mesmo nas duas ordens</mark>; usar um juiz diferente do modelo que gerou as respostas (a documentação da Anthropic faz a mesma recomendação [5]); vigiar o efeito do comprimento; e validar contra especialistas humanos.

### Nota direta ou comparação

Para critérios objetivos (a resposta é fiel? seguiu a instrução?), use veredicto direto, de preferência binário. Para critérios subjetivos (tom, estilo, persuasão), comparar duas respostas lado a lado tende a ser mais confiável. Eugene Yan recomenda saídas binárias sempre que possível, porque são mais fáceis de avaliar em produção [4].

### Com referência ou sem referência

No modo **com referência**, o juiz recebe uma resposta de gabarito (do golden set) e compara. É como um "casamento difuso" de texto, mais esperto que `contém "7 dias"`. No modo **sem referência**, ele julga só com o critério. Referência ajuda: nos trabalhos que Eugene Yan resume, remover a resposta de referência foi o que mais derrubou o desempenho de um avaliador [4]. Contrapartida: exige que alguém escreva o gabarito.

### Os critérios mudam quando você olha os dados

O artigo "Who Validates the Validators?", de Shreya Shankar e colegas, descreve o "criteria drift" (deriva dos critérios): você precisa de critérios para avaliar, mas ao avaliar respostas você muda os critérios. Os autores concluem que não dá para definir tudo antes de ver as saídas [6]. Por isso o processo é iterativo.

### Mas e se o juiz "viajar"?

Dúvida natural: "o juiz não pode alucinar?". Pode, e por isso há três defesas: (1) forçar um formato curto e fácil de checar (a Anthropic recomenda restringir a saída, por exemplo "responda só sim ou não", e delimitar o texto avaliado com tags como `<response>` [5]); (2) pedir a crítica *antes* do veredicto, o que também ajuda a você a depurar; (3) validar os números do juiz regularmente contra rótulos humanos.

## Na prática

### Sem código

Você pode testar um juiz no claude.ai. Cole um parágrafo de documento (por exemplo, uma regra de reembolso), uma pergunta e uma resposta que contenha um erro sutil, como um prazo trocado. Peça: "Avalie se a resposta é fiel ao documento. Escreva uma crítica de uma frase e depois diga pass ou fail." Observe se o juiz pegou o erro e se a crítica faz sentido.

Agora teste o viés de posição. Em uma nova conversa, mostre duas respostas, A e B, e peça qual é melhor. Em outra conversa, repita com as mesmas respostas na ordem invertida. <mark>Se o veredicto mudar só porque a ordem mudou, você viu o viés.</mark> É por isso que um juiz precisa ser conferido, e não aceito de olhos fechados.

### Com código

O código abaixo define um juiz que lê um documento, uma pergunta e uma resposta, e devolve uma crítica curta mais o veredicto `pass` ou `fail`. Depois, a função `calibrar` compara o juiz com rótulos humanos e imprime TPR e TNR. As contas de TPR, TNR e kappa aparecem acima, calculadas separadamente.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
import json
from anthropic import Anthropic

client = Anthropic()

# O prompt do juiz: critério + exemplos do especialista + formato da resposta
PROMPT_JUIZ = """Você avalia respostas de um assistente de suporte.
Critério: a resposta é fiel ao DOCUMENTO, sem afirmar nada que ele não diga.

Exemplos de julgamento de um especialista:
- Resposta "O prazo é 7 dias." / documento diz 7 dias -> pass
- Resposta "O prazo é 30 dias." / documento diz 7 dias -> fail (número errado)

<documento>{documento}</documento>
<pergunta>{pergunta}</pergunta>
<resposta>{resposta}</resposta>

Responda só com JSON: {{"critica": "<uma ou duas frases>", "veredito": "pass" ou "fail"}}"""

def julgar(documento: str, pergunta: str, resposta: str) -> dict:
    msg = client.messages.create(
        model="claude-sonnet-5-5",  # diferente do modelo que gerou a resposta
        max_tokens=300,
        messages=[{"role": "user", "content": PROMPT_JUIZ.format(
            documento=documento, pergunta=pergunta, resposta=resposta)}],
    )
    texto = msg.content[0].text
    try:
        v = json.loads(texto)
        assert v["veredito"] in ("pass", "fail")   # valida o formato
        return v
    except (json.JSONDecodeError, KeyError, AssertionError):
        # Nunca descarte em silêncio: um juiz que quebra tem que aparecer nos números
        return {"critica": f"saída inválida: {texto[:80]}", "veredito": "erro"}

def calibrar(rotulos: list[dict]) -> None:
    """rotulos: [{documento, pergunta, resposta, humano: 'pass'|'fail'}]"""
    tp = fn = tn = fp = 0  # acertos e erros do juiz, contra o humano
    for r in rotulos:
        juiz = julgar(r["documento"], r["pergunta"], r["resposta"])["veredito"]
        if r["humano"] == "pass":
            tp += juiz == "pass"; fn += juiz != "pass"
        else:
            tn += juiz == "fail"; fp += juiz != "fail"
    print(f"TPR={tp/(tp+fn):.2f}  TNR={tn/(tn+fp):.2f}")
```

Ferramentas prontas também trazem juízes: o Promptfoo tem a verificação `llm-rubric`, o DeepEval tem a métrica `GEval` e o Ragas traz métricas baseadas em LLM voltadas a RAG [7][8][9]. Em qualquer uma, valide o juiz contra rótulos humanos antes de confiar.

## Decisões e trade-offs

- **Qual modelo usar como juiz.** Prefira um modelo diferente do que gerou a resposta [5]. Hamel aconselha o modelo mais capaz que você puder pagar durante o desenvolvimento do juiz. Teste com seus casos rotulados.
- **Com ou sem raciocínio.** Pedir a crítica antes do veredicto ajuda no desenvolvimento, ao custo de mais tempo. Em produção, um classificador menor pode servir como guardrail (uma trava automática) [4].
- **Um juiz por critério.** <mark>Um prompt que avalia cinco coisas se confunde.</mark> Prefira um juiz sim/não por critério (veja [Rubricas](05-rubricas.md)).
- **Quando usar código no lugar.** <mark>Se uma verificação simples resolve (regex, formato, fato obrigatório), use-a</mark>: é grátis e não erra por "humor".
- **Painel de juízes.** Vários modelos menores votando podem se correlacionar melhor com humanos que um único juiz forte, por menos custo.
- **Quantos exemplos para validar.** Hamel fala em cerca de 100 exemplos rotulados por modo de falha para validar um juiz [1]. Com poucos, trate a calibração como indício, não como prova.

## Erros comuns

- Usar anotadores sem experiência no assunto, o que pode inflar a correlação [4].
- Ignorar saídas inválidas do juiz (JSON quebrado) em vez de contá-las como erro.
- Esquecer de recalibrar quando o modelo juiz ou o produto muda.

## Resumo para fixar

- Um juiz LLM corrige respostas em escala seguindo critérios escritos, mas só vale depois de calibrado contra um especialista.
- Prefira veredicto binário com crítica escrita a notas de 1 a 5.
- Meça TPR e TNR (ou kappa), nunca só a concordância: um juiz que aprova tudo pode "acertar 90%".
- Separe os exemplos rotulados em treino (dentro do prompt), desenvolvimento (para ajustar) e teste (usado uma vez).
- Conheça os vícios: posição, verbosidade e autopreferência. Troque a ordem, use um juiz diferente e vigie o comprimento.
- Os critérios evoluem enquanto você olha os dados; recalibre quando o modelo ou o produto mudar.

## Para ir além

- **Números do artigo fundador.** Um juiz forte (GPT-4) chegou a mais de 80% de concordância com preferências humanas, nível parecido com o de duas pessoas entre si [3].
- **Viés de posição em números.** No estudo do MT-Bench (um conjunto de perguntas para comparar modelos), o viés apareceu em cerca de 50% dos casos com GPT-3.5 e 70% com Claude-v1, segundo o resumo de Eugene Yan [4]. No mesmo texto, um avaliador com 80% de concordância com humanos tinha kappa de apenas 0,62 [4].
- **Resultado da Honeycomb.** Com o prompt descrito acima, a equipe chegou a mais de 90% de concordância com o especialista em três rodadas de ajuste [1][2].
- **Tamanho dos grupos.** Hamel recomenda de 30 a 50 exemplos de cada rótulo nos grupos de desenvolvimento e de teste, e avisa que com menos de 60 exemplos os intervalos de confiança costumam ser largos demais [1].
- **`llm-rubric` do Promptfoo.** O critério vai em `value`, e o juiz devolve `reason`, `score` (0 a 1) e `pass`; o teste só passa se `pass` for verdadeiro e o `score` atingir o `threshold` (nota mínima). O DeepEval tem a métrica `GEval`, em que você descreve o critério em linguagem natural e define um `threshold` [7][8].
- **Painel de juízes e parâmetros.** Num trabalho resumido por Eugene Yan, três modelos menores votando se correlacionaram melhor com humanos que um único juiz forte, por cerca de um sétimo do custo [4]. Como o `claude-sonnet-5-5` não aceita `temperature`, o código deste tópico não passa esse parâmetro.

## Como estudar

1. Leia o artigo de Hamel sobre juízes [1] e depois o de Eugene Yan [4], para conhecer os vícios.
2. Rotule à mão 30 respostas do seu sistema como pass/fail, com uma frase de crítica cada.
3. Rode o código acima, calcule TPR e TNR, ajuste o prompt e veja se melhora nos casos de ajuste. Resultado esperado: um primeiro juiz costuma ter TPR alto e TNR baixo (aprova demais); o trabalho é subir o TNR sem derrubar o TPR.
4. Assista a um dos vídeos abaixo.

## Vídeos para estudar

- **"Seu Agente de IA É BOM MESMO? Conheça a técnica LLM as a Judge"**, canal Ronnald Hawk | Engenharia de IA, cerca de 25 minutos, em português. Apresenta a técnica de LLM as a Judge para avaliar agentes de IA. Porta de entrada em português. https://www.youtube.com/watch?v=Xr-IWF4GIiU
- **"3. Tutorial: How to create an LLM judge and align with human labels"**, canal Evidently AI, cerca de 24 minutos, em inglês. Tutorial de como criar um juiz LLM e alinhá-lo a rótulos humanos, o centro deste tópico. Para ver a calibração na prática. https://www.youtube.com/watch?v=kP_aaFnXLmY
- **"How to Systematically Setup LLM Evals (Metrics, Unit Tests, LLM-as-a-Judge)"**, canal Dave Ebbelaar, cerca de 55 minutos, em inglês. Mostra onde o juiz LLM entra num sistema de evals completo. Para quem quer o quadro geral. https://www.youtube.com/watch?v=a3SMraZWNNs

## Conecta com

- [Golden set](01-golden-set.md): de onde vêm os casos a julgar.
- [Rubricas](05-rubricas.md): como escrever o critério do juiz.
- [Evals no CI](03-evals-no-ci.md): rodar o juiz a cada mudança.
- [Alucinação](../01-fundamentos/06-alucinacao.md): fidelidade ao contexto é o critério clássico.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): juiz e gerador são escolhas separadas.

## Fontes

1. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/ (roadmap)
2. Hamel Husain. "A Field Guide to Rapidly Improving AI Products". https://hamel.dev/blog/posts/field-guide/
3. Lianmin Zheng et al. "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena". https://arxiv.org/abs/2306.05685
4. Eugene Yan. "Evaluating the Effectiveness of LLM-Evaluators (aka LLM-as-Judge)". https://eugeneyan.com/writing/llm-evaluators (roadmap)
5. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
6. Shreya Shankar et al. "Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences" (UIST 2024). https://arxiv.org/abs/2404.12272
7. Promptfoo. "LLM Rubric". https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/
8. DeepEval. "Getting started". https://deepeval.com/docs/getting-started (roadmap)
9. Ragas. Documentação. https://docs.ragas.io/en/stable/
10. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/
