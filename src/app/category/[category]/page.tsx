import { promises as fs } from 'fs';
import path from 'path';

import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import JsonLd from '@/components/atoms/JsonLd';
import Breadcrumb from '@/components/molecules/Breadcrumb';
import { buildCollectionPageJsonLd, buildOgAndTwitter, SITE_NAME } from '@/lib/seo';
import { readIndexFile } from '@/services/dataService';
import type { CategoryData, CategorySummary, Tag } from '@/types/Kaomoji';

import CategoryPageClient from './client';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  try {
    const dataDirectory = path.join(process.cwd(), 'public/data');
    const indexPath = path.join(dataDirectory, 'index.json');
    const content = await fs.readFile(indexPath, 'utf-8');
    const indexData = JSON.parse(content);

    return (indexData?.categories || []).map((category: { id: string }) => ({
      category: category.id,
    }));
  } catch {
    return [];
  }
}

interface CategoryPageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const getCategoryData = cache(async (categoryId: string): Promise<CategoryData> => {
  const dataDirectory = path.join(process.cwd(), 'public/data/categories');
  const filePath = path.join(dataDirectory, `${categoryId}.json`);
  try {
    const fileContent = await fs.readFile(filePath, 'utf8');
    return JSON.parse(fileContent);
  } catch {
    notFound();
  }
});

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const categoryData = await getCategoryData(category);
  const categoryName = categoryData.name['zh-tw'] || categoryData.name.en || category;
  const count = categoryData.items.length;
  const canonicalPath = `/category/${encodeURIComponent(categoryData.id)}`;
  const title = `${categoryName}顏文字｜共 ${count.toLocaleString()} 款可愛表情一鍵複製`;
  const description = `探索「${categoryName}」分類下的所有顏文字！精選收錄 ${count.toLocaleString()} 個「${categoryName}」可愛特殊顏文字，支援一鍵複製貼上，適用於 Threads、IG 與 LINE。`;
  const keywords = [
    categoryName,
    `${categoryName}顏文字`,
    `${categoryName} 顏文字`,
    `${categoryName} Kaomoji`,
    '顏文字',
    '表情符號',
    '一鍵複製',
    'Kaomoji',
    'Japanese Emoticons',
  ];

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

const CategoryPage = async ({ params }: CategoryPageProps) => {
  const { category } = await params;
  const [categoryData, indexData] = await Promise.all([getCategoryData(category), readIndexFile()]);
  const categoryName = categoryData.name['zh-tw'] || categoryData.name.en || category;
  const canonicalPath = `/category/${encodeURIComponent(categoryData.id)}`;
  const description = `探索「${categoryName}」分類下的 ${categoryData.items.length.toLocaleString()} 個顏文字。`;

  // 統計此分類內最常見的標籤（前 16 個），供內連與延伸探索
  const tagCountMap = new Map<string, number>();
  for (const item of categoryData.items) {
    for (const tagId of item.tags) {
      tagCountMap.set(tagId, (tagCountMap.get(tagId) || 0) + 1);
    }
  }
  const tagMap = new Map<string, Tag>((indexData.tags || []).map((tag) => [tag.id, tag]));
  const relatedTags = Array.from(tagCountMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([tagId, count]) => {
      const tag = tagMap.get(tagId);
      return tag ? { tag, count } : null;
    })
    .filter((entry): entry is { tag: Tag; count: number } => entry !== null);

  const otherCategories: CategorySummary[] = (indexData.categories || [])
    .filter((c) => c.id !== categoryData.id)
    .sort((a, b) => b.itemCount - a.itemCount)
    .slice(0, 10);

  const breadcrumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '分類一覽', path: '/category' },
    { name: categoryName, path: canonicalPath },
  ];

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${categoryName}顏文字`,
          description,
          path: canonicalPath,
          itemCount: categoryData.items.length,
          sampleItems: categoryData.items,
          breadcrumbs,
        })}
      />
      <Breadcrumb items={breadcrumbs} />
      <CategoryPageClient
        categoryData={categoryData}
        relatedTags={relatedTags}
        otherCategories={otherCategories}
      />
    </>
  );
};

export default CategoryPage;
