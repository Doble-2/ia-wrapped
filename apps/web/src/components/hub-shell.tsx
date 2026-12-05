'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  FileWarning,
  Github,
  Home,
  Search,
  Sparkles,
  Terminal,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, GITHUB_REPO_URL } from '@/lib/utils';

interface QuickResult {
  slug: string;
  handle: string;
  machineLabel: string;
  archetype: string;
}

const TOP_NAV_ITEMS = [
  { href: '/u/demo-night-owl', label: 'Tu Wrapped', match: (p: string) => p.startsWith('/u/'), accent: 'lavender' },
  { href: '/party', label: 'Wrapped Party', match: (p: string) => p.startsWith('/party'), accent: 'mint' },
  { href: '/investigate', label: 'Peor Prompt', match: (p: string) => p.startsWith('/investigate'), accent: 'amber' },
  { href: '/global', label: 'Global', match: (p: string) => p.startsWith('/global'), accent: 'lavender' },
  { href: '/repo', label: 'MCP & Repo', match: (p: string) => p.startsWith('/repo'), accent: 'lavender' },
];

export function HubShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [openSearch, setOpenSearch] = useState(false);
  const [profiles, setProfiles] = useState<QuickResult[]>([]);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setOpenSearch(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  async function ensureProfilesLoaded() {
    if (profiles.length > 0) return;
    try {
      const res = await fetch('/api/submissions');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.submissions)) setProfiles(data.submissions);
    } catch {}
  }

  const filtered = profiles.filter(p => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.handle.toLowerCase().includes(q) ||
      p.machineLabel.toLowerCase().includes(q) ||
      p.archetype.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (filtered[0]) {
      setOpenSearch(false);
      router.push(`/u/${filtered[0].slug}`);
    } else {
      setOpenSearch(false);
      router.push('/global');
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col pb-24">
      {/* Unified Obsidian + Iridescent Aura Header (no Spotify logo, Home/Casa anchored at left) */}
      <header className="sticky top-0 z-40 w-full border-b border-[#c5c4ff]/15 bg-[#0c0c12]/90 px-3 py-2.5 shadow-[0_8px_32px_rgba(8,8,14,0.6)] backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5">
          {/* Left: Home ("Casa") button + Unified Top Navigation Links */}
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              title="Casa · AI Wrapped Hub"
              aria-label="Casa · Inicio"
              className={cn(
                'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-extrabold transition-all hover:scale-[1.02]',
                pathname === '/'
                  ? 'irid-pill-bg border-transparent text-[#121216] shadow-[0_0_24px_rgba(197,196,255,0.28)]'
                  : 'border-[#c5c4ff]/25 bg-[#161621] text-[#e7e6fa] hover:border-[#c5c4ff]/60 hover:bg-[#202030]'
              )}
            >
              <Home className="size-4 shrink-0" />
              <span className="hidden sm:inline">Casa</span>
            </Link>

            <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
              {TOP_NAV_ITEMS.map(item => {
                const active = item.match(pathname);
                return (
                  <Button
                    key={item.href}
                    asChild
                    variant={active ? (item.accent === 'amber' ? 'chaos' : 'aura') : 'spotifyLink'}
                    size="sm"
                    className={cn(
                      active && item.accent !== 'amber' && 'border-[#c5c4ff]/55 bg-[#222136] text-white',
                      !active && item.accent === 'amber' && 'text-[#f3b54a] hover:bg-[#f3b54a]/10 hover:text-[#ffd27d]'
                    )}
                  >
                    <Link href={item.href}>
                      {item.accent === 'amber' && <Sparkles className="size-3.5" />}
                      <span>{item.label}</span>
                    </Link>
                  </Button>
                );
              })}
            </nav>
          </div>

          {/* Center-Right: Compact Obsidian Profile Search + Primary Upload & Avatar */}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
            <div ref={searchBoxRef} className="relative min-w-0 flex-1 max-w-[230px] sm:max-w-[270px]">
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-9 items-center gap-2 rounded-full border border-[#c5c4ff]/20 bg-[#15151f] px-3 transition-colors hover:border-[#c5c4ff]/40 focus-within:border-[#c5c4ff]/75 focus-within:bg-[#1c1b29]"
              >
                <Search className="size-4 shrink-0 text-[#b4b2cf]" />
                <input
                  type="search"
                  value={query}
                  onFocus={() => {
                    setOpenSearch(true);
                    ensureProfilesLoaded();
                  }}
                  onChange={e => {
                    setQuery(e.target.value);
                    setOpenSearch(true);
                    ensureProfilesLoaded();
                  }}
                  placeholder="Buscar perfil o demo..."
                  aria-label="Buscar perfil o demo"
                  className="w-full min-w-0 bg-transparent text-xs font-medium text-white placeholder:text-[#9c9ab8] focus:outline-none"
                />
              </form>

              {openSearch && filtered.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-2xl border border-[#c5c4ff]/25 bg-[#15151f] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.75)]">
                  {filtered.slice(0, 6).map(item => (
                    <Link
                      key={item.slug}
                      href={`/u/${item.slug}`}
                      onClick={() => setOpenSearch(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors hover:bg-[#c5c4ff]/10"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white">@{item.handle}</div>
                        <div className="truncate text-[11px] text-[#b4b2cf]">{item.machineLabel}</div>
                      </div>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-[#c5c4ff]">
                        {item.archetype.split(' ').slice(0, 2).join(' ')}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Button asChild variant="wrapped" size="sm" className="shrink-0 px-3.5 font-extrabold">
              <Link href="/upload">
                <Upload className="size-3.5" />
                <span className="hidden sm:inline">Subir JSON</span>
                <span className="sm:hidden">Subir</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="spotifyCircle"
              size="icon"
              className="hidden sm:inline-flex"
            >
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                title="Repositorio GitHub"
                aria-label="Repositorio GitHub"
              >
                <Github className="size-4" />
              </a>
            </Button>

            <Link
              href="/u/demo-night-owl"
              title="Ver Demo Showcase"
              aria-label="Perfil demo"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c5c4ff]/40 bg-[#171722] p-0.5 transition-transform hover:scale-105"
            >
              <span className="irid-pill-bg inline-flex h-full w-full items-center justify-center rounded-full text-[11px] font-black text-[#121216]">
                IA
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Workspace Container (clean obsidian canvas, no duplicated sub-bar) */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 sm:px-6">
        {children}
      </main>

      {/* Compact Mobile Bottom Dock */}
      <div className="fixed inset-x-0 bottom-3 z-40 mx-auto w-full max-w-xl px-4 md:hidden">
        <nav
          aria-label="Barra móvil"
          className="grid grid-cols-5 rounded-2xl border border-[#c5c4ff]/20 bg-[#111118]/95 px-2 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        >
          {[
            { href: '/', label: 'Casa', icon: Home, active: pathname === '/' },
            { href: '/party', label: 'Party', icon: Users, active: pathname.startsWith('/party') },
            { href: '/investigate', label: 'Extraño', icon: FileWarning, active: pathname.startsWith('/investigate') },
            { href: '/global', label: 'Global', icon: Trophy, active: pathname.startsWith('/global') },
            { href: '/repo', label: 'MCP', icon: Terminal, active: pathname.startsWith('/repo') },
          ].map(item => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] font-bold transition-colors',
                  item.active ? 'text-white' : 'text-[#9e9cb6] hover:text-white'
                )}
              >
                <Icon className={cn('size-[18px]', item.active && 'text-[#c5c4ff]')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
