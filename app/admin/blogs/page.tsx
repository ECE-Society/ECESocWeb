import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { BookOpen, Calendar, ExternalLink, FileText, Pencil, PlusCircle } from 'lucide-react';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { formatBlogDate } from '@/modules/blogs/lib/blog-schema';
import { getStaticMarkdownBlogs } from '@/modules/blogs/lib/data';

export const dynamic = 'force-dynamic';

export default async function AdminBlogsPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const [dbPosts, staticPosts] = await Promise.all([
        prisma.blogPost.findMany({
            orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        }),
        Promise.resolve(getStaticMarkdownBlogs()),
    ]);

    return (
        <AdminShell
            session={session}
            title="Friday Facts & Blogs"
            subtitle="Upload PDFs or write Markdown posts — latest dates automatically appear first on /blogs and the Home page."
            actions={
                <Link
                    href="/admin/blogs/new"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white text-[#080808] text-xs font-black uppercase tracking-wider hover:bg-[#2DD4BF] transition-colors"
                >
                    <PlusCircle className="w-4 h-4" />
                    Upload Friday Fact
                </Link>
            }
        >
            <div className="space-y-8">
                {/* Admin-Uploaded Posts */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                            Uploaded Posts ({dbPosts.length})
                        </h2>
                        <span className="text-xs font-mono text-neutral-400">Sorted newest publish date first</span>
                    </div>

                    {dbPosts.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-white/15 bg-[#111]/60 p-10 text-center space-y-4">
                            <BookOpen className="w-8 h-8 text-[#2DD4BF] mx-auto" />
                            <div className="space-y-1">
                                <p className="text-base font-bold text-white">No Friday Facts uploaded from Admin yet</p>
                                <p className="text-xs text-neutral-400 max-w-md mx-auto">
                                    Upload a Friday Fact PDF or write Markdown directly — published posts automatically
                                    place at the very top of <code className="font-mono">/blogs</code> above the{' '}
                                    {staticPosts.length} archive articles.
                                </p>
                            </div>
                            <Link
                                href="/admin/blogs/new"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2DD4BF] text-[#080808] text-xs font-black uppercase tracking-wider hover:bg-white transition-colors"
                            >
                                <PlusCircle className="w-4 h-4" />
                                Upload First Friday Fact
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {dbPosts.map((post) => (
                                <div
                                    key={post.id}
                                    className="rounded-3xl border border-white/10 bg-[#111]/90 p-5 flex flex-col sm:flex-row gap-5 items-start"
                                >
                                    <div className="relative w-full sm:w-28 aspect-square rounded-2xl overflow-hidden bg-[#161616] border border-white/10 shrink-0">
                                        {post.imageUrl ? (
                                            <Image src={post.imageUrl} alt={post.title} fill className="object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-neutral-500">
                                                <FileText className="w-6 h-6" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 space-y-2 w-full">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                                                    post.status === 'PUBLISHED'
                                                        ? 'border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                                                        : 'border-amber-400/35 bg-amber-400/10 text-amber-300'
                                                }`}
                                            >
                                                {post.status}
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-xs text-neutral-400">
                                                <Calendar className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                                {formatBlogDate(post.publishedAt)}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-black text-white leading-snug truncate">
                                            {post.title}
                                        </h3>
                                        <p className="text-xs text-neutral-400 line-clamp-2">{post.excerpt}</p>

                                        <div className="flex flex-wrap gap-2 pt-2">
                                            <Link
                                                href={`/admin/blogs/${post.id}`}
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#080808] text-[11px] font-black uppercase tracking-wider hover:bg-[#2DD4BF] transition-colors"
                                            >
                                                <Pencil className="w-3 h-3" />
                                                Edit
                                            </Link>
                                            {post.status === 'PUBLISHED' && (
                                                <Link
                                                    href={`/blogs/${post.slug}`}
                                                    target="_blank"
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 text-neutral-200 text-[11px] font-bold uppercase tracking-wider hover:border-[#2DD4BF]/40 transition-colors"
                                                >
                                                    <ExternalLink className="w-3 h-3" />
                                                    View
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Legacy Markdown Archive Summary */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/70 p-6 space-y-3">
                    <h2 className="text-sm font-black uppercase tracking-wider text-neutral-300 font-headline">
                        Built-in Markdown Archive ({staticPosts.length} Posts Preserved)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        {staticPosts.map((p) => (
                            <Link
                                key={p.id}
                                href={`/blogs/${p.id}`}
                                target="_blank"
                                className="p-3 rounded-2xl border border-white/10 bg-[#161616] hover:border-[#2DD4BF]/40 transition-colors space-y-1"
                            >
                                <span className="font-mono text-[10px] text-[#2DD4BF] block">{p.date}</span>
                                <span className="font-bold text-white line-clamp-1 block">{p.title}</span>
                            </Link>
                        ))}
                    </div>
                </section>
            </div>
        </AdminShell>
    );
}
