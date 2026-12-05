import Link from 'next/link';
import { ArrowRight, FileWarning, Github, Terminal, Upload, Users } from 'lucide-react';
import { HubShell } from '@/components/hub-shell';
import {
  HeroWavesBackdrop,
  ThumbChaos,
  ThumbGlobal,
  ThumbInvestigate,
  ThumbParty,
  ThumbRepo,
  ThumbTopModels,
  ThumbVoice,
  ThumbYourWrapped,
} from '@/components/bento-thumbnails';
import { Button } from '@/components/ui/button';
import { listSubmissions } from '@/lib/store';
import { fmt, GITHUB_REPO_URL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function HomeHubPage() {
  const submissions = await listSubmissions();
  const primary = submissions.find(s => s.slug === 'demo-night-owl') || submissions[0];

  const shortcuts = [
    { href: `/u/${primary.slug}`, label: 'Tu Wrapped 2026', icon: <ThumbYourWrapped /> },
    { href: '/party', label: 'Wrapped Party · Comparar', icon: <ThumbParty /> },
    { href: `/investigate?slug=${primary.slug}`, label: 'Peor Prompt · Ventana Extraña', icon: <ThumbInvestigate /> },
    { href: `/u/${primary.slug}#chaos`, label: 'Modo Caos & Roast', icon: <ThumbChaos /> },
    { href: `/u/${primary.slug}#pro`, label: 'Tus Top Modelos 2026', icon: <ThumbTopModels /> },
    { href: '/upload', label: 'Subir JSON Local', icon: <ThumbVoice /> },
    { href: '/repo', label: 'MCP & Repo GitHub', icon: <ThumbRepo /> },
    { href: '/global', label: 'Top Builders Global', icon: <ThumbGlobal /> },
  ];

  return (
    <HubShell>
      <div className="flex flex-col gap-7">
        {/* 2x4 Spotify 2026 Home Hub Bento Grid */}
        <section aria-label="Accesos rápidos" className="grid grid-cols-2 gap-2.5">
          {shortcuts.map(item => (
            <Link
              key={item.label}
              href={item.href}
              className="group flex h-12 items-center gap-3 overflow-hidden rounded-lg border border-white/5 bg-[#1c1c21] pr-3 transition-colors hover:border-[#c5c4ff]/35 hover:bg-[#25252d]"
            >
              {item.icon}
              <span className="truncate text-xs font-extrabold text-[#f4f4f8] sm:text-[13px]">
                {item.label}
              </span>
            </Link>
          ))}
        </section>

        {/* Hero Feature Card with 1.5px Iridescent Border & Concentric Thermal Waves */}
        <section className="irid-border rounded-2xl p-[1.5px] shadow-[0_18px_50px_rgba(98,70,234,0.22)]">
          <div className="relative flex min-h-[248px] flex-col items-center justify-center overflow-hidden rounded-[14.5px] bg-[#141419] px-5 py-8 text-center">
            <HeroWavesBackdrop />
            <div className="relative z-10 flex max-w-xl flex-col items-center gap-3">
              <h1 className="text-3xl font-black tracking-tight text-[#b8b6ff] sm:text-4xl">
                Tu AI Wrapped 2026
              </h1>
              <p className="text-xs font-semibold leading-relaxed text-[#c9c7df] sm:text-sm">
                Ejecuta el MCP en local (0 logs crudos enviados), sube tu{' '}
                <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white">
                  wrapped.json
                </code>
                , descarga tus tarjetas 9:16 y compara tu año con otros devs.
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
                <Button asChild variant="primary" size="lg">
                  <Link href="/upload">
                    <Upload />
                    <span>Subir resultados</span>
                  </Link>
                </Button>
                <Button asChild variant="aura" size="lg">
                  <Link href="/repo">
                    <Terminal />
                    <span>Instalar MCP</span>
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg">
                  <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
                    <Github />
                    <span>GitHub</span>
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Made For You Shelf */}
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">
              Hecho para ti
            </h2>
            <span className="font-mono text-xs text-[#a5a3bd]">
              {submissions.length} perfiles de muestra · @{primary.handle}: {fmt(primary.stats.prompts)} prompts
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/party"
              className="group flex h-36 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_50%_10%,rgba(143,214,91,0.42),rgba(243,181,74,0.16)_42%,transparent_78%),#181a16] p-4 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <span className="text-xl font-black leading-tight tracking-tight text-white">
                  Wrapped
                  <br />
                  Party
                </span>
                <Users className="size-5 text-[#8fd65b]" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#d6d4ea]">
                Comparar con usuarios <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href={`/investigate?slug=${primary.slug}`}
              className="group flex h-36 flex-col justify-between overflow-hidden rounded-xl border border-[#f3b54a]/25 bg-[radial-gradient(circle_at_80%_20%,rgba(243,181,74,0.34),rgba(255,107,74,0.18)_52%,transparent_84%),#17141a] p-4 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <span className="text-xl font-black leading-tight tracking-tight text-white">
                  Peor
                  <br />
                  Prompt
                </span>
                <FileWarning className="size-5 text-[#f3b54a]" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#d6d4ea]">
                Abrir cámara extraña <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href={`/u/${primary.slug}`}
              className="group flex h-36 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_50%_90%,rgba(184,182,255,0.28),rgba(255,107,74,0.24)_48%,transparent_82%),#201718] p-4 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <span className="text-xl font-black leading-tight tracking-tight text-white">
                  Tarjetas 9:16
                  <br />
                  &amp; PNG
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#c5c4ff]">
                  @{primary.handle}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#d6d4ea]">
                Abrir y descargar en PNG <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/global"
              className="group flex h-36 flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_80%_15%,rgba(79,209,197,0.36),rgba(98,70,234,0.24)_52%,transparent_84%),#151722] p-4 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between">
                <span className="text-xl font-black leading-tight tracking-tight text-white">
                  Percentiles
                  <br />
                  Globales
                </span>
                <span className="rounded-full bg-[#4fd1c5]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#4fd1c5]">
                  Comunidad
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#d6d4ea]">
                Ver ranking y benchmarks <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </section>
      </div>
    </HubShell>
  );
}
