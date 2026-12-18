import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { prisma } from '@/lib/db';
import { BlogPost } from '../types';
import { formatBlogDate } from './blog-schema';

const contentDir = path.join(process.cwd(), 'content', 'blogs');

const orderedIds = [
    'ai-impact-summit-2026',
    'aesa-revolution',
    'dhruv64-milestone',
    'optimus-gen-2',
    'attention-paper',
    '6g-networks-vision',
    'ai-in-chip-design',
    'semiconductor-manufacturing',
];

interface SortableBlogPost extends BlogPost {
    _sortTs: number;
    _isFeaturedHome: boolean;
}

export function parseBlogTimestamp(dateStr: string): number {
    const parsed = Date.parse(dateStr);
    return Number.isNaN(parsed) ? 0 : parsed;
}

export function sortBlogsNewestFirst<T extends { date: string; _sortTs?: number }>(posts: T[]): T[] {
    return [...posts].sort((a, b) => {
        const tsA = a._sortTs ?? parseBlogTimestamp(a.date);
        const tsB = b._sortTs ?? parseBlogTimestamp(b.date);
        return tsB - tsA;
    });
}

function readStaticPost(id: string): SortableBlogPost | null {
    try {
        const fullPath = path.join(contentDir, `${id}.md`);
        const fileContents = fs.readFileSync(fullPath, 'utf8');
        const { data, content } = matter(fileContents);
        const dateStr = String(data.date || '');

        return {
            id,
            title: String(data.title || id),
            date: dateStr,
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            excerpt: String(data.excerpt || ''),
            image: data.image ? String(data.image) : undefined,
            contributors: Array.isArray(data.contributors) ? data.contributors.map(String) : [],
            content,
            _sortTs: parseBlogTimestamp(dateStr),
            _isFeaturedHome: true,
        };
    } catch {
        return null;
    }
}

export function getStaticMarkdownBlogs(): BlogPost[] {
    const list: SortableBlogPost[] = [];
    for (const id of orderedIds) {
        const post = readStaticPost(id);
        if (post) list.push(post);
    }
    return sortBlogsNewestFirst(list).map(({ _sortTs: _, _isFeaturedHome: __, ...post }) => {
        void _;
        void __;
        return post;
    });
}

async function getPublishedDbBlogs(): Promise<SortableBlogPost[]> {
    try {
        const rows = await prisma.blogPost.findMany({
            where: { status: 'PUBLISHED' },
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        });

        return rows.map((row) => ({
            id: row.slug,
            title: row.title,
            date: formatBlogDate(row.publishedAt),
            tags: row.tags,
            excerpt: row.excerpt,
            content: row.content,
            image: row.imageUrl ?? undefined,
            pdfUrl: row.pdfUrl ?? undefined,
            contributors: row.contributors,
            _sortTs: row.publishedAt.getTime(),
            _isFeaturedHome: row.isFeaturedHome,
        }));
    } catch {
        return [];
    }
}

export async function getAllBlogs(): Promise<BlogPost[]> {
    const dbPosts = await getPublishedDbBlogs();
    const bySlug = new Map<string, SortableBlogPost>();

    for (const id of orderedIds) {
        const post = readStaticPost(id);
        if (post) bySlug.set(post.id, post);
    }

    // DB posts override static slugs if identical and add all admin-uploaded posts
    for (const dbPost of dbPosts) {
        bySlug.set(dbPost.id, dbPost);
    }

    const sorted = sortBlogsNewestFirst(Array.from(bySlug.values()));
    return sorted.map((item) => ({
        id: item.id,
        title: item.title,
        date: item.date,
        tags: item.tags,
        excerpt: item.excerpt,
        content: item.content,
        image: item.image,
        pdfUrl: item.pdfUrl,
        contributors: item.contributors,
    }));
}

export async function getHomeBlogs(): Promise<BlogPost[]> {
    const dbPosts = await getPublishedDbBlogs();
    const bySlug = new Map<string, SortableBlogPost>();

    for (const id of orderedIds) {
        const post = readStaticPost(id);
        if (post) bySlug.set(post.id, post);
    }
    for (const dbPost of dbPosts) {
        bySlug.set(dbPost.id, dbPost);
    }

    const featured = sortBlogsNewestFirst(
        Array.from(bySlug.values()).filter((p) => p._isFeaturedHome)
    ).slice(0, 7);

    return featured.map((item) => ({
        id: item.id,
        title: item.title,
        date: item.date,
        tags: item.tags,
        excerpt: item.excerpt,
        content: item.content,
        image: item.image,
        pdfUrl: item.pdfUrl,
        contributors: item.contributors,
    }));
}

export async function getBlogById(id: string): Promise<BlogPost | null> {
    try {
        const row = await prisma.blogPost.findFirst({
            where: { slug: id, status: 'PUBLISHED' },
        });
        if (row) {
            return {
                id: row.slug,
                title: row.title,
                date: formatBlogDate(row.publishedAt),
                tags: row.tags,
                excerpt: row.excerpt,
                content: row.content,
                image: row.imageUrl ?? undefined,
                pdfUrl: row.pdfUrl ?? undefined,
                contributors: row.contributors,
            };
        }
    } catch {
        // Fallback to static markdown if DB is unreachable
    }

    const staticPost = readStaticPost(id);
    if (!staticPost) return null;
    return {
        id: staticPost.id,
        title: staticPost.title,
        date: staticPost.date,
        tags: staticPost.tags,
        excerpt: staticPost.excerpt,
        content: staticPost.content,
        image: staticPost.image,
        contributors: staticPost.contributors,
    };
}
