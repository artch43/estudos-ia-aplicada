---
titulo: Alucinação
etapa: 01 · Fundamentos
ordem: 6
resumo: O modelo escreve o que parece certo, não o que é verdadeiro; entender por que isso acontece mostra como reduzir invenções, mesmo sem eliminá-las.
tempo_leitura: 13 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/alucinacao.mp4
---

## Em um parágrafo

Alucinação é quando o modelo afirma com segurança algo que parece certo mas é falso, ou que não está no material que você deu. <mark>Você a reduz dando a fonte, permitindo que ele diga "não sei" e pedindo que cite a evidência</mark>.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da alucinação: o modelo gera o texto mais provável, não o verdadeiro; sem base, ele preenche a lacuna com algo plausível; as defesas são dar fontes (RAG), permitir dizer não sei e conferir com citações e evals."><defs><marker id="seta-alucinacao" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pergunta</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">sem base no texto</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-alucinacao)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">gera o provável</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-alucinacao)"/><line x1="211.2" y1="84" x2="211.2" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="211.2" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">provável não é</text><text x="211.2" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">verdadeiro</text><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Lacuna</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">preenche plausível</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-alucinacao)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">soa certo,</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">pode estar errado</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Fontes</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">RAG e citações</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-alucinacao)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Conferir</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">&quot;não sei&quot; e evals</text></svg></figure>

## Por que isso importa

Pense em um aluno que não estudou, mas não quer deixar a prova em branco. Ele escreve algo convincente, com tom de quem sabe. O professor lê e, à primeira vista, acredita.

O modelo faz algo parecido. Um assistente jurídico que cita uma lei que não existe, um bot de suporte que promete um reembolso que a política não prevê, um resumo que acrescenta um número que não estava no relatório. O texto soa certo, e é isso que torna o erro caro: ninguém desconfia.

Para quem constrói produtos com IA, o ponto central é este: <mark>alucinação não é um defeito que se conserta uma vez</mark>. É uma consequência de como esses sistemas são treinados e avaliados. A boa notícia é que dá para montar o sistema de modo que o erro seja raro, fácil de detectar e barato. É o que esta página ensina.

## Como funciona

### Por que o modelo inventa

Um modelo de linguagem aprende lendo uma quantidade enorme de texto e praticando um jogo: dado o começo de uma frase, prever a próxima palavra (na verdade, o próximo *token*, um pedaço de palavra; veja [Tokens](./01-tokens.md)). Ele fica muito bom em escrever texto **provável**. Mas <mark>"provável" não é "verdadeiro"</mark>, e o texto que ele leu não vem marcado com "isto é fato" ou "isto é falso".

O artigo da OpenAI "Why language models hallucinate" e o paper que o acompanha (Kalai, Nachum, Vempala e Zhang) apontam duas causas que se somam [1][2]:

1. **O treino.** Regularidades, como ortografia e parênteses fechados, o modelo aprende e deixa de errar. Mas fatos soltos e raros, como o aniversário de uma pessoa pouco conhecida, não seguem padrão nenhum. Não há como "deduzir"; o modelo gera algo com cara de resposta.
2. **A prova.** A maioria dos testes (benchmarks) usados para comparar modelos só conta acertos. Errar e deixar em branco valem o mesmo, como numa prova de múltipla escolha sem desconto por erro. <mark>Nesse jogo, chutar sempre compensa</mark>, e o modelo aprende a ser um bom "candidato a prova".

### A prova que premia o chute, com números

Vale fazer a conta, porque ela mostra por que a segunda causa é tão forte. Suponha uma pergunta que o modelo não sabe, em que chutar dá 25% de chance de acerto. Veja este cálculo em Python (aritmética simples, sem API):

```
Prova só com acertos (acerto +1, erro 0, branco 0): {'chutar': 0.25, 'dizer não sei': 0}
Prova com penalidade (acerto +1, erro -1/3, branco 0): {'chutar': 0.0, 'dizer não sei': 0}
Prova com penalidade (acerto +1, erro -1, branco 0): {'chutar': -0.5, 'dizer não sei': 0}
penalidade 0.00 -> chutar só vale se a chance de acertar > 0%
penalidade 0.33 -> chutar só vale se a chance de acertar > 25%
penalidade 1.00 -> chutar só vale se a chance de acertar > 50%
penalidade 3.00 -> chutar só vale se a chance de acertar > 75%
```

Leia assim: se errar não custa nada, o chute rende 0,25 ponto em média e "não sei" rende zero, então o chute sempre vence. Se errar custa pontos, o chute só compensa quando a chance de acerto é alta o bastante (acima de penalidade dividida por 1 mais penalidade). É por isso que o artigo da OpenAI recomenda penalizar erros confiantes mais do que a incerteza e dar crédito parcial a quem expressa dúvida de forma apropriada [1].

![Duas balanças lado a lado para a mesma pergunta que o modelo não sabe, com 25% de chance de acerto no chute. Na prova em que só conta acerto, chutar rende 0,25 e dizer 'não sei' rende 0, então o lado do chute pesa mais. Na prova em que o erro custa menos 1, chutar rende menos 0,5 e 'não sei' rende 0, então o lado do 'não sei' pesa mais.](./img/prova-premia-o-chute.png)

O artigo traz um exemplo real, no teste SimpleQA (dados do system card do GPT-5):

| Modelo | Abstenção | Acerto | Erro |
|---|---|---|---|
| gpt-5-thinking-mini | 52% | 22% | 26% |
| o4-mini (mais antigo) | 1% | 24% | 75% |

O o4-mini acerta um pouco mais, mas só porque quase nunca se abstém, e paga com uma taxa de erro muito maior [1]. Dos casos em que cada um efetivamente respondeu, cerca de 54% estavam errados no primeiro modelo e cerca de 76% no segundo (conta feita a partir da tabela). Se você escolhe modelo só olhando o acerto, esconde exatamente esse custo.

Os autores concluem que alucinações não são inevitáveis, porque o modelo pode se abster quando não sabe. Também dizem que a acurácia nunca chegará a 100%, pois algumas perguntas não têm resposta possível. Ou seja: <mark>o objetivo realista não é "zero erros", é "saber quando dizer que não sabe"</mark>.

### Dois tipos que vale distinguir

A literatura de pesquisa trata alucinação há anos, e o problema não é exclusivo de LLMs modernos. Na prática de quem constrói produtos, é útil separar dois casos (a nomenclatura abaixo é só didática):

- **Contra o mundo:** o fato é falso (data errada, citação de artigo inventada). O modelo estava usando a memória dele.
- **Contra o contexto:** o modelo contradiz ou extrapola o documento que você forneceu. É o tipo mais importante em sistemas de RAG (quando o modelo responde com base em documentos buscados) e o que você mais consegue controlar, porque você tem o documento para comparar.

### Um exemplo trabalhado, passo a passo

Considere um bot de suporte com estes dois trechos de política, e a pergunta de um cliente:

```
[1] Política de reembolso: o cliente pode pedir reembolso em até 7 dias após a compra.
[2] Planos anuais não têm reembolso proporcional após o prazo de 7 dias.

Pergunta: Posso cancelar meu plano anual depois de 30 dias e receber o dinheiro de volta?
```

1. **Sem preparação**, um modelo tende a escrever algo prestativo e plausível, como "Sim, você pode cancelar e receberá um reembolso proporcional". Isso soa como política de empresa, mas contradiz o trecho [2]: alucinação contra o contexto.
2. **Com instrução de usar só os documentos**, ele tem de comparar a pergunta com [1] e [2].
3. **Com a regra "cite o número do trecho"**, a resposta correta ("Não, planos anuais não têm reembolso proporcional após 7 dias [2]") carrega a prova junto, e você (ou seu código) confere em segundos.
4. **Com a permissão "se os documentos não bastarem, diga que não encontrou"**, uma pergunta fora do material ("Vocês aceitam Pix?") tem uma saída honesta, em vez de empurrar o modelo a inventar.

Essa sequência é a essência de todas as técnicas abaixo: <mark>dar a fonte, dar uma saída para a incerteza e tornar a resposta verificável</mark>.

### O que ajuda

A documentação da Claude, na página "Reduce hallucinations", lista técnicas práticas [4]:

- **Permitir "não sei".** Dar permissão explícita para admitir incerteza pode reduzir bastante a informação falsa. A página dá o exemplo de pedir ao modelo que diga "I don't have enough information to confidently assess this" quando o material não bastar.
- **Citar trechos literais primeiro.** Em documentos longos, pedir que o modelo extraia trechos palavra por palavra antes de executar a tarefa ancora a resposta no texto.
- **Verificar com citações.** Pedir que cada afirmação traga um trecho que a sustente,, e que afirmações sem apoio sejam retiradas.
- **Limitar o conhecimento externo.** Instruir o modelo a usar só os documentos fornecidos.
- **Comparar várias respostas (best-of-N).** Rodar o mesmo prompt várias vezes; se as respostas divergem, desconfie.
- **Refinamento iterativo.** Usar a primeira resposta como entrada de um segundo prompt que a confere ou expande.
- **Revisar o raciocínio.** Com thinking ativo, ler o raciocínio resumido quando uma resposta parece errada pode revelar uma premissa falha.

A própria página lembra que <mark>essas técnicas reduzem muito, mas não eliminam</mark>, e que decisões de alto risco exigem validação [4].

### Mas e se a resposta "certa" estiver na minha base e o modelo ainda errar?

Acontece. Pode ser que a busca trouxe o trecho errado, que o trecho certo ficou enterrado no meio de muito texto (veja [Janela de contexto](./05-janela-de-contexto.md)) ou que o prompt não deixou claro que o documento manda. Nesse caso, o problema muitas vezes está antes do modelo: na busca. Por isso, quando se mede alucinação em RAG, é preciso medir separadamente "a busca trouxe o trecho certo?" e "o modelo usou o trecho corretamente?" (veja [Evals](../04-evals/00-visao-geral.md)).

## Na prática

### Sem código

Teste a receita num chat, como o claude.ai. Cole dois trechos de uma política (invente: "reembolso em até 7 dias" e "planos anuais não têm reembolso proporcional") e pergunte "Posso cancelar meu plano anual depois de 30 dias e receber o dinheiro de volta?". Faça a pergunta de duas formas: só a pergunta, e depois "Responda apenas com base nos trechos, cite o trecho usado e, se não houver base, diga que não encontrou".

Em seguida, pergunte algo que os trechos não cobrem ("Vocês aceitam Pix?"). Observe se o modelo inventa ou admite que não sabe, e se a resposta cita o trecho que a sustenta.

### Com código

O código abaixo monta um prompt que aplica as três ideias do roadmap: dar a fonte, permitir "não sei" e exigir citação. Ele envia dois trechos de uma política e uma pergunta, e você deve ver uma resposta que cita o trecho usado ou diz que não encontrou a informação.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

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

O padrão (system prompt restritivo, documentos dentro de tags, instrução de abstenção) segue os exemplos da página "Reduce hallucinations" [4]. A saída esperada é uma resposta negativa citando `[2]`; o texto exato varia a cada execução.

Para testar de verdade, faça uma pergunta que os trechos não cobrem (por exemplo, "Vocês aceitam Pix?") e veja se o modelo diz que não encontrou. Perguntas assim devem entrar no seu conjunto de testes (veja [Evals](../04-evals/00-visao-geral.md)).

A checagem automática mais simples é conferir, no seu código, se os números citados existem: uma resposta que cita `[7]` quando só há dois trechos está inventando, e você detecta isso com uma expressão regular, sem chamar o modelo de novo.

Se você precisar de citações verificáveis de verdade, a Claude API tem um recurso próprio, que devolve os trechos exatos que sustentam cada afirmação [5]. Ele é tratado em [Citações](../02-rag/07-citacoes.md).

## Decisões e trade-offs

- **<mark>Temperatura baixa não cura alucinação.</mark>** Ela deixa a resposta mais estável, e o modelo pode repetir o mesmo erro com consistência (veja [Temperatura e top-p](./02-temperatura-e-top-p.md)).
- **Dizer "não sei" tem custo.** Um modelo que se recusa demais frustra o usuário. Meça os dois lados: respostas erradas e recusas indevidas. Esse é o mesmo trade-off da tabela do SimpleQA acima.
- **Dê o dado em vez de confiar na memória.** Para fatos que mudam ou são privados, coloque a informação na janela (RAG) em vez de esperar que o modelo a conheça.
- **Verificar custa tokens e tempo.** Use best-of-N e conferências extras onde o risco justifica, não em toda chamada.
- **Ações de alto risco precisam de checagem.** Valide números, IDs e links contra a fonte da verdade, em código ou com uma pessoa.
- **Cuidado com rankings.** Não escolha modelo só por acerto: o artigo da OpenAI mostra que acerto sozinho esconde a taxa de erro [1].
- **Formato correto não é conteúdo correto.** Forçar JSON válido ([Structured output](./07-structured-output.md)) garante a forma, não a verdade.

## Erros comuns

- Escrever "não invente nada" no prompt e achar que resolveu, sem medir.
- Confiar em citações sem conferir se o trecho existe e sustenta a afirmação.
- Testar só perguntas fáceis, sem casos cuja resposta não está nos documentos.
- Confundir texto bem escrito com texto correto.
- Culpar o modelo quando a falha foi da busca (trecho errado ou ausente).

## Resumo para fixar

- O modelo é treinado para gerar texto provável, não verdadeiro; fatos raros e soltos não têm padrão para ele aprender.
- Muitos testes premiam o chute: errar e deixar em branco valem o mesmo, então chutar compensa.
- Alucinação contra o contexto (contradizer o documento que você deu) é a que você mais controla.
- Receita básica: dar a fonte, permitir "não sei" e exigir citação.
- Estas técnicas reduzem, não eliminam; para alto risco, valide com código ou com uma pessoa.
- Meça acerto, erro e abstenção juntos, com perguntas que o material não responde.

## Para ir além

- **Alucinação como problema de classificação.** Os autores do paper descrevem o erro assim: se o modelo não consegue separar com segurança o que é correto do que é incorreto, os erros aparecem naturalmente [2].
- **Levantamento de pesquisa.** O survey de Ji e colegas cobre alucinação em resumo, tradução, diálogo e perguntas e respostas [3].
- **Trechos literais em documentos longos.** A página da Claude indica essa técnica a partir de documentos com mais de 20 mil tokens [4].
- **Afirmações sem apoio.** A página sugere marcá-las com colchetes vazios `[]` para serem retiradas [4].
- **Raciocínio resumido.** Com thinking ativo e `display: "summarized"`, é possível ler o raciocínio resumido para achar premissas falhas [4].

## Como estudar

1. Leia o artigo da OpenAI, que é curto, e depois a página da Claude [1][4].
2. Se quiser a base teórica, leia o paper [2].
3. Exercício: escreva 10 perguntas, 5 que o seu texto responde e 5 que não. Rode com um prompt simples ("responda a pergunta") e com o prompt da seção anterior. Conte quantas respostas inventadas aparecem em cada versão. Resultado esperado: o prompt com fonte, citação e permissão de abstenção deve inventar bem menos nas 5 perguntas sem resposta; se também começar a recusar perguntas que o texto responde, ajuste a instrução.

## Vídeos para estudar

- **"Por que a IA inventa mentiras? Entenda o mistério por trás da Alucinação"**, canal Sandeco, cerca de 12 minutos, em português. Aborda por que modelos de IA inventam informações; bom ponto de partida em português. https://www.youtube.com/watch?v=1OG5LJ8iA80
- **"Why Large Language Models Hallucinate"**, canal IBM Technology, cerca de 10 minutos, em inglês. Introdução curta às causas da alucinação em LLMs. https://www.youtube.com/watch?v=cfqtFvWOfg0
- **"Why do AI models hallucinate?"**, canal Claude, cerca de 5 minutos, em inglês. Vídeo curto do canal oficial da Claude sobre o tema. https://www.youtube.com/watch?v=005JLRt3gXI

## Conecta com

- [Janela de contexto](./05-janela-de-contexto.md): sem a informação na janela, o modelo completa por conta própria.
- [Prompting](./03-prompting.md): como escrever instruções de abstenção e de formato.
- [Temperatura e top-p](./02-temperatura-e-top-p.md): controle de aleatoriedade, que não resolve alucinação.
- [Structured output](./07-structured-output.md): garante o formato da resposta, não a verdade do conteúdo.
- [Embeddings](./08-embeddings.md): a busca que traz a fonte certa.
- [RAG](../02-rag/00-visao-geral.md) e [Citações](../02-rag/07-citacoes.md): como ancorar respostas em documentos.
- [Evals](../04-evals/00-visao-geral.md): como medir se as invenções diminuíram.

## Fontes

1. OpenAI, "Why language models hallucinate". https://openai.com/index/why-language-models-hallucinate/ (roadmap)
2. Kalai, A. T.; Nachum, O.; Vempala, S. S.; Zhang, E., "Why Language Models Hallucinate", arXiv:2509.04664. https://arxiv.org/abs/2509.04664
3. Ji, Z. et al., "Survey of Hallucination in Natural Language Generation", arXiv:2202.03629 (ACM Computing Surveys). https://arxiv.org/abs/2202.03629
4. Claude Docs, "Reduce hallucinations". Anthropic. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations (roadmap)
5. Claude Docs, "Citations". Anthropic. https://platform.claude.com/docs/en/build-with-claude/citations
