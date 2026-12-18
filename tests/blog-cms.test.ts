import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { convertPdfTextToMarkdown, slugifyBlogTitle } from '@/modules/blogs/lib/blog-schema';

interface MockDbBlog {
    id: string;
    slug: string;
    title: string;
    publishedAt: Date;
    excerpt: string;
    content: string;
    imageUrl: string | null;
    pdfUrl: string | null;
    tags: string[];
    contributors: string[];
    status: 'DRAFT' | 'PUBLISHED';
    isFeaturedHome: boolean;
    createdById: string | null;
    createdAt: Date;
    updatedAt: Date;
}

const mockBlogState = {
    session: null as { sub: string; email: string; name: string; role: 'SUPER_ADMIN' | 'ADMIN' } | null,
    blogPosts: [] as MockDbBlog[],
};

vi.mock('next/cache', () => ({
    revalidatePath: vi.fn(),
}));

vi.mock('@/lib/auth', async () => {
    const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
    return {
        ...actual,
        requireAdminSession: vi.fn(async () => {
            if (!mockBlogState.session) throw new actual.AuthError('Unauthorized: Admin login required.', 401);
            return mockBlogState.session;
        }),
    };
});

vi.mock('@/lib/db', () => ({
    prisma: {
        blogPost: {
            findMany: vi.fn(async ({ where }: { where?: { status?: string } } = {}) => {
                return mockBlogState.blogPosts
                    .filter((p) => !where?.status || p.status === where.status)
                    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
            }),
            findFirst: vi.fn(async ({ where }: { where: { slug?: string; status?: string } }) => {
                return (
                    mockBlogState.blogPosts.find(
                        (p) =>
                            (!where.slug || p.slug === where.slug) &&
                            (!where.status || p.status === where.status)
                    ) || null
                );
            }),
            findUnique: vi.fn(async ({ where }: { where: { id?: string; slug?: string } }) => {
                return (
                    mockBlogState.blogPosts.find((p) => (where.id ? p.id === where.id : p.slug === where.slug)) || null
                );
            }),
            create: vi.fn(async ({ data }: { data: Omit<MockDbBlog, 'id' | 'createdAt' | 'updatedAt'> }) => {
                if (mockBlogState.blogPosts.some((p) => p.slug === data.slug)) {
                    const err = new Error('Unique constraint') as Error & { code: string };
                    err.code = 'P2002';
                    throw err;
                }
                const post: MockDbBlog = {
                    ...data,
                    id: `blg_${mockBlogState.blogPosts.length + 1}`,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };
                mockBlogState.blogPosts.push(post);
                return post;
            }),
            update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<MockDbBlog> }) => {
                const idx = mockBlogState.blogPosts.findIndex((p) => p.id === where.id);
                if (idx < 0) {
                    const err = new Error('Not found') as Error & { code: string };
                    err.code = 'P2025';
                    throw err;
                }
                mockBlogState.blogPosts[idx] = { ...mockBlogState.blogPosts[idx], ...data, updatedAt: new Date() };
                return mockBlogState.blogPosts[idx];
            }),
            delete: vi.fn(async ({ where }: { where: { id: string } }) => {
                const idx = mockBlogState.blogPosts.findIndex((p) => p.id === where.id);
                if (idx >= 0) mockBlogState.blogPosts.splice(idx, 1);
                return { ok: true };
            }),
        },
    },
}));

describe('Friday Facts & Blogs CMS', () => {
    beforeEach(() => {
        mockBlogState.session = null;
        mockBlogState.blogPosts = [];
    });

    it('converts extracted PDF text into formatted Markdown headings, lists, and excerpt', () => {
        const result = convertPdfTextToMarkdown(
            [
                'NEUROMORPHIC CHIPS\n\nKEY TAKEAWAYS\n• Mimics biological neurons with spiking networks\n• Ultra-low power edge inference\n1. Spiking Neural Architecture\nNeuromorphic silicon processes asynchronous events directly in hardware.\nPage 1',
            ],
            { fallbackTitle: 'neuromorphic_friday_fact.pdf' }
        );

        expect(result.title).toBe('NEUROMORPHIC CHIPS');
        expect(result.markdown).toContain('## KEY TAKEAWAYS');
        expect(result.markdown).toContain('- Mimics biological neurons with spiking networks');
        expect(result.markdown).toContain('## 1. Spiking Neural Architecture');
        expect(result.markdown).not.toContain('Page 1');
        expect(result.excerpt).toContain('Neuromorphic silicon');
        expect(slugifyBlogTitle('Friday Fact: Photonics Chips!')).toBe('friday-fact-photonics-chips');
    });

    it('blocks unauthorized blog writes and merges/sorts published blogs strictly newest-first', async () => {
        const blogsApi = await import('@/app/api/admin/blogs/route');
        const blogDetailApi = await import('@/app/api/admin/blogs/[id]/route');
        const { getAllBlogs, getHomeBlogs, getBlogById } = await import('@/modules/blogs/lib/data');

        // Unauthenticated POST fails with 401
        const unauthRes = await blogsApi.POST(
            new NextRequest('http://localhost/api/admin/blogs', {
                method: 'POST',
                body: JSON.stringify({ title: 'Unauthorized' }),
            })
        );
        expect(unauthRes.status).toBe(401);

        mockBlogState.session = { sub: 'adm_1', email: 'admin@ecesoc.in', name: 'Admin', role: 'ADMIN' };

        // Create a Draft post (should NOT appear publicly)
        await blogsApi.POST(
            new NextRequest('http://localhost/api/admin/blogs', {
                method: 'POST',
                body: JSON.stringify({
                    title: 'Unpublished Draft Fact',
                    slug: 'unpublished-draft-fact',
                    publishedAt: '2026-12-25T12:00:00.000Z',
                    excerpt: 'This draft post must stay hidden from visitors.',
                    content: '## Draft Content\nStill in progress.',
                    tags: ['Draft'],
                    contributors: [],
                    status: 'DRAFT',
                    isFeaturedHome: true,
                }),
            })
        );

        // Create two Published Friday Facts with different dates
        const olderCreated = await blogsApi.POST(
            new NextRequest('http://localhost/api/admin/blogs', {
                method: 'POST',
                body: JSON.stringify({
                    title: 'Silicon Photonics Brief',
                    slug: 'silicon-photonics-brief',
                    publishedAt: '2026-12-11T12:00:00.000Z',
                    excerpt: 'Light-based interconnects inside next-generation data center chips.',
                    content: '## Overview\nSilicon photonics moves data with lasers instead of copper.',
                    tags: ['Friday Fact', 'Photonics'],
                    contributors: ['Priya Sharma'],
                    status: 'PUBLISHED',
                    isFeaturedHome: true,
                }),
            })
        );
        expect(olderCreated.status).toBe(201);

        const newerCreated = await blogsApi.POST(
            new NextRequest('http://localhost/api/admin/blogs', {
                method: 'POST',
                body: JSON.stringify({
                    title: 'Quantum Error Correction Milestone',
                    slug: 'quantum-error-correction-friday',
                    publishedAt: '2026-12-18T12:00:00.000Z',
                    excerpt: 'How surface codes stabilize fragile logical qubits at scale.',
                    content: '## Logical Qubits\nBelow-threshold error correction changes quantum computing.',
                    pdfUrl: '/api/assets/test_pdf',
                    tags: ['Friday Fact', 'Quantum'],
                    contributors: ['Ananya Verma'],
                    status: 'PUBLISHED',
                    isFeaturedHome: true,
                }),
            })
        );
        expect(newerCreated.status).toBe(201);
        const newerJson = await newerCreated.json();

        const allBlogs = await getAllBlogs();
        // Draft stays hidden; newest Dec 18 post is strictly first, followed by Dec 11, followed by Mar 6 legacy post
        expect(allBlogs.some((b) => b.id === 'unpublished-draft-fact')).toBe(false);
        expect(allBlogs[0].id).toBe('quantum-error-correction-friday');
        expect(allBlogs[1].id).toBe('silicon-photonics-brief');
        expect(allBlogs[2].id).toBe('ai-impact-summit-2026'); // Latest static archive post (March 6, 2026)

        // Home page also receives latest 7 sorted newest-first
        const homeBlogs = await getHomeBlogs();
        expect(homeBlogs).toHaveLength(7);
        expect(homeBlogs[0].id).toBe('quantum-error-correction-friday');
        expect(homeBlogs[1].id).toBe('silicon-photonics-brief');

        // Single post lookup works for both DB post and legacy markdown post
        const fetchedNew = await getBlogById('quantum-error-correction-friday');
        expect(fetchedNew?.pdfUrl).toBe('/api/assets/test_pdf');
        const fetchedLegacy = await getBlogById('6g-networks-vision');
        expect(fetchedLegacy?.title).toContain('6G Networks');

        // Admin edit & delete work cleanly
        const patchRes = await blogDetailApi.PATCH(
            new NextRequest(`http://localhost/api/admin/blogs/${newerJson.post.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ title: 'Updated Quantum Milestone' }),
            }),
            { params: Promise.resolve({ id: newerJson.post.id }) }
        );
        expect(patchRes.status).toBe(200);
        expect((await getBlogById('quantum-error-correction-friday'))?.title).toBe('Updated Quantum Milestone');

        const delRes = await blogDetailApi.DELETE(
            new NextRequest(`http://localhost/api/admin/blogs/${newerJson.post.id}`, { method: 'DELETE' }),
            { params: Promise.resolve({ id: newerJson.post.id }) }
        );
        expect(delRes.status).toBe(200);
        expect((await getAllBlogs())[0].id).toBe('silicon-photonics-brief');
    });
});
