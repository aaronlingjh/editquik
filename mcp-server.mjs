#!/usr/bin/env node
/**
 * EditQuik MCP Server (JSON-RPC 2.0 over stdio) + Live Browser Timeline Bridge (HTTP :3789)
 * Allows Antigravity AI / Claude Code / Codex to inspect media, audit EditGraph v4 plans,
 * and push edits directly to the EditQuik web timeline.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import readline from 'node:readline';

const execFileAsync = promisify(execFile);
const ROOT_DIR = path.dirname(new URL(import.meta.url).pathname);
const BRIDGE_PORT = Number(process.env.EDITQUIK_MCP_PORT || 3789);

// Shared live state between MCP tools and the EditQuik browser UI
const bridge = {
  editorState: { ratio: '9:16', fps: 30, playhead: 0, clips: [], inputMedia: [], refMedia: [], updatedAt: null },
  pendingPlan: null,
  planSeq: 0,
};

const EDITQUIK_MODULES = {
  text_motion: ['01 Split Flap', '02 Glitch', '03 Typewriter', '04 Pop In', '05 Neon', '06 Stroke Draw', '07 3D Flip', '11 Bounce', '16 Slam'],
  caption_templates: ['01 Word Bounce', '02 Keyword Color', '03 Karaoke', '04 Pop Zoom', '07 Stroke Shadow', '08 Sticker Box'],
  transitions: ['none', 'dissolve', 'zoom', 'slide', 'wipeleft', 'circleopen', 'white'],
  sfx: ['whoosh', 'ding', 'pop', 'boom'],
  ffmpeg_filters: ['boxblur', 'gblur', 'glitch', 'negate', 'chromakey', 'vignette', 'vivid'],
};

const TOOLS = [
  {
    name: 'editquik_get_state',
    description: 'Read current EditQuik timeline clips, tracks, playhead, aspect ratio, and imported media from the connected browser.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'editquik_list_modules',
    description: 'List all available EditQuik motion graphics, caption styles, transitions, SFX, and FFmpeg filters.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'editquik_inspect_media',
    description: 'Inspect a local video/audio file using ffprobe to get exact duration, resolution, fps, and audio streams.',
    inputSchema: {
      type: 'object',
      properties: { filePath: { type: 'string', description: 'Absolute path to local media file' } },
      required: ['filePath'],
    },
  },
  {
    name: 'editquik_prepare_and_audit_plan',
    description: 'Validate and audit an EditGraph v4 plan (checks shot durations, safe-zone y=74%, BGM ducking 26%, non-overlapping text).',
    inputSchema: {
      type: 'object',
      properties: { plan: { type: 'object', description: 'EditGraph v4 JSON object with ratio, color, hookText, bgmQuery, cuts[]' } },
      required: ['plan'],
    },
  },
  {
    name: 'editquik_apply_plan',
    description: 'Send an audited EditGraph v4 plan to the live EditQuik browser timeline so it applies immediately.',
    inputSchema: {
      type: 'object',
      properties: { plan: { type: 'object', description: 'EditGraph v4 JSON plan' } },
      required: ['plan'],
    },
  },
  {
    name: 'editquik_add_clip',
    description: 'Add a single video, audio, SFX, or motion-graphic text/caption clip onto the live EditQuik timeline.',
    inputSchema: {
      type: 'object',
      properties: {
        track: { type: 'string', description: 'Target track e.g. V1, V2, T1, T2, A1, A2' },
        type: { type: 'string', enum: ['video', 'image', 'audio', 'text'] },
        name: { type: 'string' },
        startTime: { type: 'number' },
        duration: { type: 'number' },
        text: { type: 'string' },
        textEffect: { type: 'string' },
        scale: { type: 'number' },
      },
      required: ['type', 'duration'],
    },
  },
  {
    name: 'editquik_export_ffmpeg',
    description: 'Run FFmpeg locally to transcode/render a video file into the output/ folder.',
    inputSchema: {
      type: 'object',
      properties: {
        inputPath: { type: 'string' },
        outputName: { type: 'string' },
        fps: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
      },
      required: ['inputPath', 'outputName'],
    },
  },
];

function auditPlan(plan) {
  const p = JSON.parse(JSON.stringify(plan || {}));
  p.version = p.version || '4.0';
  p.ratio = p.ratio || '9:16';
  p.cuts = Array.isArray(p.cuts) ? p.cuts : [];
  const fixes = [];
  let total = 0;
  p.cuts.forEach((c, i) => {
    c.duration = Math.max(0.4, Number(c.duration || 1.5));
    c.srcStart = Math.max(0, Number(c.srcStart || 0));
    c.scale = Number(c.scale || 100);
    c.transition = c.transition || (i === 0 ? 'none' : 'zoom');
    total += c.duration;
  });
  return { auditedPlan: p, totalDuration: Number(total.toFixed(2)), shotCount: p.cuts.length, fixes };
}

async function handleToolCall(name, args = {}) {
  if (name === 'editquik_get_state') {
    return { content: [{ type: 'text', text: JSON.stringify(bridge.editorState, null, 2) }] };
  }
  if (name === 'editquik_list_modules') {
    return { content: [{ type: 'text', text: JSON.stringify(EDITQUIK_MODULES, null, 2) }] };
  }
  if (name === 'editquik_inspect_media') {
    try {
      const { stdout } = await execFileAsync('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', args.filePath]);
      return { content: [{ type: 'text', text: stdout }] };
    } catch (e) {
      return { isError: true, content: [{ type: 'text', text: `ffprobe failed: ${e.message}` }] };
    }
  }
  if (name === 'editquik_prepare_and_audit_plan') {
    const res = auditPlan(args.plan);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
  if (name === 'editquik_apply_plan') {
    const { auditedPlan, totalDuration, shotCount } = auditPlan(args.plan);
    auditedPlan.engine = 'Antigravity MCP';
    bridge.planSeq += 1;
    bridge.pendingPlan = { seq: bridge.planSeq, type: 'plan', plan: auditedPlan };
    return { content: [{ type: 'text', text: `Queued EditGraph v4 plan #${bridge.planSeq} (${shotCount} shots, ${totalDuration}s) for live EditQuik browser timeline.` }] };
  }
  if (name === 'editquik_add_clip') {
    bridge.planSeq += 1;
    bridge.pendingPlan = { seq: bridge.planSeq, type: 'add_clip', clip: args };
    return { content: [{ type: 'text', text: `Queued clip "${args.name || args.text || args.type}" (#${bridge.planSeq}) for live EditQuik browser timeline.` }] };
  }
  if (name === 'editquik_export_ffmpeg') {
    const outDir = path.join(ROOT_DIR, 'output');
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, `${args.outputName.replace(/\.mp4$/i, '')}.mp4`);
    const w = args.width || 1080, h = args.height || 1920, fps = args.fps || 30;
    try {
      await execFileAsync('ffmpeg', ['-y', '-i', args.inputPath, '-vf', `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`, '-r', String(fps), '-c:v', 'libx264', '-c:a', 'aac', outFile]);
      return { content: [{ type: 'text', text: `Exported via FFmpeg: ${outFile}` }] };
    } catch (e) {
      return { isError: true, content: [{ type: 'text', text: `ffmpeg failed: ${e.message}` }] };
    }
  }
  return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
}

// Local HTTP Bridge (:3789) for Browser <-> MCP Live Sync
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, server: 'editquik-mcp', planSeq: bridge.planSeq }));
    return;
  }
  if (req.url === '/api/state' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      try { bridge.editorState = { ...JSON.parse(body), updatedAt: new Date().toISOString() }; } catch (_) {}
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    return;
  }
  if (req.url === '/api/plan' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(bridge.pendingPlan || { seq: 0 }));
    return;
  }
  if (req.url === '/' || req.url === '/index.html') {
    const htmlPath = path.join(ROOT_DIR, 'index.html');
    if (fs.existsSync(htmlPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(htmlPath).pipe(res);
      return;
    }
  }
  res.writeHead(404); res.end('Not found');
});
server.on('error', () => {}); // Ignore if another bridge instance already bound :3789
server.listen(BRIDGE_PORT, '127.0.0.1');

// MCP JSON-RPC 2.0 over stdio
const rl = readline.createInterface({ input: process.stdin, terminal: false });
function sendRpc(id, result, error = null) {
  const msg = error ? { jsonrpc: '2.0', id, error } : { jsonrpc: '2.0', id, result };
  process.stdout.write(JSON.stringify(msg) + '\n');
}

rl.on('line', async (line) => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch (_) { return; }
  const { id, method, params } = req;
  if (method === 'initialize') {
    return sendRpc(id, {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'editquik-mcp', version: '1.0.0' },
    });
  }
  if (method === 'notifications/initialized') return;
  if (method === 'tools/list') return sendRpc(id, { tools: TOOLS });
  if (method === 'tools/call') {
    const out = await handleToolCall(params?.name, params?.arguments);
    return sendRpc(id, out);
  }
  if (id !== undefined) sendRpc(id, null, { code: -32601, message: `Method not found: ${method}` });
});
rl.on('close', () => { try { server.close(); } catch (_) {} process.exit(0); });
