'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';

import KaomojiBtn from '@/components/atoms/KaomojiBtn';
import type { KaomojiItem } from '@/types/Kaomoji';
import { cn } from '@/utils/cn';

const DEFAULT_BATCH_SIZE = 160;

interface KaomojiListProps extends React.HTMLAttributes<HTMLUListElement> {
  kaomojis: KaomojiItem[];
  onKaomojiCopy: (text: string, id?: string) => void;
  copiedId: string | null;
  itemClassName?: string;
  batchSize?: number;
}

const KaomojiList = ({
  kaomojis,
  onKaomojiCopy,
  copiedId,
  className,
  itemClassName,
  batchSize = DEFAULT_BATCH_SIZE,
  ...rest
}: KaomojiListProps) => {
  const [visibleCount, setVisibleCount] = useState(batchSize);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 列表內容變更（例如搜尋篩選）時重設顯示上限
  useEffect(() => {
    setVisibleCount(batchSize);
  }, [kaomojis, batchSize]);

  const hasMore = visibleCount < kaomojis.length;

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + batchSize, kaomojis.length));
  }, [batchSize, kaomojis.length]);

  // 捲動接近底部時自動載入下一批，避免一次渲染數千個 DOM 節點
  useEffect(() => {
    if (!hasMore || typeof IntersectionObserver === 'undefined') return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: '400px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const visibleKaomojis = hasMore ? kaomojis.slice(0, visibleCount) : kaomojis;
  const remainingCount = kaomojis.length - visibleKaomojis.length;

  return (
    <>
      <ul
        role="list"
        className={cn('flex-center flex-wrap gap-2 md:gap-3 -mx-4', className)}
        {...rest}
      >
        {visibleKaomojis.map((kaomoji) => (
          <li key={kaomoji.id}>
            <KaomojiBtn
              id={kaomoji.id}
              text={kaomoji.text}
              onCopy={onKaomojiCopy}
              isCopied={copiedId === kaomoji.id}
              className={itemClassName}
            />
          </li>
        ))}
      </ul>
      {hasMore && (
        <div ref={sentinelRef} className="mt-6 text-center">
          <button
            type="button"
            onClick={loadMore}
            className="rounded-full bg-white px-5 py-2 text-sm font-medium text-primary-600 shadow-sm ring-1 ring-primary-200 hover:bg-primary-50 transition-colors"
          >
            顯示更多（還有 {remainingCount.toLocaleString()} 個）
          </button>
        </div>
      )}
    </>
  );
};

export default memo(KaomojiList);
