import { promises as fs } from 'fs';
import path from 'path';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import JsonLd from '@/components/atoms/JsonLd';
import Breadcrumb from '@/components/molecules/Breadcrumb';
import { t } from '@/lib/i18n';
import { buildCollectionPageJsonLd, buildOgAndTwitter, SITE_NAME } from '@/lib/seo';
import { getAllTags } from '@/services/dataService';
import type { CategoryData, CategorySummary, IndexData, KaomojiItem, Tag } from '@/types/Kaomoji';
import type { Language } from '@/types/Language';

import TagPageClient from './client';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  try {
    const allTags = await getAllTags();
    return allTags.map((tag) => ({
      tag: tag.id,
    }));
  } catch {
    return [];
  }
}

const dataDirectory = path.join(process.cwd(), 'public/data');

interface Props {
  params: Promise<{
    tag: string;
  }>;
}

const getTagBySlugOrId = cache(async (slugOrId: string): Promise<Tag | undefined> => {
  try {
    const allTags = await getAllTags();
    const slug = slugOrId.toLowerCase();
    return allTags.find(
      (tagItem) =>
        tagItem.id === slugOrId ||
        tagItem.name.en.toLowerCase() === slug ||
        tagItem.name['zh-tw'].toLowerCase() === slug
    );
  } catch {
    return undefined;
  }
});

interface TagPageData {
  kaomojis: KaomojiItem[];
  relatedTags: { tag: Tag; count: number }[];
  relatedCategories: { category: CategorySummary; count: number }[];
}

const getTagPageData = cache(async (tagId: string): Promise<TagPageData> => {
  try {
    const [indexFile, allTags] = await Promise.all([
      fs.readFile(path.join(dataDirectory, 'index.json'), 'utf8'),
      getAllTags(),
    ]);
    const indexData: IndexData = JSON.parse(indexFile);

    // 並行讀取所有分類檔案
    const categoryEntries = await Promise.all(
      indexData.categories.map(async (categorySummary) => {
        const filePath = path.join(dataDirectory, 'categories', `${categorySummary.id}.json`);
        const fileContent = await fs.readFile(filePath, 'utf8');
        const categoryData: CategoryData = JSON.parse(fileContent);
        return { summary: categorySummary, items: categoryData.items || [] };
      })
    );

    const kaomojis: KaomojiItem[] = [];
    const coTagCounts = new Map<string, number>();
    const relatedCategories: { category: CategorySummary; count: number }[] = [];

    for (const { summary, items } of categoryEntries) {
      let matchedInCategory = 0;
      for (const item of items) {
        if (item.tags.includes(tagId)) {
          kaomojis.push(item);
          matchedInCategory += 1;
          for (const otherTagId of item.tags) {
            if (otherTagId !== tagId) {
              coTagCounts.set(otherTagId, (coTagCounts.get(otherTagId) || 0) + 1);
            }
          }
        }
      }
      if (matchedInCategory > 0) {
        relatedCategories.push({ category: summary, count: matchedInCategory });
      }
    }

    const tagMap = new Map<string, Tag>(allTags.map((item) => [item.id, item]));
    const relatedTags = Array.from(coTagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(([otherId, count]) => {
        const found = tagMap.get(otherId);
        return found ? { tag: found, count } : null;
      })
      .filter((entry): entry is { tag: Tag; count: number } => entry !== null);

    relatedCategories.sort((a, b) => b.count - a.count);

    return {
      kaomojis,
      relatedTags,
      relatedCategories: relatedCategories.slice(0, 6),
    };
  } catch {
    notFound();
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang: Language = 'zh-tw';
  const { tag: slug } = await params;

  const tag = await getTagBySlugOrId(slug);

  if (!tag) notFound();

  const canonicalPath = `/tag/${encodeURIComponent(tag.id)}`;
  const tagName = tag.name[lang] || tag.name.en;
  const { kaomojis } = await getTagPageData(tag.id);
  const title = `${tagName}顏文字｜共 ${kaomojis.length.toLocaleString()} 款可愛表情一鍵複製`;
  const description = t('metaTagPageDescription', lang, {
    tag: tagName,
    count: kaomojis.length.toLocaleString(),
  });
  const keywords = t('metaTagPageKeywords', lang, { tag: tagName }).split(',');
  keywords.push(`${tagName}顏文字`, `${tagName} 顏文字`, `${tagName} Kaomoji`);

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalPath,
    },
    ...buildOgAndTwitter({
      title,
      description,
      path: canonicalPath,
    }),
  };
}

const TagPage = async ({ params }: Props) => {
  const lang: Language = 'zh-tw';
  const { tag: slug } = await params;

  const tag = await getTagBySlugOrId(slug);

  if (!tag) notFound();

  const tagName = tag.name[lang] || tag.name.en;
  const { kaomojis, relatedTags, relatedCategories } = await getTagPageData(tag.id);
  const canonicalPath = `/tag/${encodeURIComponent(tag.id)}`;
  const description = t('metaTagPageDescription', lang, {
    tag: tagName,
    count: kaomojis.length.toLocaleString(),
  });
  const breadcrumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '標籤一覽', path: '/tag' },
    { name: tagName, path: canonicalPath },
  ];

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${tagName}顏文字`,
          description,
          path: canonicalPath,
          itemCount: kaomojis.length,
          sampleItems: kaomojis,
          breadcrumbs,
        })}
      />
      <Breadcrumb items={breadcrumbs} />
      <TagPageClient
        kaomojis={kaomojis}
        tagName={tagName}
        relatedTags={relatedTags}
        relatedCategories={relatedCategories}
      />
    </>
  );
};

export default TagPage;
