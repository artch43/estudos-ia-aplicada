---
titulo: Alucinação
etapa: 01 · Fundamentos
ordem: 6
resumo: O modelo escreve o que parece certo, não o que é verdadeiro; entender isso mostra como reduzir invenções, mesmo sem eliminá-las.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

Alucinação é quando o modelo afirma com segurança algo que parece certo mas é falso, ou que não está no material que você deu. Você a reduz dando a fonte, permitindo que ele diga "não sei" e pedindo que cite a evidência.

## Por que isso importa

Pense em um aluno que não estudou, mas não quer deixar a prova em branco. Ele escreve algo convincente, com tom de quem sabe. O professor lê e, à primeira vista, acredita.

O modelo faz algo parecido. Um assistente jurídico que cita uma lei que não existe, um bot de suporte que promete um reembolso que a política não prevê, um resumo que acrescenta um número que não estava no relatório. O texto soa certo, e é isso que torna o erro caro: ninguém desconfia.

Para quem constrói produtos com IA, o ponto central é este: alucinação não é um defeito que se conserta uma vez. É uma característica de como esses sistemas funcionam. Seu trabalho é montar o sistema para que o erro seja raro, fácil de detectar e barato.

## Como funciona

### Por que o modelo inventa

Primeiro, a intuição. Um modelo de linguagem aprende lendo uma quantidade enorme de texto e praticando um jogo: dado o começo de uma frase, prever a próxima palavra (na verdade, o próximo *token*, um pedaço de palavra). Ele fica muito bom em escrever texto provável. Mas "provável" não é "verdadeiro", e o texto que ele leu não vem marcado com "isto é fato" ou "isto é falso".

O artigo da OpenAI "Why language models hallucinate" e o paper que o acompanha (Kalai, Nachum, Vempala e Zhang) apontam duas causas que se somam [1][2]:

1. **O treino.** Regularidades, como ortografia e parênteses fechados, o modelo aprende e deixa de errar. Mas fatos soltos e raros, como o aniversário de uma pessoa pouco conhecida, não seguem padrão nenhum. Não há como "deduzir"; o modelo gera algo com cara de resposta [1]. Os autores descrevem isso como um problema de classificação: se o modelo não consegue separar com segurança o que é correto do que é incorreto, os erros aparecem naturalmente [2].
2. **A prova.** A maioria dos testes (benchmarks) usados para comparar modelos só conta acertos. Errar e deixar em branco valem o mesmo, como numa prova de múltipla escolha sem desconto por erro. Nesse jogo, chutar sempre compensa, e o modelo aprende a ser um "bom candidato a prova" [1][2].

Um exemplo numérico do artigo, no teste SimpleQA (dados do system card do GPT-5): o gpt-5-thinking-mini deixou de responder em 52% dos casos, teve 22% de acerto e 26% de erro. Já o o4-mini, mais antigo, só se absteve em 1%, acertou 24% e errou 75% [1]. Ganhou um pouco em acerto, mas pagou com muito mais erros.

Os autores concluem que alucinações não são inevitáveis, porque o modelo pode se abster. Também dizem que a acurácia nunca chegará a 100%, pois algumas perguntas não têm resposta possível [1].

### Dois tipos que vale distinguir

- **Contra o mundo:** o fato é falso (data errada, citação inventada).
- **Contra o contexto:** o modelo contradiz ou extrapola o documento que você forneceu. É o tipo mais importante em sistemas de RAG (quando o modelo responde com base em documentos buscados), e o que você mais consegue controlar.

### O que ajuda

A documentação da Claude, na página "Reduce hallucinations", lista técnicas práticas [3]:

- **Permitir "não sei".** Dar permissão explícita para admitir incerteza pode reduzir bastante a informação falsa.
- **Citar trechos literais primeiro.** Em documentos longos (a página sugere acima de 20 mil tokens), pedir que o modelo extraia trechos palavra por palavra antes de executar a tarefa ancora a resposta no texto.
- **Exigir evidência.** Pedir que cada afirmação traga um trecho que a sustente, e que afirmações sem apoio sejam retiradas.
- **Limitar o conhecimento externo.** Instruir o modelo a usar só os documentos fornecidos.
- **Comparar várias respostas (best-of-N).** Rodar o mesmo prompt várias vezes; se as respostas divergem, desconfie.
- **Verificar em etapas.** Usar a primeira resposta como entrada para uma conferência, ou revisar o raciocínio resumido do modelo quando algo parece estranho.

A própria página lembra que essas técnicas reduzem muito, mas não eliminam, e que decisões de alto risco exigem validação [3].

## Na prática

O código abaixo monta um prompt que aplica as três ideias do roadmap: dar a fonte, permitir "não sei" e exigir citação. Ele envia dois trechos de uma política e uma pergunta, e você deve ver uma resposta que cita o trecho usado ou diz que não encontrou a informação.

```python
import anthropic

# Cria o cliente (usa a chave ANTHROPIC_API_KEY do ambiente)
client = anthropic.Anthropic()

# Trechos que uma busca devolveu (veja RAG); aqui, um exemplo fixo e numerado
trechos = """
[1] Política de reembolso: o cliente pode pedir reembolso em até 7 dias após a compra.
[2] Planos anuais não têm reembolso proporcional após o prazo de 7 dias.
"""

pergunta = "Posso cancelar meu plano anual depois de 30 dias e receber o dinheiro de volta?"

resposta = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=500,
    # As regras do jogo: só usar os documentos, citar, e admitir quando não sabe
    system=(
        "Responda apenas com base nos documentos fornecidos. "
        "Não use conhecimento externo. "
        "Cite o número do trecho usado, no formato [n]. "
        "Se os documentos não bastarem para responder, diga exatamente: "
        "'Não encontrei essa informação nos documentos.'"
    ),
    messages=[{
        "role": "user",
        # Os documentos vão dentro de uma tag para o modelo separá-los da pergunta
        "content": f"<documentos>\n{trechos}\n</documentos>\n\nPergunta: {pergunta}",
    }],
)

# O texto da resposta fica no primeiro bloco de conteúdo
print(resposta.content[0].text)
```

Para testar de verdade, faça uma pergunta que os trechos não cobrem (por exemplo, "Vocês aceitam Pix?") e veja se o modelo diz que não encontrou. Perguntas assim devem entrar no seu conjunto de testes (veja [Evals](../04-evals/00-visao-geral.md)).

Se você precisar de citações verificáveis, a Claude API tem um recurso próprio, tratado em [Citações](../02-rag/07-citacoes.md).

## Decisões e trade-offs

- **Temperatura baixa não cura alucinação.** Ela deixa a resposta mais estável, e o modelo pode repetir o mesmo erro com consistência (veja [Temperatura e top-p](./02-temperatura-e-top-p.md)).
- **Dizer "não sei" tem custo.** Um modelo que se recusa demais frustra o usuário. Meça os dois lados: respostas erradas e recusas indevidas.
- **Dê o dado em vez de confiar na memória.** Para fatos que mudam ou são privados, coloque a informação na janela (RAG) em vez de esperar que o modelo a conheça.
- **Verificar custa tokens e tempo.** Use best-of-N e conferências extras onde o risco justifica, não em toda chamada.
- **Ações de alto risco precisam de checagem.** Valide números, IDs e links contra a fonte da verdade, em código ou com uma pessoa.
- **Cuidado com rankings.** Não escolha modelo só por acerto: o artigo da OpenAI mostra que acerto sozinho esconde a taxa de erro [1].

## Erros comuns

- Escrever "não invente nada" no prompt e achar que resolveu, sem medir.
- Não colocar a informação no contexto e esperar que o modelo a saiba.
- Não oferecer uma saída para a incerteza: sem permissão para dizer "não sei", o modelo preenche o vazio.
- Confiar em citações sem conferir se o trecho existe e sustenta a afirmação.
- Testar só perguntas fáceis, sem casos cuja resposta não está nos documentos.
- Confundir texto bem escrito com texto correto.

## Como estudar

1. Leia o artigo da OpenAI [1], que é curto, e depois a página da Claude [3].
2. Se quiser a base teórica, leia o paper [2].
3. Exercício: escreva 10 perguntas, 5 que o seu texto responde e 5 que não. Rode com um prompt simples ("responda a pergunta") e com o prompt da seção anterior. Conte quantas respostas inventadas aparecem em cada versão.

## Conecta com

- [Janela de contexto](./05-janela-de-contexto.md): sem a informação na janela, o modelo completa por conta própria.
- [Prompting](./03-prompting.md): como escrever instruções de abstenção e de formato.
- [Temperatura e top-p](./02-temperatura-e-top-p.md): controle de aleatoriedade, que não resolve alucinação.
- [Embeddings](./08-embeddings.md): a busca que traz a fonte certa.
- [RAG](../02-rag/00-visao-geral.md) e [Citações](../02-rag/07-citacoes.md): como ancorar respostas em documentos.
- [Evals](../04-evals/00-visao-geral.md): como medir se as invenções diminuíram.

## Fontes

1. OpenAI, Why language models hallucinate. https://openai.com/index/why-language-models-hallucinate/ (roadmap)
2. Kalai, A. T.; Nachum, O.; Vempala, S. S.; Zhang, E. Why Language Models Hallucinate. arXiv:2509.04664. https://arxiv.org/abs/2509.04664
3. Claude Docs, Reduce hallucinations. Anthropic. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations (roadmap)
