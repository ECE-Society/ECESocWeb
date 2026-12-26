import { MetadataRoute } from 'next';
import { getPublicEvents } from '@/modules/events/lib/event-queries';
import { getAllBlogs, parseBlogTimestamp } from '@/modules/blogs/lib/data';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.ecesocbitm.in';
  const [publicEvents, blogs] = await Promise.all([getPublicEvents(), getAllBlogs()]);

  const eventEntries: MetadataRoute.Sitemap = publicEvents.map((ev) => ({
    url: `${baseUrl}/events/${ev.slug}`,
    lastModified: ev.updatedAt,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const blogEntries: MetadataRoute.Sitemap = blogs.map((post) => {
    const ts = parseBlogTimestamp(post.date);
    return {
      url: `${baseUrl}/blogs/${post.id}`,
      lastModified: ts ? new Date(ts) : new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    };
  });

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/team`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/alumni`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...eventEntries,
    ...blogEntries,
  ];
}
