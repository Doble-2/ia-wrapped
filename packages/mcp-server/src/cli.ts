#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extractLocalWrapped, detectAiSources } from '@ai-wrapped/adapters';
import { startMcpServer } from './index.js';

const cmd = process.argv[2] || 'serve';

function installClientConfigs() {
  const home = os.homedir();
  const candidates = [
    path.join(home, '.gemini', 'config', 'mcp_config.json'),
    path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
    path.join(home, '.cursor', 'mcp.json'),
    path.join(home, '.claude.json'),
  ];

  const entry = {
    command: 'npx',
    args: ['-y', 'ai-wrapped-mcp', 'serve'],
  };

  let updated = 0;
  for (const cfgPath of candidates) {
    const dir = path.dirname(cfgPath);
    if (!fs.existsSync(dir)) continue;
    let json: Record<string, unknown> = {};
    if (fs.existsSync(cfgPath)) {
      try { json = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch {}
    }
    const mcpServers = (json.mcpServers as Record<string, unknown>) || {};
    mcpServers['ai-wrapped'] = entry;
    json.mcpServers = mcpServers;
    fs.writeFileSync(cfgPath, JSON.stringify(json, null, 2), 'utf8');
    updated++;
    console.error(`Configured ai-wrapped MCP in ${cfgPath}`);
  }
  console.log(JSON.stringify({ installedIn: updated, sources: detectAiSources().filter(s => s.exists) }, null, 2));
}

if (cmd === 'install') {
  installClientConfigs();
} else if (cmd === 'export') {
  const outArg = process.argv[3] || 'wrapped_export.json';
  const payload = extractLocalWrapped();
  fs.writeFileSync(outArg, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Exported sanitized Wrapped JSON to ${path.resolve(outArg)}`);
} else {
  startMcpServer().catch(err => {
    console.error('MCP server failed:', err);
    process.exit(1);
  });
}
