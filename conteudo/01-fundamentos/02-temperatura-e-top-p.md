---
titulo: Temperatura e top-p
etapa: 01 · Fundamentos
ordem: 2
resumo: Temperatura e top-p controlam o sorteio do próximo token, e por isso mudam o quanto a resposta varia entre chamadas; em alguns modelos atuais esses botões nem existem mais.
tempo_leitura: 14 min
video: videos/01-fundamentos/temperatura-e-top-p.mp4
atualizado_em: 2026-11-29
---

## Em um parágrafo

A cada passo, o modelo monta uma "roleta" em que cada palavra possível ocupa uma fatia maior ou menor, e sorteia uma. <mark>Temperatura e top-p mexem nessa roleta</mark>: deixam a resposta mais previsível (bom para tarefas objetivas) ou mais solta (bom para texto criativo). Em alguns modelos atuais, porém, esses botões nem podem mais ser usados.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa da geração de um token: o modelo dá uma nota a cada token possível; a temperatura achata ou afia essas chances; o top-p corta a cauda de tokens improváveis; o sorteio escolhe um token entre os que sobraram, e o ciclo se repete."><defs><marker id="seta-temperatura-e-top-p" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">nota cada token</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-temperatura-e-top-p)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Chances</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">de cada token</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-temperatura-e-top-p)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Temperatura</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">achata ou afia</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-temperatura-e-top-p)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">baixa: previsível</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">alta: variada</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Top-p</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">corta a cauda</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-temperatura-e-top-p)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">fica só com o topo</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">que soma p</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Sorteio</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">escolhe 1 token</text></svg></figure>

## Por que isso importa

Você faz a mesma pergunta duas vezes e recebe duas respostas diferentes. Num chat de conversa, isso é normal e até agradável. Num sistema que classifica e-mails de clientes, é um defeito: o mesmo e-mail cai numa categoria hoje e em outra amanhã.

Entender a roleta explica de onde vem essa variação, o que você consegue controlar e o que não consegue. Também evita dois erros caros: gastar horas "afinando" um número que o modelo que você usa nem aceita, e <mark>confiar em "temperatura 0" como se fosse garantia de resposta idêntica</mark>.

## Como funciona

### O modelo não "escolhe" uma palavra: ele dá notas a todas

Pense no celular sugerindo a próxima palavra enquanto você digita. O modelo faz algo parecido, só que muito mais sofisticado. O que ele realmente produz, a cada passo, não é uma palavra: é uma lista de **notas** (os especialistas chamam de *logits*), uma para cada token possível do vocabulário. O que é um token? Veja [Tokens](01-tokens.md): é o pedacinho de texto que o modelo lê e escreve.

Essas notas são transformadas em **probabilidades** (porcentagens que somam 100%) por uma função chamada *softmax*. Depois disso vem a decisão de qual token escrever. Essa escolha se chama **amostragem** (*sampling*): é o sorteio na roleta. O vídeo da 3Blue1Brown sobre transformers mostra bem esse passo final, em que o modelo gera uma distribuição de probabilidade para a próxima palavra [2].

### Um exemplo trabalhado, passo a passo

Vamos usar a frase "A capital da França é" e quatro candidatos, com notas inventadas para a ilustração (um modelo real tem dezenas de milhares de candidatos, mas a mecânica é a mesma):

| Candidato | Nota (logit) |
|---|---|
| ` Paris` | 5,0 |
| ` a` | 1,5 |
| ` Lyon` | 0,8 |
| ` Londres` | 0,2 |

1. **Dividir as notas pela temperatura T.** Com T = 1, nada muda. Com T = 0,2, as notas viram 25; 7,5; 4; 1 (a diferença entre " Paris" e o resto vira enorme). Com T = 2, viram 2,5; 0,75; 0,4; 0,1 (a diferença encolhe).
2. **Aplicar o softmax.** Cada nota é elevada a "e elevado a ela" e o resultado é dividido pela soma de todos, para que tudo some 100%.
3. **(Opcional) Cortar a cauda com top-p ou top-k**, descartando candidatos improváveis e reajustando as porcentagens que sobraram.
4. **Sortear um token** de acordo com as porcentagens.
5. **Escrever o token, anexá-lo ao texto e repetir** o processo para o próximo, até a resposta acabar.

Veja o cálculo em Python (código na seção "Na prática"). O resultado do passo 2 para cada temperatura:

```
T=0.2: {' Paris': 1.0,   ' a': 0.0,   ' Lyon': 0.0,   ' Londres': 0.0}
T=0.5: {' Paris': 0.999, ' a': 0.001, ' Lyon': 0.0,   ' Londres': 0.0}
T=1.0: {' Paris': 0.949, ' a': 0.029, ' Lyon': 0.014, ' Londres': 0.008}
T=2.0: {' Paris': 0.721, ' a': 0.125, ' Lyon': 0.088, ' Londres': 0.065}
```

Repare como a mesma lista de notas vira roletas bem diferentes. Em T = 0,2, " Paris" ocupa praticamente a roleta toda. Em T = 2, ele ainda é o favorito, mas " a", " Lyon" e " Londres" ganham fatias de 6% a 12% e passam a sair de vez em quando.

![Três roletas lado a lado para a frase "A capital da França é", com os candidatos " Paris", " a", " Lyon" e " Londres", e uma seta indicando "dividir as notas por T". Com T = 0,2, " Paris" ocupa a roleta inteira (100%). Com T = 1,0, " Paris" tem 94,9%, " a" 2,9%, " Lyon" 1,4% e " Londres" 0,8%. Com T = 2,0, " Paris" cai para 72,1% e os outros crescem: " a" 12,5%, " Lyon" 8,8% e " Londres" 6,5%.](./img/roleta-temperatura.png)

### Temperatura: o botão de "ousadia"

<mark>A temperatura muda o formato da roleta, sem tirar nenhuma fatia</mark>:

- **Baixa (perto de 0):** a fatia mais provável fica enorme e as outras quase somem. A resposta é previsível, quase sempre a mesma. No limite (T tendendo a 0), o modelo sempre escolhe o token mais provável.
- **1:** a roleta original do modelo, sem alteração.
- **Alta:** as fatias ficam parecidas. Palavras improváveis ganham chance, a resposta fica mais variada e também mais sujeita a escorregões.

Para ver o efeito na prática, veja o resultado de 1.000 sorteios com cada configuração (com `random.seed(42)`, então o resultado se repete):

```
T=0.2 top_p=1.0: {' Paris': 1000, ' a': 0,   ' Lyon': 0,  ' Londres': 0}
T=1.0 top_p=1.0: {' Paris': 959,  ' a': 21,  ' Lyon': 12, ' Londres': 8}
T=2.0 top_p=1.0: {' Paris': 721,  ' a': 121, ' Lyon': 76, ' Londres': 82}
```

### Top-p: cortar a cauda

O top-p (também chamado de *nucleus sampling*, "amostragem do núcleo") faz outra coisa: em vez de mudar o formato da roleta, <mark>ele tira dela as fatias improváveis</mark>. Imagine ordenar as palavras da mais para a menos provável e ir somando as porcentagens até chegar a p. Só as palavras dentro dessa soma continuam na roleta; as demais são descartadas, e as porcentagens restantes são reajustadas para voltar a somar 100%.

Uma dúvida comum: "o que significa `top_p = 0.1`?" Significa que sobram só as palavras que, somadas, cobrem os 10% mais prováveis (e a palavra mais provável sempre fica, porque é a primeira a entrar na soma).

A grande vantagem é que o tamanho do grupo se adapta ao momento. Veja dois casos (as notas do segundo, "O gato subiu no ...", também são inventadas):

```
frase segura (Paris), top_p=0.9 -> 1 candidato(s)

frase aberta ("O gato subiu no ..."), T=1:
  {' telhado': 0.322, ' muro': 0.264, ' sofá': 0.195, ' armário': 0.145, ' carro': 0.059, ' lua': 0.016}
  top_p=0.5 -> 2 candidatos: {' telhado': 0.55, ' muro': 0.45}
  top_p=0.9 -> 4 candidatos: {' telhado': 0.348, ' muro': 0.285, ' sofá': 0.211, ' armário': 0.156}
```

Quando o modelo está seguro, resta um candidato só. Quando está em dúvida, restam vários, e " carro" e " lua" (que seriam esquisitos) são cortados. Esse é o ponto do top-p: manter a variedade onde ela faz sentido e eliminar os absurdos.

![Barras ordenadas com as probabilidades dos candidatos para "O gato subiu no ...": telhado 32,2%, muro 26,4%, sofá 19,5%, armário 14,5%, carro 5,9% e lua 1,6%. A probabilidade acumulada chega a 92,6% depois de "armário", passando de 90%, e uma linha marca o corte ali: "carro" e "lua" aparecem riscados, fora do sorteio. Ao lado, na frase segura "A capital da França é", " Paris" sozinho tem 94,9%, já passa de 90% e é o único candidato dentro do corte.](./img/top-p-corte.png)

A ideia vem do artigo "The Curious Case of Neural Text Degeneration" (Holtzman et al., 2020), que mostrou que sempre escolher o token mais provável gera texto "sem graça e repetitivo", enquanto sortear de toda a cauda gera texto incoerente; a proposta foi sortear só do "núcleo" confiável [3].

### E o top-k?

O **top-k** é um primo mais simples: mantém sempre um número fixo (k) de candidatos, por exemplo os 40 mais prováveis, não importa a situação. O problema é que k fixo é rígido: numa frase segura, 40 candidatos é demais; numa frase aberta, pode ser pouco. Por isso o top-p costuma ser a escolha mais popular entre os dois.

### O que mudou nos modelos Claude atuais

Atenção a este ponto, porque ele depende do modelo. O guia de migração da Anthropic para o Claude Sonnet 5.5 lista `temperature`, `top_p` e `top_k` entre as configurações que retornam erro 400: a instrução é removê-los. Para o Claude Haiku 5.5, o guia manda omitir os três e orientar o comportamento por prompt [5][6].

Na prática: <mark>nesses modelos você não mexe na roleta</mark>. Você controla o comportamento com instruções claras, exemplos e formato de saída definido (veja [Prompting](03-prompting.md) e [Structured output](07-structured-output.md)). Em outros provedores os parâmetros continuam existindo, mas o suporte pode variar por modelo. Regra de ouro: confira a documentação do modelo exato.

### Mas e se eu usar temperatura 0? A resposta vira sempre a mesma?

Quase, mas não é garantido. Mesmo com temperatura 0, nem todo provedor promete a mesma resposta letra por letra: a OpenAI, por exemplo, descreve a saída dos modelos de linguagem como não determinística e diz que o comportamento muda entre versões do modelo [7]. Se o seu código precisa ler a resposta, não conte com "temperatura baixa": <mark>use saída estruturada com schema</mark>.

## Na prática

### Sem código

Faça o experimento da roleta num chat, como o claude.ai. Peça "Escreva um slogan para uma padaria" e depois peça de novo, em conversas novas, umas cinco vezes. Anote quantos slogans saem diferentes: numa tarefa criativa, a variação é grande.

Agora repita com uma tarefa objetiva, como "Classifique em positivo ou negativo: 'adorei o atendimento'". Quase sempre a resposta é a mesma, porque um token tem a roleta quase toda para si.

Por fim, compare duas formas de pedir variedade: pedir "5 slogans" numa única mensagem, ou pedir 1 slogan cinco vezes. Observe qual dá alternativas mais diferentes entre si e qual é mais barato de usar.

### Com código

O script abaixo simula a roleta, sem usar nenhuma API. Ele mostra como a temperatura muda as probabilidades de quatro palavras, depois mostra o corte do top-p e, por fim, sorteia 1.000 vezes. A saída é a mostrada na seção anterior.

```python
import math, random

# "Notas" fictícias (logits) para 4 candidatos
logits = {" Paris": 5.0, " a": 1.5, " Lyon": 0.8, " Londres": 0.2}

def softmax(logits, temperatura):
    # divide as notas pela temperatura
    escalados = {t: v / temperatura for t, v in logits.items()}
    m = max(escalados.values())  # truque para evitar números enormes
    exps = {t: math.exp(v - m) for t, v in escalados.items()}
    total = sum(exps.values())
    # transforma em probabilidades que somam 1
    return {t: e / total for t, e in exps.items()}

def top_p(probs, p):
    # ordena do mais para o menos provável e guarda até somar p
    ordenados = sorted(probs.items(), key=lambda kv: kv[1], reverse=True)
    grupo, acumulado = [], 0.0
    for token, prob in ordenados:
        grupo.append((token, prob))
        acumulado += prob
        if acumulado >= p:
            break
    total = sum(prob for _, prob in grupo)
    return {t: prob / total for t, prob in grupo}  # reajusta para somar 1

for temp in (0.2, 1.0, 2.0):
    probs = softmax(logits, temp)
    print(f"T={temp}:", {t: round(v, 3) for t, v in probs.items()})

# sorteia 1000 vezes com temperatura 1 e top_p 0.9 e conta
random.seed(42)
probs = top_p(softmax(logits, 1.0), 0.9)
amostra = random.choices(list(probs), weights=probs.values(), k=1000)
print({t: amostra.count(t) for t in logits})
```

Tente: mude `0.9` para `0.99` e veja " a" e " Lyon" voltarem à roleta. Depois suba a temperatura para 2 e repare que o corte do top-p passa a deixar mais candidatos, porque a roleta ficou mais plana.

Numa API que aceita o parâmetro, como a da OpenAI, o uso é direto [4].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
from openai import OpenAI
client = OpenAI()
r = client.chat.completions.create(
    model="SEU_MODELO",   # confirme na documentação se o modelo aceita temperature
    messages=[{"role": "user", "content": "Classifique: 'quero cancelar'"}],
    temperature=0,        # mexa em temperature OU em top_p, não nos dois
)
```

Para `claude-sonnet-5-5` e `claude-haiku-5-5`, simplesmente não envie esses campos. A documentação diz que a requisição retorna erro 400 se eles forem enviados [5][6].

## Decisões e trade-offs

| Tarefa | Direção típica |
|---|---|
| Extração, classificação, SQL, código | temperatura baixa (0 a 0,3) |
| Respostas de suporte, resumos | baixa a média |
| Brainstorming, nomes, texto criativo | média a alta (0,7 a 1,0 ou mais) |

Esses valores são pontos de partida comuns, não regras: teste na sua tarefa.

- **Um botão de cada vez.** A OpenAI recomenda alterar temperatura ou top-p, mas não os dois [4]. Os dois mexem na mesma coisa por caminhos diferentes, e fica difícil saber qual causou a mudança.
- **Sem os parâmetros,** as alavancas são o prompt, exemplos e o schema de saída. Peça "responda sempre em até 3 frases, no mesmo formato" em vez de tentar conseguir isso baixando a temperatura.
- **Quer variedade?** Peça "5 alternativas" numa única resposta, em vez de rodar 5 vezes com temperatura alta. As alternativas virão diferentes entre si por construção.
- **Criatividade e confiabilidade puxam para lados opostos:** quanto mais solto, mais chance de erro factual.
- **Quer reproduzir um resultado?** Salve a resposta. Não confie em rodar de novo e obter o mesmo texto.

## Erros comuns

- Achar que temperatura 0 elimina alucinação. Ela só deixa a escolha previsível, não verdadeira: se o token mais provável é um fato errado, o 0 vai escolhê-lo todas as vezes.
- Copiar valores de um tutorial antigo e enviar `temperature` a um modelo que não aceita, recebendo erro 400.
- Avaliar um prompt com uma única execução. <mark>Como há sorteio, rode várias vezes</mark>.

## Resumo para fixar

- O modelo dá uma nota a cada token possível; a amostragem sorteia um deles de acordo com as probabilidades.
- Temperatura divide as notas antes do softmax: baixa deixa a roleta quase determinística, alta achata as fatias.
- Top-p corta a cauda: mantém só os tokens mais prováveis que, somados, chegam a p. O grupo cresce e encolhe conforme a dúvida do modelo.
- Mexa em um botão de cada vez, e teste com várias execuções, não uma.
- `claude-sonnet-5-5` e `claude-haiku-5-5` não aceitam `temperature`, `top_p` nem `top_k`. Controle por prompt e schema.
- Temperatura baixa não garante resposta idêntica nem resposta verdadeira.

## Para ir além

- **Faixa na OpenAI.** Na API de Chat Completions, `temperature` vai de 0 a 2, com padrão 1; a faixa e o suporte variam por modelo, principalmente nos de raciocínio [4].
- **Escolha gulosa (greedy).** Quando T tende a 0, o modelo sempre escolhe o token mais provável. Mesmo assim o resultado não é garantidamente idêntico entre chamadas [7].
- **Erro 400 nos modelos Claude atuais.** Os guias de migração do Sonnet 5.5 e do Haiku 5.5 tratam `temperature`, `top_p` e `top_k` como campos a remover [5][6].
- **Modelos de pesos abertos.** Em geral continuam aceitando os parâmetros, mas confira a documentação do modelo exato.

## Como estudar

1. Veja o vídeo da 3Blue1Brown [2] até entender a ideia de "probabilidade para o próximo token". Depois veja um dos vídeos abaixo sobre temperatura e top-p.
2. Rode o script acima e mude as notas, a temperatura e o p. Antes de rodar, tente prever a saída.
3. Leia o resumo do artigo de nucleus sampling [3].
4. Exercício: pegue um prompt criativo e um de classificação. Rode 10 vezes cada um, num modelo que aceite o parâmetro, com temperaturas diferentes (por exemplo 0, 0,7 e 1,5), e anote quantas respostas distintas aparecem. Resultado esperado: a classificação varia pouco em qualquer temperatura baixa; a criativa varia cada vez mais conforme a temperatura sobe.

## Vídeos para estudar

- **"TODO DEV QUE USA IA DEVIA SABER ISSO! Parâmetros Top-P, Top-K e Temperatura"**, canal Peterson Alves, cerca de 12 minutos, em português. Cobre, pelo título, os três parâmetros de amostragem. Serve para quem quer a visão em português antes do código. https://www.youtube.com/watch?v=Qvx7IB7K91w
- **"Transformers, the tech behind LLMs | Deep Learning Chapter 5"**, canal 3Blue1Brown, em inglês. Explica visualmente como o modelo chega à distribuição de probabilidade do próximo token (indicado no roadmap). Serve para quem quer a intuição por trás da roleta. https://www.youtube.com/watch?v=wjZofJX0v4M
- **"LLM Prompt Engineering with Random Sampling: Temperature, Top-k, Top-p"**, canal DataMListic, em inglês. Trata, pelo título, dos três métodos de amostragem aleatória. Serve para comparar top-k e top-p com a explicação deste texto. https://www.youtube.com/watch?v=-BBulGM6xF0

## Conecta com

- [Tokens](01-tokens.md): o que é sorteado a cada passo.
- [Alucinação](06-alucinacao.md): amostragem solta ajuda a inventar, mas não é a única causa.
- [Structured output](07-structured-output.md): a forma confiável de garantir formato.
- [Prompting](03-prompting.md): a alavanca principal quando não há parâmetros de amostragem.
- [Golden set](../04-evals/01-golden-set.md): como medir com vários casos quando a saída varia.

## Fontes

1. Claude API, "Messages". https://platform.claude.com/docs/en/api/messages (roadmap)
2. 3Blue1Brown, "Transformers, the tech behind LLMs | Deep Learning Chapter 5" (vídeo). https://www.youtube.com/watch?v=wjZofJX0v4M (roadmap)
3. Holtzman et al., "The Curious Case of Neural Text Degeneration" (ICLR 2020). https://arxiv.org/abs/1904.09751
4. OpenAI API Reference, Chat Completions (parâmetros `temperature` e `top_p`). https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
5. Claude Haiku 5.5 migration guide, Anthropic (seção "Remove sampling parameters"). https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
6. Claude Sonnet 5.5 migration guide, Anthropic (seção sobre parâmetros de amostragem que retornam erro). https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide
7. OpenAI, "Model optimization" (nota sobre saída não determinística e mudança de comportamento entre versões). https://developers.openai.com/api/docs/guides/model-optimization
