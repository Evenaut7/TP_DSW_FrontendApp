import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  /** Section icon shown before the title. */
  icon?: LucideIcon;
  summary: string;
  /** Number of search results; leave undefined when nothing is filtered out. */
  matches?: number;
  /** Content aligned to the right, such as the search box. */
  children?: ReactNode;
}

export default function PageHeader({ title, icon: Icon, summary, matches, children }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div>
        <div className="flex items-center gap-3">
          {Icon && <Icon aria-hidden="true" className="w-7 h-7 shrink-0 text-primary" />}
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
        </div>
        {/* Aligned with the title text, past the icon. */}
        <p className={`text-sm text-slate-500 dark:text-slate-400 mt-1 ${Icon ? 'pl-10' : ''}`}>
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
