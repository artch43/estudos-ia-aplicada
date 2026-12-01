---
titulo: Structured output
etapa: 01 · Fundamentos
ordem: 7
resumo: Structured output obriga o modelo a responder em um formato fixo (JSON), para que seu programa consiga usar a resposta sem adivinhar.
tempo_leitura: 14 min
atualizado_em: 2026-11-29
video: videos/01-fundamentos/structured-output.mp4
---

## Em um parágrafo

<mark>Structured output é pedir ao modelo que preencha um formulário em vez de escrever uma carta</mark>. Você define os campos, e a resposta vem sempre no mesmo formato (JSON), pronta para o seu programa ler.

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa do structured output: você define um schema JSON; a API força a resposta a seguir o schema; o seu código valida e usa os campos; o schema garante o formato, não que o conteúdo esteja certo."><defs><marker id="seta-structured-output" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Schema</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">campos e tipos</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-structured-output)"/><line x1="62.4" y1="84" x2="62.4" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="62.4" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">define o formato</text><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Pedido</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">prompt + schema</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-structured-output)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Modelo</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">gera no formato</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-structured-output)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">formato garantido,</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">conteúdo não</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Validar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">o seu código</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-structured-output)"/><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Usar</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">campos prontos</text></svg></figure>

## Por que isso importa

Uma pessoa lê "João Silva quer o plano Enterprise e uma demo na terça" sem problema. Um programa não. Para gravar isso num banco de dados, ele precisa de campos separados: nome, plano, quer demo.

Se você pede ao modelo "responda em JSON" e ele responde "Claro! Aqui estão os dados: ..." seguido de um JSON com uma vírgula a mais, o seu código quebra. A solução antiga era validar a resposta e repetir a chamada quando falhava. Funciona, mas é frágil e gasta tokens (pedaços de texto, a unidade de cobrança; veja [Tokens](./01-tokens.md)) com tentativas repetidas.

Com structured output, <mark>o formato é imposto enquanto o texto é gerado</mark>. Isso permite usar o modelo como uma etapa de um sistema (classificar, extrair dados, decidir para onde encaminhar) sem uma camada de "limpeza" de texto. O modelo passa a ser uma função cuja saída tem forma conhecida.

## Como funciona

### O formulário: JSON e JSON Schema

JSON é um formato de texto para dados organizados em campos, por exemplo `{"nome": "João", "quer_demo": true}`. Quase toda linguagem de programação sabe ler.

O *JSON Schema* é a descrição do formulário: quais campos existem, de que tipo são (texto, número, verdadeiro/falso), quais são obrigatórios e quais valores são permitidos [1]. Escrever schema na mão é trabalhoso, então se usa uma biblioteca: em Python, a Pydantic gera o schema a partir de uma classe; em TypeScript, a Zod faz o mesmo. O SDK da Anthropic aceita as duas diretamente.

Veja o schema que o Pydantic gera para a classe `Contato` do exemplo mais abaixo (gerado com Pydantic 2.14.4, sem API). Já inclui um campo restrito a três valores, escrito como `Literal` em Python:

```
{
 "properties": {
  "nome": {"title": "Nome", "type": "string"},
  "email": {"title": "Email", "type": "string"},
  "plano_de_interesse": {"enum": ["Starter", "Pro", "Enterprise"], "title": "Plano De Interesse", "type": "string"},
  "quer_demo": {"title": "Quer Demo", "type": "boolean"}
 },
 "required": ["nome", "email", "plano_de_interesse", "quer_demo"],
 "title": "Contato",
 "type": "object"
}
```

O `enum` é a lista de valores permitidos e o `required` lista os campos obrigatórios.

### Como o modelo é obrigado a seguir, passo a passo

Para entender, lembre como o modelo escreve: um token de cada vez, escolhendo o próximo entre milhares de possibilidades (veja [Temperatura e top-p](./02-temperatura-e-top-p.md)). Sem restrição, qualquer token pode vir, inclusive o "Claro!" que quebra o seu JSON.

Pense num teclado que só deixa digitar as teclas permitidas naquele ponto do formulário. É o que a documentação da Claude API descreve: o schema é compilado numa *gramática* (um conjunto de regras sobre o que pode vir em cada posição), e isso restringe a saída, de modo que tokens que violariam o schema não podem ser escolhidos [2]. O nome técnico dessa ideia é *constrained decoding* (decodificação restrita). Os passos, em linhas gerais:

1. **Você envia o schema** junto com a pergunta.
2. **A API compila o schema numa gramática.** Isso toma tempo na primeira vez; depois, a gramática fica em cache.
3. **A cada token gerado**, <mark>a gramática diz quais tokens são válidos naquele ponto</mark>. Os inválidos ficam de fora da escolha.
4. **O resultado é JSON válido**, no bloco de texto da resposta.

Vale ver o efeito com um brinquedo. Veja um "modelo" de brinquedo que sorteia tokens ao acaso de um vocabulário de 14 tokens (chaves, aspas, `nome`, `João`, `Claro`, `true`...), 15 posições por saída. Sem restrição, nenhuma de 1.000 saídas foi um JSON válido com os campos certos. Com a máscara de gramática (em cada posição, só os tokens permitidos), todas as 1.000 foram válidas:

```
restrito=False: 0/1000 saídas válidas
restrito=True: 1000/1000 saídas válidas
exemplo restrito: {"nome":"João","quer_demo":false}
```

É claro que um modelo real não sorteia ao acaso: ele já acerta o formato na maioria das vezes. O brinquedo mostra a ideia, não a taxa de falha real. <mark>O valor do recurso é transformar "quase sempre" em "sempre"</mark>, e isso importa quando milhares de chamadas alimentam um sistema.

![À esquerda, o formulário do schema Contato com quatro campos: nome (texto), email (texto), plano_de_interesse (Starter, Pro ou Enterprise) e quer_demo (verdadeiro ou falso), este último destacado. À direita, a saída do e-mail de João Silva já gerada até a linha quer_demo. Abaixo, quatro candidatos para o próximo token: true e false, permitidos, e Claro e null, riscados pela gramática por não serem válidos para um campo verdadeiro ou falso.](./img/mascara-de-tokens.png)

Duas consequências práticas:

- A primeira chamada com um schema novo é mais lenta (compilação da gramática).
- Schemas complexos geram gramáticas grandes, e a API impõe limites de complexidade (veja Decisões e trade-offs).

Um detalhe tranquilizador: a gramática vale só para a resposta direta do Claude, não para chamadas de tools, resultados de tools ou o raciocínio (thinking). O modelo pode "pensar" livremente e <mark>só a resposta final é forçada ao formato</mark>.

### Dois recursos, dois objetivos

A API da Claude oferece dois recursos, que podem ser usados juntos na mesma chamada [2]:

| Recurso | Parâmetro | Controla |
|---|---|---|
| JSON outputs | `output_config.format` com `type: "json_schema"` | O que o modelo diz (a resposta final) |
| Strict tool use | `strict: true` na definição da tool | Como o modelo chama suas tools (argumentos válidos) |

*Tool* é uma função do seu programa que o modelo pode pedir para executar (veja [Tool use](../03-agentes/01-tool-use.md)).

Quando usar cada um: se você quer que o **resultado final** seja um objeto (extrair dados de um e-mail, classificar um ticket), use JSON outputs. Se o modelo vai **chamar uma função** sua e os argumentos precisam ser válidos (por exemplo, `search_flights(destination, date)`), use `strict: true` na tool.

Em nov/2026, a documentação marca o recurso como estável e o lista como disponível em todos os modelos, incluindo `claude-opus-5-5`, `claude-sonnet-5-5` e `claude-haiku-5-5` [2]. Outros provedores têm recursos equivalentes, com parâmetros próprios; leia a documentação do que você usa.

### O que o schema aceita

O schema aceita o essencial: tipos básicos (objeto, lista, texto, número, booleano), `enum`, campos obrigatórios e formatos de texto como data e e-mail. Não aceita tudo: limites numéricos (`minimum`, `maximum`), limites de tamanho de texto (`minLength`, `maxLength`) e `oneOf` devolvem erro 400. Valide esses limites no seu código [2].

### Mas o modelo fica pior quando é forçado a um formato?

Pergunta justa. O estudo "Let Me Speak Freely?" (Tam e colegas, 2024) relatou que restringir a saída a formatos como JSON ou XML pode prejudicar o raciocínio do modelo em comparação com respostas livres, e que regras de formato mais rígidas tendem a piorar mais [5]. O estudo é de 2024 e testou outros modelos e métodos, então não dá para transferir o resultado direto para a API atual. A lição prática é segura mesmo assim: quando a tarefa exige raciocínio longo, deixe o modelo pensar primeiro (por exemplo, com thinking, que fica fora da gramática) ou peça uma justificativa curta num campo próprio, e force o formato só na parte final. Compare com o seu caso, medindo.

## Na prática

### Sem código

Teste a diferença num chat, como o claude.ai. Cole um e-mail de cliente e peça "Extraia nome, e-mail, plano de interesse e se quer demo". Veja que a resposta vem em prosa, e que o formato muda entre conversas.

Agora peça de novo: "Responda apenas com um JSON com os campos nome, email, plano_de_interesse e quer_demo (verdadeiro ou falso)". Copie a resposta e cole num validador de JSON online. Observe se vem texto extra antes do JSON ou se o JSON é válido, e repita algumas vezes para ver se o formato se mantém.

### Com código

O código abaixo recebe um e-mail de cliente e devolve os dados em campos. Você vai ver um objeto `Contato` já preenchido e validado, em vez de texto solto. Ele segue o exemplo da documentação oficial [2].

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```python
from typing import Literal
from pydantic import BaseModel
import anthropic


# Descreve o "formulário": cada campo e seu tipo
class Contato(BaseModel):
    nome: str
    email: str
    plano_de_interesse: Literal["Starter", "Pro", "Enterprise"]  # só estes valores
    quer_demo: bool


# Cria o cliente (usa a chave ANTHROPIC_API_KEY do ambiente)
client = anthropic.Anthropic()

resposta = client.messages.parse(
    model="claude-haiku-5-5",   # extração simples costuma funcionar em modelo menor
    max_tokens=1024,
    messages=[{
        "role": "user",
        "content": (
            "Extraia os dados deste e-mail: João Silva (joao@exemplo.com) "
            "tem interesse no plano Enterprise e quer agendar uma demo "
            "na próxima terça às 14h."
        ),
    }],
    output_format=Contato,  # o SDK transforma a classe em schema e envia
)

# O resultado já vem como objeto Contato, validado
print(resposta.parsed_output)
```

A saída esperada é algo como `nome='João Silva' email='joao@exemplo.com' plano_de_interesse='Enterprise' quer_demo=True`.

O lado de validação dá para ver sem API. Veja o Pydantic validando localmente quatro saídas "soltas", do tipo que um prompt "responda em JSON" pode produzir:

```
ok                     -> OK: nome='João Silva' email='joao@exemplo.com' plano_de_interesse='Enterprise' quer_demo=True
texto antes do JSON    -> FALHA (json_invalid)
vírgula sobrando       -> FALHA (json_invalid)
tipo errado            -> FALHA (bool_parsing)
valor fora do enum     -> FALHA (literal_error)
```

São as quatro falhas que a abordagem antiga obriga você a tratar com tentativas repetidas: texto extra, JSON quebrado, tipo errado e valor fora da lista. Com structured output, as duas primeiras deixam de acontecer, e as duas últimas são cobertas por schema e enum.

Em TypeScript, o equivalente usa Zod. O que muda é só a forma de descrever os campos.

> ⚠ Precisa de chave de API. Código conferido com a documentação oficial, mas não executado.

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

// Descreve o formulário com Zod
const Contato = z.object({
  nome: z.string(),
  email: z.string(),
  plano_de_interesse: z.string(),
  quer_demo: z.boolean(),
});

const client = new Anthropic();

const resposta = await client.messages.parse({
  model: "claude-haiku-5-5",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Extraia os dados: João Silva, joao@exemplo.com, plano Pro" }],
  // Converte o schema Zod para o formato que a API entende
  output_config: { format: zodOutputFormat(Contato) },
});

console.log(resposta.parsed_output);
```

Se preferir não usar helpers, você envia o schema "cru" em `output_config={"format": {"type": "json_schema", "schema": {...}}}` e faz `json.loads` do texto da resposta. Nesse caso, a documentação mostra extrair o texto do primeiro bloco do tipo `text` [2].

Para uma tool com argumentos garantidos, basta acrescentar `strict: true` na definição, como na documentação:

```json
{
  "name": "search_flights",
  "strict": true,
  "input_schema": {
    "type": "object",
    "properties": {
      "destination": {"type": "string"},
      "date": {"type": "string", "format": "date"}
    },
    "required": ["destination", "date"],
    "additionalProperties": false
  }
}
```

### Sempre olhe o `stop_reason`

Mesmo com structured output, a resposta pode não bater com o schema em dois casos [2][6]:

- `stop_reason: "max_tokens"`: o texto foi cortado no teto e o JSON ficou incompleto. Repita com `max_tokens` maior.
- `stop_reason: "refusal"`: o modelo recusou por segurança. Vem com status HTTP 200, você é cobrado pelos tokens, e a recusa tem precedência sobre o schema.

O padrão de código é um `if` antes de ler `parsed_output`: <mark>confira o `stop_reason`, e só então use o objeto</mark>.

## Decisões e trade-offs

- **Quando usar:** extração de dados, classificação, roteamento, qualquer saída que outro código vai consumir. Para texto livre feito para pessoas, não precisa.
- **O formato certo não garante o conteúdo certo.** <mark>O JSON pode ser perfeito e ter o e-mail errado</mark>. Estrutura não impede [alucinação](./06-alucinacao.md); valide o conteúdo.
- **Mantenha o schema simples.** A API impõe limites de complexidade (tools `strict`, parâmetros opcionais e uniões). Prefira campos obrigatórios, estruturas rasas e `enum`. Passar dos limites devolve erro 400 [2].
- **Dicionários com chaves livres não funcionam** com `additionalProperties: false`: o modelo só poderia devolver `{}`. Use uma lista de pares `key` e `value`.
- **Ordem dos campos:** os obrigatórios saem antes dos opcionais. Se a ordem importa, marque todos como obrigatórios.
- **Custo:** a API adiciona um prompt de sistema descrevendo o formato (mais tokens de entrada), e mudar `output_config.format` invalida o cache de prompt daquela conversa. Funciona com batch (50% de desconto, segundo a documentação), streaming e contagem de tokens [2].
- **Alternativas:** pedir JSON no prompt e validar com Pydantic ou Zod, tentando de novo se falhar (funciona em qualquer provedor, mas sem garantia); ou usar uma tool cujo schema é a saída desejada.
- **Incompatibilidades:** o recurso de citações (a API devolve 400 se as duas coisas forem ativadas) e o "prefill" (começar a resposta do modelo por você) não funcionam junto com `output_config.format`. Para dados estruturados com citação, a documentação indica um padrão próprio na página de Citations [3].
- **Modelo menor costuma bastar.** Extração e classificação com schema são tarefas bem definidas; teste um modelo mais barato antes de usar o maior.

## Erros comuns

- Não olhar o `stop_reason`. Com `"max_tokens"`, o JSON pode vir cortado e inválido. Com `"refusal"`, a saída pode não seguir o schema. Trate os dois casos.
- Pedir o "raciocínio passo a passo" dentro de um campo do JSON. A documentação avisa que isso pode causar uma recusa do tipo `reasoning_extraction`; peça uma explicação curta [2].
- Comparar valores de `enum` exigindo igualdade exata: o modelo pode devolver o valor com capitalização diferente (a documentação cita um caso em que "Conversation Topic 3" vem com "T" maiúsculo). Compare ignorando maiúsculas e minúsculas e evite valores que diferem só na capitalização.
- Colocar dados sensíveis (como informações de saúde) em nomes de campos, `enum` ou `pattern`, porque o schema é guardado em cache separado das mensagens [2].
- Mudar o schema a cada chamada e pagar a compilação toda vez.

## Resumo para fixar

- Structured output = você define o "formulário" (JSON Schema) e a resposta vem sempre nesse formato.
- Por baixo, o schema vira uma gramática que impede a escolha de tokens inválidos durante a geração.
- Na Claude API: `output_config.format` para a resposta final e `strict: true` para argumentos de tools; em Python, `client.messages.parse` com uma classe Pydantic devolve `parsed_output`.
- Formato válido não é conteúdo correto: valide o conteúdo e olhe o `stop_reason` (`max_tokens` e `refusal` podem quebrar o schema).
- Mantenha o schema simples: poucos opcionais, poucas uniões, sem `minimum`, `maxLength` ou `oneOf`.
- Para tarefas que exigem raciocínio, deixe o modelo pensar antes e force o formato só na resposta final.

## Para ir além

- **Implementações de constrained decoding.** O benchmark JSONSchemaBench compara seis delas: Guidance, Outlines, Llamacpp, XGrammar, OpenAI e Gemini [4].
- **Cache da gramática.** A gramática compilada fica em cache por 24 horas desde o último uso [2].
- **`additionalProperties: false`.** A API da Claude exige essa propriedade nos objetos; os helpers do SDK a acrescentam por você [2].
- **Parâmetro antigo.** `output_format` está obsoleto e foi substituído por `output_config.format`; os helpers do SDK com Pydantic continuam funcionando, porque enviam `output_config` por baixo [2].
- **Recursos de schema.** São aceitos `enum`, `const`, `anyOf`, `allOf` (com restrições), `$ref`/`$defs`, `default` e formatos como `date-time`, `uri` e `uuid`. Não são aceitos schemas recursivos, `oneOf`, `not` e `multipleOf`. A função `transform_schema()` do SDK (Python) move restrições não suportadas para a descrição do campo [2].
- **Limites de complexidade.** Até 20 tools `strict` por requisição, 24 parâmetros opcionais e 16 com tipos alternativos (`anyOf`), somando todos os schemas; passar disso dá erro 400 ("Schema is too complex for compilation"), e há tempo máximo de compilação de 180 segundos [2].

## Como estudar

1. Leia uma introdução ao JSON Schema e depois a página Structured outputs da Claude [1][2].
2. Exercício: escreva um schema para classificar tickets de suporte (categoria como `enum`, urgência, resumo curto). Rode em 20 tickets reais e conte em quantos o conteúdo, e não o formato, está errado. Resultado esperado: erros de formato zero; erros de conteúdo (categoria errada) aparecem em alguns casos.
3. Depois, remova o structured output, peça "responda em JSON" no prompt e compare quantas vezes o parsing falha.
4. Opcional: rode o schema do Pydantic localmente com `Contato.model_json_schema()` e veja o JSON gerado antes de enviá-lo.

## Vídeos para estudar

- **"Get LLM to respond in JSON - OpenAI API Structured Outputs Explained"**, canal Breakpoint, cerca de 11 minutos, em inglês. Introdução prática a respostas JSON estruturadas na API da OpenAI; os conceitos de schema e validação se aplicam a outros provedores. https://www.youtube.com/watch?v=JII7cloPjXc
- **"Structured Output from LLMs: Grammars, Regex, and State Machines"**, canal Efficient NLP, cerca de 17 minutos, em inglês. Para quem quer entender o mecanismo de gramáticas por baixo da saída estruturada. https://www.youtube.com/watch?v=xpvFinvqRCA
- **"OpenAI Structured Output - All You Need to Know"**, canal Dave Ebbelaar, cerca de 25 minutos, em inglês. Tutorial mais longo, voltado a quem vai implementar. https://www.youtube.com/watch?v=fuMKrKlaku4

## Conecta com

- [Prompting](./03-prompting.md): o prompt define a tarefa; o schema define a forma da resposta.
- [Alucinação](./06-alucinacao.md): formato correto não garante conteúdo correto.
- [Janela de contexto](./05-janela-de-contexto.md): o `max_tokens` e o truncamento da resposta.
- [Temperatura e top-p](./02-temperatura-e-top-p.md): como o próximo token é escolhido, que a gramática restringe.
- [Tool use](../03-agentes/01-tool-use.md): o strict tool use usa a mesma tecnologia para os argumentos das tools.
- [Citações](../02-rag/07-citacoes.md): não combinam com `output_config.format` na mesma requisição.
- [Agentes](../03-agentes/00-visao-geral.md): onde o modelo vira uma peça chamável dentro de um sistema.

## Fontes

1. JSON Schema, site oficial. https://json-schema.org/ (roadmap)
2. Claude Docs, "Structured outputs". Anthropic. https://platform.claude.com/docs/en/build-with-claude/structured-outputs (roadmap)
3. Claude Docs, "Citations" (seção sobre dados estruturados com citações). Anthropic. https://platform.claude.com/docs/en/build-with-claude/citations
4. Geng, S. et al., "JSONSchemaBench: A Rigorous Benchmark of Structured Outputs for Language Models", arXiv:2501.10868. https://arxiv.org/abs/2501.10868
5. Tam, Z. R. et al., "Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of Large Language Models", arXiv:2408.02442. https://arxiv.org/abs/2408.02442
6. Claude Docs, "Handling stop reasons". Anthropic. https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
