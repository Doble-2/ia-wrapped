import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  normalizeWrappedInput,
  sanitizePayload,
  sanitizeText,
  type PromptInvestigation,
  type PromptSuspect,
  type WrappedPayload,
} from '@ai-wrapped/core';
import { findT3AcpBase } from './scanner.js';

const require = createRequire(import.meta.url);
// Node 22 built-in SQLite (read-only mode)
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');

interface PromptRecord {
  text: string;
  words: number;
  chars: number;
  convId: string;
  title: string;
  dateStr: string;
  localIso: string;
}

interface ConvChaosRecord {
  id: string;
  title: string;
  platform: string;
  errorMessages: number;
  statusErrors: number;
}

function analyzePromptSuspects(
  prompts: PromptRecord[],
  rootConvs: ConvChaosRecord[],
): PromptInvestigation {
  if (!prompts.length) return { suspects: [] };
  const errByConv = new Map(rootConvs.map(c => [c.id, c.errorMessages + c.statusErrors]));
  const freq = new Map<string, number>();
  for (const p of prompts) {
    const key = p.text.trim().toLowerCase().slice(0, 80);
    freq.set(key, (freq.get(key) || 0) + 1);
  }

  const pickBest = (
    category: PromptSuspect['category'],
    scorer: (p: PromptRecord, convErrs: number, repeats: number) => number,
    labelFn: (p: PromptRecord, convErrs: number, repeats: number) => string,
    damageFn: (p: PromptRecord, convErrs: number, repeats: number) => string,
  ): PromptSuspect | undefined => {
    let best: { p: PromptRecord; score: number; errs: number; repeats: number } | null = null;
    for (const p of prompts) {
      const errs = errByConv.get(p.convId) || 0;
      const repeats = freq.get(p.text.trim().toLowerCase().slice(0, 80)) || 1;
      const sc = scorer(p, errs, repeats);
      if (sc > 0 && (!best || sc > best.score)) {
        best = { p, score: sc, errs, repeats };
      }
    }
    if (!best) return undefined;
    return {
      category,
      label: labelFn(best.p, best.errs, best.repeats),
      quote: best.p.text.slice(0, 260),
      timestamp: best.p.localIso ? best.p.localIso.slice(0, 16).replace('T', ' ') : best.p.dateStr || '2026',
      context: best.p.title || 'Sesión local',
      damageReport: damageFn(best.p, best.errs, best.repeats),
      score: Math.min(99, Math.max(40, Math.round(best.score))),
    };
  };

  const worst = pickBest(
    'worst',
    (p, errs, repeats) =>
      errs * 1.6 +
      (p.text.length <= 4 ? 55 : 0) +
      (repeats >= 3 ? repeats * 7 : 0) +
      (/\b(30\s+dise|no\s+funciona|destruida|romper|elimina|borra)\b/i.test(p.text) ? 35 : 0) -
      (p.words > 120 ? 15 : 0),
    (_p, errs, repeats) =>
      errs >= 20 ? 'Detonante de Caos API' : repeats >= 4 ? 'Bucle Crítico Repetido' : 'Prompt Alto Riesgo',
    (p, errs, repeats) =>
      `${errs} errores en la conversación · ${repeats}x patrón detectado · ${p.words} palabras`,
  );

  const funniest = pickBest(
    'funniest',
    p => {
      let s = 0;
      if (/(como si fuera|lunes|caf[eé]|por favor|prometo|convence|jaj|xd|lol|sin romper|a la primera)/i.test(p.text)) s += 70;
      if (/(\?{2,}|!{2,}|😀|😂|🤣|🔥|💀)/.test(p.text)) s += 20;
      if (p.words >= 4 && p.words <= 36) s += 15;
      return s;
    },
    () => 'Joyita Literal de Chat',
    p => `${p.words} palabras · tono informal detectado en historial local`,
  );

  const impatient = pickBest(
    'impatient',
    (p, errs, repeats) => {
      let s = 0;
      if (/(apurate|tardando|ya son las|como va|destruida|por completo|seguimos vivos|otra vez|esperando|responde)/i.test(p.text)) s += 72;
      if (repeats >= 3 && p.words <= 6) s += 30;
      if (errs > 0 && s > 0) s += Math.min(20, errs * 0.4);
      return s;
    },
    () => 'Paciencia en Reserva',
    (_p, errs) => `Presión directa durante sesión (${errs} errores registrados)`,
  );

  const weirdest = pickBest(
    'weirdest',
    p => {
      let s = 0;
      if (/(confetti|easter egg|huya|ascii|vidrio|desde cero|30\s+variantes|25\s+variantes)/i.test(p.text)) s += 80;
      if (p.text.length === 1) s += 65;
      return s;
    },
    () => 'Side-Quest Inesperado',
    p => `Desvío fuera de guion (${p.chars} caracteres)`,
  );

  const rawList = [worst, funniest, impatient, weirdest].filter((x): x is PromptSuspect => Boolean(x));
  const seen = new Set<string>();
  const suspects = rawList.filter(item => {
    const k = `${item.category}:${item.quote.slice(0, 48)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return { worst, funniest, impatient, weirdest, suspects };
}

interface LocalTimestamp {
  dateStr: string;
  monthStr: string;
  hour: number;
  minute: number;
  dow: number;
  utcMs: number;
  localIso: string;
}

function toOffsetTime(isoStr: string | undefined, offsetHours: number): LocalTimestamp | null {
  if (!isoStr) return null;
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return null;
  const utcMs = d.getTime();
  const shifted = new Date(utcMs + offsetHours * 3600 * 1000);
  const sign = offsetHours >= 0 ? '+' : '-';
  const absH = String(Math.abs(offsetHours)).padStart(2, '0');
  return {
    dateStr: shifted.toISOString().slice(0, 10),
    monthStr: shifted.toISOString().slice(0, 7),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    dow: shifted.getUTCDay(),
    utcMs,
    localIso: shifted.toISOString().replace('Z', `${sign}${absH}:00`),
  };
}

function cleanUserPrompt(raw: string | undefined): string {
  if (!raw) return '';
  let text = String(raw);
  const ur = text.match(/<user_request>\s*([\s\S]*?)\s*<\/user_request>/i);
  if (ur) text = ur[1];
  else {
    text = text
      .replace(/<ADDITIONAL_METADATA>[\s\S]*$/i, '')
      .replace(/<USER_SETTINGS_CHANGE>[\s\S]*$/i, '')
      .replace(/<\/?USER_REQUEST>/gi, '');
  }
  return text
    .replace(/<t3_code_instructions>[\s\S]*?<\/t3_code_instructions>/gi, '')
    .replace(/<runtime_info>[\s\S]*?<\/runtime_info>/gi, '')
    .trim();
}

function countWords(str: string): number {
  const cleaned = str.replace(/```[\s\S]*?```/g, ' ').trim();
  return cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0;
}

interface SummaryRow {
  conversation_id: string;
  title?: string;
  preview?: string;
  step_count?: number;
  parent_conversation_id?: string | null;
}

function readSummaryDb(dbPath: string): Map<string, SummaryRow> {
  if (!fs.existsSync(dbPath)) return new Map();
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db
    .prepare('SELECT conversation_id, title, preview, step_count, parent_conversation_id FROM conversation_summaries')
    .all() as unknown as SummaryRow[];
  db.close();
  return new Map(rows.map(r => [r.conversation_id, r]));
}

export interface ExtractOptions {
  homeDir?: string;
  utcOffsetHours?: number;
  timezoneLabel?: string;
  anonymousMode?: boolean;
}

export function extractLocalWrapped(options: ExtractOptions = {}): WrappedPayload {
  const homeDir = options.homeDir || os.homedir();
  const offsetHours = options.utcOffsetHours ?? -4;
  const tzLabel = options.timezoneLabel || `UTC${offsetHours >= 0 ? `+${offsetHours}` : offsetHours}`;

  const agyMeta = readSummaryDb(path.join(homeDir, '.gemini', 'antigravity', 'conversation_summaries.db'));
  const acpBase = findT3AcpBase(homeDir);
  const acpMeta = acpBase ? readSummaryDb(path.join(acpBase, 'conversation_summaries.db')) : new Map<string, SummaryRow>();

  const nativeToT3 = new Map<string, string>();
  const t3MaxTokens = new Map<string, number>();
  const t3Threads = new Map<string, { title: string; isSubagent: boolean }>();
  const t3PromptsByThread = new Map<string, Array<{ text: string; createdAt: string }>>();
  const modelStats: Record<string, { runs: number; completed: number; failed: number; interrupted: number; cancelled: number; durationMs: number }> = {};
  let t3RunsCount = 0;
  let totalT3DurationMs = 0;
  const dailyChaos: Record<string, { date: string; errorMessage: number; statusError: number; t3Failed: number; t3Interrupted: number; total: number }> = {};

  const ensureChaosDay = (d: string) => {
    if (!dailyChaos[d]) dailyChaos[d] = { date: d, errorMessage: 0, statusError: 0, t3Failed: 0, t3Interrupted: 0, total: 0 };
    return dailyChaos[d];
  };

  const t3DbPath = path.join(homeDir, '.t3', 'userdata', 'statev2.sqlite');
  if (fs.existsSync(t3DbPath)) {
    const t3Db = new DatabaseSync(t3DbPath, { readOnly: true });
    const ptRows = t3Db.prepare('SELECT thread_id, payload_json FROM orchestration_v2_projection_provider_threads').all() as unknown as Array<{ thread_id: string; payload_json: string }>;
    for (const pt of ptRows) {
      try {
        const p = JSON.parse(pt.payload_json);
        const nid = p.nativeThreadRef?.nativeId;
        if (nid) nativeToT3.set(nid, pt.thread_id);
        if (p.contextUsage?.usedTokens) {
          t3MaxTokens.set(pt.thread_id, Math.max(t3MaxTokens.get(pt.thread_id) || 0, p.contextUsage.usedTokens));
        }
      } catch {}
    }

    const turnRows = t3Db.prepare('SELECT thread_id, payload_json FROM orchestration_v2_projection_provider_turns').all() as unknown as Array<{ thread_id: string; payload_json: string }>;
    for (const tr of turnRows) {
      try {
        const p = JSON.parse(tr.payload_json);
        const nid = p.nativeTurnRef?.nativeId?.split(':')?.[0];
        if (nid && !nativeToT3.has(nid)) nativeToT3.set(nid, tr.thread_id);
      } catch {}
    }

    const thRows = t3Db.prepare('SELECT thread_id, title, payload_json FROM orchestration_v2_projection_threads').all() as unknown as Array<{ thread_id: string; title: string; payload_json: string }>;
    for (const th of thRows) {
      let isSubagent = th.thread_id.startsWith('thread:delegated-task:') || th.thread_id.startsWith('thread:subagent:');
      try {
        const p = JSON.parse(th.payload_json);
        if (p.lineage?.relationshipToParent === 'subagent') isSubagent = true;
      } catch {}
      t3Threads.set(th.thread_id, { title: th.title || '', isSubagent });
    }

    const msgRows = t3Db.prepare("SELECT thread_id, created_at, payload_json FROM orchestration_v2_projection_messages WHERE role = 'user'").all() as unknown as Array<{ thread_id: string; created_at: string; payload_json: string }>;
    for (const m of msgRows) {
      try {
        const p = JSON.parse(m.payload_json);
        if (p.createdBy !== 'user') continue;
        const arr = t3PromptsByThread.get(m.thread_id) || [];
        arr.push({ text: (p.text || '').trim(), createdAt: m.created_at });
        t3PromptsByThread.set(m.thread_id, arr);
      } catch {}
    }

    const runRows = t3Db.prepare('SELECT status, requested_at, completed_at, payload_json FROM orchestration_v2_projection_runs').all() as unknown as Array<{ status: string; requested_at: string; completed_at: string; payload_json: string }>;
    t3RunsCount = runRows.length;
    for (const r of runRows) {
      let model = 'unknown';
      try { model = JSON.parse(r.payload_json)?.modelSelection?.model || 'unknown'; } catch {}
      if (!modelStats[model]) modelStats[model] = { runs: 0, completed: 0, failed: 0, interrupted: 0, cancelled: 0, durationMs: 0 };
      modelStats[model].runs++;
      if (r.status === 'completed') modelStats[model].completed++;
      else if (r.status === 'failed') modelStats[model].failed++;
      else if (r.status === 'interrupted') modelStats[model].interrupted++;
      else if (r.status === 'cancelled') modelStats[model].cancelled++;

      const ts = toOffsetTime(r.requested_at, offsetHours);
      if (ts && (r.status === 'failed' || r.status === 'interrupted')) {
        const dc = ensureChaosDay(ts.dateStr);
        if (r.status === 'failed') dc.t3Failed++;
        else dc.t3Interrupted++;
        dc.total++;
      }

      if (r.requested_at && r.completed_at) {
        const dur = new Date(r.completed_at).getTime() - new Date(r.requested_at).getTime();
        if (dur > 0 && dur < 3600 * 1000 * 4) {
          totalT3DurationMs += dur;
          modelStats[model].durationMs += dur;
        }
      }
    }
    t3Db.close();
  }

  const brainSources = [
    { platform: 'Antigravity IDE', key: 'ide', dir: path.join(homeDir, '.gemini', 'antigravity-ide', 'brain') },
    { platform: 'Antigravity Desktop', key: 'agy', dir: path.join(homeDir, '.gemini', 'antigravity', 'brain') },
    { platform: 'Antigravity CLI', key: 'cli', dir: path.join(homeDir, '.gemini', 'antigravity-cli', 'brain') },
    ...(acpBase ? [{ platform: 'T3 Code', key: 'acp', dir: path.join(acpBase, 'brain') }] : []),
  ];

  interface ConvEntry {
    id: string;
    platform: string;
    isSubagent: boolean;
    isImageGen: boolean;
    t3ThreadId: string | null;
    title: string;
    stepsByKey: Map<string, Record<string, unknown>>;
    mdArtifacts: number;
    imgArtifacts: number;
  }

  const convMap = new Map<string, ConvEntry>();
  for (const src of brainSources) {
    if (!fs.existsSync(src.dir)) continue;
    for (const id of fs.readdirSync(src.dir)) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) continue;
      const convDir = path.join(src.dir, id);
      const fp1 = path.join(convDir, '.system_generated', 'logs', 'transcript_full.jsonl');
      const fp2 = path.join(convDir, '.system_generated', 'logs', 'transcript.jsonl');
      const fp = fs.existsSync(fp1) ? fp1 : fs.existsSync(fp2) ? fp2 : null;
      if (!fp) continue;
      const lines = fs.readFileSync(fp, 'utf8').split('\n').filter(Boolean);
      if (!lines.length) continue;

      const steps: Array<Record<string, unknown>> = [];
      for (const l of lines) {
        try { steps.push(JSON.parse(l)); } catch {}
      }
      if (!steps.length) continue;

      const meta = src.key === 'acp' ? acpMeta.get(id) : (agyMeta.get(id) || acpMeta.get(id));
      const firstTxt = String(steps[0]?.content || '');
      if (src.key === 'acp' && !nativeToT3.has(id)) {
        if (!meta?.parent_conversation_id && steps.length <= 2 && (firstTxt.includes('Generate a title') || meta?.title === '{')) continue;
      }
      const isImageGen =
        src.key === 'acp' &&
        !nativeToT3.has(id) &&
        !meta?.parent_conversation_id &&
        firstTxt.includes('<USER_REQUEST>\nGenerate ') &&
        !firstTxt.includes('<t3_code_instructions>');

      const t3Id = nativeToT3.get(id) || null;
      const t3Info = t3Id ? t3Threads.get(t3Id) : undefined;
      const isSubagent = Boolean(meta?.parent_conversation_id) || Boolean(t3Info?.isSubagent) || isImageGen;
      const canonicalId = t3Id || id;

      let md = 0;
      let img = 0;
      for (const f of fs.readdirSync(convDir)) {
        if (f.endsWith('.md') && !f.endsWith('.resolved.md')) md++;
        if (/\.(png|jpg|jpeg|webp|gif)$/i.test(f)) img++;
      }

      if (!convMap.has(canonicalId)) {
        convMap.set(canonicalId, {
          id: canonicalId,
          platform: t3Id ? 'T3 Code' : src.platform,
          isSubagent,
          isImageGen,
          t3ThreadId: t3Id,
          title: t3Info?.title || meta?.title || '',
          stepsByKey: new Map(),
          mdArtifacts: md,
          imgArtifacts: img,
        });
      } else {
        const cur = convMap.get(canonicalId)!;
        cur.mdArtifacts += md;
        cur.imgArtifacts += img;
      }

      const entry = convMap.get(canonicalId)!;
      for (const s of steps) {
        const k = `${id}|${s.step_index ?? ''}|${s.created_at ?? ''}|${s.type ?? ''}`;
        if (!entry.stepsByKey.has(k)) entry.stepsByKey.set(k, s);
      }
    }
  }

  const hourlyPrompts = new Array<number>(24).fill(0);
  const dowPrompts = new Array<number>(7).fill(0);
  const dailyStats: Record<string, { prompts: number; steps: number; toolCalls: number }> = {};
  const monthlyStats: Record<string, { prompts: number; steps: number; toolCalls: number; activeDays: Set<string> }> = {};
  const platformStats: Record<string, { rootConvs: number; subagents: number; prompts: number; steps: number; toolCalls: number }> = {};
  const toolCounts: Record<string, number> = {};
  const humanPrompts: Array<{ text: string; words: number; chars: number; convId: string; title: string; dateStr: string; localIso: string }> = [];
  const topConvs: Array<{ id: string; platform: string; title: string; stepCount: number; userPrompts: number; toolCalls: number; errorMessages: number; statusErrors: number; isSubagent: boolean }> = [];

  let totalSteps = 0;
  let totalPlanner = 0;
  let totalTools = 0;
  let totalErrors = 0;
  let totalStatusErrors = 0;
  let totalAiOutWords = 0;
  let totalThinkWords = 0;
  let totalMd = 0;
  let totalImg = 0;
  let activeDurationMs = 0;
  const countedT3 = new Set<string>();

  for (const c of convMap.values()) {
    const steps = [...c.stepsByKey.values()];
    totalMd += c.mdArtifacts;
    totalImg += c.imgArtifacts;
    if (!platformStats[c.platform]) platformStats[c.platform] = { rootConvs: 0, subagents: 0, prompts: 0, steps: 0, toolCalls: 0 };
    const pStat = platformStats[c.platform];
    if (c.isSubagent) pStat.subagents++;
    else pStat.rootConvs++;

    if (c.t3ThreadId) countedT3.add(c.t3ThreadId);

    let convPrompts = 0;
    let convTools = 0;
    let convErr = 0;
    let convStatErr = 0;
    let prevModelMs: number | null = null;

    for (const s of steps) {
      totalSteps++;
      pStat.steps++;
      const ts = toOffsetTime(s.created_at as string | undefined, offsetHours);
      if (ts) {
        if (!dailyStats[ts.dateStr]) dailyStats[ts.dateStr] = { prompts: 0, steps: 0, toolCalls: 0 };
        dailyStats[ts.dateStr].steps++;
        if (!monthlyStats[ts.monthStr]) monthlyStats[ts.monthStr] = { prompts: 0, steps: 0, toolCalls: 0, activeDays: new Set() };
        monthlyStats[ts.monthStr].steps++;
        monthlyStats[ts.monthStr].activeDays.add(ts.dateStr);

        if (s.type === 'USER_INPUT') prevModelMs = ts.utcMs;
        else if (s.source === 'MODEL' && prevModelMs !== null) {
          const gap = ts.utcMs - prevModelMs;
          if (gap > 0 && gap <= 15 * 60 * 1000) activeDurationMs += gap;
          prevModelMs = ts.utcMs;
        }
      }

      if (s.type === 'PLANNER_RESPONSE') totalPlanner++;
      if (s.type === 'ERROR_MESSAGE') {
        totalErrors++;
        convErr++;
        if (ts) {
          const dc = ensureChaosDay(ts.dateStr);
          dc.errorMessage++;
          dc.total++;
        }
      }
      if (s.status === 'ERROR') {
        totalStatusErrors++;
        convStatErr++;
        if (ts) {
          const dc = ensureChaosDay(ts.dateStr);
          dc.statusError++;
          dc.total++;
        }
      }
      if (typeof s.thinking === 'string') totalThinkWords += countWords(s.thinking);
      if (s.source === 'MODEL' && typeof s.content === 'string') totalAiOutWords += countWords(s.content);

      if (Array.isArray(s.tool_calls)) {
        for (const tc of s.tool_calls as Array<{ name?: string }>) {
          const tn = tc.name || 'unknown';
          toolCounts[tn] = (toolCounts[tn] || 0) + 1;
          totalTools++;
          convTools++;
          pStat.toolCalls++;
          if (ts) {
            dailyStats[ts.dateStr].toolCalls++;
            monthlyStats[ts.monthStr].toolCalls++;
          }
        }
      }

      if (!c.t3ThreadId && !c.isSubagent && s.type === 'USER_INPUT' && s.source === 'USER_EXPLICIT') {
        const cleaned = sanitizeText(cleanUserPrompt(s.content as string | undefined));
        if (cleaned) {
          convPrompts++;
          pStat.prompts++;
          if (ts) {
            hourlyPrompts[ts.hour]++;
            dowPrompts[ts.dow]++;
            dailyStats[ts.dateStr].prompts++;
            monthlyStats[ts.monthStr].prompts++;
          }
          humanPrompts.push({
            text: cleaned,
            words: countWords(cleaned),
            chars: cleaned.length,
            convId: c.id,
            title: c.title || cleaned.slice(0, 50),
            dateStr: ts?.dateStr || '',
            localIso: ts?.localIso || '',
          });
        }
      }
    }

    if (c.t3ThreadId && !c.isSubagent) {
      for (const m of t3PromptsByThread.get(c.t3ThreadId) || []) {
        const cleaned = sanitizeText(m.text);
        if (!cleaned) continue;
        convPrompts++;
        pStat.prompts++;
        const ts = toOffsetTime(m.createdAt, offsetHours);
        if (ts) {
          hourlyPrompts[ts.hour]++;
          dowPrompts[ts.dow]++;
          if (!dailyStats[ts.dateStr]) dailyStats[ts.dateStr] = { prompts: 0, steps: 0, toolCalls: 0 };
          dailyStats[ts.dateStr].prompts++;
          if (!monthlyStats[ts.monthStr]) monthlyStats[ts.monthStr] = { prompts: 0, steps: 0, toolCalls: 0, activeDays: new Set() };
          monthlyStats[ts.monthStr].prompts++;
          monthlyStats[ts.monthStr].activeDays.add(ts.dateStr);
        }
        humanPrompts.push({
          text: cleaned,
          words: countWords(cleaned),
          chars: cleaned.length,
          convId: c.id,
          title: c.title || cleaned.slice(0, 50),
          dateStr: ts?.dateStr || '',
          localIso: ts?.localIso || '',
        });
      }
    }

    topConvs.push({
      id: c.id,
      platform: c.platform,
      title: c.title || '(Sin título)',
      stepCount: steps.length,
      userPrompts: convPrompts,
      toolCalls: convTools,
      errorMessages: convErr,
      statusErrors: convStatErr,
      isSubagent: c.isSubagent,
    });
  }

  const activeDaysSorted = Object.keys(dailyStats).sort();
  let maxStreak = 0;
  let curStreak = 0;
  let prevMs: number | null = null;
  for (const d of activeDaysSorted) {
    const ms = new Date(`${d}T00:00:00Z`).getTime();
    curStreak = prevMs !== null && ms - prevMs === 86400000 ? curStreak + 1 : 1;
    if (curStreak > maxStreak) maxStreak = curStreak;
    prevMs = ms;
  }

  const rootConvs = topConvs.filter(c => !c.isSubagent);
  const userWords = humanPrompts.reduce((s, p) => s + p.words, 0);
  const rawPayload = normalizeWrappedInput({
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    timezone: tzLabel,
    hostUser: path.basename(homeDir),
    pro: {
      dateRange: {
        firstDate: activeDaysSorted[0] || new Date().toISOString().slice(0, 10),
        lastDate: activeDaysSorted[activeDaysSorted.length - 1] || new Date().toISOString().slice(0, 10),
        totalActiveDays: activeDaysSorted.length,
        maxStreak,
      },
      totals: {
        rootConversations: rootConvs.length,
        subagentConversations: topConvs.filter(c => c.isSubagent).length,
        humanPrompts: humanPrompts.length,
        totalSteps,
        plannerResponses: totalPlanner,
        toolCalls: totalTools,
        errorSteps: totalErrors,
        statusErrorSteps: totalStatusErrors,
        userWords,
        totalAiWords: totalAiOutWords + totalThinkWords,
        aiOutputWords: totalAiOutWords,
        aiThinkingWords: totalThinkWords,
        mdArtifacts: totalMd,
        imgArtifacts: totalImg,
        t3Runs: t3RunsCount,
        t3RunDurationMinutes: Math.round(totalT3DurationMs / 60000),
        activeAgentHours: +(activeDurationMs / 3600000).toFixed(1),
        avgPromptWords: +(userWords / Math.max(1, humanPrompts.length)).toFixed(1),
      },
      platforms: platformStats,
      t3Models: modelStats,
      hourlyPrompts,
      dowPrompts,
      monthlySummary: Object.keys(monthlyStats)
        .sort()
        .map(m => ({
          month: m,
          prompts: monthlyStats[m].prompts,
          steps: monthlyStats[m].steps,
          toolCalls: monthlyStats[m].toolCalls,
          activeDays: monthlyStats[m].activeDays.size,
        })),
      topConversationsBySteps: [...rootConvs].sort((a, b) => b.stepCount - a.stepCount).slice(0, 6),
      topTools: Object.entries(toolCounts).sort((a, b) => b[1] - a[1]).slice(0, 12),
      topicBuckets: [{ name: 'General & Builders', convs: rootConvs.length, steps: totalSteps, prompts: humanPrompts.length }],
    },
    chaos: {
      scopeSummary: {
        errorMessageSteps: totalErrors,
        stepStatusErrorCount: totalStatusErrors,
        t3FailedRuns: Object.values(modelStats).reduce((s, m) => s + m.failed, 0),
        t3InterruptedRuns: Object.values(modelStats).reduce((s, m) => s + m.interrupted, 0),
        t3ErrorItems: 0,
        totalChaosEvents: totalErrors + totalStatusErrors,
      },
      worstDays: Object.values(dailyChaos).sort((a, b) => b.total - a.total).slice(0, 5),
      worstConversations: [...rootConvs]
        .map(c => ({ id: c.id, title: c.title, platform: c.platform, errorMessages: c.errorMessages, statusErrors: c.statusErrors, total: c.errorMessages + c.statusErrors }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      catchphrases: [],
      highlights: [],
      promptInvestigation: analyzePromptSuspects(humanPrompts, rootConvs),
    },
  });

  return sanitizePayload(rawPayload, Boolean(options.anonymousMode));
}
