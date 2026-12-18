import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { MAX_UPLOAD_BYTES, saveUploadedFile, verifyFileMagicBytes } from '@/lib/storage';
import { convertPdfTextToMarkdown } from '@/modules/blogs/lib/blog-schema';

export async function POST(req: NextRequest) {
    try {
        await requireAdminSession();

        const formData = await req.formData();
        const file = formData.get('file');
        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'Please select a PDF file to convert.' }, { status: 400 });
        }

        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
            return NextResponse.json({ error: 'Only PDF files are supported.' }, { status: 400 });
        }

        if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
            return NextResponse.json(
                { error: `PDF must be under ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.` },
                { status: 400 }
            );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        if (!verifyFileMagicBytes(buffer, 'application/pdf')) {
            return NextResponse.json(
                { error: 'Invalid PDF file signature.' },
                { status: 400 }
            );
        }

        // Persist the original PDF cleanly so visitors can optionally view/download it
        const saved = await saveUploadedFile(
            new File([buffer], file.name, { type: 'application/pdf' }),
            { allowDocuments: true, isPublic: true }
        );

        const { getDocumentProxy, extractText, getMeta } = await import('unpdf');
        const doc = await getDocumentProxy(new Uint8Array(buffer));
        const [{ totalPages, text }, meta] = await Promise.all([
            extractText(doc, { mergePages: false }),
            getMeta(doc).catch(() => ({ info: { Title: undefined } })),
        ]);

        const pages = Array.isArray(text) ? text : [String(text || '')];
        const parsed = convertPdfTextToMarkdown(pages, {
            fallbackTitle: file.name,
            metaTitle: typeof meta.info?.Title === 'string' ? meta.info.Title : undefined,
        });

        const hasExtractableText = parsed.markdown.trim().length > 0;

        return NextResponse.json({
            pdfUrl: saved.url,
            filename: saved.filename,
            pageCount: totalPages,
            title: parsed.title,
            excerpt: parsed.excerpt,
            markdown: parsed.markdown,
            warning: hasExtractableText
                ? null
                : 'No selectable text was found in this PDF (it may be scanned images). The PDF is attached, and you can paste or write the summary in the editor below.',
        });
    } catch (err) {
        return handleApiError(err);
    }
}
