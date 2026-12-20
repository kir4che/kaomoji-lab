import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo';
import { readIndexFile } from '@/services/dataService';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const indexData = await readIndexFile();
  const siteLastUpdated = indexData.lastUpdated;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: siteLastUpdated,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/category`,
      lastModified: siteLastUpdated,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/tag`,
      lastModified: siteLastUpdated,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/generator`,
      lastModified: siteLastUpdated,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = indexData.categories.map((category) => ({
    url: `${SITE_URL}/category/${encodeURIComponent(category.id)}`,
    lastModified: category.lastUpdated,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const tagRoutes: MetadataRoute.Sitemap = indexData.tags.map((tag) => ({
    url: `${SITE_URL}/tag/${encodeURIComponent(tag.id)}`,
    lastModified: siteLastUpdated,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...tagRoutes];
}
