import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { saveUploadedFile } from '@/lib/storage';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
    try {
        const scope = req.nextUrl.searchParams.get('scope') || 'admin';
        const ip = getClientIp(req.headers);

        if (scope === 'admin') {
            const session = await getAdminSession();
            if (!session) {
                return NextResponse.json({ error: 'Unauthorized: Admin authentication required.' }, { status: 401 });
            }
        } else if (scope === 'registration') {
            const rate = await checkRateLimit(`upload:${ip}`, 15, 300);
            if (!rate.allowed) {
                return NextResponse.json({ error: 'Too many file uploads. Please wait a moment.' }, { status: 429 });
            }
        } else {
            return NextResponse.json({ error: 'Invalid upload scope.' }, { status: 400 });
        }

        const formData = await req.formData();
        const file = formData.get('file');
        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
        }

        const saved = await saveUploadedFile(file, {
            allowDocuments: scope === 'registration',
            isPublic: true,
        });

        return NextResponse.json(saved, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed.';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
