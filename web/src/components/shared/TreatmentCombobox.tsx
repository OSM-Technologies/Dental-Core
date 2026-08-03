import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  type TreatmentOption,
  useTreatmentOptions,
} from '@/hooks/useTreatmentOptions';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';
import { formatCurrencyMXN } from '@/lib/formatters';

interface TreatmentComboboxProps {
  id: string;
  value: string;
  onValueChange: (value: string, option: TreatmentOption | null) => void;
  selectedLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedby?: string;
}

export function TreatmentCombobox({
  id,
  value,
  onValueChange,
  selectedLabel,
  placeholder = 'Buscar tratamiento',
  disabled = false,
  ariaInvalid,
  ariaDescribedby,
}: TreatmentComboboxProps) {
  const [inputValue, setInputValue] = useState(selectedLabel || '');
  const search = useDebouncedValue(inputValue.trim(), 300);
  const { treatments, loading, error } = useTreatmentOptions(
    search || undefined,
  );
  const selectedOption = useMemo(
    () =>
      treatments.find((treatment) => treatment.id === value) ||
      (value && selectedLabel
        ? {
            id: value,
            name: selectedLabel,
            price: 0,
            estimatedDuration: 0,
          }
        : null),
    [treatments, value, selectedLabel],
  );
  const items =
    selectedOption &&
    !treatments.some((treatment) => treatment.id === selectedOption.id)
      ? [selectedOption, ...treatments]
      : treatments;

  return (
    <Combobox
      items={items}
      filteredItems={items}
      filter={null}
      value={selectedOption}
      inputValue={inputValue}
      onInputValueChange={setInputValue}
      onValueChange={(option) => {
        onValueChange(option?.id || '', option || null);
        setInputValue(option?.name || '');
      }}
      isItemEqualToValue={(option, selected) => option.id === selected.id}
      autoHighlight
    >
      <ComboboxInput
        id={id}
        className="w-full"
        placeholder={placeholder}
        disabled={disabled}
        showClear={!!value}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
      />
      <ComboboxContent>
        {loading && (
          <div
            role="status"
            className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" />
            Buscando tratamientos...
          </div>
        )}
        {!loading && error && (
          <p role="alert" className="px-3 py-2 text-sm text-destructive">
            No se pudieron cargar los tratamientos.
          </p>
        )}
        {!loading && !error && (
          <ComboboxEmpty>No se encontraron tratamientos.</ComboboxEmpty>
        )}
        {!error && (
          <ComboboxList>
            {(option: TreatmentOption) => (
              <ComboboxItem key={option.id} value={option}>
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {option.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {formatCurrencyMXN(option.price)} ·{' '}
                    {option.estimatedDuration} min
                  </span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        )}
      </ComboboxContent>
    </Combobox>
  );
}
