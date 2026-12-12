export function publicBaseUrl(): string {
  return (process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
}

export function publicHost(): string {
  return new URL(publicBaseUrl()).host;
}

export function shortUrl(code: string): string {
  return `${publicBaseUrl()}/${code}`;
}
