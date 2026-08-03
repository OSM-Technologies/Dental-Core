import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/shared/DatePicker';

export interface ActionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (value: string) => Promise<unknown> | unknown;
  title: string;
  label: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  type?: 'text' | 'date' | 'number';
  required?: boolean;
  confirmLabel?: string;
  pendingLabel?: string;
  errorMessage?: string;
  variant?: 'destructive' | 'default';
}

export function ActionDialog(props: ActionDialogProps) {
  if (!props.open) return null;
  return <ActionDialogContent {...props} />;
}

function ActionDialogContent({
  open,
  onClose,
  onSubmit,
  title,
  label,
  description,
  placeholder,
  defaultValue = '',
  type = 'text',
  required = true,
  confirmLabel = 'Confirmar',
  pendingLabel = 'Procesando...',
  errorMessage = 'No se pudo completar la acción.',
  variant = 'default',
}: ActionDialogProps) {
  const inputId = useId();
  const [value, setValue] = useState(defaultValue);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    if (pending) return;
    setError('');
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending || (required && !value.trim())) return;
    setPending(true);
    setError('');

    try {
      await onSubmit(value.trim());
      onClose();
    } catch {
      setError(errorMessage);
    } finally {
      setPending(false);
    }
  };

  const parsedDate = value ? new Date(`${value}T00:00:00`) : null;
  const dateValue =
    parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent aria-busy={pending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField>
            <Label htmlFor={inputId}>{label}</Label>
            {type === 'date' ? (
              <DatePicker
                id={inputId}
                value={dateValue}
                onChange={(date) =>
                  setValue(
                    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
                  )
                }
                placeholder="Seleccionar fecha"
                ariaLabel={label}
                ariaInvalid={!!error}
                disabled={pending}
              />
            ) : (
              <Input
                id={inputId}
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                aria-invalid={!!error}
                disabled={pending}
                autoFocus
              />
            )}
            {error && <FormMessage role="alert">{error}</FormMessage>}
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={pending}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant={variant}
              disabled={pending || (required && !value.trim())}
            >
              {pending ? pendingLabel : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
