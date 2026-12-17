import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { AdminUsersManager } from '@/modules/admin/components/admin-users-manager';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    if (session.role !== 'SUPER_ADMIN') {
        return (
            <AdminShell
                session={session}
                title="Manage Admins"
                subtitle="Restricted to Super Admin accounts."
            >
                <div className="rounded-3xl border border-amber-400/30 bg-amber-500/10 p-8 space-y-4">
                    <h2 className="text-xl font-black uppercase font-headline text-amber-200">
                        Super Admin Access Required
                    </h2>
                    <p className="text-sm text-amber-200/80 max-w-xl">
                        You are signed in as <code className="font-mono">{session.role}</code>. Only a{' '}
                        <code className="font-mono">SUPER_ADMIN</code> can add, edit roles for, or remove admin
                        accounts.
                    </p>
                    <Link
                        href="/admin"
                        className="inline-flex px-5 py-2.5 rounded-full bg-white text-[#080808] text-xs font-black uppercase tracking-wider hover:bg-[#2DD4BF] transition-colors"
                    >
                        Return to Overview
                    </Link>
                </div>
            </AdminShell>
        );
    }

    const users = await prisma.adminUser.findMany({
        orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true,
            _count: {
                select: { events: true },
            },
        },
    });

    const serialized = users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
    }));

    return (
        <AdminShell
            session={session}
            title="Manage Admins"
            subtitle="Add team administrators, assign roles, reset passwords, and manage access."
        >
            <AdminUsersManager currentUserId={session.sub} initialUsers={serialized} />
        </AdminShell>
    );
}
