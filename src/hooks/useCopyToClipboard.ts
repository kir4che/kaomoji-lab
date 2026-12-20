import { useCallback, useEffect, useRef, useState } from 'react';

import { useToast } from '@/contexts/ToastContext';

// 處理剪貼簿複製的回饋
export const useCopyToClipboard = () => {
  const { showToast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copyToClipboard = useCallback(
    async (text: string, id?: string) => {
      try {
        await navigator.clipboard.writeText(text);
        if (id) {
          if (timerRef.current) clearTimeout(timerRef.current);
          setCopiedId(id);
          timerRef.current = setTimeout(() => {
            setCopiedId(null);
            timerRef.current = null;
          }, 2000);
        }
      } catch {
        showToast('複製失敗！', 'error');
      }
    },
    [showToast]
  );

  return { copiedId, copyToClipboard };
};
