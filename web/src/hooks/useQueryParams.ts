import { useSearchParams } from 'react-router-dom';

export function useQueryParams() {
  const [params, setParams] = useSearchParams();

  function get(key: string): string | null {
    return params.get(key);
  }

  function set(key: string, value?: string): void {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  }

  function clear(): void {
    setParams(new URLSearchParams());
  }

  return { get, set, clear };
}
