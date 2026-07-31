import { useRef, useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  placeholder?: string;
  disablePast?: boolean;
  disableFuture?: boolean;
  locale?: string;
  className?: string;
  id?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedby?: string;
  disabled?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Seleccionar fecha',
  disablePast = false,
  disableFuture = false,
  locale = 'es-MX',
  className,
  id,
  ariaLabel,
  ariaInvalid,
  ariaDescribedby,
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const display = value
    ? value.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
    : placeholder;

  const handleSelect = (date: Date) => {
    onChange(date);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={(next) => { if (!disabled) setOpen(next); }}>
      <PopoverTrigger
        id={id}
        type="button"
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'w-full justify-start gap-2 overflow-hidden text-left font-normal',
          !value && 'text-muted-foreground',
          ariaInvalid && 'border-destructive ring-2 ring-destructive/20',
          className,
        )}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        disabled={disabled}
      >
        <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{display}</span>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        className="w-auto p-0"
        initialFocus={() => contentRef.current?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') || null}
      >
        <Calendar
          selected={value}
          onSelect={handleSelect}
          disablePast={disablePast}
          disableFuture={disableFuture}
          locale={locale}
        />
      </PopoverContent>
    </Popover>
  );
}
