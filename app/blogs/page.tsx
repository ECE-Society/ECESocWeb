import { getAllBlogs } from '@/modules/blogs/lib/data';
import { BlogsClient } from './blogs-client';

export const dynamic = 'force-dynamic';

export default async function BlogListingPage() {
    const posts = await getAllBlogs();
    return <BlogsClient posts={posts} />;
}
