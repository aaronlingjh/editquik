# EditQuik — AI Video Editor (CapCut-Style + Antigravity MCP)

- **Firebase Live App**: https://editquik-3a18e.web.app
- **GitHub Pages Mirror**: https://aaronlingjh.github.io/editquik/

## Antigravity MCP Setup
Add this to your Antigravity `mcp_config.json` (or click **Copy MCP Config** inside **AI Pilot**):

```json
{
  "mcpServers": {
    "editquik": {
      "command": "node",
      "args": ["/home/antigravity/editquik/mcp-server.mjs"]
    }
  }
}
```
