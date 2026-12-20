import { promises as fs } from 'fs';
import path from 'path';

import type { Metadata } from 'next';

import JsonLd from '@/components/atoms/JsonLd';
import FaqSection from '@/components/molecules/FaqSection';
import { t } from '@/lib/i18n';
import {
  buildFaqJsonLd,
  buildOgAndTwitter,
  buildWebsiteJsonLd,
  formatRoundedCount,
  HOME_FAQ_ITEMS,
} from '@/lib/seo';
import { readIndexFile } from '@/services/dataService';
import type { CategorySummary, IndexData, KaomojiItem, Tag } from '@/types/Kaomoji';
import type { Language } from '@/types/Language';

import HomeClient from './client';

export const dynamic = 'force-static';

const INITIAL_SAMPLE_SIZE = 80;

export async function generateMetadata(): Promise<Metadata> {
  const lang: Language = 'zh-tw';
  const indexData = await readIndexFile();
  const count = formatRoundedCount(indexData.totalItems ?? 0);
  const title = t('metaHomeTitle', lang, { count });
  const description = t('metaHomeDescription', lang, { count });

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: t('metaHomeKeywords', lang).split(','),
    alternates: {
      canonical: '/',
    },
    ...buildOgAndTwitter({
      title: t('metaHomeOgTitle', lang, { count }),
      description: t('metaHomeOgDescription', lang, { count }),
      path: '/',
    }),
  };
}

const pickInitialKaomojis = (categoryItemsList: KaomojiItem[][], limit: number): KaomojiItem[] => {
  const result: KaomojiItem[] = [];
  const seen = new Set<string>();
  let round = 0;

  while (result.length < limit) {
    let addedInRound = false;

    for (const items of categoryItemsList) {
      if (result.length >= limit) break;
      const item = items[round];
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
        addedInRound = true;
      }
    }

    if (!addedInRound) break;
    round += 1;
  }

  return result;
};

const HomePage = async () => {
  const indexData: IndexData = await readIndexFile();
  const categories: CategorySummary[] = (indexData?.categories || []).map((c) => ({
    ...c,
    filePath: `categories/${c.id}.json`,
  }));

  const dataDirectory = path.join(process.cwd(), 'public/data');

  // 並行讀取所有分類檔案，於建置時抽取精選 80 筆供 SSR 首屏與爬蟲使用
  const categoryItemsList = await Promise.all(
    categories.map(async (category) => {
      const filePath = path.join(dataDirectory, 'categories', `${category.id}.json`);
      try {
        const res = await fs.readFile(filePath, 'utf8');
        const categoryData: { items?: KaomojiItem[] } = JSON.parse(res);
        return categoryData.items ?? [];
      } catch {
        return [];
      }
    })
  );

  const initialKaomojis = pickInitialKaomojis(categoryItemsList, INITIAL_SAMPLE_SIZE);
  const totalKaomojis =
    indexData.totalItems || categoryItemsList.reduce((sum, items) => sum + items.length, 0);

  // 統計全站熱門標籤（前 24 個），作為首頁內部連結與無結果推薦
  const tagCountMap = new Map<string, number>();
  for (const items of categoryItemsList) {
    for (const item of items) {
      for (const tagId of item.tags) {
        tagCountMap.set(tagId, (tagCountMap.get(tagId) || 0) + 1);
      }
    }
  }
  const popularTags: { tag: Tag; count: number }[] = (indexData.tags || [])
    .filter((tag) => tag.id !== 'other')
    .map((tag) => ({ tag, count: tagCountMap.get(tag.id) || 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 24);

  const description = t('metaHomeDescription', 'zh-tw', {
    count: formatRoundedCount(totalKaomojis),
  });

  return (
    <>
      <JsonLd data={buildWebsiteJsonLd(description)} />
      <JsonLd data={buildFaqJsonLd(HOME_FAQ_ITEMS)} />
      <HomeClient
        categories={categories}
        initialKaomojis={initialKaomojis}
        totalKaomojis={totalKaomojis}
        popularTags={popularTags}
      />
      <FaqSection title="常見問題" items={HOME_FAQ_ITEMS} />
    </>
  );
};

export default HomePage;
