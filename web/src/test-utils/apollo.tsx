import { MockedProvider } from '@apollo/client/testing/react';
import { render, type RenderOptions } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { ReactElement } from 'react';

interface RenderWithApolloOptions extends RenderOptions {
  mocks?: ComponentProps<typeof MockedProvider>['mocks'];
}

export function renderWithApollo(
  ui: ReactElement,
  { mocks = [], ...options }: RenderWithApolloOptions = {},
) {
  return render(
    <MockedProvider mocks={mocks}>
      {ui}
    </MockedProvider>,
    options,
  );
}
