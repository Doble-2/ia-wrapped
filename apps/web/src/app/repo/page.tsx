import Link from 'next/link';
import { Database, ExternalLink, Github, ShieldCheck, Terminal, Upload } from 'lucide-react';
import { HubShell } from '@/components/hub-shell';
import { CopyCommandButton } from '@/components/repo-copy-btn';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GITHUB_REPO_URL } from '@/lib/utils';

const MCP_JSON_SNIPPET = `{
  "mcpServers": {
    "ai-wrapped": {
      "command": "npx",
      "args": ["-y", "ai-wrapped-mcp", "serve"]
    }
  }
}`;

export default function RepoMcpPage() {
  return (
    <HubShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="mint" className="mb-1.5">
              Open Source · MCP stdio
            </Badge>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              MCP Local &amp; Repositorio GitHub
            </h1>
            <p className="text-xs font-medium text-[#c2c1d6] sm:text-sm">
              Analiza tus sesiones locales en modo solo-lectura y publica solo el resumen sanitizado.
            </p>
          </div>
          <Button asChild variant="primary" size="default">
            <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
              <Github />
              <span>Abrir repositorio</span>
              <ExternalLink className="!size-3.5" />
            </a>
          </Button>
        </div>

        {/* 1-Command Installer */}
        <div className="rounded-2xl border border-[#8fd65b]/30 bg-[#141419] p-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#8fd65b]">
            <Terminal className="size-4" />
            <span>Instalación automática multi-cliente</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0b0b0f] px-4 py-3">
            <code className="font-mono text-xs font-bold text-[#8fd65b] sm:text-sm">
              npx ai-wrapped-mcp install
            </code>
            <CopyCommandButton text="npx ai-wrapped-mcp install" />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {['T3 Code', 'Antigravity', 'Claude Code', 'Claude Desktop', 'Codex CLI', 'Cursor', 'Gemini CLI'].map(c => (
              <Badge key={c} variant="outline">
                {c}
              </Badge>
            ))}
          </div>
        </div>

        {/* 3 Steps */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#17171c] p-4">
            <div className="font-mono text-[10px] font-black text-[#f3b54a]">PASO 01</div>
            <h2 className="mt-1 text-sm font-black text-white">Instala o clona el repo</h2>
            <p className="mt-1 text-xs text-[#c2c1d6]">
              Registra el servidor MCP local en tu IDE o ejecuta <code className="font-mono text-white">ai-wrapped-mcp export</code>.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#17171c] p-4">
            <div className="font-mono text-[10px] font-black text-[#c5c4ff]">PASO 02</div>
            <h2 className="mt-1 text-sm font-black text-white">Cómputo local seguro</h2>
            <p className="mt-1 text-xs text-[#c2c1d6]">
              Lee SQLite con <code className="font-mono text-white">readOnly: true</code> y redacta tokens, contraseñas y correos antes de devolver nada.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#17171c] p-4">
            <div className="font-mono text-[10px] font-black text-[#8fd65b]">PASO 03</div>
            <h2 className="mt-1 text-sm font-black text-white">Descarga o compara</h2>
            <p className="mt-1 text-xs text-[#c2c1d6]">
              Usa el tool <code className="font-mono text-white">publish_wrapped</code> o arrastra el JSON en <code className="font-mono text-white">/upload</code>.
            </p>
          </div>
        </div>

        {/* Manual Config + Supabase */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#141419] p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-white">
                <ShieldCheck className="size-4 text-[#c5c4ff]" />
                <span>Config manual mcp_config.json</span>
              </span>
              <CopyCommandButton text={MCP_JSON_SNIPPET} />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#0b0b0f] p-3 font-mono text-[11px] leading-relaxed text-[#c5c4ff]">
              {MCP_JSON_SNIPPET}
            </pre>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141419] p-5">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-black text-white">
                <Database className="size-4 text-[#8fd65b]" />
                <span>Deploy en Vercel + Supabase</span>
              </div>
              <p className="text-xs leading-relaxed text-[#c2c1d6]">
                El proyecto corre out-of-the-box con almacenamiento JSON local. Para producción con percentiles SQL en vivo, ejecuta{' '}
                <code className="font-mono text-white">apps/web/supabase/schema.sql</code> en Supabase y agrega{' '}
                <code className="font-mono text-white">NEXT_PUBLIC_SUPABASE_URL</code> +{' '}
                <code className="font-mono text-white">SUPABASE_SERVICE_ROLE_KEY</code> en Vercel.
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <Button asChild variant="wrapped" size="sm">
                <Link href="/upload">
                  <Upload />
                  <span>Ir a Subir JSON</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </HubShell>
  );
}
