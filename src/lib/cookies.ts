import { publicBaseUrl } from './config';

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: publicBaseUrl().startsWith('https://'),
  sameSite: 'lax' as const,
  path: '/',
  maxAge,
});
