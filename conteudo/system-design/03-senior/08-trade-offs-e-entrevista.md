---
titulo: "Trade-offs, documentos de design e entrevista"
etapa: 03 · Sênior
ordem: 8
resumo: "Sênior não é quem conhece mais tecnologias, é quem enxerga o que cada escolha custa, registra por que decidiu e conduz a conversa de design do requisito ao gargalo."
tempo_leitura: "12 min"
atualizado_em: 2026-11-29
video: videos/system-design/03-senior/trade-offs-e-entrevista.mp4
---

## Em um parágrafo

Escolher a arquitetura de um sistema é como escolher um carro para uma família: <mark>não existe "o melhor carro", existe o melhor para quem vai usar, em qual estrada, com que orçamento</mark>. Um esportivo é rápido e não leva a mala; uma van leva todo mundo e é ruim de estacionar. Todo design de sistema é assim: você ganha uma coisa e paga com outra. Este tópico fecha a trilha mostrando como pensar em trade-offs (trocas), como registrar decisões em documentos, e como conduzir uma entrevista de system design, que é essa mesma habilidade sob a pressão de 45 minutos.

## Por que isso importa

Você já viu dezenas de escolhas nesta trilha: cache aumenta velocidade e traz dado velho; replicação aumenta disponibilidade e traz atraso; microsserviços permitem times independentes e trazem complexidade de rede. Nenhuma dessas ferramentas é boa ou ruim sozinha. O que separa um sênior de um júnior é que <mark>o sênior, diante de "vamos usar Kafka", pergunta "para quê, e o que a gente perde com isso?"</mark>.

Em empresas reais, decisões duram anos. Quem entra no time depois não sabe por que o banco foi dividido em três, e refaz a discussão ou, pior, desfaz algo que tinha motivo. Por isso engenharia madura escreve as decisões. E, na entrevista, <mark>quem avalia procura exatamente esse raciocínio: não a resposta "certa", mas como você chega a ela</mark>.

## Como funciona

### Pensar em trade-offs

Um trade-off é uma troca explícita: "ganho A, pago com B". Uma boa frase tem a forma "escolho X porque o requisito Y pesa mais que Z". Compare:

- Fraco: "Vou usar NoSQL porque escala."
- Forte: "Vou usar um banco chave-valor porque o acesso é sempre por ID de usuário e esperamos 20 mil escritas por segundo. Abro mão de consultas flexíveis e de transações entre usuários, e aceito isso porque o relatório pode vir de uma cópia analítica."

Observe o ingrediente de cada frase forte: o **requisito** que motiva (número!), o **custo** aceito e a **mitigação**. Seguem as trocas clássicas, todas já trabalhadas em tópicos anteriores:

| Dimensão A | Dimensão B | Onde aparece |
| --- | --- | --- |
| Consistência | Disponibilidade e latência | [CAP e consistência](../02-pleno/03-cap-e-consistencia.md) |
| Latência | Custo | cache, réplicas, [multi-região](05-multi-regiao-e-dr.md) |
| Simplicidade | Escala | monólito versus [microsserviços](../02-pleno/07-monolito-e-microsservicos.md) |
| Leitura rápida | Escrita rápida | índices, [CQRS](03-event-sourcing-e-cqrs.md) |
| Exatidão | Atraso | [batch e stream](06-batch-e-stream.md) |
| Segurança | Usabilidade | [segurança](07-seguranca-e-autenticacao.md) |
| Acoplamento síncrono | Complexidade assíncrona | [filas e eventos](../02-pleno/04-filas-e-eventos.md) |

Uma técnica útil é a **matriz de decisão ponderada**: liste os critérios, dê um peso a cada um (conforme o requisito) e uma nota a cada opção. A conta não decide por você, mas força a explicitar o que importa, e permite uma **análise de sensibilidade**: "e se o peso de escrita dobrar, a escolha muda?". Veja no código abaixo.

Outra regra que o sênior carrega: <mark>**a opção sem trade-off é suspeita**</mark>. Se uma tecnologia parece só ter vantagens, você ainda não achou o custo. Pergunte onde ela quebra, quem a opera e o que acontece na falha.

E uma última: **comece simples**. <mark>O design mais simples que cumpre os requisitos de hoje, com um caminho claro para evoluir, vence o mais "escalável" que ninguém consegue operar.</mark> Um banco relacional único serve a muito mais tráfego do que se costuma imaginar.

### ADRs: registrando decisões

Um **ADR** (Architecture Decision Record, registro de decisão de arquitetura) é um documento curto que captura uma decisão e o raciocínio por trás. A prática foi popularizada por Michael Nygard em 2011, e o site adr.github.io reúne modelos e ferramentas [1]. O formato clássico cabe em uma página:

1. **Título:** "ADR-012: usar Postgres como banco principal de pedidos".
2. **Status:** proposto, aceito, substituído por ADR-0xx.
3. **Contexto:** o problema e as forças em jogo (números, prazos, restrições).
4. **Decisão:** o que foi escolhido, em uma ou duas frases.
5. **Consequências:** o que ganhamos, o que perdemos e o que fica mais difícil.
6. **Alternativas consideradas:** e por que não foram escolhidas.

Os ADRs ficam no repositório, ao lado do código, e numa ordem. O principal valor é que um ADR é **imutável**: se a decisão muda, você escreve outro ADR que substitui o anterior, preservando a história. O Martin Fowler comenta a prática e a ligação com a documentação viva [2].

Um exemplo curto, em texto:

```
ADR-012: Postgres como banco principal de pedidos
Status: aceito
Contexto: 10 mil pedidos/dia hoje, previsão de 100 mil em 12 meses.
  Precisamos de transações entre pedido e estoque.
Decisão: Postgres único, com réplica de leitura para relatórios.
Consequências: + transações fortes, consultas flexíveis.
  - escrita escala só verticalmente; revisitar se passar de 2 mil gravações/s.
Alternativas: DynamoDB (descartado: sem transações multi-tabela simples
  para o fluxo de estoque).
```

### Documentos de design e RFCs

Para mudanças maiores, times escrevem um **design doc** ou **RFC** (Request for Comments, pedido de comentários) antes de codar. É um documento mais longo que um ADR, que circula para o time e vizinhos comentarem. Estruturas comuns:

- **Resumo e motivação:** que problema, para quem, por que agora.
- **Metas e não-metas:** o que este design resolve e o que fica explicitamente de fora. As não-metas evitam discussões infinitas.
- **Design proposto:** diagrama, API, modelo de dados, fluxos, números.
- **Alternativas:** o que foi considerado e por que ficou de lado.
- **Riscos e plano de migração:** como colocar no ar com segurança e como voltar atrás.
- **Questões em aberto:** o que ainda não se sabe.

Escrever força clareza de pensamento, e os comentários pegam erros quando ainda são baratos de corrigir. Um bom design doc é revisado por quem vai operar o sistema, e não só por quem vai construí-lo.

### O framework de entrevista de system design

A entrevista de system design costuma durar 45 a 60 minutos e começa com um pedido vago, como "projete um encurtador de URL" ou "projete um feed de rede social" (você verá os dois nos [estudos de caso](../04-estudos-de-caso/01-encurtador-de-url.md)). Ninguém espera o sistema completo. Espera-se que você conduza uma conversa estruturada. Um roteiro em passos, parecido com o que o System Design Primer e canais de preparação sugerem [3]:

1. **Esclareça os requisitos (5 a 8 min).** Pergunte antes de desenhar. Funcionais: o que o sistema faz? Escopo: o que fica de fora? Não funcionais: quantos usuários? Leitura ou escrita pesada? Latência esperada? Disponibilidade? Consistência? Veja [o que é system design](../01-junior/01-o-que-e-system-design.md).
2. **Estime a escala (3 a 5 min).** Faça a conta de guardanapo: requisições por segundo, armazenamento em um ano, banda. Mostre a conta, não só o resultado. Veja [números de latência](../01-junior/08-numeros-de-latencia.md).
3. **Defina a API e o modelo de dados (5 min).** Os endpoints principais e as entidades. Isso ancora o resto da conversa.
4. **Desenhe o alto nível (10 min).** Cliente, balanceador, serviços, banco, cache, fila, CDN. Comece com o mais simples que funciona e narre o caminho de uma requisição.
5. **Aprofunde (15 a 20 min).** O entrevistador, ou você, escolhe as partes difíceis: o gargalo, a chave quente, a consistência, a falha. Aqui aparecem [particionamento](../02-pleno/02-particionamento.md), [replicação](../02-pleno/01-replicacao.md), [resiliência](04-resiliencia.md).
6. **Fale de evolução e trade-offs (5 min).** O que muda se o tráfego for 10 vezes maior? O que você monitoraria? O que faria com mais tempo? O que você escolheu e o que sacrificou?

![Barra de 45 minutos em seis blocos: 1 Requisitos 7 min, 2 Estimativas 4, 3 API e dados 5, 4 Alto nível 9, 5 Aprofundamento 15 (destacado em dourado) e 6 Evolução e trade-offs 5, cada um com uma frase do que dizer.](./img/roteiro-entrevista-45-min.png)

Alguns hábitos fazem diferença:

- **Pense em voz alta.** O avaliador só pontua o que ouve.
- **Pergunte e declare suposições.** "Vou assumir 10 milhões de usuários ativos por dia; confirma?" Sem isso, você desenha para o problema errado.
- **Não pule direto para a tecnologia.** Diga o requisito, depois a ferramenta.
- **Priorize.** Não dá para cobrir tudo. Diga o que vai aprofundar e por quê.
- **Reconheça o que não sabe.** "Não conheço os detalhes dessa ferramenta; pelo que sei, ela faz X, e eu confirmaria Y." Honestidade vale mais que um chute confiante.
- **Mostre as falhas.** Para cada componente, diga o que acontece quando ele cai.

### O que diferencia júnior, pleno e sênior

Os níveis não são uma lista de tecnologias, e sim de **escopo e julgamento**. Um resumo do que costuma ser esperado, que varia por empresa:

| Nível | Foco | Em uma entrevista, demonstra |
| --- | --- | --- |
| Júnior | Entender as peças | Explica o que é cache, fila, balanceador; desenha o caminho básico com ajuda |
| Pleno | Montar o sistema | Conduz os passos, escolhe componentes com motivo, estima a escala, trata de réplicas, particionamento e filas |
| Sênior | Julgar e prever | Dirige a conversa, expõe trade-offs com números, antecipa falhas e gargalos, sabe quando não usar uma ferramenta, pensa em operação, custo e evolução |

Dois comportamentos típicos do sênior: pensar **em operação** (como se faz deploy, monitora, depura, como é a rotina de plantão) e **em pessoas** (quantas equipes mantêm isso, qual é o custo de coordenação). Arquitetura também é um problema organizacional.

## Na prática

### Sem código

Faça um treino de entrevista com um colega ou sozinho, com cronômetro. Escolha um produto que você usa, como um app de entrega, e cronometre 45 minutos nos seis passos acima, falando em voz alta, de preferência gravando o áudio. Depois, escute a gravação e marque três coisas: quantas vezes você fez uma pergunta antes de desenhar, quantas vezes disse um número, e quantas vezes disse "porque". Quem avalia procura essas três marcas.

Outro exercício, mais curto: pegue uma decisão que sua equipe já tomou (a escolha do banco, do provedor de nuvem) e escreva o ADR dela em meia página, incluindo o que se perdeu. Se ninguém lembra do motivo, você acabou de descobrir por que ADRs existem.

### Com código

Este script monta uma matriz de decisão ponderada para a escolha entre Postgres e DynamoDB num sistema de pedidos e faz uma análise de sensibilidade. Os pesos e notas são ilustrativos, inventados para o exemplo: o que importa é o método, não o resultado. Não precisa de nada externo.

```python
# Matriz de decisão ponderada: Postgres vs DynamoDB (pedidos de uma loja)
# Peso: quanto o critério importa (1 a 5). Nota: quão bem a opção atende (1 a 5).
pesos = {"consistência":5, "escala de escrita":3,
         "flexibilidade de consulta":4, "custo operacional":2}
notas = {
    "Postgres": {"consistência":5, "escala de escrita":2,
                 "flexibilidade de consulta":5, "custo operacional":3},
    "DynamoDB": {"consistência":3, "escala de escrita":5,
                 "flexibilidade de consulta":2, "custo operacional":4},
}
for nome, n in notas.items():
    print(nome, sum(pesos[c] * n[c] for c in pesos))

# Sensibilidade: e se escalar escrita virar o requisito dominante?
pesos["escala de escrita"] = 8
print("com escrita peso 8:",
      {k: sum(pesos[c] * n[c] for c in pesos) for k, n in notas.items()})
```

Saída real:

```
Postgres 57
DynamoDB 46
com escrita peso 8: {'Postgres': 67, 'DynamoDB': 71}
```

Leia assim: com os pesos iniciais, o Postgres vence por 57 a 46, porque consistência e flexibilidade pesam muito. Quando o peso de "escala de escrita" sobe de 3 para 8, a ordem se inverte (71 contra 67). <mark>A lição é que a decisão depende do requisito</mark>, e que o ponto de virada (aqui, entre os pesos 3 e 8) é uma informação valiosa para o ADR: "revisitar se a escrita virar o requisito dominante".

## Decisões e trade-offs

- **Quanto documentar.** ADR para decisões difíceis de reverter ou que serão questionadas; design doc para mudanças grandes. <mark>Registrar tudo vira burocracia, e registrar nada vira amnésia.</mark>
- **Profundidade versus amplitude na entrevista.** Cobrir muitas caixas rasas parece mais completo, mas o sinal de senioridade está no aprofundamento: escolha duas ou três partes e vá fundo.
- **Quando decidir.** Decisões reversíveis (dois sentidos, "portas giratórias") devem ser tomadas rápido; as irreversíveis merecem mais análise. Jeff Bezos chama as primeiras de decisões de "porta de duas vias".
- **Referências e modismos.** <mark>Copiar a arquitetura de uma big tech sem ter a escala dela é um erro caro.</mark> Use os blogs de engenharia como fonte de ideias, não de receitas.
- **Consenso versus velocidade.** RFCs ampliam o debate e atrasam. Defina um prazo de comentários e um responsável pela decisão final.

## Erros comuns

- Desenhar antes de perguntar, e resolver o problema errado.
- Falar o nome de uma tecnologia sem dizer o motivo ou o custo.
- Fazer estimativas sem mostrar a conta, ou com números que ninguém consegue checar.
- Projetar para uma escala que o produto jamais terá.
- Esquecer a falha: componentes que nunca "morrem" no desenho.
- Esquecer operação: sem monitoramento, deploy ou plano de dados.
- ADR escrito depois que todos já esqueceram o contexto, ou que só diz "decidimos X" sem alternativas.
- Tratar a entrevista como prova de memória de arquiteturas conhecidas em vez de conversa de raciocínio.

## Resumo para fixar

- Trade-off é uma troca explícita: requisito com número, custo aceito e mitigação.
- Uma opção sem custo aparente é sinal de que o custo ainda não foi encontrado.
- ADR registra uma decisão, o contexto e as alternativas, e é imutável; design doc e RFC tratam de mudanças maiores.
- Entrevista: esclarecer requisitos, estimar, API e dados, alto nível, aprofundar, evoluir e discutir trade-offs.
- O sênior se destaca pelo julgamento: antecipa falhas, pensa em operação e custo, sabe quando não usar uma ferramenta.

## Para ir além

- **Y-statements.** Um formato compacto de decisão em uma frase: "No contexto de X, diante de Y, decidimos Z, para alcançar W, aceitando Q", sugerido nas práticas do projeto ADR [1].
- **Arquitetura evolutiva e fitness functions.** Testes automáticos que verificam se a arquitetura mantém as propriedades desejadas ao longo do tempo.
- **Modelagem de ameaças e pré-mortem.** Imaginar que o projeto falhou e perguntar por quê, antes de começar, para descobrir riscos.
- **Matrizes de atributos de qualidade.** Métodos como o ATAM (Architecture Tradeoff Analysis Method) estruturam a discussão dos trade-offs com as partes interessadas.
- **Custo como requisito.** Em nuvem, o preço é parte do design: o Well-Architected da AWS inclui um pilar de otimização de custo, ao lado de confiabilidade e segurança.

## Como estudar

1. Leia o resumo de ADRs no site adr.github.io e escolha um modelo [1].
2. Leia o repositório System Design Primer, que traz um roteiro de abordagem e casos [3].
3. Exercício: escolha uma decisão do dia a dia (cache ou não cache num endpoint seu) e escreva um ADR de meia página, com pelo menos duas alternativas e uma consequência negativa. Resultado esperado: um texto que outra pessoa entenda sem perguntar nada.
4. Pratique a estrutura de seis passos nos dois [estudos de caso](../04-estudos-de-caso/02-feed-de-rede-social.md) da trilha, com cronômetro.
5. Leia o capítulo 1 de Designing Data-Intensive Applications, sobre confiabilidade, escalabilidade e manutenibilidade, o vocabulário dos trade-offs [5]. Para ver trade-offs de padrões de nuvem, folheie o catálogo do Azure [4].

## Vídeos para estudar

- **"System Design Interview: A Step-By-Step Guide"**, canal ByteByteGo, cerca de 10 minutos, em inglês. Passa pelos passos de uma entrevista de system design; serve como primeiro mapa do processo. https://www.youtube.com/watch?v=i7twT3x5yv8
- **"How to Answer System Design Interview Questions (Complete Guide)"**, canal Aced (formerly Exponent), cerca de 7 minutos, em inglês. Guia de como estruturar respostas, para quem quer ver outra abordagem do mesmo roteiro. https://www.youtube.com/watch?v=L9TfZdODuFQ
- **"Entrevista de System Design: Evite Esses 3 Erros"**, canal AWS Developers LATAM, cerca de 2 minutos, em português. Dicas curtas sobre erros em entrevistas, em português. https://www.youtube.com/watch?v=xx_k7UcKcUE

## Conecta com

- [O que é System Design](../01-junior/01-o-que-e-system-design.md): requisitos e estimativas, os dois primeiros passos da entrevista.
- [Números de latência](../01-junior/08-numeros-de-latencia.md): a base das estimativas.
- [CAP e consistência](../02-pleno/03-cap-e-consistencia.md): o trade-off mais citado.
- [Resiliência](04-resiliencia.md): perguntas sobre falhas na fase de aprofundamento.
- [Encurtador de URL](../04-estudos-de-caso/01-encurtador-de-url.md): para praticar o roteiro.
- [Feed de rede social](../04-estudos-de-caso/02-feed-de-rede-social.md): caso avançado.
- [Retries e fallbacks em apps de IA](../../07-producao/02-retries-e-fallbacks.md): os mesmos trade-offs de resiliência, aplicados a IA.

## Fontes

1. "Architectural Decision Records (ADRs)", adr.github.io. https://adr.github.io/
2. "Architecture Decision Record", Martin Fowler. https://martinfowler.com/bliki/ArchitectureDecisionRecord.html
3. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
4. "Cloud Design Patterns", Azure Architecture Center, Microsoft (catálogo de padrões e seus trade-offs). https://learn.microsoft.com/en-us/azure/architecture/patterns/
5. Martin Kleppmann, "Designing Data-Intensive Applications", O'Reilly (2017). https://dataintensive.net/
6. "Postmortem Culture", Google SRE Workbook (aprender com as falhas faz parte do raciocínio de trade-offs). https://sre.google/workbook/postmortem-culture/
7. Amazon Builders' Library, Amazon Web Services. https://aws.amazon.com/builders-library/
