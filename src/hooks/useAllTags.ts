import { useState, useEffect } from 'react';

import type { IndexData, Tag } from '@/types/Kaomoji';

interface UseAllTagsReturn {
  tags: Tag[];
  isLoading: boolean;
}

let cachedTags: Tag[] | null = null;
let inFlightTagsPromise: Promise<Tag[]> | null = null;

const loadAllTags = async (): Promise<Tag[]> => {
  if (cachedTags) return cachedTags;
  if (inFlightTagsPromise) return inFlightTagsPromise;

  inFlightTagsPromise = (async () => {
    try {
      // 優先讀取靜態 CDN 檔案，避免每次進頁都觸發 Serverless Function
      const res = await fetch('/data/index.json');
      if (res.ok) {
        const data: Partial<IndexData> = await res.json();
        if (Array.isArray(data.tags)) {
          cachedTags = data.tags;
          return cachedTags;
        }
      }
    } catch {
      // fallback to /api/tags
    }

    try {
      const res = await fetch('/api/tags');
      if (!res.ok) return [];
      const data: Tag[] = await res.json();
      cachedTags = Array.isArray(data) ? data : [];
      return cachedTags;
    } catch {
      return [];
    }
  })().finally(() => {
    inFlightTagsPromise = null;
  });

  return inFlightTagsPromise;
};

// 取得所有標籤列表，提供給不需要自己管理標籤狀態的唯讀 UI 用。
export const useAllTags = (enabled = true): UseAllTagsReturn => {
  const [tags, setTags] = useState<Tag[]>(() => cachedTags ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(enabled && !cachedTags);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    if (cachedTags) {
      setTags(cachedTags);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    void loadAllTags().then((loaded) => {
      if (!cancelled) {
        setTags(loaded);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { tags, isLoading };
};
