'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    BookOpen,
    CalendarDays,
    ExternalLink,
    LayoutDashboard,
    LogOut,
    PlusCircle,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { AdminSessionPayload } from '@/lib/auth';

interface AdminShellProps {
    session: AdminSessionPayload;
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
}

const navLinks = [
    { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true, superAdminOnly: false },
    { label: 'Events', href: '/admin/events', icon: CalendarDays, exact: false, superAdminOnly: false },
    { label: 'Create Event', href: '/admin/events/new', icon: PlusCircle, exact: true, superAdminOnly: false },
    { label: 'Friday Facts / Blogs', href: '/admin/blogs', icon: BookOpen, exact: false, superAdminOnly: false },
    { label: 'Registrations', href: '/admin/registrations', icon: Users, exact: false, superAdminOnly: false },
    { label: 'Manage Admins', href: '/admin/users', icon: ShieldCheck, exact: false, superAdminOnly: true },
];

export function AdminShell({ session, title, subtitle, actions, children }: AdminShellProps) {
    const pathname = usePathname();
    const router = useRouter();

    const handleLogout = async () => {
        await fetch('/api/admin/auth/logout', { method: 'POST' });
        router.push('/admin/login');
        router.refresh();
    };

    return (
        <div className="min-h-screen bg-[#080808] text-white pt-28 pb-20 px-4 sm:px-6 lg:px-10">
            <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
                {/* Sidebar */}
                <aside className="rounded-3xl border border-white/10 bg-[#111]/90 p-5 space-y-6 lg:sticky lg:top-28">
                    <div className="pb-4 border-b border-white/10 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#2DD4BF]">
                                ECESOC Console
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                                {session.role}
                            </span>
                        </div>
                        <p className="text-sm font-bold text-white truncate">{session.name}</p>
                        <p className="text-xs text-neutral-400 truncate">{session.email}</p>
                    </div>

                    <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                        {navLinks
                            .filter((item) => !item.superAdminOnly || session.role === 'SUPER_ADMIN')
                            .map((item) => {
                            const Icon = item.icon;
                            const isActive = item.exact
                                ? pathname === item.href
                                : pathname.startsWith(item.href) && pathname !== '/admin/events/new';
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`inline-flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                                        isActive
                                            ? 'bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/30'
                                            : 'text-neutral-300 hover:text-white hover:bg-white/5 border border-transparent'
                                    }`}
                                >
                                    <Icon className="w-4 h-4 shrink-0" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="pt-4 border-t border-white/10 flex lg:flex-col gap-2">
                        <Link
                            href="/events"
                            className="inline-flex items-center justify-center lg:justify-start gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-neutral-300 hover:text-[#2DD4BF] hover:bg-white/5 transition-colors"
                        >
                            <ExternalLink className="w-4 h-4" />
                            <span>Public Events Page</span>
                        </Link>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="inline-flex items-center justify-center lg:justify-start gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-neutral-300 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </aside>

                {/* Main Content */}
                <div className="space-y-8 min-w-0">
                    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
                        <div className="space-y-1">
                            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-headline">
                                {title}
                            </h1>
                            {subtitle && <p className="text-sm text-neutral-400">{subtitle}</p>}
                        </div>
                        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
                    </header>

                    {children}
                </div>
            </div>
        </div>
    );
}
