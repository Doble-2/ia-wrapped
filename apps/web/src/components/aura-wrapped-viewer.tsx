'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { domToPng } from 'modern-screenshot';
import { Check, Copy, Download, FileWarning, Flame, Sparkles, Trophy, Users } from 'lucide-react';
import type { PercentileBreakdown, SubmissionSummary } from '@ai-wrapped/core';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fmt, fmtK } from '@/lib/utils';

function MiniAuraPrismLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#1b1a28" stroke="#c5c4ff" strokeWidth="1.6" />
      <path d="M12 5.2 15.2 12 12 18.8 8.8 12Z" fill="#8fd65b" />
      <circle cx="12" cy="12" r="2.1" fill="#121218" />
    </svg>
  );
}

function CardFooter({ label }: { label: string }) {
  return (
    <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-2">
      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-[#f4f4f8]">
        <MiniAuraPrismLogo />
        <span>AI Wrapped</span>
      </span>
      <span className="font-mono text-[8.5px] font-extrabold tracking-wider text-[#c2c1d6]">{label}</span>
    </div>
  );
}

export function AuraWrappedViewer({
  submission,
  percentiles,
}: {
  submission: SubmissionSummary;
  percentiles: PercentileBreakdown;
}) {
  const spreadRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hoveredHour, setHoveredHour] = useState<string | null>(null);

  const { payload, stats } = submission;
  const { pro, chaos } = payload;
  const t = pro.totals;

  async function downloadPng(node: HTMLElement | null, filename: string, key: string) {
    if (!node) return;
    setDownloading(key);
    try {
      const url = await domToPng(node, { backgroundColor: '#0a0a0e', scale: 3 });
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
    } finally {
      setDownloading(null);
    }
  }

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const maxHourVal = Math.max(...pro.hourlyPrompts, 1);

  return (
    <div className="flex flex-col gap-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#c5c4ff]/20 bg-[#141419] p-4 sm:p-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lavender">@{submission.handle}</Badge>
            <Badge variant="outline">{submission.machineLabel}</Badge>
            {submission.verifiedMcp && <Badge variant="mint">MCP Verificado</Badge>}
            {submission.anonymousMode && <Badge variant="amber">Modo Anónimo</Badge>}
            {submission.isDemo && <Badge variant="coral">Benchmark Demo</Badge>}
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{submission.archetype}</h1>
          <p className="text-xs font-medium text-[#c2c1d6]">
            {pro.dateRange.firstDate} → {pro.dateRange.lastDate} · {pro.dateRange.totalActiveDays} días activos · Racha máx{' '}
            {pro.dateRange.maxStreak}d
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="wrapped"
            size="sm"
            disabled={downloading === 'spread'}
            onClick={() => downloadPng(spreadRef.current, `${submission.slug}-4cards.png`, 'spread')}
          >
            <Download />
            <span>{downloading === 'spread' ? 'Renderizando PNG...' : 'Descargar 4-Cards PNG'}</span>
          </Button>
          <Button variant="aura" size="sm" onClick={handleCopyLink}>
            {copied ? <Check className="text-[#8fd65b]" /> : <Copy />}
            <span>{copied ? 'Link copiado' : 'Compartir link'}</span>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/party?a=${submission.slug}`}>
              <Users />
              <span>Comparar</span>
            </Link>
          </Button>
          <Button asChild variant="chaos" size="sm">
            <Link href={`/investigate?slug=${submission.slug}`}>
              <FileWarning />
              <span>Peor Prompt</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Global Percentiles Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Autonomía IA', pct: `Top ${percentiles.autonomyTopPct}%`, sub: `${stats.autonomyRatio} pasos/prompt` },
          { label: 'Nocturnidad', pct: `Top ${percentiles.nightTopPct}%`, sub: `${stats.nightPct}% tras 18:00` },
          { label: 'Ratio IA / Tú', pct: `Top ${percentiles.ratioTopPct}%`, sub: `${stats.aiHumanRatio}x palabras` },
          { label: 'Superviviente Caos', pct: `Top ${percentiles.chaosTopPct}%`, sub: `${stats.chaosEvents} eventos` },
        ].map(item => (
          <div
            key={item.label}
            className="rounded-xl border border-[#c5c4ff]/18 bg-[#16161c] p-3.5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-[#c2c1d6]">
              <span>{item.label}</span>
              <Trophy className="size-3.5 text-[#8fd65b]" />
            </div>
            <div className="mt-1 text-xl font-black tracking-tight text-[#c5c4ff]">{item.pct}</div>
            <div className="font-mono text-[10px] text-[#8fd65b]">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* 4-Card 9:16 Spotify for Artists Showcase Spread */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black tracking-tight text-white">Tarjetas 9:16 listas para Stories</h2>
          <span className="font-mono text-[11px] text-[#c2c1d6]">Haz clic en ↓ de cada tarjeta para exportarla sola</span>
        </div>

        <div ref={spreadRef} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Thermal Globe + Top Projects */}
          <div className="flex flex-col gap-2">
            <div
              ref={el => { cardRefs.current[0] = el; }}
              className="aura-card-bg relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-[#c5c4ff]/20 p-3.5 shadow-xl"
            >
              <svg className="pointer-events-none absolute inset-x-0 top-0 h-36 w-full" viewBox="0 0 260 140" preserveAspectRatio="xMidYMax slice">
                <defs>
                  <radialGradient id="u-g1" cx="45%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#f3b54a" />
                    <stop offset="45%" stopColor="#8fd65b" />
                    <stop offset="80%" stopColor="#4fd1c5" />
                    <stop offset="100%" stopColor="#3b2d98" stopOpacity="0" />
                  </radialGradient>
                  <filter id="u-b1"><feGaussianBlur stdDeviation="5" /></filter>
                </defs>
                <circle cx="130" cy="12" r="118" fill="#14141b" stroke="#a7a4ff" strokeOpacity="0.3" strokeWidth="2" />
                <g filter="url(#u-b1)">
                  <ellipse cx="78" cy="48" rx="68" ry="44" fill="url(#u-g1)" opacity="0.9" />
                  <ellipse cx="182" cy="76" rx="58" ry="38" fill="url(#u-g1)" opacity="0.85" />
                </g>
              </svg>
              <div className="relative z-10 flex justify-center">
                <span className="rounded border border-white/45 bg-[#141419]/60 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-widest">
                  {submission.handle}
                </span>
              </div>
              <div className="relative z-10 mt-14 flex flex-1 flex-col justify-end pb-3 text-center">
                <div className="mb-1.5 text-xs font-bold text-white">Top proyectos</div>
                <div className="divide-y divide-dotted divide-white/25">
                  {pro.topConversationsBySteps.slice(0, 3).map(c => (
                    <div key={c.id} className="py-2">
                      <div className="truncate text-xs font-extrabold text-white">{c.displayTitle || c.title}</div>
                      <div className="text-[10px] text-[#c2c1d6]">{fmt(c.stepCount)} pasos · {c.platform}</div>
                    </div>
                  ))}
                </div>
              </div>
              <CardFooter label="MODO PRO" />
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={downloading === 'c0'}
              onClick={() => downloadPng(cardRefs.current[0], `${submission.slug}-proyectos.png`, 'c0')}
            >
              <Download />
              <span>Descargar Card #1</span>
            </Button>
          </div>

          {/* Card 2: Waves + Medallion + 2x2 Lavender KPIs */}
          <div className="flex flex-col gap-2">
            <div
              ref={el => { cardRefs.current[1] = el; }}
              className="aura-card-bg relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-[#c5c4ff]/20 p-3.5 shadow-xl"
            >
              <svg className="pointer-events-none absolute inset-x-0 top-0 h-48 w-full" viewBox="0 0 260 190" preserveAspectRatio="xMidYMin slice">
                <defs>
                  <linearGradient id="u-w1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3b2d98" />
                    <stop offset="35%" stopColor="#4fd1c5" />
                    <stop offset="65%" stopColor="#8fd65b" />
                    <stop offset="100%" stopColor="#b8b6ff" />
                  </linearGradient>
                  <filter id="u-wb"><feGaussianBlur stdDeviation="4" /></filter>
                </defs>
                <g filter="url(#u-wb)" opacity="0.88">
                  <path d="M-20,30 C40,-10 100,85 165,25 C215,-18 265,35 280,10 L280,85 C235,110 195,55 140,95 C85,135 25,75 -20,105 Z" fill="url(#u-w1)" opacity="0.55" />
                  <path d="M-20,75 C35,45 95,135 160,80 C215,35 250,95 280,65 L280,140 C225,155 185,105 130,145 C75,180 20,120 -20,145 Z" fill="url(#u-w1)" opacity="0.45" />
                </g>
              </svg>
              <div className="relative z-10 mt-8 flex justify-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#c5c4ff]/55 bg-[radial-gradient(circle_at_35%_30%,#2a2842,#15151b_72%)] shadow-[0_0_28px_rgba(197,196,255,0.28)]">
                  <span className="text-4xl font-black tracking-tighter text-[#c5c4ff]">26</span>
                </div>
              </div>
              <div className="relative z-10 flex flex-1 flex-col justify-end gap-3 pb-2 text-center">
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-white">TU AÑO EN IA</div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-3">
                  <div>
                    <div className="text-2xl font-black leading-none tracking-tight text-[#c5c4ff]">{fmt(t.humanPrompts)}</div>
                    <div className="mt-1 text-[10px] font-bold text-white">Prompts</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black leading-none tracking-tight text-[#c5c4ff]">{t.activeAgentHours}h</div>
                    <div className="mt-1 text-[10px] font-bold text-white">Activas</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black leading-none tracking-tight text-[#c5c4ff]">{fmtK(t.totalSteps)}</div>
                    <div className="mt-1 text-[10px] font-bold text-white">Pasos IA</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black leading-none tracking-tight text-[#c5c4ff]">{fmtK(t.toolCalls)}</div>
                    <div className="mt-1 text-[10px] font-bold text-white">Tool calls</div>
                  </div>
                </div>
              </div>
              <CardFooter label="AI WRAPPED" />
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={downloading === 'c1'}
              onClick={() => downloadPng(cardRefs.current[1], `${submission.slug}-kpis.png`, 'c1')}
            >
              <Download />
              <span>Descargar Card #2</span>
            </Button>
          </div>

          {/* Card 3: Radial Burst + Stacked Big Lavender Stats */}
          <div className="flex flex-col gap-2">
            <div
              ref={el => { cardRefs.current[2] = el; }}
              className="aura-card-bg relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-[#c5c4ff]/20 p-3.5 shadow-xl"
            >
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 260 380" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="u-r1" x1="50%" y1="0%" x2="50%" y2="100%">
                    <stop offset="0%" stopColor="#8fd65b" stopOpacity="0.72" />
                    <stop offset="45%" stopColor="#6246ea" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#17171c" stopOpacity="0" />
                  </linearGradient>
                  <filter id="u-rb"><feGaussianBlur stdDeviation="7" /></filter>
                </defs>
                <g filter="url(#u-rb)">
                  <polygon points="130,185 10,-20 75,-20" fill="url(#u-r1)" />
                  <polygon points="130,185 185,-20 250,-20" fill="url(#u-r1)" />
                  <polygon points="130,185 255,400 175,400" fill="url(#u-r1)" />
                  <polygon points="130,185 65,400 -10,400" fill="url(#u-r1)" />
                  <ellipse cx="205" cy="112" rx="14" ry="38" transform="rotate(24 205 112)" fill="#f3b54a" opacity="0.65" />
                </g>
              </svg>
              <div className="relative z-10 flex justify-center">
                <span className="rounded border border-white/45 bg-[#141419]/60 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-widest">
                  RITMO &amp; ESCALA
                </span>
              </div>
              <div className="relative z-10 flex flex-1 flex-col justify-center gap-5 text-center">
                <div>
                  <div className="text-4xl font-black leading-none tracking-tight text-[#c5c4ff]">
                    {String(stats.peakHour).padStart(2, '0')}:00
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-white">Hora pico</div>
                </div>
                <div>
                  <div className="text-4xl font-black leading-none tracking-tight text-[#c5c4ff]">{stats.nightPct}%</div>
                  <div className="mt-1 text-[11px] font-bold text-white">Actividad nocturna</div>
                </div>
                <div>
                  <div className="text-4xl font-black leading-none tracking-tight text-[#c5c4ff]">{stats.aiHumanRatio}x</div>
                  <div className="mt-1 text-[11px] font-bold text-white">Ratio palabras IA/Tú</div>
                </div>
              </div>
              <CardFooter label={payload.timezone} />
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={downloading === 'c2'}
              onClick={() => downloadPng(cardRefs.current[2], `${submission.slug}-ritmo.png`, 'c2')}
            >
              <Download />
              <span>Descargar Card #3</span>
            </Button>
          </div>

          {/* Card 4: Edge Thermal Blobs + Chaos Highlight */}
          <div className="flex flex-col gap-2">
            <div
              ref={el => { cardRefs.current[3] = el; }}
              className="aura-card-chaos-bg relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-[#f3b54a]/35 p-3.5 shadow-xl"
            >
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 260 380" preserveAspectRatio="none">
                <defs>
                  <filter id="u-bb"><feGaussianBlur stdDeviation="10" /></filter>
                </defs>
                <g filter="url(#u-bb)" opacity="0.8">
                  <ellipse cx="-8" cy="165" rx="46" ry="58" fill="#ff6b4a" />
                  <ellipse cx="14" cy="245" rx="42" ry="48" fill="#c084fc" />
                  <ellipse cx="268" cy="145" rx="48" ry="62" fill="#f3b54a" />
                </g>
              </svg>
              <div className="relative z-10 flex justify-center">
                <span className="rounded border border-[#f3b54a]/60 bg-[#141419]/60 px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-widest text-[#f3b54a]">
                  MODO CAOS
                </span>
              </div>
              <div className="relative z-10 flex flex-1 flex-col justify-center gap-2.5 text-center">
                <div className="text-[10.5px] font-bold text-[#c2c1d6]">Eventos de caos reales</div>
                <div className="text-sm font-black text-white">{chaos?.errorBurst?.title || 'Supervivencia en logs'}</div>
                <div className="rounded-lg border border-[#f3b54a]/40 bg-[#101016]/85 p-2.5">
                  <div className="text-[10.5px] font-semibold leading-snug text-white">
                    {chaos?.highlights[0]?.quote || `${stats.chaosEvents} errores registrados y superados`}
                  </div>
                  <div className="mt-1 font-mono text-[10px] font-bold text-[#ff6b4a]">
                    {chaos?.scopeSummary.errorMessageSteps || 0} ERROR_MSG · {chaos?.scopeSummary.stepStatusErrorCount || 0} fallos
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-white">Total acumulado</div>
                  <div className="text-4xl font-black leading-none tracking-tight text-[#f3b54a]">{stats.chaosEvents}</div>
                  <div className="mt-1 text-[10px] text-[#c2c1d6]">Top {percentiles.chaosTopPct}% comunidad</div>
                </div>
              </div>
              <CardFooter label="ROAST VERIFICADO" />
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={downloading === 'c3'}
              onClick={() => downloadPng(cardRefs.current[3], `${submission.slug}-caos.png`, 'c3')}
            >
              <Download />
              <span>Descargar Card #4</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Deep-Dive Interactive Tabs (Pro vs. Caos) */}
      <Tabs defaultValue="pro" className="w-full">
        <TabsList>
          <TabsTrigger value="pro">
            <Sparkles className="size-3.5" />
            <span>Análisis Pro</span>
          </TabsTrigger>
          <TabsTrigger value="chaos" className="data-[state=active]:bg-[#f3b54a]">
            <Flame className="size-3.5" />
            <span>Modo Caos / Roast</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pro" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* 24h Rhythm Interactive Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#141419] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-white">Ritmo 24 horas</h3>
              <span className="font-mono text-[11px] text-[#c5c4ff]">
                {hoveredHour || `Pico: ${String(stats.peakHour).padStart(2, '0')}:00`}
              </span>
            </div>
            <div className="flex h-36 items-end gap-1 pt-4">
              {pro.hourlyPrompts.map((v, h) => {
                const pct = Math.max(4, Math.round((v / maxHourVal) * 100));
                const isPeak = h === stats.peakHour;
                const isNight = h >= 22 || h < 6;
                return (
                  <button
                    key={h}
                    type="button"
                    onMouseEnter={() => setHoveredHour(`${String(h).padStart(2, '0')}:00 — ${fmt(v)} prompts`)}
                    onFocus={() => setHoveredHour(`${String(h).padStart(2, '0')}:00 — ${fmt(v)} prompts`)}
                    aria-label={`${h}h: ${v} prompts`}
                    style={{ height: `${pct}%` }}
                    className={`flex-1 rounded-full transition-opacity hover:opacity-100 ${
                      isPeak ? 'bg-[#f3b54a]' : isNight ? 'bg-[#8fd65b]/80' : 'bg-[#c5c4ff]/80'
                    }`}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-[#c2c1d6]">
              <span>00h</span>
              <span>06h</span>
              <span>12h</span>
              <span>18h</span>
              <span>23h</span>
            </div>
          </div>

          {/* Models & Topics */}
          <div className="rounded-2xl border border-white/10 bg-[#141419] p-5">
            <h3 className="mb-3 text-base font-black text-white">Modelos y Tópicos</h3>
            <div className="flex flex-col gap-2.5">
              {Object.entries(pro.t3Models)
                .sort((a, b) => b[1].runs - a[1].runs)
                .slice(0, 4)
                .map(([model, info]) => (
                  <div key={model} className="flex items-center justify-between border-b border-dotted border-white/15 pb-2 text-xs">
                    <span className="font-bold text-white">{model}</span>
                    <span className="font-mono font-bold text-[#c5c4ff]">
                      {fmt(info.runs)} runs · {(info.durationMs / 3600000).toFixed(1)}h
                    </span>
                  </div>
                ))}
              {pro.topicBuckets.slice(0, 3).map(tb => (
                <div key={tb.name} className="flex items-center justify-between text-xs text-[#c2c1d6]">
                  <span className="truncate pr-2">{tb.name}</span>
                  <span className="font-mono font-bold text-[#8fd65b]">{fmt(tb.steps)} pasos</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="chaos" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#f3b54a]/25 bg-[#141419] p-5">
            <h3 className="mb-3 text-base font-black text-[#f3b54a]">Peores días y secuencias reales</h3>
            {chaos?.worstDays.length ? (
              <div className="flex flex-col gap-2">
                {chaos.worstDays.map(d => (
                  <div key={d.date} className="flex items-center justify-between rounded-xl bg-[#1c1c23] px-3 py-2 text-xs">
                    <span className="font-mono font-bold text-white">{d.date}</span>
                    <span className="text-[#c2c1d6]">
                      {d.errorMessage} API err · {d.statusError} fallos
                    </span>
                    <span className="font-mono font-black text-[#ff6b4a]">{d.total}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#c2c1d6]">Total eventos de caos registrados: {stats.chaosEvents}</p>
            )}
          </div>

          <div className="rounded-2xl border border-[#f3b54a]/25 bg-[#141419] p-5">
            <h3 className="mb-3 text-base font-black text-white">Hall of Fame &amp; Muletillas</h3>
            <div className="flex flex-col gap-2.5">
              {chaos?.highlights.slice(0, 3).map(h => (
                <div key={h.time + h.tag} className="rounded-xl border border-white/10 bg-[#1c1c23] p-3">
                  <div className="mb-1 flex justify-between font-mono text-[10px] font-bold">
                    <span className="text-[#f3b54a]">{h.tag}</span>
                    <span className="text-[#c2c1d6]">{h.time}</span>
                  </div>
                  <p className="text-xs font-semibold text-white">{h.quote}</p>
                </div>
              ))}
              {chaos?.catchphrases.length ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {chaos.catchphrases.slice(0, 4).map(c => (
                    <Badge key={c.label} variant="amber">
                      {c.label} · {c.count}x
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
