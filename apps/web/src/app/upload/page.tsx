'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, Check, Copy, FileJson, FolderOpen, Github, Plus, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  computeArchetype,
  extractSubmissionStats,
  mergeGitHubSnapshots,
  mergeWrappedEnvironments,
  normalizeWrappedInput,
  sanitizePayload,
  type SubmissionSummary,
  type WrappedPayload,
} from '@ai-wrapped/core';
import { HubShell } from '@/components/hub-shell';
import { AuraWrappedViewer } from '@/components/aura-wrapped-viewer';
import { buildAiCollectorPrompt, parsePastedWrappedJson } from '@/lib/ai-prompt';
import { extractBrowserJsonlLogs, type BrowserLogFile } from '@/lib/browser-extractor';
import { buildInteractiveDemoBundle } from '@/lib/demo-bundle';
import { fetchGitHubWithTokenInBrowser, GITHUB_USERNAME_RE, type GitHubSummary } from '@/lib/github-web';

interface Imported {
  id: string;
  name: string;
  payload: WrappedPayload;
  selected: boolean;
  isDemo?: boolean;
}

async function readDroppedFiles(dataTransfer: DataTransfer): Promise<File[]> {
  const items = Array.from(dataTransfer.items || []);
  const entries = items
    .map(item => (item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => Boolean(entry));

  if (!entries.length) return Array.from(dataTransfer.files);

  const collected: File[] = [];
  const walk = async (entry: FileSystemEntry, prefix = ''): Promise<void> => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
      if (prefix && !file.webkitRelativePath) {
        Object.defineProperty(file, 'webkitRelativePath', { value: `${prefix}${file.name}` });
      }
      if (/\.(json|jsonl)$/i.test(file.name)) collected.push(file);
      return;
    }
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const readAll = async (): Promise<FileSystemEntry[]> => {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) return [];
        return [...batch, ...(await readAll())];
      };
      for (const child of await readAll()) {
        await walk(child, `${prefix}${entry.name}/`);
      }
    }
  };

  for (const entry of entries) await walk(entry);
  return collected;
}

async function pickDirectoryFiles(): Promise<File[]> {
  const picker = (window as Window & { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
  if (!picker) throw new Error('Tu navegador no permite elegir carpetas directamente. Arrastra la carpeta o selecciona archivos .json/.jsonl.');
  const dirHandle = await picker();
  const collected: File[] = [];
  const walk = async (handle: FileSystemDirectoryHandle, prefix = ''): Promise<void> => {
    for await (const [name, entry] of (handle as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
      if (entry.kind === 'file' && /\.(json|jsonl)$/i.test(name)) {
        const file = await (entry as FileSystemFileHandle).getFile();
        Object.defineProperty(file, 'webkitRelativePath', { value: `${prefix}${name}` });
        collected.push(file);
      } else if (entry.kind === 'directory') {
        await walk(entry as FileSystemDirectoryHandle, `${prefix}${name}/`);
      }
    }
  };
  await walk(dirHandle, `${dirHandle.name}/`);
  return collected;
}

export default function UploadPage() {
  const input = useRef<HTMLInputElement>(null);
  const [imports, setImports] = useState<Imported[]>([]);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [envName, setEnvName] = useState('Mi Mac');
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [timezone, setTimezone] = useState('UTC');
  const [ghUser, setGhUser] = useState('');
  const [ghToken, setGhToken] = useState('');
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState('');
  const [extraGithubAccounts, setExtraGithubAccounts] = useState<GitHubSummary[]>([]);
  const [removedGithubLogins, setRemovedGithubLogins] = useState<string[]>([]);
  const [githubOnlyView, setGithubOnlyView] = useState(false);
  const [canPickFolder, setCanPickFolder] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [pastedJson, setPastedJson] = useState('');

  const aiPrompt = useMemo(
    () => buildAiCollectorPrompt({ environment: envName, year, timezone }),
    [envName, year, timezone]
  );

  const cliCommand = `git clone https://github.com/TheYisusMano/ia-wrapped.git\ncd ia-wrapped && npm install\n# En cada equipo (usa el mismo --year y --timezone):\nnpm run wrapped -- --year ${year} --environment "${envName || 'Mi Mac'}" --github --out mac.json\nnpm run wrapped -- --year ${year} --environment "Laptop empresa" --github --out empresa.json`;

  useEffect(() => {
    try {
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
    } catch {
      setTimezone('UTC');
    }
    setCanPickFolder(typeof (window as Window & { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function');
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      loadDemo();
    }
  }, []);

  function loadDemo() {
    setError('');
    setGhError('');
    setGithubOnlyView(false);
    setRemovedGithubLogins([]);
    const bundle = buildInteractiveDemoBundle();
    setImports(bundle.map(item => ({ id: crypto.randomUUID(), name: item.name, payload: item.payload, selected: true, isDemo: true })));
  }

  function resetAll() {
    setImports([]);
    setExtraGithubAccounts([]);
    setRemovedGithubLogins([]);
    setGithubOnlyView(false);
    setError('');
    setGhError('');
  }

  function upsertGithubAccount(account: GitHubSummary) {
    const key = account.login.trim().toLowerCase();
    setRemovedGithubLogins(prev => prev.filter(l => l !== key));
    setExtraGithubAccounts(prev => [...prev.filter(a => a.login.trim().toLowerCase() !== key), account]);
  }

  function removeGithubAccount(login: string) {
    const key = login.trim().toLowerCase();
    setExtraGithubAccounts(prev => {
      const next = prev.filter(a => a.login.trim().toLowerCase() !== key);
      if (!next.length) setGithubOnlyView(false);
      return next;
    });
    setRemovedGithubLogins(prev => (prev.includes(key) ? prev : [...prev, key]));
  }

  const combined = useMemo(() => {
    const selected = imports.filter(i => i.selected);
    if (!selected.length) {
      if (githubOnlyView && extraGithubAccounts.length > 0) {
        const ghMerged = mergeGitHubSnapshots(extraGithubAccounts);
        const payload = sanitizePayload(
          normalizeWrappedInput({
            schemaVersion: '1.0',
            generatedAt: new Date().toISOString(),
            timezone,
            hostUser: 'dev',
            github: ghMerged.github,
            githubAccounts: ghMerged.githubAccounts,
            coverage: {
              year,
              sources: [{ name: 'GitHub', status: 'included', files: ghMerged.githubAccounts.length, note: 'Solo cuentas de GitHub conectadas en el navegador.' }],
              warnings: ['Vista de solo GitHub. Añade archivos .json o logs .jsonl arriba cuando quieras sumar tu actividad con IA.'],
              excludedRecords: 0,
              includesText: false,
              method: 'Consulta directa de cuentas de GitHub en la web.',
            },
            pro: {
              dateRange: { firstDate: '', lastDate: '', totalActiveDays: 0, maxStreak: 0 },
              totals: { rootConversations: 0, humanPrompts: 0, totalSteps: 0, toolCalls: 0, userWords: 0, totalAiWords: 0 },
              hourlyPrompts: Array(24).fill(0),
              dowPrompts: Array(7).fill(0),
            },
          }),
          true
        );
        const submission: SubmissionSummary = {
          id: 'local',
          slug: 'local',
          handle: ghMerged.githubAccounts[0]?.login || 'builder',
          machineLabel: 'Solo GitHub',
          anonymousMode: true,
          includeInLeaderboard: false,
          verifiedMcp: false,
          isDemo: false,
          year,
          archetype: 'Builder en GitHub',
          sourceHash: 'local',
          createdAt: payload.generatedAt,
          stats: extractSubmissionStats(payload),
          payload,
        };
        return { submission, error: '', githubAccounts: ghMerged.githubAccounts };
      }
      return { submission: null, error: '', githubAccounts: extraGithubAccounts };
    }
    try {
      const merged = mergeWrappedEnvironments(selected.map(i => i.payload));
      const allDemo = selected.every(i => i.isDemo);
      const fromImports =
        allDemo && extraGithubAccounts.length > 0
          ? []
          : merged.githubAccounts?.length
            ? merged.githubAccounts
            : merged.github
              ? [merged.github]
              : [];
      const activePool = [...fromImports, ...extraGithubAccounts].filter(
        a => !removedGithubLogins.includes(a.login.trim().toLowerCase())
      );
      const ghMerged = mergeGitHubSnapshots(activePool);
      const payload: WrappedPayload = {
        ...merged,
        github: ghMerged.github,
        ...(ghMerged.githubAccounts.length ? { githubAccounts: ghMerged.githubAccounts } : { githubAccounts: undefined }),
      };
      const submission: SubmissionSummary = {
        id: 'local',
        slug: 'local',
        handle: ghMerged.githubAccounts[0]?.login || (allDemo ? 'demo-builder' : 'builder'),
        machineLabel: payload.environment?.label || 'Este equipo',
        anonymousMode: true,
        includeInLeaderboard: false,
        verifiedMcp: false,
        isDemo: allDemo && extraGithubAccounts.length === 0,
        year: payload.coverage?.year || Number(payload.pro.dateRange.lastDate.slice(0, 4)) || year,
        archetype: computeArchetype(payload),
        sourceHash: 'local',
        createdAt: payload.generatedAt,
        stats: extractSubmissionStats(payload),
        payload,
      };
      return { submission, error: '', githubAccounts: ghMerged.githubAccounts };
    } catch (e) {
      return {
        submission: null,
        error: e instanceof Error ? e.message : 'No se pudieron combinar los entornos.',
        githubAccounts: extraGithubAccounts,
      };
    }
  }, [imports, extraGithubAccounts, removedGithubLogins, githubOnlyView, timezone, year]);

  async function read(files: FileList | File[]) {
    setError('');
    setLoading(true);
    try {
      const list = Array.from(files);
      const jsonFiles = list.filter(f => f.name.toLowerCase().endsWith('.json'));
      const jsonlFiles = list.filter(f => f.name.toLowerCase().endsWith('.jsonl'));
      if (!jsonFiles.length && !jsonlFiles.length) {
        throw new Error('Selecciona archivos .json generados por la CLI o logs .jsonl (Claude Code, Codex o Antigravity).');
      }

      const maxBatch = 75 * 1024 * 1024;
      if (list.reduce((n, f) => n + f.size, 0) > maxBatch) {
        throw new Error('Importa menos de 75 MB por lote.');
      }

      const added: Imported[] = [];
      const rawLogs: BrowserLogFile[] = [];

      if (jsonFiles.length) {
        for (const file of jsonFiles) {
          if (file.size > 25 * 1024 * 1024) throw new Error(`${file.name}: supera 25 MB. Exporta un solo año.`);
          const text = await file.text();
          const parsedJson = JSON.parse(text);
          const looksLikeGeminiSession =
            (Array.isArray(parsedJson) || (parsedJson && typeof parsedJson === 'object' && Array.isArray((parsedJson as any).messages) && !(parsedJson as any).pro));
          if (looksLikeGeminiSession) {
            rawLogs.push({
              name: file.name,
              path: file.webkitRelativePath || file.name,
              text,
            });
            continue;
          }
          if (imports.length + added.length + 1 > 8) {
            throw new Error('Puedes combinar hasta 8 entornos por colección. Quita uno para añadir otro.');
          }
          const payload = sanitizePayload(normalizeWrappedInput(parsedJson), true);
          if (!payload.pro.totals.humanPrompts) {
            throw new Error(`${file.name}: no contiene prompts. Comprueba el año y las fuentes con la CLI.`);
          }
          added.push({ id: crypto.randomUUID(), name: file.name, payload, selected: true, isDemo: false });
        }
      }

      if (jsonlFiles.length) {
        for (const file of jsonlFiles) {
          rawLogs.push({
            name: file.name,
            path: file.webkitRelativePath || file.name,
            text: await file.text(),
          });
        }
      }

      if (rawLogs.length) {
        if (imports.length + added.length + 1 > 8) {
          throw new Error('Puedes combinar hasta 8 entornos por colección. Quita uno para añadir otro.');
        }
        const parsed = await extractBrowserJsonlLogs(rawLogs, {
          environment: envName,
          year,
          timezone,
        });
        if (!parsed.pro.totals.humanPrompts) {
          throw new Error(`No se encontraron prompts humanos para ${year} (${timezone}) en los ${rawLogs.length} archivos de logs.`);
        }
        added.push({
          id: crypto.randomUUID(),
          name: `${envName || 'Navegador'} (${rawLogs.length} logs)`,
          payload: parsed,
          selected: true,
          isDemo: false,
        });
      }

      setImports(prev => [...prev, ...added]);
    } catch (e) {
      setError(
        e instanceof SyntaxError
          ? 'El archivo no es JSON válido. Elige el archivo generado por la CLI o logs .jsonl.'
          : e instanceof Error && !e.message.startsWith('[')
            ? e.message
            : 'Formato no compatible. Vuelve a exportar con la CLI actual.'
      );
    } finally {
      setLoading(false);
      if (input.current) input.current.value = '';
    }
  }

  async function handleFolderPick() {
    setError('');
    try {
      const files = await pickDirectoryFiles();
      if (files.length) await read(files);
      else setError('No se encontraron archivos .json o .jsonl dentro de esa carpeta.');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setError(e instanceof Error ? e.message : 'No se pudo leer la carpeta.');
    }
  }

  async function connectPublicGitHub() {
    setGhError('');
    const clean = ghUser.trim().replace(/^@/, '');
    if (!GITHUB_USERNAME_RE.test(clean)) {
      setGhError('Escribe un usuario válido de GitHub (ej. TheYisusMano).');
      return;
    }
    setGhLoading(true);
    try {
      const targetYear = combined.submission?.year || year;
      const res = await fetch(`/api/github?username=${encodeURIComponent(clean)}&year=${targetYear}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo consultar GitHub.');
      upsertGithubAccount(data);
      setGhUser('');
    } catch (e) {
      setGhError(e instanceof Error ? e.message : 'No se pudo consultar GitHub.');
    } finally {
      setGhLoading(false);
    }
  }

  async function connectTokenGitHub() {
    setGhError('');
    setGhLoading(true);
    try {
      const targetYear = combined.submission?.year || year;
      const summary = await fetchGitHubWithTokenInBrowser(ghToken, targetYear);
      upsertGithubAccount(summary);
      setGhToken('');
    } catch (e) {
      setGhError(e instanceof Error ? e.message : 'No se pudo leer GitHub con ese token.');
    } finally {
      setGhLoading(false);
    }
  }

  async function copyCli() {
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopied(true);
    } catch {
      setError('No se pudo copiar. Selecciona los comandos manualmente.');
    }
  }

  async function copyAiPrompt() {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 3000);
    } catch {
      setError('No se pudo copiar el prompt. Ábrelo abajo y cópialo manualmente.');
    }
  }

  function importPastedJson() {
    setError('');
    try {
      if (imports.length + 1 > 8) {
        throw new Error('Puedes combinar hasta 8 entornos por colección. Quita uno para añadir otro.');
      }
      const raw = parsePastedWrappedJson(pastedJson);
      const payload = sanitizePayload(normalizeWrappedInput(raw), true);
      if (!payload.pro.totals.humanPrompts) {
        throw new Error('El JSON pegado no contiene prompts humanos.');
      }
      const label = payload.environment?.label || envName || 'Generado por IA';
      setImports(prev => [...prev, { id: crypto.randomUUID(), name: `${label}.json`, payload, selected: true, isDemo: false }]);
      setPastedJson('');
      setGithubOnlyView(false);
    } catch (e) {
      setError(
        e instanceof SyntaxError
          ? 'El texto pegado no es JSON válido. Pega el JSON completo (con o sin bloque ```json).'
          : e instanceof Error && !e.message.startsWith('[')
            ? e.message
            : 'El JSON pegado no coincide con el formato Wrapped.'
      );
    }
  }

  const picker = (
    <input
      ref={input}
      className="sr-only"
      type="file"
      multiple
      accept=".json,.jsonl,application/json"
      aria-label="Archivos de métricas Wrapped"
      onChange={e => {
        if (e.target.files?.length) void read(e.target.files);
      }}
    />
  );

  const githubBox = (
    <div className="github-connect">
      <div className="github-connect-row">
        <label className="sr-only" htmlFor="gh-user">Usuario de GitHub</label>
        <input
          id="gh-user"
          className="field"
          placeholder="@personal o @fospuca"
          value={ghUser}
          onChange={e => setGhUser(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void connectPublicGitHub();
            }
          }}
        />
        <button className="secondary-action" type="button" disabled={ghLoading} onClick={() => void connectPublicGitHub()}>
          <Github size={16} />
          {ghLoading ? 'Leyendo…' : 'Conectar GitHub'}
        </button>
      </div>
      {combined.githubAccounts.length > 0 && (
        <div className="gh-chip-list">
          {combined.githubAccounts.map(acc => (
            <span key={acc.login} className="gh-chip">
              <Github size={13} />
              <span>
                @{acc.login} · {acc.totalContributions.toLocaleString('es-ES')} ({acc.mode === 'public' ? 'público' : 'completo'})
              </span>
              <button type="button" aria-label={`Quitar cuenta @${acc.login}`} onClick={() => removeGithubAccount(acc.login)}>
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
      {ghError && <p className="notice error" role="alert">{ghError}</p>}
      <details className="disclosure">
        <summary>¿Quieres incluir actividad privada y desglose (commits, PRs, reviews)?</summary>
        <p className="fine-print">El token se envía directo desde tu navegador a api.github.com; nunca toca nuestro servidor ni se guarda.</p>
        <div className="github-connect-row" style={{ marginTop: 10 }}>
          <input
            type="password"
            className="field"
            placeholder="Token fine-grained o classic (read:user)"
            value={ghToken}
            onChange={e => setGhToken(e.target.value)}
          />
          <button className="secondary-action" type="button" disabled={ghLoading} onClick={() => void connectTokenGitHub()}>
            Leer con token
          </button>
        </div>
      </details>
    </div>
  );

  return (
    <HubShell>
      {picker}
      {imports.length > 0 || githubOnlyView ? (
        <>
          <section className="environment-panel panel">
            <div className="data-heading">
              <div>
                <p className="eyebrow">TU COLECCIÓN · SOLO EN ESTA PESTAÑA</p>
                <h2>{imports.length > 0 ? 'Un año. Todos tus entornos.' : 'Tus cuentas de GitHub.'}</h2>
              </div>
              <div className="actions" style={{ margin: 0 }}>
                <button className="secondary-action" disabled={loading} onClick={() => input.current?.click()}>
                  <Plus size={16} /> Añadir archivos
                </button>
                {canPickFolder && (
                  <button className="secondary-action" disabled={loading} onClick={() => void handleFolderPick()}>
                    <FolderOpen size={16} /> Añadir carpeta
                  </button>
                )}
                <button className="text-action" type="button" onClick={resetAll}>
                  <RotateCcw size={15} /> Empezar de nuevo
                </button>
              </div>
            </div>
            {imports.length > 0 && (
              <>
                <div className="environment-list">
                  {imports.map(item => (
                    <div key={item.id} className="environment-item">
                      <label>
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => setImports(prev => prev.map(i => (i.id === item.id ? { ...i, selected: !i.selected } : i)))}
                        />
                        <span>
                          <strong>{item.payload.environment?.label || item.name}</strong>
                          <small>
                            {item.payload.coverage?.year || 'Año no declarado'} · {item.payload.pro.totals.humanPrompts.toLocaleString('es-ES')}{' '}
                            {item.payload.pro.totals.humanPrompts === 1 ? 'prompt' : 'prompts'} · {item.payload.timezone}
                          </small>
                        </span>
                      </label>
                      <button
                        aria-label={`Quitar ${item.payload.environment?.label || item.name}`}
                        onClick={() => setImports(prev => prev.filter(i => i.id !== item.id))}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="fine-print">
                  Activa o desactiva entornos para recalcular todo sin duplicados. Guardar JSON exporta la colección combinada.
                </p>
              </>
            )}
            <div className="github-attach-bar">{githubBox}</div>
          </section>
          {error && <p className="notice error" role="alert">{error}</p>}
          {combined.error && <p className="notice error" role="alert">{combined.error}</p>}
          {combined.submission ? (
            <AuraWrappedViewer
              key={`${imports.filter(i => i.selected).map(i => i.id).join(':')}:${combined.githubAccounts.map(a => `${a.login}@${a.fetchedAt}`).join('|')}`}
              submission={combined.submission}
              local
            />
          ) : (
            !combined.error && <p className="notice">Selecciona al menos un entorno.</p>
          )}
        </>
      ) : (
        <>
          <div className="page-heading">
            <p className="eyebrow">01 ABRE → 02 COMBINA → 03 COMPARTE</p>
            <h1>Tu historial ya tiene la historia.</h1>
            <p>
              Pruébalo en 1 clic con el ejemplo interactivo, arrastra tus logs <code>.jsonl</code> o archivos <code>.json</code> directo al navegador, o conecta tu GitHub al instante.
            </p>
          </div>

          <section className="panel demo-banner">
            <div>
              <p className="eyebrow">PRUEBA INMEDIATA · SIN TERMINAL</p>
              <h2>¿Solo quieres probar todo ahora?</h2>
              <p>Carga un ejemplo multi-entorno (Mac + VPS + GitHub) para probar deduplicación, Modo Pro/Caos, formato X/Stories y descarga PNG.</p>
            </div>
            <button className="primary-action" type="button" onClick={loadDemo}>
              <Sparkles size={17} /> Probar estudio en 1 clic
            </button>
          </section>

          <div className="upload-layout">
            <section className="panel">
              <span className="badge-label">01 / EN TU NAVEGADOR (SIN INSTALAR NADA)</span>
              <h2 style={{ marginTop: 18 }}>Sube logs de Claude, Codex, Antigravity o JSON.</h2>
              <div className="env-inputs">
                <div>
                  <label className="field-label" htmlFor="env-name">Entorno (para logs .jsonl)</label>
                  <input id="env-name" className="field" maxLength={40} value={envName} onChange={e => setEnvName(e.target.value)} />
                </div>
                <div>
                  <label className="field-label" htmlFor="env-year">Año</label>
                  <input
                    id="env-year"
                    type="number"
                    className="field"
                    min={2000}
                    max={2100}
                    value={year}
                    onChange={e => setYear(Number(e.target.value) || new Date().getFullYear())}
                  />
                </div>
              </div>
              <div
                className={`drop-zone ${dragging ? 'dragging' : ''}`}
                onDragOver={e => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragging(false);
                  void readDroppedFiles(e.dataTransfer).then(files => {
                    if (files.length) return read(files);
                    setError('No se encontraron archivos .json o .jsonl en lo que soltaste.');
                  });
                }}
              >
                <FileJson size={30} />
                <h3>Arrastra archivos .json, .jsonl o carpetas</h3>
                <p>Acepta wrapped_data.json o logs nativos de Claude Code, Codex, Antigravity y Gemini CLI.</p>
                <div className="actions" style={{ margin: '10px 0 0', justifyContent: 'center' }}>
                  <button className="secondary-action" type="button" disabled={loading} onClick={() => input.current?.click()}>
                    <FolderOpen size={16} />
                    {loading ? 'Leyendo archivos…' : 'Elegir archivos'}
                  </button>
                  {canPickFolder && (
                    <button className="secondary-action" type="button" disabled={loading} onClick={() => void handleFolderPick()}>
                      Elegir carpeta
                    </button>
                  )}
                </div>
              </div>
              <p className="fine-print">
                <ShieldCheck size={15} /> Se procesan en esta pestaña ({timezone}). Ningún prompt sale de tu navegador.
              </p>
              <details className="disclosure">
                <summary>¿Dónde están mis logs? (Mac, Linux y Windows)</summary>
                <p style={{ marginTop: 8 }}>
                  En Mac, las carpetas que empiezan con punto están ocultas: pulsa <code>Cmd + Shift + .</code> en el selector para verlas, o ábrelas rápido con <code>open ~/.claude/projects ~/.codex/sessions ~/.gemini/tmp</code>.
                </p>
                <ul>
                  <li><strong>Claude Code:</strong> <code>~/.claude/projects</code></li>
                  <li><strong>Codex:</strong> <code>~/.codex/sessions</code></li>
                  <li><strong>Gemini CLI:</strong> <code>~/.gemini/tmp</code> (carpeta <code>chats</code>)</li>
                  <li><strong>Antigravity:</strong> <code>~/.gemini/antigravity/brain</code> o <code>antigravity-cli/brain</code></li>
                  <li><strong>Cursor / T3 Code:</strong> usa el prompt para tu IA o la CLI (leen SQLite local).</li>
                </ul>
              </details>
              {error && <p className="notice error" role="alert">{error}</p>}
            </section>

            <section className="panel">
              <span className="badge-label">02 / TUS CUENTAS DE GITHUB</span>
              <h2 style={{ marginTop: 18 }}>Suma tu GitHub personal y el del trabajo.</h2>
              <p>Añade una o varias cuentas (por ejemplo <code>@personal</code> y <code>@fospuca</code>). Si repites una cuenta en varios archivos, no se suma dos veces.</p>
              {githubBox}
              {extraGithubAccounts.length > 0 && (
                <div className="notice" style={{ marginTop: 14 }}>
                  <p style={{ margin: 0 }}>
                    {extraGithubAccounts.length === 1 ? 'Cuenta lista' : `${extraGithubAccounts.length} cuentas listas`}:{' '}
                    <strong>{extraGithubAccounts.map(a => `@${a.login}`).join(' + ')}</strong>.
                  </p>
                  <div className="actions" style={{ margin: '10px 0 0' }}>
                    <button className="primary-action" type="button" onClick={() => setGithubOnlyView(true)}>
                      Ver tarjeta de GitHub ahora ↗
                    </button>
                    <button className="text-action" type="button" onClick={loadDemo}>
                      Combinar con ejemplo de IA
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          <section className="panel ai-prompt-panel" style={{ marginTop: 24 }}>
            <div className="data-heading" style={{ marginBottom: 12 }}>
              <div>
                <p className="eyebrow">MÉTODO UNIVERSAL · PARA CUALQUIER HERRAMIENTA</p>
                <h2>¿Prefieres que tu IA busque todo por ti?</h2>
                <p style={{ marginTop: 6 }}>
                  Copia este prompt y pégaselo a <strong>Cursor, Claude Code, Codex, Gemini CLI, T3 Code u OpenCode</strong>. Ella escanea todas tus herramientas locales (incluidas bases SQLite y <code>gh</code>) sin subir prompts y genera el JSON listo para soltar o pegar aquí.
                </p>
              </div>
              <button className="primary-action" type="button" onClick={() => void copyAiPrompt()}>
                {promptCopied ? <Check size={16} /> : <Bot size={16} />}
                {promptCopied ? 'Prompt copiado' : 'Copiar prompt para tu IA'}
              </button>
            </div>
            <div className="paste-json-box">
              <label className="field-label" htmlFor="paste-json">
                ¿Tu IA ya generó el JSON? Pégalo aquí o arrastra <code>wrapped_data.json</code> arriba:
              </label>
              <textarea
                id="paste-json"
                className="field json-textarea"
                rows={4}
                placeholder='Pega aquí el contenido de wrapped_data.json (o el bloque ```json ... ``` que devolvió tu IA)'
                value={pastedJson}
                onChange={e => setPastedJson(e.target.value)}
              />
              <div className="actions" style={{ margin: '10px 0 0' }}>
                <button className="secondary-action" type="button" disabled={!pastedJson.trim()} onClick={importPastedJson}>
                  <FileJson size={16} /> Cargar JSON pegado
                </button>
              </div>
            </div>
            <details className="disclosure">
              <summary>Ver el prompt completo que se copia</summary>
              <pre className="code-block" style={{ marginTop: 12 }}>{aiPrompt}</pre>
            </details>
          </section>

          <details className="panel disclosure" style={{ marginTop: 18 }}>
            <summary><strong>¿Prefieres ejecutar la CLI open source directamente en tus equipos?</strong></summary>
            <p style={{ marginTop: 10 }}>
              Lee automáticamente Claude Code, Codex, Cursor (SQLite), Gemini CLI, T3 Code (SQLite), Antigravity y <code>gh</code>. Genera un <code>.json</code> en cada máquina con el mismo <code>--year</code> y <code>--timezone</code> y súbelos todos arriba:
            </p>
            <pre className="code-block">{cliCommand}</pre>
            <button className="text-action" type="button" onClick={copyCli}>
              <Copy size={14} />
              {copied ? 'Comandos copiados' : 'Copiar comandos'}
            </button>
            <div style={{ marginTop: 8 }}>
              <Link className="text-action" href="/repo">Ver guía completa y cobertura por herramienta ↗</Link>
            </div>
          </details>
        </>
      )}
    </HubShell>
  );
}
