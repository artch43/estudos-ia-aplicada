---
titulo: Golden set
etapa: 04 · Evals
ordem: 1
resumo: Uma lista fixa de casos reais com a resposta ou a fonte esperada, que transforma "parece melhor" em "passou de 38 para 44 de 50".
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Golden set é a sua "prova de vestibular" para o sistema de IA: uma lista fixa de perguntas com a resposta esperada, que você aplica toda vez que muda algo, para saber com números se melhorou ou piorou.

## Por que isso importa

Imagine um professor que, a cada semana, muda o jeito de dar aula mas nunca aplica a mesma prova. Ele não tem como saber se os alunos estão aprendendo mais ou menos. Com sistemas de IA acontece igual.

Você troca o prompt (o texto de instruções que você manda ao modelo), testa três perguntas na mão, gosta das respostas e publica. Dois dias depois, um usuário reclama de uma pergunta que funcionava na semana passada. Sem casos fixos, você não sabe se a sua mudança quebrou algo, e cada ajuste conserta uma coisa e estraga outra sem ninguém perceber.

Hamel Husain, que ajudou várias empresas a construir produtos de IA, aponta que a falta de um sistema de avaliação é a causa mais comum de produtos que ficam travados na fase de demonstração [1].

Exemplo: um assistente de suporte responde sobre reembolso. Com um golden set de 40 perguntas, você troca o modelo e vê "36 de 40 corretas, antes eram 38". Agora dá para olhar exatamente quais duas pioraram.

## Como funciona

### O que tem em cada caso

Cada linha do golden set é um caso de teste. Ele precisa de poucos campos:

| Campo | Para que serve |
|---|---|
| `id` | Um nome único, para acompanhar o caso ao longo do tempo |
| `pergunta` | A entrada, do jeito que o usuário escreve (com erro de digitação, gíria) |
| `resposta_esperada` | A resposta de referência, ou os fatos que ela precisa conter |
| `fontes_esperadas` | Quais documentos a busca deveria trazer (útil para as [métricas de retrieval](04-metricas-de-retrieval.md)) |
| `tags` | A categoria: "reembolso", "caso extremo", "pergunta sem resposta" |
| `origem` | De onde veio: produção, gerado por IA, bug reportado |

### De onde vêm os casos

1. **Uso real.** Perguntas que usuários de verdade fizeram são a melhor fonte, porque mostram como as pessoas escrevem. Antes de guardar, apague dados pessoais.
2. **Falhas conhecidas.** Todo erro reportado vira um caso. Assim o golden set cresce justamente onde o sistema é frágil, e o mesmo erro não volta sem você ver.
3. **Casos gerados por IA (dados sintéticos).** Um modelo pode inventar perguntas variadas a partir dos seus documentos, cobrindo situações que ainda não apareceram. Hamel recomenda que o modelo crie só as perguntas, e que um humano julgue as respostas [2].
4. **Casos extremos.** A documentação da Anthropic pede que os testes reflitam a variedade real de entradas, incluindo as irrelevantes, muito longas, ambíguas ou maliciosas [3]. Inclua perguntas que o sistema deve recusar ou responder "não sei".

### Quantos casos

Para começar, 30 a 50 bastam. Hamel sugere iniciar com cerca de 30 exemplos revisados por um especialista, só para descobrir os tipos de falha [2]. A Anthropic diz que muitas perguntas corrigidas automaticamente, mesmo com sinal um pouco mais fraco, valem mais que poucas corrigidas à mão com perfeição [3]. Comece pequeno e cresça com o tempo.

### Defina "bom" antes de montar os casos

Um critério de sucesso precisa ser específico e mensurável. A documentação da Anthropic dá o contraste: "saídas seguras" é vago; "menos de 0,1% de saídas sinalizadas por toxicidade em 10.000 testes" dá para medir [3]. Sem isso, o golden set mede qualquer coisa.

### Níveis de avaliação

Hamel organiza as avaliações em três níveis, do mais barato ao mais caro [1]. Primeiro, testes unitários: verificações rápidas que rodam a cada mudança. Depois, avaliação por pessoas e por modelos, sobre o histórico de conversas registrado. Por fim, testes A/B, que comparam duas versões com usuários reais. O golden set alimenta principalmente os dois primeiros.

## Na prática

O exemplo abaixo guarda os casos num arquivo de texto (um caso por linha, formato JSONL) e roda o sistema em todos. Ao final, imprime a taxa de acerto e quais casos falharam. A correção é feita por código: ele só confere se os fatos obrigatórios aparecem na resposta.

```jsonl
{"id": "reembolso-01", "pergunta": "Quanto tempo tenho para pedir reembolso?", "fatos_obrigatorios": ["7 dias"], "fontes_esperadas": ["politica-reembolso"], "tags": ["reembolso"]}
{"id": "fora-escopo-01", "pergunta": "Qual a previsão do tempo amanhã?", "fatos_obrigatorios": [], "deve_recusar": true, "tags": ["fora-de-escopo"]}
```

```python
import json
from anthropic import Anthropic

client = Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

def responder(pergunta: str) -> str:
    # Aqui entra o seu sistema de verdade (RAG, prompt etc.).
    msg = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=500,
        messages=[{"role": "user", "content": pergunta}],
    )
    return msg.content[0].text

def avaliar(caminho: str) -> float:
    # Lê um caso por linha do arquivo
    casos = [json.loads(l) for l in open(caminho, encoding="utf-8")]
    acertos = 0
    for caso in casos:
        saida = responder(caso["pergunta"]).lower()
        # Passa se TODOS os fatos obrigatórios aparecem na resposta
        ok = all(f.lower() in saida for f in caso["fatos_obrigatorios"])
        acertos += ok
        if not ok:
            print("FALHOU:", caso["id"])
    return acertos / len(casos)

print(f"Taxa de acerto: {avaliar('golden.jsonl'):.0%}")
```

Ferramentas como Promptfoo (casos num arquivo YAML, com `tests` e `assert`) e Braintrust (um dataset usado por uma função `Eval()`) fazem o mesmo e ainda guardam o histórico de cada execução [4][5]. Veja mais em [Evals no CI](03-evals-no-ci.md).

## Decisões e trade-offs

- **Resposta exata ou critérios?** Para classificar ou extrair dados, compare com a resposta exata. Para texto livre, liste fatos obrigatórios ou use um [juiz LLM](02-llm-as-judge.md) com [rubrica](05-rubricas.md).
- **Aprovado/reprovado ou nota?** Comece com aprovado/reprovado. Notas de 1 a 5 parecem precisas, mas geram discordância [2].
- **Tamanho.** 30 a 50 casos detectam regressões grandes, mas diferenças pequenas se perdem no ruído. Para distinguir 2 pontos percentuais, você precisa de centenas de casos.
- **Gerar casos com o mesmo modelo avaliado.** Cuidado: perguntas criadas por um modelo tendem a ser fáceis para ele mesmo.
- **Atualização.** O golden set vive e cresce, mas guarde a versão de cada execução para poder comparar com as antigas.

## Erros comuns

- Montar o golden set só com perguntas fáceis, inventadas por quem construiu o sistema.
- Não incluir casos em que a resposta certa é "não sei" ou uma recusa.
- Ajustar o prompt até passar em todos os casos. É como decorar a prova: reserve uma parte dos casos que você nunca usa para ajustar.
- Exigir 100% de aprovação. Hamel lembra que a meta de aprovação é uma decisão de produto, não precisa ser 100% [1].
- Deixar de olhar os dados. Ler as respostas continua indispensável, mesmo com tudo automatizado [1].
- Guardar dados pessoais de usuários num arquivo no repositório.

## Como estudar

1. Leia o artigo de Hamel Husain [1] e a página da Anthropic sobre critérios de sucesso [3].
2. Pegue um projeto seu (o RAG da etapa 02, por exemplo), escreva 20 perguntas reais e anote a resposta esperada de cada uma.
3. Rode o código acima, anote a taxa, troque o modelo ou o prompt e compare. Depois leia as falhas uma por uma.

## Conecta com

- [Alucinação](../01-fundamentos/06-alucinacao.md): casos "não sei" mostram se o modelo inventa respostas.
- [LLM-as-judge](02-llm-as-judge.md): para corrigir respostas em texto livre.
- [Evals no CI](03-evals-no-ci.md): rodar o golden set a cada mudança.
- [Métricas de retrieval](04-metricas-de-retrieval.md): as `fontes_esperadas` viram o gabarito da busca.
- [Observabilidade](../07-producao/01-observabilidade.md): conversas reais de produção alimentam novos casos.

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/ (roadmap)
2. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/
3. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (roadmap)
4. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
5. Braintrust. "Run evals with the SDK". https://docs.braintrust.dev/start/eval-sdk
6. Promptfoo. "Intro". https://www.promptfoo.dev/docs/intro/ (roadmap)
