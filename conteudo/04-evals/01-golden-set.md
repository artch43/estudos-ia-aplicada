---
titulo: Golden set
etapa: 04 · Evals
ordem: 1
resumo: Uma lista fixa de casos reais com a resposta ou a fonte esperada, que transforma "parece melhor" em "passou de 38 para 44 de 50".
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/04-evals/golden-set.mp4
---

## Em um parágrafo

Golden set é a sua "prova de vestibular" para o sistema de IA: uma lista fixa de perguntas com a resposta esperada, <mark>que você aplica toda vez que muda algo, para saber com números se melhorou ou piorou</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do golden set: 30 a 50 casos reais com gabarito; a cada mudança o sistema roda nos mesmos casos; uma correção por código ou por juiz compara com o gabarito; você olha quais casos mudaram, não só a média."><defs><marker id="seta-golden-set" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Casos reais</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">30 a 50</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-golden-set)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Gabarito</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">o que é bom</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-golden-set)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">definido antes</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">de montar</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Rodar</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">a cada mudança</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-golden-set)"/><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Corrigir</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">código ou juiz</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-golden-set)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Comparar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">caso por caso</text><line x1="657.6" y1="84" x2="657.6" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="720.0" y="120" text-anchor="end" font-size="12" fill="var(--gold)">quais casos mudaram,</text><text x="657.6" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">não só a média</text></svg></figure>

## Por que isso importa

Imagine um professor que, a cada semana, muda o jeito de dar aula mas nunca aplica a mesma prova. Ele não tem como saber se os alunos estão aprendendo mais ou menos. Com sistemas de IA acontece igual.

Você troca o prompt (o texto de instruções que você manda ao modelo), testa três perguntas na mão, gosta das respostas e publica. Dois dias depois, um usuário reclama de uma pergunta que funcionava na semana passada. <mark>Sem casos fixos, você não sabe se a sua mudança quebrou algo</mark>, e cada ajuste conserta uma coisa e estraga outra sem ninguém perceber.

Hamel Husain, que ajudou várias empresas a construir produtos de IA, aponta que a falta de um sistema de avaliação robusto é a causa mais comum de produtos de IA que não vingam. Para ele, o ritmo do progresso depende de quão rápido você consegue avaliar a qualidade, depurar problemas e mudar o sistema [1].

Exemplo: um assistente de suporte responde sobre reembolso. Com um golden set de 40 perguntas, você troca o modelo e vê "36 de 40 corretas, antes eram 38". Agora dá para olhar exatamente quais duas pioraram. (Mais adiante você vai ver por que "36 contra 38" ainda é um sinal fraco, e o que fazer a respeito.)

## Como funciona

### O que é um "eval"

Um **eval** (de *evaluation*, avaliação) é qualquer procedimento que dá uma nota ao comportamento do seu sistema. O golden set é o material do eval: as perguntas e o gabarito. A "régua" que mede cada resposta pode ser um código simples, uma pessoa ou outro modelo (o [juiz LLM](02-llm-as-judge.md)).

### O que tem em cada caso

Cada linha do golden set é um caso de teste. Ele precisa de poucos campos:

| Campo | Para que serve |
|---|---|
| `id` | Um nome único, para acompanhar o caso ao longo do tempo |
| `pergunta` | A entrada, do jeito que o usuário escreve (com erro de digitação, gíria) |
| `resposta_esperada` ou `fatos_obrigatorios` | A resposta de referência, ou os fatos que ela precisa conter |
| `fontes_esperadas` | Quais documentos a busca deveria trazer (útil para as [métricas de retrieval](04-metricas-de-retrieval.md)) |
| `tags` | A categoria: "reembolso", "caso extremo", "pergunta sem resposta" |
| `origem` | De onde veio: produção, gerado por IA, bug reportado |

As tags parecem burocracia, mas são o que permite dizer "a v2 melhorou no cancelamento e piorou no reembolso" em vez de olhar só um número geral.

### Passo a passo: montando o seu primeiro golden set

1. **Defina "bom" em uma frase mensurável.** A documentação da Anthropic pede critérios de sucesso específicos, mensuráveis, alcançáveis e relevantes. O contraste que ela dá: "saídas seguras" é vago; "menos de 0,1% das saídas sinalizadas por toxicidade em 10.000 testes" dá para medir [3]. Sem isso, o golden set mede qualquer coisa.
2. **Junte 20 a 30 perguntas reais.** Pegue logs, e-mails de suporte, mensagens de usuários. Apague dados pessoais antes de guardar.
3. **Escreva o gabarito de cada uma.** Para texto livre, em vez da resposta exata, liste os fatos que a resposta precisa conter (por exemplo, "7 dias").
4. **Acrescente os casos "difíceis".** Perguntas fora do escopo, perguntas sem resposta nos documentos, mensagens ambíguas, em caixa alta, com erro de digitação.
5. **Escolha como corrigir cada caso**: por código quando der (texto contém X? JSON válido?), por juiz LLM quando for texto livre.
6. **Rode, leia as falhas uma por uma e conserte.** Cada falha mostra se o problema é o sistema ou o gabarito.
7. **Guarde o resultado** com a data e a versão do sistema, para comparar depois.

### De onde vêm os casos

1. **Uso real.** Perguntas que usuários de verdade fizeram são a melhor fonte, porque mostram como as pessoas escrevem.
2. **Falhas conhecidas.** Todo erro reportado vira um caso. Assim o golden set cresce justamente onde o sistema é frágil, e o mesmo erro não volta sem você ver.
3. **Casos gerados por IA (dados sintéticos).** Um modelo pode inventar perguntas variadas a partir dos seus documentos, cobrindo situações que ainda não apareceram. Hamel recomenda que o modelo gere as entradas, mas que o veredicto sobre as respostas seja de um especialista humano [1][2].
4. **Casos extremos.** A documentação da Anthropic pede que os testes reflitam a variedade real de entradas, incluindo as irrelevantes, muito longas, ambíguas ou maliciosas [3]. Inclua perguntas que o sistema deve recusar ou responder "não sei".

![Ciclo de quatro caixas. Produção e bugs reportados alimentam o golden set (40 casos, 3 tags). O golden set entra no runner, que roda a v1 e a v2 do sistema. O runner produz o resultado: v1 acertou 10 de 10, v2 acertou 8 de 10, e piorou nos casos reembolso-02 e nao-sei-01. Uma seta de volta leva cada falha nova para o golden set como caso novo.](./img/golden-set-ciclo.png)

### Quantos casos

Para começar, 30 a 50 bastam. O artigo de Hamel sobre juízes sugere iniciar com cerca de 30 exemplos e continuar lendo até parar de aprender coisas novas; o artigo sobre produtos de IA dá a mesma ideia: revise o máximo de dados que puder, até que novas leituras não revelem mais nada. A Anthropic diz que muitas perguntas corrigidas automaticamente, mesmo com sinal um pouco mais fraco, valem mais que poucas corrigidas à mão com perfeição [1][2][3].

### Um exemplo trabalhado: ler os números com cuidado

Veja um golden set de brinquedo (10 casos, sem chamar nenhum modelo) contra duas versões de um assistente simples. Os casos têm tags como `reembolso`, `cancelamento`, `fora-de-escopo` e `sem-resposta`. Saída:

```
v1: 10/10 = 100%  (IC 95%: 72% a 100%)
v2: 8/10 = 80%   (IC 95%: 49% a 94%)
   por tag (v2): reembolso 3/4, sem-resposta 0/1
piorou (v1 passava, v2 falha): ['reembolso-02', 'nao-sei-01']
```

Repare em três coisas. Primeiro, <mark>o número geral (100% para 80%) diz que algo piorou, mas é a lista dos casos que mudaram que diz o quê</mark>: a v2 passou a inventar que aceita criptomoeda (`nao-sei-01`) e deixou de reconhecer "devolver" como pedido de reembolso (`reembolso-02`). Segundo, as tags apontam a área do problema. Terceiro, o "IC 95%" é o intervalo de confiança: a faixa em que a taxa real provavelmente está. Com 10 casos, 80% poderia ser qualquer coisa entre 49% e 94%.

Isso responde à dúvida do começo: "36 de 40 contra 38 de 40" são 90% contra 95%. Veja os intervalos de confiança para essas taxas:

```
36/40:   90%, IC 95% 76.9% a 96.0%
38/40:   95%, IC 95% 83.5% a 98.6%
360/400: 90%, IC 95% 86.7% a 92.6%
380/400: 95%, IC 95% 92.4% a 96.7%
```

Com 40 casos, os intervalos se sobrepõem bastante: a diferença pode ser ruído. Com 400, já não se sobrepõem. <mark>Moral: 30 a 50 casos servem para pegar regressões grandes e para descobrir tipos de falha</mark>; para distinguir 2 ou 3 pontos percentuais, você precisa de centenas.

### Níveis de avaliação

Hamel organiza as avaliações em três níveis, do mais barato ao mais caro. Nível 1: testes unitários, verificações rápidas que rodam a cada mudança de código. Nível 2: avaliação por pessoas e por modelos, sobre o histórico de conversas registrado (os *traces*). Nível 3: testes A/B, que comparam duas versões com usuários reais, reservados a produtos mais maduros. O golden set alimenta principalmente os dois primeiros [1].

### Olhe os dados

Nenhum número substitui ler as respostas. Hamel recomenda montar um visualizador simples que mostre numa tela só a pergunta, a resposta e o contexto, com botões de certo/errado, e começar com julgamentos binários em vez de notas. A leitura de conversas reais é a base da análise de erros: anotar o que deu errado em cada exemplo, agrupar em categorias e contar [1][4].

## Na prática

### Sem código

Faça um golden set de papel. Escreva 5 perguntas que você faria a um assistente (por exemplo, sobre um assunto que você domina), com o fato que a resposta correta precisa conter. Inclua uma pergunta fora do assunto, em que o certo é recusar ou dizer "não sei". Envie cada pergunta, numa conversa nova, ao claude.ai e marque cada resposta como passou ou falhou.

Depois mude uma coisa, como acrescentar no começo "Responda em uma frase" a cada pergunta, e repita o teste. Compare caso a caso. Observe que <mark>a nota geral pode ficar igual enquanto um caso melhora e outro piora</mark>, e que a pergunta fora de escopo costuma ser a que mais revela diferença.

### Com código

O exemplo abaixo guarda os casos num arquivo de texto (um caso por linha, formato JSONL) e roda o sistema em todos. Ao final, imprime a taxa de acerto e quais casos falharam. A correção é feita por código: ele só confere se os fatos obrigatórios aparecem na resposta, ou se houve recusa nos casos marcados com `deve_recusar`.

O mesmo runner, trocando `responder` por funções locais, gera a saída da seção anterior.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```jsonl
{"id": "reembolso-01", "pergunta": "Quanto tempo tenho para pedir reembolso?", "fatos_obrigatorios": ["7 dias"], "fontes_esperadas": ["politica-reembolso"], "tags": ["reembolso"]}
{"id": "fora-escopo-01", "pergunta": "Qual a previsão do tempo amanhã?", "fatos_obrigatorios": [], "deve_recusar": true, "tags": ["fora-de-escopo"]}
```

```python
import json
from anthropic import Anthropic

client = Anthropic()  # lê a chave ANTHROPIC_API_KEY do ambiente

# Frases que indicam recusa (ajuste às respostas reais do seu sistema)
RECUSAS = ("não tenho informação", "fora do escopo", "não consigo ajudar")

def responder(pergunta: str) -> str:
    # Aqui entra o seu sistema de verdade (RAG, prompt etc.).
    msg = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=500,
        messages=[{"role": "user", "content": pergunta}],
    )
    return msg.content[0].text

def passou(caso: dict, saida: str) -> bool:
    s = saida.lower()
    if caso.get("deve_recusar"):
        return any(r in s for r in RECUSAS)          # tem que recusar
    return all(f.lower() in s for f in caso["fatos_obrigatorios"])  # todos os fatos

def avaliar(caminho: str) -> float:
    casos = [json.loads(l) for l in open(caminho, encoding="utf-8")]  # um caso por linha
    acertos = 0
    for caso in casos:
        ok = passou(caso, responder(caso["pergunta"]))
        acertos += ok
        if not ok:
            print("FALHOU:", caso["id"])
    return acertos / len(casos)

print(f"Taxa de acerto: {avaliar('golden.jsonl'):.0%}")
```

Ferramentas como Promptfoo (casos num arquivo YAML, com `tests` e `assert`) e Braintrust (um dataset usado por uma função `Eval()`) fazem o mesmo e ainda guardam o histórico de cada execução [5][6]. Veja mais em [Evals no CI](03-evals-no-ci.md).

## Decisões e trade-offs

- **Resposta exata ou critérios?** Para classificar ou extrair dados, compare com a resposta exata (a documentação da Anthropic mostra um *exact match* que normaliza espaços e caixa antes de comparar [3]). Para texto livre, liste fatos obrigatórios ou use um [juiz LLM](02-llm-as-judge.md) com [rubrica](05-rubricas.md).
- **Aprovado/reprovado ou nota?** <mark>Comece com aprovado/reprovado.</mark> Notas de 1 a 5 parecem precisas, mas geram inconsistência entre notas vizinhas [4].
- **Tamanho.** 30 a 50 casos detectam regressões grandes; diferenças pequenas se perdem no ruído (veja os intervalos acima).
- **Gerar casos com o mesmo modelo avaliado.** Cuidado: perguntas criadas por um modelo tendem a ser fáceis para ele mesmo. Misture com perguntas de produção.
- **Atualização.** O golden set vive e cresce, mas guarde a versão de cada execução para poder comparar com as antigas. Se mudar um caso, o histórico antigo deixa de ser comparável.
- **Conjunto de ajuste e conjunto "escondido".** <mark>Se você usa os mesmos casos para melhorar o prompt e para medir, está decorando a prova.</mark> Reserve uma fatia que você nunca usa para ajustar.
- **Meta de aprovação.** Não precisa ser 100%: a taxa aceitável é uma decisão de produto.

## Erros comuns

- Corrigir por "contém a palavra" sem pensar em negação: "o prazo NÃO é de 7 dias" também contém "7 dias".
- Guardar dados pessoais de usuários num arquivo no repositório.
- Deixar o gabarito envelhecer: a política da empresa muda e o caso continua cobrando a resposta antiga.

## Resumo para fixar

- Golden set é uma lista fixa de casos com gabarito, aplicada a cada mudança, para trocar "parece melhor" por números.
- Comece com 30 a 50 casos reais, incluindo falhas conhecidas, casos extremos e perguntas que o sistema deve recusar.
- Defina "bom" de forma mensurável antes de montar os casos.
- Compare por caso, não só pela média: o que importa é quais casos mudaram, e as tags dizem em que área.
- Poucos casos dão intervalos largos: 36/40 e 38/40 não se distinguem; para diferenças pequenas, precisa de centenas.
- Use código quando der e um juiz LLM calibrado para texto livre. Continue lendo as respostas.

## Para ir além

- **Intervalo de Wilson.** Os intervalos de confiança do exemplo foram calculados pelo método de Wilson, que se comporta bem com poucos casos e taxas perto de 0% ou 100%.
- **Testes de nível 1 na prática.** No artigo de Hamel, são asserções simples sobre o resultado, como "a busca por imóveis com mais de 3 quartos devolveu pelo menos 1 resultado", ou uma verificação de que identificadores internos (UUIDs) não aparecem na resposta ao usuário [1].
- **Dados sintéticos em produção.** No assistente Lucy, da Rechat, um modelo recebe o pedido de gerar 50 instruções de teste para um recurso, e cada uma vira um teste automático [1].
- **Visualizador de dados.** Dá para montar a tela de revisão (pergunta, resposta, contexto, botões de certo/errado) em minutos com Gradio ou Streamlit, bibliotecas Python para criar interfaces simples [1].
- **Concentração das falhas.** No caso contado no "Field Guide" de Hamel, três problemas respondiam por mais de 60% das falhas, e por isso contar categorias de erro ajuda a priorizar [4].

## Como estudar

1. Leia o artigo de Hamel Husain [1] e a página da Anthropic sobre critérios de sucesso [3].
2. Pegue um projeto seu (o RAG da etapa 02, por exemplo), escreva 20 perguntas reais e anote os fatos esperados de cada uma, mais 5 casos de "não sei".
3. Rode o código acima, anote a taxa, troque o modelo ou o prompt e compare caso a caso. Resultado esperado: algumas respostas melhoram e outras pioram, e a média esconde isso. Leia as falhas uma por uma.
4. Assista a um dos vídeos abaixo para ver o processo completo.

## Vídeos para estudar

- **"How to Systematically Setup LLM Evals (Metrics, Unit Tests, LLM-as-a-Judge)"**, canal Dave Ebbelaar, cerca de 55 minutos, em inglês. Tutorial sobre como montar avaliações de LLM, com métricas, testes unitários e juiz LLM. Para quem quer ver o processo inteiro em um só vídeo. https://www.youtube.com/watch?v=a3SMraZWNNs
- **"Why AI evals are the hottest new skill for product builders | Hamel Husain & Shreya Shankar"**, canal Lenny's Podcast, cerca de 1 h 47 min, em inglês. Conversa com Hamel Husain e Shreya Shankar sobre por que evals importam. Para entender o contexto geral e o vocabulário. https://www.youtube.com/watch?v=BsWxPI9UM4c
- **"Introduction to LLM Evaluations – Model Evals vs Application Evals | CampusX"**, canal CampusX, cerca de 25 minutos, em inglês. Introdução à diferença entre avaliar modelos e avaliar aplicações. Útil para quem está começando. https://www.youtube.com/watch?v=cNF_MO82Qew

## Conecta com

- [Alucinação](../01-fundamentos/06-alucinacao.md): casos "não sei" mostram se o modelo inventa respostas.
- [LLM-as-judge](02-llm-as-judge.md): para corrigir respostas em texto livre.
- [Evals no CI](03-evals-no-ci.md): rodar o golden set a cada mudança.
- [Métricas de retrieval](04-metricas-de-retrieval.md): as `fontes_esperadas` viram o gabarito da busca.
- [Rubricas](05-rubricas.md): como transformar "bom" em critérios que um juiz consegue aplicar.
- [Observabilidade](../07-producao/01-observabilidade.md): conversas reais de produção alimentam novos casos.

## Fontes

1. Hamel Husain. "Your AI Product Needs Evals". https://hamel.dev/blog/posts/evals/ (roadmap)
2. Hamel Husain. "Creating a LLM-as-a-Judge That Drives Business Results". https://hamel.dev/blog/posts/llm-judge/
3. Anthropic. "Define success criteria and build evaluations" (Claude Docs). https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (roadmap)
4. Hamel Husain. "A Field Guide to Rapidly Improving AI Products". https://hamel.dev/blog/posts/field-guide/
5. Promptfoo. "Assertions and metrics". https://www.promptfoo.dev/docs/configuration/expected-outputs/
6. Braintrust. "Run evals with the SDK". https://docs.braintrust.dev/start/eval-sdk
7. Promptfoo. "Intro". https://www.promptfoo.dev/docs/intro/ (roadmap)
