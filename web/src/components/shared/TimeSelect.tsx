import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const MINUTES_OPTIONS = ['00', '15', '30', '45'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => pad(i));

interface TimeDropdownProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
}

function TimeDropdown({ options, value, onChange, ariaLabel, disabled }: TimeDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className="flex h-7 w-12 items-center justify-center gap-0.5 rounded-4xl border border-border bg-input/30 px-1 text-xs font-semibold outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50"
        onClick={() => setOpen((current) => !current)}
      >
        <span className="tabular-nums">{value}</span>
        <ChevronDown aria-hidden className={cn('size-3 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 top-full z-50 mt-1 max-h-28 min-w-full overflow-y-auto rounded-2xl border border-border bg-popover p-1 shadow-lg"
          onKeyDown={handleKeyDown}
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              tabIndex={-1}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-center whitespace-nowrap rounded-xl px-1.5 py-1 text-xs tabular-nums outline-none hover:bg-muted',
                option === value && 'font-semibold text-secondary',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface TimeSelectProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
}

export function TimeSelect({ value, onChange, ariaLabel, disabled }: TimeSelectProps) {
  const [hour, minute] = value.split(':');

  const handleHourChange = (next: string) => {
    onChange(`${next}:${minute || '00'}`);
  };

  const handleMinuteChange = (next: string) => {
    onChange(`${hour || '00'}:${next}`);
  };

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={ariaLabel}>
      <TimeDropdown
        options={HOUR_OPTIONS}
        value={hour}
        onChange={handleHourChange}
        ariaLabel={`${ariaLabel} hora`}
        disabled={disabled}
      />
      <span className="text-xs text-muted-foreground">:</span>
      <TimeDropdown
        options={MINUTES_OPTIONS}
        value={minute}
        onChange={handleMinuteChange}
        ariaLabel={`${ariaLabel} minutos`}
        disabled={disabled}
      />
    </div>
  );
}
