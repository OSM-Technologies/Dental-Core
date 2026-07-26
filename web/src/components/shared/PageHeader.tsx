import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: ReactNode;
  description?: string;
  count?: string | number;
  action?: ReactNode;
  responsive?: boolean;
  className?: string;
}

export function PageHeader({
  title,
  description,
  count,
  action,
  responsive = false,
  className,
}: PageHeaderProps) {
  const subtitle =
    count !== undefined ? String(count) : description;

  return (
    <div
      className={cn(
        responsive
          ? 'flex flex-col gap-3 md:flex-row md:items-center md:justify-between'
          : 'flex items-center justify-between',
        'mb-4',
        className,
      )}
    >
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex gap-2">{action}</div>}
    </div>
  );
}
