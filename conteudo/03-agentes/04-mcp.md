---
titulo: MCP
etapa: 03 · Agentes
ordem: 4
resumo: "O Model Context Protocol é um padrão aberto para conectar aplicações de IA a ferramentas e dados: você escreve um servidor uma vez e qualquer cliente compatível o usa."
tempo_leitura: 10 min
atualizado_em: 2026-11-28
---

## Em uma frase

MCP (Model Context Protocol) é um padrão aberto que define como aplicações de IA conversam com ferramentas e fontes de dados, para que cada integração seja escrita uma única vez.

A analogia oficial é a porta USB-C: antes dela, cada aparelho tinha um carregador diferente. Com um conector padrão, qualquer cabo serve em qualquer aparelho. O MCP faz isso entre aplicações de IA (Claude, ChatGPT, editores de código) e sistemas externos (arquivos, bancos, calendários).

## Por que isso importa

Sem padrão, cada aplicativo integra cada ferramenta do seu jeito. Se você quer que a sua função `search_videos` funcione no Claude Desktop, no Claude Code e em um editor, precisa escrever três integrações diferentes. Com MCP, você escreve **um servidor** e todos os clientes compatíveis passam a usá-lo.

Do lado de quem constrói o app de IA, a vantagem é inversa: ao falar MCP, ele ganha acesso a um ecossistema inteiro de ferramentas prontas, sem codar cada uma.

## Como funciona

### Três papéis

A especificação define:

- **Host:** a aplicação de IA que o usuário abre (Claude Desktop, Claude Code).
- **Client:** o conector dentro do host, que fala com um servidor.
- **Server:** o programa que oferece capacidades (o seu código).

Tudo trafega em mensagens JSON-RPC 2.0, um formato simples de "chamada de procedimento remoto" em JSON. A versão mais recente da especificação, na consulta de nov/2026, é a `2026-07-28`, com requisições independentes (stateless) e negociação de capacidades a cada requisição.

### O que um servidor oferece

| Recurso | Para quem | Exemplo |
| --- | --- | --- |
| **Tools** | O modelo executa | `search_notes`, `create_issue` |
| **Resources** | Contexto e dados para ler | O conteúdo de um arquivo ou nota |
| **Prompts** | Modelos de mensagem para o usuário | "Resumir esta reunião" |

Na prática, as tools são o recurso mais usado e o ponto de ligação com o tópico de tool use: uma tool MCP é uma tool como as que você já viu, só que descoberta e chamada por um protocolo padrão. Servidores também podem pedir informação extra ao usuário (elicitation) e há extensões como Tasks (tarefas longas e assíncronas).

### Como o cliente se conecta

Existem dois jeitos principais (transportes):

- **stdio:** o host inicia seu servidor como um processo local e conversa pela entrada e saída padrão. Bom para uso pessoal.
- **HTTP remoto:** o servidor fica na internet e vários clientes se conectam por URL, normalmente com login OAuth.

### Segurança está no desenho

A especificação lembra que tools representam execução arbitrária de código. Os princípios: o usuário deve consentir e entender o que será feito, hosts devem pedir confirmação antes de invocar uma tool, e descrições de comportamento (como anotações) devem ser tratadas como não confiáveis, a menos que venham de um servidor confiável. O protocolo não consegue impor isso sozinho; quem constrói precisa implementar.

## Na prática

O código abaixo cria um servidor MCP em Python com uma tool `search_notes` que busca em uma lista de notas. Depois de ligá-lo ao Claude Desktop, você poderá perguntar "o que anotei sobre RAG?" e o Claude chamará sua tool. Instalação: `uv add "mcp[cli]"`.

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
    # O tipo e a docstring viram a descrição e o schema da tool
    achadas = [t for k, t in NOTAS.items() if termo.lower() in k or termo.lower() in t.lower()]
    if not achadas:
        raise ToolError("Nenhuma nota encontrada para esse termo.")
    return "\n".join(achadas)

if __name__ == "__main__":
    # stdio: o cliente inicia este processo e fala com ele pela entrada/saída
    mcp.run(transport="stdio")
```

Regra de ouro em servidores stdio: **nunca escreva no stdout** (nada de `print()` em Python nem `console.log()` em TypeScript), porque isso corrompe as mensagens JSON-RPC. Use stderr ou logs.

Para conectar ao Claude Desktop, edite `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) e reinicie o app:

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

Use caminhos absolutos; se necessário, coloque o caminho completo do `uv` em `command` (`which uv` mostra).

Em TypeScript, o equivalente usa os pacotes `@modelcontextprotocol/server` e `zod`: você cria um `McpServer`, registra tools com `server.registerTool(nome, { description, inputSchema }, handler)` e inicia com `serveStdio`. Para servidor remoto no Claude Code, o projeto de exemplo second-brain-mcp usa `claude mcp add -s user --transport http <nome> <URL>/mcp`.

Dica de teste: o MCP Inspector (`npx @modelcontextprotocol/inspector`) lista as tools do servidor sem precisar de um host.

## Decisões e trade-offs

- **MCP ou tool direta?** Se a tool só existe dentro do seu app, uma função comum basta. MCP compensa quando a mesma capacidade precisa funcionar em vários clientes ou ser compartilhada com outras pessoas.
- **stdio ou HTTP.** stdio para uso local e rápido; HTTP remoto para compartilhar, com autenticação OAuth.
- **Poucas tools, bem descritas.** Valem as mesmas regras do tool use: nomes claros, descrição do quando usar.
- **Servidor de terceiros é código de terceiros.** Só conecte servidores em que você confia e revise o que cada tool faz.
- **Exemplo real.** O second-brain-mcp (do autor do roadmap) é um servidor remoto em Cloudflare Workers que expõe notas em Markdown a vários clientes, com busca por palavra-chave e por significado e login OAuth 2.1.

## Erros comuns

- Imprimir no stdout em servidor stdio e quebrar a conexão sem entender por quê.
- Esquecer de reiniciar o Claude Desktop depois de editar o JSON de configuração.
- Usar caminhos relativos no `args`.
- Não compilar (`npm run build`) o servidor TypeScript antes de apontar o cliente para ele.
- Dar a uma tool poder demais (apagar, pagar) sem pedir aprovação do usuário.
- Confiar cegamente em descrições de tools de servidores desconhecidos.
- Copiar código de tutoriais antigos: o protocolo e os SDKs evoluem, então confira a versão da documentação.

## Como estudar

1. Leia a introdução em modelcontextprotocol.io e a seção de arquitetura.
2. Siga o tutorial "Build an MCP server" com o servidor de clima, em Python ou TypeScript.
3. Exercício: faça o `notas.py` acima ler notas de uma pasta real, conecte ao Claude Desktop ou Claude Code e peça ao modelo para usá-lo.
4. Depois, leia os princípios de segurança da especificação.

## Conecta com

- [Tool use](01-tool-use.md): o MCP padroniza como as tools chegam ao modelo.
- [Agentes](02-agentes.md): agentes consomem servidores MCP como fonte de ferramentas.
- [Human-in-the-loop](06-human-in-the-loop.md): pedir aprovação antes de tools que agem.
- [Busca vetorial](../02-rag/05-busca-vetorial.md): o que o projeto da etapa expõe como tool.
- [Permissões de tools](../06-seguranca/02-permissoes-de-tools.md): autorização MCP e OAuth.

## Fontes

1. Model Context Protocol — Docs (roadmap). https://modelcontextprotocol.io/
2. MCP — Specification (roadmap). https://modelcontextprotocol.io/specification/latest
3. second-brain-mcp, exemplo de servidor MCP (roadmap). Yudi Ganeko. https://github.com/YudiG12/second-brain-mcp
4. Build an MCP server. Model Context Protocol. https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server.md
