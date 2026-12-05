import { NextResponse } from 'next/server';
import { getStorageMode, listSubmissions } from '@/lib/store';

export async function GET() {
  const list = await listSubmissions();
  return NextResponse.json({
    ok: true,
    storage: getStorageMode(),
    submissionsCount: list.length,
  });
}
