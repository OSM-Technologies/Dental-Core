import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm">
        <p className="font-heading text-sm font-semibold text-muted-foreground">
          404
        </p>
        <h1 className="mt-1 font-heading text-xl font-semibold text-foreground">
          Página no encontrada
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          La página que buscas no existe o fue movida.
        </p>
        <Link
          to="/dashboard"
          className={cn(buttonVariants({ variant: 'default' }), 'mt-4')}
        >
          Volver al panel
        </Link>
      </div>
    </div>
  );
}
