import { z } from 'zod';

function emptyToNull<T extends z.ZodTypeAny>(schema: T) {
    return z
        .preprocess((v) => (v === '' || v === null || v === undefined ? null : v), schema.nullable())
        .optional();
}

const optionalUrlOrPath = emptyToNull(
    z
        .string()
        .trim()
        .refine(
            (val) => val.startsWith('/') || val.startsWith('https://') || val.startsWith('http://'),
            'Must be a valid relative path or URL'
        )
);

const blogPostBaseShape = {
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
    slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(2, 'Slug must be at least 2 characters.')
        .max(100)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can only contain lowercase letters, numbers, and hyphens.'),
    publishedAt: z.coerce.date({ message: 'Valid publish date is required.' }),
    excerpt: z.string().trim().min(10, 'Excerpt must be at least 10 characters.').max(500),
    content: z.string().trim().min(10, 'Article content must be at least 10 characters.'),
    imageUrl: optionalUrlOrPath,
    pdfUrl: optionalUrlOrPath,
    tags: z.array(z.string().trim().min(1).max(40)).max(15),
    contributors: z.array(z.string().trim().min(1).max(80)).max(30),
    status: z.enum(['DRAFT', 'PUBLISHED']),
    isFeaturedHome: z.boolean(),
};

export const blogPostInputSchema = z.object({
    ...blogPostBaseShape,
    tags: blogPostBaseShape.tags.default([]),
    contributors: blogPostBaseShape.contributors.default([]),
    status: blogPostBaseShape.status.default('DRAFT'),
    isFeaturedHome: blogPostBaseShape.isFeaturedHome.default(true),
});

export const blogPostPatchSchema = z.object(blogPostBaseShape).partial();

export function slugifyBlogTitle(title: string): string {
    return (
        title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 72) || `friday-fact-${Date.now()}`
    );
}

export function formatBlogDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    }).format(date);
}

/**
 * Formats extracted PDF page text into clean Markdown headings, bullets, and paragraphs,
 * and suggests a title and short excerpt when possible.
 */
export function convertPdfTextToMarkdown(
    pages: string[],
    options: { fallbackTitle?: string; metaTitle?: string } = {}
): { title: string; excerpt: string; markdown: string } {
    const rawLines = pages
        .flatMap((pageText) => pageText.split(/\r?\n/))
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .filter((line) => !/^page\s+\d+(\s+of\s+\d+)?$/i.test(line) && !/^\d+$/.test(line));

    const nonEmptyLines = rawLines.filter(Boolean);
    const cleanedFallbackTitle = (options.fallbackTitle || 'Friday Fact')
        .replace(/\.pdf$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();

    const firstHeadingCandidate =
        options.metaTitle?.trim() ||
        nonEmptyLines.find((l) => l.length >= 4 && l.length <= 120) ||
        cleanedFallbackTitle ||
        'Untitled Friday Fact';

    const mdBlocks: string[] = [];
    let paragraphBuffer: string[] = [];

    const flushParagraph = () => {
        if (paragraphBuffer.length > 0) {
            mdBlocks.push(paragraphBuffer.join(' '));
            paragraphBuffer = [];
        }
    };

    for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i];
        if (!line) {
            flushParagraph();
            continue;
        }

        // Skip duplicated document title on line 0
        if (i === 0 && line === firstHeadingCandidate) {
            continue;
        }

        // Bullet points (•, ●, ▪, –, —, *)
        if (/^[•●▪▫‣⁃–—*-]\s+/.test(line)) {
            flushParagraph();
            mdBlocks.push(`- ${line.replace(/^[•●▪▫‣⁃–—*-]\s+/, '').trim()}`);
            continue;
        }

        // Numbered headings like "1. Overview" or "2. Key Takeaways"
        if (/^\d+\.\s+[A-Z][^.!?]{2,70}$/.test(line)) {
            flushParagraph();
            mdBlocks.push(`## ${line}`);
            continue;
        }

        // Numbered list items
        if (/^\d+[.)]\s+/.test(line)) {
            flushParagraph();
            mdBlocks.push(line.replace(/^(\d+)\)\s+/, '$1. '));
            continue;
        }

        // Short standalone title-like or ALL-CAPS lines -> H2 heading
        const isAllCapsHeading =
            line.length >= 4 &&
            line.length <= 75 &&
            /[A-Z]/.test(line) &&
            line === line.toUpperCase() &&
            !/[.!?]$/.test(line);
        const isShortQuestionOrColonHeading =
            line.length >= 4 &&
            line.length <= 68 &&
            (/^[A-Z0-9][^.!?]{2,64}[?:]$/.test(line) ||
                (i > 0 && rawLines[i - 1] === '' && rawLines[i + 1] === '' && !/[.,;]$/.test(line)));

        if (isAllCapsHeading || isShortQuestionOrColonHeading) {
            flushParagraph();
            mdBlocks.push(`## ${line.replace(/:$/, '')}`);
            continue;
        }

        paragraphBuffer.push(line);
    }
    flushParagraph();

    const markdown = mdBlocks.join('\n\n').trim();
    const firstProse =
        mdBlocks.find((b) => !b.startsWith('#') && !b.startsWith('-') && b.length >= 25) ||
        nonEmptyLines.slice(0, 3).join(' ');
    const excerpt = firstProse.replace(/\s+/g, ' ').trim().slice(0, 220);

    return {
        title: firstHeadingCandidate.slice(0, 180),
        excerpt: excerpt || `Technical briefing and key takeaways from ${firstHeadingCandidate}.`,
        markdown,
    };
}

export interface BlogEditorData {
    id?: string;
    title: string;
    slug: string;
    publishedAt: string; // YYYY-MM-DD
    excerpt: string;
    content: string;
    imageUrl: string;
    pdfUrl: string;
    tagsText: string;
    contributorsText: string;
    status: 'DRAFT' | 'PUBLISHED';
    isFeaturedHome: boolean;
}

function toDateInputValue(iso?: string | Date | null): string {
    const d = iso ? (typeof iso === 'string' ? new Date(iso) : iso) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
}

export function buildInitialBlogEditorState(raw?: Record<string, unknown> | null): BlogEditorData {
    if (!raw) {
        return {
            title: '',
            slug: '',
            publishedAt: toDateInputValue(new Date()),
            excerpt: '',
            content: '',
            imageUrl: '',
            pdfUrl: '',
            tagsText: 'Friday Fact',
            contributorsText: '',
            status: 'PUBLISHED',
            isFeaturedHome: true,
        };
    }

    const tags = Array.isArray(raw.tags) ? (raw.tags as string[]) : [];
    const contributors = Array.isArray(raw.contributors) ? (raw.contributors as string[]) : [];

    return {
        id: String(raw.id),
        title: String(raw.title ?? ''),
        slug: String(raw.slug ?? ''),
        publishedAt: toDateInputValue(raw.publishedAt as string | Date),
        excerpt: String(raw.excerpt ?? ''),
        content: String(raw.content ?? ''),
        imageUrl: String(raw.imageUrl ?? ''),
        pdfUrl: String(raw.pdfUrl ?? ''),
        tagsText: tags.join(', '),
        contributorsText: contributors.join(', '),
        status: (raw.status as BlogEditorData['status']) || 'DRAFT',
        isFeaturedHome: raw.isFeaturedHome === undefined ? true : Boolean(raw.isFeaturedHome),
    };
}
