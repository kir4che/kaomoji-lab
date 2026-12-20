import { useMemo } from 'react';

import type { KaomojiItem, CategoryData, Tag } from '@/types/Kaomoji';
import { useAllTags } from '@/hooks/useAllTags';
import { TAG_SEARCH_SYNONYMS } from '@/lib/searchSynonyms';

const isDev = process.env.NODE_ENV === 'development';
const EMPTY_CHECKED_KAOMOJI_IDS = new Set<string>();

interface UseFilteredKaomojiParams {
  sourceKaomojis: KaomojiItem[];
  allCategories?: CategoryData[];
  categoryNamesByItemId?: Map<string, string[]>;
  searchTerm?: string;
  selectedCategory?: string;
  filterTag?: string | string[];
  filterMode?: 'or' | 'and';
  filterCheckedStatus?: 'all' | 'checked' | 'unchecked';
  checkedKaomojiIds?: Set<string>;
  allTags?: Tag[];
}

const normalize = (value: string) =>
  value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

// 建立 tag id → 各種名稱與口語同義詞 的對照表
const buildTagIdToNamesMap = (allTags: Tag[]) => {
  const tagIdToNamesMap = new Map<string, string[]>();

  allTags.forEach((tag) => {
    if (!tag.id || !tag.name) return;
    const names = new Set<string>();

    const addName = (name: string) => {
      const n = normalize(name);
      if (!n) return;
      names.add(name.toLowerCase());
      names.add(n);
      // 空格和連字號互換，讓「holding-hands」也能搜到「holding hands」
      if (n.includes(' ')) names.add(n.replace(/ /g, '-'));
      else if (n.includes('-')) names.add(n.replace(/-/g, ' '));
    };

    addName(tag.id);
    if (tag.name.en) addName(tag.name.en);
    if (tag.name['zh-tw']) addName(tag.name['zh-tw']);

    const synonyms = TAG_SEARCH_SYNONYMS[tag.id];
    if (synonyms) {
      synonyms.forEach(addName);
    }

    tagIdToNamesMap.set(tag.id, Array.from(names));
  });

  return tagIdToNamesMap;
};

// 檢查顏文字的標籤名稱（含同義詞）是否包含搜尋詞
const matchesTagName = (tagIds: string[], query: string, map: Map<string, string[]>) =>
  tagIds.some((id) => (map.get(id) || []).some((name) => name.includes(query)));

// 檢查顏文字所屬分類名稱是否包含搜尋詞
const matchesCategoryName = (categoryNames: string[] | undefined, query: string) =>
  !!categoryNames && categoryNames.some((name) => name.includes(query));

interface ItemMatchContext {
  text: string;
  tags: string[];
  id: string;
  categoryNames?: string[];
  map: Map<string, string[]>;
}

const matchesSingleToken = (ctx: ItemMatchContext, rawToken: string): boolean => {
  const q = rawToken.toLowerCase();
  if (!q) return true;

  if (
    matchesTagName(ctx.tags, q, ctx.map) ||
    matchesCategoryName(ctx.categoryNames, q) ||
    ctx.text.includes(q) ||
    ctx.id.includes(q)
  ) {
    return true;
  }

  if (q.includes(' ')) {
    const dashed = q.replace(/ /g, '-');
    if (
      matchesTagName(ctx.tags, dashed, ctx.map) ||
      matchesCategoryName(ctx.categoryNames, dashed) ||
      ctx.text.includes(dashed) ||
      ctx.id.includes(dashed)
    ) {
      return true;
    }
  } else if (q.includes('-')) {
    const spaced = q.replace(/-/g, ' ');
    if (
      matchesTagName(ctx.tags, spaced, ctx.map) ||
      matchesCategoryName(ctx.categoryNames, spaced) ||
      ctx.text.includes(spaced) ||
      ctx.id.includes(spaced)
    ) {
      return true;
    }
  }

  return false;
};

// 解析搜尋詞：支援多個詞 = AND（同時比對標籤/同義詞/分類/顏文字）、+term = 字元出現次數、-term = 排除。
const matchesAndTerms = (ctx: ItemMatchContext, segment: string): boolean => {
  const terms = segment.split(/\s+/).filter(Boolean);
  const exactCharCounts: Record<string, number> = {};
  const includeTerms: string[] = [];
  const excludeTerms: string[] = [];

  terms.forEach((term) => {
    if (term.startsWith('-') && term.length > 1) {
      excludeTerms.push(term.slice(1).toLowerCase());
    } else if (term.startsWith('+') && term.length > 1) {
      const keyword = term.slice(1).toLowerCase();
      exactCharCounts[keyword] = (exactCharCounts[keyword] ?? 0) + 1;
    } else {
      includeTerms.push(term.toLowerCase());
    }
  });

  // 1. +term：要求顏文字本體中出現足夠次數
  const passesExactCounts = Object.entries(exactCharCounts).every(([term, count]) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = ctx.text.match(new RegExp(escaped, 'g'));
    return matches ? matches.length >= count : false;
  });
  if (!passesExactCounts) return false;

  // 2. 一般多詞 AND：每個詞都要命中標籤、同義詞、分類或顏文字本體
  const passesInclude = includeTerms.every((term) => matchesSingleToken(ctx, term));
  if (!passesInclude) return false;

  // 3. -term：不能命中標籤、分類或顏文字本體
  return !excludeTerms.some((term) => matchesSingleToken(ctx, term));
};

// 檢查顏文字是否符合搜尋詞的條件
const matchesSegment = (ctx: ItemMatchContext, segment: string): boolean => {
  // 進階搜尋：包含空白、+計數 或 -排除 時走多詞解析
  if (segment.includes(' ') || segment.startsWith('+') || segment.startsWith('-')) {
    // 若整個片語剛好是一個完整的標籤/同義詞（例如「holding hands」），直接命中
    if (!segment.startsWith('+') && !segment.startsWith('-') && matchesSingleToken(ctx, segment)) {
      return true;
    }
    return matchesAndTerms(ctx, segment);
  }

  return matchesSingleToken(ctx, segment);
};

// 對顏文字列表套用分類、標籤、檢查狀態與進階搜尋篩選
export const useFilteredKaomoji = ({
  sourceKaomojis,
  allCategories,
  categoryNamesByItemId,
  searchTerm = '',
  selectedCategory = '',
  filterTag = '',
  filterMode = 'and',
  filterCheckedStatus = 'all',
  checkedKaomojiIds = EMPTY_CHECKED_KAOMOJI_IDS,
  allTags: providedAllTags,
}: UseFilteredKaomojiParams) => {
  const { tags: fetchedAllTags } = useAllTags(providedAllTags === undefined);
  const allTags = providedAllTags ?? fetchedAllTags;

  const tagIdToNamesMap = useMemo(() => buildTagIdToNamesMap(allTags), [allTags]);

  const { processedSearchTerm, excludeTags, excludeCategories } = useMemo(() => {
    let currentSearchTerm = searchTerm;
    const newExcludeTags: string[] = [];
    const newExcludeCategories: string[] = [];

    if (isDev) {
      // 開發模式：用「-tag:xxx」或「-cat:xxx」排除特定標籤/分類
      currentSearchTerm = searchTerm.replace(/-(?:tag|cat):(\S+)/gi, (match, value) => {
        if (match.toLowerCase().startsWith('-tag:')) newExcludeTags.push(value.toLowerCase());
        else if (match.toLowerCase().startsWith('-cat:'))
          newExcludeCategories.push(value.toLowerCase());
        return '';
      });
    }
    return {
      processedSearchTerm: currentSearchTerm,
      excludeTags: newExcludeTags,
      excludeCategories: newExcludeCategories,
    };
  }, [searchTerm]);

  return useMemo(() => {
    const tagMatches = (tags: string[], targetTag: string): boolean =>
      tags.some((tag) => normalize(tag) === targetTag.trim().toLowerCase());

    // 1. 選取分類
    let items: KaomojiItem[] =
      selectedCategory && allCategories
        ? (allCategories.find((c) => c.id === selectedCategory)?.items ?? [])
        : sourceKaomojis;

    // 2. 篩選標籤（AND / OR）
    if (filterTag) {
      const fTags = Array.isArray(filterTag) ? filterTag : [filterTag];
      if (fTags.length > 0) {
        const matchFn = filterMode === 'and' ? 'every' : 'some';
        items = items.filter((item) => fTags[matchFn]((tag) => tagMatches(item.tags, tag)));
      }
    }

    // 3. 開發模式專用排除
    if (isDev) {
      if (excludeTags.length > 0)
        items = items.filter((item) => !excludeTags.some((t) => tagMatches(item.tags, t)));

      if (excludeCategories.length > 0 && allCategories) {
        items = items.filter((item) => {
          const catNames = allCategories
            .filter((c) => c.items.some((i) => i.id === item.id))
            .flatMap((c) => Object.values(c.name).map((n) => n.toLowerCase()));
          return !excludeCategories.some((ec) => catNames.includes(ec));
        });
      }
    }

    // 4. 文字搜尋（支援 | OR、空格 AND、-排除、+計數）
    const trimmedSearchTerm = processedSearchTerm.trim().toLowerCase();
    if (trimmedSearchTerm) {
      // 用 | 分隔多個 OR 條件
      const orSegments = trimmedSearchTerm
        .split(/(?<![\\|])\|(?![|\\])/)
        .map((s) => s.trim())
        .filter(Boolean);

      items = items.filter((item) => {
        const ctx: ItemMatchContext = {
          text: item.text.toLowerCase(),
          tags: item.tags,
          id: item.id.toLowerCase(),
          categoryNames: categoryNamesByItemId?.get(item.id),
          map: tagIdToNamesMap,
        };
        return orSegments.some((seg) => matchesSegment(ctx, seg));
      });
    }

    // 5. 篩選已標記 / 未標記
    if (filterCheckedStatus !== 'all') {
      items = items.filter((item) =>
        filterCheckedStatus === 'checked'
          ? checkedKaomojiIds.has(item.id)
          : !checkedKaomojiIds.has(item.id)
      );
    }

    return items;
  }, [
    sourceKaomojis,
    allCategories,
    categoryNamesByItemId,
    selectedCategory,
    filterTag,
    filterMode,
    filterCheckedStatus,
    checkedKaomojiIds,
    processedSearchTerm,
    excludeTags,
    excludeCategories,
    tagIdToNamesMap,
  ]);
};
