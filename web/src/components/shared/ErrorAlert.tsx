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
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null) {
    const obj = error as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (
      Array.isArray(obj.graphQLErrors) &&
      obj.graphQLErrors.length > 0
    ) {
      const first = obj.graphQLErrors[0] as Record<string, unknown>;
      return typeof first?.message === 'string'
        ? first.message
        : 'Error del servidor.';
    }
  }
  return 'Ocurrió un error inesperado.';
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
