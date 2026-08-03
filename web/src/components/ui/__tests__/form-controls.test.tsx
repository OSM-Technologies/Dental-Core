import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import { Input } from '@/components/ui/input';
import { NativeSelect, Select, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

describe('shared form controls', () => {
  it('use the same visible outline as date picker triggers', () => {
    render(
      <div>
        <Input placeholder="Search" />
        <Textarea placeholder="Notes" />
        <NativeSelect aria-label="Native select">
          <option>Option</option>
        </NativeSelect>
        <Select>
          <SelectTrigger>
            <SelectValue placeholder="Select option" />
          </SelectTrigger>
        </Select>
      </div>,
    );

    for (const control of document.querySelectorAll(
      '[data-slot="input"], [data-slot="textarea"], [data-slot="native-select"], [data-slot="select-trigger"]',
    )) {
      expect(control).toHaveClass('border-border');
      expect(control).toHaveClass('rounded-4xl');
      expect(control).toHaveClass('bg-input/30');
      expect(control).toHaveClass('focus-visible:ring-2');
      expect(control).toHaveClass('focus-visible:ring-ring/30');
      expect(control).toHaveClass('placeholder:text-muted-foreground');
      expect(control).toHaveClass('aria-invalid:border-destructive');
      expect(control).toHaveClass('aria-invalid:ring-destructive/25');
      expect(control).toHaveClass('disabled:opacity-50');
      expect(control).toHaveClass('[readonly]:bg-muted/40');
    }
  });
});
