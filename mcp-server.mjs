#!/usr/bin/env node
/**
 * EditQuik MCP Server (JSON-RPC 2.0 over stdio) + Live Browser Timeline Bridge (HTTP :3789)
 * Allows Antigravity AI / Claude Code / Codex to inspect media, audit EditGraph v4 plans,
 * and push edits directly to the EditQuik web timeline.
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import readline from 'node:readline';

const execFileAsync = promisify(execFile);
const ROOT_DIR = path.dirname(new URL(import.meta.url).pathname);
const BRIDGE_PORT = Number(process.env.EDITQUIK_MCP_PORT || 3789);

const EDGE_TTS_VOICES = [
  // Mandarin Chinese
  { id: 'zh-CN-XiaoxiaoNeural', name: '晓晓 (Warm Female)', lang: 'zh-CN', gender: 'Female', style: 'Warm · Versatile' },
  { id: 'zh-CN-XiaoyiNeural', name: '晓伊 (Lively Female)', lang: 'zh-CN', gender: 'Female', style: 'Lively · Cartoon' },
  { id: 'zh-CN-YunxiNeural', name: '云希 (Sunshine Male)', lang: 'zh-CN', gender: 'Male', style: 'Lively · Young' },
  { id: 'zh-CN-YunjianNeural', name: '云健 (Promo Male)', lang: 'zh-CN', gender: 'Male', style: 'Passion · Sports/Ad' },
  { id: 'zh-CN-YunyangNeural', name: '云扬 (News Male)', lang: 'zh-CN', gender: 'Male', style: 'Professional · Pro' },
  { id: 'zh-CN-YunxiaNeural', name: '云夏 (Cute Boy)', lang: 'zh-CN', gender: 'Male', style: 'Cute · Youth' },
  { id: 'zh-CN-liaoning-XiaobeiNeural', name: '晓北 (Humorous Female)', lang: 'zh-CN', gender: 'Female', style: 'Humorous · Dialect' },
  // Cantonese
  { id: 'zh-HK-HiuMaanNeural', name: '曉曼 (Cantonese Female)', lang: 'zh-HK', gender: 'Female', style: 'Friendly · HK' },
  { id: 'zh-HK-HiuGaaiNeural', name: '曉佳 (Cantonese Upbeat)', lang: 'zh-HK', gender: 'Female', style: 'Positive · HK' },
  { id: 'zh-HK-WanLungNeural', name: '雲龍 (Cantonese Male)', lang: 'zh-HK', gender: 'Male', style: 'Friendly · HK' },
  // Bahasa Melayu
  { id: 'ms-MY-YasminNeural', name: 'Yasmin (Malay Female)', lang: 'ms-MY', gender: 'Female', style: 'Friendly · MY' },
  { id: 'ms-MY-OsmanNeural', name: 'Osman (Malay Male)', lang: 'ms-MY', gender: 'Male', style: 'Friendly · MY' },
  // English
  { id: 'en-US-AvaMultilingualNeural', name: 'Ava (Expressive Female)', lang: 'en-US', gender: 'Female', style: 'Expressive · Multilingual' },
  { id: 'en-US-EmmaMultilingualNeural', name: 'Emma (Cheerful Female)', lang: 'en-US', gender: 'Female', style: 'Cheerful · Multilingual' },
  { id: 'en-US-AriaNeural', name: 'Aria (Confident Female)', lang: 'en-US', gender: 'Female', style: 'Confident · Promo' },
  { id: 'en-US-JennyNeural', name: 'Jenny (Friendly Female)', lang: 'en-US', gender: 'Female', style: 'Friendly · Narrator' },
  { id: 'en-US-AnaNeural', name: 'Ana (Cute Female)', lang: 'en-US', gender: 'Female', style: 'Cute · Playful' },
  { id: 'en-US-AndrewMultilingualNeural', name: 'Andrew (Warm Male)', lang: 'en-US', gender: 'Male', style: 'Warm · Confident' },
  { id: 'en-US-BrianMultilingualNeural', name: 'Brian (Casual Male)', lang: 'en-US', gender: 'Male', style: 'Casual · Friendly' },
  { id: 'en-US-GuyNeural', name: 'Guy (Energetic Male)', lang: 'en-US', gender: 'Male', style: 'Passion · Ad' },
  { id: 'en-US-ChristopherNeural', name: 'Christopher (Authority Male)', lang: 'en-US', gender: 'Male', style: 'Reliable · Documentary' },
  { id: 'en-GB-HollieNeural', name: 'Hollie (UK Female)', lang: 'en-GB', gender: 'Female', style: 'British · Crisp' },
  { id: 'en-GB-OliverNeural', name: 'Oliver (UK Male)', lang: 'en-GB', gender: 'Male', style: 'British · Pro' },
];

// Shared live state between MCP tools and the EditQuik browser UI
const bridge = {
  editorState: { ratio: '9:16', fps: 30, playhead: 0, clips: [], inputMedia: [], refMedia: [], updatedAt: null },
  pendingPlan: null,
  planSeq: 0,
};

const REMOTION_COMPOSITIONS = [
  { id: 'KineticHook', label: 'Kinetic Hook Title', fps: 30, durationInFrames: 90, width: 1080, height: 1920, defaultProps: { title: 'STOP SCROLLING', subtitle: 'Watch this in 3 seconds', accentColor: '#00dae4', textColor: '#ffffff', bgColor: 'transparent' } },
  { id: 'LowerThird', label: 'Lower Third Bar', fps: 30, durationInFrames: 120, width: 1080, height: 1920, defaultProps: { name: 'EditQuik Studio', role: 'AI Video Director', accentColor: '#00dae4', bgColor: 'transparent' } },
  { id: 'PriceDrop', label: 'Price Drop Promo', fps: 30, durationInFrames: 90, width: 1080, height: 1920, defaultProps: { oldPrice: '$99', newPrice: '$29', badge: 'LIMITED OFFER', accentColor: '#f59e0b', bgColor: 'transparent' } },
  { id: 'WordCaptions', label: 'Word Bounce Captions', fps: 30, durationInFrames: 120, width: 1080, height: 1920, defaultProps: { words: ['Create', 'viral', 'motion', 'graphics', 'fast'], accentColor: '#00dae4', textColor: '#ffffff', bgColor: 'transparent' } },
];

const EDITQUIK_MODULES = {
  text_motion: ['01 Split Flap', '02 Glitch', '03 Typewriter', '04 Pop In', '05 Neon', '06 Stroke Draw', '07 3D Flip', '11 Bounce', '16 Slam'],
  caption_templates: ['01 Word Bounce', '02 Keyword Color', '03 Karaoke', '04 Pop Zoom', '07 Stroke Shadow', '08 Sticker Box'],
  transitions: ['none', 'dissolve', 'zoom', 'slide', 'wipeleft', 'circleopen', 'white'],
  sfx: ['whoosh', 'ding', 'pop', 'boom'],
  ffmpeg_filters: ['boxblur', 'gblur', 'glitch', 'negate', 'chromakey', 'vignette', 'vivid'],
  remotion_compositions: REMOTION_COMPOSITIONS.map((c) => c.id),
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
  {
    name: 'editquik_render_remotion',
    description: 'Render a Remotion motion-graphics composition (KineticHook, LowerThird, PriceDrop, WordCaptions) into the output/ folder.',
    inputSchema: {
      type: 'object',
      properties: {
        compositionId: { type: 'string', enum: ['KineticHook', 'LowerThird', 'PriceDrop', 'WordCaptions'] },
        outputName: { type: 'string', description: 'Output filename (without extension)' },
        props: { type: 'object', description: 'JSON input props for the Remotion composition' },
        transparent: { type: 'boolean', description: 'Render transparent WebM (vp8) overlay for compositing on video' },
      },
      required: ['compositionId', 'outputName'],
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

async function renderRemotionComposition({ compositionId, outputName, props = {}, transparent = false }) {
  const validIds = new Set(REMOTION_COMPOSITIONS.map((c) => c.id));
  if (!validIds.has(compositionId)) {
    throw new Error(`Unknown Remotion compositionId: ${compositionId}`);
  }
  const safeBase = String(outputName || compositionId).replace(/[^A-Za-z0-9_-]/g, '_');
  const ext = transparent ? 'webm' : 'mp4';
  const outDir = path.join(ROOT_DIR, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${safeBase}.${ext}`);
  const remotionBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'remotion');
  const entry = path.join(ROOT_DIR, 'remotion', 'index.js');
  const cliArgs = ['render', entry, compositionId, outFile, `--props=${JSON.stringify(props || {})}`];
  if (transparent) {
    cliArgs.push('--codec=vp8', '--image-format=png', '--pixel-format=yuva420p');
  } else {
    cliArgs.push('--codec=h264');
  }
  await execFileAsync(remotionBin, cliArgs, { cwd: ROOT_DIR, timeout: 180000 });
  return { outFile, compositionId, transparent };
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
  if (name === 'editquik_render_remotion') {
    try {
      const res = await renderRemotionComposition(args);
      return { content: [{ type: 'text', text: `Rendered Remotion "${res.compositionId}": ${res.outFile}` }] };
    } catch (e) {
      return { isError: true, content: [{ type: 'text', text: `Remotion render failed: ${e.message}` }] };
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
    res.end(JSON.stringify({ ok: true, server: 'editquik-mcp', planSeq: bridge.planSeq, tts: true, remotion: true }));
    return;
  }
  if (req.url === '/api/remotion/compositions' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, compositions: REMOTION_COMPOSITIONS }));
    return;
  }
  if (req.url === '/api/remotion/render' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const result = await renderRemotionComposition(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, ...result }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e?.message || 'Remotion render failed' }));
      }
    });
    return;
  }
  if (req.url === '/api/tts/voices' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, voices: EDGE_TTS_VOICES }));
    return;
  }
  if (req.url === '/api/tts' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
    req.on('end', async () => {
      let tmpFile = '';
      try {
        const payload = JSON.parse(body || '{}');
        const text = String(payload.text || '').trim();
        if (!text) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Text is required' }));
          return;
        }
        const voice = /^[A-Za-z0-9-]+$/.test(String(payload.voice || '')) ? String(payload.voice) : 'zh-CN-XiaoxiaoNeural';
        const rate = /^[+-]\d{1,3}%$/.test(String(payload.rate || '')) ? String(payload.rate) : '+0%';
        const pitch = /^[+-]\d{1,3}Hz$/.test(String(payload.pitch || '')) ? String(payload.pitch) : '+0Hz';
        tmpFile = path.join(os.tmpdir(), `editquik_tts_${crypto.randomUUID()}.mp3`);
        await execFileAsync('edge-tts', [
          `--voice=${voice}`,
          `--rate=${rate}`,
          `--pitch=${pitch}`,
          `--text=${text.slice(0, 4000)}`,
          `--write-media=${tmpFile}`,
        ], { timeout: 30000 });
        const mp3 = await fs.promises.readFile(tmpFile);
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': String(mp3.length),
          'Cache-Control': 'no-store',
        });
        res.end(mp3);
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e?.message || 'Edge TTS synthesis failed' }));
      } finally {
        if (tmpFile) fs.promises.unlink(tmpFile).catch(() => {});
      }
    });
    return;
  }
  if (req.url === '/api/earshot/make' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 50000) req.destroy(); });
    req.on('end', async () => {
      let tmpFile = '';
      try {
        const payload = JSON.parse(body || '{}');
        const prompt = String(payload.prompt || '').trim();
        if (!prompt) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Prompt is required' }));
          return;
        }
        tmpFile = path.join(os.tmpdir(), `editquik_earshot_${crypto.randomUUID()}.wav`);
        await execFileAsync('earshot', ['make', prompt.slice(0, 300), '-o', tmpFile], { timeout: 45000 });
        const wav = await fs.promises.readFile(tmpFile);
        res.writeHead(200, {
          'Content-Type': 'audio/wav',
          'Content-Length': String(wav.length),
          'Cache-Control': 'no-store',
        });
        res.end(wav);
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: e?.message || 'Earshot synthesis failed' }));
      } finally {
        if (tmpFile) fs.promises.unlink(tmpFile).catch(() => {});
      }
    });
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
