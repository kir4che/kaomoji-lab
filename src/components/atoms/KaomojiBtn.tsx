import { memo, useEffect, useState } from 'react';

import { cn } from '@/utils/cn';

interface KaomojiBtnProps {
  id?: string;
  text: string;
  onCopy: (text: string, id?: string) => void;
  isCopied: boolean;
  className?: string;
}

const KaomojiBtn = ({ id, text, onCopy, isCopied, className }: KaomojiBtnProps) => {
  const [showCopyText, setShowCopyText] = useState(false);

  // 顯示 "Copy!" 過渡效果
  useEffect(() => {
    if (isCopied) {
      setShowCopyText(true);
      const timerId = setTimeout(() => setShowCopyText(false), 750);
      return () => clearTimeout(timerId);
    }
    setShowCopyText(false);
  }, [isCopied]);

  return (
    <button
      type="button"
      onClick={() => onCopy(text, id)}
      aria-label={`${text}（點擊複製）`}
      aria-live="polite"
      className={cn(
        'inline-grid place-items-center bg-white rounded-lg p-2 shadow text-sm sm:text-base font-medium text-nowrap border-2 border-transparent hover:border-primary-500/25 hover:text-pink-500 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:border-transparent transition-colors duration-300',
        {
          'text-primary-500 font-medium': showCopyText,
          'shake-animation pulse-glow': isCopied,
        },
        className
      )}
    >
      <span className={cn('col-start-1 row-start-1', showCopyText && 'invisible')}>{text}</span>
      <span
        aria-hidden={!showCopyText}
        className={cn('col-start-1 row-start-1', !showCopyText && 'invisible')}
      >
        Copy!
      </span>
    </button>
  );
};

export default memo(KaomojiBtn);
