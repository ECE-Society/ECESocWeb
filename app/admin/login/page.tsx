'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';

export default function AdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Login failed.');
            }
            router.push('/admin');
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to sign in.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#080808] text-white flex items-center justify-center px-6 pt-24 pb-16">
            <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111]/90 p-8 sm:p-10 space-y-8 shadow-2xl">
                <div className="space-y-2 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF] mb-4">
                        <Lock className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#2DD4BF]">
                        ECESOC BIT Mesra
                    </span>
                    <h1 className="text-3xl font-black uppercase tracking-tight font-headline">
                        Admin Sign In
                    </h1>
                    <p className="text-xs text-neutral-400">
                        Manage events, custom registration forms, and Google Sheets sync.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="admin-email" className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Admin Email
                        </label>
                        <input
                            id="admin-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@ecesocbitm.in"
                            className="w-full bg-[#161616] border border-white/10 rounded-full px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>

                    <div>
                        <label htmlFor="admin-password" className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="admin-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password"
                                className="w-full bg-[#161616] border border-white/10 rounded-full pl-4 pr-12 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showPassword}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-neutral-400 hover:text-[#2DD4BF] transition-colors cursor-pointer"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p role="alert" className="text-xs text-red-400 text-center font-medium">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 rounded-full bg-white text-[#080808] font-black uppercase tracking-widest text-xs hover:bg-[#2DD4BF] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In'}
                    </button>
                </form>

                <div className="text-center pt-2 border-t border-white/10">
                    <Link href="/events" className="text-xs text-neutral-400 hover:text-[#2DD4BF] transition-colors">
                        ← Back to Public Events
                    </Link>
                </div>
            </div>
        </main>
    );
}
