import 'server-only';
import * as client from 'openid-client';

let configPromise: Promise<client.Configuration> | undefined;

export function oidcEnabled(): boolean {
  return Boolean(process.env.OIDC_ISSUER && process.env.OIDC_CLIENT_ID && process.env.OIDC_CLIENT_SECRET);
}

/** Discovery is cached; a failed discovery is retried on the next request. */
export function oidcConfig(): Promise<client.Configuration> {
  if (!configPromise) {
    const issuer = new URL(process.env.OIDC_ISSUER!);
    // Plain-HTTP issuers (local mock) are allowed only outside production.
    const insecure = issuer.protocol === 'http:' && process.env.NODE_ENV !== 'production';
    configPromise = client
      .discovery(issuer, process.env.OIDC_CLIENT_ID!, process.env.OIDC_CLIENT_SECRET!, undefined, {
        execute: insecure ? [client.allowInsecureRequests] : [],
      })
      .catch((err) => {
        configPromise = undefined;
        throw err;
      });
  }
  return configPromise;
}

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return secret;
}

export { client };
