# Go

Acortador de URLs privado para `go.digitalpartners.es` (provisional `go.vps1.digitalpartners.es`), con login OIDC en Authentik.

## Funciones (v1)

- Acortar con código aleatorio (7 caracteres, sin ambiguos) o alias personalizado.
- Redirección pública `https://go.digitalpartners.es/<código>` (302, sin caché, sin distinguir mayúsculas).
- Contador de clics y estadísticas: total, último clic, clics por día (30 días) y principales orígenes (solo el host del Referer; no se guardan IP).
- Caducidad opcional: un enlace caducado responde 410.
- Administración en `/admin` con alta, listado, edición y borrado de los enlaces del propio usuario.
- Código QR del enlace corto (SVG en pantalla, PNG descargable).
- Bookmarklet en `/admin/bookmarklet`: abre `/admin/new?url=<página actual>` en una ventana emergente autenticada.

## Autenticación

OIDC (authorization code + PKCE) contra Authentik, transparente para el usuario:

- Entrar en `/admin` sin sesión lleva al login de Authentik y el callback `/auth/callback` devuelve a la página pedida (también la del bookmarklet).
- Go guarda su propia sesión en una cookie firmada (HMAC, HttpOnly, 7 días).
- "Salir" pide confirmación y cierra la sesión de Go y su sesión de login en `oauth.vps1`; el panel de administración de Authentik (`auth.vps1`) no se ve afectado. (En el repo, sin desplegar: cerrar solo Go y pedir siempre credenciales con `prompt=login`.)
- Login con página propia de Go en Authentik (flujo `go-authentication`, marca "digitalpartners").

![Login de Go](docs/img/login-go.jpg)
- Solo entran los usuarios del grupo `go-users` de Authentik. Las redirecciones cortas son públicas.

Ver [deploy/authentik.md](deploy/authentik.md) y [docs/deployment.md](docs/deployment.md).

## Stack

Next.js 15 (App Router, salida standalone), React 19, Tailwind 3, SQLite con `node:sqlite` (Node 24), `openid-client`, `qrcode`, Vitest. Mismo esquema de Docker y publicación que LinkSafe.

## Desarrollo

```bash
npm ci
DEV_USER=david npm run dev
```

Sin variables `OIDC_*`, `DEV_USER` simula el usuario (se ignora en producción). Los datos van a `./data/go.db` (`DATA_DIR` para cambiarlo).

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Variables de entorno

| Variable | Uso | Por defecto |
| --- | --- | --- |
| `PUBLIC_BASE_URL` | Base de los enlaces cortos y del bookmarklet | `http://localhost:3000` |
| `DATA_DIR` | Carpeta de la base SQLite | `./data` (`/data` en Docker) |
| `TZ` | Zona horaria de las fechas mostradas | `Europe/Madrid` |
| `OIDC_ISSUER` | Issuer de Authentik | — |
| `OIDC_CLIENT_ID` / `OIDC_CLIENT_SECRET` | Cliente OIDC de Go | — |
| `SESSION_SECRET` | Firma de las cookies (32+ caracteres) | — |
| `DEV_USER` | Usuario simulado, solo en desarrollo sin OIDC | — |

## Publicación

`./release.sh` hace commit, push, sube la versión y crea la etiqueta. Al publicar una *release* en GitHub, la acción construye `ghcr.io/johnlobo/go-shortener` y la despliega por SSH en `/home/ubuntu/docker/go-shortener`.
