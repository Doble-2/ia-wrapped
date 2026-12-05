import Link from 'next/link';
import { ExternalLink, Trophy, Upload, Users } from 'lucide-react';
import { HubShell } from '@/components/hub-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getStorageMode, listSubmissions } from '@/lib/store';
import { fmt } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function GlobalLeaderboardPage() {
  const all = await listSubmissions();
  const publicList = all.filter(s => s.includeInLeaderboard);
  const storageMode = getStorageMode();

  const totalPrompts = publicList.reduce((s, x) => s + x.stats.prompts, 0);
  const totalSteps = publicList.reduce((s, x) => s + x.stats.steps, 0);
  const totalHours = publicList.reduce((s, x) => s + x.stats.activeHours, 0);

  return (
    <HubShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Badge variant="lavender">Comunidad 2026</Badge>
              <Badge variant={storageMode === 'supabase' ? 'mint' : 'outline'}>
                Backend: {storageMode === 'supabase' ? 'Supabase Postgres' : 'Local JSON Store'}
              </Badge>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Ranking Global &amp; Benchmarks</h1>
            <p className="text-xs font-medium text-[#c2c1d6] sm:text-sm">
              Métricas agregadas y sanitizadas subidas por MCP o archivo JSON para calcular percentiles.
            </p>
          </div>
          <Button asChild variant="wrapped" size="sm">
            <Link href="/upload">
              <Upload />
              <span>Subir el mío</span>
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#16161c] p-4">
            <div className="text-xs font-bold text-[#c2c1d6]">Perfiles en ranking</div>
            <div className="mt-1 text-2xl font-black text-[#c5c4ff]">{publicList.length}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161c] p-4">
            <div className="text-xs font-bold text-[#c2c1d6]">Prompts acumulados</div>
            <div className="mt-1 text-2xl font-black text-[#8fd65b]">{fmt(totalPrompts)}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161c] p-4">
            <div className="text-xs font-bold text-[#c2c1d6]">Pasos IA / Horas activas</div>
            <div className="mt-1 text-2xl font-black text-white">
              {fmt(totalSteps)} <span className="text-sm font-bold text-[#c2c1d6]">({totalHours.toFixed(1)}h)</span>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#141419]">
          <div className="divide-y divide-white/10">
            {publicList.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1f1f28] font-mono text-xs font-black text-[#c5c4ff]">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">@{item.handle}</span>
                      <span className="text-xs text-[#c2c1d6]">{item.machineLabel}</span>
                      {item.verifiedMcp && <Badge variant="mint">MCP</Badge>}
                      {item.isDemo && <Badge variant="coral">Demo</Badge>}
                    </div>
                    <div className="truncate text-xs text-[#a5a3bd]">
                      {item.archetype} · {item.stats.topModel}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="text-right font-mono text-xs">
                    <div className="font-black text-[#c5c4ff]">{fmt(item.stats.steps)} pasos</div>
                    <div className="text-[10.5px] text-[#c2c1d6]">
                      {fmt(item.stats.prompts)} p. · {item.stats.autonomyRatio} p/p · Pico {String(item.stats.peakHour).padStart(2, '0')}:00
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button asChild variant="aura" size="sm">
                      <Link href={`/u/${item.slug}`}>
                        <span>Ver</span>
                        <ExternalLink className="!size-3" />
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" size="icon" title="Comparar en Wrapped Party">
                      <Link href={`/party?a=demo-night-owl&b=${item.slug}`} aria-label={`Comparar con ${item.handle}`}>
                        <Users className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#c5c4ff]/20 bg-[#17171c] p-4">
          <div className="flex items-center gap-3">
            <Trophy className="size-5 text-[#f3b54a]" />
            <div className="text-xs text-[#c2c1d6]">
              ¿Quieres ver tus propios percentiles? Ejecuta el MCP local o sube tu archivo <code className="font-mono text-white">.json</code>.
            </div>
          </div>
          <Button asChild variant="primary" size="sm">
            <Link href="/upload">Subir JSON</Link>
          </Button>
        </div>
      </div>
    </HubShell>
  );
}
