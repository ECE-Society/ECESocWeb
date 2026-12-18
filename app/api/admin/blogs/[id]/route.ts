import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { blogPostPatchSchema } from '@/modules/blogs/lib/blog-schema';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const post = await prisma.blogPost.findUnique({ where: { id } });
        if (!post) {
            return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 });
        }
        return NextResponse.json({ post });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const body = await req.json();
        const data = blogPostPatchSchema.parse(body);

        const existing = await prisma.blogPost.findUnique({
            where: { id },
            select: { slug: true },
        });
        if (!existing) {
            return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 });
        }

        const post = await prisma.blogPost.update({
            where: { id },
            data: {
                ...(data.title !== undefined ? { title: data.title } : {}),
                ...(data.slug !== undefined ? { slug: data.slug } : {}),
                ...(data.publishedAt !== undefined ? { publishedAt: data.publishedAt } : {}),
                ...(data.excerpt !== undefined ? { excerpt: data.excerpt } : {}),
                ...(data.content !== undefined ? { content: data.content } : {}),
                ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
                ...(data.pdfUrl !== undefined ? { pdfUrl: data.pdfUrl } : {}),
                ...(data.tags !== undefined ? { tags: data.tags } : {}),
                ...(data.contributors !== undefined ? { contributors: data.contributors } : {}),
                ...(data.status !== undefined ? { status: data.status } : {}),
                ...(data.isFeaturedHome !== undefined ? { isFeaturedHome: data.isFeaturedHome } : {}),
            },
        });

        revalidatePath('/');
        revalidatePath('/blogs');
        revalidatePath(`/blogs/${existing.slug}`);
        revalidatePath(`/blogs/${post.slug}`);

        return NextResponse.json({ post });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const existing = await prisma.blogPost.findUnique({
            where: { id },
            select: { slug: true },
        });
        if (!existing) {
            return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 });
        }

        await prisma.blogPost.delete({ where: { id } });

        revalidatePath('/');
        revalidatePath('/blogs');
        revalidatePath(`/blogs/${existing.slug}`);

        return NextResponse.json({ ok: true });
    } catch (err) {
        return handleApiError(err);
    }
}
