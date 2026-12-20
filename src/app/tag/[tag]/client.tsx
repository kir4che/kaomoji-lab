'use client';

import { useDeferredValue, useState } from 'react';
import Link from 'next/link';

import type { CategorySummary, KaomojiItem, Tag } from '@/types/Kaomoji';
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

interface RelatedCategory {
  category: CategorySummary;
  count: number;
}

interface TagPageClientProps {
  kaomojis: KaomojiItem[];
  tagName: string;
  relatedTags: RelatedTag[];
  relatedCategories: RelatedCategory[];
}

const TagPageClient = ({
  kaomojis,
  tagName,
  relatedTags,
  relatedCategories,
}: TagPageClientProps) => {
  const { lang } = useLanguage();
  const { copiedId, copyToClipboard } = useCopyToClipboard();
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const filteredKaomojis = useFilteredKaomoji({
    sourceKaomojis: kaomojis,
    searchTerm: deferredSearchTerm,
  });

  const pageHeading = lang === 'zh-tw' ? `${tagName}顏文字` : `${tagName} Kaomoji`;

  return (
    <div className="flex-1 flex flex-col">
      <section className="mb-4 space-y-2.5 sm:space-y-3 text-center">
        <h1>{pageHeading}</h1>
        <p className="text-sm text-gray-500">
          {t('tagPageDescription', lang, { count: kaomojis.length })}
        </p>
        {lang === 'zh-tw' && (
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-gray-500 leading-relaxed">
            收錄 {kaomojis.length.toLocaleString()} 款「{tagName}
            」標籤顏文字，支援點擊一鍵複製，輕鬆貼上到 Threads、IG、LINE 聊天與貼文。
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
            <p className="text-gray-500 text-lg">
              {t('noKaomojisFoundWithTerm', lang, { term: deferredSearchTerm })}
            </p>
          </div>
        )}
      </section>
      {relatedTags.length > 0 && (
        <section className="py-6 text-center space-y-3 border-t border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            {lang === 'zh-tw' ? `與「${tagName}」相關的顏文字標籤` : `Related Tags for ${tagName}`}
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
      {relatedCategories.length > 0 && (
        <section className="py-6 text-center space-y-3">
          <h2 className="text-lg font-bold text-gray-800">
            {lang === 'zh-tw' ? '相關顏文字分類' : 'Related Categories'}
          </h2>
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {relatedCategories.map(({ category, count }) => (
              <Link
                key={category.id}
                href={`/category/${encodeURIComponent(category.id)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs sm:text-sm text-gray-700 shadow-sm ring-1 ring-gray-100 hover:text-primary-600 hover:ring-primary-200 transition-colors"
              >
                <span className="font-medium">{category.name[lang] || category.name.en}</span>
                <span className="text-xs text-gray-400">{count.toLocaleString()}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="mt-auto text-center my-8">
        <Link href="/tag" className="inline-block back-btn">
          {t('tagPageBackToAllTags', lang)}
        </Link>
      </section>
    </div>
  );
};

export default TagPageClient;
