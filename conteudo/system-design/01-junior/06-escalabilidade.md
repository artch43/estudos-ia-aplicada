---
titulo: "Escalabilidade vertical e horizontal"
etapa: 01 · Júnior
ordem: 6
resumo: "Escalar é aguentar mais carga: ou com uma máquina maior (vertical) ou com mais máquinas (horizontal), que exige servidores sem estado para funcionar."
tempo_leitura: "12 min"
atualizado_em: 2026-11-29
---

## Em um parágrafo

Escalabilidade é a capacidade de um sistema continuar bom quando a carga cresce. Pense numa padaria. Quando a fila aumenta, você pode contratar um padeiro mais rápido e comprar um forno maior (escalar na vertical, "para cima"), ou abrir mais balcões com mais atendentes iguais (escalar na horizontal, "para os lados"). O forno maior é simples, mas tem um limite: não existe forno infinito, e se ele quebra a padaria para. Mais balcões escalam muito mais e aguentam a falha de um, mas só funcionam se qualquer atendente conseguir atender qualquer cliente, sem depender de um caderninho pessoal. Esse "caderninho pessoal" é o que chamamos de estado.

## Por que isso importa

Uma loja online começa com 10 mil pedidos por dia e um único servidor. Tudo certo. Na Black Friday, o tráfego vai a 10 vezes isso, e em uma hora o servidor está com a CPU a 100%, as páginas demoram 8 segundos e os clientes desistem.

Escalar é a resposta a esse problema. Mas há duas armadilhas. A primeira é escalar cedo demais, montando uma arquitetura enorme para um site com 50 usuários. A segunda é descobrir tarde que o sistema foi escrito de um jeito que não dá para escalar, por exemplo, guardando dados de login na memória de um servidor só. Entender os dois caminhos e a condição para o segundo funcionar evita as duas.

Um ponto de vocabulário: escalabilidade não é "ser rápido". Um sistema pode ser rápido com 10 usuários e desabar com 10 mil. Escalável é o que mantém o desempenho aceitável ao crescer, e que cresce com custo razoável.

## Como funciona

### Escala vertical (scale up)

Escalar na vertical é trocar o servidor por um mais potente: mais CPU, mais memória, disco mais rápido. A máquina de 4 núcleos e 16 GB vira uma de 32 núcleos e 256 GB.

Vantagens: não muda nada no código, e é fácil de operar (ainda é uma máquina só). Para bancos de dados relacionais, costuma ser o primeiro passo, porque dividir um banco é difícil [4].

Desvantagens: tem teto (o maior servidor disponível), o preço sobe mais rápido que a capacidade (a máquina duas vezes maior costuma custar mais de duas vezes), e há um **ponto único de falha**: se aquela máquina cai, tudo cai. Além disso, muitas vezes é preciso reiniciar para trocar de tamanho, o que causa uma parada.

### Escala horizontal (scale out)

Escalar na horizontal é adicionar mais máquinas iguais e dividir o trabalho entre elas. Em vez de um servidor de 32 núcleos, você roda oito de 4 núcleos, atrás de um **load balancer** (balanceador de carga), peça que distribui os pedidos (veja [Load balancer](07-load-balancer.md)). Serviços como o Elastic Load Balancing, da AWS, fazem esse papel na nuvem [5].

Vantagens: o teto é muito mais alto (basta adicionar nós), a falha de uma máquina é tolerada (as outras seguem), e dá para crescer e diminuir conforme a demanda, o que combina com a nuvem. O Azure Architecture Center descreve o escalonamento automático exatamente assim: adicionar e remover instâncias conforme a carga [1].

Desvantagens: o sistema fica distribuído, e isso traz problemas novos. Os servidores precisam concordar sobre dados, as chamadas passam pela rede, e depurar é mais difícil. Mas o maior obstáculo é o estado.

<!-- diagrama: escala-vertical-horizontal — Dois painéis lado a lado. Esquerda, "Vertical": um servidor pequeno (4 núcleos, 16 GB) vira um servidor grande (32 núcleos, 256 GB), com uma caixa "teto" e um X sobre "ponto único de falha". Direita, "Horizontal": um load balancer à esquerda distribuindo setas para 8 servidores pequenos iguais, um deles riscado em vermelho-apagado com a nota "caiu, os outros seguem". Destaque dourado na seta que sai do load balancer e no rótulo "stateless". Legenda: 10 mil pedidos/dia vira 100 mil na Black Friday. -->

### O que é estado, e por que ele atrapalha

**Estado** é qualquer informação que o servidor lembra entre um pedido e outro. O exemplo clássico é a **sessão** de login: depois que você entra, o servidor guarda "este usuário está logado" e usa isso nos pedidos seguintes.

Se essa informação mora na memória do servidor A, e o load balancer manda seu próximo pedido ao servidor B, o B não sabe quem você é e pede login de novo. Ou seu carrinho de compras some. É o que acontece no caderninho pessoal da padaria.

Veja numa simulação simples: 1000 usuários fazem login em um servidor sorteado, e o pedido seguinte cai em outro servidor sorteado, entre 3.

```python
# Servidor COM estado (sessão na memória) x SEM estado (sessão num repositório compartilhado)
import random
random.seed(1)

class ServidorComEstado:
    def __init__(self, nome): self.nome, self.sessoes = nome, {}
    def login(self, user): self.sessoes[user] = True
    def perfil(self, user): return "ok" if user in self.sessoes else "401 (faça login de novo)"

class ServidorSemEstado:
    def __init__(self, nome, repositorio): self.nome, self.repo = nome, repositorio
    def login(self, user): self.repo[user] = True
    def perfil(self, user): return "ok" if user in self.repo else "401 (faça login de novo)"

def teste(servidores, titulo):
    erros = 0
    for i in range(1000):
        user = f"u{i}"
        random.choice(servidores).login(user)                   # login cai num servidor
        if random.choice(servidores).perfil(user) != "ok":      # próximo pedido cai em outro (sorteio)
            erros += 1
    print(f"{titulo}: {erros} de 1000 usuários foram deslogados sem querer")

teste([ServidorComEstado(f"s{i}") for i in range(3)], "3 servidores com estado ")
repo = {}   # no mundo real: Redis ou banco
teste([ServidorSemEstado(f"s{i}", repo) for i in range(3)], "3 servidores sem estado")
```

Saída:

```
3 servidores com estado : 668 de 1000 usuários foram deslogados sem querer
3 servidores sem estado: 0 de 1000 usuários foram deslogados sem querer
```

Com 3 servidores, a chance de o próximo pedido cair no mesmo servidor é de 1 em 3, então cerca de 2 em 3 (66,7%) são deslogados. O resultado, 668, confirma. Com 10 servidores seria 90%.

### A solução: servidores stateless

Um servidor **stateless** (sem estado) não guarda nada entre pedidos que não possa ser reconstruído. Tudo o que precisa lembrar vem no próprio pedido (um token) ou mora num lugar compartilhado que todos os servidores acessam. Com isso, qualquer servidor atende qualquer pedido, e você pode adicionar, remover ou reiniciar máquinas à vontade.

A metodologia Twelve-Factor App, usada para apps em nuvem, formula a regra assim: processos são stateless e não compartilham nada; dados que precisam persistir vão para um serviço de apoio, como banco ou Redis. Ela chama "sessões grudentas" (sticky sessions) de violação, algo que não se deve usar nem depender [2].

Onde fica o estado então? Em lugares pensados para isso:

1. **Repositório de sessões compartilhado:** Redis ou Memcached, que todos os servidores acessam (como o `repo` do código acima).
2. **Token assinado no cliente:** o próprio navegador guarda um token (como o JWT) com os dados do usuário, assinado para ser verificado por qualquer servidor. O tópico de segurança da etapa Sênior detalha as trocas.
3. **Banco de dados:** carrinho, pedidos e perfil vivem no banco, não na memória do servidor.
4. **Armazenamento de objetos:** uploads de usuários vão para um serviço como o S3, e não para o disco local do servidor.

Em resumo: as máquinas viram "descartáveis", e o estado vai para quem foi feito para guardá-lo.

### Mas e o banco de dados? Prévia de réplicas de leitura

Escalar servidores de aplicação é a parte fácil, porque eles são stateless. O banco é difícil, porque ele **é** o estado.

O primeiro passo comum é a **réplica de leitura**: cópias do banco que recebem os dados do banco principal e atendem só consultas. Como muitos sistemas leem muito mais do que escrevem (uma loja tem 100 visitas para cada compra, por exemplo), mandar as leituras para réplicas tira peso do principal. O preço é que a cópia pode estar alguns instantes atrasada. Esse tema, com seus problemas, é o assunto de [Replicação](../02-pleno/01-replicacao.md); para dividir também as escritas, existe o [Particionamento](../02-pleno/02-particionamento.md).

Antes disso, vale usar [cache](05-cache.md), que é mais barato que uma réplica.

### Um roteiro típico de crescimento

O System Design Primer descreve a evolução comum de um sistema, e ela é uma boa ordem de pensamento [3]:

1. **Um servidor** com tudo (site e banco). Funciona para começar.
2. **Separar** servidor de aplicação e banco de dados em máquinas diferentes.
3. **Escalar na vertical** o que for gargalo, o caminho mais barato em esforço.
4. **Vários servidores de aplicação stateless** atrás de um load balancer.
5. **Cache** na frente do banco e **CDN** para arquivos estáticos.
6. **Réplicas de leitura** para o banco.
7. **Particionamento (sharding)** quando as escritas não cabem em uma máquina.

Não pule etapas sem necessidade. Cada degrau adiciona complexidade, e a pergunta certa em cada um é: "qual é o gargalo hoje?".

### Como saber o que escalar

Gargalo (bottleneck) é a parte que limita todo o resto, como o gargalo de uma garrafa. Sem medir, você escala a coisa errada. Observe CPU, memória, conexões de banco, tempo de resposta e fila de pedidos. Se a CPU dos servidores de aplicação está a 90% e o banco a 20%, adicionar réplicas de leitura não ajuda; adicionar servidores de aplicação, sim.

## Na prática

### Sem código

Faça um experimento de papel com a padaria. Desenhe 1 balcão que atende um cliente a cada 2 minutos. Chegam 30 clientes por hora (um a cada 2 minutos), e a fila fica estável. Agora a demanda sobe para 60 por hora.

1. Opção vertical: um atendente 2 vezes mais rápido (1 minuto por cliente). Quanto ele dá conta? 60 por hora. E se a demanda for 120? Falta.
2. Opção horizontal: dois balcões de 2 minutos cada. 60 por hora. Para 120, quatro balcões.

Observe: o vertical depende de existir um atendente "duas vezes mais rápido" (e de quanto custa). O horizontal sempre tem a opção seguinte: mais um balcão. Agora acrescente a regra "cada cliente só pode ser atendido pelo atendente que anotou o pedido dele". Os balcões extras deixam de ajudar, porque os clientes ficam presos. É o problema do estado.

Para ver o conceito num app real, abra um serviço que você usa, faça login, abra a aba Application (Aplicativo) do DevTools do navegador (F12) e olhe Cookies. Você vai ver um identificador de sessão ou um token. Ele é o que permite qualquer servidor reconhecer você.

### Com código

O código acima já mostra o impacto do estado. Mais uma conta de bolso: o ganho de vários servidores. Suponha que um servidor aguente 200 pedidos por segundo e você precise de 1100. Quantos precisa, deixando 30% de folga (para falhas e picos)?

```python
import math
carga = 1100          # pedidos por segundo esperados
por_servidor = 200    # o que um servidor aguenta
folga = 0.30          # deixa 30% de margem
n = math.ceil(carga / (por_servidor * (1 - folga)))
print(f"Servidores necessários: {n}")   # 1100 / 140 = 7,86 -> 8
```

Saída: `Servidores necessários: 8`. A folga importa: com 6 servidores (6 x 200 = 1200), o sistema "cabe" no papel, mas qualquer falha ou pico o derruba.

## Decisões e trade-offs

| | Vertical | Horizontal |
| --- | --- | --- |
| Esforço de mudança | Baixo, só trocar a máquina | Alto, exige stateless e balanceamento |
| Teto | Limitado pela maior máquina | Muito alto |
| Falha | Ponto único de falha | Tolera a queda de nós |
| Custo | Cresce mais que a capacidade | Mais linear, com mais peças |
| Bom para | Bancos, começar rápido | Camada de aplicação, tráfego variável |

- **Comece simples.** Muitos sistemas rodam anos em uma máquina bem dimensionada. Escalar na vertical primeiro é uma decisão legítima.
- **Mas projete stateless desde o início**, porque é barato fazer no começo e caro consertar depois.
- **Escala automática** (autoscaling) ajusta o número de servidores à carga, e economiza em horários vazios. Exige subida rápida de novas instâncias e métricas confiáveis [1].
- **O que se espera de cada nível:** júnior explica a diferença e por que stateless importa; pleno identifica gargalos e escolhe o próximo degrau; sênior sabe quando não escalar e planeja a capacidade com margem.

## Erros comuns

- Guardar sessão, carrinho ou uploads na memória ou no disco do servidor.
- Resolver com sticky sessions, que prendem o usuário a um servidor e desequilibram a carga (veja o próximo tópico).
- Escalar a camada de aplicação quando o gargalo é o banco, que então desaba com mais conexões.
- Dimensionar para a média em vez do pico, sem folga.
- Esquecer que tarefas agendadas rodam em todos os servidores: com 8 servidores, o relatório das 3h da manhã roda 8 vezes.

## Resumo para fixar

- Vertical é uma máquina maior; horizontal são mais máquinas. O vertical é simples e tem teto; o horizontal escala mais e tolera falhas.
- Para escalar na horizontal, os servidores de aplicação precisam ser stateless.
- O estado vai para Redis, banco ou armazenamento de objetos, e não para a memória do servidor.
- O banco é a parte difícil; réplicas de leitura são o primeiro passo.
- Meça o gargalo antes de escalar, e deixe folga para falhas e picos.

## Para ir além

- **Lei de Amdahl.** O ganho de adicionar máquinas é limitado pela parte do trabalho que não pode ser paralelizada; se 10% do trabalho é sequencial, o limite é 10 vezes de aceleração, não importa quantas máquinas.
- **Escala em XYZ.** O "cubo de escala" do livro The Art of Scalability separa escalar clonando instâncias (X), dividindo por função (Y) e dividindo por dados (Z).
- **Capacidade sob falha (N+1).** Dimensione para que, com um servidor a menos, o resto ainda aguente.
- **Estado em sistemas de IA.** O histórico de uma conversa com um modelo é estado; apps de IA em produção costumam guardá-lo fora do servidor.

## Como estudar

1. Leia a seção sobre escalabilidade do System Design Primer [3] e o fator VI do Twelve-Factor [2].
2. Dê uma olhada na documentação do Azure sobre escala automática, para ver o que é métrica e regra de escala [1].
3. Exercício: pegue um app que você já escreveu e liste todo lugar onde ele guarda algo na memória ou no disco local. Para cada um, decida: precisa sobreviver a um reinício? Precisa ser visto por outro servidor? Resultado esperado: uma lista do que moveria para Redis, banco ou armazenamento de objetos.

## Vídeos para estudar

- **"Vertical Vs Horizontal Scaling: Key Differences You Should Know"**, canal ByteByteGo, cerca de 5 minutos, em inglês. Compara os dois tipos de escala em poucos minutos, com desenhos. https://www.youtube.com/watch?v=dvRFHG2-uYs
- **"System Design: Escalando uma Arquitetura do Zero a Um Milhão de Usuários | Arquitetura de Software"**, canal Renato Augusto, cerca de 39 minutos, em português. Percorre a evolução de uma arquitetura em etapas. https://www.youtube.com/watch?v=9g7twJrXqoY
- **"[Arquitetura] Escalabilidade Vertical vs. Horizontal"**, canal Cristiano Cunha, cerca de 9 minutos, em português. Introdução curta aos dois tipos de escala. https://www.youtube.com/watch?v=ODcQC0_RyH0

## Conecta com

- [O que é system design](01-o-que-e-system-design.md): estimativas de capacidade que dizem quantos servidores você precisa.
- [Bancos de dados](04-bancos-de-dados.md): a parte difícil de escalar.
- [Cache](05-cache.md): a forma mais barata de aguentar mais leituras.
- [Load balancer](07-load-balancer.md): quem distribui o tráfego entre os servidores.
- [Replicação](../02-pleno/01-replicacao.md): como as réplicas de leitura funcionam por dentro.
- [Particionamento](../02-pleno/02-particionamento.md): como dividir um banco em partes.
- [Filas e picos em apps de IA](../../07-producao/04-filas-e-picos.md): outra forma de absorver picos de carga.

## Fontes

1. "Autoscaling", Azure Architecture Center, Microsoft. https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling
2. "VI. Processes", The Twelve-Factor App, Adam Wiggins. https://12factor.net/processes
3. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
4. Designing Data-Intensive Applications, Martin Kleppmann (capítulo 1, escalabilidade). https://dataintensive.net/
5. "How Elastic Load Balancing works", documentação da AWS. https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html
