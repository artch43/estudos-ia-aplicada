---
titulo: MCP
etapa: 03 · Agentes
ordem: 4
resumo: "O Model Context Protocol é um padrão aberto para conectar aplicações de IA a ferramentas e dados: você escreve um servidor uma vez e qualquer cliente compatível o usa."
tempo_leitura: 16 min
atualizado_em: 2026-11-28
---

## Em uma frase

MCP (Model Context Protocol) é um padrão aberto que define como aplicações de IA conversam com ferramentas e fontes de dados, para que cada integração seja escrita uma única vez.

A analogia oficial é a porta USB-C: antes dela, cada aparelho tinha um carregador diferente. Com um conector padrão, qualquer cabo serve em qualquer aparelho [1][10]. O MCP faz isso entre aplicações de IA (Claude, ChatGPT, editores de código) e sistemas externos (arquivos, bancos, calendários).

## Por que isso importa

Imagine que você escreveu uma função `search_notes`, que busca nas suas anotações. Você quer usá-la no Claude Desktop, no Claude Code e num editor de código. Sem padrão, cada aplicativo tem o seu jeito de receber ferramentas, e você acaba escrevendo três integrações. Se aparecer um quarto aplicativo, são quatro.

Com MCP, você escreve **um servidor** e todos os clientes que falam MCP passam a usá-lo. Do outro lado, quem constrói um aplicativo de IA ganha acesso a um ecossistema inteiro de ferramentas prontas sem programar cada uma [10]. Para o usuário final, o resultado são assistentes mais capazes, que acessam seus dados e agem em seu nome [10].

Um ponto que confunde: o MCP **não** é um modelo nem um agente. É só o "encaixe" entre as duas pontas, e não dita como a aplicação usa o modelo [5].

## Como funciona

### Três papéis: host, client e server

A especificação define três participantes [2][5]:

- **Host:** a aplicação de IA que o usuário abre (Claude Desktop, Claude Code, VS Code).
- **Client:** um conector que mora dentro do host e mantém a conexão com **um** servidor. Se o host fala com três servidores, ele cria três clients.
- **Server:** o programa que oferece capacidades. É o código que você escreve.

Um servidor pode rodar na sua máquina (local) ou na internet (remoto): "servidor" aqui quer dizer "quem fornece contexto" [5].

As mensagens usam **JSON-RPC 2.0**, um formato simples de "chamada de procedimento remoto" em JSON: um pedido com `method` e `params`, e uma resposta com o mesmo `id` [2][5]. A especificação diz que se inspirou no Language Server Protocol, o padrão que fez o mesmo pelos editores de código e pelas linguagens de programação [2].

![O host Claude Desktop contém o modelo e dois clients. O modelo recebe a lista de tools dos dois servidores: search_notes e as tools do second-brain. O client 1 liga por stdio, com mensagens JSON-RPC de ida e volta, ao servidor local "notas", que oferece search_notes. O client 2 liga por HTTP, também com JSON-RPC, ao servidor remoto "second-brain".](./img/mcp-host-clients-servers.png)

### O que um servidor pode oferecer: tools, resources e prompts

A documentação oficial separa três "blocos de construção" e diz **quem controla** cada um [6]:

| Bloco | O que é | Quem controla | Exemplo |
| --- | --- | --- | --- |
| **Tools** | Funções que o modelo pode chamar | O modelo decide quando usar | `search_notes`, `create_issue` |
| **Resources** | Dados somente leitura, para dar contexto | A aplicação decide o que ler | Conteúdo de um arquivo, esquema de um banco |
| **Prompts** | Modelos de instrução prontos | O usuário escolhe (por exemplo, com `/comando`) | "Planejar uma viagem", "Resumir minhas reuniões" |

As tools são o recurso mais usado e o ponto de ligação com [tool use](01-tool-use.md): uma tool MCP é como as que você já viu (nome, descrição, schema de entrada), só que descoberta e chamada por um protocolo padrão.

Cada recurso tem métodos de descoberta e de uso. Para tools são `tools/list` (o que existe?) e `tools/call` (execute esta). Para resources, `resources/list` e `resources/read`. Para prompts, `prompts/list` e `prompts/get` [5][6].

O cliente também oferece algo ao servidor: a **elicitation** (`elicitation/create`), em que o servidor pede uma informação ou confirmação ao usuário no meio da tarefa [5].

### Exemplo trabalhado: "o que anotei sobre RAG?"

Vamos acompanhar um pedido de ponta a ponta, usando o servidor `notas` da seção "Na prática". Você digita no Claude Desktop: "o que anotei sobre RAG?".

1. **O host liga o servidor.** Ao abrir, o Claude Desktop lê a configuração e inicia o processo `notas.py` (transporte stdio, explicado a seguir). Cada servidor configurado ganha um client.
2. **Aperto de mão.** O client e o servidor combinam a versão do protocolo e quais recursos cada um suporta (capacidades). Aqui o servidor diz que tem tools.
3. **Descoberta (`tools/list`).** O client pergunta quais tools existem. O servidor devolve nome, descrição e schema. Na minha execução, o servidor `notas` devolveu esta tool (o schema é gerado a partir do tipo `termo: str`):

   ```
   tool: search_notes | Busca notas que contenham um termo.
   schema: {'properties': {'termo': {'title': 'Termo', 'type': 'string'}}, 'required': ['termo'], 'type': 'object', 'title': 'search_notesArguments'}
   ```

4. **O modelo escolhe.** O host entrega ao modelo a sua pergunta junto com a lista de tools de todos os servidores. O modelo lê a descrição de `search_notes` e responde algo como "quero chamar `search_notes` com `termo="rag"`". Como no tool use, ele só pede; quem executa é o outro lado.
5. **Consentimento.** A especificação diz que o host deve obter consentimento explícito do usuário antes de invocar qualquer tool [2]. Em muitos hosts, aparece uma caixa "Permitir?".
6. **Execução (`tools/call`).** O client envia o pedido ao servidor, que roda a função. Resultado real da minha execução:

   ```
   ok: False ['RAG busca trechos relevantes antes de responder.']
   ```

7. **Resposta.** O host devolve o texto ao modelo, que escreve: "Você anotou que RAG busca trechos relevantes antes de responder."

E se a busca não achar nada? A tool levanta um erro. Procurar `xyz` devolveu:

```
erro: True ['Error executing tool search_notes: Nenhuma nota encontrada para esse termo.']
```

O campo `isError: true` (no SDK Python, o atributo se chama `is_error`) avisa que a chamada falhou, mas a conversa continua: a especificação distingue **erros de protocolo** (tool inexistente, pedido malformado), que o modelo dificilmente corrige, de **erros de execução** (entrada inválida, falha de API), que voltam ao modelo para ele se corrigir e tentar de novo [7]. Por isso a mensagem de erro deve ser útil ("tente outros termos"), e não um simples "erro".

![Linha do tempo em três colunas (você e Claude Desktop, modelo, servidor notas) para a pergunta "o que anotei sobre RAG?". 1: a pergunta entra pelo Claude Desktop. 2: tools/list no servidor devolve search_notes. 3: o modelo pede search_notes(termo="rag"). 4: o host pergunta "Permitir?" e espera o OK da pessoa. 5: tools/call roda a busca e devolve "RAG busca trechos relevantes antes de responder." 6: o modelo escreve a resposta final em texto.](./img/mcp-chamada-de-tool.png)

### Dois jeitos de conectar: transportes

O **transporte** é o canal por onde as mensagens viajam. Existem dois [5]:

- **stdio:** o host inicia o seu servidor como um processo local e conversa com ele pela entrada e saída padrão (o "teclado" e a "tela" do programa). Não passa pela rede, então é rápido, e normalmente atende um único cliente. Bom para uso pessoal.
- **Streamable HTTP:** o servidor fica na internet, e muitos clientes se conectam por URL. As mensagens vão em HTTP POST, com Server-Sent Events opcionais para transmissão contínua. Aceita autenticação HTTP padrão, e a recomendação é usar OAuth para obter o token [5].

A autorização (login) é opcional e muda conforme o transporte. Para HTTP, a especificação recomenda o fluxo OAuth 2.1: o servidor responde `401` a quem chega sem token e indica onde descobrir o servidor de autorização; o cliente leva o usuário ao navegador para autorizar e recebe um token amarrado àquele servidor. Para stdio, ela recomenda **não** seguir esse fluxo e ler credenciais do ambiente (variáveis de ambiente) [8]. Os SDKs e hosts cuidam dos detalhes. Vale saber que o token nunca vai na URL e que o servidor só deve aceitar tokens emitidos para ele [8].

### "Stateless": o que mudou na versão mais recente

Na consulta de nov/2026, a especificação mais recente é a `2026-07-28` [2]. Uma mudança central: o protocolo é **stateless** (sem estado de conexão). Cada requisição carrega a versão do protocolo e as capacidades do cliente no campo `_meta`, e o servidor não deduz nada de pedidos anteriores. Para descobrir o que o servidor oferece, existe a requisição `server/discover`, cuja resposta pode ser guardada em cache [5]. Na prática, isso facilita escalar servidores remotos.

Atenção: SDKs e hosts não atualizam todos ao mesmo tempo. Na minha execução, o SDK Python 2.3.0 negociou a versão `2025-11-25`. A documentação do SDK TypeScript diz que `serveStdio` atende tanto clientes de `2026-07-28` quanto os que ainda abrem com o aperto de mão antigo (`initialize`) [4]. Confira sempre a versão da documentação que está seguindo.

Sem sessão no protocolo, um servidor que precisa lembrar algo entre chamadas (um carrinho de compras) deve devolver um **identificador explícito** numa tool de criação e aceitá-lo como argumento nas chamadas seguintes [7].

### Segurança está no desenho

A especificação é direta: tools representam execução arbitrária de código e devem ser tratadas com cuidado. Os princípios [2][7]:

- O usuário deve consentir e entender o que será feito. A especificação diz que deve haver sempre um humano no circuito, com poder de negar a chamada.
- Os clientes devem (a especificação diz "SHOULD", recomendado) mostrar ao usuário os argumentos antes de chamar o servidor, para evitar vazamento acidental ou malicioso de dados.
- Anotações que descrevem o comportamento de uma tool (por exemplo, "só leitura") devem ser consideradas **não confiáveis**, a menos que venham de um servidor confiável.
- Servidores devem validar entradas, controlar acesso, limitar a taxa de chamadas e sanitizar saídas.

O protocolo não impõe nada disso sozinho [2]: quem constrói host e servidor precisa implementar. A documentação do Claude Code avisa que servidores que buscam conteúdo externo podem expor você a prompt injection, então só conecte os que você confia [9].

## Na prática

O código abaixo cria um servidor MCP em Python com uma tool `search_notes` que busca em um dicionário de notas. Depois de ligá-lo a um host, você poderá perguntar "o que anotei sobre RAG?" e o modelo chamará sua tool. Eu instalei o SDK (`pip install mcp`, versão 2.3.0) e rodei este servidor com um cliente de teste em Python; as saídas citadas neste tópico são dessa execução.

```python
# notas.py
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

# Cria o servidor com um nome que aparece no cliente
mcp = MCPServer("notas")

NOTAS = {
    "rag": "RAG busca trechos relevantes antes de responder.",
    "mcp": "MCP padroniza como apps de IA usam ferramentas.",
}

@mcp.tool()
async def search_notes(termo: str) -> str:
    """Busca notas que contenham um termo.

    Args:
        termo: Palavra a procurar, ex.: rag
    """
    # O tipo (termo: str) e a docstring viram o schema e a descrição da tool
    achadas = [t for k, t in NOTAS.items() if termo.lower() in k or termo.lower() in t.lower()]
    if not achadas:
        # ToolError vira uma resposta com isError: true, e o modelo pode se corrigir
        raise ToolError("Nenhuma nota encontrada para esse termo.")
    return "\n".join(achadas)

if __name__ == "__main__":
    # stdio: o host inicia este processo e fala com ele pela entrada/saída
    mcp.run(transport="stdio")
```

O cliente de teste tem cerca de 15 linhas: usa `stdio_client` para iniciar `notas.py`, `ClientSession.initialize()` para o aperto de mão, `list_tools()` e `call_tool("search_notes", {...})`. Com ele dá para testar o servidor sem nenhum host.

Para conectar ao **Claude Desktop**, edite `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) e reinicie o app [4]:

```json
{
  "mcpServers": {
    "notas": {
      "command": "uv",
      "args": ["--directory", "/CAMINHO/ABSOLUTO/DA/PASTA", "run", "notas.py"]
    }
  }
}
```

Use caminhos absolutos; se necessário, coloque o caminho completo do `uv` em `command` (`which uv` mostra). Não executei a configuração no Claude Desktop, só o servidor com o cliente de teste.

Para o **Claude Code**, um servidor local (stdio) entra com `claude mcp add [opções] <nome> -- <comando> [argumentos]` (o `--` separa as opções do Claude do comando do servidor), e um remoto com `claude mcp add --transport http <nome> <URL>` [9]. O second-brain-mcp usa esse formato: `claude mcp add -s user --transport http <nome> <URL>/mcp` [3]. O escopo pode ser `local` (padrão), `project` (grava em `.mcp.json`, compartilhável) ou `user` (todos os seus projetos), e `/mcp` mostra o estado dos servidores [9]. Não rodei estes comandos.

Em TypeScript, use `@modelcontextprotocol/server` e `zod`: crie um `McpServer` numa função `createServer()`, registre tools com `server.registerTool(nome, { description, inputSchema }, handler)` e inicie com `serveStdio(createServer)` [4]. Não executei o exemplo em TypeScript.

### A regra de ouro do stdio: não escreva no stdout

Em servidores stdio, o canal de saída padrão (stdout) é o canal do protocolo. Qualquer `print()` perdido se mistura às mensagens JSON-RPC e as corrompe. A documentação é categórica: nunca escreva no stdout num servidor stdio, e use stderr ou arquivos de log [4].

Testei isso adicionando um `print("DEBUG: buscando", termo)` ao servidor. O cliente de teste registrou um erro ao ler a linha, que mostra exatamente o texto que invadiu o canal:

```
Failed to parse JSONRPC message from server
...
Invalid JSON: expected value at line 1 column 1 [type=json_invalid, input_value='DEBUG: buscando rag', input_type=str]
```

Neste SDK o cliente tolerou a linha e seguiu em frente, mas outros clientes podem reagir de outro jeito. Com o `print` apontando para `file=sys.stderr`, não houve erro. Em HTTP, escrever no stdout é inofensivo [4].

Dica: o MCP Inspector (`npx @modelcontextprotocol/inspector`) é a ferramenta oficial para listar e chamar tools sem um host [5]. Não o executei.

## Decisões e trade-offs

- **MCP ou tool direta?** Se a tool só existe dentro do seu app, uma função comum no loop de tool use basta, e é mais simples. MCP compensa quando a mesma capacidade precisa funcionar em vários clientes, ou ser compartilhada com outras pessoas.
- **stdio ou HTTP.** stdio para uso local; HTTP remoto para compartilhar, com OAuth [5][8].
- **Tool, resource ou prompt?** Se o modelo deve decidir quando usar: tool. Se é dado que a aplicação injeta como contexto: resource. Se é um atalho que o usuário aciona: prompt [6].
- **Poucas tools, bem descritas.** Valem as regras do tool use: nomes claros, descrição do quando usar. Clientes que juntam vários servidores podem ter colisão de nomes (dois servidores com uma tool `search`) e devem prefixar com o nome do servidor [7].
- **Servidor de terceiros é código de terceiros.** Só conecte servidores em que você confia e revise o que cada tool faz [9].
- **Exemplo real.** O second-brain-mcp, do autor do roadmap, é um servidor remoto em Cloudflare Workers que serve as mesmas notas em Markdown a vários clientes, com busca por palavra-chave e por significado e login OAuth 2.1 [3].

## Erros comuns

- Imprimir no stdout em servidor stdio e quebrar a conexão sem entender por quê [4].
- Esquecer de reiniciar o Claude Desktop depois de editar o JSON, ou usar caminhos relativos no `args` [4].
- Dar a uma tool poder demais (apagar, pagar) sem pedir aprovação do usuário [2].
- Devolver erros vagos. Um `isError` com uma mensagem acionável ("data deve estar no futuro") deixa o modelo se corrigir; "falhou" não [7].
- Copiar código de tutoriais antigos: o protocolo e os SDKs evoluem (a versão `2026-07-28` tornou stateless e descontinuou recursos), então confira a versão da documentação [5].

## Resumo para fixar

- MCP é um padrão aberto: você escreve um servidor uma vez, e qualquer host compatível o usa.
- Três papéis: host (o app), client (o conector, um por servidor) e server (o seu código). As mensagens são JSON-RPC 2.0.
- Um servidor oferece tools (o modelo chama), resources (a aplicação lê) e prompts (o usuário escolhe).
- Dois transportes: stdio (local, processo filho) e Streamable HTTP (remoto, com OAuth).
- Em servidores stdio, nunca escreva no stdout.
- O protocolo não impõe segurança: o host precisa pedir consentimento, e anotações de servidores desconhecidos não são confiáveis.

## Como estudar

1. Leia a introdução em modelcontextprotocol.io [10] e a página de arquitetura [5] (a seção "Example" mostra as mensagens reais de `tools/list` e `tools/call`).
2. Siga o tutorial "Build an MCP server" com o servidor de clima, em Python ou TypeScript [4].
3. Exercício: copie o `notas.py` acima e troque o dicionário por arquivos `.md` de uma pasta real. Teste com o MCP Inspector, depois conecte ao Claude Desktop ou ao Claude Code e pergunte algo que só está nas suas notas. Resultado esperado: o host pede permissão, chama `search_notes` e a resposta cita o conteúdo da sua nota.
4. Depois, leia a seção de segurança [2] e a de autorização [8] da especificação.

## Vídeos para estudar

Título e canal de cada vídeo foram confirmados pelo oEmbed do YouTube em 28/11/2026; as durações vêm da busca do YouTube. As descrições se baseiam em título, canal e duração.

- **"MCP - Model Context Protocol (O USB das IAs) // Dicionário do Programador"**, canal Código Fonte TV, cerca de 14 minutos, em português. Apresentação do MCP com a analogia do conector universal, para o primeiro contato. https://www.youtube.com/watch?v=deprLB_y6Ho
- **"Model Context Protocol: Guia que todo Dev precisa saber"**, canal Full Cycle, cerca de 35 minutos, em português. Guia mais longo sobre o protocolo, para quem desenvolve e quer ir além da introdução. https://www.youtube.com/watch?v=gc9MEMdOZxM
- **"Building Agents with Model Context Protocol - Full Workshop with Mahesh Murag of Anthropic"**, canal AI Engineer, cerca de 1h44, em inglês. Workshop completo sobre construir agentes com MCP, para quem quer aprofundar depois do básico. https://www.youtube.com/watch?v=kQmXtrmQ5Zg

## Conecta com

- [Tool use](01-tool-use.md): o MCP padroniza como as tools chegam ao modelo.
- [Agentes](02-agentes.md): agentes consomem servidores MCP como fonte de ferramentas.
- [Human-in-the-loop](06-human-in-the-loop.md): pedir aprovação antes de tools que agem.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): o que o projeto da etapa expõe como tool.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): autorização MCP e OAuth.
- [Prompt injection](../06-seguranca/01-prompt-injection.md): o risco de servidores que trazem conteúdo externo.

## Fontes

1. Model Context Protocol, documentação. https://modelcontextprotocol.io/ (roadmap)
2. MCP, Specification (versão `2026-07-28`). Model Context Protocol. https://modelcontextprotocol.io/specification/latest (roadmap)
3. second-brain-mcp, exemplo de servidor MCP. Yudi Ganeko. https://github.com/YudiG12/second-brain-mcp (roadmap)
4. Build an MCP server. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md
5. Architecture overview. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture.md
6. Understanding MCP servers. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts.md
7. MCP Specification, Tools. Model Context Protocol. https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md
8. MCP Specification, Authorization. Model Context Protocol. https://modelcontextprotocol.io/specification/latest/basic/authorization
9. Connect Claude Code to tools via MCP. Anthropic, Claude Code Docs. https://code.claude.com/docs/en/mcp
10. What is the Model Context Protocol (MCP)? Model Context Protocol. https://modelcontextprotocol.io/docs/getting-started/intro
