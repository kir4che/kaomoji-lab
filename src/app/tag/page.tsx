import { promises as fs } from 'fs';
import path from 'path';

import type { Metadata } from 'next';

import JsonLd from '@/components/atoms/JsonLd';
import Breadcrumb from '@/components/molecules/Breadcrumb';
import { t } from '@/lib/i18n';
import { buildCollectionPageJsonLd, buildOgAndTwitter, SITE_NAME } from '@/lib/seo';
import { getAllTags, readIndexFile } from '@/services/dataService';
import type { CategoryData, IndexData, Tag } from '@/types/Kaomoji';
import type { Language } from '@/types/Language';

import TagPage from './client';

export const dynamic = 'force-static';

interface TagInfo {
  tag: Tag;
  count: number;
}

export async function generateMetadata(): Promise<Metadata> {
  const lang: Language = 'zh-tw';
  const title = t('metaTagTitle', lang);
  const description = t('metaTagDescription', lang);

  return {
    title,
    description,
    keywords: t('metaTagKeywords', lang).split(','),
    alternates: {
      canonical: '/tag',
    },
    ...buildOgAndTwitter({
      title: t('metaTagOgTitle', lang),
      description: t('metaTagOgDescription', lang),
      path: '/tag',
    }),
  };
}

const TagPageContainer = async () => {
  const allTags = await getAllTags();
  const indexData: IndexData = await readIndexFile();

  const dataDirectory = path.join(process.cwd(), 'public/data');

  // 並行讀取所有分類檔案
  const categoryDataPromises = indexData.categories.map(async (category) => {
    const filePath = path.join(dataDirectory, 'categories', `${category.id}.json`);
    const res = await fs.readFile(filePath, 'utf8');
    const categoryData: CategoryData = JSON.parse(res);
    return categoryData.items ?? [];
  });

  const allKaomojis = (await Promise.all(categoryDataPromises)).flat();

  const tagCountMap = new Map<string, number>();
  for (const item of allKaomojis) {
    for (const tagId of item.tags) {
      tagCountMap.set(tagId, (tagCountMap.get(tagId) || 0) + 1);
    }
  }

  const tagInfo: TagInfo[] = allTags
    .map((tag) => ({
      tag,
      count: tagCountMap.get(tag.id) || 0,
    }))
    .sort((a, b) => b.count - a.count);

  const breadcrumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '標籤一覽', path: '/tag' },
  ];

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: t('metaTagTitle', 'zh-tw'),
          description: t('metaTagDescription', 'zh-tw'),
          path: '/tag',
          itemCount: tagInfo.length,
          breadcrumbs,
        })}
      />
      <Breadcrumb items={breadcrumbs} />
      <TagPage allTags={tagInfo} />
    </>
  );
};

export default TagPageContainer;
