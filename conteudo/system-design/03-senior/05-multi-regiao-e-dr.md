---
titulo: "Multi-região e recuperação de desastres"
etapa: 03 · Sênior
ordem: 5
resumo: "Sobreviver à queda de uma região inteira é uma escolha de quanto dado você aceita perder (RPO), quanto tempo aceita ficar fora (RTO) e quanto está disposto a pagar por isso."
tempo_leitura: "12 min"
atualizado_em: 2026-11-29
video: videos/system-design/03-senior/multi-regiao-e-dr.mp4
---

## Em um parágrafo

<mark>Multi-região é ter o seu sistema rodando em mais de um "bairro" do mundo, para que um incêndio num bairro não feche a loja</mark>. Pense numa rede de padarias. Uma padaria só é barata, mas se faltar luz na rua, você vende zero. Com uma segunda padaria em outro bairro, você ainda vende. A questão difícil é o estoque e o caixa: se as duas anotam pedidos ao mesmo tempo, como garantir que os cadernos batam? Recuperação de desastres (DR, de disaster recovery) é o plano para esse dia ruim: o que você guarda, onde, e quão rápido volta a funcionar.

## Por que isso importa

Uma **região** é um grupo de data centers numa área geográfica, como `sa-east-1` (São Paulo) na AWS. Dentro de uma região há várias **zonas de disponibilidade** (AZs), prédios separados com energia e rede próprias. Uma boa arquitetura já sobrevive à queda de uma AZ. Só que regiões inteiras também falham: erro de configuração do provedor, falha de rede, desastre natural. E <mark>o pior desastre costuma ser humano</mark>, como um `DELETE` sem `WHERE` ou um deploy ruim, que se replica para todo lugar.

Imagine uma loja com 10 mil pedidos por dia, em média R$ 120 cada. Uma hora de queda no pico custa uns R$ 50 mil em vendas perdidas, fora a reputação. Multi-região pode custar o dobro da infraestrutura e muito mais em complexidade. <mark>O trabalho do sênior é saber quando esse seguro vale o preço, e que nível de seguro comprar.</mark>

## Como funciona

### As duas métricas que mandam em tudo

Antes de escolher tecnologia, você responde duas perguntas ao negócio.

- **RPO** (Recovery Point Objective): quanto dado você aceita perder, medido em tempo. RPO de 5 minutos significa que, no pior caso, você perde os últimos 5 minutos de escritas.
- **RTO** (Recovery Time Objective): quanto tempo você aceita ficar fora do ar até voltar. RTO de 1 hora significa que o sistema precisa estar de volta em até 1 hora.

Uma analogia: RPO é "até que página do caderno eu consigo recuperar". RTO é "em quanto tempo eu abro a loja de novo". Os dois são escolhas de negócio com preço. RPO e RTO próximos de zero custam muito mais do que RPO e RTO de horas.

Um erro de iniciante é aplicar o mesmo RPO e RTO a tudo. O cadastro de pagamentos pode exigir RPO próximo de zero. O serviço de recomendações pode aceitar um dia de dado perdido. Defina por serviço.

![Linha do tempo: último backup às 14h00, desastre às 14h05 e sistema de volta às 15h05. O trecho de 14h00 a 14h05 é o RPO real, 5 min de dados perdidos; o trecho de 14h05 a 15h05 é o RTO real, 1 h fora do ar.](./img/rpo-rto-linha-do-tempo.png)

### Os quatro degraus de DR

A AWS descreve, em seu material oficial de DR, quatro estratégias em ordem crescente de custo e decrescente de RTO/RPO [1]. Vale conhecer como régua, mesmo que você use outro provedor.

| Estratégia | O que fica pronto na outra região | RTO / RPO típicos | Custo |
| --- | --- | --- | --- |
| Backup e restauração | Só cópias de dados (backups) | Horas | Mais baixo |
| Pilot light ("luz piloto") | Banco replicando, servidores desligados | Dezenas de minutos | Baixo |
| Warm standby ("reserva morna") | Sistema completo, porém pequeno | Minutos | Médio |
| Multi-site active/active | Sistema completo atendendo tráfego | Próximo de zero | Mais alto |

Em **backup e restauração**, você copia dados para outra região e, no desastre, reconstrói tudo. É barato e lento. Em **pilot light**, o banco já replica continuamente e o resto é só imagem pronta, como a chama piloto de um aquecedor: pequena, mas acende o resto rápido. Em **warm standby**, existe uma versão reduzida do sistema, que você escala no desastre. Em **active/active**, as duas regiões atendem usuários o tempo todo.

### Backup não é o mesmo que replicação

Muita gente acha que ter um banco replicado em outra região substitui backup. Não substitui. <mark>Replicação copia tudo, inclusive o erro.</mark> Se alguém apaga uma tabela, o apagamento é replicado em milissegundos. Backup com **point-in-time recovery** (PITR, recuperar até um instante) é o que permite voltar a 14h58, antes do estrago. Replicação protege contra falha de hardware e de região. Backup protege contra erro humano e corrupção.

Duas regras de ouro sobre backup. Primeira: <mark>um backup que ninguém restaurou não é backup, é esperança</mark>. Teste a restauração em calendário fixo. Segunda: guarde cópias isoladas e imutáveis, de forma que um invasor com acesso à conta principal não consiga apagá-las.

### Active-passive: uma região manda

No modelo **active-passive** (ou primário-reserva), uma região recebe todas as escritas e a outra fica de prontidão, recebendo cópia por replicação. Este é o desenho da maioria das empresas, e depende de tudo o que você viu em [replicação](../02-pleno/01-replicacao.md).

Dois pontos de atenção. O primeiro é o **lag** (atraso) de replicação entre regiões. Com latência de dezenas ou centenas de milissegundos entre continentes, a replicação síncrona deixaria cada escrita lenta. Por isso, na maioria dos casos, ela é **assíncrona**: o primário confirma a escrita e só depois envia a cópia. A consequência é direta, e o experimento da seção "Na prática" mostra isso em números: as escritas que ainda estão "no cano" na hora da queda se perdem. Esse é o seu RPO real.

O segundo é o **failover**, a troca de comando para a região reserva. Passo a passo:

1. **Detectar.** Monitores de várias localizações concluem que a região principal falhou. Cuidado com falso positivo: um blip de rede não deve disparar um failover.
2. **Decidir.** Alguém, ou algum sistema, autoriza a troca. Para sistemas com dados críticos, muitas equipes exigem um humano, para evitar trocas por engano.
3. **Promover.** O banco da região reserva vira o novo primário. Antes, verifique o quanto ele está atrasado: é aí que o RPO é medido.
4. **Redirecionar.** O tráfego passa para a nova região, tipicamente alterando o DNS (cujo cache de TTL atrasa a troca, veja [caminho de uma requisição](../01-junior/02-caminho-de-uma-requisicao.md)) ou usando balanceadores globais.
5. **Reconciliar.** Quando a região antiga volta, ela pode ter escritas que nunca chegaram à outra. Elas precisam ser descartadas ou reconciliadas, e a região antiga deve voltar como seguidora, jamais como segundo líder.

Esse último ponto é o perigo do **split brain** (cérebro dividido): duas regiões achando que são a principal e aceitando escritas divergentes. O tópico de [consenso](01-consenso.md) explica por que quóruns e fencing tokens existem para evitar isso.

Um detalhe humano: failover que você nunca ensaiou costuma falhar. Os cronogramas de DR mais confiáveis incluem **game days**, ensaios em que a equipe derruba uma região de propósito, em horário combinado, e confere se o RTO prometido se cumpre.

### Active-active: todas as regiões atendem

No **active-active**, as duas (ou mais) regiões aceitam leituras e escritas. O ganho é duplo: não há failover traumático, pois a outra região já está quente, e os usuários são atendidos pela região mais próxima, com menos latência. O preço é o problema que você já viu em [replicação](../02-pleno/01-replicacao.md) como multi-líder: **conflitos**.

Dois clientes alteram o mesmo carrinho ao mesmo tempo, um em São Paulo e outro em Virgínia. Cada região aceita a escrita localmente, e minutos depois descobrem que há duas versões. Opções de resolução:

- **Last-write-wins (LWW):** vale a escrita com o carimbo de tempo mais recente. É simples, mas perde dados silenciosamente e depende de relógios sincronizados, que não são confiáveis.
- **Mesclar (merge):** combinar as duas versões. Para um carrinho, a união dos itens faz sentido. Estruturas como os CRDTs (tipos de dado projetados para mesclar sem conflito, em qualquer ordem) generalizam essa ideia.
- **Exigir resolução pela aplicação ou por humano:** o banco guarda as duas versões ("siblings", no jargão do Dynamo [4]) e o código decide.
- **Evitar o conflito:** o jeito mais robusto. Dê a cada dado uma região "dona" (por exemplo, o usuário é dono em sua região de origem) e só essa região escreve. Cada região é ativa, mas cada dado tem um dono só. É o que muita gente chama de "active-active na prática".

Há ainda a via de comprar consistência global: bancos como o Spanner, do Google, usam relógios de alta precisão e consenso entre regiões para dar transações fortes no mundo todo, ao custo de maior latência por escrita [5]. Ou seja, a lei da física (velocidade da luz) cobra o preço: quanto mais forte a consistência entre regiões, mais lenta a escrita.

### Roteamento e dados que acompanham o usuário

Em multi-região, o tráfego chega por **DNS com roteamento por latência ou por geografia**, ou por anycast (o mesmo IP anunciado em vários lugares, e a rede entrega para o mais próximo). Cada pedido precisa cair numa região saudável.

Existe também a questão de **residência de dados**: leis como a LGPD e o GDPR podem exigir que dados de certos usuários fiquem em certos países. Aqui multi-região deixa de ser só disponibilidade e vira requisito legal, e o desenho de "região dona" faz ainda mais sentido.

### Evite o "ponto único de falha escondido"

Uma armadilha clássica: o sistema é multi-região, mas depende de um serviço que existe em uma região só. Pode ser o provedor de login, o banco de configurações, o pipeline de deploy, ou o próprio painel de controle do provedor. Quando a região principal cai, o plano de DR precisa que o **plano de controle** (as ferramentas que mudam a infraestrutura) funcione sem depender dela. A Builders' Library da Amazon discute esse cuidado em vários artigos [2], e a regra prática é: no desastre, use só o que está no **plano de dados**, já pronto, e não crie recursos novos.

## Na prática

### Sem código

Faça uma auditoria de papel do sistema que você usa no trabalho ou de um projeto seu. Numa folha, liste os cinco componentes principais (banco, fila, login, armazenamento de arquivos, DNS). Para cada um, responda: onde mora? Existe cópia em outra região? Qual o RPO e o RTO reais, e quem sabe isso de cabeça? Marque em dourado os componentes que não têm resposta. É comum descobrir que o "multi-região" tem um ponto único escondido.

Outra atividade: abra a página de status de um provedor de nuvem (como o AWS Health Dashboard ou o status do Cloudflare) e leia o histórico de incidentes. Procure um evento que afetou uma região inteira e leia o relatório pós-incidente, quando houver. Observe quanto tempo levou para voltar e o que o provedor recomenda aos clientes.

### Com código

O script abaixo simula uma região primária que recebe 100 pedidos por segundo e replica de forma assíncrona para uma região de reserva. A região cai no segundo 60. Ele mostra quantos pedidos se perdem conforme o atraso médio de replicação, e depois um conflito de active-active resolvido por LWW e por merge. Não precisa de nada externo.

```python
import random
random.seed(7)

# Região primária recebe 100 pedidos por segundo.
# Replicação assíncrona para a reserva, com atraso (lag) aleatório.
def simular(lag_medio_ms, pedidos_por_s=100, falha_em_s=60):
    escritas = []  # (instante da escrita, instante em que chega na reserva)
    t = 0.0
    while t < falha_em_s * 1000:
        t += 1000 / pedidos_por_s
        atraso = random.expovariate(1 / lag_medio_ms)
        escritas.append((t, t + atraso))
    falha_ms = falha_em_s * 1000
    # perdidas = ainda não tinham chegado na reserva quando a região caiu
    perdidas = [e for e in escritas if e[1] > falha_ms]
    janela = (falha_ms - min(e[0] for e in perdidas)) if perdidas else 0
    return len(escritas), len(perdidas), janela

for lag in (5, 50, 500, 5000):
    total, perdidas, janela = simular(lag)
    print(f"lag médio {lag:>5} ms -> {perdidas:>4} de {total} pedidos perdidos "
          f"(RPO real ~ {janela/1000:.2f} s)")

# Conflito em active-active: duas regiões mudam o mesmo carrinho
a = {"valor": ["camisa"], "ts": 1000.2, "regiao": "sa-east"}
b = {"valor": ["tenis"],  "ts": 1000.5, "regiao": "us-east"}
lww = max((a, b), key=lambda x: x["ts"])
print("Last-write-wins fica com:", lww["valor"], "(perdeu o outro)")
print("Merge (união) fica com:", sorted(set(a["valor"]) | set(b["valor"])))
```

Saída real:

```
lag médio     5 ms ->    1 de 6000 pedidos perdidos (RPO real ~ 0.00 s)
lag médio    50 ms ->    5 de 6000 pedidos perdidos (RPO real ~ 0.13 s)
lag médio   500 ms ->   57 de 6000 pedidos perdidos (RPO real ~ 2.72 s)
lag médio  5000 ms ->  479 de 6000 pedidos perdidos (RPO real ~ 33.35 s)
Last-write-wins fica com: ['tenis'] (perdeu o outro)
Merge (união) fica com: ['camisa', 'tenis']
```

Leia assim: quando a replicação atrasa em média 50 ms, a queda perde cerca de 5 pedidos; quando atrasa 5 segundos (rede congestionada, por exemplo), perde quase 500, e o RPO real vira meio minuto. Isso acontece justamente em desastres, quando a rede já está ruim. Ou seja, <mark>o RPO que você mede em dia normal é otimista</mark>. As duas últimas linhas mostram o LWW descartando "camisa" sem avisar, enquanto o merge preserva os dois itens.

## Decisões e trade-offs

- **Precisa mesmo de multi-região?** <mark>Para muitos produtos, multi-AZ numa região, com bons backups, basta.</mark> Comece pelo RPO e RTO exigidos, e só então escolha o degrau. Júnior: saber o que é uma região. Pleno: desenhar multi-AZ. Sênior: saber quando multi-região não compensa.
- **Custo.** Active-active pode custar mais que o dobro, por causa da infraestrutura em duplicidade, da transferência de dados entre regiões e da engenharia extra. Pilot light e warm standby são o meio-termo comum.
- **Consistência.** Quanto mais forte entre regiões, mais lenta a escrita e mais difícil continuar disponível durante partições. Você está no terreno do [CAP e PACELC](../02-pleno/03-cap-e-consistencia.md).
- **Simplicidade operacional.** <mark>Um failover automático que dispara por engano pode causar mais dano que a falha.</mark> Muitas equipes preferem failover manual com um runbook (roteiro passo a passo) bem ensaiado.
- **Alternativa: células.** Em vez de "tudo em duas regiões", divida os clientes em grupos isolados (células), cada um com seu pedaço completo da infraestrutura. Uma falha afeta só uma fração dos usuários [2].

## Erros comuns

- Tratar replicação como backup e descobrir, depois do `DROP TABLE`, que a cópia também está sem a tabela.
- Nunca testar o failover nem a restauração, e descobrir no desastre que o runbook está desatualizado.
- Definir RPO e RTO de uma vez para a empresa inteira, em vez de por serviço.
- Failover sem fencing: a região antiga reaparece achando que ainda é a principal.
- Depender de uma dependência de região única (login, configuração, deploy) dentro de um sistema "multi-região".
- Esquecer que o TTL do DNS e os caches em clientes atrasam o redirecionamento.
- Usar LWW em dados que não toleram perda, como saldo de conta.

## Resumo para fixar

- RPO é quanto dado você aceita perder. RTO é quanto tempo você aceita ficar fora. Os dois são decisões de negócio com preço.
- Os quatro degraus de DR vão de backup e restauração até active-active; subir um degrau reduz RTO e RPO e aumenta custo e complexidade.
- Replicação protege contra falha de região; backup com PITR protege contra erro humano. Um não substitui o outro.
- Active-active exige tratar conflitos; o mais seguro é dar a cada dado uma região dona.
- Failover que não foi ensaiado não é plano, é torcida.

## Para ir além

- **Cells e blast radius.** Arquiteturas baseadas em células limitam o raio de impacto de uma falha a uma fração dos clientes, e aparecem na Builders' Library da Amazon [2].
- **CRDTs.** Contadores, conjuntos e registros projetados para convergir sem coordenação. Kleppmann dedica boa parte do capítulo de replicação a conflitos e a esse tema [6].
- **Spanner e TrueTime.** O Spanner usa relógios com incerteza limitada para ordenar transações globalmente [5].
- **Chaos engineering.** Derrubar componentes de propósito, em produção ou perto dela, para validar a resiliência. A cultura de postmortem sem culpa do Google SRE complementa esse trabalho [7].
- **Pilares de confiabilidade.** O Well-Architected da AWS lista práticas para planejar a recuperação, incluindo testar o plano regularmente [3].

## Como estudar

1. Leia a página de opções de DR da AWS e releia a tabela deste tópico [1].
2. Leia a seção de replicação multi-líder em Designing Data-Intensive Applications, capítulo 5 [6].
3. Exercício: pegue um sistema fictício (uma loja com 10 mil pedidos/dia) e escreva um mini plano de DR: RPO e RTO por componente, degrau escolhido e um runbook de 5 passos. Resultado esperado: uma folha onde cada componente tem números e um responsável.
4. Rode o script acima mudando `pedidos_por_s` para 1000 e compare quantos pedidos se perdem.

## Vídeos para estudar

- **"RPO and RTO Explained"**, canal Amazon Web Services, menos de 1 minuto, em inglês. Resumo rápido e oficial dos dois conceitos, bom como lembrete. https://www.youtube.com/watch?v=rD3nBaS3OG4
- **"🔥 The Ultimate Guide to Disaster Recovery: RTO, RPO, & Failover!"**, canal ByteMonk, cerca de 11 minutos, em inglês. Cobre RTO, RPO e as estratégias de failover. https://www.youtube.com/watch?v=OmASCUJEVy8
- **"AWS re:Invent 2022 - Multi-Region design patterns and best practices (ARC306)"**, canal AWS Events, cerca de 58 minutos, em inglês. Palestra longa sobre padrões multi-região; serve para quem já domina os conceitos e quer ver arquiteturas concretas. https://www.youtube.com/watch?v=ilgpzlE7Hds

## Conecta com

- [Replicação](../02-pleno/01-replicacao.md): a base de qualquer cópia entre regiões.
- [CAP e consistência](../02-pleno/03-cap-e-consistencia.md): o preço de consistência forte entre regiões.
- [Consenso](01-consenso.md): como evitar split brain no failover.
- [Resiliência](04-resiliencia.md): falhas parciais e em cascata dentro de uma região.
- [Armazenamento de objetos e CDN](../02-pleno/08-armazenamento-de-objetos-e-cdn.md): replicação entre regiões de objetos e cache na borda.
- [Observabilidade e SLOs](../02-pleno/10-observabilidade-e-slos.md): detectar a falha e medir o RTO.

## Fontes

1. "Disaster recovery options in the cloud", AWS Whitepaper (Disaster Recovery of Workloads on AWS). https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html
2. Amazon Builders' Library, Amazon Web Services. https://aws.amazon.com/builders-library/
3. "Plan for disaster recovery (DR)", AWS Well-Architected Framework, Reliability Pillar. https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_dr.html
4. DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store" (SOSP 2007). https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
5. Corbett et al., "Spanner: Google's Globally-Distributed Database" (OSDI 2012). https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf
6. Martin Kleppmann, "Designing Data-Intensive Applications", O'Reilly (2017), cap. 5. https://dataintensive.net/
7. "Postmortem Culture", Google SRE Workbook. https://sre.google/workbook/postmortem-culture/
8. System Design Primer, Donne Martin. https://github.com/donnemartin/system-design-primer
