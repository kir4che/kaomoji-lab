import Link from 'next/link';

import type { BreadcrumbItem } from '@/lib/seo';

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

const Breadcrumb = ({ items, className = '' }: BreadcrumbProps) => {
  if (items.length <= 1) return null;

  return (
    <nav aria-label="麵包屑導覽" className={`mb-4 text-xs sm:text-sm text-gray-500 ${className}`}>
      <ol className="flex flex-wrap items-center justify-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.path} className="inline-flex items-center gap-1.5">
              {index > 0 && (
                <span aria-hidden="true" className="text-gray-300">
                  /
                </span>
              )}
              {isLast ? (
                <span aria-current="page" className="font-medium text-gray-700">
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.path}
                  className="hover:text-primary-500 transition-colors underline-offset-2 hover:underline"
                >
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
