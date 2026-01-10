import { NextRequest, NextResponse } from 'next/server';
import { getCandidates } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
        return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    const candidates = await getCandidates(jobId);
    return NextResponse.json(candidates);
}

export async function DELETE(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');
    const { deleteCandidates } = await import('@/lib/store');

    if (!jobId) {
        return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    await deleteCandidates(jobId);
    return NextResponse.json({ success: true });
}
