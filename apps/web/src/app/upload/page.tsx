'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileJson,
  ShieldCheck,
  Sparkles,
  Terminal,
  Upload,
} from 'lucide-react';
import { normalizeWrappedInput, type WrappedPayload } from '@ai-wrapped/core';
import { HubShell } from '@/components/hub-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { fmt } from '@/lib/utils';

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [parsedPayload, setParsedPayload] = useState<WrappedPayload | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [handle, setHandle] = useState('dev-builder');
  const [machineLabel, setMachineLabel] = useState('Mi PC');
  const [anonymousMode, setAnonymousMode] = useState(false);
  const [includeInLeaderboard, setIncludeInLeaderboard] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  function parseJsonText(rawText: string, name: string) {
    setErrorMsg(null);
    try {
      const json = JSON.parse(rawText);
      const normalized = normalizeWrappedInput(json);
      setParsedPayload(normalized);
      setFileName(name);
      if (normalized.hostUser && normalized.hostUser !== 'dev') {
        setHandle(normalized.hostUser.toLowerCase().replace(/[^a-z0-9._-]/g, '-'));
      }
    } catch (err) {
      setParsedPayload(null);
      setErrorMsg(err instanceof Error ? err.message : 'Archivo JSON no válido para AI Wrapped.');
    }
  }

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => parseJsonText(String(reader.result || ''), file.name);
    reader.readAsText(file);
  }

  async function loadSampleFromServer(slug: string, label: string) {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/submissions/${slug}`);
      if (!res.ok) throw new Error('No se pudo cargar el ejemplo.');
      const data = await res.json();
      setParsedPayload(data.submission.payload);
      setFileName(`${slug}.json`);
      setHandle(`${data.submission.handle}-copy`);
      setMachineLabel(label);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error cargando ejemplo.');
    }
  }

  async function handlePublish() {
    if (!parsedPayload) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          handle: handle.trim() || 'anon-builder',
          machineLabel: machineLabel.trim() || 'Mi PC',
          anonymousMode,
          includeInLeaderboard,
          verifiedMcp: false,
          payload: parsedPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error publicando tu Wrapped');
      router.push(data.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error publicando');
      setSubmitting(false);
    }
  }

  const ratio = parsedPayload
    ? Math.round(parsedPayload.pro.totals.totalAiWords / Math.max(1, parsedPayload.pro.totals.userWords))
    : 0;
  const peakHour = parsedPayload
    ? parsedPayload.pro.hourlyPrompts.indexOf(Math.max(...parsedPayload.pro.hourlyPrompts))
    : 0;

  return (
    <HubShell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Subir tu AI Wrapped</h1>
            <p className="text-xs font-medium text-[#c2c1d6] sm:text-sm">
              Sube <code className="font-mono text-[#c5c4ff]">wrapped_data.json</code> o{' '}
              <code className="font-mono text-[#c5c4ff]">local_wrapped_data.json</code> generado por el MCP o CLI.
            </p>
          </div>
          <Button asChild variant="aura" size="sm">
            <Link href="/repo">
              <Terminal />
              <span>Cómo generar el JSON con MCP</span>
            </Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-[#c5c4ff]/20 bg-[#141419] p-5">
          <div
            onDragOver={e => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={e => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
              dragActive
                ? 'border-[#8fd65b] bg-[#8fd65b]/10'
                : 'border-[#c5c4ff]/40 bg-[radial-gradient(ellipse_90%_80%_at_50%_50%,rgba(98,70,234,0.16),rgba(20,20,25,0.92))]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#c5c4ff]/40 bg-[#1d1d26] text-[#c5c4ff]">
              <FileJson className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-white">
                Arrastra tu archivo JSON aquí o selecciónalo desde tu equipo
              </p>
              <p className="text-xs text-[#c2c1d6]">
                Validación estricta con Zod en navegador y servidor · 0 historiales crudos subidos
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button variant="primary" size="default" onClick={() => inputRef.current?.click()}>
                <Upload />
                <span>Elegir archivo .json</span>
              </Button>
              <Button
                variant="aura"
                size="default"
                onClick={() => loadSampleFromServer('demo-night-owl', 'Demo · Workstation')}
              >
                <Sparkles />
                <span>Cargar JSON de prueba</span>
              </Button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="mint">
              <ShieldCheck className="size-3" /> Solo métricas agregadas
            </Badge>
            <Badge variant="mint">
              <ShieldCheck className="size-3" /> Secretos redactados
            </Badge>
            <Badge variant="lavender">Modo anónimo configurable</Badge>
          </div>

          {errorMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#ff6b4a]/40 bg-[#ff6b4a]/10 px-4 py-3 text-xs font-bold text-[#ff8f73]">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Options */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#1c1c23] p-3.5">
              <label htmlFor="handle-input" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#c5c4ff]">
                Alias o Handle GitHub
              </label>
              <input
                id="handle-input"
                type="text"
                value={handle}
                onChange={e => setHandle(e.target.value)}
                disabled={anonymousMode}
                className="mt-1.5 w-full border-b border-white/20 bg-transparent pb-1 text-sm font-bold text-white outline-none focus:border-[#c5c4ff] disabled:opacity-40"
                placeholder="tu-usuario"
              />
            </div>

            <div className="rounded-xl border border-white/10 bg-[#1c1c23] p-3.5">
              <label htmlFor="machine-input" className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#c5c4ff]">
                Etiqueta de equipo
              </label>
              <input
                id="machine-input"
                type="text"
                value={machineLabel}
                onChange={e => setMachineLabel(e.target.value)}
                disabled={anonymousMode}
                className="mt-1.5 w-full border-b border-white/20 bg-transparent pb-1 text-sm font-bold text-white outline-none focus:border-[#c5c4ff] disabled:opacity-40"
                placeholder="PC Casa / Laptop Trabajo"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1c1c23] p-3.5">
              <div>
                <div className="text-xs font-extrabold text-white">Modo Anónimo</div>
                <div className="text-[11px] text-[#c2c1d6]">Oculta títulos de proyectos y alias real</div>
              </div>
              <Switch checked={anonymousMode} onCheckedChange={setAnonymousMode} aria-label="Activar modo anónimo" />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#1c1c23] p-3.5">
              <div>
                <div className="text-xs font-extrabold text-white">Entrar a Percentiles Globales</div>
                <div className="text-[11px] text-[#c2c1d6]">Permite compararte en /global y Wrapped Party</div>
              </div>
              <Switch
                checked={includeInLeaderboard}
                onCheckedChange={setIncludeInLeaderboard}
                aria-label="Participar en percentiles globales"
              />
            </div>
          </div>

          {parsedPayload && (
            <div className="mt-5 rounded-xl border border-[#8fd65b]/35 bg-[#8fd65b]/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8fd65b]">
                  <CheckCircle2 className="size-4" />
                  <span>{fileName} validado correctamente</span>
                </span>
                <span className="font-mono text-[11px] text-[#c2c1d6]">
                  {parsedPayload.pro.dateRange.firstDate} → {parsedPayload.pro.dateRange.lastDate}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="text-xl font-black text-[#c5c4ff]">{fmt(parsedPayload.pro.totals.humanPrompts)}</div>
                  <div className="text-[10.5px] font-bold text-[#c2c1d6]">Prompts</div>
                </div>
                <div>
                  <div className="text-xl font-black text-[#c5c4ff]">{fmt(parsedPayload.pro.totals.totalSteps)}</div>
                  <div className="text-[10.5px] font-bold text-[#c2c1d6]">Pasos IA</div>
                </div>
                <div>
                  <div className="text-xl font-black text-[#c5c4ff]">{ratio}x</div>
                  <div className="text-[10.5px] font-bold text-[#c2c1d6]">Ratio IA / Tú</div>
                </div>
                <div>
                  <div className="text-xl font-black text-[#c5c4ff]">{String(peakHour).padStart(2, '0')}:00</div>
                  <div className="text-[10.5px] font-bold text-[#c2c1d6]">Hora Pico</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="wrapped" size="lg" disabled={submitting} onClick={handlePublish}>
                  <span>{submitting ? 'Publicando...' : 'Publicar y generar tarjetas 9:16'}</span>
                  <ArrowRight />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </HubShell>
  );
}
