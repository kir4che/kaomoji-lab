import type { Metadata } from 'next';

import JsonLd from '@/components/atoms/JsonLd';
import Breadcrumb from '@/components/molecules/Breadcrumb';
import { t } from '@/lib/i18n';
import { buildCollectionPageJsonLd, buildOgAndTwitter, SITE_NAME } from '@/lib/seo';
import { readIndexFile } from '@/services/dataService';
import type { CategorySummary } from '@/types/Kaomoji';
import type { Language } from '@/types/Language';

import CategoryListPage from './client';

export const dynamic = 'force-static';

export async function generateMetadata(): Promise<Metadata> {
  const lang: Language = 'zh-tw';
  const title = t('metaCategoryTitle', lang);
  const description = t('metaCategoryDescription', lang);

  return {
    title,
    description,
    keywords: t('metaCategoryKeywords', lang).split(','),
    alternates: {
      canonical: '/category',
    },
    ...buildOgAndTwitter({
      title: t('metaCategoryOgTitle', lang),
      description: t('metaCategoryOgDescription', lang),
      path: '/category',
    }),
  };
}

const CategoryPageContainer = async () => {
  const indexData = await readIndexFile();
  const categories: CategorySummary[] = (indexData?.categories || []).map((c) => ({
    ...c,
    filePath: `categories/${c.id}.json`,
  }));
  const totalKaomojis = categories.reduce((total, category) => total + category.itemCount, 0);

  const breadcrumbs = [
    { name: SITE_NAME, path: '/' },
    { name: '分類一覽', path: '/category' },
  ];

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: t('metaCategoryTitle', 'zh-tw'),
          description: t('metaCategoryDescription', 'zh-tw'),
          path: '/category',
          itemCount: categories.length,
          breadcrumbs,
        })}
      />
      <Breadcrumb items={breadcrumbs} />
      <CategoryListPage categories={categories} totalKaomojis={totalKaomojis} />
    </>
  );
};

export default CategoryPageContainer;
