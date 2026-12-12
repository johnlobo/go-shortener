# Alta de Go en Authentik (OIDC)

En https://auth.vps1.digitalpartners.es (Admin interface):

1. **Grupo** `go-users` con los usuarios que pueden entrar.
2. **Applications > Providers > Create > OAuth2/OpenID Provider**
   - Name: `go-oidc`, Client type: **Confidential**
   - Authorization flow: `default-provider-authorization-implicit-consent` (sin pantalla de consentimiento)
   - Invalidation flow: `default-invalidation-flow` (cierra también la sesión de Authentik)
   - Redirect URIs: `https://go.vps1.digitalpartners.es/auth/callback` (Authorization, strict)
     y `https://go.vps1.digitalpartners.es/admin` (Logout, strict)
   - Scopes: `openid`, `profile`, `email`. Subject mode por defecto.
   - Grant types: `authorization_code` y `refresh_token` (si se crea por script/ORM quedan vacíos y el login falla con "Invalid grant_type").
3. **Applications**: aplicación `Go`, slug `go`, provider `go-oidc`, binding al grupo `go-users`.
   Issuer resultante: `https://auth.vps1.digitalpartners.es/application/o/go/`.
4. Copiar Client ID y Client Secret al `.env` de Go.

Al cambiar a `go.digitalpartners.es` hay que actualizar las dos URIs, el bloque de Caddy y `PUBLIC_BASE_URL`.
