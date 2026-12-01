---
titulo: PII
etapa: 06 · Segurança
ordem: 4
resumo: Dados pessoais vão parar em prompts, logs e índices sem ninguém perceber; detectar e mascarar antes de enviar ao modelo e de gravar é requisito para cliente sério e para a LGPD.
tempo_leitura: 17 min
atualizado_em: 2026-11-29
video: videos/06-seguranca/pii.mp4
---

## Em um parágrafo

PII (do inglês *personally identifiable information*, "informação que identifica uma pessoa") é qualquer dado que aponta para alguém, como nome, CPF, e-mail e telefone. Pense numa folha de papel com seus dados que passa de mão em mão: cada fotocópia é mais um lugar de onde ela pode vazar. Em sistemas com IA, esses dados se espalham por prompts, logs, caches e bancos de busca. <mark>O caminho seguro é detectar e mascarar (trocar por um rótulo) antes de enviar ao modelo e antes de gravar.</mark>

<figure class="diagrama"><svg viewBox="0 0 720 142" role="img" aria-label="Mapa de PII: dados pessoais aparecem na entrada, nos documentos, na saída e nos logs; um detector, com regras próprias para CPF, encontra; o dado é mascarado ou pseudonimizado antes de seguir."><defs><marker id="seta-pii" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs><rect x="0.0" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="62.4" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Entrada</text><text x="62.4" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">mensagem</text><line x1="126.8" y1="52.0" x2="146.8" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-pii)"/><rect x="148.8" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="211.2" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Documentos</text><text x="211.2" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">antes de indexar</text><line x1="275.6" y1="52.0" x2="295.6" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-pii)"/><rect x="297.6" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="360.0" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Detector</text><text x="360.0" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">CPF com checksum</text><line x1="424.4" y1="52.0" x2="444.4" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-pii)"/><line x1="360.0" y1="84" x2="360.0" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="360.0" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">o Presidio não</text><text x="360.0" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">traz CPF</text><rect x="446.4" y="20" width="124.8" height="64" rx="4" fill="var(--gold-bg)" stroke="var(--gold)"/><text x="508.8" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Mascarar</text><text x="508.8" y="67" text-anchor="middle" font-size="11" fill="var(--gold)">ou pseudônimo</text><line x1="573.2" y1="52.0" x2="593.2" y2="52.0" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-pii)"/><line x1="508.8" y1="84" x2="508.8" y2="102" stroke="var(--gold)" stroke-dasharray="3 3"/><text x="508.8" y="120" text-anchor="middle" font-size="12" fill="var(--gold)">pessoa_17 ainda</text><text x="508.8" y="138" text-anchor="middle" font-size="12" fill="var(--gold)">é dado pessoal</text><rect x="595.2" y="20" width="124.8" height="64" rx="4" fill="var(--surface)" stroke="var(--edge-strong)"/><text x="657.6" y="49" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">Logs e saída</text><text x="657.6" y="67" text-anchor="middle" font-size="11" fill="var(--muted)">limpos</text></svg></figure>

## Por que isso importa

Um usuário cola no chat de suporte: "meu CPF é 529.982.247-25 e meu cartão final 4242 não passa". Esse texto vai para o provedor do modelo, para o log da aplicação, para a ferramenta de observabilidade, talvez para o conjunto de testes e, se o chat for indexado, para o banco vetorial.

<mark>Em cada cópia, o dado fica fora do seu controle, é difícil de apagar e aumenta o dano de qualquer vazamento.</mark> Pior: se um documento com dados pessoais entra num índice de RAG, qualquer pessoa cuja busca recupere aquele trecho pode vê-lo, mesmo sem ter direito.

A OWASP lista a divulgação de informação sensível (LLM02:2025) entre os principais riscos de aplicações com modelos de linguagem. Os cenários que ela descreve incluem um usuário que recebe dados pessoais de outro por falta de sanitização, um atacante que burla filtros de entrada para extrair dados e dados sensíveis incluídos por descuido em treinamento [1]. Isso se soma à [Prompt injection](01-prompt-injection.md): um atacante pode induzir o agente a repetir o que ele viu.

E há o lado legal. No Brasil, a LGPD prevê reparação de danos e sanções por tratamento irregular. A multa simples pode chegar a 2% do faturamento da empresa no Brasil, limitada a R$ 50 milhões por infração (art. 52) [2]. Em nov/2026, esse é o teto que consta no texto da lei publicado pelo Planalto.

## Como funciona

### O que a LGPD diz

A LGPD (Lei Geral de Proteção de Dados, Lei nº 13.709/2018) define **dado pessoal** como informação relacionada a uma pessoa natural identificada ou identificável. **Dado pessoal sensível** é o que trata de origem racial ou étnica, convicção religiosa, opinião política, saúde ou vida sexual, além de dado genético ou biométrico (art. 5º) [2].

Quem são os personagens? O **titular** é a pessoa a quem os dados se referem. O **controlador** decide por que e como os dados são tratados (em geral, a sua empresa). O **operador** trata os dados em nome do controlador (um provedor de modelo pode, conforme o contrato, ocupar esse papel). O **encarregado** é o canal com os titulares e com a autoridade nacional. Quem é quem no seu caso é questão para o jurídico.

Alguns pontos da lei que tocam direto em sistemas de IA:

- **Princípios (art. 6º):** *finalidade* (propósitos legítimos, específicos e informados), *necessidade* (usar o mínimo, só dados pertinentes e não excessivos) e *segurança* (medidas contra acesso não autorizado e contra perda ou divulgação indevidas).
- **Base legal (art. 7º):** o tratamento só é permitido em hipóteses listadas, como consentimento, cumprimento de obrigação legal, execução de contrato e legítimo interesse. Escolher a base legal de enviar dados a um modelo é decisão do jurídico, não do código.
- **Dados sensíveis (art. 11):** regras mais restritas. Em regra, exige-se consentimento "de forma específica e destacada, para finalidades específicas", com exceções previstas.
- **Direitos do titular (art. 18):** a pessoa pode pedir, a qualquer momento, confirmação do tratamento, acesso, correção, eliminação de dados desnecessários e revogação do consentimento, entre outros. Isso pesa na arquitetura: se o dado está em prompt, log, cache e índice vetorial, atender um pedido de eliminação vira uma caçada.
- **Transferência internacional (art. 33):** só é permitida em casos específicos. Muitos provedores de modelo operam fora do Brasil, então o envio de um prompt com dados pessoais pode cair aqui.

Registro das operações, segurança desde a concepção e comunicação de incidentes (arts. 37, 46 e 48) estão em "Para ir além".

Na prática de engenharia: se o modelo não precisa do CPF para responder, o CPF não deveria sair do seu sistema. É o princípio da necessidade aplicado ao prompt.

Outro ponto útil: dado **anonimizado** não é considerado dado pessoal, a não ser que a anonimização possa ser revertida com meios próprios de quem controla os dados ou com esforço razoável (art. 12). Trocar por `<CPF>` e descartar o original é diferente de trocar e guardar uma tabela que permite voltar atrás. Esta página é material técnico, não aconselhamento jurídico: base legal, papel do provedor do modelo e envio de dados para fora do país são questões para o jurídico e o encarregado de dados da sua empresa.

### Por onde o dado pessoal escorre

![A mensagem "Oi, sou Maria Souza, CPF 529.982.247-25, e-mail maria@exemplo.com.br" passa por um funil de mascaramento: o analisador acha o nome, o CPF e o e-mail, e o anonimizador troca por &lt;PERSON_1&gt;, &lt;CPF_1&gt; e &lt;EMAIL_ADDRESS_1&gt;. A mensagem mascarada segue para o modelo, o log e o índice vetorial. A tabela de correspondência fica num cofre separado e só volta na resposta final, para a própria Maria.](./img/pii-fluxo.png)

Antes de falar de ferramenta, desenhe o caminho. Uma mensagem de usuário costuma passar por estes lugares:

1. **Entrada do usuário**, antes de chamar o modelo.
2. **Documentos**, antes de indexar no RAG (e guarde permissões por documento).
3. **Saída do modelo**, antes de mostrar ou gravar.
4. **Logs e traces**, antes de enviar à observabilidade (veja [Observabilidade](../07-producao/01-observabilidade.md)).

A OWASP resume as defesas em: sanitizar e mascarar antes do uso, aplicar menor privilégio, publicar políticas claras de retenção e usar redação por tokenização e padrões. Ela avisa também que restrições no system prompt sobre que dados devolver podem ser burladas por prompt injection [1]. Ou seja: <mark>não peça ao modelo para "não repetir o CPF"; tire o CPF antes</mark>.

### Detecção, passo a passo

O Microsoft Presidio é a ferramenta de código aberto de referência. Tem um módulo para analisar texto (*analyzer*, que acha os dados), outro para anonimizar (*anonymizer*, que os troca), além de redação de imagens com OCR e tratamento de dados estruturados. A detecção combina NER (*named entity recognition*, um modelo que reconhece nomes de pessoas e lugares no texto), expressões regulares, regras e checksums (cálculos que validam números), e aceita detectores customizados. O próprio projeto avisa: por ser automática, não há garantia de que ache toda informação sensível, e recomenda proteções adicionais [3].

Acompanhe um exemplo com a mensagem "Oi, sou Maria Souza, CPF 529.982.247-25, tel (11) 91234-5678, e-mail maria@exemplo.com.br. Meu cartão final 4242 não passa.":

1. **Analisar.** O analyzer percorre o texto e, para cada trecho suspeito, devolve o tipo, a posição e uma pontuação de confiança de 0 a 1.
2. **Validar.** Um padrão de CPF (11 dígitos) também casa com muita coisa que não é CPF, como um número de protocolo. O checksum resolve: os dois últimos dígitos do CPF são calculados a partir dos nove primeiros, então número que não bate é descartado.
3. **Decidir.** Você escolhe quais tipos mascarar e qual pontuação mínima aceitar.
4. **Anonimizar.** O anonymizer troca cada trecho por um rótulo.

O resultado, no teste (veja a seção "Na prática"): CPF, e-mail, nome e telefone foram achados e trocados; o "cartão final 4242" ficou intacto, porque ninguém pediu para procurar cartão e quatro dígitos soltos não formam um número de cartão. Esse é um aprendizado importante: <mark>**detector só acha o que você mandou procurar**</mark>.

| Técnica | Bom para | Falha em |
|---|---|---|
| Regex + checksum | CPF, CNPJ, cartão, e-mail, telefone (formato fixo) | texto livre, formatos incomuns |
| NER (modelo) | nomes de pessoas, locais, organizações | nomes raros, idioma sem modelo bom |
| Lista/dicionário | termos internos (nome de cliente, código de projeto) | variações e erros de digitação |

A lista de entidades prontas do Presidio não tem nenhuma entidade específica do Brasil: nem CPF, nem CNPJ [4]. Por isso criamos um detector de CPF próprio no exemplo. Entre as entidades globais há nome de pessoa, e-mail, telefone e cartão de crédito.

### Reversível ou irreversível

Se o modelo precisa saber que existe um e-mail, mas não qual, use *pseudonimização*: troque por um código (`<EMAIL_ADDRESS_1>`) e guarde a tabela de correspondência em local protegido, restaurando só na resposta final ao próprio usuário. Se não precisa nem disso, faça a redação irreversível. Lembre da LGPD: com a tabela guardada, o dado continua sendo pessoal (art. 12).

## Na prática

### Sem código

Abra o chat do Claude e escreva uma mensagem de suporte fictícia, com dados inventados (nunca use os seus): "Oi, sou João Exemplo, CPF 000.000.000-00, e-mail joao@exemplo.com, meu pedido 123 atrasou". Peça: "Reescreva esta mensagem trocando todo dado pessoal por um rótulo entre colchetes, como [NOME]". Observe o que o modelo achou e o que deixou passar. Repita com um texto mais difícil (um endereço no meio da frase, um apelido, um número de telefone escrito por extenso) e veja onde ele falha. <mark>A lição: detectar dado pessoal nunca é perfeito, e é por isso que se mede.</mark> Depois, no papel, desenhe o caminho de uma mensagem do seu produto (ou de um app que você usa): onde ela é gravada ou enviada? Cada ponto do desenho é um lugar onde o dado pode vazar.

### Com código

#### 1. Detectar e mascarar em português com o Presidio

O código abaixo usa presidio-analyzer e presidio-anonymizer 2.2.366 e spaCy com o modelo `pt_core_news_sm`, num ambiente virtual com Python 3.14, e roda sem chave de API. Ele cria um detector de CPF com checksum, configura o motor de linguagem em português e troca os achados por `<PII>`. Você vai ver o texto sem os dados.

```python
# pip install presidio-analyzer presidio-anonymizer
# python -m spacy download pt_core_news_sm
import re
from presidio_analyzer import AnalyzerEngine, Pattern, PatternRecognizer
from presidio_analyzer.nlp_engine import NlpEngineProvider
from presidio_anonymizer import AnonymizerEngine
from presidio_anonymizer.entities import OperatorConfig

def cpf_valido(cpf: str) -> bool:
    d = re.sub(r"\D", "", cpf)                    # só os dígitos
    if len(d) != 11 or d == d[0] * 11:            # 111.111.111-11 etc. não valem
        return False
    for i in (9, 10):                             # confere o 1º e o 2º dígito verificador
        soma = sum(int(d[j]) * (i + 1 - j) for j in range(i))
        if (soma * 10 % 11) % 10 != int(d[i]):
            return False
    return True

class CpfRecognizer(PatternRecognizer):
    def __init__(self):
        super().__init__(
            supported_entity="CPF", supported_language="pt",
            patterns=[Pattern("cpf", r"\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b", 0.3)],
        )
    def validate_result(self, pattern_text):
        # True sobe a confiança a 1.0; False descarta o achado
        return True if cpf_valido(pattern_text) else False

# motor de linguagem em português (acha nomes de pessoas)
nlp = NlpEngineProvider(nlp_configuration={
    "nlp_engine_name": "spacy",
    "models": [{"lang_code": "pt", "model_name": "pt_core_news_sm"}],
}).create_engine()
analyzer = AnalyzerEngine(nlp_engine=nlp, supported_languages=["pt"])
analyzer.registry.add_recognizer(CpfRecognizer())
anon = AnonymizerEngine()

ENTIDADES = ["CPF", "EMAIL_ADDRESS", "PERSON", "PHONE_NUMBER"]

def achar(texto):
    return analyzer.analyze(text=texto, language="pt", entities=ENTIDADES)

def mascarar(texto: str) -> str:
    return anon.anonymize(
        text=texto, analyzer_results=achar(texto),
        operators={"DEFAULT": OperatorConfig("replace", {"new_value": "<PII>"})},
    ).text
```

Saída real, para a mensagem do usuário do nosso exemplo:

```
ENTRADA : Oi, sou Maria Souza, CPF 529.982.247-25, tel (11) 91234-5678, e-mail maria@exemplo.com.br. Meu cartão final 4242 não passa.
  achado: CPF '529.982.247-25' 1.0
  achado: EMAIL_ADDRESS 'maria@exemplo.com.br' 1.0
  achado: PERSON 'Maria Souza' 0.85
  achado: PHONE_NUMBER '(11) 91234-5678' 0.4
MASCARADO: Oi, sou <PII>, CPF <PII>, tel <PII>, e-mail <PII>. Meu cartão final 4242 não passa.
```

Três observações do teste:

- O telefone brasileiro foi achado com confiança baixa (0,4). Se você exigir confiança mínima de 0,5, ele passa em branco. Calibre o limiar com exemplos seus.
- Um CPF válido também pode ser sinalizado como telefone: o rótulo do tipo pode sair errado (detalhe em "Para ir além").
- O número de protocolo `111.111.111-11`, que tem o formato de CPF mas não passa no checksum, **não** foi mascarado. É o efeito desejado do validador, e também um lembrete: <mark>um CPF digitado com um dígito errado deixa de ser detectado</mark>.

#### 2. Pseudonimizar e restaurar

Se o modelo precisa distinguir "quem é quem" sem ver os dados, troque por códigos e guarde a correspondência. O código abaixo usa o `achar()` anterior:

```python
def pseudonimizar(t):
    tabela, cont = {}, {}
    achados = sorted(achar(t), key=lambda r: r.start, reverse=True)  # de trás para frente
    for r in achados:
        original = t[r.start:r.end]
        if original not in tabela.values():
            cont[r.entity_type] = cont.get(r.entity_type, 0) + 1
            tabela[f"<{r.entity_type}_{cont[r.entity_type]}>"] = original
    inverso = {v: k for k, v in tabela.items()}
    for r in achados:
        t = t[:r.start] + inverso[t[r.start:r.end]] + t[r.end:]
    return t, tabela
```

Saída real para "Maria Souza (CPF 529.982.247-25) pediu reembolso. Escreva para maria@exemplo.com.br":

```
<PERSON_1> (CPF <CPF_1>) pediu reembolso. Escreva para <EMAIL_ADDRESS_1>
{'<EMAIL_ADDRESS_1>': 'maria@exemplo.com.br', '<CPF_1>': '529.982.247-25', '<PERSON_1>': 'Maria Souza'}
```

O modelo recebe o texto com os códigos. A tabela (segundo dicionário) fica fora do prompt, num armazenamento protegido e **separado** dos dados mascarados. Se a resposta do modelo repetir `<EMAIL_ADDRESS_1>`, você troca de volta só na tela do próprio usuário.

#### 3. Proteja também o índice do RAG

Mascarar a mensagem não resolve o documento já indexado. Passe o mesmo `mascarar()` nos trechos antes de gerar embeddings (veja [Chunking](../02-rag/01-chunking.md) e [Vector database](../02-rag/02-vector-database.md)) e guarde, junto de cada trecho, quem pode vê-lo, para filtrar na busca. Na etapa de logs, mascare antes de enviar ao serviço de observabilidade.

## Decisões e trade-offs

- **Mascarar tudo vs. só o necessário:** <mark>mascarar demais tira contexto e piora a resposta</mark> ("o cliente <PII> pediu reembolso de <PII>"). Mascare o que o modelo não precisa e mantenha o resto com pseudonimização.
- **Recall vs. precisão:** em PII, <mark>deixar um dado passar (falso negativo) costuma custar mais que mascarar demais (falso positivo)</mark>. Ajuste o limiar do detector com isso em mente e meça com exemplos rotulados. O telefone com confiança 0,4 do nosso teste mostra por quê.
- **Detector local vs. serviço de terceiros:** rodar local evita mandar o dado a mais um fornecedor só para detectá-lo. O Presidio roda na sua máquina.
- **Provedor do modelo:** leia os termos de retenção e uso de dados e considere contratos de não retenção. Isso complementa, não substitui, o mascaramento. E lembre da transferência internacional (art. 33).
- **Dados sensíveis (saúde, biometria):** exigem cuidado redobrado (art. 11); avalie se precisam mesmo passar por um modelo.
- **Direito de eliminação:** se o dado está em logs, índices e caches, apagar vira trabalho em vários lugares (art. 18). Mascarar na origem simplifica.
- **Controle de acesso no RAG:** a OWASP recomenda menor privilégio e limitar o acesso do modelo a fontes de dados; filtre por permissão do usuário na própria busca.

## Erros comuns

- Usar só regex e perder nomes e endereços em texto livre.
- Testar com dados falsos em inglês e lançar para usuários brasileiros (CPF, CEP, formatos de telefone): o Presidio não traz entidades do Brasil [4].
- Guardar a tabela de pseudonimização no mesmo lugar dos dados mascarados.
- Colocar dados pessoais em exemplos de prompt, conjuntos de teste ou relatos de bug.
- Esquecer de listar na busca o que você quer achar (cartão, CEP, RG): o detector só procura o que foi pedido.

## Resumo para fixar

- PII se espalha por prompts, logs, caches e índices; mapeie o caminho antes de escolher ferramenta.
- Detecte e mascare em quatro pontos: entrada, documentos antes de indexar, saída e logs.
- O Presidio não traz CPF nem outras entidades brasileiras: crie detectores próprios, com checksum para reduzir falsos positivos.
- Nenhum detector acha tudo; calibre limiar e meça com exemplos rotulados, priorizando não deixar dado passar.
- Pseudonimização guarda uma tabela de volta (e o dado segue sendo pessoal); redação irreversível é mais segura quando o modelo não precisa do dado.
- A LGPD pede finalidade, necessidade e segurança, dá direitos aos titulares (como eliminação) e prevê sanções; decisões legais são do jurídico.

## Para ir além

- **Mais artigos da LGPD:** art. 37 (controlador e operador mantêm registro das operações de tratamento), art. 46 (as medidas de segurança valem da concepção do produto até a execução), art. 48 (comunicar à autoridade nacional e ao titular incidentes que causem risco ou dano relevante) e art. 41 (o encarregado) [2].
- **Entidades do Presidio:** a lista traz documentos de vários países (EUA, Reino Unido, Espanha, Índia, entre outros). Entre as globais estão PERSON, EMAIL_ADDRESS, PHONE_NUMBER e CREDIT_CARD (esta com padrão e checksum) [4].
- **Falso positivo entre tipos:** com o CPF `123.456.789-09` (que passa no checksum), o Presidio também sinalizou o mesmo trecho como PHONE_NUMBER, com confiança 0,4. Aqui não fez mal, porque o trecho foi mascarado de qualquer forma, mas num sistema que troca cada tipo por um rótulo diferente, o rótulo sai errado.
- **Checksum e dígito errado:** o número de protocolo `111.111.111-11`, com formato de CPF mas sem checksum válido, não é mascarado. O mesmo vale para um CPF digitado com um dígito errado.
- **Cenários de vazamento da OWASP (LLM02):** um usuário que recebe dados pessoais de outro por falta de sanitização, um atacante que burla filtros de entrada para extrair dados e dados sensíveis incluídos por descuido em treinamento [1].

## Como estudar

1. Leia a página inicial do Presidio e a lista de entidades suportadas [3][4].
2. Leia os artigos 5º, 6º, 7º, 11, 12, 18, 33 e 46 da LGPD e a parte de mitigação do LLM02 da OWASP [1][2].
3. Rode o código da seção "Na prática" e troque os textos por mensagens suas, já anonimizadas por você.
4. Exercício: pegue 20 mensagens de usuário (fictícias ou já anonimizadas), marque à mão onde há dado pessoal, rode `mascarar()` e conte quantos dados passaram sem máscara e quanto texto útil foi apagado sem necessidade. Resultado esperado: alguns telefones, endereços e nomes raros escapam; isso mostra por que você mede.
5. Desenhe o caminho dos dados do seu projeto: cada lugar onde o texto do usuário é gravado ou enviado.

## Vídeos para estudar

- **"Presidio in Action: Detect & Anonymize Sensitive Data in Text, Images & Tables"**, canal MLWorks, cerca de 10 minutos, em inglês. Mostra o Presidio detectando e anonimizando dados em texto, imagens e tabelas. Para ver a ferramenta funcionando. https://www.youtube.com/watch?v=_dAzcCk-3U4
- **"LGPD e Inteligência Artificial: como posso evitar problemas?"**, canal T-Cast, menos de 1 minuto, em português. Vídeo curto que trata de LGPD e IA. Para um primeiro contato com o tema em português. https://www.youtube.com/watch?v=1wCpTLyK7YY
- **"Inteligência Artificial, Privacidade e Proteção de Dados Pessoais"**, canal Oscar Valente Cardoso, cerca de 1,5 minuto, em português. Vídeo curto sobre IA, privacidade e proteção de dados pessoais. Complemento em português. https://www.youtube.com/watch?v=-laNwan4XJ4

## Conecta com

- [Prompt injection](01-prompt-injection.md)
- [Guardrails](03-guardrails.md)
- [Chunking](../02-rag/01-chunking.md)
- [Vector database](../02-rag/02-vector-database.md)
- [Observabilidade](../07-producao/01-observabilidade.md)

## Fontes

1. OWASP GenAI. "LLM02:2025 Sensitive Information Disclosure". https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/
2. Brasil. Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais, LGPD), Planalto. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
3. Microsoft Presidio (documentação). https://presidio.dataprivacystack.org/ (o link do roadmap, https://microsoft.github.io/presidio/, redireciona para este endereço) (roadmap)
4. Microsoft Presidio. "Supported entities". https://presidio.dataprivacystack.org/supported_entities/
