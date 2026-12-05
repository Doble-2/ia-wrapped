import { NextResponse } from 'next/server';
import { getComparison } from '@/lib/store';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const a = searchParams.get('a') || 'demo-night-owl';
  const b = searchParams.get('b') || 'demo-orchestrator';
  const comparison = await getComparison(a, b);
  if (!comparison) {
    return NextResponse.json({ error: 'No hay suficientes registros para comparar' }, { status: 404 });
  }
  return NextResponse.json(comparison);
}
