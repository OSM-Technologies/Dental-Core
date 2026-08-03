export function getApiUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) return envUrl;
  if (import.meta.env.PROD) {
    throw new Error(
      'VITE_API_URL is required in production. Set it at build time (see web/.env.example).',
    );
  }
  return 'http://localhost:3000/graphql';
}
