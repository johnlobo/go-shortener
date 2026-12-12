# Despliegue en VPS1

Proxy: Caddy 2.11 (red Docker `proxy`). Identidad: Authentik 2026.11 en `auth.vps1.digitalpartners.es` con su outpost embebido. Nombre provisional `go.vps1.digitalpartners.es` (cubierto por el DNS comodín); `go.digitalpartners.es` necesitará un registro en Opalstack.

## Por qué forward auth y no OIDC

- La app no cambia: Caddy pregunta a Authentik en `/admin*` y pasa `X-Authentik-Username` como `Remote-User`.
- Las redirecciones cortas quedan públicas sin lógica extra: Caddy solo aplica `forward_auth` a `/admin*`.
- OIDC exigiría sesiones, cookies, callback y secretos de cliente dentro de la app, para el mismo resultado con un solo proveedor.

Requisitos de seguridad: el contenedor no publica puertos y Caddy borra cualquier `Remote-User` del cliente antes de reenviar.

## Pasos

1. **Authentik**: ver [deploy/authentik.md](../deploy/authentik.md).
2. **Carpeta**:
   ```bash
   mkdir -p /home/ubuntu/docker/go-shortener/data
   sudo chown 1001:1001 /home/ubuntu/docker/go-shortener/data
   # copiar compose.yml del repo a esa carpeta
   ```
3. **Imagen**: publicar una *release* (`./release.sh`). La acción sube `ghcr.io/johnlobo/go-shortener` y, si el repo tiene los secretos `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PRIVATE_KEY`, despliega en `/home/ubuntu/docker/go-shortener`.
4. **Caddy**: copia de seguridad (`Caddyfile.bak-go-<fecha>`), añadir [deploy/go.caddy](../deploy/go.caddy) al final y `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`.

Copia de seguridad de datos: `data/go.db` (`sqlite3 go.db ".backup copia.db"`).

## Comprobaciones

```bash
curl -sI https://go.vps1.digitalpartners.es/no-existe | head -1          # 404, sin pasar por Authentik
curl -sI https://go.vps1.digitalpartners.es/admin | grep -i location     # redirige a auth.vps1...
curl -sI -H 'Remote-User: otro' https://go.vps1.digitalpartners.es/admin | grep -i location  # igual
docker port go-shortener                                                 # sin salida
```
