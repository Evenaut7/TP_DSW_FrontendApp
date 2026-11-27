import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  summary: string;
  /** Number of search results; leave undefined when nothing is filtered out. */
  matches?: number;
  /** Content aligned to the right, such as the search box. */
  children?: ReactNode;
}

export default function PageHeader({ title, summary, matches, children }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {summary}
          {matches !== undefined && (
            <span className="ml-1">
              · {matches} resultado{matches !== 1 ? 's' : ''}
            </span>
          )}
        </p>
      </div>
      {children}
    </div>
  );
}
