import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { blogPostInputSchema } from '@/modules/blogs/lib/blog-schema';

export async function GET() {
    try {
        await requireAdminSession();

        const posts = await prisma.blogPost.findMany({
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
            include: {
                createdBy: { select: { name: true, email: true } },
            },
        });

        return NextResponse.json({ posts });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await requireAdminSession();
        const body = await req.json();
        const data = blogPostInputSchema.parse(body);

        const post = await prisma.blogPost.create({
            data: {
                title: data.title,
                slug: data.slug,
                publishedAt: data.publishedAt,
                excerpt: data.excerpt,
                content: data.content,
                imageUrl: data.imageUrl ?? null,
                pdfUrl: data.pdfUrl ?? null,
                tags: data.tags,
                contributors: data.contributors,
                status: data.status,
                isFeaturedHome: data.isFeaturedHome,
                createdById: session.sub,
            },
        });

        revalidatePath('/');
        revalidatePath('/blogs');
        revalidatePath(`/blogs/${post.slug}`);

        return NextResponse.json({ post }, { status: 201 });
    } catch (err) {
        return handleApiError(err);
    }
}
