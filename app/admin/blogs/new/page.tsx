import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { BlogEditor } from '@/modules/admin/components/blog-editor';

export const dynamic = 'force-dynamic';

export default async function NewBlogPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    return (
        <AdminShell
            session={session}
            title="Upload Friday Fact / Blog"
            subtitle="Import a PDF to auto-generate Markdown or author directly — newest publish dates appear first automatically."
        >
            <BlogEditor />
        </AdminShell>
    );
}
