import { notFound } from 'next/navigation';
import { HubShell } from '@/components/hub-shell';
import { AuraWrappedViewer } from '@/components/aura-wrapped-viewer';
import { getSubmissionBySlug } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function WrappedProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getSubmissionBySlug(slug);
  if (!result) notFound();

  return (
    <HubShell>
      <AuraWrappedViewer submission={result.submission} percentiles={result.percentiles} />
    </HubShell>
  );
}
