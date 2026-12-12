# Alta de Go en Authentik

En https://auth.vps1.digitalpartners.es (Admin interface):

1. **Grupo** `go-users` con los usuarios que pueden crear enlaces.
2. **Applications > Providers > Create > Proxy Provider**
   - Name: `go`
   - Authorization flow: `default-provider-authorization-implicit-consent`
   - Invalidation flow: `default-invalidation-flow` (cierra también la sesión de Authentik al pulsar "Salir"; `default-provider-invalidation-flow` solo cierra la de Go)
   - Modo: **Forward auth (single application)**
   - External host: `https://go.vps1.digitalpartners.es`
   - Unauthenticated Paths: vacío (Caddy solo consulta a Authentik en `/admin*`).
3. **Applications > Create**: name `Go`, slug `go`, provider `go`.
   En *Policy / Group / User Bindings* añadir el grupo `go-users`. Sin binding, cualquier usuario de Authentik (incluidos los que se registren) podría crear enlaces.
4. **Outposts > authentik Embedded Outpost > Edit**: añadir la aplicación `Go`.


Al cambiar a `go.digitalpartners.es` hay que actualizar el External host, el bloque de Caddy y `PUBLIC_BASE_URL`.
