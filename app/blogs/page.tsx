import type { Metadata } from 'next';
import { getAllBlogs } from '@/modules/blogs/lib/data';
import { BlogsClient } from './blogs-client';

export const revalidate = 60;

export const metadata: Metadata = {
    title: 'Friday Facts & Technical Blogs',
    description:
        'Explore weekly Friday Facts and technical investigations from ECE Society BIT Mesra — covering VLSI, semiconductors, AI hardware, 6G wireless, and embedded systems.',
    alternates: {
        canonical: '/blogs',
    },
    openGraph: {
        title: 'Friday Facts & Technical Blogs | ECE Society – BIT Mesra',
        description:
            'Weekly Friday Facts and technical deep-dives by ECE Society students at BIT Mesra.',
        url: 'https://www.ecesocbitm.in/blogs',
    },
};

export default async function BlogListingPage() {
    const posts = await getAllBlogs();
    return <BlogsClient posts={posts} />;
}
