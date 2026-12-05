import { NextResponse } from 'next/server';
import { getSubmissionBySlug } from '@/lib/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await getSubmissionBySlug(slug);
  if (!result) {
    return NextResponse.json({ error: 'Wrapped no encontrado' }, { status: 404 });
  }
  return NextResponse.json(result);
}
