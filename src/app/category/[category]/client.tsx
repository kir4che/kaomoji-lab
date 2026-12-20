'use client';

import { useDeferredValue, useState } from 'react';
import Link from 'next/link';

import type { CategoryData, CategorySummary, Tag } from '@/types/Kaomoji';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFilteredKaomoji } from '@/hooks/useFilteredKaomoji';
import { t } from '@/lib/i18n';
import Input from '@/components/atoms/Input';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import KaomojiList from '@/components/molecules/KaomojiList';

interface RelatedTag {
  tag: Tag;
  count: number;
}

interface CategoryPageClientProps {
  categoryData: CategoryData;
  relatedTags: RelatedTag[];
  otherCategories: CategorySummary[];
}

const CategoryPageClient = ({
  categoryData,
  relatedTags,
  otherCategories,
}: CategoryPageClientProps) => {
  const { lang } = useLanguage();
  const { copiedId, copyToClipboard } = useCopyToClipboard();
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const filteredKaomojis = useFilteredKaomoji({
    sourceKaomojis: categoryData?.items || [],
    searchTerm: deferredSearchTerm,
  });

  const categoryName = categoryData.name[lang] || categoryData.name.en || categoryData.id;
  const pageHeading = lang === 'zh-tw' ? `${categoryName}顏文字` : `${categoryName} Kaomoji`;

  return (
    <div className="flex-1 flex flex-col">
      <section className="mb-4 space-y-2.5 sm:space-y-3 text-center">
        <h1>{pageHeading}</h1>
        <p className="text-sm text-gray-500">
          {t('kaomojiCountInCategory', lang, { count: categoryData.items.length })}
        </p>
        {lang === 'zh-tw' && (
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-gray-500 leading-relaxed">
            精選收錄 {categoryData.items.length.toLocaleString()} 款「{categoryName}
            」主題顏文字，點擊任意表情即可一鍵複製貼上到 Threads、IG、LINE 與 Dcard。
          </p>
        )}
      </section>
      <section className="w-full mx-auto xs:max-w-96" role="search">
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('searchInputPlaceholderInCategory', lang)}
          aria-label={t('searchInputAriaLabelInCategory', lang)}
          className="text-sm"
        />
      </section>
      <section className="pt-6 pb-10">
        {filteredKaomojis.length > 0 ? (
          <KaomojiList
            kaomojis={filteredKaomojis}
            onKaomojiCopy={copyToClipboard}
            copiedId={copiedId}
          />
        ) : (
          <div className="flex-center flex-1">
            <p className="text-gray-500 text-lg">{t('noKaomojisFoundInCategory', lang)}</p>
          </div>
        )}
      </section>
      {relatedTags.length > 0 && (
        <section className="py-6 text-center space-y-3 border-t border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            {lang === 'zh-tw'
              ? `「${categoryName}」常見相關標籤`
              : `Popular Tags in ${categoryName}`}
          </h2>
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {relatedTags.map(({ tag, count }) => (
              <Link
                key={tag.id}
                href={`/tag/${encodeURIComponent(tag.id)}`}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs sm:text-sm text-gray-700 shadow-sm ring-1 ring-gray-100 hover:text-primary-600 hover:ring-primary-200 transition-colors"
              >
                <span>#{tag.name[lang] || tag.name.en}</span>
                <span className="text-xs text-gray-400">({count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {otherCategories.length > 0 && (
        <section className="py-6 text-center space-y-3">
          <h2 className="text-lg font-bold text-gray-800">
            {lang === 'zh-tw' ? '探索其他顏文字分類' : 'Explore Other Categories'}
          </h2>
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {otherCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${encodeURIComponent(cat.id)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs sm:text-sm text-gray-700 shadow-sm ring-1 ring-gray-100 hover:text-primary-600 hover:ring-primary-200 transition-colors"
              >
                <span className="font-medium">{cat.name[lang] || cat.name.en}</span>
                <span className="text-xs text-gray-400">{cat.itemCount.toLocaleString()}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="mt-auto text-center my-8">
        <Link href="/category" className="inline-block back-btn">
          {t('backToCategories', lang)}
        </Link>
      </section>
    </div>
  );
};

export default CategoryPageClient;
