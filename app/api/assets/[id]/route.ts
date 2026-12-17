import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const asset = await prisma.uploadedAsset.findUnique({
        where: { id },
    });

    if (!asset || !asset.isPublic) {
        return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
    }

    const isImage = asset.mimeType.startsWith('image/');
    return new NextResponse(Buffer.from(asset.data), {
        status: 200,
        headers: {
            'Content-Type': asset.mimeType,
            'Content-Length': String(asset.sizeBytes),
            'X-Content-Type-Options': 'nosniff',
            'Content-Disposition': isImage
                ? `inline; filename="${asset.filename}"`
                : `attachment; filename="${asset.filename}"`,
            'Cache-Control': 'public, max-age=31536000, immutable',
        },
    });
}
