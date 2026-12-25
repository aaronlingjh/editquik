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

## Remotion Motion Graphics

EditQuik includes **Remotion** (`remotion/Root.jsx`) with 4 built-in 9:16 motion-graphics compositions: `KineticHook`, `LowerThird`, `PriceDrop`, and `WordCaptions`.

```bash
# List available compositions
npm run remotion:compositions

# Open interactive Remotion Studio preview
npm run remotion:studio

# Render a composition to MP4
npm run remotion:render -- KineticHook output/hook.mp4 --props='{"title":"NEW DROP","subtitle":"Live now"}'
```

Via the EditQuik MCP server / HTTP bridge (`:3789`):
- MCP tool: `editquik_render_remotion` (`compositionId`, `outputName`, `props`, `transparent`)
- HTTP API: `GET /api/remotion/compositions` and `POST /api/remotion/render`

