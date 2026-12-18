import type { MetadataRoute } from 'next';
import { getAppBaseUrl } from '@/lib/app-url';
import dbConnect from '@/lib/db';
import BlogPost from '@/models/BlogPost';
import Member from '@/models/Member';

export const dynamic = 'force-dynamic';

const STATIC_ROUTES = [
  '',
  '/about',
  '/membership',
  '/membership/student',
  '/membership/collaborator',
  '/membership/professional',
  '/membership/senior',
  '/membership/fellow',
  '/membership/status',
  '/honorary-fellow',
  '/conferences',
  '/events',
  '/projects',
  '/publications',
  '/blog',
  '/members',
  '/members/verify',
  '/contact',
  '/privacy',
  '/terms',
  '/code-of-conduct',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppBaseUrl();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.7,
  }));

  try {
    await dbConnect();
    const [posts, members] = await Promise.all([
      BlogPost.find({ status: 'published' }).select('slug updatedAt').lean(),
      Member.find({ status: 'active' }).select('membershipId updatedAt').lean(),
    ]);

    for (const post of posts) {
      entries.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt ? new Date(post.updatedAt) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
      });
    }

    for (const member of members) {
      entries.push({
        url: `${baseUrl}/members/${member.membershipId}`,
        lastModified: member.updatedAt ? new Date(member.updatedAt) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // Fallback to static routes if database is unavailable during build
  }

  return entries;
}
