export function buildAiCollectorPrompt(options: { environment: string; year: number; timezone: string }): string {
  const env = (options.environment || 'Mi equipo').trim();
  const year = options.year || new Date().getFullYear();
  const tz = options.timezone || 'UTC';

  return `Actúa en modo solo lectura sobre mis logs locales para generar mi AI Wrapped ${year} (entorno: "${env}", zona horaria IANA: "${tz}").

1. Busca y lee todos los historiales locales disponibles en este equipo (sin subir nada a ningún sitio):
   - Claude Code: ~/.claude/projects/**/*.jsonl (filtra tool_result, isMeta, system/subagent)
   - Codex: ~/.codex/sessions/**/*.jsonl (response_item + event_msg item_completed; filtra contexto inyectado y subagentes)
   - T3 Code: ~/.t3/userdata/statev2.sqlite (solo lectura; mensajes createdBy='user', runs y enlaces a sesiones nativas)
   - Antigravity: ~/.gemini/antigravity*/brain/**/logs/transcript*.jsonl y ~/.t3/userdata/providers/antigravity/*/antigravity-acp/brain
   - Gemini CLI: ~/.gemini/tmp/**/chats/session-*.{jsonl,json}
   - Cursor: ~/Library/Application Support/Cursor/User/globalStorage/state.vscdb (o ~/.config/Cursor/... / %APPDATA%/Cursor/...) tabla cursorDiskKV (composerData:* y bubbleId:*, solo mensajes con fecha válida)
   - OpenCode / VS Code Copilot / Windsurf si encuentras logs locales con fecha en ${year}
   - GitHub (opcional): si \`gh auth status\` está autenticado, consulta solo \`viewer { login contributionsCollection }\` vía \`gh api graphql\`. Nunca incluyas tokens ni nombres de repositorios privados.

2. Reglas estrictas de honestidad y privacidad:
   - Cuenta únicamente registros reales del año ${year} convertidos a la zona "${tz}". Nunca inventes cifras.
   - NO incluyas texto de prompts, secretos, rutas de carpetas ni nombres de repositorios privados.
   - Deduplica prompts duplicados idénticos en la misma fecha/hora.
   - Genera \`eventIndex\` con hashes SHA-256 de 32 caracteres hex para \`id\` y \`session\`, así podré combinar este archivo con mis otras máquinas (Mac, laptop personal, empresa, VPS).

3. Escribe \`wrapped_data.json\` en la carpeta actual (y/o muéstrame el JSON válido) con exactamente esta estructura:
\`\`\`json
{
  "schemaVersion": "1.0",
  "generatedAt": "<ISO UTC>",
  "timezone": "${tz}",
  "hostUser": "dev",
  "environment": { "id": "<32 hex>", "label": "${env}" },
  "coverage": {
    "year": ${year},
    "sources": [{ "name": "Claude Code", "status": "included", "files": 0, "note": "..." }],
    "warnings": [],
    "excludedRecords": 0,
    "includesText": false,
    "method": "Lectura local asistida por IA; fecha local; sin texto de prompts."
  },
  "eventIndex": [
    { "id": "<32 hex>", "session": "<32 hex>", "source": "Claude Code", "day": "${year}-01-15", "hour": 22, "kind": "user", "words": 14, "child": false }
  ],
  "runIndex": [],
  "pro": {
    "dateRange": { "firstDate": "${year}-01-15", "lastDate": "${year}-12-01", "totalActiveDays": 0, "maxStreak": 0 },
    "totals": { "rootConversations": 0, "subagentConversations": 0, "humanPrompts": 0, "totalSteps": 0, "plannerResponses": 0, "toolCalls": 0, "errorSteps": 0, "statusErrorSteps": 0, "userWords": 0, "totalAiWords": 0, "t3Runs": 0, "t3RunDurationMinutes": 0, "avgPromptWords": 0 },
    "platforms": { "Claude Code": { "rootConvs": 0, "subagents": 0, "prompts": 0, "steps": 0, "toolCalls": 0 } },
    "t3Models": {},
    "hourlyPrompts": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    "dowPrompts": [0,0,0,0,0,0,0]
  },
  "chaos": {
    "scopeSummary": { "errorMessageSteps": 0, "stepStatusErrorCount": 0, "t3FailedRuns": 0, "t3InterruptedRuns": 0, "t3ErrorItems": 0, "totalChaosEvents": 0 },
    "catchphrases": []
  }
}
\`\`\`
Nota: \`kind\` en \`eventIndex\` solo puede ser \`"user"\`, \`"assistant"\`, \`"tool"\` o \`"error"\`, y \`phrase\` (opcional) solo una de: \`"sigue"\`, \`"dale"\`, \`"ok"\`, \`"gracias"\`, \`"no funciona"\`, \`"otra vez"\`, \`"hazlo"\`, \`"continúa"\`.`;
}

/** Extracts a JSON object even if the user pasted markdown ```json code fences from an AI chat. */
export function parsePastedWrappedJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  return JSON.parse(candidate);
}
