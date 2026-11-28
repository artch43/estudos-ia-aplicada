---
titulo: Guardrails
etapa: 06 · Segurança
ordem: 3
resumo: Validações antes e depois do modelo que barram entrada fora do escopo, saída fora do formato ou da política e conteúdo indevido, como camada de defesa e não como muro.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

Guardrail é a grade de proteção de uma estrada: não dirige o carro, mas impede que ele saia da pista. Em IA, são verificações feitas pelo seu código antes e depois do modelo, que checam escopo, formato, política e segurança, e bloqueiam ou corrigem o que não passa.

São uma camada útil, mas não perfeita. Ficam ao lado de permissões e limites de capacidade, nunca no lugar deles.

## Por que isso importa

Um chatbot de loja de eletrônicos começa a dar conselhos médicos, escrever código para terceiros ou responder mal a um cliente. Ou um extrator de dados devolve um JSON quebrado que derruba o sistema. Ou a resposta cita um preço que não existe.

Nenhum desses casos exige um ataque sofisticado, mas todos custam dinheiro e reputação. Guardrails existem para impor, fora do modelo, aquilo que o modelo não garante sozinho.

## Como funciona

### Onde as verificações entram

Imagine a portaria de um prédio: há controle na entrada, na saída e também nas áreas internas.

```
usuário -> [guardrail de entrada] -> modelo -> [guardrail de saída] -> usuário
                                       |
                              [guardrail de tool]
                          (antes de executar e ao receber o resultado)
```

- **Entrada:** o pedido está fora do escopo do produto? Tem padrão de injection conhecido? Tem dados pessoais que não deveriam ir ao modelo (veja [PII](04-pii.md))?
- **Saída:** segue o formato esperado? Contém conteúdo proibido, dado sensível ou link externo suspeito? Está baseada nas fontes recuperadas?
- **Tool:** a chamada é permitida para esse usuário e esses argumentos? O resultado da tool parece conter instruções?

O NeMo Guardrails, da NVIDIA, organiza exatamente assim: *input rails* (checam o prompt antes do modelo), *output rails* (checam a resposta), *tool rails* (checam chamadas antes de executar e resultados depois) e rails de retrieval para RAG, que podem mascarar dado sensível e checar se a resposta tem base nas fontes [1].

### Tipos de verificação

| Tipo | Exemplo | Custo | Quando usar |
|---|---|---|---|
| Determinística (regra fixa) | regex, validação de formato, lista permitida, limite de tamanho | quase zero | sempre que possível |
| Classificador dedicado | Llama Guard 3, modelo de moderação | baixo a médio | conteúdo nocivo em geral |
| Modelo pequeno como juiz | Haiku classificando "é um pedido nocivo?" | médio | regras específicas do seu negócio |
| Humano | fila de revisão | alto | casos de alto risco |

A OWASP recomenda definir o formato esperado da saída e validá-lo com código determinístico, além de filtros semânticos e checagens como a "RAG Triad" (a pergunta e o contexto combinam? a resposta está baseada no contexto? a resposta responde à pergunta?) [2]. A Anthropic sugere uma triagem de inofensividade com um modelo leve (Haiku), usando saída estruturada para devolver só um verdadeiro/falso, mais validação de entrada por padrões conhecidos e resposta a usuários que insistem (limitar ou banir) [3].

### Llama Guard 3

É um modelo de 8 bilhões de parâmetros, baseado no Llama 3.1, ajustado para classificar texto como seguro ou inseguro, tanto em perguntas quanto em respostas. Cobre 14 categorias de risco (S1 a S14): as 13 primeiras seguem a taxonomia da MLCommons e a última trata de abuso de interpretador de código. Suporta oito idiomas, incluindo português.

A própria ficha do modelo avisa dos limites: depende dos dados de treino, categorias como difamação e eleições pedem conhecimento factual atualizado, e ele, sendo um modelo de linguagem, também pode ser vulnerável a ataques. É descrito como uma boa base para casos genéricos, com a recomendação de sistemas mais elaborados para aplicações muito sensíveis [4].

### Guardrails AI

É um framework Python em que você combina *validators* (checagens prontas para riscos específicos, do Guardrails Hub) dentro de um `Guard`, que fica entre sua aplicação e o modelo. Cada validator tem uma ação `on_fail`, como lançar uma exceção [5]. O README também avisa que os validators estão migrando para pacotes PyPI comuns e que a inferência remota hospedada será descontinuada (data prevista: 25/08/2026), então confira o guia de migração antes de depender dela [5].

## Na prática

O código abaixo valida a resposta do modelo em quatro passos simples e, se falhar, tenta de novo e por fim devolve uma resposta segura. Não usa biblioteca externa.

```python
import json
import re

# Campos obrigatórios da resposta e seus tipos.
CAMPOS = {"resposta": str, "fontes": list}
# Qualquer link que não seja do seu domínio é considerado externo.
PADRAO_URL_EXTERNA = re.compile(r"https?://(?!minhaempresa\.com\.br)\S+")

def validar_saida(bruto: str) -> dict:
    """Levanta ValueError se a saída do modelo não passar nas regras."""
    dados = json.loads(bruto)                      # 1. é um JSON válido?
    for campo, tipo in CAMPOS.items():             # 2. tem os campos e os tipos certos?
        if not isinstance(dados.get(campo), tipo):
            raise ValueError(f"campo inválido: {campo}")
    if PADRAO_URL_EXTERNA.search(dados["resposta"]):   # 3. política: sem links externos
        raise ValueError("link externo na resposta")    # fecha um canal de vazamento
    if not dados["fontes"]:                        # 4. exige que cite fontes
        raise ValueError("resposta sem fontes")
    return dados

def responder_com_guardrail(chamar_modelo, pergunta: str, tentativas: int = 2) -> str:
    for _ in range(tentativas):
        try:
            return validar_saida(chamar_modelo(pergunta))["resposta"]
        except (ValueError, json.JSONDecodeError):
            continue                               # tenta de novo; nunca mostra a saída inválida
    return "Não consegui responder com segurança. Pode reformular?"   # plano B seguro
```

Duas observações. O passo 3 bloqueia links externos porque URLs e imagens externas são um caminho clássico para tirar dados de dentro numa injection indireta [2]. E o plano B é sempre uma resposta simples e segura; nunca devolva ao usuário a saída que falhou.

Se preferir um framework, o Guardrails AI expressa a mesma ideia: `Guard().use(Validator, on_fail=OnFailAction.EXCEPTION)` e depois `guard.validate(texto)` [5]. O NeMo Guardrails instala com `pip install nemoguardrails`; você declara os rails em configuração e escolhe entre o modo "check" (chama `check_async()` no seu próprio fluxo) e o modo proxy [1].

## Decisões e trade-offs

- **Latência e custo:** cada camada com modelo soma uma chamada. Rode primeiro as checagens baratas e as caras só nos casos duvidosos. Classificadores podem rodar em paralelo com a geração.
- **Falso positivo vs. falso negativo:** guardrail rígido bloqueia usuários legítimos (falso positivo); frouxo deixa o ataque passar (falso negativo). Meça os dois com um conjunto de teste que misture ataques e casos legítimos parecidos (veja [Golden set](../04-evals/01-golden-set.md)).
- **Streaming:** checar a saída antes de exibir conflita com mostrar o texto aos poucos. Dá para validar por blocos ou aceitar um pequeno atraso inicial.
- **Quando não usar framework:** em produtos simples, validação de formato, lista permitida e poucas regras bastam. Framework compensa quando há muitas políticas e várias equipes.
- **Promessas de detecção:** Willison é cético com produtos que dizem pegar 95% dos ataques [6], e o estudo "The Attacker Moves Second" mostrou defesas publicadas caindo diante de ataques adaptativos [7]. Trate guardrails como redutores de risco e deixe a barreira real para permissões e limites.

## Erros comuns

- Usar guardrail no lugar de permissões (veja [Permissões de tools](02-permissoes-de-tools.md)).
- Testar só com ataques óbvios em inglês, quando o produto roda em português.
- Medir só quanto ataque foi bloqueado e esquecer quanto uso legítimo foi bloqueado.
- Validar o formato mas não o conteúdo (JSON válido com um link malicioso dentro).
- Mostrar ao usuário a mensagem de erro técnica, que revela as regras.
- Aplicar filtros só na mensagem do usuário, e não nas saídas de tools e nos trechos do RAG [3].
- Não registrar os bloqueios: sem log você não aprende com as tentativas.

## Como estudar

1. Leia a página da Anthropic sobre jailbreaks e injections, com exemplos de triagem e de encadeamento de salvaguardas [3].
2. Leia as mitigações do LLM01 da OWASP [2].
3. Dê uma olhada nos READMEs do Guardrails AI e do NeMo Guardrails para entender como cada um pensa [1][5].
4. Exercício: pegue o formato de saída do seu RAG, escreva um `validar_saida` como o acima e rode 20 respostas reais e 10 forjadas por você, para ver o que passa e o que bloqueia.

## Conecta com

- [Prompt injection](01-prompt-injection.md)
- [Permissões de tools](02-permissoes-de-tools.md)
- [PII](04-pii.md)
- [Structured output](../01-fundamentos/07-structured-output.md)
- [Golden set](../04-evals/01-golden-set.md)
- [Alucinação](../01-fundamentos/06-alucinacao.md)

## Fontes

1. NVIDIA — NeMo Guardrails. https://github.com/NVIDIA-NeMo/Guardrails (roadmap)
2. OWASP GenAI — LLM01:2025 Prompt Injection. https://genai.owasp.org/llmrisk/llm01-prompt-injection/
3. Claude Docs — Mitigate jailbreaks and prompt injections. https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks
4. Meta — Llama Guard 3 8B (model card, Hugging Face). https://huggingface.co/meta-llama/Llama-Guard-3-8B (roadmap)
5. Guardrails AI — repositório e README. https://github.com/guardrails-ai/guardrails (roadmap)
6. Simon Willison — The lethal trifecta for AI agents. https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/
7. Simon Willison — New prompt injection papers: Agents Rule of Two and The Attacker Moves Second. https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/
