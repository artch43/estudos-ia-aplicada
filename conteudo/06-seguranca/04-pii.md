---
titulo: PII
etapa: 06 · Segurança
ordem: 4
resumo: Dados pessoais vão parar em prompts, logs e índices sem ninguém perceber; detectar e mascarar antes de enviar ao modelo e de gravar é requisito para cliente sério e para a LGPD.
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

PII (do inglês *personally identifiable information*, "informação que identifica uma pessoa") é qualquer dado que aponta para alguém, como nome, CPF, e-mail e telefone. Pense numa folha de papel com seus dados que passa de mão em mão: cada cópia tirada é mais um lugar de onde ela pode vazar.

Em sistemas com IA, esses dados se espalham por prompts, logs, caches e bancos de busca. O caminho seguro é detectar e mascarar (trocar por um rótulo) antes de enviar ao modelo e antes de gravar.

## Por que isso importa

Um usuário cola no chat de suporte: "meu CPF é 123.456.789-09 e meu cartão final 4242 não passa". Esse texto vai para o provedor do modelo, para o log da aplicação, para a ferramenta de observabilidade, talvez para o conjunto de testes e, se o chat for indexado, para o banco vetorial.

Em cada cópia, o dado fica fora do seu controle, é difícil de apagar e aumenta o dano de qualquer vazamento. Pior: se um documento com dados pessoais entra num índice de RAG, qualquer pessoa cuja busca recupere aquele trecho pode vê-lo, mesmo sem ter direito.

A OWASP lista a divulgação de informação sensível (LLM02:2025) entre os principais riscos de aplicações com modelos de linguagem: o modelo pode expor dados pessoais, financeiros e de saúde, segredos de negócio e credenciais pela resposta, e usuários podem enviar dados sensíveis sem perceber [1]. Isso se soma à [Prompt injection](01-prompt-injection.md): um atacante pode induzir o agente a repetir o que ele viu.

## Como funciona

### O que a LGPD diz

A LGPD (Lei Geral de Proteção de Dados, Lei nº 13.709/2018) define **dado pessoal** como informação relacionada a uma pessoa natural identificada ou identificável. **Dado pessoal sensível** é o que trata de origem racial ou étnica, convicção religiosa, opinião política, filiação a sindicato ou organização, saúde ou vida sexual, além de dado genético ou biométrico ligado a uma pessoa (art. 5º) [2].

Alguns princípios do art. 6º se aplicam direto a sistemas de IA:

- **Finalidade:** tratar dados para propósitos legítimos, específicos e informados, sem uso posterior incompatível.
- **Necessidade:** usar o mínimo necessário, só dados pertinentes e não excessivos.
- **Segurança:** adotar medidas técnicas e administrativas contra acesso não autorizado e contra destruição, perda, alteração ou divulgação indevidas.

O art. 46 pede essas medidas desde a concepção do produto até a execução [2]. Na prática: se o modelo não precisa do CPF para responder, o CPF não deveria sair do seu sistema. É o princípio da necessidade aplicado ao prompt.

Outro ponto útil: dado **anonimizado** não é considerado dado pessoal, a não ser que a anonimização possa ser revertida com meios próprios de quem controla os dados ou com esforço razoável (art. 12) [2]. Trocar por `<CPF>` e descartar o original é diferente de trocar e guardar uma tabela que permite voltar atrás.

Esta página é material técnico, não aconselhamento jurídico. Base legal, o papel do provedor do modelo e envio de dados para fora do país são questões para o jurídico e o encarregado de dados da sua empresa.

### Detecção e mascaramento

O Microsoft Presidio é a ferramenta de código aberto de referência. Ele tem módulos para analisar texto (*analyzer*, que acha os dados), anonimizar (*anonymizer*, que os troca), redigir imagens com OCR e tratar dados estruturados. A detecção combina NER (*named entity recognition*, um modelo que reconhece nomes de pessoas e lugares no texto), expressões regulares, regras e checksums (cálculos que validam números), e aceita detectores customizados. A lista de entidades prontas do Presidio traz documentos de vários países, mas não inclui o CPF brasileiro [4]; por isso o exemplo abaixo cria um detector próprio. O próprio projeto avisa: por ser automática, não há garantia de que ache toda informação sensível, e recomenda proteções adicionais [3].

| Técnica | Bom para | Falha em |
|---|---|---|
| Regex + checksum | CPF, CNPJ, cartão, e-mail, telefone (formato fixo) | texto livre, formatos incomuns |
| NER (modelo) | nomes de pessoas, locais, organizações | nomes raros, idioma sem modelo bom |
| Lista/dicionário | termos internos (nome de cliente, código de projeto) | variações e erros de digitação |

### Onde aplicar

1. **Entrada do usuário**, antes de chamar o modelo.
2. **Documentos**, antes de indexar no RAG (e guarde permissões por documento).
3. **Saída do modelo**, antes de mostrar ou gravar.
4. **Logs e traces**, antes de enviar à observabilidade (veja [Observabilidade](../07-producao/01-observabilidade.md)).

### Reversível ou irreversível

Se o modelo precisa saber que existe um e-mail, mas não qual, use *pseudonimização*: troque por um código (`<EMAIL_1>`) e guarde a tabela de correspondência em local protegido, restaurando só na resposta final ao próprio usuário. Se não precisa nem disso, faça a redação irreversível.

## Na prática

O código abaixo troca CPF, e-mail, telefone e nomes por `<PII>`. Ele usa o Presidio e um detector de CPF criado por nós com regex (o Presidio não traz CPF pronto) (em produção, valide também os dígitos verificadores). Ao rodar o exemplo no fim, você deve ver o texto sem os dados.

```python
# pip install presidio-analyzer presidio-anonymizer
from presidio_analyzer import AnalyzerEngine, Pattern, PatternRecognizer
from presidio_anonymizer import AnonymizerEngine
from presidio_anonymizer.entities import OperatorConfig

# Detector customizado: o Presidio permite criar os seus (regex, regras, checksum).
cpf = PatternRecognizer(
    supported_entity="CPF",
    patterns=[Pattern("cpf", r"\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b", 0.6)],
    supported_language="en",   # use o idioma do motor de NLP que você configurou
)

analyzer = AnalyzerEngine()
analyzer.registry.add_recognizer(cpf)   # registra o detector de CPF
anonymizer = AnonymizerEngine()

def mascarar(texto: str) -> str:
    # 1. acha os dados pessoais no texto
    achados = analyzer.analyze(
        text=texto,
        language="en",
        entities=["CPF", "EMAIL_ADDRESS", "PHONE_NUMBER", "PERSON"],
    )
    # 2. troca cada achado por "<PII>"
    return anonymizer.anonymize(
        text=texto,
        analyzer_results=achados,
        operators={"DEFAULT": OperatorConfig("replace", {"new_value": "<PII>"})},
    ).text

print(mascarar("Meu CPF é 123.456.789-09, escreva para ana@exemplo.com"))
# esperado: "Meu CPF é <PII>, escreva para <PII>"
```

Para texto em português, configure um motor de NLP com modelo em português, para achar nomes, e consulte a página de entidades suportadas do Presidio para ver o que cada idioma cobre, em vez de presumir [3]. Depois, aplique `mascarar()` em todos os pontos listados acima e teste com exemplos reais do seu domínio (já anonimizados por você).

## Decisões e trade-offs

- **Mascarar tudo vs. só o necessário:** mascarar demais tira contexto e piora a resposta ("o cliente <PII> pediu reembolso de <PII>"). Mascare o que o modelo não precisa e mantenha o resto com pseudonimização.
- **Recall vs. precisão:** em PII, deixar um dado passar (falso negativo) costuma custar mais que mascarar demais (falso positivo). Ajuste o limiar do detector com isso em mente e meça com exemplos rotulados.
- **Detector local vs. serviço de terceiros:** rodar local evita mandar o dado a mais um fornecedor só para detectá-lo.
- **Provedor do modelo:** leia os termos de retenção e uso de dados e considere contratos de não retenção. Isso complementa, não substitui, o mascaramento.
- **Dados sensíveis (saúde, biometria):** exigem cuidado redobrado; avalie se precisam mesmo passar por um modelo.
- **Direito de eliminação:** se o dado está em logs, índices e caches, apagar vira trabalho em vários lugares. Mascarar na origem simplifica.

## Erros comuns

- Mascarar só a entrada e esquecer logs, traces e o índice do RAG.
- Tratar a detecção como garantia: o próprio Presidio diz que não há garantia de achar tudo [3].
- Usar só regex e perder nomes e endereços em texto livre.
- Testar com dados falsos em inglês e lançar para usuários brasileiros (CPF, CEP, formatos de telefone).
- Guardar a tabela de pseudonimização no mesmo lugar dos dados mascarados.
- Colocar dados pessoais em exemplos de prompt, conjuntos de teste ou relatos de bug.
- Deixar o RAG devolver documentos de qualquer cliente para qualquer usuário, sem filtro de permissão.

## Como estudar

1. Leia a página inicial do Presidio e rode o exemplo acima, trocando os textos [3].
2. Leia os artigos 5º, 6º, 12 e 46 da LGPD e a parte de mitigação do LLM02 da OWASP [1][2].
3. Exercício: pegue 20 mensagens reais de usuários (já anonimizadas por você), marque à mão onde há dado pessoal, rode `mascarar()` e conte quantos passaram sem máscara e quanto texto útil foi apagado sem necessidade.
4. Desenhe o caminho dos dados do seu projeto: cada lugar onde o texto do usuário é gravado ou enviado.

## Conecta com

- [Prompt injection](01-prompt-injection.md)
- [Guardrails](03-guardrails.md)
- [Chunking](../02-rag/01-chunking.md)
- [Vector database](../02-rag/02-vector-database.md)
- [Observabilidade](../07-producao/01-observabilidade.md)

## Fontes

1. OWASP GenAI — LLM02:2025 Sensitive Information Disclosure. https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/
2. Brasil — Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais, LGPD), Planalto. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
3. Microsoft Presidio (documentação). https://presidio.dataprivacystack.org/ (o link do roadmap, https://microsoft.github.io/presidio/, redireciona para este endereço) (roadmap)
4. Microsoft Presidio. "Supported entities". https://presidio.dataprivacystack.org/supported_entities/
