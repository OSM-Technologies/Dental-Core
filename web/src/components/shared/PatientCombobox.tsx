import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { usePatients } from '@/hooks/usePatients';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';
import { Button } from '@/components/ui/button';

interface PatientOption {
  value: string;
  label: string;
  description: string;
}

interface PatientComboboxProps {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  selectedLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedby?: string;
}

export function PatientCombobox({
  id,
  value,
  onValueChange,
  selectedLabel,
  placeholder = 'Buscar paciente por nombre, correo o teléfono',
  disabled = false,
  ariaInvalid,
  ariaDescribedby,
}: PatientComboboxProps) {
  const [inputValue, setInputValue] = useState(selectedLabel || '');
  const search = useDebouncedValue(inputValue.trim(), 300);
  const { patients, loading, loadingMore, hasMore, error, loadMore } = usePatients(
    search || undefined,
    true,
    value || undefined,
  );

  const options = useMemo<PatientOption[]>(
    () => patients.map((patient) => ({
      value: patient.id,
      label: `${patient.firstName} ${patient.lastName}`,
      description: [patient.email, patient.phone].filter(Boolean).join(' · '),
    })),
    [patients],
  );
  const selectedOption = options.find((option) => option.value === value)
    || (value && selectedLabel ? { value, label: selectedLabel, description: '' } : null);
  const items = selectedOption && !options.some((option) => option.value === selectedOption.value)
    ? [selectedOption, ...options]
    : options;

  return (
    <Combobox
      items={items}
      filteredItems={items}
      filter={null}
      value={selectedOption}
      inputValue={inputValue}
      onInputValueChange={setInputValue}
      onValueChange={(option) => {
        onValueChange(option?.value || '');
        setInputValue(option?.label || '');
      }}
      isItemEqualToValue={(option, selected) => option.value === selected.value}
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
        {loading && !loadingMore && (
          <div role="status" className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Buscando pacientes...
          </div>
        )}
        {!loading && error && (
          <p role="alert" className="px-3 py-2 text-sm text-destructive">
            No se pudieron cargar los pacientes.
          </p>
        )}
        {!loading && !error && <ComboboxEmpty>No se encontraron pacientes.</ComboboxEmpty>}
        {!error && (
          <ComboboxList>
            {(option: PatientOption) => (
              <ComboboxItem key={option.value} value={option}>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{option.label}</span>
                  {option.description && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  )}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        )}
        {!error && hasMore && (
          <div className="border-t border-border/50 p-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              disabled={loadingMore}
              onClick={() => loadMore()}
            >
              {loadingMore ? 'Cargando...' : 'Cargar más resultados'}
            </Button>
          </div>
        )}
      </ComboboxContent>
    </Combobox>
  );
}
