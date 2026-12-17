'use client';

import { useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    KeyRound,
    Loader2,
    ShieldCheck,
    Trash2,
    UserPlus,
} from 'lucide-react';

export interface AdminUserItem {
    id: string;
    name: string;
    email: string;
    role: 'SUPER_ADMIN' | 'ADMIN';
    createdAt: string;
    updatedAt: string;
    _count: { events: number };
}

interface AdminUsersManagerProps {
    currentUserId: string;
    initialUsers: AdminUserItem[];
}

function formatDate(iso: string) {
    return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date(iso));
}

export function AdminUsersManager({ currentUserId, initialUsers }: AdminUsersManagerProps) {
    const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'ADMIN' | 'SUPER_ADMIN'>('ADMIN');
    const [creating, setCreating] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [resetUserId, setResetUserId] = useState<string | null>(null);
    const [resetPassword, setResetPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        setError(null);
        setNotice(null);

        try {
            const res = await fetch('/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, role }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not create admin user.');

            setUsers((prev) => [json.user, ...prev]);
            setName('');
            setEmail('');
            setPassword('');
            setRole('ADMIN');
            setNotice(`Added admin account for ${json.user.email}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create admin user.');
        } finally {
            setCreating(false);
        }
    };

    const handleRoleChange = async (userId: string, newRole: 'ADMIN' | 'SUPER_ADMIN') => {
        setBusyId(userId);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: newRole }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not update role.');

            setUsers((prev) => prev.map((u) => (u.id === userId ? json.user : u)));
            setNotice(`Updated role for ${json.user.email} to ${json.user.role}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update role.');
        } finally {
            setBusyId(null);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!resetUserId) return;
        setBusyId(resetUserId);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/users/${resetUserId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: resetPassword }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not reset password.');

            setResetUserId(null);
            setResetPassword('');
            setNotice(`Password updated for ${json.user.email}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to reset password.');
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (user: AdminUserItem) => {
        if (!window.confirm(`Remove admin access for ${user.email}? Events they created will remain intact.`)) {
            return;
        }
        setBusyId(user.id);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE' });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not delete admin user.');

            setUsers((prev) => prev.filter((u) => u.id !== user.id));
            setNotice(`Removed admin ${user.email}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to remove admin.');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-8">
            {error && (
                <div
                    role="alert"
                    className="p-4 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 text-xs flex items-center gap-2.5"
                >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {notice && (
                <div
                    role="status"
                    className="p-4 rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-xs flex items-center gap-2.5"
                >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{notice}</span>
                </div>
            )}

            {/* Add Admin Form */}
            <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF]">
                        <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-black uppercase tracking-tight font-headline text-white">
                            Add New Admin
                        </h2>
                        <p className="text-xs text-neutral-400">
                            New admins sign in directly at <code className="font-mono">/admin/login</code> using the
                            credentials below.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <div>
                        <label htmlFor="new-admin-name" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Full Name
                        </label>
                        <input
                            id="new-admin-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Priya Sharma"
                            className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>

                    <div>
                        <label htmlFor="new-admin-email" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Email Address
                        </label>
                        <input
                            id="new-admin-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="priya@bitmesra.ac.in"
                            className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>

                    <div>
                        <label htmlFor="new-admin-password" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                            Temporary Password
                        </label>
                        <input
                            id="new-admin-password"
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 8 characters"
                            className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>

                    <div className="flex gap-2.5 items-end">
                        <div className="flex-1">
                            <label htmlFor="new-admin-role" className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                                Role
                            </label>
                            <select
                                id="new-admin-role"
                                value={role}
                                onChange={(e) => setRole(e.target.value as 'ADMIN' | 'SUPER_ADMIN')}
                                className="w-full bg-[#161616] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#2DD4BF]/60"
                            >
                                <option value="ADMIN">ADMIN</option>
                                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={creating}
                            className="px-5 py-2.5 rounded-full bg-white text-[#080808] font-black uppercase tracking-wider text-xs hover:bg-[#2DD4BF] transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 h-[42px]"
                        >
                            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Admin'}
                        </button>
                    </div>
                </form>
            </section>

            {/* Password Reset Inline Drawer */}
            {resetUserId && (
                <form
                    onSubmit={handleResetPassword}
                    className="rounded-3xl border border-[#2DD4BF]/30 bg-[#111] p-6 flex flex-col sm:flex-row items-end gap-4"
                >
                    <div className="flex-1 w-full">
                        <label htmlFor="reset-admin-pw" className="block text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] mb-1.5">
                            Set New Password for {users.find((u) => u.id === resetUserId)?.email}
                        </label>
                        <input
                            id="reset-admin-pw"
                            type="password"
                            required
                            minLength={8}
                            value={resetPassword}
                            onChange={(e) => setResetPassword(e.target.value)}
                            placeholder="Enter new password (min 8 characters)"
                            className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={busyId === resetUserId}
                            className="px-5 py-2.5 rounded-full bg-[#2DD4BF] text-[#080808] font-black uppercase tracking-wider text-xs cursor-pointer disabled:opacity-60"
                        >
                            Update Password
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setResetUserId(null);
                                setResetPassword('');
                            }}
                            className="px-4 py-2.5 rounded-full border border-white/15 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* Admins Table */}
            <section className="rounded-3xl border border-white/10 bg-[#111]/90 overflow-hidden">
                <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-[#2DD4BF]" />
                        <h2 className="text-lg font-black uppercase tracking-tight font-headline text-white">
                            All Admins ({users.length})
                        </h2>
                    </div>
                    <span className="text-[11px] font-mono text-neutral-400">
                        Stored in PostgreSQL <code className="text-neutral-300">AdminUser</code> table
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                                <th className="py-3.5 px-6">Name</th>
                                <th className="py-3.5 px-6">Email</th>
                                <th className="py-3.5 px-6">Role</th>
                                <th className="py-3.5 px-6">Events Created</th>
                                <th className="py-3.5 px-6">Added On</th>
                                <th className="py-3.5 px-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-sm">
                            {users.map((u) => {
                                const isSelf = u.id === currentUserId;
                                const isBusy = busyId === u.id;
                                return (
                                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                                        <td className="py-4 px-6 font-bold text-white whitespace-nowrap">
                                            {u.name}
                                            {isSelf && (
                                                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/30">
                                                    You
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-4 px-6 font-mono text-xs text-neutral-300">
                                            {u.email}
                                        </td>
                                        <td className="py-4 px-6">
                                            <select
                                                aria-label={`Role for ${u.email}`}
                                                disabled={isSelf || isBusy}
                                                value={u.role}
                                                onChange={(e) =>
                                                    handleRoleChange(u.id, e.target.value as 'ADMIN' | 'SUPER_ADMIN')
                                                }
                                                className={`rounded-full px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-wider border bg-[#161616] disabled:opacity-60 ${
                                                    u.role === 'SUPER_ADMIN'
                                                        ? 'border-[#2DD4BF]/40 text-[#2DD4BF]'
                                                        : 'border-white/15 text-neutral-200'
                                                }`}
                                            >
                                                <option value="ADMIN">ADMIN</option>
                                                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                                            </select>
                                        </td>
                                        <td className="py-4 px-6 font-mono text-xs text-neutral-300">
                                            {u._count.events}
                                        </td>
                                        <td className="py-4 px-6 text-xs text-neutral-400 whitespace-nowrap">
                                            {formatDate(u.createdAt)}
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => {
                                                        setResetUserId(u.id);
                                                        setResetPassword('');
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-xs font-semibold text-neutral-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] transition-colors cursor-pointer disabled:opacity-50"
                                                >
                                                    <KeyRound className="w-3.5 h-3.5" />
                                                    Reset Password
                                                </button>
                                                {!isSelf && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleDelete(u)}
                                                        aria-label={`Remove ${u.email}`}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-500/20 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
