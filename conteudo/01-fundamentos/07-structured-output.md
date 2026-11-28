---
titulo: Structured output
etapa: 01 · Fundamentos
ordem: 7
resumo: Structured output obriga o modelo a responder em um formato fixo (JSON), para que seu programa consiga usar a resposta sem adivinhar.
tempo_leitura: 9 min
atualizado_em: 2026-11-28
---

## Em uma frase

Structured output é pedir ao modelo que preencha um formulário em vez de escrever uma carta. Você define os campos, e a resposta vem sempre no mesmo formato (JSON), pronta para o seu programa ler.

## Por que isso importa

Uma pessoa lê "João Silva quer o plano Enterprise e uma demo na terça" sem problema. Um programa não. Para gravar isso num banco de dados, ele precisa de campos separados: nome, plano, quer demo.

Se você pede ao modelo "responda em JSON" e ele responde "Claro! Aqui estão os dados: ..." seguido de um JSON com uma vírgula a mais, o seu código quebra. A solução antiga era validar a resposta e repetir a chamada quando falhava. Funciona, mas é frágil e gasta tokens (pedaços de texto, que são a unidade de cobrança) com tentativas repetidas.

Com structured output, o formato é imposto enquanto o texto é gerado. Isso permite usar o modelo como uma etapa de um sistema (classificar, extrair dados, decidir para onde encaminhar) sem uma camada de "limpeza" de texto.

## Como funciona

### O formulário: JSON e JSON Schema

JSON é um formato de texto para dados organizados em campos, por exemplo `{"nome": "João", "quer_demo": true}`. Quase toda linguagem de programação sabe ler.

O *JSON Schema* é a descrição do formulário: quais campos existem, de que tipo são (texto, número, verdadeiro/falso) e quais são obrigatórios [1]. Em Python, a biblioteca Pydantic gera esse schema a partir de uma classe. Em TypeScript, a biblioteca Zod faz o mesmo. O SDK da Anthropic aceita as duas diretamente [2].

### Como o modelo é obrigado a seguir

Pense em um teclado que só deixa digitar as teclas permitidas naquele ponto do formulário. Segundo a documentação da Claude API, o schema é compilado numa *gramática* (um conjunto de regras sobre o que pode vir em cada posição), e isso restringe a saída: tokens que violariam o schema simplesmente não podem ser escolhidos [2].

Duas consequências:

- A primeira chamada com um schema novo é mais lenta, enquanto a gramática é preparada. Depois ela fica em cache por 24 horas desde o último uso [2].
- Schemas complexos geram gramáticas grandes, e a API impõe limites de complexidade (veja Decisões e trade-offs).

### Dois recursos, dois objetivos

A API da Claude oferece dois recursos, que podem ser usados juntos na mesma chamada [2]:

| Recurso | Parâmetro | Controla |
|---|---|---|
| JSON outputs | `output_config.format` com `type: "json_schema"` | O que o modelo diz (a resposta final) |
| Strict tool use | `strict: true` na definição da tool | Como o modelo chama suas tools (argumentos válidos) |

*Tool* é uma função do seu programa que o modelo pode pedir para executar (veja [Tool use](../03-agentes/01-tool-use.md)).

A documentação marca o recurso como estável, sem necessidade de cabeçalho beta. O antigo parâmetro `output_format` está obsoleto e foi substituído por `output_config.format` [2]. Em nov/2026, a página lista suporte aos modelos atuais, incluindo `claude-opus-5-5`, `claude-sonnet-5-5` e `claude-haiku-5-5` [2]. Outros provedores têm recursos equivalentes, com parâmetros próprios; leia a documentação do que você usa.

### O que o schema aceita

Suportado, segundo a documentação [2]: tipos básicos (objeto, lista, texto, inteiro, número, booleano, nulo), `enum` (lista de valores permitidos), `anyOf`, `$ref`/`$defs`, `required` e `additionalProperties: false`, além de formatos de texto como `date`, `email` e `uuid`.

Não suportado [2]: schemas recursivos, `oneOf` (use `anyOf`), limites numéricos (`minimum`, `maximum`), limites de tamanho de texto (`minLength`, `maxLength`) e `additionalProperties` diferente de `false`. Usar algo não suportado devolve erro 400. Os helpers do SDK podem mover essas restrições para a descrição do campo e validar a resposta no seu lado [2].

## Na prática

O código abaixo recebe um e-mail de cliente e devolve os dados em campos. Você vai ver um objeto `Contato` já preenchido e validado, em vez de texto solto. Ele segue o exemplo da documentação oficial [2].

```python
from pydantic import BaseModel
import anthropic


# Descreve o "formulário": cada campo e seu tipo
class Contato(BaseModel):
    nome: str
    email: str
    plano_de_interesse: str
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

Em TypeScript, o equivalente usa Zod [2]. O que muda é só a forma de descrever os campos:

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

Se preferir não usar helpers, você envia o schema "cru" em `output_config={"format": {"type": "json_schema", "schema": {...}}}` e faz `json.loads` do texto da resposta [2].

## Decisões e trade-offs

- **Quando usar:** extração de dados, classificação, roteamento, qualquer saída que outro código vai consumir. Para texto livre feito para pessoas, não precisa.
- **O formato certo não garante o conteúdo certo.** O JSON pode ser perfeito e ter o e-mail errado. Estrutura não impede [alucinação](./06-alucinacao.md); valide o conteúdo.
- **Mantenha o schema simples.** Limites da API [2]: até 20 tools `strict` por chamada, 24 parâmetros opcionais e 16 parâmetros com tipos alternativos (união), somando todos os schemas. Cada campo opcional aumenta bastante a gramática. Prefira campos obrigatórios, estruturas rasas e `enum`.
- **Dicionários com chaves livres não funcionam** com `additionalProperties: false`. Use uma lista de pares `key` e `value` [2].
- **Ordem dos campos:** os obrigatórios saem antes dos opcionais. Se a ordem importa, marque todos como obrigatórios [2].
- **Custo:** a API adiciona um prompt de sistema descrevendo o formato (mais tokens de entrada), e mudar `output_config.format` invalida o cache de prompt da conversa [2].
- **Alternativas:** pedir JSON no prompt e validar com Pydantic ou Zod, tentando de novo se falhar (funciona em qualquer provedor, mas sem garantia); ou usar uma tool cujo schema é a saída desejada.
- **Incompatibilidades:** o recurso de citações e o "prefill" (começar a resposta do modelo por você) não funcionam junto com `output_config.format` [2]. Para dados estruturados com citação, a documentação indica um padrão próprio na página de Citations.

## Erros comuns

- Achar que schema válido significa dado correto.
- Não olhar o `stop_reason`. Com `"max_tokens"`, o JSON pode vir cortado e inválido. Com `"refusal"` (o modelo recusou por segurança, com status 200), a saída pode não seguir o schema [2]. Trate os dois casos.
- Pedir o "raciocínio passo a passo" dentro de um campo do JSON. A documentação avisa que isso pode causar uma recusa do tipo `reasoning_extraction`; peça uma explicação curta [2].
- Usar `minimum`, `maxLength` ou `oneOf` e receber erro 400.
- Comparar valores de `enum` exigindo igualdade exata: o modelo pode devolver o valor com capitalização diferente. Compare ignorando maiúsculas e minúsculas [2].
- Colocar dados sensíveis (como informações de saúde) em nomes de campos ou em `enum`, porque o schema é guardado em cache separado [2].
- Mudar o schema a cada chamada e pagar a preparação toda vez.

## Como estudar

1. Leia uma introdução ao JSON Schema [1] e depois a página Structured outputs da Claude [2].
2. Exercício: escreva um schema para classificar tickets de suporte (categoria como `enum`, urgência, resumo curto). Rode em 20 tickets reais e conte em quantos o conteúdo, e não o formato, está errado.
3. Depois, remova o structured output, peça "responda em JSON" no prompt e compare quantas vezes o parsing falha.

## Conecta com

- [Prompting](./03-prompting.md): o prompt define a tarefa; o schema define a forma da resposta.
- [Alucinação](./06-alucinacao.md): formato correto não garante conteúdo correto.
- [Janela de contexto](./05-janela-de-contexto.md): o `max_tokens` e o truncamento da resposta.
- [Tool use](../03-agentes/01-tool-use.md): o strict tool use usa a mesma tecnologia para os argumentos das tools.
- [Agentes](../03-agentes/00-visao-geral.md): onde o modelo vira uma peça chamável dentro de um sistema.

## Fontes

1. JSON Schema, site oficial. https://json-schema.org/ (roadmap)
2. Claude Docs, Structured outputs. Anthropic. https://platform.claude.com/docs/en/build-with-claude/structured-outputs (roadmap)
