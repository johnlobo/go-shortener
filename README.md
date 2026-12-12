# Go

Acortador de URLs privado para `go.digitalpartners.es` (provisional `go.vps1.digitalpartners.es`), detrás de Authentik.

## Funciones (v1)

- Acortar con código aleatorio (7 caracteres, sin ambiguos) o alias personalizado.
- Redirección pública `https://go.digitalpartners.es/<código>` (302, sin caché, sin distinguir mayúsculas).
- Contador de clics y estadísticas: total, último clic, clics por día (30 días) y principales orígenes (solo el host del Referer; no se guardan IP).
- Caducidad opcional: un enlace caducado responde 410.
- Administración en `/admin` con alta, listado, edición y borrado de los enlaces del propio usuario.
- Código QR del enlace corto (SVG en pantalla, PNG descargable).
- Bookmarklet en `/admin/bookmarklet`: abre `/admin/new?url=<página actual>` en una ventana emergente autenticada.

## Autenticación

La app no tiene login propio. Caddy consulta a Authentik (forward auth, aplicación única) solo en `/admin*` y pasa el usuario como cabecera `Remote-User`. Requisitos de seguridad:

1. El contenedor no publica puertos; solo es accesible por la red `proxy`.
2. Caddy borra cualquier `Remote-User` del cliente y solo lo fija desde Authentik.

Las rutas cortas son públicas. Ver [docs/deployment.md](docs/deployment.md).

## Stack

Next.js 15 (App Router, salida standalone), React 19, Tailwind 3, SQLite con `node:sqlite` (Node 24), `qrcode`, Vitest. Mismo esquema de Docker y publicación que LinkSafe.

## Desarrollo

```bash
npm ci
DEV_REMOTE_USER=david npm run dev
```

`DEV_REMOTE_USER` simula el usuario de Authentik y se ignora en producción. Los datos van a `./data/go.db` (`DATA_DIR` para cambiarlo).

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
| `DEV_REMOTE_USER` | Usuario simulado, solo en desarrollo | — |

## Publicación

`./release.sh` hace commit, push, sube la versión y crea la etiqueta. Al publicar una *release* en GitHub, la acción construye `ghcr.io/johnlobo/go-shortener` y la despliega por SSH en `/home/ubuntu/docker/go-shortener`.
