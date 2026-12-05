import {
  computeArchetype,
  computeSourceHash,
  extractSubmissionStats,
  normalizeWrappedInput,
  type PromptInvestigation,
  type SubmissionSummary,
} from '@ai-wrapped/core';

interface DemoSeedConfig {
  slug: string;
  handle: string;
  machineLabel: string;
  archetypeOverride?: string;
  prompts: number;
  steps: number;
  toolCalls: number;
  activeDays: number;
  maxStreak: number;
  peakHour: number;
  nightBias: number;
  topModel: string;
  secondModel: string;
  topTopic: string;
  secondTopic: string;
  chaosEvents: number;
  catchphrases: Array<{ label: string; count: number; note: string }>;
  highlights: Array<{ tag: string; time: string; quote: string; context: string }>;
  promptInvestigation: PromptInvestigation;
}

function buildHourly(prompts: number, peakHour: number, nightBias: number): number[] {
  const arr = new Array<number>(24).fill(0).map((_, h) => {
    const isNight = h >= 19 || h <= 4;
    const base = isNight ? 0.04 + nightBias * 0.05 : 0.06 - nightBias * 0.04;
    const dist = Math.min(Math.abs(h - peakHour), 24 - Math.abs(h - peakHour));
    const wave = Math.exp(-(dist * dist) / 8) * 0.16;
    return Math.max(1, Math.round(prompts * (base + wave) * 0.45));
  });
  return arr;
}

function buildDemoProfile(cfg: DemoSeedConfig): SubmissionSummary {
  const hourly = buildHourly(cfg.prompts, cfg.peakHour, cfg.nightBias);
  const scale = hourly.reduce((a, b) => a + b, 0) || 1;
  const hourlyNormalized = hourly.map(v => Math.max(0, Math.round((v * cfg.prompts) / scale)));
  const totalDiff = cfg.prompts - hourlyNormalized.reduce((a, b) => a + b, 0);
  hourlyNormalized[cfg.peakHour] = Math.max(1, hourlyNormalized[cfg.peakHour] + totalDiff);

  const errSteps = Math.round(cfg.chaosEvents * 0.35);
  const statErrs = cfg.chaosEvents - errSteps;

  const payload = normalizeWrappedInput({
    schemaVersion: '1.0',
    generatedAt: '2026-12-03T18:00:00.000Z',
    timezone: 'America/Caracas (UTC-4)',
    hostUser: cfg.handle,
    pro: {
      dateRange: {
        firstDate: '2026-08-15',
        lastDate: '2026-12-03',
        totalActiveDays: cfg.activeDays,
        maxStreak: cfg.maxStreak,
      },
      totals: {
        rootConversations: 48,
        subagentConversations: 96,
        humanPrompts: cfg.prompts,
        totalSteps: cfg.steps,
        plannerResponses: Math.round(cfg.steps * 0.38),
        toolCalls: cfg.toolCalls,
        errorSteps: errSteps,
        statusErrorSteps: statErrs,
        userWords: cfg.prompts * 28,
        totalAiWords: cfg.prompts * 28 * 48,
        aiOutputWords: cfg.prompts * 28 * 34,
        aiThinkingWords: cfg.prompts * 28 * 14,
        mdArtifacts: 36,
        imgArtifacts: 12,
        t3Runs: 410,
        t3RunDurationMinutes: 890,
        activeAgentHours: +(cfg.steps * 0.0014).toFixed(1),
        avgPromptWords: 28,
      },
      platforms: {
        'T3 Code': { rootConvs: 26, subagents: 54, steps: Math.round(cfg.steps * 0.56), prompts: Math.round(cfg.prompts * 0.52), toolCalls: Math.round(cfg.toolCalls * 0.54) },
        'Claude Code': { rootConvs: 14, subagents: 28, steps: Math.round(cfg.steps * 0.28), prompts: Math.round(cfg.prompts * 0.30), toolCalls: Math.round(cfg.toolCalls * 0.30) },
        'Antigravity IDE': { rootConvs: 8, subagents: 14, steps: Math.round(cfg.steps * 0.16), prompts: Math.round(cfg.prompts * 0.18), toolCalls: Math.round(cfg.toolCalls * 0.16) },
      },
      t3Models: {
        [cfg.topModel]: { runs: 280, completed: 268, failed: 4, interrupted: 8, durationMs: 42800000 },
        [cfg.secondModel]: { runs: 130, completed: 124, failed: 2, interrupted: 4, durationMs: 14600000 },
      },
      hourlyPrompts: hourlyNormalized,
      dowPrompts: [
        Math.round(cfg.prompts * 0.08),
        Math.round(cfg.prompts * 0.16),
        Math.round(cfg.prompts * 0.18),
        Math.round(cfg.prompts * 0.17),
        Math.round(cfg.prompts * 0.16),
        Math.round(cfg.prompts * 0.15),
        Math.round(cfg.prompts * 0.10),
      ],
      monthlySummary: [
        { month: '2026-09', prompts: Math.round(cfg.prompts * 0.22), steps: Math.round(cfg.steps * 0.20), toolCalls: Math.round(cfg.toolCalls * 0.21), activeDays: Math.max(8, Math.round(cfg.activeDays * 0.25)) },
        { month: '2026-10', prompts: Math.round(cfg.prompts * 0.34), steps: Math.round(cfg.steps * 0.35), toolCalls: Math.round(cfg.toolCalls * 0.34), activeDays: Math.max(10, Math.round(cfg.activeDays * 0.35)) },
        { month: '2026-11', prompts: Math.round(cfg.prompts * 0.44), steps: Math.round(cfg.steps * 0.45), toolCalls: Math.round(cfg.toolCalls * 0.45), activeDays: Math.max(12, Math.round(cfg.activeDays * 0.40)) },
      ],
      topConversationsBySteps: [
        {
          id: `${cfg.slug}-conv-1`,
          platform: 'T3 Code',
          title: `Proyecto Demo · ${cfg.topTopic}`,
          displayTitle: cfg.topTopic,
          topic: cfg.topTopic,
          stepCount: Math.round(cfg.steps * 0.24),
          userPrompts: Math.round(cfg.prompts * 0.21),
          toolCalls: Math.round(cfg.toolCalls * 0.25),
        },
        {
          id: `${cfg.slug}-conv-2`,
          platform: 'Claude Code',
          title: `Refactor Demo · ${cfg.secondTopic}`,
          displayTitle: cfg.secondTopic,
          topic: cfg.secondTopic,
          stepCount: Math.round(cfg.steps * 0.16),
          userPrompts: Math.round(cfg.prompts * 0.15),
          toolCalls: Math.round(cfg.toolCalls * 0.17),
        },
      ],
      topTools: [
        ['read_file', Math.round(cfg.toolCalls * 0.32)],
        ['run_command', Math.round(cfg.toolCalls * 0.24)],
        ['edit_file', Math.round(cfg.toolCalls * 0.21)],
        ['grep_search', Math.round(cfg.toolCalls * 0.13)],
        ['write_file', Math.round(cfg.toolCalls * 0.10)],
      ],
      topicBuckets: [
        { name: cfg.topTopic, convs: 28, steps: Math.round(cfg.steps * 0.62), prompts: Math.round(cfg.prompts * 0.58) },
        { name: cfg.secondTopic, convs: 20, steps: Math.round(cfg.steps * 0.38), prompts: Math.round(cfg.prompts * 0.42) },
      ],
      linguistic: {
        politeCount: Math.round(cfg.prompts * 0.22),
        politePct: 22,
        questionCount: Math.round(cfg.prompts * 0.36),
        questionPct: 36,
        starterPhrases: { revisa: 42, explica: 31, arregla: 29, crea: 24 },
        topWords: [
          ['archivo', 94],
          ['api', 76],
          ['tests', 64],
          ['build', 51],
          ['error', 47],
        ],
        longestPrompt: {
          title: cfg.topTopic,
          dateStr: '2026-11-18',
          words: 312,
          snippet: '[Ejemplo Demo] Especificación completa de arquitectura, endpoints REST y pruebas de integración...',
        },
      },
      skillsInstalled: ['typescript-strict', 'nextjs-app-router', 'mcp-builder'],
      mcpServers: ['ia-wrapped-mcp', 'github-readonly', 'postgres-local'],
    },
    chaos: {
      scopeSummary: {
        errorMessageSteps: errSteps,
        stepStatusErrorCount: statErrs,
        t3FailedRuns: 6,
        t3InterruptedRuns: 12,
        t3ErrorItems: 4,
        totalChaosEvents: cfg.chaosEvents,
      },
      worstDays: [
        { date: '2026-11-28', errorMessage: Math.round(errSteps * 0.4), statusError: Math.round(statErrs * 0.3), t3Failed: 2, t3Interrupted: 3, total: Math.round(cfg.chaosEvents * 0.35) },
        { date: '2026-11-19', errorMessage: Math.round(errSteps * 0.25), statusError: Math.round(statErrs * 0.35), t3Failed: 1, t3Interrupted: 2, total: Math.round(cfg.chaosEvents * 0.28) },
      ],
      worstConversations: [
        {
          id: `${cfg.slug}-chaos-1`,
          title: `[Demo] ${cfg.topTopic}`,
          platform: 'T3 Code',
          errorMessages: Math.round(errSteps * 0.55),
          statusErrors: Math.round(statErrs * 0.45),
          total: Math.round(cfg.chaosEvents * 0.5),
        },
      ],
      errorBurst: {
        title: 'Demo · Ráfaga de rate limit 429',
        dateLocal: '2026-11-28 22:40 (UTC-4)',
        windowSeconds: 24,
        errorMessageCount: Math.round(errSteps * 0.45),
        totalErrorsInBurst: Math.round(errSteps * 0.55),
        promptSequence: [
          { time: '22:40:02', text: cfg.promptInvestigation.worst?.quote || '[Demo] genera 20 archivos de golpe' },
          { time: '22:40:26', text: '[Demo] se recuperó el límite ya?' },
        ],
      },
      catchphrases: cfg.catchphrases,
      highlights: cfg.highlights,
      promptInvestigation: cfg.promptInvestigation,
    },
  });

  return {
    id: `seed-${cfg.slug}`,
    slug: cfg.slug,
    handle: cfg.handle,
    machineLabel: cfg.machineLabel,
    anonymousMode: true,
    includeInLeaderboard: true,
    verifiedMcp: false,
    isDemo: true,
    year: 2026,
    archetype: cfg.archetypeOverride || computeArchetype(payload),
    sourceHash: computeSourceHash(payload),
    createdAt: '2026-12-03T18:00:00.000Z',
    stats: extractSubmissionStats(payload),
    payload,
  };
}

export function getSeedSubmissions(): SubmissionSummary[] {
  return [
    buildDemoProfile({
      slug: 'demo-night-owl',
      handle: 'demo-night-owl',
      machineLabel: 'Demo · Workstation Nocturno',
      prompts: 920,
      steps: 24800,
      toolCalls: 11200,
      activeDays: 44,
      maxStreak: 11,
      peakHour: 22,
      nightBias: 0.85,
      topModel: 'claude-opus-4-6-thinking',
      secondModel: 'gemini-4-hydrogen',
      topTopic: 'Fullstack & MCP Integrations',
      secondTopic: 'UI Systems & Dashboards',
      chaosEvents: 118,
      catchphrases: [
        { label: '«como queda ahora?»', count: 19, note: 'Demo · chequeo rápido tras cada edit' },
        { label: '«otra vez el 429»', count: 7, note: 'Demo · picos nocturnos' },
      ],
      highlights: [
        {
          tag: 'MODO PROFE DEMO',
          time: '2026-11-27 21:14',
          quote: '«[Demo] Explícame este flujo asíncrono como si fuera lunes a las 7am sin café»',
          context: 'Sesión nocturna de aprendizaje rápido (datos de prueba)',
        },
        {
          tag: 'CUOTA 429 DEMO',
          time: '2026-11-28 22:40',
          quote: '«[Demo] genera 25 variantes completas de diseño y el test suite ahora mismo»',
          context: 'Ejemplo sintético de sobrecarga en paralelo',
        },
        {
          tag: 'PACIENCIA 0% DEMO',
          time: '2026-11-15 23:05',
          quote: '«[Demo] lleva 40 segundos compilando, ¿seguimos vivos o reinicio?»',
          context: 'Checkeo en medio de un build largo',
        },
      ],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'Explosión de Cuota x25 (Demo)',
          quote: '[Demo] genera 25 variantes completas de diseño y el test suite ahora mismo',
          timestamp: '2026-11-28 22:40',
          context: 'Demo Workstation Nocturno · Simulación de burst 429',
          damageReport: 'Simulación de 24 errores en 24 segundos por exceso de paralelismo',
          score: 94,
        },
        funniest: {
          category: 'funniest',
          label: 'Humor de Madrugada (Demo)',
          quote: '[Demo] explícamelo como si fuera lunes a las 7am sin café y sin romper prod',
          timestamp: '2026-11-27 21:14',
          context: 'Demo Workstation Nocturno',
          damageReport: 'Prompt sintético de humor para demostrar la cámara forense',
          score: 90,
        },
        impatient: {
          category: 'impatient',
          label: 'Ping de Latencia (Demo)',
          quote: '[Demo] lleva 40 segundos compilando, ¿seguimos vivos o reinicio el servidor?',
          timestamp: '2026-11-15 23:05',
          context: 'Demo Build Watcher',
          damageReport: 'Impaciencia simulada en compilación de producción',
          score: 86,
        },
        weirdest: {
          category: 'weirdest',
          label: 'Easter Egg Travieso (Demo)',
          quote: '[Demo] haz que el botón de deploy huya del cursor si algún test está en rojo',
          timestamp: '2026-11-21 01:12',
          context: 'Demo Side-Quest UI',
          damageReport: 'Desvío creativo en horario de madrugada',
          score: 88,
        },
        suspects: [
          {
            category: 'worst',
            label: 'Explosión de Cuota x25 (Demo)',
            quote: '[Demo] genera 25 variantes completas de diseño y el test suite ahora mismo',
            timestamp: '2026-11-28 22:40',
            context: 'Demo Workstation Nocturno',
            damageReport: 'Burst simulado 429',
            score: 94,
          },
          {
            category: 'funniest',
            label: 'Humor de Madrugada (Demo)',
            quote: '[Demo] explícamelo como si fuera lunes a las 7am sin café y sin romper prod',
            timestamp: '2026-11-27 21:14',
            context: 'Demo Workstation Nocturno',
            damageReport: 'Ejemplo de humor dev',
            score: 90,
          },
          {
            category: 'weirdest',
            label: 'Easter Egg Travieso (Demo)',
            quote: '[Demo] haz que el botón de deploy huya del cursor si algún test está en rojo',
            timestamp: '2026-11-21 01:12',
            context: 'Demo Side-Quest UI',
            damageReport: 'Side-quest simulado',
            score: 88,
          },
          {
            category: 'impatient',
            label: 'Ping de Latencia (Demo)',
            quote: '[Demo] lleva 40 segundos compilando, ¿seguimos vivos o reinicio el servidor?',
            timestamp: '2026-11-15 23:05',
            context: 'Demo Build Watcher',
            damageReport: 'Impaciencia simulada',
            score: 86,
          },
        ],
      },
    }),
    buildDemoProfile({
      slug: 'demo-orchestrator',
      handle: 'demo-orchestrator',
      machineLabel: 'Demo · Equipo Backend & SQL',
      prompts: 1840,
      steps: 52300,
      toolCalls: 24100,
      activeDays: 68,
      maxStreak: 16,
      peakHour: 11,
      nightBias: 0.15,
      topModel: 'gemini-4-hydrogen',
      secondModel: 'claude-sonnet-4-6',
      topTopic: 'Backend APIs, SQL & CI/CD',
      secondTopic: 'MCP Servers & Automations',
      chaosEvents: 174,
      catchphrases: [
        { label: '«¿cómo va el build?»', count: 38, note: 'Demo · pregunta recurrente de mañana' },
        { label: '«solo el diff limpio»', count: 14, note: 'Demo · modo precisión' },
      ],
      highlights: [
        {
          tag: '1 CARÁCTER DEMO',
          time: '2026-11-26 15:02',
          quote: '«{»',
          context: 'Envío accidental de 1 llave en el chat (ejemplo sintético)',
        },
        {
          tag: 'NEGOCIACIÓN MCP DEMO',
          time: '2026-11-26 15:32',
          quote: '«[Demo] mcp por favor lista los endpoints, prometo no tocar las migraciones hoy»',
          context: 'Negociación amable con el servidor MCP (ejemplo demo)',
        },
        {
          tag: 'HORA DE SALIDA DEMO',
          time: '2026-10-15 17:58',
          quote: '«[Demo] ya son las 6pm, dame solo el patch que pase typecheck»',
          context: 'Cierre de sprint antes del fin de semana',
        },
      ],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'El Prompt de 1 Carácter (Demo)',
          quote: '{',
          timestamp: '2026-11-26 15:02',
          context: 'Demo Backend & SQL · Envío accidental antes de pegar JSON',
          damageReport: 'Dispara respuestas de aclaración y contexto roto en la sesión demo',
          score: 96,
        },
        funniest: {
          category: 'funniest',
          label: 'Negociación Diplomática (Demo)',
          quote: '[Demo] mcp por favor lista los endpoints, te prometo no cambiar el schema hoy',
          timestamp: '2026-11-26 15:32',
          context: 'Demo MCP Integrations',
          damageReport: 'Ejemplo de negociación diplomática con herramientas IA',
          score: 92,
        },
        impatient: {
          category: 'impatient',
          label: 'Sprint 5:58 PM (Demo)',
          quote: '[Demo] ya son las 6pm, dame solo el patch que pase los tests',
          timestamp: '2026-10-15 17:58',
          context: 'Demo CI Pipeline',
          damageReport: 'Urgencia de cierre de jornada',
          score: 89,
        },
        weirdest: {
          category: 'weirdest',
          label: 'Confetti en el Linter (Demo)',
          quote: '[Demo] lanza lluvia de confetti verde en la terminal cada vez que pase ESLint sin warnings',
          timestamp: '2026-11-29 14:15',
          context: 'Demo DX Experiment',
          damageReport: 'Prioridad cuestionable durante auditoría de código',
          score: 85,
        },
        suspects: [
          {
            category: 'worst',
            label: 'El Prompt de 1 Carácter (Demo)',
            quote: '{',
            timestamp: '2026-11-26 15:02',
            context: 'Demo Backend & SQL',
            damageReport: 'Envío incompleto',
            score: 96,
          },
          {
            category: 'funniest',
            label: 'Negociación Diplomática (Demo)',
            quote: '[Demo] mcp por favor lista los endpoints, te prometo no cambiar el schema hoy',
            timestamp: '2026-11-26 15:32',
            context: 'Demo MCP Integrations',
            damageReport: 'Diplomacia dev',
            score: 92,
          },
          {
            category: 'impatient',
            label: 'Sprint 5:58 PM (Demo)',
            quote: '[Demo] ya son las 6pm, dame solo el patch que pase los tests',
            timestamp: '2026-10-15 17:58',
            context: 'Demo CI Pipeline',
            damageReport: 'Prisa de viernes',
            score: 89,
          },
          {
            category: 'weirdest',
            label: 'Confetti en el Linter (Demo)',
            quote: '[Demo] lanza lluvia de confetti verde en la terminal cada vez que pase ESLint sin warnings',
            timestamp: '2026-11-29 14:15',
            context: 'Demo DX Experiment',
            damageReport: 'Idea random de tarde',
            score: 85,
          },
        ],
      },
    }),
    buildDemoProfile({
      slug: 'demo-claude-sprinter',
      handle: 'demo-claude-sprinter',
      machineLabel: 'Demo · Claude Code',
      prompts: 1240,
      steps: 29400,
      toolCalls: 13200,
      activeDays: 42,
      maxStreak: 9,
      peakHour: 15,
      nightBias: 0.25,
      topModel: 'claude-sonnet-4-6',
      secondModel: 'gemini-3.8-flash',
      topTopic: 'APIs Next.js & Auth',
      secondTopic: 'Middleware & Edge Routes',
      chaosEvents: 67,
      catchphrases: [{ label: '«corrige este tipo»', count: 24, note: 'Demo TypeScript strict' }],
      highlights: [],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'Bucle de Retry (Demo)',
          quote: '[Demo] arregla el build otra vez por favor',
          timestamp: '2026-12-03 15:40',
          context: 'Demo · Claude Code',
          damageReport: 'Ejemplo sintético de retry consecutivo',
          score: 78,
        },
        funniest: {
          category: 'funniest',
          label: 'Pacto de Código (Demo)',
          quote: '[Demo] prometo no tocar tailwind.config si compila a la primera',
          timestamp: '2026-12-03 16:02',
          context: 'Demo · Claude Code',
          damageReport: 'Ejemplo sintético de humor dev',
          score: 74,
        },
        suspects: [],
      },
    }),
    buildDemoProfile({
      slug: 'demo-codex-owl',
      handle: 'demo-codex-owl',
      machineLabel: 'Demo · Codex CLI',
      prompts: 820,
      steps: 18900,
      toolCalls: 8400,
      activeDays: 35,
      maxStreak: 8,
      peakHour: 23,
      nightBias: 0.78,
      topModel: 'gemini-4-hydrogen',
      secondModel: 'claude-sonnet-4-6',
      topTopic: 'Automatización CI & Infra',
      secondTopic: 'Docker & Scripts Shell',
      chaosEvents: 54,
      catchphrases: [{ label: '«sin romper nada»', count: 16, note: 'Demo script runner' }],
      highlights: [],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'Pipeline Roto (Demo)',
          quote: '[Demo] corre todo en paralelo a ver si pasa rápido',
          timestamp: '2026-12-02 23:18',
          context: 'Demo · Codex CLI',
          damageReport: 'Simulación de saturación CI',
          score: 79,
        },
        funniest: {
          category: 'funniest',
          label: 'Oración Nocturna (Demo)',
          quote: '[Demo] si este Dockerfile compila hoy me voy a dormir ya',
          timestamp: '2026-12-02 23:44',
          context: 'Demo · Codex CLI',
          damageReport: 'Humor sintético de madrugada',
          score: 76,
        },
        suspects: [],
      },
    }),
    buildDemoProfile({
      slug: 'demo-cursor-night',
      handle: 'demo-cursor-night',
      machineLabel: 'Demo · Cursor Night Shift',
      prompts: 1580,
      steps: 41200,
      toolCalls: 18600,
      activeDays: 51,
      maxStreak: 14,
      peakHour: 2,
      nightBias: 0.9,
      topModel: 'claude-opus-4-6-thinking',
      secondModel: 'claude-sonnet-4-6',
      topTopic: 'Refactors Fullstack 2AM',
      secondTopic: 'UI Components & Motion',
      chaosEvents: 89,
      catchphrases: [],
      highlights: [],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'Refactor 2:00 AM (Demo)',
          quote: '[Demo] renombra todas las variables en los 40 componentes ahora mismo',
          timestamp: '2026-12-01 02:11',
          context: 'Demo · Cursor IDE',
          damageReport: 'Simulación de refactor masivo de madrugada',
          score: 83,
        },
        funniest: {
          category: 'funniest',
          label: 'Negociación con ESLint (Demo)',
          quote: '[Demo] convence a ESLint de que ese any temporal es arte',
          timestamp: '2026-12-01 02:29',
          context: 'Demo · Cursor IDE',
          damageReport: 'Ejemplo sintético de humor 2AM',
          score: 81,
        },
        suspects: [],
      },
    }),
    buildDemoProfile({
      slug: 'demo-gemini-architect',
      handle: 'demo-gemini-architect',
      machineLabel: 'Demo · Gemini CLI',
      prompts: 690,
      steps: 27600,
      toolCalls: 12100,
      activeDays: 39,
      maxStreak: 10,
      peakHour: 10,
      nightBias: 0.1,
      topModel: 'gemini-4-hydrogen',
      secondModel: 'gemini-3.8-flash',
      topTopic: 'Diseño de Sistemas & SQL',
      secondTopic: 'Arquitectura Modular',
      chaosEvents: 41,
      catchphrases: [],
      highlights: [],
      promptInvestigation: {
        worst: {
          category: 'worst',
          label: 'Join Infinito (Demo)',
          quote: '[Demo] optimiza esta query de 9 joins sin cambiar índices',
          timestamp: '2026-11-30 10:15',
          context: 'Demo · Gemini CLI',
          damageReport: 'Simulación de restricción imposible',
          score: 75,
        },
        funniest: {
          category: 'funniest',
          label: 'Diagrama Gigante (Demo)',
          quote: '[Demo] dibuja toda la arquitectura en ASCII que quepa en una pantalla',
          timestamp: '2026-11-30 10:42',
          context: 'Demo · Gemini CLI',
          damageReport: 'Ejemplo sintético',
          score: 72,
        },
        suspects: [],
      },
    }),
  ];
}
