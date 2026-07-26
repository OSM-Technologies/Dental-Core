import { Skeleton } from '@/components/ui/skeleton';

interface CardListSkeletonProps {
  count?: number;
  className?: string;
}

export function CardListSkeleton({
  count = 3,
  className = 'h-20 rounded-2xl',
}: CardListSkeletonProps) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </div>
  );
}
