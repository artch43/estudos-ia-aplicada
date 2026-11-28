---
titulo: Temperatura e top-p
etapa: 01 · Fundamentos
ordem: 2
resumo: Temperatura e top-p controlam o sorteio do próximo token, e por isso mudam o quanto a resposta varia entre chamadas.
tempo_leitura: 8 min
atualizado_em: 2026-11-28
---

## Em uma frase

A cada passo, o modelo monta uma "roleta" em que cada palavra possível ocupa uma fatia maior ou menor, e sorteia uma. Temperatura e top-p mexem nessa roleta: mais previsível para tarefas objetivas, mais solta para texto criativo. Em alguns modelos atuais, porém, esses botões nem podem mais ser usados.

## Por que isso importa

Você faz a mesma pergunta duas vezes e recebe duas respostas diferentes. Num chat de conversa, isso é normal e até agradável. Num sistema que classifica e-mails de clientes, é um defeito: o mesmo e-mail cai numa categoria hoje e em outra amanhã.

Entender a roleta explica de onde vem essa variação, o que você consegue controlar e o que não consegue.

## Como funciona

### O modelo não "escolhe" uma palavra: ele dá notas a todas

Pense no celular sugerindo a próxima palavra enquanto você digita. O modelo faz algo parecido, só que muito mais sofisticado: depois de ler o texto até ali, ele dá uma probabilidade para cada token possível (o que é um token? veja [Tokens](01-tokens.md)). Para "A capital da França é", o resultado seria algo assim (valores só ilustrativos):

```
" Paris"   92%
" a"        3%
" Lyon"     1%
(milhares de outros tokens com fatias minúsculas)
```

O vídeo da 3Blue1Brown sobre transformers mostra bem esse passo final [2]. Falta então decidir como escolher um token. Essa escolha se chama **amostragem** (sampling): é o sorteio na roleta.

### Temperatura: o botão de "ousadia"

A temperatura muda o formato da roleta:

- **Baixa (perto de 0):** a fatia mais provável fica enorme e as outras quase somem. A resposta é previsível, quase sempre a mesma.
- **1:** a roleta original do modelo, sem alteração.
- **Alta:** as fatias ficam parecidas. Palavras improváveis ganham chance, a resposta fica mais variada e também mais sujeita a escorregões.

Por dentro, a temperatura divide as pontuações do modelo antes de elas virarem probabilidades; dividir por um número pequeno exagera as diferenças, e por um número grande as apaga. Na API da OpenAI, `temperature` vai de 0 a 2, com padrão 1 [4].

### Top-p: cortar a cauda

O top-p (também chamado de nucleus sampling) faz outra coisa: em vez de mudar o formato da roleta, ele tira dela as fatias improváveis. Imagine ordenar as palavras da mais para a menos provável e ir somando até chegar a p. Só as palavras dentro dessa soma continuam na roleta. Com `top_p = 0.1`, ficam apenas as palavras que juntas somam os 10% mais prováveis [4].

A vantagem é que o grupo se adapta: quando o modelo está seguro, restam poucas palavras; quando está em dúvida, restam mais. A ideia vem do artigo "The Curious Case of Neural Text Degeneration", que mostrou que sempre escolher o mais provável gera texto "sem graça e repetitivo", e propôs sortear apenas do "núcleo" confiável, descartando a cauda [3]. Existe também o **top-k**, que mantém um número fixo (k) de candidatos.

### O que mudou nos modelos Claude atuais

Atenção a este ponto, porque ele depende do modelo. A documentação de migração da Anthropic diz, para o Claude Haiku 5.5, que você deve omitir `temperature`, `top_p` e `top_k` e orientar o comportamento por prompt [5]. Para o Claude Sonnet 5.5, o guia diz que esses parâmetros retornam erro e devem ser removidos [6].

Na prática: nesses modelos você não mexe na roleta. Você controla o comportamento com instruções claras, exemplos e formato de saída definido (veja [Prompting](03-prompting.md) e [Structured output](07-structured-output.md)). Em outros provedores e em modelos de pesos abertos os parâmetros continuam existindo, mas a OpenAI avisa que o suporte pode variar por modelo, principalmente nos de raciocínio [4]. Regra de ouro: confira a documentação do modelo exato.

### Resposta igual não é garantida

Mesmo com temperatura 0, nem todo provedor promete a mesma resposta letra por letra. Se o seu código precisa ler a resposta, não conte com "temperatura baixa": use saída estruturada com schema.

## Na prática

O script abaixo simula a roleta, sem usar nenhuma API. Ele mostra como a temperatura muda as probabilidades de quatro palavras e depois sorteia 10 vezes com top-p. Você vai ver que, com temperatura baixa, " Paris" domina; com alta, as outras ganham espaço.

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

# sorteia 10 vezes com temperatura 1 e top_p 0.9
probs = top_p(softmax(logits, 1.0), 0.9)
print(random.choices(list(probs), weights=probs.values(), k=10))
```

Numa API que aceita o parâmetro, como a da OpenAI, o uso é direto [4]:

```python
from openai import OpenAI
client = OpenAI()
r = client.chat.completions.create(
    model="SEU_MODELO",   # confirme na documentação se o modelo aceita temperature
    messages=[{"role": "user", "content": "Classifique: 'quero cancelar'"}],
    temperature=0,        # mexa em temperature OU em top_p, não nos dois
)
```

Para os Claude 5.5, simplesmente não envie esses campos.

## Decisões e trade-offs

| Tarefa | Direção típica |
|---|---|
| Extração, classificação, SQL, código | temperatura baixa (0 a 0,3) |
| Respostas de suporte, resumos | baixa a média |
| Brainstorming, nomes, texto criativo | média a alta (0,7 a 1,0 ou mais) |

Esses valores são pontos de partida comuns, não regras: teste na sua tarefa.

- **Um botão de cada vez.** A OpenAI recomenda alterar temperatura ou top-p, mas não os dois [4].
- **Sem os parâmetros,** as alavancas são o prompt, exemplos e o schema de saída.
- **Quer variedade?** Peça "5 alternativas" numa única resposta, em vez de rodar 5 vezes com temperatura alta.
- **Criatividade e confiabilidade puxam para lados opostos:** quanto mais solto, mais chance de erro factual.

## Erros comuns

- Achar que temperatura 0 elimina alucinação. Ela só deixa a escolha previsível, não verdadeira.
- Mexer em temperatura e top-p ao mesmo tempo e não saber qual causou a mudança.
- Enviar `temperature` a um modelo que não aceita e receber erro 400 [6].
- Copiar valores de um tutorial antigo sem checar o modelo atual.
- Tentar garantir formato com temperatura em vez de usar schema.
- Avaliar um prompt com uma única execução. Como há sorteio, rode várias vezes.

## Como estudar

1. Veja o vídeo da 3Blue1Brown [2] até entender a ideia de "probabilidade para o próximo token".
2. Rode o script acima e mude as notas, a temperatura e o p.
3. Leia o resumo do artigo de nucleus sampling [3].
4. Exercício: pegue um prompt criativo e um de classificação. Rode 10 vezes cada um, num modelo que aceite o parâmetro, com temperaturas diferentes, e anote quantas respostas distintas aparecem.

## Conecta com

- [Tokens](01-tokens.md): o que é sorteado a cada passo.
- [Alucinação](06-alucinacao.md): amostragem solta ajuda a inventar, mas não é a única causa.
- [Structured output](07-structured-output.md): a forma confiável de garantir formato.
- [Prompting](03-prompting.md): a alavanca principal quando não há parâmetros de amostragem.

## Fontes

1. Claude API, "Messages". https://platform.claude.com/docs/en/api/messages (roadmap)
2. 3Blue1Brown, "Transformers, the tech behind LLMs | Deep Learning Chapter 5" (vídeo). https://www.youtube.com/watch?v=wjZofJX0v4M (roadmap)
3. Holtzman et al., "The Curious Case of Neural Text Degeneration" (ICLR 2020). https://arxiv.org/abs/1904.09751
4. OpenAI API Reference, Chat Completions (parâmetros `temperature` e `top_p`). https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
5. Claude Haiku 5.5 migration guide, Anthropic (seção "Remove sampling parameters"). https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide
6. Claude Sonnet 5.5 migration guide, Anthropic. https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide
