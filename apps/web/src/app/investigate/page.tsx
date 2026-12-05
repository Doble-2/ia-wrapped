import { HubShell } from '@/components/hub-shell';
import { InvestigateClient } from '@/components/investigate-client';
import { listSubmissions } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function InvestigatePage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const params = await searchParams;
  const submissions = await listSubmissions();
  const initialSlug = params.slug || submissions[0]?.slug || 'demo-night-owl';

  return (
    <HubShell>
      <InvestigateClient submissions={submissions} initialSlug={initialSlug} />
    </HubShell>
  );
}
