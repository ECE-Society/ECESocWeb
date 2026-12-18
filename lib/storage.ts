import { prisma } from './db';

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (serverless body safe)

export const IMAGE_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
]);

export const DOCUMENT_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
]);

export function sanitizeFilename(name: string): string {
    return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'upload';
}

/**
 * Validates file magic bytes so spoofed Content-Type headers cannot upload unsafe payloads.
 */
export function verifyFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
    if (buffer.length < 4) return false;

    if (mimeType === 'image/jpeg') {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
        return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    }
    if (mimeType === 'image/webp') {
        return (
            buffer.length >= 12 &&
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP'
        );
    }
    if (mimeType === 'application/pdf') {
        return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    return false;
}

export async function saveUploadedFile(
    file: File,
    options: { allowDocuments?: boolean; isPublic?: boolean } = {}
): Promise<{ id: string; url: string; filename: string; mimeType: string; sizeBytes: number }> {
    const allowedSet = options.allowDocuments ? DOCUMENT_MIME_TYPES : IMAGE_MIME_TYPES;

    if (!allowedSet.has(file.type)) {
        throw new Error(
            options.allowDocuments
                ? 'Unsupported file format. Allowed: JPG, PNG, WEBP, PDF.'
                : 'Unsupported image format. Allowed: JPG, PNG, WEBP.'
        );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`File size must be between 1 byte and ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!verifyFileMagicBytes(buffer, file.type)) {
        throw new Error('File contents do not match the declared file type.');
    }

    const safeName = sanitizeFilename(file.name);
    const created = await prisma.uploadedAsset.create({
        data: {
            filename: safeName,
            mimeType: file.type,
            sizeBytes: buffer.length,
            data: buffer,
            isPublic: options.isPublic ?? true,
        },
        select: {
            id: true,
            filename: true,
            mimeType: true,
            sizeBytes: true,
        },
    });

    return {
        ...created,
        url: `/api/assets/${created.id}`,
    };
}
