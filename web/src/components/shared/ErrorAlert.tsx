import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ErrorAlertProps {
  error?: unknown;
  message?: string;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

function extractErrorMessage(error: unknown): string {
  if (!error) return 'Ocurrió un error inesperado.';
  return 'No se pudo completar la operación.';
}

export function ErrorAlert({
  error,
  message,
  title = 'Error',
  onRetry,
  className,
}: ErrorAlertProps) {
  const displayMessage = message || extractErrorMessage(error);

  return (
    <Alert variant="destructive" className={className}>
      <AlertTriangle className="size-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{displayMessage}</AlertDescription>
      {onRetry && (
        <div className="mt-2">
          <Button variant="outline" size="xs" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      )}
    </Alert>
  );
}
