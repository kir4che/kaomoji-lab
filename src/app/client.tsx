'use client';

import Link from 'next/link';
import { useCallback, useDeferredValue, useEffect, useState } from 'react';

import Input from '@/components/atoms/Input';
import KaomojiList from '@/components/molecules/KaomojiList';
import Hexo from '@/components/organisms/Hexo';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useFilteredKaomoji } from '@/hooks/useFilteredKaomoji';
import { t } from '@/lib/i18n';
import type { CategorySummary, KaomojiItem, Tag } from '@/types/Kaomoji';

interface PopularTag {
  tag: Tag;
  count: number;
}

interface HomeClientProps {
  categories: CategorySummary[];
  initialKaomojis: KaomojiItem[];
  totalKaomojis: number;
  popularTags: PopularTag[];
}

interface LoadedKaomojiBundle {
  items: KaomojiItem[];
  categoryNamesByItemId: Map<string, string[]>;
}

const SEARCH_PAGE_SIZE = 120;

const QUICK_SEARCH_CHIPS = {
  'zh-tw': ['貓咪', '愛心', '哭哭', '翻桌', '睡覺', '星星', '比中指', '加油'],
  en: ['Cat', 'Love', 'Crying', 'Table flip', 'Sleepy', 'Star', 'Middle finger', 'Cheer up'],
} as const;

let cachedBundle: LoadedKaomojiBundle | null = null;
let inFlightLoad: Promise<LoadedKaomojiBundle> | null = null;

const loadAllKaomojis = async (categories: CategorySummary[]): Promise<LoadedKaomojiBundle> => {
  if (cachedBundle) return cachedBundle;
  if (inFlightLoad) return inFlightLoad;

  inFlightLoad = Promise.all(
    categories.map(async (category) => {
      try {
        const res = await fetch(`/data/categories/${encodeURIComponent(category.id)}.json`);
        if (!res.ok) return { category, items: [] as KaomojiItem[] };
        const data: { items?: KaomojiItem[] } = await res.json();
        return { category, items: data.items ?? [] };
      } catch {
        return { category, items: [] as KaomojiItem[] };
      }
    })
  )
    .then((results) => {
      const items: KaomojiItem[] = [];
      const categoryNamesByItemId = new Map<string, string[]>();

      for (const { category, items: catItems } of results) {
        const names = [
          category.id.toLowerCase(),
          category.name.en.toLowerCase(),
          category.name['zh-tw'].toLowerCase(),
        ].filter(Boolean);

        for (const item of catItems) {
          items.push(item);
          const existing = categoryNamesByItemId.get(item.id);
          if (existing) {
            existing.push(...names);
          } else {
            categoryNamesByItemId.set(item.id, [...names]);
          }
        }
      }

      cachedBundle = { items, categoryNamesByItemId };
      return cachedBundle;
    })
    .finally(() => {
      inFlightLoad = null;
    });

  return inFlightLoad;
};

const pickRandomItems = (items: KaomojiItem[], count: number): KaomojiItem[] => {
  const copy = [...items];
  const limit = Math.min(count, copy.length);
  for (let i = 0; i < limit; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, limit);
};

const Home = ({ categories, initialKaomojis, totalKaomojis, popularTags }: HomeClientProps) => {
  const { lang } = useLanguage();
  const { copiedId, copyToClipboard } = useCopyToClipboard();

  const [bundle, setBundle] = useState<LoadedKaomojiBundle | null>(() => cachedBundle);
  const [displayedKaomojis, setDisplayedKaomojis] = useState<KaomojiItem[]>(initialKaomojis);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [visibleCount, setVisibleCount] = useState(SEARCH_PAGE_SIZE);
  const [isLoadingAll, setIsLoadingAll] = useState(false);

  const ensureAllLoaded = useCallback(async () => {
    if (bundle) return bundle;
    setIsLoadingAll(true);
    try {
      const loaded = await loadAllKaomojis(categories);
      setBundle(loaded);
      return loaded;
    } finally {
      setIsLoadingAll(false);
    }
  }, [bundle, categories]);

  // 支援 /?q=關鍵字 查詢參數（對應 WebSite SearchAction）
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) {
      setSearchTerm(q);
    }
  }, []);

  // 當使用者開始輸入搜尋時，懶載入完整顏文字索引
  useEffect(() => {
    if (searchTerm.trim() && !bundle) {
      void ensureAllLoaded();
    }
  }, [searchTerm, bundle, ensureAllLoaded]);

  // 搜尋關鍵字變更時重設分批顯示數量
  useEffect(() => {
    setVisibleCount(SEARCH_PAGE_SIZE);
  }, [deferredSearchTerm]);

  const handleRefresh = async () => {
    if (searchTerm) return;
    const loaded = await ensureAllLoaded();
    setDisplayedKaomojis(
      pickRandomItems(loaded.items.length > 0 ? loaded.items : initialKaomojis, 80)
    );
  };

  const isSearching = deferredSearchTerm.trim().length > 0;
  const filteredInput = isSearching ? (bundle?.items ?? initialKaomojis) : displayedKaomojis;
  const filteredKaomojis = useFilteredKaomoji({
    sourceKaomojis: filteredInput,
    categoryNamesByItemId: bundle?.categoryNamesByItemId,
    searchTerm: deferredSearchTerm,
  });

  const visibleKaomojis = isSearching ? filteredKaomojis.slice(0, visibleCount) : filteredKaomojis;
  const remainingCount = isSearching ? Math.max(0, filteredKaomojis.length - visibleCount) : 0;
  const quickChips = QUICK_SEARCH_CHIPS[lang] ?? QUICK_SEARCH_CHIPS['zh-tw'];

  return (
    <>
      <Hexo totalKaomojis={totalKaomojis} />
      <div className="w-full max-w-md mx-auto my-6 space-y-3" role="search">
        <div className="flex items-center gap-2">
          <button
            onClick={() => void handleRefresh()}
            disabled={!!searchTerm || isLoadingAll}
            className="size-8 rounded-full bg-primary-400 text-white font-medium hover:bg-primary-500 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t('a11yRefreshRandom', lang)}
          >
            <span className={isLoadingAll && !searchTerm ? 'inline-block animate-spin' : ''}>
              ↻
            </span>
          </button>
          <div className="relative flex-1">
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('searchInputPlaceholder', lang)}
              aria-label={t('searchInputAriaLabel', lang)}
              focusEffect
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 text-sm"
                aria-label="清除搜尋"
              >
                ✕
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {quickChips.map((chip) => {
            const active = searchTerm.trim() === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSearchTerm(active ? '' : chip)}
                className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                  active
                    ? 'bg-primary-500 text-white'
                    : 'bg-white/80 text-gray-600 ring-1 ring-gray-200 hover:bg-primary-50 hover:text-primary-600'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
        {isSearching && (
          <p className="text-center text-xs text-gray-500" aria-live="polite">
            {isLoadingAll
              ? '正在載入完整顏文字庫...'
              : `找到 ${filteredKaomojis.length.toLocaleString()} 個「${deferredSearchTerm.trim()}」相關顏文字`}
          </p>
        )}
      </div>
      {visibleKaomojis.length > 0 ? (
        <>
          <KaomojiList
            kaomojis={visibleKaomojis}
            onKaomojiCopy={copyToClipboard}
            copiedId={copiedId}
            itemClassName="md:text-base"
            aria-live="polite"
            aria-label={
              isSearching
                ? t('searchResultsAriaLabel', lang, { count: filteredKaomojis.length })
                : t('recommendedKaomojis', lang)
            }
          />
          {remainingCount > 0 && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + SEARCH_PAGE_SIZE)}
                className="rounded-full bg-white px-5 py-2 text-sm font-medium text-primary-600 shadow-sm ring-1 ring-primary-200 hover:bg-primary-50 transition-colors"
              >
                顯示更多（還有 {remainingCount.toLocaleString()} 個）
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="py-8 text-center space-y-4">
          <p className="text-gray-500 text-lg">
            {isSearching
              ? t('noKaomojisFoundWithTerm', lang, { term: deferredSearchTerm.trim() })
              : t('noKaomojisFound', lang)}
          </p>
          {isSearching && popularTags.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-400">試試看這些熱門標籤：</p>
              <div className="flex flex-wrap justify-center gap-2">
                {popularTags.slice(0, 8).map(({ tag }) => (
                  <Link
                    key={tag.id}
                    href={`/tag/${encodeURIComponent(tag.id)}`}
                    className="rounded-full bg-white px-3 py-1 text-xs text-gray-700 shadow-sm ring-1 ring-gray-200 hover:text-primary-600 hover:ring-primary-300 transition-colors"
                  >
                    #{tag.name[lang] || tag.name.en}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      <section className="py-8 text-center space-y-6">
        <h2>{t('exploreByCategory', lang)}</h2>
        <div className="flex flex-wrap justify-center gap-3">
          {categories.map((category: CategorySummary) => (
            <Link
              key={category.id}
              href={`/category/${category.id}`}
              className="w-[calc(32%-6px)] sm:w-[calc(24%-6px)] md:w-[calc(16%-6px)] lg:w-[calc(12%-6px)] rounded-xl bg-white p-2 text-center shadow shadow-primary-800/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
              aria-label={t('categoryAriaLabel', lang, {
                categoryName: category.name[lang],
                count: category.itemCount,
              })}
            >
              <h3 className="text-base font-semibold capitalize text-gray-800">
                {category.name[lang]}
              </h3>
              <p className="text-xs text-gray-500">
                {t('kaomojisCount', lang, { count: category.itemCount })}
              </p>
            </Link>
          ))}
        </div>
      </section>
      {popularTags.length > 0 && (
        <section className="py-6 text-center space-y-4">
          <h2>熱門顏文字標籤</h2>
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {popularTags.map(({ tag, count }) => (
              <Link
                key={tag.id}
                href={`/tag/${encodeURIComponent(tag.id)}`}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-sm text-gray-700 shadow-sm ring-1 ring-gray-100 hover:-translate-y-0.5 hover:text-primary-600 hover:ring-primary-200 transition-all"
              >
                <span>#{tag.name[lang] || tag.name.en}</span>
                <span className="text-xs text-gray-400">({count.toLocaleString()})</span>
              </Link>
            ))}
          </div>
          <div>
            <Link
              href="/tag"
              className="inline-block text-sm font-medium text-primary-600 hover:text-primary-700 underline-offset-4 hover:underline"
            >
              查看全部顏文字標籤 →
            </Link>
          </div>
        </section>
      )}
    </>
  );
};

export default Home;
