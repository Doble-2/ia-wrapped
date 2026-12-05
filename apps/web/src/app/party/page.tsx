import { HubShell } from '@/components/hub-shell';
import { PartyClient } from '@/components/party-client';
import { listSubmissions } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function PartyPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const submissions = await listSubmissions();
  const initialA = a || submissions[0]?.slug || 'demo-night-owl';
  const initialB = b || submissions[1]?.slug || 'demo-orchestrator';

  return (
    <HubShell>
      <PartyClient submissions={submissions} initialA={initialA} initialB={initialB} />
    </HubShell>
  );
}
