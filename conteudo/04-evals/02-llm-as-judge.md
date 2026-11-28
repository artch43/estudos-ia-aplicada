---
titulo: LLM-as-judge
etapa: 04 · Evals
ordem: 2
resumo: Usar um modelo para corrigir respostas em escala, desde que o juiz seja calibrado contra notas de um especialista humano.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

LLM-as-judge ("modelo de linguagem como juiz") é pedir a uma IA que corrija as respostas de outra, seguindo critérios escritos, como um professor-assistente que corrige provas, mas só dá para confiar nele depois de conferir se concorda com o professor de verdade.

## Por que isso importa

Existem coisas que código simples consegue conferir: o JSON está válido? A resposta contém "7 dias"? Mas "a resposta é clara e fiel ao documento?" não cabe numa verificação automática comum. E corrigir mil respostas à mão a cada mudança no prompt é inviável.

Um juiz LLM faz essa correção em minutos e por poucos centavos. O risco é o juiz errar sempre do mesmo jeito e você decidir em cima de uma régua torta. Hamel Husain avisa que juízes prontos, sem validação, são pouco confiáveis, e que o valor do processo está em olhar os dados com cuidado, com o juiz como apoio [1].

## Como funciona

### A receita, em passos

Resumo do processo de Hamel Husain [1]:

1. **Escolha o especialista de domínio.** Uma ou duas pessoas cujo julgamento define o que é "aceitável". Se você não é especialista no assunto, não faça esse papel sozinho.
2. **Monte exemplos variados.** Misture situações, tipos de usuário e dados reais com dados gerados por IA.
3. **Colete veredictos de "passou" ou "falhou", com uma crítica escrita.** Nada de nota de 1 a 5. Comece com cerca de 30 exemplos.
4. **Conserte os problemas óbvios** antes de construir o juiz.
5. **Escreva o prompt do juiz aos poucos**, usando as críticas do especialista como exemplos dentro do prompt, e compare as decisões do juiz com as dele.
6. **Meça em casos separados.** Divida os exemplos rotulados em três grupos: um para pôr no prompt, um para ajustar, e um para o teste final, usado uma vez só, com o prompt já congelado.
7. **Repita** quando trocar de modelo ou o produto mudar.

### Como medir se o juiz presta

Dizer "o juiz concorda com o humano em 90% dos casos" pode enganar. Se 90% das respostas já são boas, um juiz que aprova tudo, sem ler, também acerta 90%. Por isso, meça duas taxas separadas [1]:

- **TPR** (taxa de verdadeiros positivos): entre as respostas que o humano marcou como boas, quantas o juiz também marcou como boas.
- **TNR** (taxa de verdadeiros negativos): entre as que o humano marcou como ruins, quantas o juiz pegou.

Quem prefere um número só pode usar o kappa de Cohen, que desconta a concordância que aconteceria por acaso. Eugene Yan mostra que um avaliador com 80% de concordância pode ter kappa de apenas 0,62 [2].

### Os vícios dos juízes

Juízes LLM têm tendências que distorcem a nota. Eugene Yan reúne as evidências [2]:

- **Viés de posição:** ao comparar duas respostas lado a lado, o juiz favorece uma posição. No MT-Bench, isso apareceu em cerca de 50% dos casos com GPT-3.5 e 70% com Claude-v1.
- **Viés de verbosidade:** respostas mais longas ganham, mesmo sem serem melhores.
- **Autopreferência:** modelos tendem a preferir texto parecido com o que eles mesmos escreveriam.

Como reduzir: inverter a ordem das respostas, usar um juiz de outra família de modelos, vigiar o efeito do comprimento e validar contra especialistas humanos.

### Nota direta ou comparação

Para critérios objetivos (a resposta é fiel? seguiu a instrução?), use veredicto direto, de preferência sim/não. Para critérios subjetivos (tom, estilo), comparar duas respostas lado a lado funciona melhor [2].

### Os critérios mudam quando você olha os dados

O artigo "Who Validates the Validators?", de Shreya Shankar e colegas, descreve o "criteria drift" (deriva dos critérios): você precisa de critérios para avaliar, mas ao avaliar respostas você muda os critérios. Os autores concluem que não dá para definir tudo antes de ver as saídas [3]. Por isso o processo é iterativo.

## Na prática

O código abaixo define um juiz que lê um documento, uma pergunta e uma resposta, e devolve uma crítica curta mais o veredicto `pass` ou `fail`. Depois, a função `calibrar` compara o juiz com rótulos humanos e imprime TPR e TNR.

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
        model="claude-sonnet-5-5",  # de preferência de outra família que o gerador
        max_tokens=300,
        messages=[{"role": "user", "content": PROMPT_JUIZ.format(
            documento=documento, pergunta=pergunta, resposta=resposta)}],
    )
    return json.loads(msg.content[0].text)  # em produção, trate JSON inválido

def calibrar(rotulos: list[dict]) -> None:
    """rotulos: [{documento, pergunta, resposta, humano: 'pass'|'fail'}]"""
    tp = fn = tn = fp = 0  # acertos e erros do juiz, contra o humano
    for r in rotulos:
        juiz = julgar(r["documento"], r["pergunta"], r["resposta"])["veredito"]
        if r["humano"] == "pass":
            tp += juiz == "pass"; fn += juiz == "fail"
        else:
            tn += juiz == "fail"; fp += juiz == "pass"
    print(f"TPR={tp/(tp+fn):.2f}  TNR={tn/(tn+fp):.2f}")
```

As ferramentas também trazem juízes prontos. No Promptfoo, o tipo de verificação `llm-rubric` recebe o critério em `value` e o juiz devolve `reason`, `score` (0 a 1) e `pass`; o teste só passa se `pass` for verdadeiro e o `score` atingir o `threshold` (nota mínima) [4]. O DeepEval tem a métrica `GEval`, em que você descreve o critério em linguagem natural e define um `threshold`, rodando com `deepeval test run` [5]. O Ragas traz métricas baseadas em LLM voltadas a RAG [6]. Em qualquer uma, valide o juiz contra rótulos humanos antes de confiar.

## Decisões e trade-offs

- **Qual modelo usar como juiz.** A documentação da Anthropic recomenda avaliar com um modelo diferente do que gerou a resposta [7]. Modelos maiores costumam julgar melhor, mas custam mais; teste com seus casos rotulados.
- **Com ou sem raciocínio.** Pedir a crítica antes do veredicto ajuda no desenvolvimento, ao custo de mais tempo. Em produção, um classificador menor pode servir como guardrail (uma trava automática) [2].
- **Um juiz por critério.** Um prompt que avalia cinco coisas se confunde. Prefira um juiz sim/não por critério (veja [Rubricas](05-rubricas.md)).
- **Quando usar código no lugar.** Se uma verificação simples resolve (regex, formato, fato obrigatório), use-a: é grátis e não erra por "humor".
- **Painel de juízes.** Eugene Yan cita trabalhos em que um grupo de modelos menores superou um único juiz forte, gastando menos [2].

## Erros comuns

- Aceitar o juiz sem comparar com rótulos humanos.
- Olhar só a concordância geral e ignorar TPR/TNR quando as falhas são raras.
- Usar o mesmo modelo para gerar e julgar e estranhar as notas altas.
- Escalas de 1 a 5 sem definir o que é cada nota.
- Esquecer de recalibrar quando o modelo juiz ou o produto muda.
- Usar anotadores sem experiência no assunto, o que pode inflar a correlação [2].
- Colocar no prompt os mesmos exemplos usados para medir o juiz: ele "cola" da prova.

## Como estudar

1. Leia o artigo de Hamel sobre juízes [1] e depois o de Eugene Yan [2], para conhecer os vícios.
2. Rotule à mão 30 respostas do seu sistema como pass/fail, com uma frase de crítica cada.
3. Rode o código acima, calcule TPR e TNR, ajuste o prompt e veja se melhora nos casos de ajuste.

## Conecta com

- [Golden set](01-golden-set.md): de onde vêm os casos a julgar.
- [Rubricas](05-rubricas.md): como escrever o critério do juiz.
- [Evals no CI](03-evals-no-ci.md): rodar o juiz a cada mudança.
- [Alucinação](../01-fundamentos/06-alucinacao.md): fidelidade ao contexto é o critério clássico.
- [Escolha de modelo](../05-custo-e-latencia/01-escolha-de-modelo.md): juiz e gerador são escolhas separadas.

## Fontes

1. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/ (roadmap)
2. Eugene Yan. "Evaluating the Effectiveness of LLM-Evaluators (aka LLM-as-Judge)". https://eugeneyan.com/writing/llm-evaluators (roadmap)
3. Shreya Shankar et al. "Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences" (UIST 2024). https://arxiv.org/abs/2404.12272
4. Promptfoo. "LLM Rubric". https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/
5. DeepEval. "Getting started". https://deepeval.com/docs/getting-started (roadmap)
6. Ragas. Documentação. https://docs.ragas.io/en/stable/
7. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
