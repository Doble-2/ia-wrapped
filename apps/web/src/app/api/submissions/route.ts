import { NextResponse } from 'next/server';
import { createSubmission, listSubmissions } from '@/lib/store';

export async function GET() {
  const items = await listSubmissions();
  return NextResponse.json({
    submissions: items.map(({ payload: _p, ...summary }) => summary),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await createSubmission(body);
    return NextResponse.json(
      {
        slug: result.submission.slug,
        url: `/u/${result.submission.slug}`,
        deduplicated: result.deduplicated,
        submission: result.submission,
        percentiles: result.percentiles,
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error validando el JSON';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
