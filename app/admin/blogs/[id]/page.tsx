import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { BlogEditor } from '@/modules/admin/components/blog-editor';
import { buildInitialBlogEditorState } from '@/modules/blogs/lib/blog-schema';

export const dynamic = 'force-dynamic';

export default async function EditBlogPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const { id } = await params;
    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) notFound();

    return (
        <AdminShell
            session={session}
            title={post.title}
            subtitle={`Edit post details, PDF attachment, or Markdown (/blogs/${post.slug}).`}
        >
            <BlogEditor initialData={buildInitialBlogEditorState(post as unknown as Record<string, unknown>)} />
        </AdminShell>
    );
}
